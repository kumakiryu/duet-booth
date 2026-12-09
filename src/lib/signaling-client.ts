import type { ServerWsEvent } from '../components/session/types';
import { resolveWsUrl } from './runtime-config';

export type SignalingConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'authenticating'
  | 'connected'
  | 'reconnecting'
  | 'closed';

export interface SignalingClientOptions {
  getToken: () => Promise<string | null>;
  wsUrl?: string;
  onEvent?: (event: ServerWsEvent) => void;
  onStatusChange?: (status: SignalingConnectionState, rttMs: number | null) => void;
  heartbeatIntervalMs?: number;
}

export class SignalingClient {
  private readonly getToken: () => Promise<string | null>;
  private readonly wsUrl: string;
  private readonly onEvent?: (event: ServerWsEvent) => void;
  private readonly onStatusChange?: (status: SignalingConnectionState, rttMs: number | null) => void;
  private readonly heartbeatIntervalMs: number;

  private ws: WebSocket | null = null;
  private status: SignalingConnectionState = 'disconnected';
  private closedManually = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private rttMs: number | null = null;
  private joinedSessionId: string | null = null;
  private pendingQueue: Array<Record<string, unknown>> = [];

  constructor(options: SignalingClientOptions) {
    this.getToken = options.getToken;
    this.onEvent = options.onEvent;
    this.onStatusChange = options.onStatusChange;
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 10_000;

    this.wsUrl = options.wsUrl ?? resolveWsUrl();
  }

  private visibilityHandler: (() => void) | null = null;
  private onlineHandler: (() => void) | null = null;

  private setStatus(next: SignalingConnectionState) {
    this.status = next;
    this.onStatusChange?.(next, this.rttMs);
  }

  public getStatus(): SignalingConnectionState {
    return this.status;
  }

  public getRttMs(): number | null {
    return this.rttMs;
  }

  public setActiveSession(sessionId: string | null) {
    this.joinedSessionId = sessionId;
    if (sessionId && this.status === 'connected') {
      this.send({ type: 'session:join', sessionId });
    }
  }

  /**
   * Re-authenticates an active WebSocket connection with a freshly issued ID token
   * without dropping the transport or disrupting an active live session.
   */
  public async reauthenticate(): Promise<boolean> {
    if (this.closedManually || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    try {
      const token = await this.getToken();
      if (!token) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.close(4001, 'NO_TOKEN');
        }
        return false;
      }
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'auth', token }));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  public connect() {
    this.closedManually = false;
    this.installNetworkListeners();
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    this.openSocket();
  }

  private installNetworkListeners() {
    if (typeof window !== 'undefined' && !this.onlineHandler) {
      this.onlineHandler = () => {
        if (this.closedManually) return;
        if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
          this.reconnectAttempts = 0;
          this.openSocket();
        }
      };
      window.addEventListener('online', this.onlineHandler);
    }
    if (typeof document !== 'undefined' && !this.visibilityHandler) {
      this.visibilityHandler = () => {
        if (this.closedManually || document.visibilityState !== 'visible') return;
        if (this.ws && this.ws.readyState === WebSocket.OPEN && this.status === 'connected') {
          this.sendRaw({ type: 'ping', clientTime: Date.now() });
        } else if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
          this.reconnectAttempts = 0;
          this.openSocket();
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  private removeNetworkListeners() {
    if (typeof window !== 'undefined' && this.onlineHandler) {
      window.removeEventListener('online', this.onlineHandler);
      this.onlineHandler = null;
    }
    if (typeof document !== 'undefined' && this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
  }

  private openSocket() {
    if (this.closedManually) return;
    this.clearTimers();
    this.setStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    // Prefetch token in parallel with TCP/TLS/WS upgrade so auth sends immediately on open
    const tokenPromise = this.getToken().catch(() => null);

    let ws: WebSocket;
    try {
      ws = new WebSocket(this.wsUrl);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.setStatus('authenticating');
      void tokenPromise
        .then((token) => {
          if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) return;
          if (!token) {
            ws.close(4001, 'NO_TOKEN');
            return;
          }
          ws.send(JSON.stringify({ type: 'auth', token }));
        })
        .catch(() => {
          if (this.ws === ws && ws.readyState === WebSocket.OPEN) {
            ws.close(4001, 'TOKEN_ERROR');
          }
        });
    };

    ws.onmessage = (evt) => {
      if (this.ws !== ws || typeof evt.data !== 'string') return;
      let parsed: ServerWsEvent;
      try {
        parsed = JSON.parse(evt.data) as ServerWsEvent;
      } catch {
        return;
      }

      if (parsed.type === 'auth:ok') {
        const wasConnected = this.status === 'connected';
        this.reconnectAttempts = 0;
        if (!wasConnected) {
          this.setStatus('connected');
          this.startHeartbeat();
          if (this.joinedSessionId) {
            this.sendRaw({ type: 'session:join', sessionId: this.joinedSessionId });
          }
        }
        this.flushQueue();
      } else if (parsed.type === 'pong') {
        if (typeof parsed.clientTime === 'number') {
          this.rttMs = Math.max(0, Math.round(Date.now() - parsed.clientTime));
          this.onStatusChange?.(this.status, this.rttMs);
        }
      }

      this.onEvent?.(parsed);
    };

    ws.onclose = (evt) => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.clearHeartbeat();

      // Do not auto-reconnect on intentional close, auth failure, or superseded duplicate connection
      if (
        this.closedManually ||
        evt.code === 4001 ||
        evt.code === 4003 ||
        evt.code === 4009
      ) {
        this.setStatus('closed');
        return;
      }
      this.scheduleReconnect();
    };

    ws.onerror = () => {
      // onclose fires immediately after onerror and handles reconnection
    };
  }

  private startHeartbeat() {
    this.clearHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.status === 'connected') {
        this.sendRaw({ type: 'ping', clientTime: Date.now() });
      }
    }, this.heartbeatIntervalMs);
  }

  private clearHeartbeat() {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private clearTimers() {
    this.clearHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect() {
    if (this.closedManually) return;
    this.reconnectAttempts += 1;
    const delayMs = Math.min(4000, 250 * Math.pow(2, Math.min(4, this.reconnectAttempts - 1)));
    this.setStatus('reconnecting');
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket();
    }, delayMs);
  }

  private sendRaw(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private flushQueue() {
    while (this.pendingQueue.length > 0 && this.status === 'connected') {
      const next = this.pendingQueue.shift();
      if (next) this.sendRaw(next);
    }
  }

  public send(payload: Record<string, unknown>): boolean {
    if (this.status === 'connected' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendRaw(payload);
      return true;
    }
    if (!this.closedManually && this.pendingQueue.length < 32) {
      this.pendingQueue.push(payload);
    }
    return false;
  }

  public disconnect() {
    this.closedManually = true;
    this.joinedSessionId = null;
    this.pendingQueue = [];
    this.clearTimers();
    this.removeNetworkListeners();
    if (this.ws) {
      try {
        this.ws.close(1000, 'CLIENT_DISCONNECT');
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    this.setStatus('closed');
  }
}

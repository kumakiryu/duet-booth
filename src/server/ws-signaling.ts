import crypto from 'node:crypto';
import type { IncomingMessage, Server as HttpServer } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import { upsertUserFromAuth, DomainError } from '../db/repository.ts';
import {
  createInstantRandomMatchSession,
  expireStaleSessionsAndInvitations,
  getRandomMatchParticipantContext,
  getSessionDetailForUser,
  getSessionDetailsForBothParticipants,
  joinSessionAsParticipant,
  recordSessionTransportTransition,
  terminateSessionForParticipant,
  updateParticipantMediaAndConsent,
  verifySignalingAuthorization,
  type SessionDetailView,
} from '../db/session-repository.ts';
import {
  MAX_WS_PAYLOAD_BYTES,
  RECONNECT_GRACE_MS,
  SlidingWindowRateLimiter,
  canRelayWebRtcInState,
  isAllowedWsOrigin,
  parseClientWsMessage,
  type ClientWsMessage,
} from '../lib/session.ts';
import { RandomMatchQueue, validateSessionChatMessage } from '../lib/random-match.ts';
import {
  getMessagingUnreadSummary,
  getTypingContext,
  markConversationRead,
  sendMessage,
  type MessageItemView,
} from '../db/messaging-repository.ts';
import {
  getSessionVirtualStudioState,
  updateSessionVirtualStudioState,
  VirtualStudioError,
} from '../db/virtual-studio-repository.ts';
import type { SharedSessionStudioState } from '../lib/virtual-studio/types.ts';
import type { MessageReactionSummary } from '../lib/messaging.ts';
import type { TokenVerifier } from './middleware/auth.ts';

interface AuthenticatedClient {
  socket: WebSocket;
  userId: string;
  authUid: string;
  sessionIds: Set<string>;
  isAlive: boolean;
  missedHeartbeats: number;
  connectedAt: number;
}

export interface SignalingGatewayOptions {
  verifyToken: TokenVerifier;
  wsPath?: string;
  heartbeatIntervalMs?: number;
  authTimeoutMs?: number;
  reconnectGraceMs?: number;
  expirationSweepMs?: number;
  allowMissingOrigin?: boolean;
  extraAllowedOrigins?: string;
}

export class SignalingGateway {
  private readonly wss: WebSocketServer;
  private readonly wsPath: string;
  private readonly verifyToken: TokenVerifier;
  private readonly heartbeatIntervalMs: number;
  private readonly authTimeoutMs: number;
  private readonly reconnectGraceMs: number;
  private readonly allowMissingOrigin: boolean;
  private readonly extraAllowedOrigins?: string;

  // One active signaling connection per authenticated user (prevents duplicate connections)
  private readonly clientsByUserId = new Map<string, AuthenticatedClient>();
  private readonly clientBySocket = new Map<WebSocket, AuthenticatedClient>();
  private readonly socketOrigins = new WeakMap<WebSocket, string>();
  // Active rooms: sessionId -> Set<userId>
  private readonly rooms = new Map<string, Set<string>>();
  // Pending reconnect grace timers keyed by `${sessionId}:${userId}`
  private readonly reconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();
  // Per-user signaling message rate limiter (60 messages per 10 seconds burst window)
  private readonly messageRateLimiter = new SlidingWindowRateLimiter(60, 10_000);
  // Per-user persistent chat send rate limiter (25 messages per 10 seconds)
  private readonly chatSendRateLimiter = new SlidingWindowRateLimiter(25, 10_000);
  // Per-user ephemeral typing indicator limiter (20 events per 10 seconds)
  private readonly typingRateLimiter = new SlidingWindowRateLimiter(20, 10_000);
  // Per-user shared Virtual Studio sync limiter (30 updates per 10 seconds)
  private readonly studioSyncRateLimiter = new SlidingWindowRateLimiter(30, 10_000);
  // Real-time Random Match queue (authenticated, block-aware, interest-prioritized)
  private readonly randomMatchQueue = new RandomMatchQueue();
  // Short-lived signaling auth cache (15s TTL) keyed by `${sessionId}:${userId}` so ICE candidates relay in <1ms
  private readonly signalingAuthCache = new Map<
    string,
    {
      peerUserId: string;
      sessionStatus: Parameters<typeof canRelayWebRtcInState>[0];
      bothConsented: boolean;
      expiresAt: number;
    }
  >();

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private expirationTimer: ReturnType<typeof setInterval> | null = null;
  private expirationSweepInFlight = false;
  private attachedServer: HttpServer | null = null;
  private upgradeHandler: ((req: IncomingMessage, socket: Duplex, head: Buffer) => void) | null =
    null;

  constructor(options: SignalingGatewayOptions) {
    this.verifyToken = options.verifyToken;
    this.wsPath = options.wsPath ?? '/ws';
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 25_000;
    this.authTimeoutMs = options.authTimeoutMs ?? 5_000;
    this.reconnectGraceMs = options.reconnectGraceMs ?? RECONNECT_GRACE_MS;
    this.allowMissingOrigin = options.allowMissingOrigin ?? false;
    this.extraAllowedOrigins =
      options.extraAllowedOrigins ??
      [process.env.WS_ALLOWED_ORIGINS, process.env.CORS_ALLOWED_ORIGINS]
        .filter((v): v is string => Boolean(v && v.trim()))
        .join(',');

    this.wss = new WebSocketServer({
      noServer: true,
      maxPayload: MAX_WS_PAYLOAD_BYTES,
    });

    this.wss.on('connection', (socket) => {
      this.handleNewSocket(socket);
    });

    const sweepMs = options.expirationSweepMs ?? 10_000;
    this.heartbeatTimer = setInterval(() => this.runHeartbeatSweep(), this.heartbeatIntervalMs);
    this.heartbeatTimer.unref();

    this.expirationTimer = setInterval(() => {
      void this.runExpirationSweep();
    }, sweepMs);
    this.expirationTimer.unref();
  }

  attach(server: HttpServer) {
    this.attachedServer = server;
    this.upgradeHandler = (req, socket, head) => {
      const urlPath = (req.url ?? '').split('?')[0];
      if (urlPath !== this.wsPath) {
        return;
      }

      const originOk = isAllowedWsOrigin({
        origin: typeof req.headers.origin === 'string' ? req.headers.origin : undefined,
        host: typeof req.headers.host === 'string' ? req.headers.host : undefined,
        forwardedHost:
          typeof req.headers['x-forwarded-host'] === 'string'
            ? req.headers['x-forwarded-host']
            : undefined,
        appUrl: process.env.APP_URL,
        extraAllowedOrigins: this.extraAllowedOrigins,
        allowMissingOrigin: this.allowMissingOrigin,
      });

      if (!originOk) {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }

      this.wss.handleUpgrade(req, socket, head, (ws) => {
        if (typeof req.headers.origin === 'string') {
          this.socketOrigins.set(ws, req.headers.origin.trim().toLowerCase());
        }
        this.wss.emit('connection', ws, req);
      });
    };

    server.on('upgrade', this.upgradeHandler);
  }

  private sendJson(socket: WebSocket, payload: Record<string, unknown>) {
    if (socket.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify(payload));
      } catch {
        // Ignore broken pipe; close event handles cleanup
      }
    }
  }

  public notifyUser(userId: string, payload: Record<string, unknown>) {
    const client = this.clientsByUserId.get(userId);
    if (client) {
      this.sendJson(client.socket, payload);
    }
  }

  public emitSessionStudioState(params: {
    sessionId: string;
    participantIds: readonly string[];
    state: SharedSessionStudioState;
    conflict?: boolean;
  }) {
    const payload = {
      type: 'session:studio_state',
      sessionId: params.sessionId,
      state: params.state,
      ...(params.conflict ? { conflict: true } : {}),
    };
    for (const userId of params.participantIds) {
      this.notifyUser(userId, payload);
    }
  }

  public async emitUnreadSummary(userId: string) {
    if (!this.clientsByUserId.has(userId)) return;
    try {
      const summary = await getMessagingUnreadSummary(userId);
      this.notifyUser(userId, {
        type: 'conversation:unread_updated',
        summary,
      });
    } catch {
      // Non-critical badge sync
    }
  }

  public emitMessageCreated(params: {
    senderUserId: string;
    peerUserId: string;
    conversationId: string;
    senderMessage: MessageItemView;
    peerMessage: MessageItemView;
    lastMessagePreview: string;
    peerUnreadCount: number;
    peerIsMuted: boolean;
    deduplicated: boolean;
  }) {
    if (params.deduplicated) return;

    this.notifyUser(params.senderUserId, {
      type: 'message:created',
      conversationId: params.conversationId,
      message: params.senderMessage,
    });
    this.notifyUser(params.peerUserId, {
      type: 'message:created',
      conversationId: params.conversationId,
      message: params.peerMessage,
    });

    const convEvent = {
      type: 'conversation:updated',
      conversationId: params.conversationId,
      lastMessageId: params.senderMessage.id,
      lastMessageAt: params.senderMessage.createdAt,
      lastMessagePreview: params.lastMessagePreview,
      lastMessageType: params.senderMessage.messageType,
    };
    this.notifyUser(params.senderUserId, convEvent);
    this.notifyUser(params.peerUserId, {
      ...convEvent,
      unreadCount: params.peerUnreadCount,
      isMuted: params.peerIsMuted,
    });

    void this.emitUnreadSummary(params.peerUserId);
  }

  public emitMessageUpdated(params: {
    senderUserId: string;
    peerUserId: string;
    conversationId: string;
    senderMessage: MessageItemView;
    peerMessage: MessageItemView;
  }) {
    this.notifyUser(params.senderUserId, {
      type: 'message:updated',
      conversationId: params.conversationId,
      message: params.senderMessage,
    });
    this.notifyUser(params.peerUserId, {
      type: 'message:updated',
      conversationId: params.conversationId,
      message: params.peerMessage,
    });
  }

  public emitMessageDeleted(params: {
    actorUserId: string;
    peerUserId: string;
    conversationId: string;
    messageId: string;
    scope: 'me' | 'everyone';
    deletedForEveryoneAt: string | null;
  }) {
    const payload = {
      type: 'message:deleted',
      conversationId: params.conversationId,
      messageId: params.messageId,
      scope: params.scope,
      deletedForEveryoneAt: params.deletedForEveryoneAt,
    };
    this.notifyUser(params.actorUserId, payload);
    if (params.scope === 'everyone') {
      this.notifyUser(params.peerUserId, payload);
    }
  }

  public emitMessageReactionUpdated(params: {
    actorUserId: string;
    peerUserId: string;
    conversationId: string;
    messageId: string;
    actorReactions: MessageReactionSummary[];
    peerReactions: MessageReactionSummary[];
  }) {
    this.notifyUser(params.actorUserId, {
      type: 'message:reaction_updated',
      conversationId: params.conversationId,
      messageId: params.messageId,
      reactions: params.actorReactions,
    });
    this.notifyUser(params.peerUserId, {
      type: 'message:reaction_updated',
      conversationId: params.conversationId,
      messageId: params.messageId,
      reactions: params.peerReactions,
    });
  }

  public emitConversationRead(params: {
    readerUserId: string;
    peerUserId: string;
    conversationId: string;
    lastReadMessageId: string | null;
    lastReadAt: string;
    shouldNotifyPeer: boolean;
  }) {
    void this.emitUnreadSummary(params.readerUserId);
    if (params.shouldNotifyPeer) {
      this.notifyUser(params.peerUserId, {
        type: 'message:read',
        conversationId: params.conversationId,
        readerUserId: params.readerUserId,
        lastReadMessageId: params.lastReadMessageId,
        lastReadAt: params.lastReadAt,
      });
    }
  }

  public emitConversationUpdated(
    participantIds: readonly string[],
    conversationId: string,
    extra?: Record<string, unknown>
  ) {
    for (const uid of participantIds) {
      this.notifyUser(uid, {
        type: 'conversation:updated',
        conversationId,
        ...extra,
      });
    }
  }

  public emitMessageRequestUpdated(
    participantIds: readonly string[],
    payload: {
      event: 'created' | 'accepted' | 'declined' | 'canceled';
      requestId?: string;
      conversationId?: string | null;
    }
  ) {
    for (const uid of participantIds) {
      this.notifyUser(uid, {
        type: 'message_request:updated',
        ...payload,
      });
      void this.emitUnreadSummary(uid);
    }
  }

  /**
   * Returns a snapshot set of user IDs with an active authenticated WebSocket connection.
   * Used by Discover to show genuine real-time online presence (zero fabricated status).
   */
  public getOnlineUserIds(): Set<string> {
    return new Set(this.clientsByUserId.keys());
  }

  private invalidateSignalingAuthForSession(sessionId: string) {
    const prefix = `${sessionId}:`;
    for (const key of this.signalingAuthCache.keys()) {
      if (key.startsWith(prefix)) {
        this.signalingAuthCache.delete(key);
      }
    }
  }

  private invalidateSignalingAuthForUser(userId: string) {
    const suffix = `:${userId}`;
    for (const [key, entry] of this.signalingAuthCache.entries()) {
      if (key.endsWith(suffix) || entry.peerUserId === userId) {
        this.signalingAuthCache.delete(key);
      }
    }
  }

  private async getCachedSignalingAuthorization(userId: string, sessionId: string) {
    const key = `${sessionId}:${userId}`;
    const now = Date.now();
    const cached = this.signalingAuthCache.get(key);
    if (cached && cached.expiresAt > now) {
      return {
        allowed: true as const,
        peerUserId: cached.peerUserId,
        sessionStatus: cached.sessionStatus,
        bothConsented: cached.bothConsented,
      };
    }

    const authz = await verifySignalingAuthorization(userId, sessionId);
    if (authz.allowed && canRelayWebRtcInState(authz.sessionStatus) && authz.bothConsented) {
      this.signalingAuthCache.set(key, {
        peerUserId: authz.peerUserId,
        sessionStatus: authz.sessionStatus,
        bothConsented: authz.bothConsented,
        expiresAt: now + 15_000,
      });
    } else {
      this.signalingAuthCache.delete(key);
    }
    return authz;
  }

  public async broadcastSessionState(sessionId: string, participantIds: readonly string[]) {
    this.invalidateSignalingAuthForSession(sessionId);
    const connectedIds = participantIds.filter((uid) => this.clientsByUserId.has(uid));
    if (connectedIds.length === 0) return;

    try {
      const viewsByUser = await getSessionDetailsForBothParticipants(sessionId);
      for (const uid of connectedIds) {
        const client = this.clientsByUserId.get(uid);
        const detail = viewsByUser.get(uid);
        if (!client || !detail) continue;
        this.sendJson(client.socket, {
          type: 'session:state',
          session: detail,
        });
      }
    } catch {
      // Fallback per-participant fetch if needed
      for (const uid of connectedIds) {
        const client = this.clientsByUserId.get(uid);
        if (!client) continue;
        try {
          const detail = await getSessionDetailForUser(uid, sessionId);
          this.sendJson(client.socket, {
            type: 'session:state',
            session: detail,
          });
        } catch {
          // Skip if participant lost access
        }
      }
    }
  }

  public broadcastSessionTerminated(
    sessionId: string,
    participantIds: readonly string[],
    reason: string,
    status: 'ended' | 'failed' | 'expired' = 'ended'
  ) {
    this.invalidateSignalingAuthForSession(sessionId);
    // Clear any pending reconnect timers for this session
    for (const uid of participantIds) {
      const key = `${sessionId}:${uid}`;
      const timer = this.reconnectTimers.get(key);
      if (timer) {
        clearTimeout(timer);
        this.reconnectTimers.delete(key);
      }
    }

    const room = this.rooms.get(sessionId);
    for (const uid of participantIds) {
      const client = this.clientsByUserId.get(uid);
      if (client) {
        client.sessionIds.delete(sessionId);
        this.sendJson(client.socket, {
          type: 'session:terminated',
          sessionId,
          status,
          reason,
        });
      }
      room?.delete(uid);
    }
    this.rooms.delete(sessionId);
  }

  /**
   * Immediately terminates an active WebSocket connection for a user whose account
   * was restricted, suspended, disabled, or deleted.
   */
  public disconnectRestrictedUser(userId: string, reason = 'account_restricted') {
    this.invalidateSignalingAuthForUser(userId);
    this.randomMatchQueue.leave(userId);
    const client = this.clientsByUserId.get(userId);
    if (!client) return;

    this.sendJson(client.socket, {
      type: 'error',
      code: 'ACCOUNT_RESTRICTED',
      error: `Your real-time session connection was closed (${reason}).`,
    });

    this.clientBySocket.delete(client.socket);
    this.clientsByUserId.delete(userId);
    for (const sid of client.sessionIds) {
      this.rooms.get(sid)?.delete(userId);
      const timerKey = `${sid}:${userId}`;
      const timer = this.reconnectTimers.get(timerKey);
      if (timer) {
        clearTimeout(timer);
        this.reconnectTimers.delete(timerKey);
      }
    }
    try {
      client.socket.close(4003, 'ACCOUNT_RESTRICTED');
    } catch {
      // Ignore already closed socket
    }
  }

  private handleNewSocket(socket: WebSocket) {
    let authed = false;
    const authTimer = setTimeout(() => {
      if (!authed && socket.readyState === WebSocket.OPEN) {
        this.sendJson(socket, {
          type: 'error',
          code: 'AUTH_TIMEOUT',
          error: 'WebSocket authentication timed out.',
        });
        socket.close(4001, 'AUTH_TIMEOUT');
      }
    }, this.authTimeoutMs);
    authTimer.unref();

    socket.on('pong', () => {
      const client = this.clientBySocket.get(socket);
      if (client) {
        client.isAlive = true;
        client.missedHeartbeats = 0;
      }
    });

    socket.on('message', (data, isBinary) => {
      if (isBinary) {
        this.sendJson(socket, {
          type: 'error',
          code: 'BINARY_NOT_ALLOWED',
          error: 'Signaling channel accepts UTF-8 JSON text frames only.',
        });
        return;
      }

      const raw = typeof data === 'string' ? data : data.toString('utf8');
      const parsed = parseClientWsMessage(raw);
      if (!parsed.ok) {
        this.sendJson(socket, {
          type: 'error',
          code: parsed.code,
          error: parsed.error,
        });
        return;
      }

      if (!authed) {
        if (parsed.message.type !== 'auth') {
          this.sendJson(socket, {
            type: 'error',
            code: 'AUTH_REQUIRED',
            error: 'Authenticate with an auth message before sending signaling events.',
          });
          socket.close(4001, 'AUTH_REQUIRED');
          return;
        }
        clearTimeout(authTimer);
        void this.authenticateSocket(socket, parsed.message.token).then((ok) => {
          authed = ok;
        });
        return;
      }

      const client = this.clientBySocket.get(socket);
      if (!client) return;
      client.isAlive = true;
      client.missedHeartbeats = 0;

      if (
        parsed.message.type !== 'ping' &&
        !this.messageRateLimiter.checkAndConsume(client.userId).allowed
      ) {
        this.sendJson(client.socket, {
          type: 'error',
          code: 'WS_RATE_LIMITED',
          error: 'Too many signaling messages sent too quickly. Slow down and retry.',
        });
        return;
      }

      void this.handleAuthenticatedMessage(client, parsed.message);
    });

    socket.on('close', () => {
      clearTimeout(authTimer);
      this.handleSocketClose(socket);
    });

    socket.on('error', () => {
      clearTimeout(authTimer);
      this.handleSocketClose(socket);
    });
  }

  private async authenticateSocket(socket: WebSocket, token: string): Promise<boolean> {
    try {
      const claims = await this.verifyToken(token);
      if (!claims?.uid || !claims.email) {
        this.sendJson(socket, {
          type: 'error',
          code: 'UNAUTHORIZED',
          error: 'Invalid or incomplete authentication token.',
        });
        socket.close(4001, 'UNAUTHORIZED');
        return false;
      }

      const dbUser = await upsertUserFromAuth(claims.uid, claims.email, {
        emailVerified: claims.emailVerified === true,
      });

      if (dbUser.accountStatus !== 'active') {
        this.sendJson(socket, {
          type: 'error',
          code: 'ACCOUNT_RESTRICTED',
          error: 'This account is not active.',
        });
        socket.close(4003, 'ACCOUNT_RESTRICTED');
        return false;
      }

      if (dbUser.ageVerificationStatus === 'underage_blocked' || !dbUser.ageVerified18Plus) {
        this.sendJson(socket, {
          type: 'error',
          code: 'AGE_RESTRICTION',
          error: 'Real-time sessions require an eligible verified account.',
        });
        socket.close(4003, 'AGE_RESTRICTION');
        return false;
      }

      if (!dbUser.onboardingCompleted) {
        this.sendJson(socket, {
          type: 'error',
          code: 'ONBOARDING_REQUIRED',
          error: 'Complete onboarding before using real-time sessions.',
        });
        socket.close(4003, 'ONBOARDING_REQUIRED');
        return false;
      }

      // Duplicate connection prevention: supersede any prior socket for this user
      const existing = this.clientsByUserId.get(dbUser.id);
      if (existing && existing.socket !== socket) {
        this.sendJson(existing.socket, {
          type: 'error',
          code: 'SUPERSEDED_CONNECTION',
          error: 'A newer real-time connection replaced this connection.',
        });
        // Detach prior socket cleanly before closing so it doesn't trigger reconnect drop logic
        this.clientBySocket.delete(existing.socket);
        this.clientsByUserId.delete(dbUser.id);
        for (const sid of existing.sessionIds) {
          this.rooms.get(sid)?.delete(dbUser.id);
        }
        try {
          existing.socket.close(4009, 'SUPERSEDED_CONNECTION');
        } catch {
          // Ignore already closed socket
        }
      }

      const client: AuthenticatedClient = {
        socket,
        userId: dbUser.id,
        authUid: dbUser.authUid,
        sessionIds: new Set<string>(),
        isAlive: true,
        missedHeartbeats: 0,
        connectedAt: Date.now(),
      };

      this.clientsByUserId.set(dbUser.id, client);
      this.clientBySocket.set(socket, client);

      this.sendJson(socket, {
        type: 'auth:ok',
        userId: dbUser.id,
        serverTime: Date.now(),
      });
      return true;
    } catch {
      this.sendJson(socket, {
        type: 'error',
        code: 'UNAUTHORIZED',
        error: 'Authentication token verification failed.',
      });
      socket.close(4001, 'UNAUTHORIZED');
      return false;
    }
  }

  /**
   * Strictly revalidates a refreshed ID token on an already-authenticated WebSocket.
   * - Preserves the live session when the refreshed token matches the same active 18+ identity.
   * - Immediately revokes and closes the socket if the token is expired/invalid, belongs to a
   *   different account (identity mismatch), or the account is no longer active/eligible.
   */
  private async reauthenticateSocket(client: AuthenticatedClient, token: string): Promise<void> {
    try {
      const claims = await this.verifyToken(token);
      if (!claims?.uid || !claims.email) {
        this.sendJson(client.socket, {
          type: 'error',
          code: 'UNAUTHORIZED',
          error: 'Refreshed authentication token is invalid or incomplete.',
        });
        client.socket.close(4001, 'UNAUTHORIZED');
        return;
      }

      if (claims.uid !== client.authUid) {
        this.sendJson(client.socket, {
          type: 'error',
          code: 'IDENTITY_MISMATCH',
          error: 'Account identity changed. Reconnecting with the new account is required.',
        });
        client.socket.close(4001, 'IDENTITY_MISMATCH');
        return;
      }

      const dbUser = await upsertUserFromAuth(claims.uid, claims.email, {
        emailVerified: claims.emailVerified === true,
      });

      if (dbUser.accountStatus !== 'active') {
        this.disconnectRestrictedUser(client.userId, dbUser.accountStatus);
        return;
      }

      if (dbUser.ageVerificationStatus === 'underage_blocked' || !dbUser.ageVerified18Plus) {
        this.disconnectRestrictedUser(client.userId, 'age_restriction');
        return;
      }

      if (!dbUser.onboardingCompleted) {
        this.disconnectRestrictedUser(client.userId, 'onboarding_required');
        return;
      }

      client.isAlive = true;
      client.missedHeartbeats = 0;
      this.sendJson(client.socket, {
        type: 'auth:ok',
        userId: client.userId,
        serverTime: Date.now(),
      });
    } catch {
      this.sendJson(client.socket, {
        type: 'error',
        code: 'UNAUTHORIZED',
        error: 'Refreshed authentication token verification failed.',
      });
      client.socket.close(4001, 'UNAUTHORIZED');
    }
  }

  private async handleAuthenticatedMessage(client: AuthenticatedClient, message: ClientWsMessage) {
    try {
      switch (message.type) {
        case 'auth': {
          await this.reauthenticateSocket(client, message.token);
          return;
        }

        case 'ping':
          this.sendJson(client.socket, {
            type: 'pong',
            clientTime: message.clientTime ?? null,
            serverTime: Date.now(),
          });
          return;

        case 'session:join': {
          const detail = await joinSessionAsParticipant(client.userId, message.sessionId);
          // Cancel any pending reconnect timer for this participant
          const timerKey = `${message.sessionId}:${client.userId}`;
          const existingTimer = this.reconnectTimers.get(timerKey);
          if (existingTimer) {
            clearTimeout(existingTimer);
            this.reconnectTimers.delete(timerKey);
          }

          let room = this.rooms.get(message.sessionId);
          if (!room) {
            room = new Set<string>();
            this.rooms.set(message.sessionId, room);
          }
          room.add(client.userId);
          client.sessionIds.add(message.sessionId);

          await this.broadcastSessionState(message.sessionId, [
            detail.initiatorId,
            detail.inviteeId,
          ]);

          // Sync current shared Virtual Studio state to joining/reconnecting participant
          try {
            const studio = await getSessionVirtualStudioState(client.userId, message.sessionId);
            if (studio.state) {
              this.sendJson(client.socket, {
                type: 'session:studio_state',
                sessionId: message.sessionId,
                state: studio.state,
              });
            }
          } catch {
            // Non-fatal if session has no studio state yet
          }
          return;
        }

        case 'session:media_state': {
          const detail = await updateParticipantMediaAndConsent(client.userId, message.sessionId, {
            mediaConsentGranted: message.mediaConsentGranted,
            cameraEnabled: message.cameraEnabled,
            micEnabled: message.micEnabled,
            readyForTransport: message.readyForTransport,
          });
          await this.broadcastSessionState(message.sessionId, [
            detail.initiatorId,
            detail.inviteeId,
          ]);
          return;
        }

        case 'webrtc:offer':
        case 'webrtc:answer':
        case 'webrtc:ice_candidate':
        case 'webrtc:ice_restart': {
          const authz = await this.getCachedSignalingAuthorization(client.userId, message.sessionId);
          if (!authz.allowed) {
            this.sendJson(client.socket, {
              type: 'error',
              code: authz.code,
              error: authz.error,
              sessionId: message.sessionId,
            });
            return;
          }

          if (!canRelayWebRtcInState(authz.sessionStatus)) {
            this.sendJson(client.socket, {
              type: 'error',
              code: 'INVALID_SESSION_STATE_FOR_WEBRTC',
              error: `WebRTC signaling is not permitted while session is "${authz.sessionStatus}".`,
              sessionId: message.sessionId,
            });
            return;
          }

          if (!authz.bothConsented) {
            this.sendJson(client.socket, {
              type: 'error',
              code: 'MUTUAL_CONSENT_REQUIRED',
              error: 'Both participants must explicitly grant session media consent before WebRTC negotiation.',
              sessionId: message.sessionId,
            });
            return;
          }

          const peerClient = this.clientsByUserId.get(authz.peerUserId);
          if (!peerClient) {
            this.sendJson(client.socket, {
              type: 'peer:offline',
              sessionId: message.sessionId,
            });
            return;
          }

          // Relay immediately to the other participant with server-verified fromUserId
          if (message.type === 'webrtc:offer') {
            this.sendJson(peerClient.socket, {
              type: 'webrtc:offer',
              sessionId: message.sessionId,
              fromUserId: client.userId,
              sdp: message.sdp,
            });
          } else if (message.type === 'webrtc:answer') {
            this.sendJson(peerClient.socket, {
              type: 'webrtc:answer',
              sessionId: message.sessionId,
              fromUserId: client.userId,
              sdp: message.sdp,
            });
          } else if (message.type === 'webrtc:ice_candidate') {
            this.sendJson(peerClient.socket, {
              type: 'webrtc:ice_candidate',
              sessionId: message.sessionId,
              fromUserId: client.userId,
              candidate: message.candidate,
            });
          } else {
            this.sendJson(peerClient.socket, {
              type: 'webrtc:ice_restart',
              sessionId: message.sessionId,
              fromUserId: client.userId,
            });
          }

          // Advance ready -> connecting in the background so SDP offers & ICE candidates relay with zero DB lag
          if (authz.sessionStatus === 'ready') {
            const cacheKey = `${message.sessionId}:${client.userId}`;
            const cachedEntry = this.signalingAuthCache.get(cacheKey);
            if (cachedEntry) {
              cachedEntry.sessionStatus = 'connecting';
            }
            void recordSessionTransportTransition({
              sessionId: message.sessionId,
              actorUserId: client.userId,
              targetStatus: 'connecting',
              eventType: 'webrtc_negotiation_started',
            }).catch(() => {});
          }
          return;
        }

        case 'webrtc:connection_state': {
          const authz = await this.getCachedSignalingAuthorization(client.userId, message.sessionId);
          if (!authz.allowed) {
            this.sendJson(client.socket, {
              type: 'error',
              code: authz.code,
              error: authz.error,
              sessionId: message.sessionId,
            });
            return;
          }

          const targetStatus =
            message.state === 'connected'
              ? 'connected'
              : message.state === 'disconnected'
                ? 'reconnecting'
                : message.state === 'failed'
                  ? 'failed'
                  : 'connecting';

          const updated: SessionDetailView | null = await recordSessionTransportTransition({
            sessionId: message.sessionId,
            actorUserId: client.userId,
            targetStatus,
            eventType: `webrtc_${message.state}`,
            endReason: targetStatus === 'failed' ? 'ice_failed' : undefined,
          });

          if (updated) {
            await this.broadcastSessionState(message.sessionId, [
              updated.initiatorId,
              updated.inviteeId,
            ]);
          }
          return;
        }

        case 'session:leave': {
          const terminated = await terminateSessionForParticipant(
            client.userId,
            message.sessionId,
            message.reason ?? 'participant_left'
          );
          this.broadcastSessionTerminated(
            terminated.sessionId,
            terminated.participantIds,
            terminated.endReason,
            'ended'
          );
          return;
        }

        case 'random_match:join': {
          const origin = this.socketOrigins.get(client.socket) ?? '';
          const iosRandomMatchEnabled =
            String(process.env.RANDOM_MATCH_IOS_ENABLED ?? 'true')
              .trim()
              .toLowerCase() !== 'false';
          if (origin.startsWith('capacitor://') && !iosRandomMatchEnabled) {
            this.sendJson(client.socket, {
              type: 'error',
              code: 'FEATURE_DISABLED_FOR_PLATFORM',
              error:
                'Random Match is currently disabled on this iOS build. Use Solo Booth or invite a mutual connection in Together Booth.',
            });
            return;
          }
          await this.handleRandomMatchJoin(client);
          return;
        }

        case 'random_match:leave': {
          this.randomMatchQueue.leave(client.userId);
          this.sendJson(client.socket, { type: 'random_match:left' });
          return;
        }

        case 'session:chat': {
          const validated = validateSessionChatMessage(message.text);
          if (!validated.valid) {
            this.sendJson(client.socket, {
              type: 'error',
              code: 'INVALID_CHAT_TEXT',
              error: validated.error ?? 'Invalid message.',
              sessionId: message.sessionId,
            });
            return;
          }

          const authz = await verifySignalingAuthorization(client.userId, message.sessionId);
          if (!authz.allowed) {
            this.sendJson(client.socket, {
              type: 'error',
              code: authz.code,
              error: authz.error,
              sessionId: message.sessionId,
            });
            return;
          }

          const chatPayload = {
            type: 'session:chat',
            sessionId: message.sessionId,
            messageId: crypto.randomUUID(),
            clientMessageId: message.clientMessageId,
            fromUserId: client.userId,
            text: validated.value,
            createdAt: new Date().toISOString(),
          };

          // Deliver to sender (authoritative echo) and peer
          this.sendJson(client.socket, chatPayload);
          const peerClient = this.clientsByUserId.get(authz.peerUserId);
          if (peerClient) {
            this.sendJson(peerClient.socket, chatPayload);
          }
          return;
        }

        case 'session:studio_update': {
          if (!this.studioSyncRateLimiter.checkAndConsume(client.userId).allowed) {
            this.sendJson(client.socket, {
              type: 'error',
              code: 'STUDIO_RATE_LIMITED',
              error: 'Virtual Studio changes are updating too fast. Pause a moment and retry.',
              sessionId: message.sessionId,
            });
            return;
          }

          const authz = await verifySignalingAuthorization(client.userId, message.sessionId);
          if (!authz.allowed) {
            this.sendJson(client.socket, {
              type: 'error',
              code: authz.code,
              error: authz.error,
              sessionId: message.sessionId,
            });
            return;
          }

          const updated = await updateSessionVirtualStudioState({
            userId: client.userId,
            sessionId: message.sessionId,
            config: message.config,
            expectedRevision: message.expectedRevision,
          });

          if (updated.conflict) {
            // Resync stale writer with the authoritative server state
            this.sendJson(client.socket, {
              type: 'session:studio_state',
              sessionId: updated.sessionId,
              state: updated.state,
              conflict: true,
            });
          } else {
            this.emitSessionStudioState({
              sessionId: updated.sessionId,
              participantIds: [updated.initiatorId, updated.inviteeId],
              state: updated.state,
            });
          }
          return;
        }

        case 'message:send': {
          if (!this.chatSendRateLimiter.checkAndConsume(client.userId).allowed) {
            this.sendJson(client.socket, {
              type: 'error',
              code: 'MESSAGE_RATE_LIMITED',
              error: 'You are sending messages too quickly. Please pause a moment.',
              conversationId: message.conversationId,
              idempotencyKey: message.idempotencyKey ?? null,
            });
            return;
          }

          // Persist FIRST before acknowledging or broadcasting to peer
          const created = await sendMessage(client.userId, message.conversationId, {
            text: message.text,
            photoId: message.photoId,
            replyToMessageId: message.replyToMessageId,
            idempotencyKey: message.idempotencyKey,
          });

          this.sendJson(client.socket, {
            type: 'message:acknowledged',
            conversationId: created.conversationId,
            idempotencyKey: message.idempotencyKey ?? null,
            deduplicated: created.deduplicated,
            message: created.message,
          });

          if (!created.deduplicated) {
            this.notifyUser(created.peerUserId, {
              type: 'message:created',
              conversationId: created.conversationId,
              message: created.peerMessage,
            });
            const convUpdate = {
              type: 'conversation:updated',
              conversationId: created.conversationId,
              lastMessageId: created.message.id,
              lastMessageAt: created.message.createdAt,
              lastMessagePreview: created.lastMessagePreview,
              lastMessageType: created.message.messageType,
            };
            this.notifyUser(client.userId, convUpdate);
            this.notifyUser(created.peerUserId, {
              ...convUpdate,
              unreadCount: created.peerUnreadCount,
              isMuted: created.peerIsMuted,
            });
            void this.emitUnreadSummary(created.peerUserId);
          }
          return;
        }

        case 'message:typing':
        case 'message:typing_stopped': {
          if (!this.typingRateLimiter.checkAndConsume(client.userId).allowed) {
            return;
          }
          const ctx = await getTypingContext(client.userId, message.conversationId);
          if (!ctx.allowed || !ctx.peerUserId) {
            return;
          }
          this.notifyUser(ctx.peerUserId, {
            type: message.type,
            conversationId: message.conversationId,
            fromUserId: client.userId,
            serverTime: Date.now(),
          });
          return;
        }

        case 'message:read': {
          const readResult = await markConversationRead(
            client.userId,
            message.conversationId,
            message.upToMessageId
          );
          this.emitConversationRead({
            readerUserId: client.userId,
            peerUserId: readResult.peerUserId,
            conversationId: readResult.conversationId,
            lastReadMessageId: readResult.lastReadMessageId,
            lastReadAt: readResult.lastReadAt,
            shouldNotifyPeer: readResult.shouldNotifyPeer,
          });
          return;
        }
      }
    } catch (error) {
      if (error instanceof DomainError || error instanceof VirtualStudioError) {
        this.sendJson(client.socket, {
          type: 'error',
          code: error.code,
          error: error.message,
        });
      } else {
        console.error('WebSocket message handling error:', error);
        this.sendJson(client.socket, {
          type: 'error',
          code: 'SIGNALING_ERROR',
          error: 'Unable to process signaling event.',
        });
      }
    }
  }

  private async handleRandomMatchJoin(client: AuthenticatedClient) {
    const ctx = await getRandomMatchParticipantContext(client.userId);
    if (ctx.activeSessionId) {
      this.randomMatchQueue.leave(client.userId);
      this.sendJson(client.socket, {
        type: 'error',
        code: 'ALREADY_IN_SESSION',
        error: 'You already have an active session. Leave it before starting a new Random Match.',
        sessionId: ctx.activeSessionId,
      });
      return;
    }

    const result = this.randomMatchQueue.enqueue({
      userId: client.userId,
      blockedUserIds: ctx.blockedUserIds,
      interestIds: ctx.interestIds,
    });

    if (!result.matched) {
      this.sendJson(client.socket, {
        type: 'random_match:queued',
        waitingCount: result.waitingCount,
      });
      return;
    }

    const initiatorClient = this.clientsByUserId.get(result.initiatorUserId);
    const inviteeClient = this.clientsByUserId.get(result.inviteeUserId);

    // If the waiting peer disconnected right before pairing, re-queue the current user cleanly
    if (!initiatorClient || initiatorClient.socket.readyState !== WebSocket.OPEN) {
      const retry = this.randomMatchQueue.enqueue({
        userId: client.userId,
        blockedUserIds: ctx.blockedUserIds,
        interestIds: ctx.interestIds,
      });
      if (!retry.matched) {
        this.sendJson(client.socket, {
          type: 'random_match:queued',
          waitingCount: retry.waitingCount,
        });
      }
      return;
    }

    if (!inviteeClient || inviteeClient.socket.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      const matched = await createInstantRandomMatchSession(
        result.initiatorUserId,
        result.inviteeUserId
      );

      let room = this.rooms.get(matched.sessionId);
      if (!room) {
        room = new Set<string>();
        this.rooms.set(matched.sessionId, room);
      }
      room.add(result.initiatorUserId);
      room.add(result.inviteeUserId);
      initiatorClient.sessionIds.add(matched.sessionId);
      inviteeClient.sessionIds.add(matched.sessionId);

      this.sendJson(initiatorClient.socket, {
        type: 'random_match:matched',
        sessionId: matched.sessionId,
        peerProfile: matched.initiatorSession.peer.profile,
        role: 'initiator',
      });
      this.sendJson(initiatorClient.socket, {
        type: 'session:state',
        session: matched.initiatorSession,
      });

      this.sendJson(inviteeClient.socket, {
        type: 'random_match:matched',
        sessionId: matched.sessionId,
        peerProfile: matched.inviteeSession.peer.profile,
        role: 'invitee',
      });
      this.sendJson(inviteeClient.socket, {
        type: 'session:state',
        session: matched.inviteeSession,
      });
    } catch (error) {
      // Notify current caller and leave queue clean
      if (error instanceof DomainError) {
        this.sendJson(client.socket, {
          type: 'error',
          code: error.code,
          error: error.message,
        });
      } else {
        console.error('Random match session creation failed:', error);
        this.sendJson(client.socket, {
          type: 'error',
          code: 'RANDOM_MATCH_FAILED',
          error: 'Could not start your match right now. Please tap Random Match again.',
        });
      }
    }
  }

  private handleSocketClose(socket: WebSocket) {
    const client = this.clientBySocket.get(socket);
    if (!client) return;

    this.randomMatchQueue.leave(client.userId);
    this.clientBySocket.delete(socket);
    if (this.clientsByUserId.get(client.userId)?.socket === socket) {
      this.clientsByUserId.delete(client.userId);
    }

    const joinedSessions = Array.from(client.sessionIds);
    client.sessionIds.clear();

    for (const sessionId of joinedSessions) {
      this.rooms.get(sessionId)?.delete(client.userId);
      if (this.rooms.get(sessionId)?.size === 0) {
        this.rooms.delete(sessionId);
      }

      void this.handleParticipantDisconnect(sessionId, client.userId);
    }
  }

  private async handleParticipantDisconnect(sessionId: string, disconnectedUserId: string) {
    try {
      const detail = await getSessionDetailForUser(disconnectedUserId, sessionId);
      if (
        detail.status === 'ended' ||
        detail.status === 'failed' ||
        detail.status === 'expired' ||
        detail.status === 'invitation_pending'
      ) {
        return;
      }

      // Mark session reconnecting and start grace window
      const updated = await recordSessionTransportTransition({
        sessionId,
        actorUserId: disconnectedUserId,
        targetStatus: 'reconnecting',
        eventType: 'participant_disconnected',
        markActorReconnecting: true,
      });

      const peerId =
        detail.initiatorId === disconnectedUserId ? detail.inviteeId : detail.initiatorId;

      if (updated) {
        await this.broadcastSessionState(sessionId, [detail.initiatorId, detail.inviteeId]);
      }

      this.notifyUser(peerId, {
        type: 'peer:reconnecting',
        sessionId,
        graceMs: this.reconnectGraceMs,
      });

      const timerKey = `${sessionId}:${disconnectedUserId}`;
      const existing = this.reconnectTimers.get(timerKey);
      if (existing) clearTimeout(existing);

      const timer = setTimeout(() => {
        this.reconnectTimers.delete(timerKey);
        void this.expireDisconnectedParticipant(sessionId, disconnectedUserId, peerId);
      }, this.reconnectGraceMs);
      timer.unref();
      this.reconnectTimers.set(timerKey, timer);
    } catch {
      // Session may already be deleted or inaccessible
    }
  }

  private async expireDisconnectedParticipant(
    sessionId: string,
    disconnectedUserId: string,
    peerId: string
  ) {
    try {
      // If user reconnected back to this session, do nothing
      const activeClient = this.clientsByUserId.get(disconnectedUserId);
      if (activeClient && activeClient.sessionIds.has(sessionId)) {
        return;
      }

      const failed = await recordSessionTransportTransition({
        sessionId,
        actorUserId: disconnectedUserId,
        targetStatus: 'failed',
        eventType: 'reconnect_timeout',
        endReason: 'peer_disconnected',
      });

      if (failed) {
        this.broadcastSessionTerminated(
          sessionId,
          [disconnectedUserId, peerId],
          'peer_disconnected',
          'failed'
        );
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  private runHeartbeatSweep() {
    for (const [socket, client] of this.clientBySocket.entries()) {
      if (!client.isAlive) {
        client.missedHeartbeats += 1;
        if (client.missedHeartbeats >= 2) {
          try {
            socket.terminate();
          } catch {
            // Ignore
          }
          this.handleSocketClose(socket);
          continue;
        }
      } else {
        client.missedHeartbeats = 0;
      }
      client.isAlive = false;
      try {
        socket.ping();
      } catch {
        // Ignore
      }
    }
  }

  private async runExpirationSweep() {
    if (this.expirationSweepInFlight) return;
    // Avoid polling PostgreSQL on a background timer when no live users or rooms are connected.
    // On-demand HTTP session routes already expire stale rows whenever a user interacts.
    if (this.clientsByUserId.size === 0 && this.rooms.size === 0) return;

    this.expirationSweepInFlight = true;
    try {
      const expiredList = await expireStaleSessionsAndInvitations(new Date(), {
        backgroundSweep: true,
      });
      for (const item of expiredList) {
        this.broadcastSessionTerminated(
          item.sessionId,
          [item.initiatorId, item.inviteeId],
          item.reason,
          'expired'
        );
      }
    } catch {
      // Keep periodic sweep resilient
    } finally {
      this.expirationSweepInFlight = false;
    }
  }

  public emitFeedNotification(
    recipientUserId: string,
    payload: {
      notification: Record<string, unknown>;
      unreadCount: number;
    }
  ): void {
    this.notifyUser(recipientUserId, {
      type: 'feed:notification',
      notification: payload.notification,
      unreadCount: payload.unreadCount,
    });
  }

  public emitFeedUnreadUpdated(recipientUserId: string, unreadCount: number): void {
    this.notifyUser(recipientUserId, {
      type: 'feed:unread_updated',
      unreadCount,
    });
  }

  public getStats() {
    return {
      connectedUsers: this.clientsByUserId.size,
      activeRooms: this.rooms.size,
    };
  }

  public async shutdown(): Promise<void> {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.expirationTimer) {
      clearInterval(this.expirationTimer);
      this.expirationTimer = null;
    }
    for (const timer of this.reconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.reconnectTimers.clear();

    if (this.attachedServer && this.upgradeHandler) {
      this.attachedServer.off('upgrade', this.upgradeHandler);
      this.attachedServer = null;
      this.upgradeHandler = null;
    }

    for (const socket of this.wss.clients) {
      try {
        socket.close(1001, 'SERVER_SHUTDOWN');
      } catch {
        // Ignore
      }
    }

    await new Promise<void>((resolve) => {
      this.wss.close(() => resolve());
    });

    this.clientsByUserId.clear();
    this.clientBySocket.clear();
    this.rooms.clear();
    this.randomMatchQueue.clear();
  }
}

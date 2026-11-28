import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { auth } from '../../lib/firebase';
import {
  SignalingClient,
  type SignalingConnectionState,
} from '../../lib/signaling-client';
import type { ServerWsEvent } from './types';

type WsEventListener = (event: ServerWsEvent) => void;

interface SignalingContextValue {
  status: SignalingConnectionState;
  rttMs: number | null;
  send: (payload: Record<string, unknown>) => boolean;
  setActiveSession: (sessionId: string | null) => void;
  subscribe: (listener: WsEventListener) => () => void;
  reconnect: () => void;
}

const SignalingContext = createContext<SignalingContextValue | null>(null);

export function SignalingProvider({ children }: { children: ReactNode }) {
  const { firebaseUser, accountBundle } = useAuth();
  const [status, setStatus] = useState<SignalingConnectionState>('disconnected');
  const [rttMs, setRttMs] = useState<number | null>(null);

  const clientRef = useRef<SignalingClient | null>(null);
  const listenersRef = useRef<Set<WsEventListener>>(new Set());
  const activeSessionRef = useRef<string | null>(null);

  const isEligible = Boolean(
    firebaseUser &&
      accountBundle &&
      accountBundle.account.ageVerified18Plus &&
      accountBundle.account.onboardingCompleted &&
      accountBundle.account.accountStatus === 'active'
  );

  useEffect(() => {
    if (!isEligible) {
      if (clientRef.current) {
        clientRef.current.disconnect();
        clientRef.current = null;
      }
      setStatus('disconnected');
      setRttMs(null);
      return;
    }

    const client = new SignalingClient({
      getToken: async () => {
        const user = auth.currentUser ?? firebaseUser;
        if (!user) return null;
        return user.getIdToken();
      },
      onStatusChange: (nextStatus, nextRtt) => {
        setStatus(nextStatus);
        setRttMs(nextRtt);
      },
      onEvent: (event) => {
        for (const listener of listenersRef.current) {
          try {
            listener(event);
          } catch (err) {
            console.error('Signaling event subscriber error:', err);
          }
        }
      },
    });

    clientRef.current = client;
    if (activeSessionRef.current) {
      client.setActiveSession(activeSessionRef.current);
    }
    client.connect();

    return () => {
      client.disconnect();
      if (clientRef.current === client) {
        clientRef.current = null;
      }
    };
  }, [isEligible, firebaseUser]);

  const send = useCallback((payload: Record<string, unknown>): boolean => {
    return clientRef.current ? clientRef.current.send(payload) : false;
  }, []);

  const setActiveSession = useCallback((sessionId: string | null) => {
    activeSessionRef.current = sessionId;
    clientRef.current?.setActiveSession(sessionId);
  }, []);

  const subscribe = useCallback((listener: WsEventListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const reconnect = useCallback(() => {
    clientRef.current?.connect();
  }, []);

  const value = useMemo<SignalingContextValue>(
    () => ({
      status,
      rttMs,
      send,
      setActiveSession,
      subscribe,
      reconnect,
    }),
    [status, rttMs, send, setActiveSession, subscribe, reconnect]
  );

  return <SignalingContext.Provider value={value}>{children}</SignalingContext.Provider>;
}

export function useSignaling(): SignalingContextValue {
  const ctx = useContext(SignalingContext);
  if (!ctx) {
    throw new Error('useSignaling must be used inside SignalingProvider');
  }
  return ctx;
}

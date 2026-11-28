import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, Video, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { useRouter } from '../../router/RouterProvider';
import { useToast } from '../ui/Toast';
import { Button } from '../ui/Button';
import { ProfileAvatar } from '../social/ProfileDetailModal';
import { useSignaling } from './SignalingProvider';
import type { SessionInvitationSummaryData, SessionsOverviewData } from './types';

function computeSecondsLeft(expiresAt: string, nowMs: number): number {
  const exp = new Date(expiresAt).getTime();
  if (Number.isNaN(exp)) return 0;
  return Math.max(0, Math.ceil((exp - nowMs) / 1000));
}

export function IncomingInviteBanner() {
  const { firebaseUser, accountBundle, apiFetch } = useAuth();
  const { route, navigate } = useRouter();
  const { pushToast } = useToast();
  const { subscribe } = useSignaling();

  const [invitations, setInvitations] = useState<SessionInvitationSummaryData[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busySessionId, setBusySessionId] = useState<string | null>(null);

  const isEligible = Boolean(
    firebaseUser &&
      accountBundle &&
      accountBundle.account.ageVerified18Plus &&
      accountBundle.account.onboardingCompleted &&
      accountBundle.account.accountStatus === 'active'
  );

  const fetchIncoming = useCallback(async () => {
    if (!isEligible) {
      setInvitations([]);
      return;
    }
    try {
      const overview = await apiFetch<SessionsOverviewData>('/api/sessions');
      setInvitations(overview.incomingInvitations);
    } catch {
      // Non-blocking background refresh
    }
  }, [apiFetch, isEligible]);

  useEffect(() => {
    void fetchIncoming();
  }, [fetchIncoming]);

  useEffect(() => {
    if (!isEligible) return;
    return subscribe((event) => {
      if (event.type === 'invitation:received') {
        void fetchIncoming();
        pushToast({
          tone: 'info',
          title: `Session invite from ${event.fromProfile.displayName}`,
          description: event.note || 'Accept within 60 seconds to enter the preparation screen.',
        });
      } else if (event.type === 'session:terminated') {
        setInvitations((prev) => prev.filter((inv) => inv.sessionId !== event.sessionId));
      } else if (event.type === 'session:state') {
        setInvitations((prev) => prev.filter((inv) => inv.sessionId !== event.session.sessionId));
      }
    });
  }, [isEligible, subscribe, fetchIncoming, pushToast]);

  // 1-second live countdown ticker while an incoming invite is active
  useEffect(() => {
    if (invitations.length === 0) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setInvitations((prev) => prev.filter((inv) => computeSecondsLeft(inv.expiresAt, current) > 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [invitations.length]);

  const activeInvite = invitations.find((inv) => {
    if (route.screen === 'connection-session' && route.params.id === inv.sessionId) {
      return false;
    }
    return computeSecondsLeft(inv.expiresAt, nowMs) > 0;
  });

  if (!isEligible || !activeInvite) {
    return null;
  }

  const secondsLeft = computeSecondsLeft(activeInvite.expiresAt, nowMs);

  const handleAccept = async () => {
    setBusySessionId(activeInvite.sessionId);
    try {
      await apiFetch(`/api/sessions/${encodeURIComponent(activeInvite.sessionId)}/accept`, {
        method: 'POST',
      });
      setInvitations((prev) => prev.filter((i) => i.sessionId !== activeInvite.sessionId));
      navigate(`/session/${activeInvite.sessionId}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not accept invitation',
        description: err instanceof Error ? err.message : 'The invitation may have expired.',
      });
      void fetchIncoming();
    } finally {
      setBusySessionId(null);
    }
  };

  const handleDecline = async () => {
    setBusySessionId(activeInvite.sessionId);
    try {
      await apiFetch(`/api/sessions/${encodeURIComponent(activeInvite.sessionId)}/reject`, {
        method: 'POST',
      });
      setInvitations((prev) => prev.filter((i) => i.sessionId !== activeInvite.sessionId));
      pushToast({
        tone: 'info',
        title: `Declined session invite from ${activeInvite.otherProfile.displayName}`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not decline invitation',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
      void fetchIncoming();
    } finally {
      setBusySessionId(null);
    }
  };

  return (
    <div
      role="region"
      aria-label="Incoming session invitation"
      className="mb-6 rounded-2xl bg-surface border-2 border-shutter p-4 shadow-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <ProfileAvatar
          displayName={activeInvite.otherProfile.displayName}
          avatarUrl={activeInvite.otherProfile.avatarUrl}
        />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-shutter">
              <Video className="w-3.5 h-3.5" aria-hidden="true" />
              Incoming Real-Time Session Invite
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-muted">
              <Clock className="w-3 h-3" aria-hidden="true" />
              {secondsLeft}s left
            </span>
          </div>
          <p className="font-display text-base font-semibold text-ink truncate">
            {activeInvite.otherProfile.displayName}{' '}
            <span className="font-mono text-xs font-normal text-muted">
              @{activeInvite.otherProfile.username}
            </span>
          </p>
          {activeInvite.note ? (
            <p className="text-sm text-ink-secondary line-clamp-2">&ldquo;{activeInvite.note}&rdquo;</p>
          ) : (
            <p className="text-xs text-muted">
              Camera &amp; microphone remain off until you explicitly enable them.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          size="sm"
          variant="primary"
          loading={busySessionId === activeInvite.sessionId}
          icon={<Check className="w-4 h-4" />}
          onClick={() => void handleAccept()}
        >
          Accept &amp; Prepare
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={busySessionId === activeInvite.sessionId}
          icon={<X className="w-4 h-4" />}
          onClick={() => void handleDecline()}
        >
          Decline
        </Button>
      </div>
    </div>
  );
}

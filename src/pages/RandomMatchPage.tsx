import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, CameraOff, Loader2, MessageCircle, MicOff, ShieldCheck, Shuffle, X } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { ProfileAvatar } from '../components/social/ProfileDetailModal';
import { useSignaling } from '../components/session/SignalingProvider';
import { useRouter } from '../router/RouterProvider';
import type { PublicProfileProjection } from '../lib/validation';

type MatchStatus = 'idle' | 'searching' | 'matched';

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function RandomMatchPage() {
  const { route, navigate } = useRouter();
  const { status: wsStatus, send, subscribe, reconnect } = useSignaling();

  const [matchStatus, setMatchStatus] = useState<MatchStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeSessionConflictId, setActiveSessionConflictId] = useState<string | null>(null);
  const [matchedPeer, setMatchedPeer] = useState<PublicProfileProjection | null>(null);

  const inQueueRef = useRef(false);
  const autoStartTriggeredRef = useRef(false);
  const redirectTimerRef = useRef<number | null>(null);

  const shouldAutostart = route.searchParams.get('autostart') === '1';

  const startSearching = useCallback(() => {
    setErrorMessage('');
    setActiveSessionConflictId(null);

    if (wsStatus !== 'connected') {
      reconnect();
      setErrorMessage('Connecting to live matching right now — try tapping Random Match again in a moment.');
      return;
    }

    const sent = send({ type: 'random_match:join' });
    if (!sent) {
      setErrorMessage('Unable to join the matching queue right now. Please try again.');
      return;
    }

    inQueueRef.current = true;
    setElapsedSeconds(0);
    setMatchStatus('searching');
  }, [wsStatus, send, reconnect]);

  const cancelSearching = useCallback(() => {
    if (inQueueRef.current) {
      send({ type: 'random_match:leave' });
      inQueueRef.current = false;
    }
    setMatchStatus('idle');
    setElapsedSeconds(0);
  }, [send]);

  // Support ?autostart=1 (for example when clicking "Next Match" from a session)
  useEffect(() => {
    if (shouldAutostart && wsStatus === 'connected' && !autoStartTriggeredRef.current) {
      autoStartTriggeredRef.current = true;
      startSearching();
    }
  }, [shouldAutostart, wsStatus, startSearching]);

  // Elapsed timer while waiting in queue
  useEffect(() => {
    if (matchStatus !== 'searching') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [matchStatus]);

  // Subscribe to real-time WebSocket matchmaking events
  useEffect(() => {
    return subscribe((event) => {
      if (event.type === 'random_match:queued') {
        inQueueRef.current = true;
        setMatchStatus('searching');
        setErrorMessage('');
        return;
      }

      if (event.type === 'random_match:left') {
        inQueueRef.current = false;
        setMatchStatus((prev) => (prev === 'matched' ? prev : 'idle'));
        return;
      }

      if (event.type === 'random_match:matched') {
        inQueueRef.current = false;
        setMatchedPeer(event.peerProfile);
        setMatchStatus('matched');
        setErrorMessage('');

        // Brief visual confirmation before jumping straight into live chat & voice/video room
        redirectTimerRef.current = window.setTimeout(() => {
          navigate(`/session/${encodeURIComponent(event.sessionId)}?randomMatch=1`);
        }, 450);
        return;
      }

      if (event.type === 'error') {
        if (event.code === 'ALREADY_IN_SESSION') {
          inQueueRef.current = false;
          setMatchStatus('idle');
          setActiveSessionConflictId(event.sessionId ?? null);
          setErrorMessage(event.error);
        } else if (
          event.code === 'RANDOM_MATCH_FAILED' ||
          event.code === 'PARTICIPANT_IN_ACTIVE_SESSION' ||
          event.code === 'INTERACTION_BLOCKED' ||
          event.code === 'ACCOUNT_INELIGIBLE'
        ) {
          inQueueRef.current = false;
          setMatchStatus('idle');
          setErrorMessage(event.error);
        }
      }
    });
  }, [subscribe, navigate]);

  // Leave queue cleanly if user navigates away while waiting
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
      if (inQueueRef.current) {
        send({ type: 'random_match:leave' });
        inQueueRef.current = false;
      }
    };
  }, [send]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Random Match"
        description="Match with someone online and start talking right away."
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate('/discover')}>
            Browse Discover
          </Button>
        }
      />

      <div className="max-w-xl mx-auto space-y-5">
        {wsStatus !== 'connected' ? (
          <Alert tone="warning" title="Connecting to live matching...">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>Reconnecting to the live matching server.</span>
              <Button size="sm" variant="secondary" onClick={reconnect}>
                Retry
              </Button>
            </div>
          </Alert>
        ) : null}

        {errorMessage ? (
          <Alert tone="danger" title="Could not start match">
            <div className="space-y-3">
              <p>{errorMessage}</p>
              {activeSessionConflictId ? (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => navigate(`/session/${encodeURIComponent(activeSessionConflictId)}`)}
                >
                  Open Active Session
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}

        <Surface padding="lg" className="text-center space-y-6">
          {matchStatus === 'idle' ? (
            <>
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-subtle border border-hairline text-shutter mx-auto">
                <Shuffle className="w-7 h-7" aria-hidden="true" />
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Meet someone live right now
                </h2>
                <p className="text-sm text-muted leading-relaxed">
                  Tap below to pair with another member online. You&apos;ll enter a private room
                  where you can chat, talk by voice, turn on camera, or snap photostrips together.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  data-testid="random-match-start-btn"
                  disabled={wsStatus !== 'connected'}
                  icon={<Shuffle className="w-4 h-4" />}
                  onClick={startSearching}
                >
                  Random Match
                </Button>
              </div>

              <div className="pt-4 border-t border-hairline grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                <div className="flex items-start gap-2.5 text-xs text-muted">
                  <MessageCircle className="w-4 h-4 text-ink shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Instant live text chat &amp; 1-tap voice</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-muted">
                  <CameraOff className="w-4 h-4 text-ink shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Camera &amp; mic stay off until you choose</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-muted">
                  <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Skip, leave, or block in one tap</span>
                </div>
              </div>
            </>
          ) : null}

          {matchStatus === 'searching' ? (
            <>
              <div className="relative inline-flex items-center justify-center w-20 h-20 mx-auto">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-shutter/15 animate-ping"
                />
                <span className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-subtle border border-shutter/40 text-shutter">
                  <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
                </span>
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Finding someone online...
                </h2>
                <p className="text-sm text-muted leading-relaxed">
                  You&apos;ll be connected automatically as soon as another person taps Random Match.
                </p>
                <p className="font-mono text-xs text-muted tabular-nums">
                  Waiting · {formatElapsed(elapsedSeconds)}
                </p>
              </div>

              <div className="flex justify-center pt-1">
                <Button
                  variant="secondary"
                  size="md"
                  data-testid="random-match-cancel-btn"
                  icon={<X className="w-4 h-4" />}
                  onClick={cancelSearching}
                >
                  Cancel
                </Button>
              </div>

              <p className="text-xs text-muted flex items-center justify-center gap-1.5 pt-2">
                <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Your mic and camera stay off until you enable them inside the room.</span>
              </p>
            </>
          ) : null}

          {matchStatus === 'matched' && matchedPeer ? (
            <>
              <div className="flex justify-center">
                <ProfileAvatar
                  displayName={matchedPeer.displayName}
                  avatarUrl={matchedPeer.avatarUrl}
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-success">Match found</p>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {matchedPeer.displayName}
                </h2>
                <p className="text-xs font-mono text-muted">@{matchedPeer.username}</p>
              </div>

              <p className="text-sm text-muted">Opening your live room...</p>
            </>
          ) : null}
        </Surface>
      </div>
    </div>
  );
}

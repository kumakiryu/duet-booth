import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ban,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  FlipHorizontal2,
  Mic,
  MicOff,
  Moon,
  PhoneOff,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Users,
  Video,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { PageHeader, type SubNavLink } from '../components/layout/PageHeader';
import { resolveApiUrl } from '../lib/runtime-config';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useRouter } from '../router/RouterProvider';
import { useAuth } from '../auth/AuthProvider';
import { useTheme } from '../theme/ThemeProvider';
import { auth } from '../lib/firebase';
import {
  BlockUserModal,
  ProfileAvatar,
  ReportUserModal,
} from '../components/social/ProfileDetailModal';
import type { EstablishedConnectionData } from '../components/social/types';
import { SessionInviteModal } from '../components/session/SessionInviteModal';
import { useSignaling } from '../components/session/SignalingProvider';
import {
  isTerminalSessionStatus,
  type IceConfigData,
  type SessionDetailData,
  type SessionsOverviewData,
  type WebRtcDiagnostics,
} from '../components/session/types';
import {
  LocalMediaController,
  type MediaPermissionSnapshot,
  type MediaPermissionState,
} from '../lib/media-permissions';
import {
  WebRTCPeerManager,
  createInitialDiagnostics,
} from '../lib/webrtc-manager';
import type { SessionStatus } from '../lib/session';
import {
  CameraDeviceManager,
  type CameraDeviceSnapshot,
} from '../lib/photobooth/camera-manager';
import {
  PhotoCaptureService,
  PhotoResourceRegistry,
} from '../lib/photobooth/photo-capture';
import { PhotoCompositionService } from '../lib/photobooth/composition';
import { SyncCaptureCoordinator } from '../lib/photobooth/sync-coordinator';
import type { CaptureSequenceSnapshot } from '../lib/photobooth/types';
import { PhotoboothCapturePanel } from '../components/photobooth/PhotoboothCapturePanel';
import {
  buildStudioPayloadFromCapture,
  saveStudioHandoffSession,
} from '../lib/studio/handoff-store';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function useSessionSubNav(): readonly SubNavLink[] {
  return [
    { label: 'Connections', to: '/connections', active: false },
    { label: 'Connection Requests', to: '/connections/requests', active: false },
    { label: 'Session Lobby', to: '/session/preview', active: true },
  ];
}

function formatSessionStatusLabel(status: SessionStatus): string {
  switch (status) {
    case 'invitation_pending':
      return 'Invitation Pending';
    case 'invitation_accepted':
      return 'Accepted · Preparing';
    case 'ready':
      return 'Ready for Consent';
    case 'connecting':
      return 'Connecting P2P';
    case 'connected':
      return 'Connected';
    case 'reconnecting':
      return 'Reconnecting';
    case 'ended':
      return 'Ended';
    case 'failed':
      return 'Connection Failed';
    case 'expired':
      return 'Expired';
  }
}

function formatEndReason(reason: string | null): string {
  switch (reason) {
    case 'participant_left':
      return 'A participant left the session.';
    case 'invitation_declined':
      return 'The session invitation was declined.';
    case 'invitation_canceled':
      return 'The session invitation was canceled by the sender.';
    case 'invitation_expired':
      return 'The 60-second invitation window expired without a response.';
    case 'session_timeout':
      return 'The session reached its maximum duration and closed automatically.';
    case 'reconnect_timeout':
      return 'Peer did not reconnect within the 15-second reconnection window.';
    case 'blocked':
      return 'Session terminated immediately due to a safety block.';
    case 'account_deleted':
      return 'Session ended because a participant account was removed.';
    case 'connection_failed':
      return 'Peer-to-peer WebRTC transport could not be established.';
    default:
      return reason
        ? `Session closed (${reason.replace(/_/g, ' ')}).`
        : 'Session closed cleanly.';
  }
}

function formatMediaPermissionLabel(
  kind: 'Camera' | 'Microphone',
  state: MediaPermissionState,
  enabled: boolean
): { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' } {
  if (state === 'requesting') {
    return { label: `Requesting ${kind.toLowerCase()}...`, tone: 'warning' };
  }
  if (state === 'denied') {
    return { label: 'Permission Denied', tone: 'danger' };
  }
  if (state === 'unavailable') {
    return { label: 'Device Unavailable', tone: 'danger' };
  }
  if (enabled) {
    return { label: kind === 'Camera' ? 'Granted · Live' : 'Granted · Active', tone: 'success' };
  }
  if (state === 'granted') {
    return { label: kind === 'Camera' ? 'Granted · Off' : 'Granted · Muted', tone: 'neutral' };
  }
  return {
    label: kind === 'Camera' ? 'Off · Default Disabled' : 'Muted · Default Disabled',
    tone: 'neutral',
  };
}

function formatTransportStatus(
  sessionStatus: SessionStatus,
  bothConsented: boolean,
  diag: WebRtcDiagnostics
): { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' } {
  if (isTerminalSessionStatus(sessionStatus)) {
    return { label: 'Closed · Tracks Released', tone: 'neutral' };
  }
  if (!bothConsented) {
    return { label: 'Blocked · Awaiting Mutual Consent', tone: 'neutral' };
  }
  if (diag.peerConnectionState === 'connected') {
    return {
      label: diag.usingRelay ? 'Connected · TURN Relay (DTLS)' : 'Connected · Direct P2P (DTLS)',
      tone: 'success',
    };
  }
  if (diag.peerConnectionState === 'failed' || diag.iceConnectionState === 'failed') {
    return { label: 'ICE Failed · Retry Available', tone: 'danger' };
  }
  if (
    sessionStatus === 'reconnecting' ||
    diag.peerConnectionState === 'disconnected' ||
    diag.iceConnectionState === 'disconnected'
  ) {
    return { label: 'Reconnecting ICE...', tone: 'warning' };
  }
  if (diag.peerConnectionState === 'connecting' || diag.peerConnectionState === 'new') {
    return { label: 'Negotiating SDP / ICE...', tone: 'warning' };
  }
  return { label: 'Idle · Ready to Negotiate', tone: 'neutral' };
}

function toneTextClass(tone: 'neutral' | 'success' | 'warning' | 'danger'): string {
  switch (tone) {
    case 'success':
      return 'text-success';
    case 'warning':
      return 'text-warning';
    case 'danger':
      return 'text-danger';
    default:
      return 'text-ink';
  }
}

function computeSecondsLeft(expiresAt: string, nowMs: number): number {
  const ts = new Date(expiresAt).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.ceil((ts - nowMs) / 1000));
}

function formatShortTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function SessionHubView() {
  const { apiFetch } = useAuth();
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { status: wsStatus, rttMs: wsRttMs, subscribe } = useSignaling();
  const subNav = useSessionSubNav();

  const [overview, setOverview] = useState<SessionsOverviewData | null>(null);
  const [connections, setConnections] = useState<EstablishedConnectionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [inviteTarget, setInviteTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);

  const loadHub = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sessRes, connRes] = await Promise.all([
        apiFetch<SessionsOverviewData>('/api/sessions'),
        apiFetch<{ connections: EstablishedConnectionData[] }>('/api/connections'),
      ]);
      setOverview(sessRes);
      setConnections(connRes.connections);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load real-time sessions.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadHub();
  }, [loadHub]);

  useEffect(() => {
    return subscribe((event) => {
      if (
        event.type === 'invitation:received' ||
        event.type === 'invitation:accepted' ||
        event.type === 'session:terminated'
      ) {
        void loadHub();
      }
    });
  }, [subscribe, loadHub]);

  const hasTimedInvites = Boolean(
    (overview?.incomingInvitations.length ?? 0) > 0 ||
      (overview?.outgoingInvitations.length ?? 0) > 0
  );

  useEffect(() => {
    if (!hasTimedInvites) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasTimedInvites]);

  const handleInviteAction = async (
    sessionId: string,
    action: 'accept' | 'reject' | 'cancel'
  ) => {
    setBusyId(`${sessionId}:${action}`);
    try {
      await apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/${action}`, {
        method: 'POST',
      });
      if (action === 'accept') {
        navigate(`/session/${sessionId}`);
        return;
      }
      pushToast({
        tone: 'info',
        title: action === 'reject' ? 'Session invitation declined' : 'Session invitation canceled',
      });
      await loadHub();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
      await loadHub();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Phase 4 · Real-Time WebRTC Transport"
        title="Session Lobby"
        description="Invite accepted mutual connections into a private 1-on-1 real-time WebRTC session with explicit camera & microphone consent."
        subNav={subNav}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => void loadHub()}
          >
            Refresh
          </Button>
        }
      />

      {/* Live Signaling Connection Summary */}
      <Surface padding="md" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
            {wsStatus === 'connected' ? (
              <Wifi className="w-5 h-5 text-success" aria-hidden="true" />
            ) : (
              <WifiOff className="w-5 h-5 text-warning" aria-hidden="true" />
            )}
          </div>
          <div>
            <p className="text-xs font-mono text-muted uppercase tracking-wide">
              WebSocket Signaling Channel
            </p>
            <p className="text-sm font-medium text-ink capitalize">
              {wsStatus === 'connected'
                ? `Authenticated & Ready${wsRttMs !== null ? ` · ${wsRttMs} ms RTT` : ''}`
                : wsStatus.replace(/_/g, ' ')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-success" aria-hidden="true" />
            Camera &amp; Mic off by default
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-shutter" aria-hidden="true" />
            60s invite TTL
          </span>
        </div>
      </Surface>

      {error ? (
        <Alert tone="danger" title="Could not load sessions">
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
          <Surface padding="md" className="space-y-3">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-14 w-full" />
          </Surface>
          <Surface padding="md" className="space-y-3">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-14 w-full" />
          </Surface>
        </div>
      ) : (
        <>
          {/* Active Session Resume Card */}
          {overview?.activeSession ? (
            <Surface padding="md" className="border-2 border-shutter space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <ProfileAvatar
                    displayName={overview.activeSession.peer.profile.displayName}
                    avatarUrl={overview.activeSession.peer.profile.avatarUrl}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-shutter uppercase tracking-wide">
                      Active Session · {formatSessionStatusLabel(overview.activeSession.status)}
                    </p>
                    <h2 className="font-display text-lg font-semibold text-ink truncate">
                      {overview.activeSession.peer.profile.displayName}{' '}
                      <span className="font-mono text-xs font-normal text-muted">
                        @{overview.activeSession.peer.profile.username}
                      </span>
                    </h2>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    icon={<Video className="w-4 h-4" />}
                    onClick={() => navigate(`/session/${overview.activeSession!.sessionId}`)}
                  >
                    Open Session
                  </Button>
                </div>
              </div>
            </Surface>
          ) : null}

          {/* Incoming & Outgoing Invitations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Surface padding="md" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-ink">
                  Incoming Invitations ({overview?.incomingInvitations.length ?? 0})
                </h2>
              </div>
              {overview && overview.incomingInvitations.length > 0 ? (
                <div className="space-y-3">
                  {overview.incomingInvitations.map((inv) => {
                    const secLeft = computeSecondsLeft(inv.expiresAt, nowMs);
                    return (
                      <div
                        key={inv.invitationId}
                        className="rounded-xl bg-subtle border border-hairline p-3.5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <ProfileAvatar
                              displayName={inv.otherProfile.displayName}
                              avatarUrl={inv.otherProfile.avatarUrl}
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-sm text-ink truncate">
                                {inv.otherProfile.displayName}
                              </p>
                              <p className="text-xs font-mono text-muted">
                                @{inv.otherProfile.username} · {secLeft}s left
                              </p>
                            </div>
                          </div>
                        </div>
                        {inv.note ? (
                          <p className="text-sm text-ink-secondary">&ldquo;{inv.note}&rdquo;</p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            loading={busyId === `${inv.sessionId}:accept`}
                            disabled={Boolean(busyId) || secLeft === 0}
                            icon={<Check className="w-3.5 h-3.5" />}
                            onClick={() => void handleInviteAction(inv.sessionId, 'accept')}
                          >
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={busyId === `${inv.sessionId}:reject`}
                            disabled={Boolean(busyId)}
                            icon={<X className="w-3.5 h-3.5" />}
                            onClick={() => void handleInviteAction(inv.sessionId, 'reject')}
                          >
                            Decline
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted">
                  No incoming real-time session invitations right now.
                </p>
              )}
            </Surface>

            <Surface padding="md" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-ink">
                  Outgoing Invitations ({overview?.outgoingInvitations.length ?? 0})
                </h2>
              </div>
              {overview && overview.outgoingInvitations.length > 0 ? (
                <div className="space-y-3">
                  {overview.outgoingInvitations.map((inv) => {
                    const secLeft = computeSecondsLeft(inv.expiresAt, nowMs);
                    return (
                      <div
                        key={inv.invitationId}
                        className="rounded-xl bg-subtle border border-hairline p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <ProfileAvatar
                              displayName={inv.otherProfile.displayName}
                              avatarUrl={inv.otherProfile.avatarUrl}
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-sm text-ink truncate">
                                {inv.otherProfile.displayName}
                              </p>
                              <p className="text-xs font-mono text-muted">
                                @{inv.otherProfile.username} · {secLeft}s remaining
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => navigate(`/session/${inv.sessionId}`)}
                            >
                              Open
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              loading={busyId === `${inv.sessionId}:cancel`}
                              disabled={Boolean(busyId)}
                              onClick={() => void handleInviteAction(inv.sessionId, 'cancel')}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted">
                  No outgoing session invitations waiting for response.
                </p>
              )}
            </Surface>
          </div>

          {/* Start a Real-Time Session with Mutual Connections */}
          <section className="space-y-4" aria-labelledby="start-session-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="start-session-heading" className="font-display text-lg font-semibold text-ink">
                Start a Real-Time Session
              </h2>
              <span className="text-xs text-muted">Mutual connections only</span>
            </div>

            {connections.length === 0 ? (
              <EmptyState
                icon={<Users className="w-5 h-5" aria-hidden="true" />}
                kicker="Mutual Connections Required"
                title="Connect with someone before starting a session"
                description="DuetBooth sessions are strictly 1-on-1 between mutually accepted adult connections. Discover members with shared interests to build your Connections list."
                action={
                  <Button variant="primary" onClick={() => navigate('/discover')}>
                    Explore Discover
                  </Button>
                }
                secondaryAction={
                  <Button variant="secondary" onClick={() => navigate('/connections')}>
                    Manage Connections
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {connections.map((conn) => (
                  <Surface
                    key={conn.connectionId}
                    padding="md"
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ProfileAvatar
                        displayName={conn.profile.displayName}
                        avatarUrl={conn.profile.avatarUrl}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-semibold text-ink truncate">
                          {conn.profile.displayName}
                        </p>
                        <p className="text-xs font-mono text-muted truncate">
                          @{conn.profile.username}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Video className="w-3.5 h-3.5" />}
                      onClick={() =>
                        setInviteTarget({
                          username: conn.profile.username,
                          displayName: conn.profile.displayName,
                        })
                      }
                    >
                      Invite
                    </Button>
                  </Surface>
                ))}
              </div>
            )}
          </section>

          {/* Recent Session History */}
          {overview && overview.recentHistory.length > 0 ? (
            <section className="space-y-3" aria-labelledby="history-heading">
              <h2 id="history-heading" className="font-display text-base font-semibold text-ink">
                Recent Session History
              </h2>
              <Surface padding="md" className="divide-y divide-hairline">
                {overview.recentHistory.map((item) => (
                  <div
                    key={item.sessionId}
                    className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">
                        {item.otherProfile.displayName}{' '}
                        <span className="font-mono text-xs text-muted">
                          @{item.otherProfile.username}
                        </span>
                      </p>
                      <p className="text-xs text-muted">
                        {formatSessionStatusLabel(item.status)} · {formatEndReason(item.endReason)}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-muted">
                      {formatShortTimestamp(item.endedAt ?? item.createdAt)}
                    </span>
                  </div>
                ))}
              </Surface>
            </section>
          ) : null}
        </>
      )}

      <SessionInviteModal
        open={Boolean(inviteTarget)}
        targetUsername={inviteTarget?.username ?? null}
        targetDisplayName={inviteTarget?.displayName ?? ''}
        onClose={() => setInviteTarget(null)}
      />
    </div>
  );
}

function ActiveSessionRoomView({ sessionId }: { sessionId: string }) {
  const { apiFetch, accountBundle, firebaseUser } = useAuth();
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { isDarkroom, toggleTheme } = useTheme();
  const {
    status: wsStatus,
    rttMs: wsRttMs,
    send: sendSignal,
    setActiveSession,
    subscribe,
    reconnect: reconnectWs,
  } = useSignaling();
  const subNav = useSessionSubNav();

  const [session, setSession] = useState<SessionDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [peerReconnectingNotice, setPeerReconnectingNotice] = useState<string | null>(null);
  const [mirrorLocalPreview, setMirrorLocalPreview] = useState(true);
  const [shutterFlash, setShutterFlash] = useState(false);

  // Local media permission controller + Phase 5 CameraDeviceManager (single permission & track system)
  const mediaControllerRef = useRef<LocalMediaController | null>(null);
  if (!mediaControllerRef.current) {
    mediaControllerRef.current = new LocalMediaController();
  }
  const cameraManagerRef = useRef<CameraDeviceManager | null>(null);
  if (!cameraManagerRef.current) {
    cameraManagerRef.current = new CameraDeviceManager(mediaControllerRef.current);
  }
  const [mediaSnap, setMediaSnap] = useState<MediaPermissionSnapshot>(() =>
    mediaControllerRef.current!.getSnapshot()
  );
  const [cameraSnap, setCameraSnap] = useState<CameraDeviceSnapshot>(() =>
    cameraManagerRef.current!.getSnapshot()
  );

  // Phase 5 Photo Capture, Resource Registry & Composition Services
  const photoRegistryRef = useRef<PhotoResourceRegistry | null>(null);
  if (!photoRegistryRef.current) {
    photoRegistryRef.current = new PhotoResourceRegistry();
  }
  const photoCaptureRef = useRef<PhotoCaptureService | null>(null);
  if (!photoCaptureRef.current) {
    photoCaptureRef.current = new PhotoCaptureService(photoRegistryRef.current);
  }
  const photoCompositionRef = useRef<PhotoCompositionService | null>(null);
  if (!photoCompositionRef.current) {
    photoCompositionRef.current = new PhotoCompositionService(photoRegistryRef.current);
  }

  // WebRTC transport & diagnostics
  const webrtcRef = useRef<WebRTCPeerManager | null>(null);
  const pendingSignalsRef = useRef<
    Array<
      | { type: 'webrtc:offer'; sdp: RTCSessionDescriptionInit }
      | { type: 'webrtc:answer'; sdp: RTCSessionDescriptionInit }
      | { type: 'webrtc:ice_candidate'; candidate: RTCIceCandidateInit }
      | { type: 'webrtc:ice_restart' }
    >
  >([]);
  const [iceConfig, setIceConfig] = useState<IceConfigData | null>(null);
  const iceConfigRef = useRef<IceConfigData | null>(null);
  iceConfigRef.current = iceConfig;
  const [diagnostics, setDiagnostics] = useState<WebRtcDiagnostics>(() =>
    createInitialDiagnostics(null)
  );
  const [showDiagnostics, setShowDiagnostics] = useState(true);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [remoteAudioBlocked, setRemoteAudioBlocked] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const mirrorLocalRef = useRef(mirrorLocalPreview);
  mirrorLocalRef.current = mirrorLocalPreview;

  // Phase 5 Synchronized Dual Capture Coordinator
  const captureCoordinatorRef = useRef<SyncCaptureCoordinator | null>(null);
  const captureCoordinatorSessionIdRef = useRef<string | null>(null);
  const [captureSnap, setCaptureSnap] = useState<CaptureSequenceSnapshot | null>(null);

  // Safety modals
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const sessionRef = useRef<SessionDetailData | null>(null);
  sessionRef.current = session;

  const cleanupHardwareAndTransport = useCallback(() => {
    captureCoordinatorRef.current?.handleSessionTerminated();
    photoRegistryRef.current?.revokeAll();
    const snap = mediaControllerRef.current?.stopAllTracks();
    if (snap) {
      setMediaSnap(snap);
    }
    if (cameraManagerRef.current) {
      setCameraSnap(cameraManagerRef.current.getSnapshot());
    }
    pendingSignalsRef.current = [];
    if (webrtcRef.current) {
      webrtcRef.current.close();
      webrtcRef.current = null;
    }
    setRemoteStream(null);
    setDiagnostics((prev) => ({
      ...prev,
      peerConnectionState: 'closed',
      iceConnectionState: 'closed',
      dataChannelState: 'closed',
    }));
  }, []);

  const loadSession = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiFetch<{ session: SessionDetailData }>(
        `/api/sessions/${encodeURIComponent(sessionId)}`
      );
      setSession(res.session);
      if (isTerminalSessionStatus(res.session.status)) {
        cleanupHardwareAndTransport();
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load session.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, sessionId, cleanupHardwareAndTransport]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  // Register active session with the single authenticated SignalingClient
  const activeRoomSessionId =
    session && !isTerminalSessionStatus(session.status) ? session.sessionId : null;

  useEffect(() => {
    if (!activeRoomSessionId) {
      setActiveSession(null);
      return;
    }
    setActiveSession(activeRoomSessionId);
    return () => {
      setActiveSession(null);
    };
  }, [activeRoomSessionId, setActiveSession]);

  // Cleanup all hardware tracks & peer connection on unmount or tab close
  useEffect(() => {
    const handlePageHide = () => {
      const current = sessionRef.current;
      cleanupHardwareAndTransport();
      if (current && !isTerminalSessionStatus(current.status)) {
        const user = auth.currentUser ?? firebaseUser;
        if (user) {
          void user.getIdToken().then((token) => {
            try {
              void fetch(
                resolveApiUrl(`/api/sessions/${encodeURIComponent(current.sessionId)}/terminate`),
                {
                method: 'POST',
                keepalive: true,
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ reason: 'participant_left' }),
              });
            } catch {
              // Best-effort unload termination
            }
          });
        }
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      cleanupHardwareAndTransport();
      cameraManagerRef.current?.stopDeviceMonitoring();
    };
  }, [cleanupHardwareAndTransport, firebaseUser]);

  // Monitor camera hot-plug / unplug events via CameraDeviceManager (never auto-activates camera)
  useEffect(() => {
    const mgr = cameraManagerRef.current;
    if (!mgr) return;
    mgr.startDeviceMonitoring();
    const unsub = mgr.subscribe((snap) => {
      setCameraSnap(snap);
      setMediaSnap(snap.media);
    });
    mgr.setOnActiveCameraRemoved(() => {
      void webrtcRef.current?.setVideoTrack(null, null);
      captureCoordinatorRef.current?.handleLocalCameraLost();
      if (sessionRef.current?.me.mediaConsentGranted) {
        void apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/media-consent`, {
          method: 'PATCH',
          body: JSON.stringify({ cameraEnabled: false }),
        }).catch(() => {});
      }
    });
    return () => {
      unsub();
      mgr.setOnActiveCameraRemoved(null);
    };
  }, [apiFetch, sessionId]);

  // Initialize and keep SyncCaptureCoordinator subscribed across all non-terminal session transitions
  const coordinatorSessionId = session?.sessionId ?? null;
  const coordinatorLocalUserId = session?.me.userId ?? null;

  useEffect(() => {
    if (!coordinatorSessionId || !coordinatorLocalUserId) {
      return;
    }

    let coordinator = captureCoordinatorRef.current;
    if (!coordinator || captureCoordinatorSessionIdRef.current !== coordinatorSessionId) {
      coordinator = new SyncCaptureCoordinator({
        mode: 'dual',
        sessionId: coordinatorSessionId,
        localUserId: coordinatorLocalUserId,
        sendChannelMessage: (raw) => webrtcRef.current?.sendDataChannelMessage(raw) ?? false,
        captureShot: async () => {
          const captureSvc = photoCaptureRef.current;
          const controller = mediaControllerRef.current;
          if (!captureSvc || !controller) {
            return { ok: false, localFrame: null, error: 'Capture service unavailable.' };
          }
          const localRes = await captureSvc.captureFromVideo({
            video: localVideoRef.current,
            source: 'local',
            mirrored: mirrorLocalRef.current,
            permissionGranted: controller.getSnapshot().cameraPermission === 'granted',
          });
          if (!localRes.ok) {
            return { ok: false, localFrame: null, error: localRes.error };
          }

          // Capture live remote WebRTC video preview frame if peer camera is active
          let remotePreviewFrame = null;
          if (remoteVideoRef.current && remoteVideoRef.current.readyState >= 2) {
            const remoteRes = await captureSvc.captureFromVideo({
              video: remoteVideoRef.current,
              source: 'remote_stream',
              mirrored: false,
            });
            if (remoteRes.ok) {
              remotePreviewFrame = remoteRes.frame;
            }
          }
          return {
            ok: true,
            localFrame: localRes.frame,
            remotePreviewFrame,
          };
        },
        onRevokeFrame: (frame) => {
          photoRegistryRef.current?.revoke(frame.objectUrl);
        },
        onShutterFlash: () => {
          setShutterFlash(true);
          window.setTimeout(() => setShutterFlash(false), 180);
        },
      });
      captureCoordinatorRef.current = coordinator;
      captureCoordinatorSessionIdRef.current = coordinatorSessionId;
    }

    coordinator.setLocalCameraAvailable(
      mediaControllerRef.current?.getSnapshot().cameraEnabled ?? false
    );
    if (webrtcRef.current?.getDataChannelState() === 'open') {
      coordinator.setDataChannelOpen(true);
    }

    setCaptureSnap(coordinator.getSnapshot());
    const unsub = coordinator.subscribe((snap) => {
      setCaptureSnap(snap);
    });

    return () => {
      unsub();
    };
  }, [coordinatorSessionId, coordinatorLocalUserId]);

  // Live 1-second timer during pending invitation countdown
  useEffect(() => {
    if (session?.status !== 'invitation_pending') return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.status]);

  // Subscribe to real-time WebSocket signaling events for this session
  useEffect(() => {
    return subscribe((event) => {
      if (event.type === 'session:state' && event.session.sessionId === sessionId) {
        setSession(event.session);
        if (event.session.status === 'connected' || event.session.status === 'connecting') {
          setPeerReconnectingNotice(null);
        }
        if (isTerminalSessionStatus(event.session.status)) {
          cleanupHardwareAndTransport();
        }
      } else if (event.type === 'session:terminated' && event.sessionId === sessionId) {
        cleanupHardwareAndTransport();
        setPeerReconnectingNotice(null);
        setSession((prev) =>
          prev
            ? {
                ...prev,
                status: event.status,
                endReason: event.reason,
                endedAt: new Date().toISOString(),
              }
            : prev
        );
        pushToast({
          tone: event.reason === 'blocked' ? 'error' : 'info',
          title:
            event.reason === 'blocked'
              ? 'Session terminated'
              : `Session ${event.status}`,
          description: formatEndReason(event.reason),
        });
      } else if (event.type === 'peer:reconnecting' && event.sessionId === sessionId) {
        captureCoordinatorRef.current?.handlePeerDisconnect(
          'Your partner lost signaling connectivity. Active capture sequences were safely aborted.'
        );
        setPeerReconnectingNotice(
          `Your peer lost signaling connectivity. Waiting up to ${Math.round(
            event.graceMs / 1000
          )} seconds for reconnection...`
        );
      } else if (event.type === 'webrtc:offer' && event.sessionId === sessionId) {
        if (webrtcRef.current) {
          void webrtcRef.current.handleRemoteDescription(event.sdp);
        } else {
          pendingSignalsRef.current.push({ type: 'webrtc:offer', sdp: event.sdp });
        }
      } else if (event.type === 'webrtc:answer' && event.sessionId === sessionId) {
        if (webrtcRef.current) {
          void webrtcRef.current.handleRemoteDescription(event.sdp);
        } else {
          pendingSignalsRef.current.push({ type: 'webrtc:answer', sdp: event.sdp });
        }
      } else if (event.type === 'webrtc:ice_candidate' && event.sessionId === sessionId) {
        if (webrtcRef.current) {
          void webrtcRef.current.handleRemoteIceCandidate(event.candidate);
        } else {
          pendingSignalsRef.current.push({
            type: 'webrtc:ice_candidate',
            candidate: event.candidate,
          });
        }
      } else if (event.type === 'webrtc:ice_restart' && event.sessionId === sessionId) {
        if (webrtcRef.current) {
          webrtcRef.current.handlePeerIceRestartRequest();
        } else {
          pendingSignalsRef.current.push({ type: 'webrtc:ice_restart' });
        }
      } else if (event.type === 'error' && (!event.sessionId || event.sessionId === sessionId)) {
        pushToast({
          tone: 'error',
          title: 'Signaling notice',
          description: event.error,
        });
      }
    });
  }, [subscribe, sessionId, cleanupHardwareAndTransport, pushToast]);

  // Attach local camera video stream to local preview <video> element ONLY when camera is enabled
  useEffect(() => {
    const el = localVideoRef.current;
    if (!el) return;
    const stream = mediaSnap.cameraEnabled
      ? (mediaControllerRef.current?.getVideoStream() as MediaStream | null)
      : null;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    if (stream) {
      void el.play().catch(() => {
        // Muted local video autoplay
      });
    }
  }, [
    mediaSnap.cameraEnabled,
    mediaSnap.activeVideoTrackCount,
    mediaSnap.activeVideoDeviceId,
    session?.status,
  ]);

  // Attach remote MediaStream to remote <video> and <audio> elements
  const remoteVideoTrackCount = remoteStream
    ? remoteStream.getVideoTracks().filter((t) => t.readyState === 'live').length
    : 0;
  const remoteAudioTrackCount = remoteStream
    ? remoteStream.getAudioTracks().filter((t) => t.readyState === 'live').length
    : 0;

  useEffect(() => {
    captureCoordinatorRef.current?.setLocalCameraAvailable(mediaSnap.cameraEnabled);
  }, [mediaSnap.cameraEnabled]);

  useEffect(() => {
    captureCoordinatorRef.current?.setRemoteCameraAvailable(remoteVideoTrackCount > 0);
  }, [remoteVideoTrackCount]);

  useEffect(() => {
    const videoEl = remoteVideoRef.current;
    if (videoEl) {
      videoEl.srcObject = remoteVideoTrackCount > 0 ? remoteStream : null;
      if (remoteVideoTrackCount > 0) {
        void videoEl.play().catch(() => {
          setRemoteAudioBlocked(true);
        });
      }
    }
    const audioEl = remoteAudioRef.current;
    if (audioEl) {
      audioEl.srcObject = remoteAudioTrackCount > 0 ? remoteStream : null;
      if (remoteAudioTrackCount > 0) {
        void audioEl.play().catch(() => {
          setRemoteAudioBlocked(true);
        });
      }
    }
  }, [remoteStream, remoteVideoTrackCount, remoteAudioTrackCount]);

  // Establish REAL WebRTC RTCPeerConnection once BOTH participants grant explicit consent
  const canNegotiateTransport = Boolean(
    session &&
      !isTerminalSessionStatus(session.status) &&
      session.bothConsented &&
      session.bothReadyForTransport &&
      (session.status === 'ready' ||
        session.status === 'connecting' ||
        session.status === 'connected' ||
        session.status === 'reconnecting')
  );

  useEffect(() => {
    if (!canNegotiateTransport || !session) {
      return;
    }
    if (webrtcRef.current) {
      return;
    }

    let cancelled = false;
    const startPeerConnection = async () => {
      try {
        const fetchedIce =
          iceConfigRef.current ??
          (await apiFetch<IceConfigData>(
            `/api/sessions/${encodeURIComponent(session.sessionId)}/ice-config`
          ));
        if (cancelled) return;
        iceConfigRef.current = fetchedIce;
        setIceConfig(fetchedIce);

        const manager = new WebRTCPeerManager({
          sessionId: session.sessionId,
          localUserId: session.me.userId,
          remoteUserId: session.peer.userId,
          iceConfig: fetchedIce,
          callbacks: {
            sendSignal: (payload) => {
              sendSignal(payload);
            },
            onRemoteStream: (stream) => {
              setRemoteStream(stream);
            },
            onDiagnosticsChange: (nextDiag) => {
              setDiagnostics(nextDiag);
            },
            onConnectionStateReport: (state) => {
              sendSignal({
                type: 'webrtc:connection_state',
                sessionId: session.sessionId,
                state,
              });
            },
            onDataChannelMessage: (raw) => {
              captureCoordinatorRef.current?.handleInboundMessage(raw);
            },
            onDataChannelStateChange: (dcState) => {
              captureCoordinatorRef.current?.setDataChannelOpen(dcState === 'open');
            },
          },
        });

        webrtcRef.current = manager;
        manager.start();

        // Drain any early SDP/ICE signals received while fetching /ice-config
        const queued = pendingSignalsRef.current.splice(0);
        for (const sig of queued) {
          if (sig.type === 'webrtc:offer' || sig.type === 'webrtc:answer') {
            await manager.handleRemoteDescription(sig.sdp);
          } else if (sig.type === 'webrtc:ice_candidate') {
            await manager.handleRemoteIceCandidate(sig.candidate);
          } else if (sig.type === 'webrtc:ice_restart') {
            manager.handlePeerIceRestartRequest();
          }
        }

        // Attach any explicitly opted-in local camera/mic tracks
        const videoTrack = mediaControllerRef.current?.getVideoTrack() as MediaStreamTrack | null;
        const videoStream = mediaControllerRef.current?.getVideoStream() as MediaStream | null;
        if (videoTrack && videoStream) {
          await manager.setVideoTrack(videoTrack, videoStream);
        }
        const audioTrack = mediaControllerRef.current?.getAudioTrack() as MediaStreamTrack | null;
        const audioStream = mediaControllerRef.current?.getAudioStream() as MediaStream | null;
        if (audioTrack && audioStream) {
          await manager.setAudioTrack(audioTrack, audioStream);
        }
      } catch (err) {
        if (!cancelled) {
          pushToast({
            tone: 'error',
            title: 'WebRTC setup failed',
            description:
              err instanceof Error ? err.message : 'Unable to fetch ICE transport configuration.',
          });
        }
      }
    };

    void startPeerConnection();

    return () => {
      cancelled = true;
    };
  }, [canNegotiateTransport, session?.sessionId, session?.me.userId, session?.peer.userId, apiFetch, sendSignal, pushToast]);

  const preferredResolution = useMemo<'480p' | '720p' | '1080p'>(() => {
    const val = accountBundle?.privacy.defaultCameraResolution;
    if (val === '480p' || val === '1080p') return val;
    return '720p';
  }, [accountBundle?.privacy.defaultCameraResolution]);

  const syncConsentWithServer = async (patch: {
    mediaConsentGranted?: boolean;
    cameraEnabled?: boolean;
    micEnabled?: boolean;
    readyForTransport?: boolean;
  }) => {
    if (!session || isTerminalSessionStatus(session.status)) return;
    const res = await apiFetch<{ session: SessionDetailData }>(
      `/api/sessions/${encodeURIComponent(session.sessionId)}/media-consent`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    );
    setSession(res.session);
  };

  const handleToggleCamera = async () => {
    if (!cameraManagerRef.current || !session) return;
    setActionBusy('camera');
    try {
      if (mediaSnap.cameraEnabled) {
        const nextCamSnap = cameraManagerRef.current.disableCamera();
        setCameraSnap(nextCamSnap);
        setMediaSnap(nextCamSnap.media);
        await webrtcRef.current?.setVideoTrack(null, null);
        if (session.me.mediaConsentGranted) {
          await syncConsentWithServer({ cameraEnabled: false });
        }
      } else {
        const result = await cameraManagerRef.current.enableCamera(preferredResolution);
        setCameraSnap(result.snapshot);
        setMediaSnap(result.snapshot.media);
        if (result.ok && result.track) {
          const stream = result.stream as MediaStream | null;
          await webrtcRef.current?.setVideoTrack(result.track as unknown as MediaStreamTrack, stream);
          if (session.me.mediaConsentGranted) {
            await syncConsentWithServer({ cameraEnabled: true });
          }
        }
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Camera update failed',
        description: err instanceof Error ? err.message : 'Unable to update camera state.',
      });
    } finally {
      setActionBusy(null);
    }
  };

  const handleSwitchCamera = async (nextDeviceId: string) => {
    if (!cameraManagerRef.current || !session) return;
    setActionBusy('camera');
    try {
      const result = await cameraManagerRef.current.switchCamera(nextDeviceId, preferredResolution);
      setCameraSnap(result.snapshot);
      setMediaSnap(result.snapshot.media);
      if (result.ok && result.track) {
        const stream = result.stream as MediaStream | null;
        await webrtcRef.current?.setVideoTrack(result.track as unknown as MediaStreamTrack, stream);
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Camera switch failed',
        description: err instanceof Error ? err.message : 'Unable to switch camera device.',
      });
    } finally {
      setActionBusy(null);
    }
  };

  const handleToggleMic = async () => {
    if (!mediaControllerRef.current || !session) return;
    setActionBusy('mic');
    try {
      if (mediaSnap.micEnabled) {
        const nextSnap = mediaControllerRef.current.disableMicrophone();
        setMediaSnap(nextSnap);
        await webrtcRef.current?.setAudioTrack(null, null);
        if (session.me.mediaConsentGranted) {
          await syncConsentWithServer({ micEnabled: false });
        }
      } else {
        const result = await mediaControllerRef.current.enableMicrophone();
        setMediaSnap(result.snapshot);
        if (result.ok && result.track) {
          const stream = mediaControllerRef.current.getAudioStream() as MediaStream | null;
          await webrtcRef.current?.setAudioTrack(result.track as unknown as MediaStreamTrack, stream);
          if (session.me.mediaConsentGranted) {
            await syncConsentWithServer({ micEnabled: true });
          }
        }
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Microphone update failed',
        description: err instanceof Error ? err.message : 'Unable to update microphone state.',
      });
    } finally {
      setActionBusy(null);
    }
  };

  const handleGrantConsentAndConnect = async () => {
    if (!session) return;
    setActionBusy('consent');
    try {
      await syncConsentWithServer({
        mediaConsentGranted: true,
        readyForTransport: true,
        cameraEnabled: mediaSnap.cameraEnabled,
        micEnabled: mediaSnap.micEnabled,
      });
      pushToast({
        tone: 'success',
        title: 'Session consent granted',
        description: session.peer.mediaConsentGranted
          ? 'Both participants consented — initiating WebRTC connection.'
          : `Waiting for ${session.peer.profile.displayName} to grant consent.`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not grant consent',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setActionBusy(null);
    }
  };

  const handleAcceptInvite = async () => {
    if (!session) return;
    setActionBusy('accept');
    try {
      const res = await apiFetch<{ session: SessionDetailData }>(
        `/api/sessions/${encodeURIComponent(session.sessionId)}/accept`,
        { method: 'POST' }
      );
      setSession(res.session);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not accept invitation',
        description: err instanceof Error ? err.message : 'Invitation may have expired.',
      });
      await loadSession();
    } finally {
      setActionBusy(null);
    }
  };

  const handleDeclineOrCancel = async (action: 'reject' | 'cancel') => {
    if (!session) return;
    setActionBusy(action);
    cleanupHardwareAndTransport();
    try {
      const res = await apiFetch<{ session: SessionDetailData }>(
        `/api/sessions/${encodeURIComponent(session.sessionId)}/${action}`,
        { method: 'POST' }
      );
      setSession(res.session);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not update invitation',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
      await loadSession();
    } finally {
      setActionBusy(null);
    }
  };

  const handleLeaveSession = async () => {
    if (!session) return;
    setActionBusy('leave');
    // Immediately stop local camera/mic hardware and peer connection BEFORE network awaits
    cleanupHardwareAndTransport();
    sendSignal({ type: 'session:leave', sessionId: session.sessionId });
    try {
      const res = await apiFetch<{ session: SessionDetailData }>(
        `/api/sessions/${encodeURIComponent(session.sessionId)}/terminate`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: 'participant_left' }),
        }
      );
      setSession(res.session);
      pushToast({
        tone: 'info',
        title: 'Left session',
        description: 'Camera and microphone tracks were stopped immediately.',
      });
    } catch {
      await loadSession();
    } finally {
      setActionBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="Real-Time Session"
          title="Session Unavailable"
          description="This session could not be loaded or you do not have access to it."
          subNav={subNav}
        />
        <Alert tone="danger" title="Unable to open session">
          {loadError || 'Session not found.'}
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => navigate('/session/preview')}>
            Return to Session Lobby
          </Button>
          <Button variant="secondary" onClick={() => navigate('/connections')}>
            My Connections
          </Button>
        </div>
      </div>
    );
  }

  const cameraStatus = formatMediaPermissionLabel(
    'Camera',
    mediaSnap.cameraPermission,
    mediaSnap.cameraEnabled
  );
  const micStatus = formatMediaPermissionLabel(
    'Microphone',
    mediaSnap.micPermission,
    mediaSnap.micEnabled
  );
  const transportStatus = formatTransportStatus(
    session.status,
    session.bothConsented,
    diagnostics
  );
  const sessionTone: 'neutral' | 'success' | 'warning' | 'danger' =
    session.status === 'connected'
      ? 'success'
      : session.status === 'reconnecting' || session.status === 'connecting'
        ? 'warning'
        : session.status === 'failed'
          ? 'danger'
          : 'neutral';

  const isTerminal = isTerminalSessionStatus(session.status);
  const inviteSecondsLeft = computeSecondsLeft(session.invitationExpiresAt, nowMs);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`Real-Time Session · With @${session.peer.profile.username}`}
        title={`Session with ${session.peer.profile.displayName}`}
        description="Private 1-on-1 WebRTC transport with explicit hardware consent, live connection diagnostics, and instant safety controls."
        subNav={subNav}
        action={
          !isTerminal ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                onClick={toggleTheme}
              >
                {isDarkroom ? 'Studio Light' : 'Darkroom'}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                loading={actionBusy === 'leave'}
                icon={<PhoneOff className="w-4 h-4" />}
                onClick={() => void handleLeaveSession()}
              >
                Leave Session
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Flag className="w-4 h-4" />}
                onClick={() => setReportModalOpen(true)}
              >
                Report
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<Ban className="w-4 h-4 text-danger" />}
                onClick={() => setBlockModalOpen(true)}
              >
                Block
              </Button>
            </div>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => navigate('/session/preview')}>
              Session Lobby
            </Button>
          )
        }
      />

      {/* Distinct 4-Dimension Status Strip (NEVER conflating session, camera, mic, and media transport) */}
      <div
        role="region"
        aria-label="Session, permission, and transport status"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
      >
        <Surface padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs font-mono text-muted">
            <span>SESSION CONNECTION</span>
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <p className={`text-sm font-semibold ${toneTextClass(sessionTone)}`}>
            {formatSessionStatusLabel(session.status)}
          </p>
          <p className="text-xs text-muted">
            Signaling: {wsStatus}
            {wsRttMs !== null ? ` (${wsRttMs}ms)` : ''}
          </p>
        </Surface>

        <Surface padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs font-mono text-muted">
            <span>CAMERA PERMISSION</span>
            {mediaSnap.cameraEnabled ? (
              <Camera className="w-3.5 h-3.5 text-success" aria-hidden="true" />
            ) : (
              <CameraOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </div>
          <p className={`text-sm font-semibold ${toneTextClass(cameraStatus.tone)}`}>
            {cameraStatus.label}
          </p>
          <p className="text-xs text-muted">
            Active video tracks: {mediaSnap.activeVideoTrackCount}
          </p>
        </Surface>

        <Surface padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs font-mono text-muted">
            <span>MICROPHONE PERMISSION</span>
            {mediaSnap.micEnabled ? (
              <Mic className="w-3.5 h-3.5 text-success" aria-hidden="true" />
            ) : (
              <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </div>
          <p className={`text-sm font-semibold ${toneTextClass(micStatus.tone)}`}>
            {micStatus.label}
          </p>
          <p className="text-xs text-muted">
            Active audio tracks: {mediaSnap.activeAudioTrackCount}
          </p>
        </Surface>

        <Surface padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs font-mono text-muted">
            <span>MEDIA TRANSPORT</span>
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <p className={`text-sm font-semibold ${toneTextClass(transportStatus.tone)}`}>
            {transportStatus.label}
          </p>
          <p className="text-xs text-muted">
            ICE: {diagnostics.iceConnectionState} · DC: {diagnostics.dataChannelState}
          </p>
        </Surface>
      </div>

      {/* Signaling Reconnect Notice */}
      {!isTerminal && wsStatus !== 'connected' ? (
        <Alert tone="warning" title="WebSocket signaling reconnecting">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Real-time signaling status is currently <strong>{wsStatus}</strong>. Reconnecting
              automatically...
            </span>
            <Button size="sm" variant="secondary" onClick={reconnectWs}>
              Reconnect Now
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Peer Reconnecting Banner */}
      {!isTerminal && (session.status === 'reconnecting' || peerReconnectingNotice) ? (
        <Alert tone="warning" title="Reconnecting session">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {peerReconnectingNotice ||
                'Temporary network interruption detected. Attempting ICE recovery within the 15-second reconnection window.'}
            </span>
            {webrtcRef.current ? (
              <Button
                size="sm"
                variant="secondary"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => webrtcRef.current?.triggerIceRestart()}
              >
                Restart ICE
              </Button>
            ) : null}
          </div>
        </Alert>
      ) : null}

      {/* STATE 1: INVITATION PENDING */}
      {session.status === 'invitation_pending' ? (
        <Surface padding="lg" className="max-w-2xl space-y-5">
          <div className="flex items-center gap-3.5">
            <ProfileAvatar
              displayName={session.peer.profile.displayName}
              avatarUrl={session.peer.profile.avatarUrl}
            />
            <div>
              <p className="text-xs font-mono text-shutter uppercase tracking-wide">
                {session.myRole === 'initiator'
                  ? 'Waiting for Acceptance'
                  : 'Incoming Session Invitation'}
              </p>
              <h2 className="font-display text-xl font-semibold text-ink">
                {session.peer.profile.displayName}{' '}
                <span className="font-mono text-sm font-normal text-muted">
                  @{session.peer.profile.username}
                </span>
              </h2>
            </div>
          </div>

          {session.invitationNote ? (
            <div className="rounded-xl bg-subtle border border-hairline px-4 py-3 text-sm text-ink">
              &ldquo;{session.invitationNote}&rdquo;
            </div>
          ) : null}

          <div className="flex items-center gap-2 text-sm text-ink-secondary">
            <Clock className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
            <span>
              {inviteSecondsLeft > 0
                ? `Invitation expires in ${inviteSecondsLeft} seconds.`
                : 'Invitation TTL elapsed — verifying status with server...'}
            </span>
          </div>

          <Alert tone="info" title="No camera or microphone activation yet">
            Hardware devices remain strictly off during invitations. After acceptance, both
            participants enter the Session Preparation screen to review permissions before
            peer-to-peer WebRTC connects.
          </Alert>

          <div className="flex flex-wrap items-center gap-3">
            {session.myRole === 'invitee' ? (
              <>
                <Button
                  variant="primary"
                  loading={actionBusy === 'accept'}
                  disabled={inviteSecondsLeft === 0}
                  icon={<Check className="w-4 h-4" />}
                  onClick={() => void handleAcceptInvite()}
                >
                  Accept &amp; Enter Preparation
                </Button>
                <Button
                  variant="secondary"
                  loading={actionBusy === 'reject'}
                  icon={<X className="w-4 h-4" />}
                  onClick={() => void handleDeclineOrCancel('reject')}
                >
                  Decline Invitation
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  loading={actionBusy === 'cancel'}
                  icon={<X className="w-4 h-4" />}
                  onClick={() => void handleDeclineOrCancel('cancel')}
                >
                  Cancel Invitation
                </Button>
                <Button
                  variant="ghost"
                  icon={<RefreshCw className="w-4 h-4" />}
                  onClick={() => void loadSession()}
                >
                  Check Status
                </Button>
              </>
            )}
          </div>
        </Surface>
      ) : null}

      {/* STATE 2: PREPARATION & EXPLICIT CONSENT (invitation_accepted / ready before both consented) */}
      {(session.status === 'invitation_accepted' ||
        (session.status === 'ready' && !session.bothConsented)) ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <Surface padding="md" className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-shutter uppercase tracking-wide">
                  Step 1 · Explicit Device Permissions
                </p>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Camera &amp; Microphone Preparation
                </h2>
                <p className="text-sm text-muted">
                  Both devices start disabled by default. Choose whether to enable your camera or
                  microphone independently — you can also connect with both off and enable them
                  later.
                </p>
              </div>

              {/* Local Preview Stage */}
              <div className="relative aspect-video rounded-xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center">
                <video
                  ref={localVideoRef}
                  muted
                  playsInline
                  autoPlay
                  className={
                    mediaSnap.cameraEnabled
                      ? 'w-full h-full object-cover'
                      : 'hidden'
                  }
                />
                {!mediaSnap.cameraEnabled ? (
                  <div className="text-center px-6 space-y-2">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-surface border border-hairline text-muted mx-auto">
                      <CameraOff className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-medium text-ink">Your camera is currently off</p>
                    <p className="text-xs text-muted max-w-sm">
                      No webcam feed is active or transmitted until you explicitly click Enable
                      Camera.
                    </p>
                  </div>
                ) : (
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/70 text-white text-xs font-mono">
                    Local preview · Live ({preferredResolution})
                  </div>
                )}
              </div>

              {/* Separate Camera & Mic Permission Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-subtle border border-hairline p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">Camera</span>
                    <span className={`text-xs font-mono ${toneTextClass(cameraStatus.tone)}`}>
                      {cameraStatus.label}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    Browser prompts for camera access only when you press this button.
                  </p>
                  {mediaSnap.cameraError ? (
                    <Alert tone="danger" title="Camera access issue">
                      {mediaSnap.cameraError}
                    </Alert>
                  ) : null}
                  <Button
                    size="sm"
                    variant={mediaSnap.cameraEnabled ? 'secondary' : 'primary'}
                    loading={actionBusy === 'camera'}
                    icon={
                      mediaSnap.cameraEnabled ? (
                        <CameraOff className="w-4 h-4" />
                      ) : (
                        <Camera className="w-4 h-4" />
                      )
                    }
                    onClick={() => void handleToggleCamera()}
                  >
                    {mediaSnap.cameraEnabled
                      ? 'Turn Off Camera'
                      : mediaSnap.cameraError
                        ? 'Retry Camera'
                        : 'Enable Camera'}
                  </Button>
                </div>

                <div className="rounded-xl bg-subtle border border-hairline p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">Microphone</span>
                    <span className={`text-xs font-mono ${toneTextClass(micStatus.tone)}`}>
                      {micStatus.label}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    Microphone stays muted by default and requires its own explicit permission.
                  </p>
                  {mediaSnap.micError ? (
                    <Alert tone="danger" title="Microphone access issue">
                      {mediaSnap.micError}
                    </Alert>
                  ) : null}
                  <Button
                    size="sm"
                    variant={mediaSnap.micEnabled ? 'secondary' : 'primary'}
                    loading={actionBusy === 'mic'}
                    icon={
                      mediaSnap.micEnabled ? (
                        <MicOff className="w-4 h-4" />
                      ) : (
                        <Mic className="w-4 h-4" />
                      )
                    }
                    onClick={() => void handleToggleMic()}
                  >
                    {mediaSnap.micEnabled
                      ? 'Mute Microphone'
                      : mediaSnap.micError
                        ? 'Retry Microphone'
                        : 'Enable Microphone'}
                  </Button>
                </div>
              </div>
            </Surface>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <Surface padding="md" className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-shutter uppercase tracking-wide">
                  Step 2 · Mutual Session Consent
                </p>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Participant Status
                </h2>
                <p className="text-sm text-muted">
                  Peer-to-peer WebRTC signaling is blocked on the server until both participants
                  explicitly confirm consent below.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-xl bg-subtle border border-hairline p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      You (@{session.me.profile.username})
                    </p>
                    <p className="text-xs text-muted">
                      Room: {session.me.joinStatus} · Camera: {mediaSnap.cameraEnabled ? 'On' : 'Off'} · Mic:{' '}
                      {mediaSnap.micEnabled ? 'On' : 'Off'}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono font-medium ${
                      session.me.mediaConsentGranted ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {session.me.mediaConsentGranted ? 'Consented' : 'Pending'}
                  </span>
                </div>

                <div className="rounded-xl bg-subtle border border-hairline p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {session.peer.profile.displayName} (@{session.peer.profile.username})
                    </p>
                    <p className="text-xs text-muted">
                      Room: {session.peer.joinStatus} · Camera:{' '}
                      {session.peer.cameraEnabled ? 'On' : 'Off'} · Mic:{' '}
                      {session.peer.micEnabled ? 'On' : 'Off'}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono font-medium ${
                      session.peer.mediaConsentGranted ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {session.peer.mediaConsentGranted ? 'Consented' : 'Waiting'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-subtle border border-hairline p-3.5 space-y-2 text-xs text-ink-secondary">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Encrypted peer-to-peer DTLS-SRTP transport. No silent recording or background
                    capture.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Leaving or blocking terminates the session immediately and releases all local
                    camera &amp; microphone tracks.
                  </span>
                </div>
              </div>

              {session.me.mediaConsentGranted ? (
                <Alert tone="success" title="Your consent is confirmed">
                  Waiting for {session.peer.profile.displayName} to grant session consent before
                  WebRTC negotiation starts.
                </Alert>
              ) : (
                <Button
                  variant="primary"
                  className="w-full"
                  loading={actionBusy === 'consent'}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  onClick={() => void handleGrantConsentAndConnect()}
                >
                  Grant Session Consent &amp; Connect
                </Button>
              )}
            </Surface>
          </div>
        </div>
      ) : null}

      {/* STATE 3: CONNECTING / CONNECTED / RECONNECTING (LIVE WEBRTC TRANSPORT STAGE) */}
      {(session.status === 'connecting' ||
        session.status === 'connected' ||
        session.status === 'reconnecting' ||
        (session.status === 'ready' && session.bothConsented)) ? (
        <div className="space-y-6">
          {/* Dual Participant Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Local Participant Tile */}
            <Surface padding="sm" className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    You (@{session.me.profile.username})
                  </p>
                  <p className="text-xs text-muted">
                    Camera: {mediaSnap.cameraEnabled ? 'Live' : 'Off'} · Mic:{' '}
                    {mediaSnap.micEnabled ? 'Active' : 'Muted'}
                  </p>
                </div>
                <span className="text-xs font-mono text-muted">LOCAL</span>
              </div>

              <div className="relative aspect-video rounded-xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center">
                <video
                  ref={localVideoRef}
                  muted
                  playsInline
                  autoPlay
                  className={
                    mediaSnap.cameraEnabled
                      ? `w-full h-full object-cover ${mirrorLocalPreview ? '-scale-x-100' : ''}`
                      : 'hidden'
                  }
                />
                {shutterFlash ? (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-white/85 pointer-events-none transition-opacity duration-150"
                  />
                ) : null}
                {captureSnap?.state === 'countdown' && captureSnap.countdownDisplaySecond !== null ? (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-black/35 flex flex-col items-center justify-center pointer-events-none"
                  >
                    <span className="font-display text-6xl font-bold text-white drop-shadow">
                      {captureSnap.countdownDisplaySecond === 0
                        ? 'HOLD'
                        : captureSnap.countdownDisplaySecond}
                    </span>
                    {captureSnap.activeShotIndex !== null ? (
                      <span className="text-xs font-mono text-white/90 mt-1">
                        Shot {captureSnap.activeShotIndex + 1} of {captureSnap.shotCount}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                {!mediaSnap.cameraEnabled ? (
                  <div className="text-center px-6 space-y-2.5">
                    <div className="flex justify-center">
                      <ProfileAvatar
                        displayName={session.me.profile.displayName}
                        avatarUrl={session.me.profile.avatarUrl}
                      />
                    </div>
                    <p className="text-sm font-medium text-ink">Your camera is off</p>
                    <p className="text-xs text-muted">
                      Click Enable Camera below whenever you want to share video or take photos.
                    </p>
                  </div>
                ) : null}
              </div>
            </Surface>

            {/* Remote Peer Tile */}
            <Surface padding="sm" className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {session.peer.profile.displayName} (@{session.peer.profile.username})
                  </p>
                  <p className="text-xs text-muted">
                    Camera: {remoteVideoTrackCount > 0 ? 'Live' : 'Off'} · Audio:{' '}
                    {remoteAudioTrackCount > 0 ? 'Active' : 'Muted'}
                  </p>
                </div>
                <span className="text-xs font-mono text-muted">PEER</span>
              </div>

              <div className="relative aspect-video rounded-xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center">
                <video
                  ref={remoteVideoRef}
                  playsInline
                  autoPlay
                  className={remoteVideoTrackCount > 0 ? 'w-full h-full object-cover' : 'hidden'}
                />
                <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
                {remoteVideoTrackCount === 0 ? (
                  <div className="text-center px-6 space-y-2.5">
                    <div className="flex justify-center">
                      <ProfileAvatar
                        displayName={session.peer.profile.displayName}
                        avatarUrl={session.peer.profile.avatarUrl}
                      />
                    </div>
                    <p className="text-sm font-medium text-ink">
                      {diagnostics.peerConnectionState === 'connected'
                        ? `${session.peer.profile.displayName}'s camera is off`
                        : 'Establishing peer-to-peer WebRTC link...'}
                    </p>
                    <p className="text-xs text-muted">
                      {diagnostics.peerConnectionState === 'connected'
                        ? 'Encrypted peer connection is active. Video appears only if your peer enables their camera.'
                        : 'Exchanging SDP and ICE candidates over authenticated WebSocket signaling.'}
                    </p>
                  </div>
                ) : null}
                {remoteAudioBlocked ? (
                  <div className="absolute bottom-3 inset-x-3 flex justify-center">
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Volume2 className="w-4 h-4" />}
                      onClick={() => {
                        setRemoteAudioBlocked(false);
                        void remoteVideoRef.current?.play().catch(() => {});
                        void remoteAudioRef.current?.play().catch(() => {});
                      }}
                    >
                      Enable Remote Audio Playback
                    </Button>
                  </div>
                ) : null}
              </div>
            </Surface>
          </div>

          {/* Media Device Denial & Hot-Plug Alerts */}
          {cameraSnap.deviceChangeNotice ? (
            <Alert tone="warning" title="Camera device change detected">
              {cameraSnap.deviceChangeNotice}
            </Alert>
          ) : null}
          {mediaSnap.cameraError ? (
            <Alert tone="danger" title="Camera permission error">
              {mediaSnap.cameraError}
            </Alert>
          ) : null}
          {mediaSnap.micError ? (
            <Alert tone="danger" title="Microphone permission error">
              {mediaSnap.micError}
            </Alert>
          ) : null}

          {/* Live Media, Camera Switcher & Safety Controls Bar */}
          <Surface padding="md" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={mediaSnap.cameraEnabled ? 'primary' : 'secondary'}
                loading={actionBusy === 'camera'}
                icon={
                  mediaSnap.cameraEnabled ? (
                    <Camera className="w-4 h-4" />
                  ) : (
                    <CameraOff className="w-4 h-4" />
                  )
                }
                onClick={() => void handleToggleCamera()}
              >
                {mediaSnap.cameraEnabled ? 'Camera On' : 'Enable Camera'}
              </Button>

              {cameraSnap.devices.length > 0 ? (
                <select
                  aria-label="Select camera device"
                  value={cameraSnap.selectedDeviceId ?? ''}
                  disabled={actionBusy === 'camera'}
                  onChange={(e) => void handleSwitchCamera(e.target.value)}
                  className="h-9 rounded-xl bg-surface border border-hairline px-3 text-xs font-medium text-ink focus:outline-none focus:border-shutter"
                >
                  {cameraSnap.devices.map((dev) => (
                    <option key={dev.deviceId} value={dev.deviceId}>
                      {dev.label}
                    </option>
                  ))}
                </select>
              ) : null}

              <Button
                size="sm"
                variant="ghost"
                icon={<FlipHorizontal2 className="w-4 h-4" />}
                onClick={() => setMirrorLocalPreview((v) => !v)}
              >
                {mirrorLocalPreview ? 'Mirrored' : 'Unmirrored'}
              </Button>

              <Button
                size="sm"
                variant={mediaSnap.micEnabled ? 'primary' : 'secondary'}
                loading={actionBusy === 'mic'}
                icon={
                  mediaSnap.micEnabled ? (
                    <Mic className="w-4 h-4" />
                  ) : (
                    <MicOff className="w-4 h-4" />
                  )
                }
                onClick={() => void handleToggleMic()}
              >
                {mediaSnap.micEnabled ? 'Mic On' : 'Enable Mic'}
              </Button>

              <Button
                size="sm"
                variant="ghost"
                icon={<RefreshCw className="w-4 h-4" />}
                onClick={() => webrtcRef.current?.triggerIceRestart()}
              >
                Restart ICE
              </Button>

              <Button
                size="sm"
                variant="ghost"
                icon={<Activity className="w-4 h-4" />}
                onClick={() => setShowDiagnostics((v) => !v)}
              >
                {showDiagnostics ? 'Hide Diagnostics' : 'Show Diagnostics'}
              </Button>
            </div>

            <Button
              size="sm"
              variant="destructive"
              loading={actionBusy === 'leave'}
              icon={<PhoneOff className="w-4 h-4" />}
              onClick={() => void handleLeaveSession()}
            >
              Leave Session
            </Button>
          </Surface>

          {/* Phase 5: Synchronized Digital Photobooth Capture Engine */}
          {captureCoordinatorRef.current && captureSnap && photoCompositionRef.current ? (
            <PhotoboothCapturePanel
              mode="dual"
              coordinator={captureCoordinatorRef.current}
              snapshot={captureSnap}
              compositionService={photoCompositionRef.current}
              sessionId={session.sessionId}
              coParticipantUserId={session.peer.userId}
              peerDisplayName={session.peer.profile.displayName}
              dataChannelOpen={diagnostics.dataChannelState === 'open'}
              localCameraEnabled={mediaSnap.cameraEnabled}
              remoteCameraLive={remoteVideoTrackCount > 0}
              isDarkroom={isDarkroom}
              onEnableCameraClick={() => void handleToggleCamera()}
              onOpenInStudio={() => {
                const payload = buildStudioPayloadFromCapture({
                  sequenceId: captureSnap.sequenceId,
                  mode: 'dual',
                  layoutId: captureSnap.layoutId,
                  shots: captureSnap.shots,
                  peerDisplayName: session.peer.profile.displayName,
                  sessionId: session.sessionId,
                  coParticipantUserId: session.peer.userId,
                  darkroomDefault: isDarkroom,
                });
                if (payload) {
                  const id = saveStudioHandoffSession(payload);
                  navigate(`/studio/${encodeURIComponent(id)}`);
                }
              }}
            />
          ) : null}

          {/* Real-Time Connection Quality Diagnostics Panel */}
          {showDiagnostics ? (
            <Surface padding="md" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-shutter" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-ink">
                    Live Connection Diagnostics
                  </h2>
                </div>
                <span className="text-xs font-mono text-muted">
                  Real RTCPeerConnection.getStats() telemetry
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="font-mono text-muted">Peer State</p>
                  <p className="font-semibold text-ink mt-0.5 capitalize">
                    {diagnostics.peerConnectionState}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="font-mono text-muted">ICE State</p>
                  <p className="font-semibold text-ink mt-0.5 capitalize">
                    {diagnostics.iceConnectionState}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="font-mono text-muted">Candidate Path</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {diagnostics.localCandidateType && diagnostics.remoteCandidateType
                      ? `${diagnostics.localCandidateType} ↔ ${diagnostics.remoteCandidateType}`
                      : 'Negotiating'}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="font-mono text-muted">Transport / RTT</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {diagnostics.transportProtocol
                      ? diagnostics.transportProtocol.toUpperCase()
                      : '—'}{' '}
                    · {diagnostics.currentRttMs !== null ? `${diagnostics.currentRttMs} ms` : '—'}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="font-mono text-muted">Packets Lost</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {diagnostics.packetsLost !== null ? diagnostics.packetsLost : '0 / —'}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="font-mono text-muted">TURN Relay</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {diagnostics.turnConfigured
                      ? diagnostics.usingRelay
                        ? 'Active (Relay)'
                        : `Configured (${diagnostics.turnCredentialMode})`
                      : 'STUN Only'}
                  </p>
                </div>
              </div>

              {!diagnostics.turnConfigured ? (
                <p className="text-xs text-muted">
                  TURN relay credentials are not configured in server environment variables; direct
                  STUN peer-to-peer transport is active. Configure server-side{' '}
                  <code className="font-mono">TURN_URLS</code> and{' '}
                  <code className="font-mono">TURN_SHARED_SECRET</code> for strict symmetric NAT
                  traversal.
                </p>
              ) : null}
            </Surface>
          ) : null}
        </div>
      ) : null}

      {/* STATE 4: TERMINAL STATES (ENDED / FAILED / EXPIRED) */}
      {isTerminal ? (
        <Surface padding="lg" className="max-w-2xl space-y-5">
          <div className="flex items-start gap-3.5">
            <div
              className={`inline-flex items-center justify-center w-11 h-11 rounded-xl shrink-0 ${
                session.status === 'failed'
                  ? 'bg-danger/10 text-danger'
                  : 'bg-subtle text-ink'
              }`}
            >
              {session.status === 'failed' ? (
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              ) : (
                <PhoneOff className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-mono text-muted uppercase tracking-wide">
                Terminal Session State · Cannot Be Rejoined
              </p>
              <h2 className="font-display text-xl font-semibold text-ink">
                {formatSessionStatusLabel(session.status)}
              </h2>
              <p className="text-sm text-ink-secondary">{formatEndReason(session.endReason)}</p>
            </div>
          </div>

          <Alert tone="info" title="Hardware & transport cleanup verified">
            All local camera and microphone tracks have been stopped and the WebRTC peer connection
            is closed. Closed sessions cannot be rejoined — send a new invitation from Connections
            to start fresh.
          </Alert>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono text-muted">
            <div className="rounded-lg bg-subtle border border-hairline p-3">
              Created: {formatShortTimestamp(session.createdAt)}
            </div>
            <div className="rounded-lg bg-subtle border border-hairline p-3">
              Closed: {formatShortTimestamp(session.endedAt ?? session.updatedAt)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={() => navigate('/session/preview')}>
              Return to Session Lobby
            </Button>
            <Button variant="secondary" onClick={() => navigate('/connections')}>
              Back to Connections
            </Button>
          </div>
        </Surface>
      ) : null}

      {/* Safety Modals (blocking during active session immediately stops hardware & terminates server-side) */}
      <BlockUserModal
        open={blockModalOpen}
        targetUsername={session.peer.profile.username}
        targetDisplayName={session.peer.profile.displayName}
        onClose={() => setBlockModalOpen(false)}
        onBlocked={() => {
          cleanupHardwareAndTransport();
          setBlockModalOpen(false);
          navigate('/connections');
        }}
      />

      <ReportUserModal
        open={reportModalOpen}
        targetUsername={session.peer.profile.username}
        targetDisplayName={session.peer.profile.displayName}
        targetType="session"
        sessionId={session.sessionId}
        onClose={() => setReportModalOpen(false)}
        onSubmitted={(blocked) => {
          setReportModalOpen(false);
          if (blocked) {
            cleanupHardwareAndTransport();
            navigate('/connections');
          }
        }}
      />
    </div>
  );
}

export function SessionPage({ sessionId }: { sessionId: string }) {
  if (!UUID_REGEX.test(sessionId)) {
    return <SessionHubView />;
  }
  return <ActiveSessionRoomView sessionId={sessionId} />;
}

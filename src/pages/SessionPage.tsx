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
  Maximize2,
  Mic,
  MicOff,
  Moon,
  PhoneOff,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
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
  type SessionChatMessage,
  type SessionDetailData,
  type SessionsOverviewData,
  type WebRtcDiagnostics,
} from '../components/session/types';
import { SessionChatPanel } from '../components/session/SessionChatPanel';
import { validateSessionChatMessage } from '../lib/random-match';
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
import {
  PhotoCompositionService,
  type DualSplitOrientation,
} from '../lib/photobooth/composition';
import { SyncCaptureCoordinator } from '../lib/photobooth/sync-coordinator';
import type { CaptureSequenceSnapshot } from '../lib/photobooth/types';
import { PhotoboothCapturePanel } from '../components/photobooth/PhotoboothCapturePanel';
import { LiveCameraEffectCanvas } from '../components/photobooth/LiveCameraEffectCanvas';
import { UnifiedCameraTopBar } from '../components/photobooth/UnifiedCameraTopBar';
import { UnifiedCameraControlDock } from '../components/photobooth/UnifiedCameraControlDock';
import { UnifiedCameraWorkspace } from '../components/photobooth/UnifiedCameraWorkspace';
import { countUnreadChatMessages } from '../lib/photobooth/workspace-state';
import {
  DEFAULT_BOOTH_FILTER_ID,
  DEFAULT_BOOTH_FILTER_INTENSITY,
  buildBoothFilterCss,
  getBoothFilter,
  type BoothFilterId,
} from '../lib/photobooth/booth-filters';
import {
  DEFAULT_CAMERA_EFFECT_ID,
  getCameraEffect,
  type CameraEffectId,
} from '../lib/photobooth/camera-effects';
import { CameraFramingGuide } from '../components/photobooth/CameraFramingGuide';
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
      return 'Invite Pending';
    case 'invitation_accepted':
      return 'Getting Ready';
    case 'ready':
      return 'Getting Ready';
    case 'connecting':
      return 'Connecting...';
    case 'connected':
      return 'Connected';
    case 'reconnecting':
      return 'Reconnecting...';
    case 'ended':
      return 'Session Ended';
    case 'failed':
      return 'Connection Lost';
    case 'expired':
      return 'Invite Expired';
  }
}

function formatEndReason(reason: string | null): string {
  switch (reason) {
    case 'participant_left':
      return 'Someone left the session.';
    case 'invitation_declined':
      return 'The invite was declined.';
    case 'invitation_canceled':
      return 'The invite was canceled.';
    case 'invitation_expired':
      return 'The invite expired before anyone joined.';
    case 'session_timeout':
      return 'This session reached its time limit and closed.';
    case 'reconnect_timeout':
      return 'Connection was lost and could not reconnect in time.';
    case 'blocked':
      return 'Session ended right away.';
    case 'account_deleted':
      return 'Session ended because an account is no longer active.';
    case 'connection_failed':
      return 'Could not establish a video connection.';
    default:
      return 'Session closed cleanly.';
  }
}

function formatMediaPermissionLabel(
  kind: 'Camera' | 'Microphone',
  state: MediaPermissionState,
  enabled: boolean
): { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' } {
  if (state === 'requesting') {
    return { label: `Turning on...`, tone: 'warning' };
  }
  if (state === 'denied') {
    return { label: 'Blocked', tone: 'danger' };
  }
  if (state === 'unavailable') {
    return { label: 'Not found', tone: 'danger' };
  }
  if (enabled) {
    return { label: kind === 'Camera' ? 'On' : 'On', tone: 'success' };
  }
  return {
    label: kind === 'Camera' ? 'Off' : 'Muted',
    tone: 'neutral',
  };
}

function formatTransportStatus(
  sessionStatus: SessionStatus,
  bothConsented: boolean,
  diag: WebRtcDiagnostics
): { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' } {
  if (isTerminalSessionStatus(sessionStatus)) {
    return { label: 'Ended', tone: 'neutral' };
  }
  if (!bothConsented) {
    return { label: 'Waiting to join', tone: 'neutral' };
  }
  if (diag.peerConnectionState === 'connected') {
    return { label: 'Live', tone: 'success' };
  }
  if (diag.peerConnectionState === 'failed' || diag.iceConnectionState === 'failed') {
    return { label: 'Connection failed', tone: 'danger' };
  }
  if (
    sessionStatus === 'reconnecting' ||
    diag.peerConnectionState === 'disconnected' ||
    diag.iceConnectionState === 'disconnected'
  ) {
    return { label: 'Reconnecting...', tone: 'warning' };
  }
  if (diag.peerConnectionState === 'connecting' || diag.peerConnectionState === 'new') {
    return { label: 'Connecting...', tone: 'warning' };
  }
  return { label: 'Ready', tone: 'neutral' };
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
    <div className="space-y-7">
      <PageHeader
        title="Live Sessions"
        description="Invite a connection into a private 1-on-1 room, or tap Random Match to talk live right away."
        subNav={subNav}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              icon={<Shuffle className="w-4 h-4" />}
              onClick={() => navigate('/match')}
            >
              Random Match
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => void loadHub()}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {wsStatus !== 'connected' ? (
        <Alert tone="warning" title="Connecting to live updates...">
          Live invite notifications are currently reconnecting.
        </Alert>
      ) : null}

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
                title="Connect with someone or try Random Match"
                description="Invite any mutual connection to a live photobooth room, or tap Random Match to meet and talk with someone online right away."
                action={
                  <Button
                    variant="primary"
                    icon={<Shuffle className="w-4 h-4" />}
                    onClick={() => navigate('/match')}
                  >
                    Random Match
                  </Button>
                }
                secondaryAction={
                  <Button variant="secondary" onClick={() => navigate('/discover')}>
                    Explore Discover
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
  const { apiFetch, accountBundle } = useAuth();
  const { route, navigate } = useRouter();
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
  const [showFramingGuide, setShowFramingGuide] = useState(true);
  const [dualSplit, setDualSplit] = useState<DualSplitOrientation>('auto');
  const [shutterFlash, setShutterFlash] = useState(false);

  // Filter-First Photobooth filter & WebcamToy-style live camera effect selection
  const [selectedFilterId, setSelectedFilterId] = useState<BoothFilterId>(DEFAULT_BOOTH_FILTER_ID);
  const [filterIntensity, setFilterIntensity] = useState<number>(DEFAULT_BOOTH_FILTER_INTENSITY);
  const [selectedEffectId, setSelectedEffectId] = useState<CameraEffectId>(DEFAULT_CAMERA_EFFECT_ID);
  const [chatOpen, setChatOpen] = useState(false);
  const [lastSeenChatCount, setLastSeenChatCount] = useState(0);
  const [reviewDismissed, setReviewDismissed] = useState(false);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);
  const filterSelectionRef = useRef({ id: selectedFilterId, intensity: filterIntensity });
  filterSelectionRef.current = { id: selectedFilterId, intensity: filterIntensity };
  const selectedEffectIdRef = useRef<CameraEffectId>(selectedEffectId);
  selectedEffectIdRef.current = selectedEffectId;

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
  const webrtcInitCountRef = useRef(0);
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
  const diagnosticsRef = useRef<WebRtcDiagnostics>(diagnostics);
  diagnosticsRef.current = diagnostics;
  const peerNeedsRenegotiationRef = useRef(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [remoteAudioBlocked, setRemoteAudioBlocked] = useState(false);
  const [peerCameraHint, setPeerCameraHint] = useState<boolean | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const mirrorLocalRef = useRef(mirrorLocalPreview);
  mirrorLocalRef.current = mirrorLocalPreview;

  // Phase 5 Synchronized Dual Capture Coordinator
  const captureCoordinatorRef = useRef<SyncCaptureCoordinator | null>(null);
  const captureCoordinatorSessionIdRef = useRef<string | null>(null);
  const [captureSnap, setCaptureSnap] = useState<CaptureSequenceSnapshot | null>(null);

  // Safety modals & real-time room chat messages
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<SessionChatMessage[]>([]);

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
    setRemoteVideoReady(false);
    setPeerCameraHint(null);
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
      setPeerCameraHint(null);
      if (isTerminalSessionStatus(res.session.status)) {
        cleanupHardwareAndTransport();
      } else if (!iceConfigRef.current) {
        // Prefetch ICE/TURN config immediately so WebRTC starts with zero extra round-trip upon consent
        void apiFetch<IceConfigData>(
          `/api/sessions/${encodeURIComponent(res.session.sessionId)}/ice-config`
        )
          .then((cfg) => {
            iceConfigRef.current = cfg;
            setIceConfig(cfg);
          })
          .catch(() => {
            // Will retry on peer connection startup if needed
          });
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load session.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, sessionId, cleanupHardwareAndTransport]);

  useEffect(() => {
    setChatMessages([]);
    setLastSeenChatCount(0);
    setChatOpen(false);
    setReviewDismissed(false);
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (chatOpen) {
      setLastSeenChatCount(chatMessages.length);
    }
  }, [chatOpen, chatMessages.length]);

  useEffect(() => {
    if (captureSnap?.state === 'reviewing') {
      setReviewDismissed(false);
    }
  }, [captureSnap?.state, captureSnap?.sequenceId]);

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
        const user = auth.currentUser;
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
  }, [cleanupHardwareAndTransport]);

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
            boothFilter: filterSelectionRef.current,
            cameraEffectId: selectedEffectIdRef.current,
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
              boothFilter: filterSelectionRef.current,
              cameraEffectId: selectedEffectIdRef.current,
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
        setPeerCameraHint(null);
        if (event.session.status === 'connected' || event.session.status === 'connecting') {
          setPeerReconnectingNotice(null);
        }
        if (event.session.peer.joinStatus !== 'joined') {
          peerNeedsRenegotiationRef.current = true;
        } else if (
          peerNeedsRenegotiationRef.current &&
          !isTerminalSessionStatus(event.session.status) &&
          event.session.bothConsented &&
          webrtcRef.current &&
          diagnosticsRef.current.peerConnectionState === 'new'
        ) {
          peerNeedsRenegotiationRef.current = false;
          webrtcRef.current.triggerIceRestart();
        }
        if (isTerminalSessionStatus(event.session.status)) {
          peerNeedsRenegotiationRef.current = false;
          cleanupHardwareAndTransport();
        }
      } else if (event.type === 'peer:offline' && event.sessionId === sessionId) {
        peerNeedsRenegotiationRef.current = true;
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
      } else if (event.type === 'session:chat' && event.sessionId === sessionId) {
        setChatMessages((prev) => {
          if (
            prev.some(
              (m) =>
                m.messageId === event.messageId ||
                (event.clientMessageId && m.clientMessageId === event.clientMessageId)
            )
          ) {
            return prev;
          }
          return [
            ...prev,
            {
              messageId: event.messageId,
              clientMessageId: event.clientMessageId,
              fromUserId: event.fromUserId,
              text: event.text,
              createdAt: event.createdAt,
            },
          ];
        });
      } else if (event.type === 'error' && (!event.sessionId || event.sessionId === sessionId)) {
        pushToast({
          tone: 'error',
          title: 'Signaling notice',
          description: event.error,
        });
      }
    });
  }, [subscribe, sessionId, cleanupHardwareAndTransport, pushToast]);

  const hasReviewableShots = Boolean(
    captureSnap &&
      captureSnap.shots.length > 0 &&
      (captureSnap.state === 'reviewing' || captureSnap.state === 'completed')
  );
  const showReviewView = hasReviewableShots && !reviewDismissed;

  // Attach local camera video stream to local preview <video> element ONLY when camera is enabled
  useEffect(() => {
    if (showReviewView) return;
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
    showReviewView,
    mediaSnap.cameraEnabled,
    mediaSnap.activeVideoTrackCount,
    mediaSnap.activeVideoDeviceId,
    session?.status,
  ]);

  // Attach remote MediaStream to remote <video> and <audio> elements
  const liveRemoteVideoTracks = remoteStream
    ? remoteStream.getVideoTracks().filter((t) => t.readyState === 'live')
    : [];
  const remoteVideoTrackCount = liveRemoteVideoTracks.length;
  const hasUnmutedRemoteVideo = liveRemoteVideoTracks.some((t) => !t.muted);
  const remoteAudioTrackCount = remoteStream
    ? remoteStream.getAudioTracks().filter((t) => t.readyState === 'live').length
    : 0;

  // Authoritative peer camera state combining instant DataChannel hint, server session state, and unmuted RTP track
  const peerCameraOn =
    peerCameraHint !== null
      ? peerCameraHint
      : Boolean(session?.peer.cameraEnabled) || hasUnmutedRemoteVideo;
  const remoteVideoActive = peerCameraOn && remoteVideoTrackCount > 0;

  useEffect(() => {
    captureCoordinatorRef.current?.setLocalCameraAvailable(mediaSnap.cameraEnabled);
  }, [mediaSnap.cameraEnabled]);

  useEffect(() => {
    captureCoordinatorRef.current?.setRemoteCameraAvailable(remoteVideoActive);
  }, [remoteVideoActive]);

  useEffect(() => {
    if (!remoteVideoActive) {
      setRemoteVideoReady(false);
    }
    if (!showReviewView) {
      const videoEl = remoteVideoRef.current;
      if (videoEl) {
        if (remoteVideoActive && remoteStream) {
          if (videoEl.srcObject !== remoteStream) {
            videoEl.srcObject = remoteStream;
          }
          if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
            setRemoteVideoReady(true);
          }
          void videoEl
            .play()
            .then(() => {
              if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
                setRemoteVideoReady(true);
              }
            })
            .catch(() => {
              setRemoteAudioBlocked(true);
            });
        } else {
          videoEl.srcObject = null;
        }
      }
    }
    const audioEl = remoteAudioRef.current;
    if (audioEl) {
      if (remoteAudioTrackCount > 0 && remoteStream) {
        if (audioEl.srcObject !== remoteStream) {
          audioEl.srcObject = remoteStream;
        }
        void audioEl.play().catch(() => {
          setRemoteAudioBlocked(true);
        });
      } else {
        audioEl.srcObject = null;
      }
    }
  }, [
    showReviewView,
    remoteStream,
    remoteVideoActive,
    hasUnmutedRemoteVideo,
    remoteAudioTrackCount,
  ]);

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

        webrtcInitCountRef.current += 1;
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
              try {
                const parsed = JSON.parse(raw) as {
                  type?: string;
                  cameraEnabled?: boolean;
                  micEnabled?: boolean;
                };
                if (parsed?.type === 'duet:media_state') {
                  if (typeof parsed.cameraEnabled === 'boolean') {
                    setPeerCameraHint(parsed.cameraEnabled);
                    if (!parsed.cameraEnabled) {
                      setRemoteVideoReady(false);
                    }
                  }
                  return;
                }
              } catch {
                // Non-JSON or capture coordinator payload handled below
              }
              captureCoordinatorRef.current?.handleInboundMessage(raw);
            },
            onDataChannelStateChange: (dcState) => {
              captureCoordinatorRef.current?.setDataChannelOpen(dcState === 'open');
              if (dcState === 'open') {
                const snap = mediaControllerRef.current?.getSnapshot();
                if (snap) {
                  webrtcRef.current?.sendDataChannelMessage(
                    JSON.stringify({
                      type: 'duet:media_state',
                      cameraEnabled: snap.cameraEnabled,
                      micEnabled: snap.micEnabled,
                    })
                  );
                }
              }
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
            title: 'Connection setup failed',
            description:
              err instanceof Error ? err.message : 'Unable to start the live connection right now.',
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
        webrtcRef.current?.sendDataChannelMessage(
          JSON.stringify({
            type: 'duet:media_state',
            cameraEnabled: false,
            micEnabled: nextCamSnap.media.micEnabled,
          })
        );
        if (session.me.mediaConsentGranted) {
          void syncConsentWithServer({ cameraEnabled: false }).catch(() => {});
        }
      } else {
        const result = await cameraManagerRef.current.enableCamera(preferredResolution);
        setCameraSnap(result.snapshot);
        setMediaSnap(result.snapshot.media);
        if (result.ok && result.track) {
          const stream = result.stream as MediaStream | null;
          await webrtcRef.current?.setVideoTrack(result.track as unknown as MediaStreamTrack, stream);
          webrtcRef.current?.sendDataChannelMessage(
            JSON.stringify({
              type: 'duet:media_state',
              cameraEnabled: true,
              micEnabled: result.snapshot.media.micEnabled,
            })
          );
          if (session.me.mediaConsentGranted) {
            void syncConsentWithServer({ cameraEnabled: true }).catch(() => {});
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
        webrtcRef.current?.sendDataChannelMessage(
          JSON.stringify({
            type: 'duet:media_state',
            cameraEnabled: nextSnap.cameraEnabled,
            micEnabled: false,
          })
        );
        if (session.me.mediaConsentGranted) {
          void syncConsentWithServer({ micEnabled: false }).catch(() => {});
        }
      } else {
        const result = await mediaControllerRef.current.enableMicrophone();
        setMediaSnap(result.snapshot);
        if (result.ok && result.track) {
          const stream = mediaControllerRef.current.getAudioStream() as MediaStream | null;
          await webrtcRef.current?.setAudioTrack(result.track as unknown as MediaStreamTrack, stream);
          webrtcRef.current?.sendDataChannelMessage(
            JSON.stringify({
              type: 'duet:media_state',
              cameraEnabled: result.snapshot.cameraEnabled,
              micEnabled: true,
            })
          );
          if (session.me.mediaConsentGranted) {
            void syncConsentWithServer({ micEnabled: true }).catch(() => {});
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
        title: 'Joined photobooth',
        description: session.peer.mediaConsentGranted
          ? 'Both ready — connecting your live room now.'
          : `Waiting for ${session.peer.profile.displayName} to join.`,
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

  const handleSendChatMessage = useCallback(
    (rawText: string) => {
      if (!session || isTerminalSessionStatus(session.status)) return;
      const checked = validateSessionChatMessage(rawText);
      if (!checked.valid) {
        pushToast({
          tone: 'error',
          title: 'Message not sent',
          description: checked.error ?? 'Enter a valid message.',
        });
        return;
      }

      const clientMessageId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const sent = sendSignal({
        type: 'session:chat',
        sessionId: session.sessionId,
        text: checked.value,
        clientMessageId,
      });

      if (!sent) {
        pushToast({
          tone: 'error',
          title: 'Chat reconnecting',
          description: 'Wait a moment for live chat to reconnect and try again.',
        });
      }
    },
    [session, sendSignal, pushToast]
  );

  const handleNextMatch = async () => {
    if (!session) {
      navigate('/match?autostart=1');
      return;
    }
    setActionBusy('next');
    cleanupHardwareAndTransport();
    if (!isTerminalSessionStatus(session.status)) {
      sendSignal({ type: 'session:leave', sessionId: session.sessionId });
      try {
        await apiFetch(`/api/sessions/${encodeURIComponent(session.sessionId)}/terminate`, {
          method: 'POST',
          body: JSON.stringify({ reason: 'participant_left' }),
        });
      } catch {
        // Proceed straight to next match even if peer already ended the session
      }
    }
    setActionBusy(null);
    navigate('/match?autostart=1');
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
  const isRandomMatch =
    route.searchParams.get('randomMatch') === '1' || session.invitationNote === 'Random Match';
  const inviteSecondsLeft = computeSecondsLeft(session.invitationExpiresAt, nowMs);

  const isLiveBoothStage =
    !isTerminal &&
    (session.status === 'connecting' ||
      session.status === 'connected' ||
      session.status === 'reconnecting' ||
      (session.status === 'ready' && session.bothConsented));

  const unreadChatCount = chatOpen
    ? 0
    : countUnreadChatMessages(chatMessages, session.me.userId, lastSeenChatCount);

  // STATE 3: UNIFIED CAMERA WORKSPACE (Together Booth & Random Match)
  if (isLiveBoothStage) {
    const liveFilterCss = buildBoothFilterCss(selectedFilterId, filterIntensity);
    const activeFilter = getBoothFilter(selectedFilterId);
    const activeEffect = getCameraEffect(selectedEffectId);
    const isCapturingNow =
      captureSnap?.state === 'countdown' ||
      captureSnap?.state === 'capturing' ||
      captureSnap?.state === 'retaking';
    const dataChannelOpen = diagnostics.dataChannelState === 'open';

    const workspaceStatusText = (() => {
      if (peerReconnectingNotice) return 'Reconnecting...';
      if (isCapturingNow && captureSnap && captureSnap.activeShotIndex !== null) {
        return `Photo ${captureSnap.activeShotIndex + 1} of ${captureSnap.shotCount}`;
      }
      if (showReviewView) return 'Your photo is ready!';
      if (diagnostics.peerConnectionState === 'connected' && dataChannelOpen) {
        return 'Connected';
      }
      return transportStatus.label;
    })();

    const handleDualTakePhoto = () => {
      const coord = captureCoordinatorRef.current;
      if (!coord || !captureSnap) return;
      setCaptureNotice(null);
      setReviewDismissed(false);
      const res = coord.prepareSequence({
        layoutId: captureSnap.layoutId,
        countdownSeconds: captureSnap.countdownSeconds,
      });
      if (!res.ok) {
        setCaptureNotice(res.error ?? 'Could not start capture.');
      }
    };

    const handleDualToggleReady = () => {
      const coord = captureCoordinatorRef.current;
      if (!coord || !captureSnap) return;
      setCaptureNotice(null);
      const res = coord.setLocalReady(!captureSnap.localReady);
      if (!res.ok) {
        setCaptureNotice(res.error ?? 'Could not update ready status.');
      }
    };

    const topBar = (
      <UnifiedCameraTopBar
        mode="dual"
        title={session.peer.profile.displayName}
        statusText={workspaceStatusText}
        statusTone={
          diagnostics.peerConnectionState === 'connected' && dataChannelOpen
            ? 'success'
            : sessionTone
        }
        isRandomMatch={isRandomMatch}
        onBackOrLeave={() => void handleLeaveSession()}
        backOrLeaveLabel="Leave Booth"
        leaveBusy={actionBusy === 'leave'}
        mirrored={mirrorLocalPreview}
        onToggleMirror={() => setMirrorLocalPreview((v) => !v)}
        showGuide={showFramingGuide}
        onToggleGuide={() => setShowFramingGuide((v) => !v)}
        isDarkroom={isDarkroom}
        onToggleTheme={toggleTheme}
        devices={cameraSnap.devices}
        selectedDeviceId={cameraSnap.selectedDeviceId}
        onSelectDevice={(id) => void handleSwitchCamera(id)}
        deviceSwitchDisabled={actionBusy === 'camera' || isCapturingNow}
        chatOpen={chatOpen}
        unreadChatCount={unreadChatCount}
        onToggleChat={() => setChatOpen((v) => !v)}
        onNextMatch={isRandomMatch ? () => void handleNextMatch() : undefined}
        nextMatchBusy={actionBusy === 'next'}
        onReport={() => setReportModalOpen(true)}
        onBlock={() => setBlockModalOpen(true)}
        onOpenConnectionInfo={() => setShowDiagnostics(true)}
      />
    );

    const dualStage = (
      <div
        data-testid="dual-camera-stage"
        data-webrtc-init-count={webrtcInitCountRef.current}
        className="flex-1 min-h-0 grid grid-rows-2 sm:grid-rows-1 sm:grid-cols-2 gap-1.5 sm:gap-2"
      >
        {/* Local Participant Camera Tile */}
        <div
          data-testid="dual-local-tile"
          className="relative min-h-0 rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center"
        >
          <video
            ref={localVideoRef}
            muted
            playsInline
            autoPlay
            style={{ filter: liveFilterCss }}
            data-testid="dual-local-video"
            className={
              mediaSnap.cameraEnabled
                ? `w-full h-full object-cover ${mirrorLocalPreview ? '-scale-x-100' : ''}`
                : 'hidden'
            }
          />
          <LiveCameraEffectCanvas
            videoRef={localVideoRef}
            effectId={selectedEffectId}
            active={mediaSnap.cameraEnabled}
            mirrored={mirrorLocalPreview}
            cssFilter={liveFilterCss}
            maxPreviewWidth={960}
            targetFps={24}
          />
          {mediaSnap.cameraEnabled && showFramingGuide && captureSnap ? (
            <CameraFramingGuide
              layoutId={captureSnap.layoutId}
              mode="dual"
              dualSplit={dualSplit}
              slotIndex={captureSnap.activeShotIndex ?? 0}
            />
          ) : null}
          {shutterFlash ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 bg-white/85 pointer-events-none"
            />
          ) : null}
          {captureSnap?.state === 'countdown' && captureSnap.countdownDisplaySecond !== null ? (
            <div
              role="status"
              aria-live="assertive"
              className="absolute inset-0 z-20 bg-black/35 flex flex-col items-center justify-center pointer-events-none"
            >
              <span className="font-display text-6xl sm:text-7xl font-bold text-white drop-shadow">
                {captureSnap.countdownDisplaySecond === 0
                  ? 'Smile!'
                  : captureSnap.countdownDisplaySecond}
              </span>
              {captureSnap.activeShotIndex !== null ? (
                <span className="text-xs font-mono text-white/90 mt-1">
                  Photo {captureSnap.activeShotIndex + 1} of {captureSnap.shotCount}
                </span>
              ) : null}
            </div>
          ) : null}

          {!mediaSnap.cameraEnabled ? (
            <div className="relative z-15 text-center px-3 py-2.5 rounded-2xl bg-surface/90 backdrop-blur-xs border border-hairline space-y-1.5 max-w-[210px]">
              <div className="flex justify-center">
                <ProfileAvatar
                  displayName={session.me.profile.displayName}
                  avatarUrl={session.me.profile.avatarUrl}
                />
              </div>
              <p className="text-xs font-semibold text-ink">Camera is off</p>
              <Button
                size="sm"
                variant="primary"
                loading={actionBusy === 'camera'}
                icon={<Camera className="w-3.5 h-3.5" />}
                onClick={() => void handleToggleCamera()}
                data-testid="dual-enable-camera-btn"
              >
                Turn On Camera
              </Button>
            </div>
          ) : null}

          {/* Minimal Participant Label */}
          <div className="absolute bottom-2 left-2 z-15 flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium pointer-events-none">
            <span>You</span>
            {mediaSnap.cameraEnabled &&
            (selectedFilterId !== 'original' || selectedEffectId !== 'none') ? (
              <span className="text-white/80">
                ·{' '}
                {[
                  selectedFilterId !== 'original' ? activeFilter.shortName : null,
                  selectedEffectId !== 'none' ? activeEffect.shortName : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            ) : null}
          </div>
        </div>

        {/* Remote Participant Camera Tile */}
        <div
          data-testid="dual-remote-tile"
          className="relative min-h-0 rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center"
        >
          <video
            ref={remoteVideoRef}
            playsInline
            autoPlay
            onLoadedData={() => {
              if (remoteVideoActive) setRemoteVideoReady(true);
            }}
            onCanPlay={() => {
              if (remoteVideoActive) setRemoteVideoReady(true);
            }}
            onPlaying={() => {
              if (remoteVideoActive) setRemoteVideoReady(true);
            }}
            onResize={() => {
              const el = remoteVideoRef.current;
              if (remoteVideoActive && el && el.videoWidth > 0) {
                setRemoteVideoReady(true);
              }
            }}
            onEmptied={() => setRemoteVideoReady(false)}
            style={{ filter: liveFilterCss }}
            data-testid="dual-remote-video"
            className={
              remoteVideoActive && remoteVideoReady
                ? 'w-full h-full object-cover'
                : remoteVideoActive
                  ? 'absolute inset-0 w-full h-full object-cover opacity-0 pointer-events-none'
                  : 'hidden'
            }
          />
          <LiveCameraEffectCanvas
            videoRef={remoteVideoRef}
            effectId={selectedEffectId}
            active={remoteVideoActive && remoteVideoReady}
            mirrored={false}
            cssFilter={liveFilterCss}
            maxPreviewWidth={960}
            targetFps={24}
          />
          {shutterFlash ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 bg-white/85 pointer-events-none"
            />
          ) : null}
          {captureSnap?.state === 'countdown' && captureSnap.countdownDisplaySecond !== null ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 bg-black/35 flex flex-col items-center justify-center pointer-events-none"
            >
              <span className="font-display text-6xl sm:text-7xl font-bold text-white drop-shadow">
                {captureSnap.countdownDisplaySecond === 0
                  ? 'Smile!'
                  : captureSnap.countdownDisplaySecond}
              </span>
            </div>
          ) : null}

          {!remoteVideoActive || !remoteVideoReady ? (
            <div className="relative z-15 text-center px-3 py-2.5 rounded-2xl bg-surface/90 backdrop-blur-xs border border-hairline space-y-1.5 max-w-[220px]">
              <div className="flex justify-center">
                <ProfileAvatar
                  displayName={session.peer.profile.displayName}
                  avatarUrl={session.peer.profile.avatarUrl}
                />
              </div>
              <p className="text-xs font-semibold text-ink truncate">
                {diagnostics.peerConnectionState === 'connected'
                  ? peerCameraOn
                    ? `Starting ${session.peer.profile.displayName}'s video...`
                    : `${session.peer.profile.displayName}'s camera is off`
                  : `Connecting to ${session.peer.profile.displayName}...`}
              </p>
            </div>
          ) : null}

          {remoteAudioBlocked ? (
            <div className="absolute top-2.5 right-2.5 z-20">
              <Button
                size="sm"
                variant="primary"
                icon={<Volume2 className="w-3.5 h-3.5" />}
                onClick={() => {
                  setRemoteAudioBlocked(false);
                  void remoteVideoRef.current?.play().catch(() => {});
                  void remoteAudioRef.current?.play().catch(() => {});
                }}
              >
                Enable Audio
              </Button>
            </div>
          ) : null}

          {/* Minimal Participant Label */}
          <div className="absolute bottom-2 left-2 z-15 px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium pointer-events-none max-w-[85%] truncate">
            {session.peer.profile.displayName}
          </div>
        </div>
      </div>
    );

    const dualDock = captureSnap ? (
      <UnifiedCameraControlDock
        mode="dual"
        snapshot={captureSnap}
        peerDisplayName={session.peer.profile.displayName}
        dataChannelOpen={dataChannelOpen}
        localCameraEnabled={mediaSnap.cameraEnabled}
        cameraBusy={actionBusy === 'camera'}
        onToggleCamera={() => void handleToggleCamera()}
        localMicEnabled={mediaSnap.micEnabled}
        micBusy={actionBusy === 'mic'}
        onToggleMic={() => void handleToggleMic()}
        selectedEffectId={selectedEffectId}
        onSelectEffect={setSelectedEffectId}
        selectedFilterId={selectedFilterId}
        filterIntensity={filterIntensity}
        onSelectFilter={setSelectedFilterId}
        onFilterIntensityChange={setFilterIntensity}
        onSelectLayout={(id) => captureCoordinatorRef.current?.setLayout(id)}
        onSelectCountdown={(sec) => captureCoordinatorRef.current?.setCountdownSeconds(sec)}
        dualSplit={dualSplit}
        onDualSplitChange={setDualSplit}
        onTakePhoto={handleDualTakePhoto}
        onToggleReady={handleDualToggleReady}
        onCancelCapture={() => captureCoordinatorRef.current?.cancelSequence('Canceled.')}
        onKeepPhoto={() => captureCoordinatorRef.current?.confirmCompleted()}
        onRespondPrepare={(accept) =>
          captureCoordinatorRef.current?.respondToPrepare(
            accept,
            accept ? undefined : 'Not ready right now.'
          )
        }
        onRespondRetake={(accept) =>
          captureCoordinatorRef.current?.respondToRetake(
            accept,
            accept ? undefined : 'Let us keep this photo.'
          )
        }
        hasReviewShots={hasReviewableShots}
        onOpenReview={() => setReviewDismissed(false)}
        noticeText={
          captureNotice ||
          mediaSnap.cameraError ||
          mediaSnap.micError ||
          captureSnap.error ||
          cameraSnap.deviceChangeNotice ||
          peerReconnectingNotice
        }
      />
    ) : null;

    const dualReview =
      captureCoordinatorRef.current && captureSnap && photoCompositionRef.current ? (
        <PhotoboothCapturePanel
          reviewOnly
          mode="dual"
          coordinator={captureCoordinatorRef.current}
          snapshot={captureSnap}
          compositionService={photoCompositionRef.current}
          sessionId={session.sessionId}
          coParticipantUserId={session.peer.userId}
          peerDisplayName={session.peer.profile.displayName}
          dataChannelOpen={dataChannelOpen}
          localCameraEnabled={mediaSnap.cameraEnabled}
          remoteCameraLive={remoteVideoTrackCount > 0}
          isDarkroom={isDarkroom}
          dualSplit={dualSplit}
          onDualSplitChange={setDualSplit}
          boothFrameId="none"
          boothFilterId={selectedFilterId}
          onBackToCamera={() => setReviewDismissed(true)}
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
              boothFilterId: selectedFilterId,
              boothFrameId: 'none',
            });
            if (payload) {
              const id = saveStudioHandoffSession(payload);
              navigate(`/studio/${encodeURIComponent(id)}`);
            }
          }}
        />
      ) : null;

    const chatDrawerContent = (
      <SessionChatPanel
        embedded
        myUserId={session.me.userId}
        peerDisplayName={session.peer.profile.displayName}
        messages={chatMessages}
        onSendMessage={handleSendChatMessage}
        micEnabled={mediaSnap.micEnabled}
        micBusy={actionBusy === 'mic'}
        onToggleMic={() => void handleToggleMic()}
        isRandomMatch={isRandomMatch}
        connected={wsStatus === 'connected'}
      />
    );

    const workspaceModals = (
      <>
        {/* Keep remote audio persistently mounted even during review mode */}
        <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

        {/* Connection Diagnostics Modal (only shown when explicitly opened from menu) */}
        {showDiagnostics ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Connection details"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDiagnostics(false);
            }}
          >
            <Surface padding="md" className="w-full max-w-lg space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-ink">
                  Connection details
                </h2>
                <button
                  type="button"
                  aria-label="Close connection details"
                  onClick={() => setShowDiagnostics(false)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="text-muted">Connection</p>
                  <p className="font-semibold text-ink mt-0.5 capitalize">
                    {diagnostics.peerConnectionState}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="text-muted">Link</p>
                  <p className="font-semibold text-ink mt-0.5 capitalize">
                    {diagnostics.iceConnectionState}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="text-muted">Latency</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {diagnostics.currentRttMs !== null ? `${diagnostics.currentRttMs} ms` : '—'}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="text-muted">Signaling</p>
                  <p className="font-semibold text-ink mt-0.5 capitalize">
                    {wsStatus}
                    {wsRttMs !== null ? ` (${wsRttMs}ms)` : ''}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="text-muted">Sync Channel</p>
                  <p className="font-semibold text-ink mt-0.5 capitalize">
                    {diagnostics.dataChannelState}
                  </p>
                </div>
                <div className="rounded-lg bg-subtle border border-hairline p-2.5">
                  <p className="text-muted">Route</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {diagnostics.usingRelay ? 'Relay' : 'Direct'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-hairline">
                {captureCoordinatorRef.current ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!dataChannelOpen}
                    onClick={() => captureCoordinatorRef.current?.startClockSync()}
                  >
                    Re-Sync Timer
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={() => webrtcRef.current?.triggerIceRestart()}
                >
                  Reconnect Video
                </Button>
              </div>
            </Surface>
          </div>
        ) : null}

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
      </>
    );

    return (
      <UnifiedCameraWorkspace
        testId={isRandomMatch ? 'random-match-workspace' : 'together-booth-workspace'}
        topBar={topBar}
        stage={dualStage}
        dock={dualDock}
        showReview={showReviewView}
        reviewContent={dualReview}
        chatOpen={chatOpen}
        onCloseChat={() => setChatOpen(false)}
        chatContent={chatDrawerContent}
        modals={workspaceModals}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`With ${session.peer.profile.displayName}`}
        description={
          isRandomMatch
            ? `Random Match · @${session.peer.profile.username}`
            : `@${session.peer.profile.username}`
        }
        action={
          !isTerminal ? (
            <div className="flex flex-wrap items-center gap-2">
              {isRandomMatch ? (
                <Button
                  variant="primary"
                  size="sm"
                  loading={actionBusy === 'next'}
                  icon={<Shuffle className="w-4 h-4" />}
                  onClick={() => void handleNextMatch()}
                >
                  Next Match
                </Button>
              ) : null}
              <Button
                variant="secondary"
                size="sm"
                icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                onClick={toggleTheme}
              >
                {isDarkroom ? 'Light' : 'Darkroom'}
              </Button>
              <Button
                variant="ghost"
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
              <Button
                variant="destructive"
                size="sm"
                loading={actionBusy === 'leave'}
                icon={<PhoneOff className="w-4 h-4" />}
                onClick={() => void handleLeaveSession()}
              >
                Leave
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                icon={<Shuffle className="w-4 h-4" />}
                onClick={() => navigate('/match?autostart=1')}
              >
                Next Match
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate('/session/preview')}>
                Session Lobby
              </Button>
            </div>
          )
        }
      />

      {/* Single Calm Inline Status Bar (replaces 4 telemetry boxes) */}
      <div
        role="region"
        aria-label="Session status"
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-surface border border-hairline text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Radio className={`w-3.5 h-3.5 ${toneTextClass(sessionTone)}`} aria-hidden="true" />
            <span className={toneTextClass(sessionTone)}>
              {session.bothConsented ? transportStatus.label : formatSessionStatusLabel(session.status)}
            </span>
          </span>
          <span className="text-muted">
            Camera:{' '}
            <strong className={toneTextClass(cameraStatus.tone)}>{cameraStatus.label}</strong>
          </span>
          <span className="text-muted">
            Mic: <strong className={toneTextClass(micStatus.tone)}>{micStatus.label}</strong>
          </span>
        </div>

        {!isTerminal && session.bothConsented ? (
          <button
            type="button"
            onClick={() => setShowDiagnostics((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showDiagnostics ? 'Hide details' : 'Connection details'}</span>
          </button>
        ) : null}
      </div>

      {/* Signaling Reconnect Notice */}
      {!isTerminal && wsStatus !== 'connected' ? (
        <Alert tone="warning" title="Reconnecting...">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>Lost connection briefly. Trying to reconnect automatically.</span>
            <Button size="sm" variant="secondary" onClick={reconnectWs}>
              Retry Now
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Peer Reconnecting Banner */}
      {!isTerminal && (session.status === 'reconnecting' || peerReconnectingNotice) ? (
        <Alert tone="warning" title="Partner reconnecting...">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {peerReconnectingNotice ||
                'Temporary connection drop detected. Waiting for your partner to reconnect.'}
            </span>
            {webrtcRef.current ? (
              <Button
                size="sm"
                variant="secondary"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => webrtcRef.current?.triggerIceRestart()}
              >
                Reconnect Video
              </Button>
            ) : null}
          </div>
        </Alert>
      ) : null}

      {/* STATE 1: INVITATION PENDING */}
      {session.status === 'invitation_pending' ? (
        <Surface padding="lg" className="max-w-xl space-y-5">
          <div className="flex items-center gap-3.5">
            <ProfileAvatar
              displayName={session.peer.profile.displayName}
              avatarUrl={session.peer.profile.avatarUrl}
            />
            <div>
              <p className="text-xs font-medium text-shutter">
                {session.myRole === 'initiator'
                  ? 'Waiting for a response'
                  : 'Incoming session invite'}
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

          <div className="flex items-center gap-2 text-sm text-muted">
            <Clock className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
            <span>
              {inviteSecondsLeft > 0
                ? `Expires in ${inviteSecondsLeft}s · Cameras stay off until you both join.`
                : 'Invite expired — checking status...'}
            </span>
          </div>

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
                  Accept Invite
                </Button>
                <Button
                  variant="secondary"
                  loading={actionBusy === 'reject'}
                  icon={<X className="w-4 h-4" />}
                  onClick={() => void handleDeclineOrCancel('reject')}
                >
                  Decline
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
                  Cancel Invite
                </Button>
                <Button
                  variant="ghost"
                  icon={<RefreshCw className="w-4 h-4" />}
                  onClick={() => void loadSession()}
                >
                  Refresh
                </Button>
              </>
            )}
          </div>
        </Surface>
      ) : null}

      {/* STATE 2: GET READY (invitation_accepted / ready before both consented) */}
      {(session.status === 'invitation_accepted' ||
        (session.status === 'ready' && !session.bothConsented)) ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Surface padding="md" className="lg:col-span-7 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-ink">
                Check your camera &amp; mic
              </h2>
              <p className="text-sm text-muted">
                Both start off. Turn them on now or join first and enable them anytime.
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
                    ? `w-full h-full object-cover ${mirrorLocalPreview ? '-scale-x-100' : ''}`
                    : 'hidden'
                }
              />
              {!mediaSnap.cameraEnabled ? (
                <div className="text-center px-6 space-y-2">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-surface border border-hairline text-muted mx-auto">
                    <CameraOff className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-ink">Camera is off</p>
                </div>
              ) : (
                <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/70 text-white text-xs">
                  Preview
                </div>
              )}
            </div>

            {mediaSnap.cameraError ? (
              <Alert tone="danger" title="Camera issue">
                {mediaSnap.cameraError}
              </Alert>
            ) : null}
            {mediaSnap.micError ? (
              <Alert tone="danger" title="Microphone issue">
                {mediaSnap.micError}
              </Alert>
            ) : null}

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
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
                {mediaSnap.cameraEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
              </Button>
              <Button
                variant={mediaSnap.micEnabled ? 'secondary' : 'ghost'}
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
                {mediaSnap.micEnabled ? 'Mute Mic' : 'Turn On Mic'}
              </Button>
            </div>
          </Surface>

          <Surface padding="md" className="lg:col-span-5 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-ink">Ready to join?</h2>
              <p className="text-sm text-muted">
                The booth opens as soon as both of you click Join.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl bg-subtle border border-hairline px-3.5 py-3 flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-ink">You</span>
                <span
                  className={`text-xs font-medium ${
                    session.me.mediaConsentGranted ? 'text-success' : 'text-muted'
                  }`}
                >
                  {session.me.mediaConsentGranted ? 'Ready' : 'Not joined yet'}
                </span>
              </div>

              <div className="rounded-xl bg-subtle border border-hairline px-3.5 py-3 flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-ink truncate">
                  {session.peer.profile.displayName}
                </span>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    session.peer.mediaConsentGranted ? 'text-success' : 'text-muted'
                  }`}
                >
                  {session.peer.mediaConsentGranted ? 'Ready' : 'Waiting...'}
                </span>
              </div>
            </div>

            {session.me.mediaConsentGranted ? (
              <Alert tone="success" title="You're ready">
                Waiting for {session.peer.profile.displayName} to join.
              </Alert>
            ) : (
              <Button
                variant="primary"
                className="w-full"
                loading={actionBusy === 'consent'}
                icon={<CheckCircle2 className="w-4 h-4" />}
                onClick={() => void handleGrantConsentAndConnect()}
              >
                Join Photobooth
              </Button>
            )}

            <p className="text-xs text-muted flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
              <span>Private encrypted call. Never recorded. Leave anytime to cut camera &amp; mic instantly.</span>
            </p>
          </Surface>
        </div>
      ) : null}

      {/* Live Booth Stage (State 3) is rendered above via UnifiedCameraWorkspace */}

      {/* STATE 4: SESSION ENDED */}
      {isTerminal ? (
        <Surface padding="lg" className="max-w-xl space-y-5">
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
              <h2 className="font-display text-xl font-semibold text-ink">
                {formatSessionStatusLabel(session.status)}
              </h2>
              <p className="text-sm text-muted">{formatEndReason(session.endReason)}</p>
            </div>
          </div>

          <p className="text-xs text-muted">
            Your camera and microphone are off. Start a new invite anytime from Connections.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              icon={<Shuffle className="w-4 h-4" />}
              onClick={() => navigate('/match?autostart=1')}
            >
              Find Next Match
            </Button>
            <Button variant="secondary" onClick={() => navigate('/session/preview')}>
              Back to Sessions
            </Button>
            <Button variant="ghost" onClick={() => navigate('/connections')}>
              Connections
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

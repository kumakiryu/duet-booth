import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  CloudUpload,
  Layers,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { Surface } from '../ui/Surface';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { LayoutPreviewGraphic } from './LayoutPreviewGraphic';
import { SaveToGalleryModal, type SaveToGalleryPayload } from '../gallery/SaveToGalleryModal';
import { PHOTOBOOTH_LAYOUTS, getPhotoboothLayout } from '../../lib/photobooth/layouts';
import { isCaptureSequenceInProgress } from '../../lib/photobooth/state-machine';
import type { PhotoCompositionService } from '../../lib/photobooth/composition';
import type { SyncCaptureCoordinator } from '../../lib/photobooth/sync-coordinator';
import {
  SUPPORTED_COUNTDOWNS,
  type CaptureSequenceSnapshot,
  type CaptureState,
  type CompositionResult,
  type CountdownDuration,
  type ParticipantCaptureStatus,
  type PhotoboothLayoutId,
} from '../../lib/photobooth/types';

interface PhotoboothCapturePanelProps {
  mode: 'dual' | 'solo';
  coordinator: SyncCaptureCoordinator;
  snapshot: CaptureSequenceSnapshot;
  compositionService: PhotoCompositionService;
  sessionId?: string;
  coParticipantUserId?: string;
  peerDisplayName?: string;
  dataChannelOpen: boolean;
  localCameraEnabled: boolean;
  remoteCameraLive: boolean;
  isDarkroom: boolean;
  onEnableCameraClick?: () => void;
  onOpenInStudio?: () => void;
}

function formatCaptureStateLabel(state: CaptureState): string {
  switch (state) {
    case 'idle':
      return 'Idle · Ready to Prepare';
    case 'preparing':
      return 'Preparing · Awaiting Readiness';
    case 'waiting_for_participant':
      return 'Waiting for Partner Acceptance';
    case 'ready':
      return 'Mutually Ready · Scheduling';
    case 'countdown':
      return 'Synchronized Countdown';
    case 'capturing':
      return 'Capturing Frame';
    case 'reviewing':
      return 'Reviewing Captured Shots';
    case 'retaking':
      return 'Coordinating Shot Retake';
    case 'completed':
      return 'Sequence Complete';
    case 'cancelled':
      return 'Cancelled';
    case 'failed':
      return 'Capture Failed';
    case 'participant_disconnected':
      return 'Partner Disconnected';
  }
}

function formatParticipantStatusLabel(status: ParticipantCaptureStatus): string {
  switch (status) {
    case 'not_ready':
      return 'Not Ready';
    case 'preparing':
      return 'Preparing';
    case 'ready':
      return 'Ready';
    case 'counting_down':
      return 'Counting Down';
    case 'capturing':
      return 'Capturing';
    case 'reviewing':
      return 'Reviewing';
    case 'retaking':
      return 'Retaking';
    case 'finished':
      return 'Finished';
    case 'disconnected':
      return 'Disconnected';
    case 'unable_to_capture':
      return 'Unable to Capture';
  }
}

function captureStateToneClass(state: CaptureState): string {
  if (state === 'ready' || state === 'completed' || state === 'reviewing') return 'text-success';
  if (state === 'countdown' || state === 'capturing' || state === 'retaking') return 'text-shutter';
  if (state === 'preparing' || state === 'waiting_for_participant') return 'text-warning';
  if (state === 'failed' || state === 'participant_disconnected') return 'text-danger';
  return 'text-ink';
}

function participantToneClass(status: ParticipantCaptureStatus): string {
  if (status === 'ready' || status === 'finished' || status === 'reviewing') return 'text-success';
  if (status === 'counting_down' || status === 'capturing' || status === 'retaking') {
    return 'text-shutter';
  }
  if (status === 'preparing') return 'text-warning';
  if (status === 'disconnected' || status === 'unable_to_capture') return 'text-danger';
  return 'text-ink';
}

export function PhotoboothCapturePanel({
  mode,
  coordinator,
  snapshot,
  compositionService,
  sessionId,
  coParticipantUserId,
  peerDisplayName = 'Your partner',
  dataChannelOpen,
  localCameraEnabled,
  remoteCameraLive,
  isDarkroom,
  onEnableCameraClick,
  onOpenInStudio,
}: PhotoboothCapturePanelProps) {
  const [composition, setComposition] = useState<CompositionResult | null>(null);
  const [composing, setComposing] = useState(false);
  const [composeError, setComposeError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const [savePayload, setSavePayload] = useState<SaveToGalleryPayload | null>(null);

  const activeLayout = useMemo(
    () => getPhotoboothLayout(snapshot.layoutId),
    [snapshot.layoutId]
  );

  const inProgress = isCaptureSequenceInProgress(snapshot.state);
  const canEditLayout =
    snapshot.state === 'idle' ||
    snapshot.state === 'completed' ||
    snapshot.state === 'cancelled' ||
    snapshot.state === 'failed';
  const canEditCountdown = canEditLayout || snapshot.state === 'reviewing';

  const capturedShotsFingerprint = useMemo(
    () =>
      snapshot.shots
        .map(
          (s) =>
            `${s.shotId}:${s.attempt}:${s.status}:${s.localFrame?.id ?? 'none'}:${s.remotePreviewFrame?.id ?? 'none'}`
        )
        .join('|'),
    [snapshot.shots]
  );

  const hasAnyCapturedFrame = useMemo(
    () => snapshot.shots.some((s) => Boolean(s.localFrame || s.remotePreviewFrame)),
    [snapshot.shots]
  );

  const runComposition = useCallback(async () => {
    if (!hasAnyCapturedFrame) {
      setComposition(null);
      return;
    }
    setComposing(true);
    setComposeError(null);
    try {
      const result = await compositionService.compose({
        layoutId: snapshot.layoutId,
        shots: snapshot.shots,
        darkroomStyle: isDarkroom,
      });
      setComposition(result);
    } catch (err) {
      setComposeError(
        err instanceof Error ? err.message : 'Unable to compose photobooth layout.'
      );
    } finally {
      setComposing(false);
    }
  }, [hasAnyCapturedFrame, compositionService, snapshot.layoutId, snapshot.shots, isDarkroom]);

  // Automatically compose layout preview when entering reviewing or completed (or after retake)
  useEffect(() => {
    if (
      (snapshot.state === 'reviewing' || snapshot.state === 'completed') &&
      hasAnyCapturedFrame
    ) {
      void runComposition();
    } else if (snapshot.shots.length === 0) {
      setComposition(null);
      setComposeError(null);
    }
  }, [snapshot.state, capturedShotsFingerprint, hasAnyCapturedFrame, isDarkroom, runComposition, snapshot.shots.length]);

  const handleSelectLayout = (layoutId: PhotoboothLayoutId) => {
    setLocalNotice(null);
    coordinator.setLayout(layoutId);
  };

  const handleSelectCountdown = (seconds: CountdownDuration) => {
    setLocalNotice(null);
    coordinator.setCountdownSeconds(seconds);
  };

  const handlePrepareOrStart = () => {
    setLocalNotice(null);
    if (mode === 'solo') {
      if (!localCameraEnabled) {
        setLocalNotice('Enable your camera before starting a solo capture sequence.');
        return;
      }
      const prep = coordinator.prepareSequence({
        layoutId: snapshot.layoutId,
        countdownSeconds: snapshot.countdownSeconds,
      });
      if (!prep.ok) {
        setLocalNotice(prep.error ?? 'Could not prepare capture sequence.');
        return;
      }
      const readyRes = coordinator.setLocalReady(true);
      if (!readyRes.ok) {
        setLocalNotice(readyRes.error ?? 'Could not start capture countdown.');
      }
      return;
    }

    const res = coordinator.prepareSequence({
      layoutId: snapshot.layoutId,
      countdownSeconds: snapshot.countdownSeconds,
    });
    if (!res.ok) {
      setLocalNotice(res.error ?? 'Unable to prepare capture sequence.');
    }
  };

  const handleToggleReady = () => {
    setLocalNotice(null);
    const res = coordinator.setLocalReady(!snapshot.localReady);
    if (!res.ok) {
      setLocalNotice(res.error ?? 'Unable to update capture readiness.');
    }
  };

  const handleRequestRetake = (shotIndex: number) => {
    setLocalNotice(null);
    const res = coordinator.requestRetake(shotIndex, snapshot.countdownSeconds);
    if (!res.ok) {
      setLocalNotice(res.error ?? 'Unable to request shot retake.');
    }
  };

  return (
    <section
      aria-labelledby="photobooth-engine-heading"
      className="space-y-5"
      data-testid="photobooth-capture-panel"
    >
      {/* 3 Distinct Capture State Dimensions (Complements Phase 4's 4 Session/Media/Transport Dimensions) */}
      <Surface padding="md" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-mono text-shutter uppercase tracking-wide">
              {mode === 'dual'
                ? 'Phase 5 · Synchronized Dual Photobooth Engine'
                : 'Phase 5 · Solo Local Photobooth Engine'}
            </p>
            <h2
              id="photobooth-engine-heading"
              className="font-display text-lg font-semibold text-ink"
            >
              Digital Photobooth Capture Studio
            </h2>
          </div>

          {mode === 'dual' ? (
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted">
              <span>
                Clock Sync:{' '}
                <strong className={snapshot.clockSync.synchronized ? 'text-success' : 'text-warning'}>
                  {snapshot.clockSync.synchronized
                    ? `${snapshot.clockSync.offsetMs >= 0 ? '+' : ''}${snapshot.clockSync.offsetMs}ms · RTT ${snapshot.clockSync.medianRttMs}ms`
                    : dataChannelOpen
                      ? `Calibrating (${snapshot.clockSync.sampleCount}/3)`
                      : 'Waiting for DataChannel'}
                </strong>
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={!dataChannelOpen || inProgress}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => coordinator.startClockSync()}
              >
                Re-Sync Clock
              </Button>
            </div>
          ) : null}
        </div>

        {/* Capture Dimension Cards */}
        <div
          role="region"
          aria-label="Capture coordination and participant readiness states"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div className="rounded-xl bg-subtle border border-hairline p-3 space-y-1">
            <div className="flex items-center justify-between text-xs font-mono text-muted">
              <span>CAPTURE COORDINATION</span>
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <p className={`text-sm font-semibold ${captureStateToneClass(snapshot.state)}`}>
              {formatCaptureStateLabel(snapshot.state)}
            </p>
            <p className="text-xs text-muted">
              {snapshot.sequenceId
                ? `Seq ${snapshot.sequenceId.slice(-6)} · ${activeLayout.name}`
                : `${activeLayout.name} (${activeLayout.shotCount} shots)`}
            </p>
          </div>

          <div className="rounded-xl bg-subtle border border-hairline p-3 space-y-1">
            <div className="flex items-center justify-between text-xs font-mono text-muted">
              <span>LOCAL CAPTURE STATE</span>
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <p className={`text-sm font-semibold ${participantToneClass(snapshot.localParticipantStatus)}`}>
              {formatParticipantStatusLabel(snapshot.localParticipantStatus)}
            </p>
            <p className="text-xs text-muted">
              Camera for capture: {localCameraEnabled ? 'Active' : 'Off (required)'}
            </p>
          </div>

          <div className="rounded-xl bg-subtle border border-hairline p-3 space-y-1">
            <div className="flex items-center justify-between text-xs font-mono text-muted">
              <span>{mode === 'dual' ? 'REMOTE READINESS' : 'CAPTURE MODE'}</span>
              <Timer className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <p className={`text-sm font-semibold ${participantToneClass(snapshot.remoteParticipantStatus)}`}>
              {mode === 'dual'
                ? formatParticipantStatusLabel(snapshot.remoteParticipantStatus)
                : 'Solo Local Practice'}
            </p>
            <p className="text-xs text-muted">
              {mode === 'dual'
                ? `${peerDisplayName}: ${remoteCameraLive ? 'Video live' : 'Camera off'}`
                : 'Captures directly from your local camera'}
            </p>
          </div>
        </div>

        {/* Incoming Prepare Sequence Invitation (Dual Mode) */}
        {mode === 'dual' && snapshot.pendingPrepareInvite ? (
          <Alert
            tone="info"
            title={`${peerDisplayName} invited you to take photos together`}
          >
            <div className="space-y-3">
              <p>
                Layout:{' '}
                <strong>
                  {getPhotoboothLayout(snapshot.pendingPrepareInvite.layoutId).name}
                </strong>{' '}
                ({snapshot.pendingPrepareInvite.shotCount} shots) · Countdown:{' '}
                <strong>{snapshot.pendingPrepareInvite.countdownSeconds}s</strong>. Accepting
                enters preparation — capture will NOT start until both of you click Ready.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Check className="w-3.5 h-3.5" />}
                  onClick={() => coordinator.respondToPrepare(true)}
                >
                  Accept &amp; Prepare
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<X className="w-3.5 h-3.5" />}
                  onClick={() => coordinator.respondToPrepare(false, 'Not ready for photos right now.')}
                >
                  Decline
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {/* Incoming Synchronized Retake Request (Dual Mode) */}
        {mode === 'dual' && snapshot.pendingRetakeInvite ? (
          <Alert
            tone="warning"
            title={`${peerDisplayName} requested a synchronized retake of Shot ${snapshot.pendingRetakeInvite.shotIndex + 1}`}
          >
            <div className="space-y-3">
              <p>
                Accepting will replace Shot {snapshot.pendingRetakeInvite.shotIndex + 1} (Attempt #
                {snapshot.pendingRetakeInvite.newAttempt}) with a synchronized{' '}
                {snapshot.pendingRetakeInvite.countdownSeconds}s countdown.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  icon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => coordinator.respondToRetake(true)}
                >
                  Accept Retake
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<X className="w-3.5 h-3.5" />}
                  onClick={() => coordinator.respondToRetake(false, 'Let us keep the original shot.')}
                >
                  Keep Original
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {/* Honest Warnings, Errors & Cancel Notices */}
        {snapshot.error || localNotice ? (
          <Alert tone="danger" title="Capture status notice">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{snapshot.error || localNotice}</span>
              {!localCameraEnabled && onEnableCameraClick ? (
                <Button size="sm" variant="secondary" onClick={onEnableCameraClick}>
                  Enable Camera
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}

        {snapshot.syncWarning ? (
          <Alert tone="warning" title="Synchronization timing notice">
            {snapshot.syncWarning}
          </Alert>
        ) : null}

        {snapshot.lastCancelReason &&
        (snapshot.state === 'cancelled' || snapshot.state === 'idle') ? (
          <Alert tone="info" title="Capture sequence notice">
            {snapshot.lastCancelReason}
          </Alert>
        ) : null}

        {/* Active Countdown / Capturing Live Banner */}
        {(snapshot.state === 'countdown' || snapshot.state === 'capturing') &&
        snapshot.activeShotIndex !== null ? (
          <div
            role="status"
            aria-live="assertive"
            className="rounded-2xl border-2 border-shutter bg-subtle p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-shutter text-shutter-ink flex items-center justify-center font-display text-3xl font-bold shrink-0">
                {snapshot.state === 'capturing'
                  ? '●'
                  : snapshot.countdownDisplaySecond === 0
                    ? 'GO'
                    : snapshot.countdownDisplaySecond ?? snapshot.countdownSeconds}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-mono text-shutter uppercase tracking-wide">
                  Shot {snapshot.activeShotIndex + 1} of {snapshot.shotCount}
                  {snapshot.shots[snapshot.activeShotIndex]?.attempt > 1
                    ? ` · Retake Attempt #${snapshot.shots[snapshot.activeShotIndex].attempt}`
                    : ''}
                </p>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {snapshot.state === 'capturing'
                    ? 'Capturing synchronized frame...'
                    : snapshot.countdownDisplaySecond === 0
                      ? 'Hold still — shutter firing!'
                      : `Get ready — capturing in ${snapshot.countdownDisplaySecond}s`}
                </h3>
                <p className="text-xs text-muted">
                  Keep this browser tab in the foreground for best timer accuracy.
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="destructive"
              icon={<X className="w-4 h-4" />}
              onClick={() => coordinator.cancelSequence('Capture sequence cancelled during countdown.')}
            >
              Cancel Sequence
            </Button>
          </div>
        ) : null}

        {/* Step A: Layout Selector (All 8 Layouts) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-ink">
              1. Choose Photobooth Layout (8)
            </h3>
            <span className="text-xs font-mono text-muted">
              {activeLayout.name} · {activeLayout.aspectRatioLabel} · {activeLayout.canvasWidth}×
              {activeLayout.canvasHeight}px
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PHOTOBOOTH_LAYOUTS.map((layout) => {
              const selected = layout.id === snapshot.layoutId;
              return (
                <button
                  key={layout.id}
                  type="button"
                  disabled={!canEditLayout}
                  aria-pressed={selected}
                  onClick={() => handleSelectLayout(layout.id)}
                  className={[
                    'text-left rounded-xl border p-3 transition-colors duration-150 flex flex-col justify-between gap-2.5',
                    selected
                      ? 'bg-surface border-shutter ring-1 ring-shutter/30'
                      : 'bg-surface border-hairline hover:border-hairline-strong',
                    !canEditLayout ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-center py-1">
                    <LayoutPreviewGraphic layout={layout} selected={selected} className="h-14 w-auto" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-mono text-muted">{layout.aspectRatioLabel}</p>
                    <p className="font-display text-xs font-semibold text-ink leading-snug">
                      {layout.name}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step B: Countdown Duration & Explicit Capture Controls */}
        <div className="pt-2 border-t border-hairline flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-mono text-muted">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>2. COUNTDOWN TIMER</span>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Countdown duration">
              {SUPPORTED_COUNTDOWNS.map((sec) => {
                const active = snapshot.countdownSeconds === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    disabled={!canEditCountdown}
                    aria-pressed={active}
                    onClick={() => handleSelectCountdown(sec)}
                    className={[
                      'px-3 py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors whitespace-nowrap',
                      active
                        ? 'bg-shutter text-shutter-ink border-shutter'
                        : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                      !canEditCountdown ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
                    ].join(' ')}
                  >
                    {sec === 0 ? '0s (Instant)' : `${sec}s`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Idle / Cancelled / Failed / Completed -> Prepare or Start */}
            {(snapshot.state === 'idle' ||
              snapshot.state === 'cancelled' ||
              snapshot.state === 'failed' ||
              snapshot.state === 'completed') && (
              <div className="flex flex-col sm:items-end gap-1">
                <Button
                  variant="primary"
                  disabled={mode === 'dual' ? !dataChannelOpen : !localCameraEnabled}
                  icon={<Camera className="w-4 h-4" />}
                  onClick={handlePrepareOrStart}
                >
                  {mode === 'dual'
                    ? `Prepare ${activeLayout.shotCount}-Shot Capture`
                    : `Start ${activeLayout.shotCount}-Shot Capture`}
                </Button>
                {mode === 'dual' && !dataChannelOpen ? (
                  <span className="text-[11px] font-mono text-muted">
                    Waiting for peer-to-peer DataChannel to open…
                  </span>
                ) : mode === 'solo' && !localCameraEnabled ? (
                  <span className="text-[11px] font-mono text-muted">
                    Enable your camera above to start capture.
                  </span>
                ) : null}
              </div>
            )}

            {/* Waiting for participant to accept prepare_request */}
            {snapshot.state === 'waiting_for_participant' && (
              <Button
                variant="secondary"
                icon={<X className="w-4 h-4" />}
                onClick={() => coordinator.cancelSequence('Capture invitation withdrawn.')}
              >
                Cancel Invitation
              </Button>
            )}

            {/* Preparing / Ready -> Explicit Readiness Confirmation */}
            {(snapshot.state === 'preparing' || snapshot.state === 'ready') && (
              <>
                <Button
                  variant={snapshot.localReady ? 'secondary' : 'primary'}
                  icon={
                    snapshot.localReady ? (
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )
                  }
                  onClick={handleToggleReady}
                >
                  {snapshot.localReady ? 'Ready Confirmed (Undo)' : "I'm Ready to Capture"}
                </Button>
                <Button
                  variant="ghost"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => coordinator.cancelSequence('Preparation cancelled.')}
                >
                  Cancel
                </Button>
              </>
            )}

            {/* Reviewing / Completed -> Confirm & Restart */}
            {snapshot.state === 'reviewing' && (
              <Button
                variant="primary"
                icon={<CheckCircle2 className="w-4 h-4" />}
                onClick={() => coordinator.confirmCompleted()}
              >
                Confirm Sequence
              </Button>
            )}

            {(snapshot.state === 'reviewing' ||
              snapshot.state === 'completed' ||
              snapshot.state === 'cancelled' ||
              snapshot.state === 'failed') &&
              snapshot.shots.length > 0 && (
                <Button
                  variant="secondary"
                  icon={<RotateCcw className="w-4 h-4" />}
                  onClick={() => coordinator.restartSequence()}
                >
                  Restart Sequence
                </Button>
              )}
          </div>
        </div>

        {/* Helpful Dual-Mode Readiness Explainer */}
        {mode === 'dual' && snapshot.state === 'preparing' ? (
          <div className="rounded-xl bg-subtle border border-hairline px-3.5 py-2.5 text-xs text-ink-secondary flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Explicit Capture Readiness:</strong> Capture starts automatically only when
              both you ({snapshot.localReady ? 'Ready' : 'Not Ready'}) and {peerDisplayName} (
              {snapshot.remoteReady ? 'Ready' : 'Not Ready'}) confirm readiness with active cameras.
            </span>
          </div>
        ) : null}
      </Surface>

      {/* Shot Review Strip & Composed Layout Preview */}
      {snapshot.shots.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Individual Captured Shots (with Local vs Remote Stream distinction & Retake) */}
          <Surface padding="md" className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  Captured Shots ({snapshot.shots.filter((s) => s.status === 'captured').length}/
                  {snapshot.shots.length})
                </h3>
                <p className="text-xs text-muted">
                  Each slot preserves exact capture order and separates local capture from remote
                  peer video frames.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {snapshot.shots.map((shot) => {
                const slotDef = activeLayout.slots[shot.shotIndex];
                const canRetake =
                  (snapshot.state === 'reviewing' || snapshot.state === 'completed') &&
                  localCameraEnabled &&
                  (mode === 'solo' || dataChannelOpen);

                return (
                  <div
                    key={shot.shotId}
                    className="rounded-xl border border-hairline bg-subtle p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-ink">
                        Shot {shot.shotIndex + 1} · {slotDef?.label ?? `Slot ${shot.shotIndex + 1}`}
                      </span>
                      <span className="font-mono text-muted">
                        {shot.attempt > 1 ? `Attempt #${shot.attempt}` : shot.status}
                      </span>
                    </div>

                    {/* Visual Frame Preview: clearly distinguishes Local vs Remote Stream */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface border border-hairline flex items-center justify-center">
                        {shot.localFrame ? (
                          <img
                            src={shot.localFrame.objectUrl}
                            alt={`Shot ${shot.shotIndex + 1} local capture`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] font-mono text-muted px-2 text-center">
                            {shot.status === 'countdown'
                              ? 'Counting...'
                              : shot.status === 'capturing'
                                ? 'Capturing...'
                                : shot.error
                                  ? 'Failed'
                                  : 'Pending'}
                          </span>
                        )}
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-white">
                          Local
                        </span>
                      </div>

                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface border border-hairline flex items-center justify-center">
                        {mode === 'solo' ? (
                          <span className="text-[11px] text-muted px-2 text-center">
                            Solo mode
                          </span>
                        ) : shot.remotePreviewFrame ? (
                          <img
                            src={shot.remotePreviewFrame.objectUrl}
                            alt={`Shot ${shot.shotIndex + 1} remote stream frame`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] font-mono text-muted px-2 text-center">
                            {shot.status === 'captured' ? 'Peer cam off' : 'Pending'}
                          </span>
                        )}
                        {mode === 'dual' ? (
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-white">
                            Remote Stream
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Honest timing & sync metadata */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted">
                      <span>
                        {shot.localDeviationMs !== null
                          ? `Drift: ${shot.localDeviationMs >= 0 ? '+' : ''}${shot.localDeviationMs}ms`
                          : 'Not captured yet'}
                        {shot.syncWithinTolerance === false ? ' · Out of sync' : ''}
                      </span>
                      {canRetake ? (
                        <button
                          type="button"
                          onClick={() => handleRequestRetake(shot.shotIndex)}
                          className="inline-flex items-center gap-1 text-shutter hover:underline font-medium cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Retake
                        </button>
                      ) : null}
                    </div>

                    {shot.error ? (
                      <p className="text-xs text-danger flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{shot.error}</span>
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Surface>

          {/* Composed Photobooth Layout Preview */}
          <Surface padding="md" className="lg:col-span-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  Final Layout Composition
                </h3>
                <p className="text-xs text-muted">
                  {activeLayout.name} · {activeLayout.canvasWidth}×{activeLayout.canvasHeight}px
                </p>
              </div>
              {hasAnyCapturedFrame ? (
                <Button
                  size="sm"
                  variant="ghost"
                  loading={composing}
                  icon={<Sparkles className="w-3.5 h-3.5" />}
                  onClick={() => void runComposition()}
                >
                  Refresh
                </Button>
              ) : null}
            </div>

            {composeError ? (
              <Alert tone="danger" title="Composition error">
                {composeError}
              </Alert>
            ) : null}

            <div className="rounded-xl bg-subtle border border-hairline p-4 flex items-center justify-center min-h-[280px]">
              {composition ? (
                <img
                  src={composition.objectUrl}
                  alt={`Composed ${activeLayout.name} photobooth preview`}
                  className="max-h-[440px] w-auto rounded-lg shadow-sm border border-hairline"
                  data-testid="composed-layout-preview"
                />
              ) : (
                <div className="text-center space-y-2 max-w-xs">
                  <LayoutPreviewGraphic
                    layout={activeLayout}
                    selected
                    className="h-24 w-auto mx-auto opacity-80"
                  />
                  <p className="text-xs text-muted">
                    {composing
                      ? 'Composing captured shots into layout...'
                      : 'Complete the capture sequence to generate the composed photobooth preview.'}
                  </p>
                </div>
              )}
            </div>

            {composition ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button
                    variant="primary"
                    className="w-full"
                    icon={<CloudUpload className="w-4 h-4" />}
                    onClick={() => {
                      const sourceBlobs = snapshot.shots
                        .map((s) => s.localFrame?.blob ?? s.remotePreviewFrame?.blob ?? null)
                        .filter((b): b is Blob => Boolean(b));
                      setSavePayload({
                        getPrimaryBlob: async () => composition.blob,
                        sourceBlobs,
                        layoutId: snapshot.layoutId,
                        captureMode: mode,
                        mediaCategory: 'photobooth_composition',
                        sessionId: mode === 'dual' ? (sessionId ?? null) : null,
                        coParticipantUserId: mode === 'dual' ? (coParticipantUserId ?? null) : null,
                        peerDisplayName: mode === 'dual' ? peerDisplayName : undefined,
                      });
                    }}
                    data-testid="booth-save-to-gallery-btn"
                  >
                    Save to Gallery
                  </Button>
                  {onOpenInStudio ? (
                    <Button
                      variant="secondary"
                      className="w-full"
                      icon={<Sliders className="w-4 h-4" />}
                      onClick={onOpenInStudio}
                      data-testid="open-in-studio-btn"
                    >
                      Open in Studio
                    </Button>
                  ) : null}
                </div>
                <div className="space-y-1.5 text-xs text-muted">
                  <p className="font-mono">
                    Populated slots: {composition.populatedSlotCount}/{composition.totalSlotCount} ·{' '}
                    {composition.width}×{composition.height}px · {composition.mimeType}
                  </p>
                  <p>
                    Save privately to your personal gallery (owner-only by default, with dual
                    consent before sharing two-person captures) or open in Creative Studio for
                    filters, frames, stickers, and crop adjustments.
                  </p>
                </div>
              </div>
            ) : null}
          </Surface>
        </div>
      ) : null}

      <SaveToGalleryModal
        open={Boolean(savePayload)}
        payload={savePayload}
        onClose={() => setSavePayload(null)}
      />
    </section>
  );
}

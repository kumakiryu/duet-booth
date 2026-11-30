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
import type {
  DualSplitOrientation,
  PhotoCompositionService,
} from '../../lib/photobooth/composition';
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
  dualSplit?: DualSplitOrientation;
  onDualSplitChange?: (next: DualSplitOrientation) => void;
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
  dualSplit,
  onDualSplitChange,
  onEnableCameraClick,
  onOpenInStudio,
}: PhotoboothCapturePanelProps) {
  const [composition, setComposition] = useState<CompositionResult | null>(null);
  const [composing, setComposing] = useState(false);
  const [composeError, setComposeError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const [savePayload, setSavePayload] = useState<SaveToGalleryPayload | null>(null);
  const [internalDualSplit, setInternalDualSplit] = useState<DualSplitOrientation>('auto');

  const activeDualSplit = dualSplit ?? internalDualSplit;
  const handleSelectDualSplit = (next: DualSplitOrientation) => {
    setInternalDualSplit(next);
    onDualSplitChange?.(next);
  };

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
        dualSplit: activeDualSplit,
      });
      setComposition(result);
    } catch (err) {
      setComposeError(
        err instanceof Error ? err.message : 'Unable to compose photobooth layout.'
      );
    } finally {
      setComposing(false);
    }
  }, [hasAnyCapturedFrame, compositionService, snapshot.layoutId, snapshot.shots, isDarkroom, activeDualSplit]);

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

  const statusLine = (() => {
    if (snapshot.state === 'waiting_for_participant') {
      return `Waiting for ${peerDisplayName} to accept...`;
    }
    if (snapshot.state === 'preparing') {
      if (snapshot.localReady && !snapshot.remoteReady) {
        return `You're ready — waiting for ${peerDisplayName}...`;
      }
      if (!snapshot.localReady && snapshot.remoteReady) {
        return `${peerDisplayName} is ready — tap "I'm Ready" to begin!`;
      }
      return `Both of you tap "I'm Ready" when you're set.`;
    }
    if (snapshot.state === 'ready') {
      return 'Starting countdown...';
    }
    if (snapshot.state === 'reviewing') {
      return 'Review your shots or retake any frame below.';
    }
    if (snapshot.state === 'completed') {
      return 'Strip ready — save it or customize in the Photo Editor.';
    }
    if (mode === 'dual' && !dataChannelOpen) {
      return `Connecting booth controls with ${peerDisplayName}...`;
    }
    return null;
  })();

  return (
    <section
      aria-labelledby="photobooth-engine-heading"
      className="space-y-5"
      data-testid="photobooth-capture-panel"
    >
      <Surface padding="md" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="photobooth-engine-heading"
            className="font-display text-lg font-semibold text-ink"
          >
            {mode === 'dual' ? 'Take Photos Together' : 'Take Photos'}
          </h2>
          {statusLine ? (
            <p className={`text-xs font-medium ${captureStateToneClass(snapshot.state)}`}>
              {statusLine}
            </p>
          ) : null}
        </div>

        {/* Incoming Prepare Sequence Invitation (Dual Mode) */}
        {mode === 'dual' && snapshot.pendingPrepareInvite ? (
          <Alert
            tone="info"
            title={`${peerDisplayName} wants to take photos`}
          >
            <div className="space-y-3">
              <p>
                {getPhotoboothLayout(snapshot.pendingPrepareInvite.layoutId).name} (
                {snapshot.pendingPrepareInvite.shotCount} shots ·{' '}
                {snapshot.pendingPrepareInvite.countdownSeconds}s timer)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Check className="w-3.5 h-3.5" />}
                  onClick={() => coordinator.respondToPrepare(true)}
                >
                  Join Shoot
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<X className="w-3.5 h-3.5" />}
                  onClick={() => coordinator.respondToPrepare(false, 'Not ready for photos right now.')}
                >
                  Not Now
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {/* Incoming Synchronized Retake Request (Dual Mode) */}
        {mode === 'dual' && snapshot.pendingRetakeInvite ? (
          <Alert
            tone="warning"
            title={`${peerDisplayName} wants to retake Shot ${snapshot.pendingRetakeInvite.shotIndex + 1}`}
          >
            <div className="space-y-3">
              <p>
                This will reshoot frame {snapshot.pendingRetakeInvite.shotIndex + 1} with a{' '}
                {snapshot.pendingRetakeInvite.countdownSeconds}s timer.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  icon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => coordinator.respondToRetake(true)}
                >
                  Retake Together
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

        {/* Honest Warnings & Errors */}
        {snapshot.error || localNotice ? (
          <Alert tone="danger" title="Camera or capture issue">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{snapshot.error || localNotice}</span>
              {!localCameraEnabled && onEnableCameraClick ? (
                <Button size="sm" variant="secondary" onClick={onEnableCameraClick}>
                  Turn On Camera
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}

        {snapshot.syncWarning ? (
          <Alert tone="warning" title="Timing notice">
            {snapshot.syncWarning}
          </Alert>
        ) : null}

        {snapshot.lastCancelReason &&
        (snapshot.state === 'cancelled' || snapshot.state === 'idle') ? (
          <Alert tone="info" title="Shoot canceled">
            {snapshot.lastCancelReason}
          </Alert>
        ) : null}

        {/* Active Countdown / Capturing Live Banner */}
        {(snapshot.state === 'countdown' || snapshot.state === 'capturing') &&
        snapshot.activeShotIndex !== null ? (
          <div
            role="status"
            aria-live="assertive"
            className="rounded-2xl border-2 border-shutter bg-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-shutter text-shutter-ink flex items-center justify-center font-display text-2xl font-bold shrink-0">
                {snapshot.state === 'capturing'
                  ? '●'
                  : snapshot.countdownDisplaySecond === 0
                    ? 'GO'
                    : snapshot.countdownDisplaySecond ?? snapshot.countdownSeconds}
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-shutter">
                  Shot {snapshot.activeShotIndex + 1} of {snapshot.shotCount}
                </p>
                <h3 className="font-display text-base font-semibold text-ink">
                  {snapshot.state === 'capturing'
                    ? 'Snapping photo...'
                    : snapshot.countdownDisplaySecond === 0
                      ? 'Smile!'
                      : `Get ready — ${snapshot.countdownDisplaySecond}s`}
                </h3>
              </div>
            </div>

            <Button
              size="sm"
              variant="destructive"
              icon={<X className="w-4 h-4" />}
              onClick={() => coordinator.cancelSequence('Capture cancelled.')}
            >
              Cancel
            </Button>
          </div>
        ) : null}

        {/* Step 1: Pick a Layout */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink">1. Pick a layout</h3>
            <span className="text-xs text-muted">
              {activeLayout.name} · {activeLayout.shotCount}{' '}
              {activeLayout.shotCount === 1 ? 'shot' : 'shots'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
                    'text-left rounded-xl border p-2.5 transition-colors duration-150 flex flex-col justify-between gap-2',
                    selected
                      ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                      : 'bg-surface border-hairline hover:border-hairline-strong',
                    !canEditLayout ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-center py-1">
                    <LayoutPreviewGraphic layout={layout} selected={selected} className="h-12 w-auto" />
                  </div>
                  <p className="font-display text-xs font-semibold text-ink leading-snug text-center">
                    {layout.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Timer, Framing & Shoot */}
        <div className="pt-3 border-t border-hairline flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2. Timer</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Countdown duration">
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
                        'min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap',
                        active
                          ? 'bg-shutter text-shutter-ink border-shutter'
                          : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                        !canEditCountdown ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
                      ].join(' ')}
                    >
                      {sec === 0 ? 'Instant' : `${sec}s`}
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === 'dual' ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Framing</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Dual participant split orientation">
                  {(
                    [
                      { id: 'auto', label: 'Auto Fit' },
                      { id: 'stacked', label: 'Top & Bottom' },
                      { id: 'side_by_side', label: 'Side-by-Side' },
                    ] as const
                  ).map((opt) => {
                    const active = activeDualSplit === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectDualSplit(opt.id)}
                        className={[
                          'min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer',
                          active
                            ? 'bg-shutter text-shutter-ink border-shutter'
                            : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                        ].join(' ')}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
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
                    ? `Start ${activeLayout.shotCount}-Shot Shoot`
                    : `Take ${activeLayout.shotCount} ${activeLayout.shotCount === 1 ? 'Photo' : 'Photos'}`}
                </Button>
                {mode === 'dual' && !dataChannelOpen ? (
                  <span className="text-xs text-muted">
                    Connecting with {peerDisplayName}...
                  </span>
                ) : mode === 'solo' && !localCameraEnabled ? (
                  <span className="text-xs text-muted">
                    Turn on your camera above first.
                  </span>
                ) : null}
              </div>
            )}

            {/* Waiting for participant to accept */}
            {snapshot.state === 'waiting_for_participant' && (
              <Button
                variant="secondary"
                icon={<X className="w-4 h-4" />}
                onClick={() => coordinator.cancelSequence('Photo invite canceled.')}
              >
                Cancel
              </Button>
            )}

            {/* Preparing / Ready -> Confirm Ready */}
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
                  {snapshot.localReady ? 'Ready (Undo)' : "I'm Ready"}
                </Button>
                <Button
                  variant="ghost"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => coordinator.cancelSequence('Preparation canceled.')}
                >
                  Cancel
                </Button>
              </>
            )}

            {/* Reviewing -> Done & Retake All */}
            {snapshot.state === 'reviewing' && (
              <Button
                variant="primary"
                icon={<CheckCircle2 className="w-4 h-4" />}
                onClick={() => coordinator.confirmCompleted()}
              >
                Looks Good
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
                  Start Over
                </Button>
              )}
          </div>
        </div>
      </Surface>

      {/* Shot Review & Final Preview */}
      {snapshot.shots.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Individual Shots */}
          <Surface padding="md" className="lg:col-span-7 space-y-4">
            <h3 className="font-display text-base font-semibold text-ink">
              Your Shots ({snapshot.shots.filter((s) => s.status === 'captured').length}/
              {snapshot.shots.length})
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {snapshot.shots.map((shot) => {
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
                      <span className="font-semibold text-ink">Shot {shot.shotIndex + 1}</span>
                      {canRetake ? (
                        <button
                          type="button"
                          onClick={() => handleRequestRetake(shot.shotIndex)}
                          className="inline-flex items-center gap-1 text-shutter hover:underline font-medium cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Retake
                        </button>
                      ) : (
                        <span className="text-muted capitalize">{shot.status}</span>
                      )}
                    </div>

                    <div className={mode === 'dual' ? 'grid grid-cols-2 gap-1.5' : ''}>
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface border border-hairline flex items-center justify-center">
                        {shot.localFrame ? (
                          <img
                            src={shot.localFrame.objectUrl}
                            alt={`Shot ${shot.shotIndex + 1} your photo`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-muted px-2 text-center">
                            {shot.status === 'countdown'
                              ? 'Counting...'
                              : shot.status === 'capturing'
                                ? 'Capturing...'
                                : shot.error
                                  ? 'Failed'
                                  : 'Waiting'}
                          </span>
                        )}
                        {mode === 'dual' ? (
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-white">
                            You
                          </span>
                        ) : null}
                      </div>

                      {mode === 'dual' ? (
                        <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface border border-hairline flex items-center justify-center">
                          {shot.remotePreviewFrame ? (
                            <img
                              src={shot.remotePreviewFrame.objectUrl}
                              alt={`Shot ${shot.shotIndex + 1} ${peerDisplayName}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-muted px-2 text-center">
                              {shot.status === 'captured' ? 'Camera off' : 'Waiting'}
                            </span>
                          )}
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-white truncate max-w-[90%]">
                            {peerDisplayName}
                          </span>
                        </div>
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

          {/* Final Strip Preview */}
          <Surface padding="md" className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-ink">
                {activeLayout.name}
              </h3>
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
              <Alert tone="danger" title="Preview error">
                {composeError}
              </Alert>
            ) : null}

            <div className="rounded-xl bg-subtle border border-hairline p-4 flex items-center justify-center min-h-[260px]">
              {composition ? (
                <img
                  src={composition.objectUrl}
                  alt={`Composed ${activeLayout.name} photobooth preview`}
                  className="max-h-[420px] w-auto rounded-lg shadow-sm border border-hairline"
                  data-testid="composed-layout-preview"
                />
              ) : (
                <div className="text-center space-y-2 max-w-xs">
                  <LayoutPreviewGraphic
                    layout={activeLayout}
                    selected
                    className="h-20 w-auto mx-auto opacity-75"
                  />
                  <p className="text-xs text-muted">
                    {composing
                      ? 'Building your photo strip...'
                      : 'Your finished strip will appear here.'}
                  </p>
                </div>
              )}
            </div>

            {composition ? (
              <div className="space-y-2.5">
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
                      Edit in Studio
                    </Button>
                  ) : null}
                </div>
                <p className="text-xs text-muted">
                  Saved privately to your gallery. Only you can see it unless you choose to share.
                </p>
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

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  CloudUpload,
  Layers,
  RotateCcw,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { Surface } from '../ui/Surface';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { LayoutPreviewGraphic } from './LayoutPreviewGraphic';
import { BoothLayoutPicker, getShortLayoutName } from './BoothLayoutPicker';
import { SaveToGalleryModal, type SaveToGalleryPayload } from '../gallery/SaveToGalleryModal';
import { getPhotoboothLayout } from '../../lib/photobooth/layouts';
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
  type PhotoboothLayoutId,
} from '../../lib/photobooth/types';
import { buildVirtualStudioFingerprint } from '../../lib/virtual-studio/renderer';
import type { VirtualStudioConfig } from '../../lib/virtual-studio/types';
import type { BoothFilterId } from '../../lib/photobooth/booth-filters';
import type { BoothFrameId, FrameAssetCache } from '../../lib/photobooth/booth-frames';
import { createInitialRecipe } from '../../lib/studio/recipe';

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
  /** When true, renders only the shot review and final photo strip card (used by camera-first Solo Booth). */
  reviewOnly?: boolean;
  /** Optional v1.3.2 decorative photo frame applied during capture & composition. */
  boothFrameId?: BoothFrameId;
  /** Optional v1.3.1 filter identifier recorded in capture metadata. */
  boothFilterId?: BoothFilterId;
  /** Optional shared asset cache for licensed transparent PNG frames. */
  frameAssetCache?: FrameAssetCache;
  /** Optional callback to return to the live camera workspace from review mode. */
  onBackToCamera?: () => void;
  /** Optional backward-compatible metadata for historical dual captures. */
  virtualStudio?: VirtualStudioConfig | null;
}

function captureStateToneClass(state: CaptureState): string {
  if (state === 'ready' || state === 'completed' || state === 'reviewing') return 'text-success';
  if (state === 'countdown' || state === 'capturing' || state === 'retaking') return 'text-shutter';
  if (state === 'preparing' || state === 'waiting_for_participant') return 'text-warning';
  if (state === 'failed' || state === 'participant_disconnected') return 'text-danger';
  return 'text-ink';
}

export function PhotoboothCapturePanel({
  mode,
  coordinator,
  snapshot,
  compositionService,
  sessionId,
  coParticipantUserId,
  peerDisplayName = 'your friend',
  dataChannelOpen,
  localCameraEnabled,
  isDarkroom,
  dualSplit,
  onDualSplitChange,
  onEnableCameraClick,
  onOpenInStudio,
  reviewOnly = false,
  boothFrameId = 'none',
  boothFilterId = 'original',
  frameAssetCache,
  onBackToCamera,
  virtualStudio = null,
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

  const studioFingerprint = useMemo(
    () => buildVirtualStudioFingerprint(virtualStudio),
    [virtualStudio]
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
        boothFrameId,
        frameAssetCache,
        virtualStudio,
      });
      setComposition(result);
    } catch (err) {
      setComposeError(
        err instanceof Error ? err.message : 'Could not build your photo right now.'
      );
    } finally {
      setComposing(false);
    }
  }, [
    hasAnyCapturedFrame,
    compositionService,
    snapshot.layoutId,
    snapshot.shots,
    isDarkroom,
    activeDualSplit,
    boothFrameId,
    frameAssetCache,
    virtualStudio,
  ]);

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
  }, [
    snapshot.state,
    capturedShotsFingerprint,
    studioFingerprint,
    boothFrameId,
    hasAnyCapturedFrame,
    isDarkroom,
    runComposition,
    snapshot.shots.length,
  ]);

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
        setLocalNotice('Turn on your camera first.');
        return;
      }
      const prep = coordinator.prepareSequence({
        layoutId: snapshot.layoutId,
        countdownSeconds: snapshot.countdownSeconds,
      });
      if (!prep.ok) {
        setLocalNotice(prep.error ?? 'Could not start photo capture.');
        return;
      }
      const readyRes = coordinator.setLocalReady(true);
      if (!readyRes.ok) {
        setLocalNotice(readyRes.error ?? 'Could not start countdown.');
      }
      return;
    }

    const res = coordinator.prepareSequence({
      layoutId: snapshot.layoutId,
      countdownSeconds: snapshot.countdownSeconds,
    });
    if (!res.ok) {
      setLocalNotice(res.error ?? 'Could not start capture.');
    }
  };

  const handleToggleReady = () => {
    setLocalNotice(null);
    const res = coordinator.setLocalReady(!snapshot.localReady);
    if (!res.ok) {
      setLocalNotice(res.error ?? 'Could not update ready status.');
    }
  };

  const handleRequestRetake = (shotIndex: number) => {
    setLocalNotice(null);
    const res = coordinator.requestRetake(shotIndex, snapshot.countdownSeconds);
    if (!res.ok) {
      setLocalNotice(res.error ?? 'Could not retake this photo.');
    }
  };

  const statusLine = (() => {
    if (snapshot.state === 'waiting_for_participant') {
      return `Waiting for ${peerDisplayName}...`;
    }
    if (snapshot.state === 'preparing') {
      if (snapshot.localReady && !snapshot.remoteReady) {
        return `Waiting for ${peerDisplayName}...`;
      }
      if (!snapshot.localReady && snapshot.remoteReady) {
        return `${peerDisplayName} is ready. Tap Ready to start.`;
      }
      return 'Tap Ready when you are set.';
    }
    if (snapshot.state === 'ready') {
      return 'Starting countdown...';
    }
    if (snapshot.state === 'reviewing' || snapshot.state === 'completed') {
      return 'Your photo is ready!';
    }
    if (mode === 'dual' && !dataChannelOpen) {
      return `Connecting with ${peerDisplayName}...`;
    }
    return 'Choose a layout.';
  })();

  return (
    <section
      aria-labelledby={reviewOnly ? 'photobooth-review-heading' : 'photobooth-engine-heading'}
      className="space-y-4"
      data-testid="photobooth-capture-panel"
    >
      {!reviewOnly ? (
        <Surface padding="md" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="photobooth-engine-heading"
              className="font-display text-base font-semibold text-ink"
            >
              {mode === 'dual' ? 'Take Photos Together' : 'Take Photos'}
            </h2>
            <p className={`text-xs font-medium ${captureStateToneClass(snapshot.state)}`}>
              {statusLine}
            </p>
          </div>

          {/* Incoming Photo Invite (Dual Mode) */}
          {mode === 'dual' && snapshot.pendingPrepareInvite ? (
            <Alert
              tone="info"
              title={`${peerDisplayName} wants to take a photo`}
            >
              <div className="space-y-2.5">
                <p>
                  {getShortLayoutName(snapshot.pendingPrepareInvite.layoutId)} ·{' '}
                  {snapshot.pendingPrepareInvite.countdownSeconds === 0
                    ? 'No timer'
                    : `${snapshot.pendingPrepareInvite.countdownSeconds}s timer`}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Check className="w-3.5 h-3.5" />}
                    onClick={() => coordinator.respondToPrepare(true)}
                  >
                    Ready
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<X className="w-3.5 h-3.5" />}
                    onClick={() => coordinator.respondToPrepare(false, 'Not ready right now.')}
                  >
                    Not Now
                  </Button>
                </div>
              </div>
            </Alert>
          ) : null}

          {/* Incoming Retake Request (Dual Mode) */}
          {mode === 'dual' && snapshot.pendingRetakeInvite ? (
            <Alert
              tone="warning"
              title={`Retake Photo ${snapshot.pendingRetakeInvite.shotIndex + 1}?`}
            >
              <div className="space-y-2.5">
                <p>{peerDisplayName} asked to retake this shot.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={() => coordinator.respondToRetake(true)}
                  >
                    Retake
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<X className="w-3.5 h-3.5" />}
                    onClick={() => coordinator.respondToRetake(false, 'Let us keep this photo.')}
                  >
                    Keep Photo
                  </Button>
                </div>
              </div>
            </Alert>
          ) : null}

          {snapshot.error || localNotice ? (
            <Alert tone="danger" title="Camera needed">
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
            <Alert tone="info" title="Canceled">
              {snapshot.lastCancelReason}
            </Alert>
          ) : null}

          {/* Active Countdown Banner */}
          {(snapshot.state === 'countdown' || snapshot.state === 'capturing') &&
          snapshot.activeShotIndex !== null ? (
            <div
              role="status"
              aria-live="assertive"
              className="rounded-2xl border-2 border-shutter bg-subtle p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-shutter text-shutter-ink flex items-center justify-center font-display text-2xl font-bold shrink-0">
                  {snapshot.state === 'capturing'
                    ? '●'
                    : snapshot.countdownDisplaySecond === 0
                      ? 'GO'
                      : snapshot.countdownDisplaySecond ?? snapshot.countdownSeconds}
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-shutter">
                    Photo {snapshot.activeShotIndex + 1} of {snapshot.shotCount}
                  </p>
                  <h3 className="font-display text-sm font-semibold text-ink">
                    {snapshot.state === 'capturing'
                      ? 'Taking photo...'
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
                onClick={() => coordinator.cancelSequence('Canceled.')}
              >
                Cancel
              </Button>
            </div>
          ) : null}

          {/* Compact Visual Layout Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted">Layout</span>
              <span className="text-xs font-medium text-ink">
                {getShortLayoutName(snapshot.layoutId)}
              </span>
            </div>
            <div className="sm:hidden">
              <BoothLayoutPicker
                variant="strip"
                selectedLayoutId={snapshot.layoutId}
                onSelectLayout={handleSelectLayout}
                disabled={!canEditLayout}
              />
            </div>
            <div className="hidden sm:block">
              <BoothLayoutPicker
                variant="grid"
                columnsClassName="grid-cols-4 lg:grid-cols-8"
                selectedLayoutId={snapshot.layoutId}
                onSelectLayout={handleSelectLayout}
                disabled={!canEditLayout}
              />
            </div>
          </div>

          {/* Timer, Framing & Capture Button */}
          <div className="pt-3 border-t border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1 text-xs font-medium text-muted">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Timer</span>
                </div>
                <div
                  className="flex items-center gap-1.5"
                  role="group"
                  aria-label="Countdown timer"
                >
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
                          'min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap',
                          active
                            ? 'bg-shutter text-shutter-ink border-shutter'
                            : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                          !canEditCountdown ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
                        ].join(' ')}
                      >
                        {sec === 0 ? 'Off' : `${sec}s`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {mode === 'dual' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1 text-xs font-medium text-muted">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Frame</span>
                  </div>
                  <div
                    className="flex items-center gap-1.5"
                    role="group"
                    aria-label="Dual photo framing"
                  >
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'stacked', label: 'Stacked' },
                        { id: 'side_by_side', label: 'Side' },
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
                            'min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer',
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
              {(snapshot.state === 'idle' ||
                snapshot.state === 'cancelled' ||
                snapshot.state === 'failed' ||
                snapshot.state === 'completed') && (
                <Button
                  variant="primary"
                  disabled={mode === 'dual' ? !dataChannelOpen : !localCameraEnabled}
                  icon={<Camera className="w-4 h-4" />}
                  onClick={handlePrepareOrStart}
                >
                  Take Photo
                </Button>
              )}

              {snapshot.state === 'waiting_for_participant' && (
                <Button
                  variant="secondary"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => coordinator.cancelSequence('Canceled.')}
                >
                  Cancel
                </Button>
              )}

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
                    {snapshot.localReady ? 'Ready' : 'Ready'}
                  </Button>
                  <Button
                    variant="ghost"
                    icon={<X className="w-4 h-4" />}
                    onClick={() => coordinator.cancelSequence('Canceled.')}
                  >
                    Cancel
                  </Button>
                </>
              )}

              {snapshot.state === 'reviewing' && (
                <Button
                  variant="primary"
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  onClick={() => coordinator.confirmCompleted()}
                >
                  Keep Photo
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
                    Try Again
                  </Button>
                )}
            </div>
          </div>
        </Surface>
      ) : null}

      {/* Shot Review & Final Photo Preview */}
      {snapshot.shots.length > 0 ? (
        <div className="space-y-4">
          {reviewOnly ? (
            <div className="space-y-3">
              {mode === 'dual' && snapshot.pendingRetakeInvite ? (
                <Alert
                  tone="warning"
                  title={`Retake Photo ${snapshot.pendingRetakeInvite.shotIndex + 1}?`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>{peerDisplayName} asked to retake this shot.</span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<RotateCcw className="w-3.5 h-3.5" />}
                        onClick={() => coordinator.respondToRetake(true)}
                      >
                        Retake
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<X className="w-3.5 h-3.5" />}
                        onClick={() =>
                          coordinator.respondToRetake(false, 'Let us keep this photo.')
                        }
                      >
                        Keep Photo
                      </Button>
                    </div>
                  </div>
                </Alert>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="photobooth-review-heading"
                    className="font-display text-lg font-semibold text-ink"
                  >
                    Your photo is ready!
                  </h2>
                  <p className="text-xs text-muted">
                    Keep it, retake any shot, or open it in Studio.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onBackToCamera ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Camera className="w-4 h-4" />}
                      onClick={onBackToCamera}
                    >
                      Camera
                    </Button>
                  ) : null}
                  {snapshot.state === 'reviewing' ? (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<CheckCircle2 className="w-4 h-4" />}
                      onClick={() => coordinator.confirmCompleted()}
                    >
                      Keep Photo
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<RotateCcw className="w-4 h-4" />}
                    onClick={() => coordinator.restartSequence()}
                  >
                    Try Again
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Final Strip Preview (First on mobile for instant delight!) */}
            <Surface padding="md" className="lg:col-span-5 lg:order-2 space-y-4">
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

              <div className="rounded-xl bg-subtle border border-hairline p-4 flex items-center justify-center min-h-[240px]">
                {composition ? (
                  <img
                    src={composition.objectUrl}
                    alt={`Composed ${activeLayout.name} photo`}
                    className="max-h-[420px] w-auto rounded-lg shadow-sm border border-hairline"
                    data-testid="composed-layout-preview"
                  />
                ) : (
                  <div className="text-center space-y-2 max-w-xs">
                    <LayoutPreviewGraphic
                      layout={activeLayout}
                      selected
                      className="h-16 w-auto mx-auto opacity-75"
                    />
                    <p className="text-xs text-muted">
                      {composing ? 'Preparing your photo...' : 'Your photo will appear here.'}
                    </p>
                  </div>
                )}
              </div>

              {composition ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Button
                      variant="primary"
                      className="w-full"
                      icon={<CloudUpload className="w-4 h-4" />}
                      onClick={() => {
                        const sourceBlobs = snapshot.shots
                          .map((s) => s.localFrame?.blob ?? s.remotePreviewFrame?.blob ?? null)
                          .filter((b): b is Blob => Boolean(b));
                        const hasCaptureStyle =
                          boothFrameId !== 'none' || boothFilterId !== 'original';
                        const captureRecipe = hasCaptureStyle
                          ? ({
                              ...createInitialRecipe(snapshot.layoutId, isDarkroom),
                              frameId: boothFrameId !== 'none' ? 'none' : isDarkroom ? 'darkroom_obsidian' : 'classic_matte',
                              boothFrameId,
                              boothFilterId,
                            } as unknown as Record<string, unknown>)
                          : null;
                        setSavePayload({
                          getPrimaryBlob: async () => composition.blob,
                          sourceBlobs,
                          layoutId: snapshot.layoutId,
                          captureMode: mode,
                          mediaCategory: 'photobooth_composition',
                          sessionId: mode === 'dual' ? (sessionId ?? null) : null,
                          coParticipantUserId: mode === 'dual' ? (coParticipantUserId ?? null) : null,
                          peerDisplayName: mode === 'dual' ? peerDisplayName : undefined,
                          editRecipe: captureRecipe,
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
                    Saved privately to your gallery until you choose to share.
                  </p>
                </div>
              ) : null}
            </Surface>

            {/* Individual Shots */}
            <Surface padding="md" className="lg:col-span-7 lg:order-1 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-ink">
                  Shots ({snapshot.shots.filter((s) => s.status === 'captured').length}/
                  {snapshot.shots.length})
                </h3>
                {localNotice && reviewOnly ? (
                  <span className="text-xs text-danger">{localNotice}</span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {snapshot.shots.map((shot) => {
                  const canRetake =
                    (snapshot.state === 'reviewing' || snapshot.state === 'completed') &&
                    localCameraEnabled &&
                    (mode === 'solo' || dataChannelOpen);

                  return (
                    <div
                      key={shot.shotId}
                      className="rounded-xl border border-hairline bg-subtle p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-ink">Photo {shot.shotIndex + 1}</span>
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
                              alt={`Photo ${shot.shotIndex + 1}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-muted px-2 text-center">
                              {shot.status === 'countdown'
                                ? 'Ready...'
                                : shot.status === 'capturing'
                                  ? 'Taking...'
                                  : shot.error
                                    ? 'Try again'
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
                                alt={`Photo ${shot.shotIndex + 1} ${peerDisplayName}`}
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
          </div>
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

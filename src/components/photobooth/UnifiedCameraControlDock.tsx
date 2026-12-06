import { useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Clock,
  Grid,
  Image as ImageIcon,
  Mic,
  MicOff,
  Palette,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { BoothEffectStrip } from './BoothEffectStrip';
import { BoothFilterStrip } from './BoothFilterStrip';
import { BoothLayoutPicker } from './BoothLayoutPicker';
import type { BoothFilterId } from '../../lib/photobooth/booth-filters';
import type { CameraEffectId } from '../../lib/photobooth/camera-effects';
import type { DualSplitOrientation } from '../../lib/photobooth/composition';
import {
  SUPPORTED_COUNTDOWNS,
  type CaptureSequenceSnapshot,
  type CountdownDuration,
  type PhotoboothLayoutId,
} from '../../lib/photobooth/types';
import {
  CAMERA_DOCK_TABS,
  derivePrimaryCaptureCta,
  getDockActiveValueLabel,
  type CameraDockTabId,
} from '../../lib/photobooth/workspace-state';

export interface UnifiedCameraControlDockProps {
  mode: 'solo' | 'dual';
  snapshot: CaptureSequenceSnapshot;
  peerDisplayName?: string;
  dataChannelOpen: boolean;
  localCameraEnabled: boolean;
  cameraBusy?: boolean;
  onToggleCamera: () => void;
  /** Microphone controls (dual mode only) */
  localMicEnabled?: boolean;
  micBusy?: boolean;
  onToggleMic?: () => void;
  /** Effects (24 WebcamToy effects) */
  selectedEffectId: CameraEffectId;
  onSelectEffect: (effectId: CameraEffectId) => void;
  /** Filters (8 booth filters) */
  selectedFilterId: BoothFilterId;
  filterIntensity: number;
  onSelectFilter: (filterId: BoothFilterId) => void;
  onFilterIntensityChange?: (intensity: number) => void;
  /** Layouts (all 14 layouts) */
  onSelectLayout: (layoutId: PhotoboothLayoutId) => void;
  /** Timer (0, 3, 5, 10s) */
  onSelectCountdown: (seconds: CountdownDuration) => void;
  /** Dual framing option */
  dualSplit?: DualSplitOrientation;
  onDualSplitChange?: (next: DualSplitOrientation) => void;
  /** Primary capture actions */
  onTakePhoto: () => void;
  onToggleReady?: () => void;
  onCancelCapture: () => void;
  onKeepPhoto?: () => void;
  /** Dual invite / retake prompts */
  onRespondPrepare?: (accept: boolean) => void;
  onRespondRetake?: (accept: boolean) => void;
  /** Quick review shortcut when shots already exist */
  hasReviewShots?: boolean;
  onOpenReview?: () => void;
  /** Optional inline notice (e.g. camera denied) */
  noticeText?: string | null;
}

const TAB_ICONS: Record<CameraDockTabId, typeof Sparkles> = {
  effects: Sparkles,
  filters: Palette,
  layout: Grid,
  timer: Clock,
};

/**
 * Single unified camera control dock shared by Solo Photobooth, Together Booth, and Random Match.
 * Houses Effects (24), Filters (8), Layout (14 + bottom sheet), and Timer in one compact tabbed
 * panel directly above the always-reachable Take Photo bar.
 */
export function UnifiedCameraControlDock({
  mode,
  snapshot,
  peerDisplayName = 'your friend',
  dataChannelOpen,
  localCameraEnabled,
  cameraBusy = false,
  onToggleCamera,
  localMicEnabled = false,
  micBusy = false,
  onToggleMic,
  selectedEffectId,
  onSelectEffect,
  selectedFilterId,
  filterIntensity,
  onSelectFilter,
  onFilterIntensityChange,
  onSelectLayout,
  onSelectCountdown,
  dualSplit = 'auto',
  onDualSplitChange,
  onTakePhoto,
  onToggleReady,
  onCancelCapture,
  onKeepPhoto,
  onRespondPrepare,
  onRespondRetake,
  hasReviewShots = false,
  onOpenReview,
  noticeText,
}: UnifiedCameraControlDockProps) {
  const [activeTab, setActiveTab] = useState<CameraDockTabId>('effects');

  const isCapturingNow = snapshot.state === 'countdown' || snapshot.state === 'capturing';
  const canEditLayout =
    snapshot.state === 'idle' ||
    snapshot.state === 'completed' ||
    snapshot.state === 'cancelled' ||
    snapshot.state === 'failed';
  const canEditCountdown = canEditLayout || snapshot.state === 'reviewing';

  const cta = derivePrimaryCaptureCta({
    mode,
    snapshot,
    localCameraEnabled,
    dataChannelOpen,
    peerDisplayName,
  });

  const activeValueLabel = getDockActiveValueLabel(activeTab, {
    effectId: selectedEffectId,
    filterId: selectedFilterId,
    layoutId: snapshot.layoutId,
    countdownSeconds: snapshot.countdownSeconds,
  });

  const handlePrimaryClick = () => {
    switch (cta.kind) {
      case 'enable_camera':
        onToggleCamera();
        break;
      case 'take_photo':
        onTakePhoto();
        break;
      case 'mark_ready':
      case 'unmark_ready':
        onToggleReady?.();
        break;
      case 'cancel':
        onCancelCapture();
        break;
      case 'keep_photo':
        onKeepPhoto?.();
        break;
    }
  };

  return (
    <section
      aria-label="Camera controls"
      data-testid="unified-camera-dock"
      className="shrink-0 rounded-2xl bg-surface border border-hairline p-2 sm:p-2.5 space-y-2"
    >
      {/* Inline Dual Incoming Photo / Retake Prompt (compact, never pushes dock off screen) */}
      {mode === 'dual' && snapshot.pendingPrepareInvite && onRespondPrepare ? (
        <div
          role="alert"
          data-testid="dock-prepare-invite"
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-subtle border border-shutter/40"
        >
          <span className="text-xs font-medium text-ink truncate">
            {peerDisplayName} wants to take a photo
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onRespondPrepare(true)}
              data-testid="dock-prepare-accept-btn"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-shutter text-shutter-ink text-xs font-semibold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Ready
            </button>
            <button
              type="button"
              onClick={() => onRespondPrepare(false)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface border border-hairline text-muted hover:text-ink cursor-pointer"
              aria-label="Not now"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {mode === 'dual' && snapshot.pendingRetakeInvite && onRespondRetake ? (
        <div
          role="alert"
          data-testid="dock-retake-invite"
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-subtle border border-warning/50"
        >
          <span className="text-xs font-medium text-ink truncate">
            Retake Photo {snapshot.pendingRetakeInvite.shotIndex + 1}?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onRespondRetake(true)}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-shutter text-shutter-ink text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retake
            </button>
            <button
              type="button"
              onClick={() => onRespondRetake(false)}
              className="inline-flex items-center h-8 px-2.5 rounded-lg bg-surface border border-hairline text-xs font-medium text-ink cursor-pointer"
            >
              Keep Photo
            </button>
          </div>
        </div>
      ) : null}

      {noticeText ? (
        <div className="px-2.5 py-1 rounded-lg bg-danger/10 border border-danger/30 text-[11px] font-medium text-danger truncate">
          {noticeText}
        </div>
      ) : null}

      {/* Row 1: Compact 4-Tab Segmented Selector + Selected Value Readout */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Camera options"
          className="grid grid-cols-4 gap-1 p-0.5 rounded-xl bg-subtle border border-hairline flex-1 max-w-md"
        >
          {CAMERA_DOCK_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`dock-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'inline-flex items-center justify-center gap-1 h-8 px-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                  selected
                    ? 'bg-surface text-ink shadow-xs border border-hairline'
                    : 'text-muted hover:text-ink border border-transparent',
                ].join(' ')}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-shutter' : ''}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <span
          className="hidden sm:inline-block text-xs font-medium text-muted truncate max-w-[140px]"
          data-testid="dock-active-value"
        >
          {activeValueLabel}
        </span>
      </div>

      {/* Row 2: Active Horizontal Option Selector (fixed compact height, internal horizontal scroll only) */}
      <div
        role="tabpanel"
        aria-label={`${activeTab} options`}
        data-testid={`dock-panel-${activeTab}`}
        className="min-h-[62px] flex flex-col justify-center"
      >
        {activeTab === 'effects' ? (
          <BoothEffectStrip
            compact
            selectedEffectId={selectedEffectId}
            onSelectEffect={onSelectEffect}
            disabled={isCapturingNow}
          />
        ) : null}

        {activeTab === 'filters' ? (
          <BoothFilterStrip
            compact
            selectedFilterId={selectedFilterId}
            intensity={filterIntensity}
            onSelectFilter={onSelectFilter}
            onIntensityChange={onFilterIntensityChange}
            disabled={isCapturingNow}
          />
        ) : null}

        {activeTab === 'layout' ? (
          <BoothLayoutPicker
            variant="strip"
            selectedLayoutId={snapshot.layoutId}
            onSelectLayout={onSelectLayout}
            disabled={!canEditLayout}
          />
        ) : null}

        {activeTab === 'timer' ? (
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            <div
              className="flex items-center gap-1.5 shrink-0"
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
                    data-testid={`dock-timer-${sec}`}
                    onClick={() => onSelectCountdown(sec)}
                    className={[
                      'h-10 min-w-[52px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap',
                      active
                        ? 'bg-shutter text-shutter-ink border-shutter'
                        : 'bg-canvas text-ink border-hairline hover:border-hairline-strong',
                      !canEditCountdown ? 'opacity-50 cursor-not-allowed' : '',
                    ].join(' ')}
                  >
                    {sec === 0 ? 'Off' : `${sec}s`}
                  </button>
                );
              })}
            </div>

            {mode === 'dual' && onDualSplitChange ? (
              <div
                className="flex items-center gap-1 pl-2 ml-auto border-l border-hairline shrink-0"
                role="group"
                aria-label="Dual framing"
              >
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'stacked', label: 'Stack' },
                    { id: 'side_by_side', label: 'Side' },
                  ] as const
                ).map((opt) => {
                  const active = dualSplit === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onDualSplitChange(opt.id)}
                      className={[
                        'h-10 px-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap',
                        active
                          ? 'bg-subtle text-ink border-shutter'
                          : 'bg-canvas text-muted border-hairline hover:text-ink',
                      ].join(' ')}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Row 3: Thumb-Zone Capture Action Bar (Camera / Mic + Large Take Photo + Cancel/Review) */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-hairline">
        {/* Left media quick toggles */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={cameraBusy || isCapturingNow}
            aria-pressed={localCameraEnabled}
            aria-label={localCameraEnabled ? 'Turn camera off' : 'Turn camera on'}
            data-testid="dock-camera-toggle-btn"
            onClick={onToggleCamera}
            className={[
              'inline-flex items-center justify-center w-11 h-11 rounded-xl border transition-colors cursor-pointer disabled:opacity-50',
              localCameraEnabled
                ? 'bg-subtle text-ink border-hairline-strong hover:border-shutter'
                : 'bg-canvas text-muted border-hairline hover:text-ink',
            ].join(' ')}
          >
            {localCameraEnabled ? (
              <Camera className="w-5 h-5" aria-hidden="true" />
            ) : (
              <CameraOff className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          {mode === 'dual' && onToggleMic ? (
            <button
              type="button"
              disabled={micBusy}
              aria-pressed={localMicEnabled}
              aria-label={localMicEnabled ? 'Mute microphone' : 'Unmute microphone'}
              data-testid="dock-mic-toggle-btn"
              onClick={onToggleMic}
              className={[
                'inline-flex items-center justify-center w-11 h-11 rounded-xl border transition-colors cursor-pointer disabled:opacity-50',
                localMicEnabled
                  ? 'bg-subtle text-shutter border-shutter/50'
                  : 'bg-canvas text-muted border-hairline hover:text-ink',
              ].join(' ')}
            >
              {localMicEnabled ? (
                <Mic className="w-5 h-5" aria-hidden="true" />
              ) : (
                <MicOff className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>

        {/* Center Primary Take Photo / Readiness CTA */}
        <div className="flex-1 flex flex-col items-center min-w-0">
          <button
            type="button"
            disabled={cta.disabled || cameraBusy}
            onClick={handlePrimaryClick}
            data-testid="dock-primary-capture-btn"
            className={[
              'w-full max-w-xs h-11 px-4 rounded-xl font-display text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
              cta.tone === 'shutter'
                ? 'bg-shutter text-shutter-ink shadow-sm hover:opacity-95 active:scale-[0.98]'
                : cta.tone === 'destructive'
                  ? 'bg-danger text-white shadow-sm hover:opacity-95'
                  : 'bg-subtle text-ink border border-hairline-strong hover:border-shutter',
            ].join(' ')}
          >
            {cta.kind === 'cancel' ? (
              <X className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : cta.kind === 'unmark_ready' || cta.kind === 'keep_photo' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{cta.label}</span>
          </button>
          {cta.helperText ? (
            <span
              className="text-[11px] font-medium text-muted mt-0.5 truncate max-w-full"
              data-testid="dock-capture-helper"
            >
              {cta.helperText}
            </span>
          ) : null}
        </div>

        {/* Right contextual button: Cancel (during preparing) or Review shortcut */}
        <div className="flex items-center gap-1.5 shrink-0 min-w-[44px] justify-end">
          {snapshot.state === 'preparing' ? (
            <button
              type="button"
              aria-label="Cancel photo"
              data-testid="dock-cancel-preparing-btn"
              onClick={onCancelCapture}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-canvas border border-hairline text-muted hover:text-ink cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : hasReviewShots && onOpenReview ? (
            <button
              type="button"
              aria-label="Review photos"
              data-testid="dock-open-review-btn"
              onClick={onOpenReview}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle border border-hairline-strong text-ink hover:border-shutter cursor-pointer"
            >
              <ImageIcon className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

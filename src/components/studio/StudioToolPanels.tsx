import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Calendar,
  Copy,
  Crop,
  Frame,
  LayoutGrid,
  RotateCcw,
  RotateCw,
  Sliders,
  Sparkles,
  Sticker,
  Trash2,
  Type,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { LayoutPreviewGraphic } from '../photobooth/LayoutPreviewGraphic';
import { VectorStickerThumb } from './VectorStickerThumb';
import { PHOTOBOOTH_LAYOUTS, getPhotoboothLayout } from '../../lib/photobooth/layouts';
import { BOOTH_FRAMES, type BoothFrameId } from '../../lib/photobooth/booth-frames';
import type { PhotoboothLayoutId } from '../../lib/photobooth/types';
import {
  ADJUSTMENT_DEFINITIONS,
  DEFAULT_ADJUSTMENTS,
  FILTER_PRESETS,
  hasNonDefaultAdjustments,
} from '../../lib/studio/filters';
import {
  FRAME_CATEGORIES,
  FRAME_PRESETS,
  getFramePreset,
  type FrameCategory,
} from '../../lib/studio/frames';
import {
  DATE_STAMP_FORMATS,
  STICKER_CATALOG,
  STICKER_CATEGORIES,
  STUDIO_FONTS,
  TEXT_COLOR_SWATCHES,
  type StickerCatalogItem,
} from '../../lib/studio/stickers';
import {
  computeCropForAspectRatio,
  getActiveCropTransform,
} from '../../lib/studio/recipe';
import type {
  AdjustmentKey,
  CropAspectRatio,
  CropTransform,
  DateStampFormat,
  FilterPresetId,
  FrameStyleId,
  OverlayLayer,
  StudioEditRecipe,
  StudioSessionPayload,
  TextBackingStyle,
  TextLayer,
} from '../../lib/studio/types';

export type StudioToolTab =
  | 'filters'
  | 'adjust'
  | 'frames'
  | 'stickers'
  | 'text'
  | 'crop'
  | 'layout';

export const STUDIO_TOOL_TABS: readonly {
  id: StudioToolTab;
  label: string;
  icon: typeof Sparkles;
}[] = [
  { id: 'filters', label: 'Filters', icon: Sparkles },
  { id: 'adjust', label: 'Adjust', icon: Sliders },
  { id: 'frames', label: 'Frames', icon: Frame },
  { id: 'stickers', label: 'Stickers', icon: Sticker },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'crop', label: 'Crop', icon: Crop },
  { id: 'layout', label: 'Layout', icon: LayoutGrid },
] as const;

const ASPECT_PRESETS: readonly { id: CropAspectRatio; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'free', label: 'Free' },
  { id: '1:1', label: '1:1' },
  { id: '4:5', label: '4:5' },
  { id: '4:3', label: '4:3' },
  { id: '16:9', label: '16:9' },
] as const;

interface StudioToolPanelsProps {
  activeTab: StudioToolTab;
  session: StudioSessionPayload;
  recipe: StudioEditRecipe;
  selectedLayerId: string | null;
  cropTarget: 'composition' | number;
  onChangeCropTarget: (target: 'composition' | number) => void;
  onSelectFilter: (id: FilterPresetId) => void;
  onLiveFilterIntensity: (intensity: number) => void;
  onCommitSliderDrag: (baseline: StudioEditRecipe) => void;
  onLiveAdjustment: (key: AdjustmentKey, value: number) => void;
  onResetSingleAdjustment: (key: AdjustmentKey) => void;
  onResetAllAdjustments: () => void;
  onSelectFrame: (id: FrameStyleId) => void;
  onSelectBoothFrame: (id: BoothFrameId) => void;
  onLiveFrameThickness: (thickness: number) => void;
  onUpdateFrameCaption: (caption: string) => void;
  onAddSticker: (item: StickerCatalogItem) => void;
  onAddText: () => void;
  onAddDateStamp: (format: DateStampFormat) => void;
  onSelectLayer: (id: string | null) => void;
  onCommitLayerPatch: (id: string, patch: Partial<OverlayLayer>) => void;
  onLiveLayerPatch: (id: string, patch: Partial<OverlayLayer>) => void;
  onDeleteLayer: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onReorderLayer: (id: string, dir: 'forward' | 'backward' | 'front' | 'back') => void;
  onUpdateCrop: (target: 'composition' | number, crop: CropTransform, commit: boolean) => void;
  onRotate90: (target: 'composition' | number, dir: 'cw' | 'ccw') => void;
  onResetCrop: (target: 'composition' | number) => void;
  onSwitchLayout: (layoutId: PhotoboothLayoutId) => void;
}

export function StudioToolPanels({
  activeTab,
  session,
  recipe,
  selectedLayerId,
  cropTarget,
  onChangeCropTarget,
  onSelectFilter,
  onLiveFilterIntensity,
  onCommitSliderDrag,
  onLiveAdjustment,
  onResetSingleAdjustment,
  onResetAllAdjustments,
  onSelectFrame,
  onSelectBoothFrame,
  onLiveFrameThickness,
  onUpdateFrameCaption,
  onAddSticker,
  onAddText,
  onAddDateStamp,
  onSelectLayer,
  onCommitLayerPatch,
  onLiveLayerPatch,
  onDeleteLayer,
  onDuplicateLayer,
  onReorderLayer,
  onUpdateCrop,
  onRotate90,
  onResetCrop,
  onSwitchLayout,
}: StudioToolPanelsProps) {
  const [frameCategory, setFrameCategory] = useState<'all' | FrameCategory>('all');
  const [mobileFrameTab, setMobileFrameTab] = useState<'sanrio' | 'borders' | 'style'>('sanrio');
  const [activeAdjustKey, setActiveAdjustKey] = useState<AdjustmentKey>(
    ADJUSTMENT_DEFINITIONS[0].key
  );
  const [stickerCategory, setStickerCategory] =
    useState<StickerCatalogItem['category']>('cute');
  const [dateStampFormat, setDateStampFormat] = useState<DateStampFormat>('film_quartz');
  const [dragBaseline, setDragBaseline] = useState<StudioEditRecipe | null>(null);

  const selectedLayer = recipe.layers.find((l) => l.id === selectedLayerId) ?? null;
  const activeLayout = getPhotoboothLayout(recipe.layoutId);
  const activeFrame = getFramePreset(recipe.frameId);
  const activeCrop = getActiveCropTransform(recipe, cropTarget);

  const beginSliderDrag = () => {
    if (!dragBaseline) {
      setDragBaseline(recipe);
    }
  };

  const endSliderDrag = () => {
    if (dragBaseline) {
      onCommitSliderDrag(dragBaseline);
      setDragBaseline(null);
    }
  };

  /* 1. FILTERS PANEL (10 distinct functional presets + intensity) */
  if (activeTab === 'filters') {
    return (
      <div className="space-y-2.5 lg:space-y-5" data-testid="studio-panel-filters">
        <div className="hidden lg:flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">Color Filters (10)</h3>
            <p className="text-xs text-muted">
              Non-destructive presets rendered identically in preview and export.
            </p>
          </div>
          {recipe.filterId !== 'original' ? (
            <button
              type="button"
              onClick={() => onSelectFilter('original')}
              className="text-xs font-medium text-shutter hover:underline cursor-pointer"
            >
              Reset
            </button>
          ) : null}
        </div>

        {/* Intensity slider (compact inline bar on mobile, boxed on desktop) */}
        <div className="rounded-xl bg-subtle border border-hairline px-3 py-2 lg:p-3 flex items-center gap-3 lg:block lg:space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs shrink-0 lg:w-full">
            <label htmlFor="filter-intensity-slider" className="font-medium text-ink">
              <span className="lg:hidden">Strength</span>
              <span className="hidden lg:inline">Filter Intensity</span>
            </label>
            <span className="font-mono text-muted hidden lg:inline">{recipe.filterIntensity}%</span>
          </div>
          <input
            id="filter-intensity-slider"
            data-testid="studio-filter-intensity"
            type="range"
            min={0}
            max={100}
            step={1}
            disabled={recipe.filterId === 'original'}
            value={recipe.filterIntensity}
            onPointerDown={beginSliderDrag}
            onPointerUp={endSliderDrag}
            onKeyUp={endSliderDrag}
            onChange={(e) => onLiveFilterIntensity(Number(e.target.value))}
            className="flex-1 lg:w-full accent-[var(--color-shutter)] disabled:opacity-40 cursor-pointer"
          />
          <span className="font-mono text-[11px] text-muted w-8 text-right shrink-0 lg:hidden">
            {recipe.filterIntensity}%
          </span>
          {recipe.filterId !== 'original' ? (
            <button
              type="button"
              onClick={() => onSelectFilter('original')}
              className="lg:hidden text-[11px] font-medium text-shutter hover:underline cursor-pointer shrink-0"
            >
              Reset
            </button>
          ) : null}
        </div>

        {/* 10 Filter Cards — horizontal swipe rail on mobile, 2-col grid on desktop */}
        <div className="flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0">
          {FILTER_PRESETS.map((preset) => {
            const active = recipe.filterId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                data-testid={`studio-filter-${preset.id}`}
                onClick={() => onSelectFilter(preset.id)}
                className={[
                  'w-[88px] shrink-0 lg:w-auto text-left rounded-xl border p-2 lg:p-2.5 transition-colors cursor-pointer space-y-1.5 lg:space-y-2',
                  active
                    ? 'bg-surface border-shutter ring-1 ring-shutter/30'
                    : 'bg-surface border-hairline hover:border-hairline-strong',
                ].join(' ')}
              >
                <div
                  className="h-10 lg:h-9 w-full rounded-lg border border-black/10"
                  style={{ background: preset.swatchGradient }}
                />
                <div>
                  <p className="font-display text-[11px] lg:text-xs font-semibold text-ink leading-tight truncate lg:whitespace-normal">
                    {preset.name}
                  </p>
                  <p className="hidden lg:block text-[11px] text-muted line-clamp-2 mt-0.5 leading-snug">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* 2. ADJUSTMENTS PANEL (8 real-time sliders) */
  if (activeTab === 'adjust') {
    const anyChanged = hasNonDefaultAdjustments(recipe.adjustments);
    const activeAdjustDef =
      ADJUSTMENT_DEFINITIONS.find((d) => d.key === activeAdjustKey) ?? ADJUSTMENT_DEFINITIONS[0];
    const activeAdjustVal = recipe.adjustments[activeAdjustDef.key];
    const activeAdjustModified = activeAdjustVal !== DEFAULT_ADJUSTMENTS[activeAdjustDef.key];

    return (
      <div className="space-y-2.5 lg:space-y-4" data-testid="studio-panel-adjust">
        <div className="hidden lg:flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">Image Adjustments (8)</h3>
            <p className="text-xs text-muted">
              Real-time tonal &amp; white-balance controls.
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            disabled={!anyChanged}
            onClick={onResetAllAdjustments}
            data-testid="studio-adjust-reset-all"
          >
            Reset All
          </Button>
        </div>

        {/* Mobile Compact Picker + Single Precision Slider (Zero vertical scrolling) */}
        <div className="lg:hidden space-y-2.5">
          <div className="flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar">
            {ADJUSTMENT_DEFINITIONS.map((def) => {
              const val = recipe.adjustments[def.key];
              const modified = val !== DEFAULT_ADJUSTMENTS[def.key];
              const selected = def.key === activeAdjustDef.key;
              return (
                <button
                  key={def.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveAdjustKey(def.key)}
                  className={[
                    'shrink-0 min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
                    selected
                      ? 'bg-shutter text-shutter-ink border-shutter'
                      : modified
                        ? 'bg-subtle text-ink border-shutter/60'
                        : 'bg-surface text-ink-secondary border-hairline',
                  ].join(' ')}
                >
                  <span>{def.label}</span>
                  {modified ? (
                    <span
                      className={`text-[10px] font-mono ${selected ? 'text-shutter-ink/90' : 'text-shutter'}`}
                    >
                      {def.formatValue(val)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-subtle border border-hairline p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <label
                  htmlFor={`mobile-adjust-${activeAdjustDef.key}`}
                  className="font-semibold text-ink"
                >
                  {activeAdjustDef.label}
                </label>
                {activeAdjustModified ? (
                  <button
                    type="button"
                    onClick={() => onResetSingleAdjustment(activeAdjustDef.key)}
                    className="text-[11px] font-mono text-shutter hover:underline cursor-pointer"
                  >
                    reset
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className={`font-mono ${activeAdjustModified ? 'text-shutter font-semibold' : 'text-muted'}`}
                >
                  {activeAdjustDef.formatValue(activeAdjustVal)}
                </span>
                {anyChanged ? (
                  <button
                    type="button"
                    onClick={onResetAllAdjustments}
                    className="text-[11px] font-medium text-muted hover:text-ink underline cursor-pointer"
                  >
                    Reset all
                  </button>
                ) : null}
              </div>
            </div>
            <input
              id={`mobile-adjust-${activeAdjustDef.key}`}
              type="range"
              min={activeAdjustDef.min}
              max={activeAdjustDef.max}
              step={activeAdjustDef.step}
              value={activeAdjustVal}
              onPointerDown={beginSliderDrag}
              onPointerUp={endSliderDrag}
              onKeyUp={endSliderDrag}
              onChange={(e) => onLiveAdjustment(activeAdjustDef.key, Number(e.target.value))}
              className="w-full accent-[var(--color-shutter)] cursor-pointer"
            />
          </div>
        </div>

        {/* Desktop Full Stacked Sliders */}
        <div className="hidden lg:block space-y-3.5">
          {ADJUSTMENT_DEFINITIONS.map((def) => {
            const val = recipe.adjustments[def.key];
            const modified = val !== DEFAULT_ADJUSTMENTS[def.key];
            return (
              <div key={def.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor={`adjust-${def.key}`}
                    className="font-medium text-ink flex items-center gap-2"
                  >
                    <span>{def.label}</span>
                    {modified ? (
                      <button
                        type="button"
                        onClick={() => onResetSingleAdjustment(def.key)}
                        className="text-[11px] font-mono text-shutter hover:underline cursor-pointer"
                      >
                        reset
                      </button>
                    ) : null}
                  </label>
                  <span
                    className={`font-mono ${modified ? 'text-shutter font-medium' : 'text-muted'}`}
                  >
                    {def.formatValue(val)}
                  </span>
                </div>
                <input
                  id={`adjust-${def.key}`}
                  data-testid={`studio-slider-${def.key}`}
                  type="range"
                  min={def.min}
                  max={def.max}
                  step={def.step}
                  value={val}
                  onPointerDown={beginSliderDrag}
                  onPointerUp={endSliderDrag}
                  onKeyUp={endSliderDrag}
                  onChange={(e) => onLiveAdjustment(def.key, Number(e.target.value))}
                  className="w-full accent-[var(--color-shutter)] cursor-pointer"
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* 3. FRAMES & BORDERS PANEL (Polished Sanrio Collection + 20 Output & Strip Borders) */
  if (activeTab === 'frames') {
    const activeBoothFrameId: BoothFrameId = recipe.boothFrameId ?? 'none';
    const bakedLegacyPhoto = Boolean(session.sourceHasBakedBoothFrame);
    const sanrioFrames = BOOTH_FRAMES.filter((bf) => bf.id !== 'none');
    const filteredOutputFrames =
      frameCategory === 'all'
        ? FRAME_PRESETS
        : FRAME_PRESETS.filter((f) => f.category === frameCategory);

    return (
      <div className="space-y-2.5 lg:space-y-6" data-testid="studio-panel-frames">
        {/* Mobile Sub-Section Switcher so Sanrio, Print Borders, and Thickness need zero vertical scrolling */}
        <div
          className="lg:hidden flex items-center justify-between gap-1.5"
          role="tablist"
          aria-label="Frame sections"
        >
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            {(
              [
                { id: 'sanrio', label: `Sanrio (${sanrioFrames.length})` },
                { id: 'borders', label: `Borders (${FRAME_PRESETS.length})` },
                { id: 'style', label: 'Border Size' },
              ] as const
            ).map((sub) => {
              const active = mobileFrameTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileFrameTab(sub.id)}
                  className={[
                    'px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-shutter text-shutter-ink border-shutter'
                      : 'bg-surface text-ink-secondary border-hairline',
                  ].join(' ')}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
          {mobileFrameTab === 'sanrio' && activeBoothFrameId !== 'none' && !bakedLegacyPhoto ? (
            <button
              type="button"
              onClick={() => onSelectBoothFrame('none')}
              className="text-[11px] font-semibold text-shutter hover:underline cursor-pointer shrink-0"
            >
              Clear
            </button>
          ) : null}
        </div>

        {/* Section A: Polished Licensed Sanrio Collection (aspect-true showcase, zero distortion) */}
        <div
          className={`${mobileFrameTab === 'sanrio' ? 'block' : 'hidden'} lg:block space-y-2 lg:space-y-2.5`}
          data-testid="studio-sanrio-frames-section"
        >
          <div className="hidden lg:flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-ink">
                Sanrio Collection ({sanrioFrames.length})
              </h3>
              <p className="text-xs text-muted">
                Licensed character photo frames fitted aspect-true to every shot.
              </p>
            </div>
            {activeBoothFrameId !== 'none' && !bakedLegacyPhoto ? (
              <button
                type="button"
                data-testid="studio-booth-frame-none"
                onClick={() => onSelectBoothFrame('none')}
                className="text-xs font-semibold text-shutter hover:underline cursor-pointer shrink-0"
              >
                Remove
              </button>
            ) : null}
          </div>

          {bakedLegacyPhoto ? (
            <p className="text-[11px] text-muted rounded-lg bg-subtle border border-hairline px-2.5 py-2">
              This saved image already includes its original baked frame. You can still customize the outer output border below.
            </p>
          ) : (
            <div className="flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0">
              {sanrioFrames.map((bf) => {
                const active = activeBoothFrameId === bf.id;
                return (
                  <button
                    key={bf.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`studio-booth-frame-${bf.id}`}
                    onClick={() => onSelectBoothFrame(active ? 'none' : bf.id)}
                    className={[
                      'w-[96px] shrink-0 lg:w-auto group rounded-xl border p-1.5 lg:p-2 flex flex-col gap-1.5 lg:gap-2 transition-all cursor-pointer text-left',
                      active
                        ? 'bg-surface border-shutter ring-1 ring-shutter/35 shadow-xs'
                        : 'bg-surface border-hairline hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    {/* Aspect-safe collector studio mat — never squishes portrait/square/landscape assets */}
                    <div
                      aria-hidden="true"
                      className="relative w-full h-20 lg:h-24 rounded-lg overflow-hidden border flex items-center justify-center p-1.5"
                      style={{
                        backgroundColor: bf.palette.stripBg,
                        borderColor: active ? bf.palette.outerBorder : 'rgba(20, 20, 22, 0.08)',
                      }}
                    >
                      {/* Subtle photo aperture behind transparent center */}
                      <div
                        className="absolute inset-3 rounded-sm opacity-35"
                        style={{
                          background:
                            'linear-gradient(155deg, rgba(255,255,255,0.9) 0%, rgba(214,206,196,0.6) 100%)',
                        }}
                      />
                      {bf.licensedAssetUrl ? (
                        <img
                          src={bf.licensedAssetUrl}
                          alt=""
                          loading="lazy"
                          draggable={false}
                          className="relative z-10 max-w-full max-h-full w-auto h-auto object-contain pointer-events-none select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                        />
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between gap-1 px-0.5">
                      <span
                        className={[
                          'text-[11px] lg:text-xs leading-tight truncate',
                          active ? 'font-semibold text-shutter' : 'font-semibold text-ink',
                        ].join(' ')}
                      >
                        {bf.name}
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: bf.palette.outerBorder }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <hr className="hidden lg:block border-hairline" />

        {/* Section B: Enhanced Output & Strip Borders (20 Canvas-rendered print mats) */}
        <div
          className={`${mobileFrameTab === 'borders' ? 'block' : 'hidden'} lg:block space-y-2 lg:space-y-3`}
          data-testid="studio-output-frames-section"
        >
          <div className="hidden lg:block">
            <h3 className="font-display text-sm font-semibold text-ink">
              Output &amp; Strip Borders ({FRAME_PRESETS.length})
            </h3>
            <p className="text-xs text-muted">
              Print paper stocks, patterns, and gallery mats rendered identically in export.
            </p>
          </div>

          {/* Clean Border Category Tabs — single horizontal strip on mobile, 2-col on desktop */}
          <div
            className="flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0"
            role="tablist"
            aria-label="Output border categories"
          >
            {FRAME_CATEGORIES.map((cat) => {
              const active = frameCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFrameCategory(cat.id)}
                  className={[
                    'shrink-0 px-2.5 py-1 lg:py-1.5 rounded-lg text-[11px] lg:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-shutter text-shutter-ink border-shutter'
                      : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                  ].join(' ')}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0">
            {filteredOutputFrames.map((frame) => {
              const active = recipe.frameId === frame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`studio-frame-${frame.id}`}
                  onClick={() => onSelectFrame(frame.id)}
                  className={[
                    'w-[96px] shrink-0 lg:w-auto text-left rounded-xl border p-1.5 lg:p-2 transition-colors cursor-pointer space-y-1.5 lg:space-y-2',
                    active
                      ? 'bg-surface border-shutter ring-1 ring-shutter/30'
                      : 'bg-surface border-hairline hover:border-hairline-strong',
                  ].join(' ')}
                >
                  {/* Miniature realistic 2-frame print mat swatch */}
                  <div
                    className="h-12 lg:h-14 w-full rounded-lg flex flex-col items-center justify-center p-1.5 lg:p-2 gap-1"
                    style={{
                      backgroundColor: frame.previewBg,
                      backgroundImage: frame.previewPattern,
                      backgroundSize: frame.previewPatternSize,
                      border: `2px solid ${frame.previewBorder}`,
                    }}
                  >
                    <div className="w-full flex-1 grid grid-cols-2 gap-1">
                      <div className="rounded-[2px] bg-black/16 border border-white/25" />
                      <div className="rounded-[2px] bg-black/16 border border-white/25" />
                    </div>
                    {frame.supportsCaption ? (
                      <div
                        className="w-8 h-[2px] rounded-full opacity-55"
                        style={{ backgroundColor: frame.textHex }}
                      />
                    ) : null}
                  </div>
                  <div className="px-0.5">
                    <p className="font-display text-[11px] lg:text-xs font-semibold text-ink leading-tight truncate lg:whitespace-normal">
                      {frame.name}
                    </p>
                    <p className="hidden lg:block text-[11px] text-muted line-clamp-1 mt-0.5 leading-snug">
                      {frame.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Border thickness & optional frame caption */}
        <div
          className={`${mobileFrameTab === 'style' ? 'block' : 'hidden'} lg:block space-y-3`}
        >
          <div className="rounded-xl bg-subtle border border-hairline p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="frame-thickness-slider" className="font-medium text-ink">
                Border Thickness
              </label>
              <span className="font-mono text-muted">{recipe.frameThickness}px scale</span>
            </div>
            <input
              id="frame-thickness-slider"
              data-testid="studio-frame-thickness"
              type="range"
              min={0}
              max={40}
              step={1}
              value={recipe.frameThickness}
              onPointerDown={beginSliderDrag}
              onPointerUp={endSliderDrag}
              onKeyUp={endSliderDrag}
              onChange={(e) => onLiveFrameThickness(Number(e.target.value))}
              className="w-full accent-[var(--color-shutter)] cursor-pointer"
            />
          </div>

          {activeFrame.supportsCaption ? (
            <div className="space-y-1.5">
              <label htmlFor="frame-caption-input" className="block text-xs font-medium text-ink">
                Bottom Frame Caption (Optional)
              </label>
              <input
                id="frame-caption-input"
                type="text"
                maxLength={64}
                placeholder="e.g. Friday night booth · Studio 01"
                value={recipe.frameCaption}
                onChange={(e) => onUpdateFrameCaption(e.target.value)}
                className="w-full h-9 lg:h-10 rounded-xl bg-surface border border-hairline px-3 text-xs lg:text-sm text-ink focus:outline-none focus:border-shutter"
              />
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  /* 4. STICKERS & EMOJI PANEL */
  if (activeTab === 'stickers') {
    const filteredCatalog = STICKER_CATALOG.filter((item) => item.category === stickerCategory);
    const orderedLayers = [...recipe.layers].sort((a, b) => b.zIndex - a.zIndex);

    return (
      <div className="space-y-2.5 lg:space-y-5" data-testid="studio-panel-stickers">
        <div className="hidden lg:block">
          <h3 className="font-display text-sm font-semibold text-ink">
            Stickers &amp; Emoji ({STICKER_CATALOG.length})
          </h3>
          <p className="text-xs text-muted">
            Click to add, then drag, resize, or rotate directly on the canvas.
          </p>
        </div>

        {/* Category Filter Tabs — horizontal strip on mobile, 2-col on desktop */}
        <div
          className="flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0"
          role="tablist"
          aria-label="Sticker categories"
        >
          {STICKER_CATEGORIES.map((cat) => {
            const active = stickerCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStickerCategory(cat.id)}
                className={[
                  'shrink-0 px-2.5 py-1.5 lg:py-2 rounded-lg text-[11px] lg:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-shutter text-shutter-ink border-shutter'
                    : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                ].join(' ')}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Sticker Tray — horizontal swipe rail on mobile, 4-col grid on desktop */}
        <div className="flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-4 lg:gap-2 lg:overflow-visible lg:pb-0">
          {filteredCatalog.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.label}
              data-testid={`studio-add-sticker-${item.id}`}
              onClick={() => onAddSticker(item)}
              className="w-14 h-14 shrink-0 lg:w-auto lg:h-auto lg:aspect-square rounded-xl border border-hairline bg-subtle hover:border-shutter flex flex-col items-center justify-center p-1.5 transition-colors cursor-pointer"
            >
              {item.vectorId ? (
                <VectorStickerThumb vectorId={item.vectorId} className="w-9 h-9" />
              ) : (
                <span className="text-2xl leading-none" aria-hidden="true">
                  {item.emoji}
                </span>
              )}
              <span className="sr-only">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Active Layer Transform Controls (Touch-friendly & accessible) */}
        {selectedLayer ? (
          <LayerInspectorCard
            layer={selectedLayer}
            onLivePatch={(patch) => onLiveLayerPatch(selectedLayer.id, patch)}
            onCommitDrag={endSliderDrag}
            onBeginDrag={beginSliderDrag}
            onReorder={(dir) => onReorderLayer(selectedLayer.id, dir)}
            onDuplicate={() => onDuplicateLayer(selectedLayer.id)}
            onDelete={() => onDeleteLayer(selectedLayer.id)}
          />
        ) : null}

        {/* Z-Ordered Layer List */}
        {orderedLayers.length > 0 ? (
          <div className="space-y-1.5 lg:space-y-2 pt-2 border-t border-hairline">
            <p className="text-[11px] lg:text-xs font-mono text-muted uppercase tracking-wide">
              Active Overlays ({orderedLayers.length})
            </p>
            <div className="space-y-1.5">
              {orderedLayers.map((layer) => {
                const isSel = layer.id === selectedLayerId;
                return (
                  <div
                    key={layer.id}
                    className={[
                      'flex items-center justify-between gap-2 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs',
                      isSel
                        ? 'bg-subtle border-shutter text-ink'
                        : 'bg-surface border-hairline text-ink-secondary',
                    ].join(' ')}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectLayer(layer.id)}
                      className="flex-1 text-left truncate font-medium cursor-pointer"
                    >
                      {layer.kind === 'sticker'
                        ? `${layer.emoji ? `${layer.emoji} ` : ''}${layer.label}`
                        : layer.isDateStamp
                          ? `Date · ${layer.text}`
                          : `Text · ${layer.text || 'Empty'}`}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="Bring forward"
                        onClick={() => onReorderLayer(layer.id, 'forward')}
                        className="p-1 rounded hover:bg-subtle cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Send backward"
                        onClick={() => onReorderLayer(layer.id, 'backward')}
                        className="p-1 rounded hover:bg-subtle cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete layer"
                        onClick={() => onDeleteLayer(layer.id)}
                        className="p-1 rounded text-danger hover:bg-subtle cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  /* 5. TEXT & DATE STAMP PANEL */
  if (activeTab === 'text') {
    const selectedText: TextLayer | null =
      selectedLayer && selectedLayer.kind === 'text' ? selectedLayer : null;

    return (
      <div className="space-y-2.5 lg:space-y-5" data-testid="studio-panel-text">
        <div className="hidden lg:block">
          <h3 className="font-display text-sm font-semibold text-ink">Text &amp; Date Stamps</h3>
          <p className="text-xs text-muted">
            Add captions, studio notes, or authentic quartz film date stamps.
          </p>
        </div>

        {/* Add Text & Date Stamp CTAs */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            size="sm"
            variant="primary"
            icon={<Type className="w-4 h-4" />}
            onClick={onAddText}
            data-testid="studio-add-text-btn"
          >
            Add Text
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Calendar className="w-4 h-4" />}
            onClick={() => onAddDateStamp(dateStampFormat)}
            data-testid="studio-add-date-btn"
          >
            Date Stamp
          </Button>
        </div>

        {/* Date Stamp Format Picker — horizontal chips on mobile, stacked list on desktop */}
        <div className="rounded-xl bg-subtle border border-hairline p-2.5 lg:p-3 space-y-1.5 lg:space-y-2">
          <p className="text-[11px] lg:text-xs font-mono text-muted uppercase tracking-wide">
            Date Stamp Format
          </p>
          <div className="flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-1 lg:overflow-visible lg:pb-0">
            {DATE_STAMP_FORMATS.map((fmt) => {
              const currentFmt = selectedText?.isDateStamp
                ? selectedText.dateStampFormat
                : dateStampFormat;
              const active = currentFmt === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setDateStampFormat(fmt.id);
                    if (selectedText?.isDateStamp) {
                      onCommitLayerPatch(selectedText.id, { dateStampFormat: fmt.id });
                    }
                  }}
                  className={[
                    'shrink-0 lg:shrink flex items-center justify-between gap-2 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-surface border-shutter text-ink font-medium'
                      : 'bg-surface/60 border-hairline text-ink-secondary hover:border-hairline-strong',
                  ].join(' ')}
                >
                  <span>{fmt.label}</span>
                  <span className="font-mono text-[11px] text-muted">{fmt.example}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Text Layer Inspector */}
        {selectedText ? (
          <div className="space-y-3 lg:space-y-4 pt-2 border-t border-hairline">
            <div className="space-y-1">
              <label htmlFor="studio-text-content" className="block text-xs font-medium text-ink">
                {selectedText.isDateStamp ? 'Date Stamp Text' : 'Text Content'}
              </label>
              <textarea
                id="studio-text-content"
                data-testid="studio-text-input"
                rows={2}
                maxLength={120}
                value={selectedText.text}
                onChange={(e) => onCommitLayerPatch(selectedText.id, { text: e.target.value })}
                className="w-full rounded-xl bg-surface border border-hairline px-3 py-1.5 lg:py-2 text-sm text-ink focus:outline-none focus:border-shutter"
              />
            </div>

            {/* Font Family */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-ink">Font Family</p>
              <div className="flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0">
                {STUDIO_FONTS.map((font) => (
                  <button
                    key={font.id}
                    type="button"
                    aria-pressed={selectedText.fontFamily === font.id}
                    onClick={() => onCommitLayerPatch(selectedText.id, { fontFamily: font.id })}
                    style={{ fontFamily: font.cssFamily }}
                    className={[
                      'shrink-0 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs transition-colors cursor-pointer whitespace-nowrap',
                      selectedText.fontFamily === font.id
                        ? 'bg-shutter text-shutter-ink border-shutter'
                        : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    {font.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Swatches */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-ink">Text Color</p>
              <div className="flex flex-wrap gap-2">
                {TEXT_COLOR_SWATCHES.map((sw) => {
                  const active = selectedText.color.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      aria-label={sw.label}
                      aria-pressed={active}
                      onClick={() => onCommitLayerPatch(selectedText.id, { color: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={[
                        'w-7 h-7 rounded-full border cursor-pointer transition-transform',
                        active
                          ? 'ring-2 ring-shutter ring-offset-2 ring-offset-[var(--color-surface)] scale-110'
                          : 'border-black/20 hover:scale-105',
                      ].join(' ')}
                    />
                  );
                })}
              </div>
            </div>

            {/* Alignment & Backing */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-ink">Alignment</p>
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'left', icon: AlignLeft },
                      { id: 'center', icon: AlignCenter },
                      { id: 'right', icon: AlignRight },
                    ] as const
                  ).map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={`Align ${id}`}
                      aria-pressed={selectedText.align === id}
                      onClick={() => onCommitLayerPatch(selectedText.id, { align: id })}
                      className={[
                        'flex-1 h-9 rounded-lg border flex items-center justify-center cursor-pointer',
                        selectedText.align === id
                          ? 'bg-shutter text-shutter-ink border-shutter'
                          : 'bg-surface text-ink border-hairline',
                      ].join(' ')}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-ink">Backing</p>
                <select
                  aria-label="Text backing style"
                  value={selectedText.backing}
                  onChange={(e) =>
                    onCommitLayerPatch(selectedText.id, {
                      backing: e.target.value as TextBackingStyle,
                    })
                  }
                  className="w-full h-9 rounded-lg bg-surface border border-hairline px-2 text-xs text-ink focus:outline-none focus:border-shutter"
                >
                  <option value="none">None</option>
                  <option value="darkroom">Darkroom</option>
                  <option value="paper">Paper</option>
                  <option value="shutter">Shutter</option>
                </select>
              </div>
            </div>

            {/* Font Size Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="text-size-slider" className="font-medium text-ink">
                  Font Size
                </label>
                <span className="font-mono text-muted">{selectedText.fontSize}px</span>
              </div>
              <input
                id="text-size-slider"
                type="range"
                min={18}
                max={110}
                step={1}
                value={selectedText.fontSize}
                onPointerDown={beginSliderDrag}
                onPointerUp={endSliderDrag}
                onChange={(e) =>
                  onLiveLayerPatch(selectedText.id, { fontSize: Number(e.target.value) })
                }
                className="w-full accent-[var(--color-shutter)] cursor-pointer"
              />
            </div>

            <LayerInspectorCard
              layer={selectedText}
              onLivePatch={(patch) => onLiveLayerPatch(selectedText.id, patch)}
              onCommitDrag={endSliderDrag}
              onBeginDrag={beginSliderDrag}
              onReorder={(dir) => onReorderLayer(selectedText.id, dir)}
              onDuplicate={() => onDuplicateLayer(selectedText.id)}
              onDelete={() => onDeleteLayer(selectedText.id)}
            />
          </div>
        ) : (
          <p className="hidden lg:block text-xs text-muted">
            Add a text or date stamp layer above, or click an existing text overlay on the canvas to
            customize typography.
          </p>
        )}
      </div>
    );
  }

  /* 6. CROP & ROTATE PANEL */
  if (activeTab === 'crop') {
    const targetW =
      cropTarget === 'composition'
        ? activeLayout.canvasWidth
        : session.shots[cropTarget]?.localWidth ?? 1280;
    const targetH =
      cropTarget === 'composition'
        ? activeLayout.canvasHeight
        : session.shots[cropTarget]?.localHeight ?? 720;

    return (
      <div className="space-y-2.5 lg:space-y-5" data-testid="studio-panel-crop">
        <div className="flex items-center justify-between gap-2">
          <div className="hidden lg:block">
            <h3 className="font-display text-sm font-semibold text-ink">Crop &amp; Rotate</h3>
            <p className="text-xs text-muted">
              Crop the full composition or individual shots non-destructively.
            </p>
          </div>
          {/* Target Selector inline on mobile, separate block on desktop */}
          <div className="flex overflow-x-auto gap-1.5 no-scrollbar flex-1 lg:hidden">
            <button
              type="button"
              aria-pressed={cropTarget === 'composition'}
              onClick={() => onChangeCropTarget('composition')}
              className={[
                'shrink-0 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap',
                cropTarget === 'composition'
                  ? 'bg-shutter text-shutter-ink border-shutter'
                  : 'bg-surface text-ink border-hairline',
              ].join(' ')}
            >
              Full Sheet
            </button>
            {activeLayout.slots.map((slot) => (
              <button
                key={slot.index}
                type="button"
                aria-pressed={cropTarget === slot.index}
                onClick={() => onChangeCropTarget(slot.index)}
                className={[
                  'shrink-0 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap',
                  cropTarget === slot.index
                    ? 'bg-shutter text-shutter-ink border-shutter'
                    : 'bg-surface text-ink border-hairline',
                ].join(' ')}
              >
                Shot {slot.index + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onResetCrop(cropTarget)}
            data-testid="studio-crop-reset"
            className="text-xs font-medium text-shutter hover:underline cursor-pointer shrink-0"
          >
            Reset
          </button>
        </div>

        {/* Desktop Target Selector */}
        <div className="hidden lg:block space-y-1.5">
          <p className="text-xs font-mono text-muted uppercase tracking-wide">Crop Target</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={cropTarget === 'composition'}
              onClick={() => onChangeCropTarget('composition')}
              className={[
                'px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer',
                cropTarget === 'composition'
                  ? 'bg-shutter text-shutter-ink border-shutter'
                  : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
              ].join(' ')}
            >
              Full Sheet
            </button>
            {activeLayout.slots.map((slot) => (
              <button
                key={slot.index}
                type="button"
                aria-pressed={cropTarget === slot.index}
                onClick={() => onChangeCropTarget(slot.index)}
                className={[
                  'px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer',
                  cropTarget === slot.index
                    ? 'bg-shutter text-shutter-ink border-shutter'
                    : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                ].join(' ')}
              >
                Shot {slot.index + 1}
              </button>
            ))}
          </div>
        </div>

        {/* 90-degree Rotation Controls */}
        <div className="space-y-1.5 lg:space-y-2">
          <div className="hidden lg:flex items-center justify-between text-xs">
            <span className="font-medium text-ink">90° Rotation</span>
            <span className="font-mono text-muted" data-testid="studio-rotation-readout">
              {activeCrop.rotationDeg}°
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={() => onRotate90(cropTarget, 'ccw')}
              data-testid="studio-rotate-ccw"
            >
              Rotate Left
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCw className="w-4 h-4" />}
              onClick={() => onRotate90(cropTarget, 'cw')}
              data-testid="studio-rotate-cw"
            >
              Rotate Right
            </Button>
          </div>
        </div>

        {/* Aspect Ratio Presets — horizontal strip on mobile, 3-col grid on desktop */}
        <div className="space-y-1.5 lg:space-y-2">
          <p className="hidden lg:block text-xs font-medium text-ink">Aspect Ratio Preset</p>
          <div className="flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
            {ASPECT_PRESETS.map((preset) => {
              const active = activeCrop.aspectRatio === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`studio-crop-aspect-${preset.id.replace(':', '-')}`}
                  onClick={() => {
                    const next = computeCropForAspectRatio(activeCrop, preset.id, targetW, targetH);
                    onUpdateCrop(cropTarget, next, true);
                  }}
                  className={[
                    'shrink-0 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs font-mono transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-shutter text-shutter-ink border-shutter'
                      : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                  ].join(' ')}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Precision Zoom / Crop Width & Height Sliders — 2-col compact on mobile, stacked on desktop */}
        <div className="rounded-xl bg-subtle border border-hairline p-2.5 lg:p-3 grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] lg:text-xs">
              <label htmlFor="crop-width-slider" className="text-ink font-medium">
                Width
              </label>
              <span className="font-mono text-muted">{Math.round(activeCrop.w * 100)}%</span>
            </div>
            <input
              id="crop-width-slider"
              type="range"
              min={25}
              max={100}
              step={1}
              value={Math.round(activeCrop.w * 100)}
              onPointerDown={beginSliderDrag}
              onPointerUp={endSliderDrag}
              onChange={(e) => {
                const nw = Number(e.target.value) / 100;
                onUpdateCrop(
                  cropTarget,
                  {
                    ...activeCrop,
                    w: nw,
                    x: Math.min(activeCrop.x, 1 - nw),
                    aspectRatio: 'free',
                  },
                  false
                );
              }}
              className="w-full accent-[var(--color-shutter)] cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] lg:text-xs">
              <label htmlFor="crop-height-slider" className="text-ink font-medium">
                Height
              </label>
              <span className="font-mono text-muted">{Math.round(activeCrop.h * 100)}%</span>
            </div>
            <input
              id="crop-height-slider"
              type="range"
              min={25}
              max={100}
              step={1}
              value={Math.round(activeCrop.h * 100)}
              onPointerDown={beginSliderDrag}
              onPointerUp={endSliderDrag}
              onChange={(e) => {
                const nh = Number(e.target.value) / 100;
                onUpdateCrop(
                  cropTarget,
                  {
                    ...activeCrop,
                    h: nh,
                    y: Math.min(activeCrop.y, 1 - nh),
                    aspectRatio: 'free',
                  },
                  false
                );
              }}
              className="w-full accent-[var(--color-shutter)] cursor-pointer"
            />
          </div>
        </div>
      </div>
    );
  }

  /* 7. NON-DESTRUCTIVE LAYOUT SWITCHING PANEL (All 14 Layouts) */
  return (
    <div className="space-y-2 lg:space-y-4" data-testid="studio-panel-layout">
      <div className="flex items-center justify-between gap-2 lg:block">
        <h3 className="font-display text-xs lg:text-sm font-semibold text-ink">
          Layout ({PHOTOBOOTH_LAYOUTS.length})
        </h3>
        <p className="text-[11px] lg:text-xs text-muted">
          <span className="lg:hidden">{session.shots.length} shots preserved</span>
          <span className="hidden lg:inline">
            All {session.shots.length} original captured shots stay safely in memory when switching
            layouts.
          </span>
        </p>
      </div>

      {/* Horizontal swipe rail on mobile, 2-col grid on desktop */}
      <div className="flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0">
        {PHOTOBOOTH_LAYOUTS.map((layout) => {
          const selected = layout.id === recipe.layoutId;
          const diff = session.shots.length - layout.shotCount;
          const compatNote =
            diff === 0
              ? `${layout.shotCount}/${layout.shotCount} exact match`
              : diff > 0
                ? `${layout.shotCount} shown · ${diff} preserved`
                : `${session.shots.length}/${layout.shotCount} · ${Math.abs(diff)} open`;

          return (
            <button
              key={layout.id}
              type="button"
              aria-pressed={selected}
              data-testid={`studio-layout-${layout.id}`}
              onClick={() => onSwitchLayout(layout.id)}
              className={[
                'w-[100px] shrink-0 lg:w-auto text-left rounded-xl border p-2 lg:p-2.5 transition-colors cursor-pointer flex flex-col justify-between gap-1.5 lg:gap-2',
                selected
                  ? 'bg-surface border-shutter ring-1 ring-shutter/30'
                  : 'bg-surface border-hairline hover:border-hairline-strong',
              ].join(' ')}
            >
              <div className="flex items-center justify-center py-1 bg-subtle rounded-lg border border-hairline">
                <LayoutPreviewGraphic layout={layout} selected={selected} className="h-11 lg:h-12 w-auto" />
              </div>
              <div className="space-y-0.5">
                <p className="font-display text-[11px] lg:text-xs font-semibold text-ink leading-tight truncate lg:whitespace-normal">
                  {layout.name}
                </p>
                <p className="text-[10px] font-mono text-muted truncate">{compatNote}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LayerInspectorCard({
  layer,
  onLivePatch,
  onBeginDrag,
  onCommitDrag,
  onReorder,
  onDuplicate,
  onDelete,
}: {
  layer: OverlayLayer;
  onLivePatch: (patch: Partial<OverlayLayer>) => void;
  onBeginDrag: () => void;
  onCommitDrag: () => void;
  onReorder: (dir: 'forward' | 'backward' | 'front' | 'back') => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-xl bg-subtle border border-hairline p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono text-muted uppercase tracking-wide">
          Selected Layer
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Bring forward"
            aria-label="Bring forward"
            onClick={() => onReorder('forward')}
            className="p-1.5 rounded-lg bg-surface border border-hairline text-ink hover:border-shutter cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Send backward"
            aria-label="Send backward"
            onClick={() => onReorder('backward')}
            className="p-1.5 rounded-lg bg-surface border border-hairline text-ink hover:border-shutter cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Duplicate layer"
            aria-label="Duplicate layer"
            onClick={onDuplicate}
            className="p-1.5 rounded-lg bg-surface border border-hairline text-ink hover:border-shutter cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Delete layer"
            aria-label="Delete layer"
            onClick={onDelete}
            className="p-1.5 rounded-lg bg-surface border border-hairline text-danger hover:border-danger cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-ink font-medium">Scale</span>
            <span className="font-mono text-muted">{Math.round(layer.scale * 100)}%</span>
          </div>
          <input
            type="range"
            min={25}
            max={300}
            step={5}
            value={Math.round(layer.scale * 100)}
            onPointerDown={onBeginDrag}
            onPointerUp={onCommitDrag}
            onChange={(e) => onLivePatch({ scale: Number(e.target.value) / 100 })}
            className="w-full accent-[var(--color-shutter)] cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-ink font-medium">Rotation</span>
            <span className="font-mono text-muted">{layer.rotationDeg}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={layer.rotationDeg}
            onPointerDown={onBeginDrag}
            onPointerUp={onCommitDrag}
            onChange={(e) => onLivePatch({ rotationDeg: Number(e.target.value) })}
            className="w-full accent-[var(--color-shutter)] cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-ink font-medium">Opacity</span>
            <span className="font-mono text-muted">{Math.round(layer.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={15}
            max={100}
            step={5}
            value={Math.round(layer.opacity * 100)}
            onPointerDown={onBeginDrag}
            onPointerUp={onCommitDrag}
            onChange={(e) => onLivePatch({ opacity: Number(e.target.value) / 100 })}
            className="w-full accent-[var(--color-shutter)] cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

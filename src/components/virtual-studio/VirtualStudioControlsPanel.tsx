import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Edit3,
  Layers,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import {
  MAX_PRESET_NAME_LENGTH,
  MAX_STUDIO_CAPTION_LENGTH,
  MAX_STUDIO_PROPS,
  SEASONAL_VARIANTS,
  STUDIO_PROPS_CATALOG,
  VIRTUAL_ENVIRONMENTS,
  addPropToStudioConfig,
  applyEnvironmentPreset,
  createDefaultVirtualStudioConfig,
  getEffectiveEnvironmentPalette,
  getStudioPropDefinition,
  getVirtualEnvironment,
  removePropFromStudioConfig,
  reorderPropLayer,
  updatePropInStudioConfig,
} from '../../lib/virtual-studio/catalog';
import type {
  SeasonalVariantId,
  StudioCaptionPosition,
  StudioCaptionStyle,
  StudioLightingSettings,
  StudioPresetRecord,
  StudioPropId,
  VirtualStudioConfig,
} from '../../lib/virtual-studio/types';
import { EnvironmentSwatchThumbnail, StudioPropArt } from './StudioPropArt';

export type StudioInspectorTab = 'environments' | 'lighting' | 'props' | 'presets';

interface VirtualStudioControlsPanelProps {
  config: VirtualStudioConfig;
  onChange: (next: VirtualStudioConfig) => void;
  selectedPropId: string | null;
  onSelectProp: (id: string | null) => void;
  /** Optional presets state + callbacks (connected to /api/studio-presets) */
  presets?: readonly StudioPresetRecord[];
  presetsLoading?: boolean;
  presetsError?: string | null;
  activePresetId?: string | null;
  onSavePreset?: (name: string) => Promise<void>;
  onLoadPreset?: (preset: StudioPresetRecord) => void;
  onRenamePreset?: (presetId: string, name: string) => Promise<void>;
  onOverwritePreset?: (presetId: string) => Promise<void>;
  onDeletePreset?: (presetId: string) => Promise<void>;
  /** Compact mode for collapsible panel inside Dual Session view */
  compact?: boolean;
}

const LIGHTING_SLIDERS: ReadonlyArray<{
  key: keyof StudioLightingSettings;
  label: string;
  min: number;
  max: number;
  unit: string;
}> = [
  { key: 'brightness', label: 'Brightness', min: -40, max: 40, unit: '' },
  { key: 'warmth', label: 'Warmth', min: -50, max: 50, unit: '' },
  { key: 'colorTint', label: 'Color Tint', min: -50, max: 50, unit: '' },
  { key: 'ambientGlow', label: 'Ambient Glow', min: 0, max: 100, unit: '%' },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100, unit: '%' },
  { key: 'softEffect', label: 'Soft Diffusion', min: 0, max: 100, unit: '%' },
  { key: 'environmentIntensity', label: 'Environment Intensity', min: 0, max: 100, unit: '%' },
];

const CAPTION_STYLES: ReadonlyArray<{ id: StudioCaptionStyle; label: string }> = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'neon', label: 'Neon' },
  { id: 'film', label: 'Film' },
  { id: 'handwritten', label: 'Script' },
];

export function VirtualStudioControlsPanel({
  config,
  onChange,
  selectedPropId,
  onSelectProp,
  presets = [],
  presetsLoading = false,
  presetsError = null,
  activePresetId = null,
  onSavePreset,
  onLoadPreset,
  onRenamePreset,
  onOverwritePreset,
  onDeletePreset,
  compact = false,
}: VirtualStudioControlsPanelProps) {
  const [activeTab, setActiveTab] = useState<StudioInspectorTab>('environments');
  const [newPresetName, setNewPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetFeedback, setPresetFeedback] = useState<string | null>(null);
  const [presetLocalError, setPresetLocalError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const currentEnv = getVirtualEnvironment(config.environmentId);
  const effectivePalette = getEffectiveEnvironmentPalette(
    config.environmentId,
    config.seasonalVariant
  );
  const selectedProp = config.props.find((p) => p.id === selectedPropId) ?? null;

  const updateLighting = (key: keyof StudioLightingSettings, value: number) => {
    onChange({
      ...config,
      enabled: true,
      lighting: {
        ...config.lighting,
        [key]: value,
      },
    });
  };

  const handleResetLighting = () => {
    onChange({
      ...config,
      lighting: { ...currentEnv.defaultLighting },
    });
  };

  const handleResetAll = () => {
    onSelectProp(null);
    onChange(createDefaultVirtualStudioConfig('minimal_white_studio', config.layoutId));
  };

  const handleAddProp = (propId: StudioPropId) => {
    if (config.props.length >= MAX_STUDIO_PROPS) return;
    const next = addPropToStudioConfig({ ...config, enabled: true }, propId);
    const added = next.props[next.props.length - 1];
    onChange(next);
    if (added) {
      onSelectProp(added.id);
    }
  };

  const handleCreatePreset = async () => {
    if (!onSavePreset) return;
    const trimmed = newPresetName.trim();
    if (!trimmed) {
      setPresetLocalError('Enter a name for your preset.');
      return;
    }
    setPresetLocalError(null);
    setPresetFeedback(null);
    setSavingPreset(true);
    try {
      await onSavePreset(trimmed);
      setNewPresetName('');
      setPresetFeedback(`Saved "${trimmed}".`);
    } catch (err) {
      setPresetLocalError(err instanceof Error ? err.message : 'Unable to save studio preset.');
    } finally {
      setSavingPreset(false);
    }
  };

  const handleCommitRename = async (presetId: string) => {
    if (!onRenamePreset) return;
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setPresetLocalError('Preset name cannot be empty.');
      return;
    }
    setPresetLocalError(null);
    setSavingPreset(true);
    try {
      await onRenamePreset(presetId, trimmed);
      setRenamingId(null);
      setRenameDraft('');
      setPresetFeedback('Preset renamed.');
    } catch (err) {
      setPresetLocalError(err instanceof Error ? err.message : 'Unable to rename preset.');
    } finally {
      setSavingPreset(false);
    }
  };

  const tabs: ReadonlyArray<{ id: StudioInspectorTab; label: string; icon: typeof Sparkles }> = [
    { id: 'environments', label: 'Scenes', icon: Sparkles },
    { id: 'lighting', label: 'Lighting', icon: Sun },
    { id: 'props', label: 'Props', icon: Layers },
    { id: 'presets', label: 'Presets', icon: Bookmark },
  ];

  return (
    <div className="space-y-4">
      {/* Studio Master Toggle & Quick Reset */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            role="switch"
            aria-checked={config.enabled}
            onClick={() => onChange({ ...config, enabled: !config.enabled })}
            className={[
              'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-shutter',
              config.enabled ? 'bg-shutter' : 'bg-subtle border border-hairline-strong',
            ].join(' ')}
          >
            <span className="sr-only">Toggle Virtual Studio effects</span>
            <span
              className={[
                'inline-block h-4 w-4 rounded-full bg-white shadow transition-transform',
                config.enabled ? 'translate-x-6' : 'translate-x-1',
              ].join(' ')}
            />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">
              {config.enabled ? currentEnv.name : 'Studio Effects Off'}
            </p>
            <p className="text-xs text-muted leading-snug">
              {config.enabled
                ? 'Live preview & captured output'
                : 'Capturing raw camera feed'}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="shrink-0"
          icon={<RotateCcw className="w-3.5 h-3.5" />}
          onClick={handleResetAll}
        >
          Reset
        </Button>
      </div>

      {/* Segmented Inspector Tabs */}
      <div
        role="tablist"
        aria-label="Virtual Studio controls"
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-subtle border border-hairline"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={[
                'flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 sm:py-2 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-surface text-ink shadow-xs border border-hairline'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ENVIRONMENTS */}
      {activeTab === 'environments' && (
        <div role="tabpanel" className="space-y-4">
          <p className="text-xs text-muted leading-relaxed">
            Virtual environments style your frame with optical lighting washes, color grading, and
            studio framing overlays over your live camera. No camera background cutout is required.
          </p>

          <div className={compact ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-2 gap-3'}>
            {VIRTUAL_ENVIRONMENTS.map((env) => {
              const selected = config.environmentId === env.id && config.enabled;
              return (
                <button
                  key={env.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange(applyEnvironmentPreset(config, env.id))}
                  className={[
                    'text-left p-2.5 rounded-xl border transition-colors cursor-pointer space-y-2',
                    selected
                      ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                      : 'bg-surface border-hairline hover:border-hairline-strong',
                  ].join(' ')}
                >
                  <EnvironmentSwatchThumbnail
                    environmentId={env.id}
                    seasonalVariant={config.seasonalVariant}
                    active={selected}
                  />
                  <div>
                    <p className="font-display text-xs font-semibold text-ink truncate">
                      {env.name}
                    </p>
                    <p className="text-[11px] text-muted line-clamp-1">{env.tagline}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {config.environmentId === 'seasonal_studio' && (
            <div className="p-3 rounded-xl bg-subtle border border-hairline space-y-2.5">
              <p className="text-xs font-medium text-ink">Seasonal Studio Palette</p>
              <div className="grid grid-cols-2 gap-2">
                {SEASONAL_VARIANTS.map((season) => {
                  const active = config.seasonalVariant === season.id;
                  return (
                    <button
                      key={season.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChange({
                          ...config,
                          enabled: true,
                          seasonalVariant: season.id as SeasonalVariantId,
                        })
                      }
                      className={[
                        'flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors',
                        active
                          ? 'bg-surface border-shutter text-ink'
                          : 'bg-canvas border-hairline text-muted hover:text-ink',
                      ].join(' ')}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: season.accent }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{season.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LIGHTING & ATMOSPHERE */}
      {activeTab === 'lighting' && (
        <div role="tabpanel" className="space-y-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">
              Fine-tune exposure, color temperature, glow, and softness.
            </p>
            <Button
              variant="ghost"
              size="sm"
              icon={<Sliders className="w-3.5 h-3.5" />}
              onClick={handleResetLighting}
            >
              Match Room
            </Button>
          </div>

          <div className="space-y-3">
            {LIGHTING_SLIDERS.map((slider) => {
              const value = config.lighting[slider.key];
              const inputId = `vs-lighting-${slider.key}`;
              return (
                <div key={slider.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={inputId} className="font-medium text-ink">
                      {slider.label}
                    </label>
                    <span className="font-mono text-muted">
                      {value > 0 && slider.min < 0 ? `+${value}` : value}
                      {slider.unit}
                    </span>
                  </div>
                  <input
                    id={inputId}
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={1}
                    value={value}
                    onChange={(e) => updateLighting(slider.key, Number(e.target.value))}
                    className="w-full accent-[var(--color-shutter)] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROPS & CAPTION */}
      {activeTab === 'props' && (
        <div role="tabpanel" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">
              Tap to add props ({config.props.length}/{MAX_STUDIO_PROPS}). Drag directly on the
              preview to position.
            </p>
            {config.props.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onSelectProp(null);
                  onChange({ ...config, props: [] });
                }}
              >
                Clear All
              </Button>
            )}
          </div>

          {/* Curated 12-prop grid */}
          <div className="grid grid-cols-3 gap-2">
            {STUDIO_PROPS_CATALOG.map((prop) => {
              const atCap = config.props.length >= MAX_STUDIO_PROPS;
              return (
                <button
                  key={prop.id}
                  type="button"
                  disabled={atCap}
                  onClick={() => handleAddProp(prop.id)}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-hairline bg-surface hover:border-hairline-strong disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <StudioPropArt
                    propId={prop.id}
                    seasonalAccent={effectivePalette.accent}
                    className="w-8 h-8"
                  />
                  <span className="text-[11px] font-medium text-ink truncate w-full text-center">
                    {prop.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected prop transform controls */}
          {selectedProp && (
            <div className="p-3 rounded-xl bg-subtle border border-hairline space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink">
                  Editing: {getStudioPropDefinition(selectedProp.propId).label}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Bring prop forward"
                    onClick={() => onChange(reorderPropLayer(config, selectedProp.id, 'forward'))}
                    className="p-1.5 rounded-lg border border-hairline bg-surface text-ink hover:border-hairline-strong cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Send prop backward"
                    onClick={() => onChange(reorderPropLayer(config, selectedProp.id, 'backward'))}
                    className="p-1.5 rounded-lg border border-hairline bg-surface text-ink hover:border-hairline-strong cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove selected prop"
                    onClick={() => {
                      onChange(removePropFromStudioConfig(config, selectedProp.id));
                      onSelectProp(null);
                    }}
                    className="p-1.5 rounded-lg border border-hairline bg-surface text-danger hover:border-danger/50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="prop-scale" className="text-muted">
                      Size
                    </label>
                    <span className="font-mono text-ink">
                      {Math.round(selectedProp.scale * 100)}%
                    </span>
                  </div>
                  <input
                    id="prop-scale"
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.05}
                    value={selectedProp.scale}
                    onChange={(e) =>
                      onChange(
                        updatePropInStudioConfig(config, selectedProp.id, {
                          scale: Number(e.target.value),
                        })
                      )
                    }
                    className="w-full accent-[var(--color-shutter)] cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="prop-rotation" className="text-muted">
                      Rotation
                    </label>
                    <span className="font-mono text-ink">{selectedProp.rotation}°</span>
                  </div>
                  <input
                    id="prop-rotation"
                    type="range"
                    min={-180}
                    max={180}
                    step={5}
                    value={selectedProp.rotation}
                    onChange={(e) =>
                      onChange(
                        updatePropInStudioConfig(config, selectedProp.id, {
                          rotation: Number(e.target.value),
                        })
                      )
                    }
                    className="w-full accent-[var(--color-shutter)] cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="prop-opacity" className="text-muted">
                      Opacity
                    </label>
                    <span className="font-mono text-ink">
                      {Math.round(selectedProp.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    id="prop-opacity"
                    type="range"
                    min={0.2}
                    max={1.0}
                    step={0.05}
                    value={selectedProp.opacity}
                    onChange={(e) =>
                      onChange(
                        updatePropInStudioConfig(config, selectedProp.id, {
                          opacity: Number(e.target.value),
                        })
                      )
                    }
                    className="w-full accent-[var(--color-shutter)] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Placed props quick list */}
          {config.props.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-ink">Active Layers</p>
              <div className="flex flex-wrap gap-1.5">
                {[...config.props]
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map((item) => {
                    const def = getStudioPropDefinition(item.propId);
                    const isSel = item.id === selectedPropId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectProp(item.id)}
                        className={[
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition-colors',
                          isSel
                            ? 'bg-subtle border-shutter text-ink font-medium'
                            : 'bg-surface border-hairline text-muted hover:text-ink',
                        ].join(' ')}
                      >
                        <span>{def.label}</span>
                        <span className="font-mono text-[10px] opacity-70">L{item.zIndex}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Decorative plain-text caption */}
          <div className="pt-3 border-t border-hairline space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="vs-caption-input" className="text-xs font-medium text-ink">
                Decorative Caption (Optional)
              </label>
              <span className="text-[11px] font-mono text-muted">
                {config.caption.text.length}/{MAX_STUDIO_CAPTION_LENGTH}
              </span>
            </div>
            <input
              id="vs-caption-input"
              type="text"
              maxLength={MAX_STUDIO_CAPTION_LENGTH}
              placeholder="e.g. Friday Night Booth"
              value={config.caption.text}
              onChange={(e) =>
                onChange({
                  ...config,
                  enabled: true,
                  caption: {
                    ...config.caption,
                    text: e.target.value.replace(/[<>]/g, ''),
                  },
                })
              }
              className="w-full px-3 py-2 text-sm rounded-xl bg-canvas border border-hairline text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-shutter"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['bottom', 'top'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    aria-pressed={config.caption.position === pos}
                    onClick={() =>
                      onChange({
                        ...config,
                        caption: { ...config.caption, position: pos as StudioCaptionPosition },
                      })
                    }
                    className={[
                      'px-2.5 py-1 rounded-lg text-xs border cursor-pointer capitalize',
                      config.caption.position === pos
                        ? 'bg-subtle border-shutter text-ink font-medium'
                        : 'bg-surface border-hairline text-muted hover:text-ink',
                    ].join(' ')}
                  >
                    {pos}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {CAPTION_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    aria-pressed={config.caption.style === st.id}
                    onClick={() =>
                      onChange({
                        ...config,
                        caption: { ...config.caption, style: st.id },
                      })
                    }
                    className={[
                      'px-2 py-1 rounded-lg text-xs border cursor-pointer',
                      config.caption.style === st.id
                        ? 'bg-subtle border-shutter text-ink font-medium'
                        : 'bg-surface border-hairline text-muted hover:text-ink',
                    ].join(' ')}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRIVATE STUDIO PRESETS */}
      {activeTab === 'presets' && (
        <div role="tabpanel" className="space-y-4">
          <p className="text-xs text-muted">
            Save your favorite environment, lighting, props, and layout privately to reuse anytime.
          </p>

          {(presetsError || presetLocalError) && (
            <Alert tone="danger" title="Preset issue">
              {presetLocalError ?? presetsError}
            </Alert>
          )}
          {presetFeedback && (
            <Alert tone="success" title="Preset updated">
              {presetFeedback}
            </Alert>
          )}

          {onSavePreset && (
            <div className="flex gap-2">
              <label htmlFor="vs-preset-name" className="sr-only">
                New preset name
              </label>
              <input
                id="vs-preset-name"
                type="text"
                maxLength={MAX_PRESET_NAME_LENGTH}
                placeholder="Name this studio look..."
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleCreatePreset();
                  }
                }}
                className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl bg-canvas border border-hairline text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-shutter"
              />
              <Button
                variant="primary"
                size="sm"
                loading={savingPreset}
                icon={<Save className="w-4 h-4" />}
                onClick={() => void handleCreatePreset()}
              >
                Save
              </Button>
            </div>
          )}

          {presetsLoading ? (
            <p className="text-xs text-muted py-4 text-center">Loading your presets…</p>
          ) : presets.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-hairline text-center space-y-1">
              <p className="text-sm font-medium text-ink">No saved presets yet</p>
              <p className="text-xs text-muted">
                Customize your lighting and props, then save a preset above.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {presets.map((preset) => {
                const env = getVirtualEnvironment(preset.environmentId);
                const isActive = activePresetId === preset.id;
                const isRenaming = renamingId === preset.id;

                return (
                  <li
                    key={preset.id}
                    className={[
                      'p-3 rounded-xl border transition-colors space-y-2',
                      isActive ? 'bg-subtle border-shutter' : 'bg-surface border-hairline',
                    ].join(' ')}
                  >
                    {isRenaming ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          aria-label={`Rename ${preset.name}`}
                          maxLength={MAX_PRESET_NAME_LENGTH}
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg bg-canvas border border-hairline text-ink"
                        />
                        <button
                          type="button"
                          aria-label="Confirm rename"
                          onClick={() => void handleCommitRename(preset.id)}
                          className="p-1.5 rounded-lg bg-shutter text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel rename"
                          onClick={() => {
                            setRenamingId(null);
                            setRenameDraft('');
                          }}
                          className="p-1.5 rounded-lg border border-hairline text-muted cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPresetFeedback(`Loaded "${preset.name}".`);
                            onLoadPreset?.(preset);
                          }}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <p className="text-sm font-medium text-ink truncate">{preset.name}</p>
                          <p className="text-[11px] text-muted truncate">
                            {env.name} · {preset.config.props.length}{' '}
                            {preset.config.props.length === 1 ? 'prop' : 'props'}
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {onOverwritePreset && (
                            <button
                              type="button"
                              title="Update preset with current settings"
                              aria-label={`Update ${preset.name} with current settings`}
                              onClick={async () => {
                                setPresetLocalError(null);
                                try {
                                  await onOverwritePreset(preset.id);
                                  setPresetFeedback(`Updated "${preset.name}".`);
                                } catch (err) {
                                  setPresetLocalError(
                                    err instanceof Error ? err.message : 'Unable to update preset.'
                                  );
                                }
                              }}
                              className="p-1.5 rounded-lg border border-hairline text-muted hover:text-ink cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onRenamePreset && (
                            <button
                              type="button"
                              title="Rename preset"
                              aria-label={`Rename ${preset.name}`}
                              onClick={() => {
                                setRenamingId(preset.id);
                                setRenameDraft(preset.name);
                              }}
                              className="p-1.5 rounded-lg border border-hairline text-muted hover:text-ink cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onDeletePreset && (
                            <button
                              type="button"
                              title="Delete preset"
                              aria-label={`Delete ${preset.name}`}
                              onClick={async () => {
                                setPresetLocalError(null);
                                try {
                                  await onDeletePreset(preset.id);
                                  setPresetFeedback(`Deleted "${preset.name}".`);
                                } catch (err) {
                                  setPresetLocalError(
                                    err instanceof Error ? err.message : 'Unable to delete preset.'
                                  );
                                }
                              }}
                              className="p-1.5 rounded-lg border border-hairline text-muted hover:text-danger cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

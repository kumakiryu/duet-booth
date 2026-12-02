import { getPhotoboothLayout } from '../photobooth/layouts';
import { isValidBoothFrameId, type BoothFrameId } from '../photobooth/booth-frames';
import type { PhotoboothLayoutId } from '../photobooth/types';
import { DEFAULT_ADJUSTMENTS } from './filters';
import { getFramePreset } from './frames';
import { formatDateStamp, type StickerCatalogItem } from './stickers';
import type {
  AdjustmentKey,
  CropAspectRatio,
  CropTransform,
  DateStampFormat,
  FilterPresetId,
  FrameStyleId,
  LayoutSwitchResult,
  OverlayLayer,
  RotationDegrees,
  StickerLayer,
  StudioEditRecipe,
  StudioFontFamily,
  TextBackingStyle,
  TextLayer,
} from './types';

export const DEFAULT_CROP_TRANSFORM: CropTransform = {
  x: 0,
  y: 0,
  w: 1,
  h: 1,
  rotationDeg: 0,
  aspectRatio: 'original',
};

let layerCounter = 1;

function nextLayerId(prefix: 'stk' | 'txt' | 'date'): string {
  layerCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${layerCounter}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createInitialRecipe(
  layoutId: PhotoboothLayoutId,
  darkroomDefault: boolean = false
): StudioEditRecipe {
  const defaultFrame: FrameStyleId = darkroomDefault ? 'darkroom_obsidian' : 'classic_matte';
  const preset = getFramePreset(defaultFrame);
  return {
    version: 1,
    layoutId,
    filterId: 'original',
    filterIntensity: 100,
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    frameId: defaultFrame,
    frameThickness: preset.defaultThickness,
    frameCaption: '',
    compositionCrop: { ...DEFAULT_CROP_TRANSFORM },
    slotTransforms: {},
    layers: [],
    boothFrameId: 'none',
  };
}

export function areRecipesEqual(a: StudioEditRecipe, b: StudioEditRecipe): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function applyFilterPreset(
  recipe: StudioEditRecipe,
  filterId: FilterPresetId,
  filterIntensity?: number
): StudioEditRecipe {
  return {
    ...recipe,
    filterId,
    filterIntensity: clamp(filterIntensity ?? (filterId === 'original' ? 100 : recipe.filterIntensity || 100), 0, 100),
  };
}

export function setFilterIntensity(recipe: StudioEditRecipe, intensity: number): StudioEditRecipe {
  return {
    ...recipe,
    filterIntensity: Math.round(clamp(intensity, 0, 100)),
  };
}

export function updateAdjustment(
  recipe: StudioEditRecipe,
  key: AdjustmentKey,
  value: number
): StudioEditRecipe {
  return {
    ...recipe,
    adjustments: {
      ...recipe.adjustments,
      [key]: Math.round(clamp(value, -100, 100)),
    },
  };
}

export function resetAllAdjustments(recipe: StudioEditRecipe): StudioEditRecipe {
  return {
    ...recipe,
    adjustments: { ...DEFAULT_ADJUSTMENTS },
  };
}

export function updateFrameStyle(
  recipe: StudioEditRecipe,
  frameId: FrameStyleId
): StudioEditRecipe {
  const preset = getFramePreset(frameId);
  return {
    ...recipe,
    frameId,
    frameThickness: preset.defaultThickness,
  };
}

export function updateFrameThickness(
  recipe: StudioEditRecipe,
  thickness: number
): StudioEditRecipe {
  return {
    ...recipe,
    frameThickness: Math.round(clamp(thickness, 0, 40)),
  };
}

export function updateFrameCaption(recipe: StudioEditRecipe, caption: string): StudioEditRecipe {
  return {
    ...recipe,
    frameCaption: caption.slice(0, 64),
  };
}

export function updateBoothFrame(
  recipe: StudioEditRecipe,
  boothFrameId: BoothFrameId
): StudioEditRecipe {
  return {
    ...recipe,
    boothFrameId: isValidBoothFrameId(boothFrameId) ? boothFrameId : 'none',
  };
}

export function clampCropTransform(crop: CropTransform): CropTransform {
  const w = clamp(Number.isFinite(crop.w) ? crop.w : 1, 0.15, 1);
  const h = clamp(Number.isFinite(crop.h) ? crop.h : 1, 0.15, 1);
  const x = clamp(Number.isFinite(crop.x) ? crop.x : 0, 0, 1 - w);
  const y = clamp(Number.isFinite(crop.y) ? crop.y : 0, 0, 1 - h);
  const rotNorm = (((crop.rotationDeg % 360) + 360) % 360) as RotationDegrees;
  const safeRot: RotationDegrees =
    rotNorm === 90 || rotNorm === 180 || rotNorm === 270 ? rotNorm : 0;

  return {
    x: Math.round(x * 10000) / 10000,
    y: Math.round(y * 10000) / 10000,
    w: Math.round(w * 10000) / 10000,
    h: Math.round(h * 10000) / 10000,
    rotationDeg: safeRot,
    aspectRatio: crop.aspectRatio,
  };
}

export function computeCropForAspectRatio(
  current: CropTransform,
  aspectRatio: CropAspectRatio,
  canvasWidth: number,
  canvasHeight: number
): CropTransform {
  if (aspectRatio === 'original') {
    return clampCropTransform({
      ...current,
      x: 0,
      y: 0,
      w: 1,
      h: 1,
      aspectRatio: 'original',
    });
  }
  if (aspectRatio === 'free') {
    return clampCropTransform({
      ...current,
      aspectRatio: 'free',
    });
  }

  const ratioMap: Record<Exclude<CropAspectRatio, 'free' | 'original'>, number> = {
    '1:1': 1,
    '4:5': 4 / 5,
    '4:3': 4 / 3,
    '16:9': 16 / 9,
  };
  const targetRatio = ratioMap[aspectRatio];
  const effW = current.rotationDeg === 90 || current.rotationDeg === 270 ? canvasHeight : canvasWidth;
  const effH = current.rotationDeg === 90 || current.rotationDeg === 270 ? canvasWidth : canvasHeight;
  const canvasRatio = effW / Math.max(1, effH);

  // Normalized crop w/h such that (w * effW) / (h * effH) === targetRatio
  let w = 1;
  let h = 1;
  if (targetRatio > canvasRatio) {
    // Wider than canvas -> shrink height
    w = 1;
    h = canvasRatio / targetRatio;
  } else {
    // Taller than canvas -> shrink width
    h = 1;
    w = targetRatio / canvasRatio;
  }

  const x = (1 - w) / 2;
  const y = (1 - h) / 2;
  return clampCropTransform({
    ...current,
    x,
    y,
    w,
    h,
    aspectRatio,
  });
}

export function getActiveCropTransform(
  recipe: StudioEditRecipe,
  target: 'composition' | number
): CropTransform {
  if (target === 'composition') {
    return recipe.compositionCrop;
  }
  return recipe.slotTransforms[target] ?? { ...DEFAULT_CROP_TRANSFORM };
}

export function updateCropTransform(
  recipe: StudioEditRecipe,
  target: 'composition' | number,
  nextCrop: CropTransform
): StudioEditRecipe {
  const clamped = clampCropTransform(nextCrop);
  if (target === 'composition') {
    return {
      ...recipe,
      compositionCrop: clamped,
    };
  }
  return {
    ...recipe,
    slotTransforms: {
      ...recipe.slotTransforms,
      [target]: clamped,
    },
  };
}

export function rotateTargetBy90(
  recipe: StudioEditRecipe,
  target: 'composition' | number,
  direction: 'cw' | 'ccw'
): StudioEditRecipe {
  const current = getActiveCropTransform(recipe, target);
  const delta = direction === 'cw' ? 90 : 270;
  const nextRot = ((current.rotationDeg + delta) % 360) as RotationDegrees;
  return updateCropTransform(recipe, target, {
    ...current,
    rotationDeg: nextRot,
  });
}

export function resetCropTransform(
  recipe: StudioEditRecipe,
  target: 'composition' | number
): StudioEditRecipe {
  if (target === 'composition') {
    return {
      ...recipe,
      compositionCrop: { ...DEFAULT_CROP_TRANSFORM },
    };
  }
  const nextSlots = { ...recipe.slotTransforms };
  delete nextSlots[target];
  return {
    ...recipe,
    slotTransforms: nextSlots,
  };
}

function nextMaxZIndex(layers: OverlayLayer[]): number {
  if (layers.length === 0) return 1;
  return Math.max(...layers.map((l) => l.zIndex)) + 1;
}

export function addStickerLayer(
  recipe: StudioEditRecipe,
  item: StickerCatalogItem
): { recipe: StudioEditRecipe; layerId: string } {
  const count = recipe.layers.length;
  // Slightly stagger new stickers so multiple additions don't completely stack invisibly
  const offset = (count % 5) * 0.04;
  const layer: StickerLayer = {
    id: nextLayerId('stk'),
    kind: 'sticker',
    stickerId: item.id,
    label: item.label,
    emoji: item.emoji,
    vectorId: item.vectorId,
    x: clamp(0.5 + offset - 0.06, 0.12, 0.88),
    y: clamp(0.5 + offset - 0.06, 0.12, 0.88),
    scale: 1,
    rotationDeg: 0,
    opacity: 1,
    zIndex: nextMaxZIndex(recipe.layers),
  };
  return {
    recipe: {
      ...recipe,
      layers: [...recipe.layers, layer],
    },
    layerId: layer.id,
  };
}

export function addTextLayer(
  recipe: StudioEditRecipe,
  options?: {
    text?: string;
    fontFamily?: StudioFontFamily;
    color?: string;
    backing?: TextBackingStyle;
  }
): { recipe: StudioEditRecipe; layerId: string } {
  const layer: TextLayer = {
    id: nextLayerId('txt'),
    kind: 'text',
    text: options?.text ?? 'Captured together',
    fontFamily: options?.fontFamily ?? 'outfit',
    fontSize: 44,
    color: options?.color ?? '#FAF8F4',
    align: 'center',
    backing: options?.backing ?? 'darkroom',
    x: 0.5,
    y: 0.84,
    scale: 1,
    rotationDeg: 0,
    opacity: 1,
    zIndex: nextMaxZIndex(recipe.layers),
  };
  return {
    recipe: {
      ...recipe,
      layers: [...recipe.layers, layer],
    },
    layerId: layer.id,
  };
}

export function addDateStampLayer(
  recipe: StudioEditRecipe,
  format: DateStampFormat = 'film_quartz',
  isoDate?: string
): { recipe: StudioEditRecipe; layerId: string } {
  const stampIso = isoDate ?? new Date().toISOString();
  const formatted = formatDateStamp(stampIso, format);
  const layer: TextLayer = {
    id: nextLayerId('date'),
    kind: 'text',
    text: formatted,
    fontFamily: 'mono',
    fontSize: 34,
    color: '#F39C38',
    align: 'right',
    backing: 'none',
    isDateStamp: true,
    dateStampFormat: format,
    dateStampIso: stampIso,
    x: 0.78,
    y: 0.91,
    scale: 1,
    rotationDeg: 0,
    opacity: 0.95,
    zIndex: nextMaxZIndex(recipe.layers),
  };
  return {
    recipe: {
      ...recipe,
      layers: [...recipe.layers, layer],
    },
    layerId: layer.id,
  };
}

export type LayerPatch =
  | Partial<Omit<StickerLayer, 'id' | 'kind'>>
  | Partial<Omit<TextLayer, 'id' | 'kind'>>;

export function updateLayer(
  recipe: StudioEditRecipe,
  layerId: string,
  patch: LayerPatch
): StudioEditRecipe {
  return {
    ...recipe,
    layers: recipe.layers.map((layer) => {
      if (layer.id !== layerId) return layer;
      const clampedCommon = {
        x: patch.x !== undefined ? clamp(patch.x, 0.03, 0.97) : layer.x,
        y: patch.y !== undefined ? clamp(patch.y, 0.03, 0.97) : layer.y,
        scale: patch.scale !== undefined ? clamp(patch.scale, 0.25, 3.5) : layer.scale,
        rotationDeg:
          patch.rotationDeg !== undefined
            ? clamp(Math.round(patch.rotationDeg), -180, 180)
            : layer.rotationDeg,
        opacity: patch.opacity !== undefined ? clamp(patch.opacity, 0.1, 1) : layer.opacity,
      };

      if (layer.kind === 'sticker') {
        const stickerPatch = patch as Partial<Omit<StickerLayer, 'id' | 'kind'>>;
        return {
          ...layer,
          ...stickerPatch,
          ...clampedCommon,
        };
      }

      const textPatch = patch as Partial<Omit<TextLayer, 'id' | 'kind'>>;
      let nextText = textPatch.text !== undefined ? textPatch.text.slice(0, 120) : layer.text;
      const nextFormat = textPatch.dateStampFormat ?? layer.dateStampFormat;
      const nextIso = textPatch.dateStampIso ?? layer.dateStampIso;
      if (layer.isDateStamp && textPatch.dateStampFormat && nextIso) {
        nextText = formatDateStamp(nextIso, nextFormat!);
      }
      return {
        ...layer,
        ...textPatch,
        ...clampedCommon,
        fontSize:
          textPatch.fontSize !== undefined
            ? Math.round(clamp(textPatch.fontSize, 18, 110))
            : layer.fontSize,
        text: nextText,
      };
    }),
  };
}

export function deleteLayer(recipe: StudioEditRecipe, layerId: string): StudioEditRecipe {
  return {
    ...recipe,
    layers: recipe.layers.filter((l) => l.id !== layerId),
  };
}

export function duplicateLayer(
  recipe: StudioEditRecipe,
  layerId: string
): { recipe: StudioEditRecipe; newLayerId: string | null } {
  const source = recipe.layers.find((l) => l.id === layerId);
  if (!source) {
    return { recipe, newLayerId: null };
  }
  const newId = nextLayerId(source.kind === 'sticker' ? 'stk' : source.isDateStamp ? 'date' : 'txt');
  const copy: OverlayLayer = {
    ...source,
    id: newId,
    x: clamp(source.x + 0.04, 0.08, 0.92),
    y: clamp(source.y + 0.04, 0.08, 0.92),
    zIndex: nextMaxZIndex(recipe.layers),
  };
  return {
    recipe: {
      ...recipe,
      layers: [...recipe.layers, copy],
    },
    newLayerId: newId,
  };
}

export function reorderLayer(
  recipe: StudioEditRecipe,
  layerId: string,
  direction: 'forward' | 'backward' | 'front' | 'back'
): StudioEditRecipe {
  const sorted = [...recipe.layers].sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((l) => l.id === layerId);
  if (idx === -1) return recipe;

  const [item] = sorted.splice(idx, 1);
  if (direction === 'forward') {
    sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
  } else if (direction === 'backward') {
    sorted.splice(Math.max(0, idx - 1), 0, item);
  } else if (direction === 'front') {
    sorted.push(item);
  } else {
    sorted.unshift(item);
  }

  const normalized = sorted.map((l, i) => ({ ...l, zIndex: i + 1 }));
  return {
    ...recipe,
    layers: normalized,
  };
}

/**
 * Non-destructively switches the photobooth layout without deleting any original captured shots.
 * Re-clamps overlays into safe bounds and returns an explicit notice when slot counts or crop change.
 */
export function switchStudioLayout(
  recipe: StudioEditRecipe,
  targetLayoutId: PhotoboothLayoutId,
  availableShotCount: number
): LayoutSwitchResult {
  const target = getPhotoboothLayout(targetLayoutId);
  const notices: string[] = [];

  if (availableShotCount < target.shotCount) {
    const missing = target.shotCount - availableShotCount;
    notices.push(
      `${target.name} uses ${target.shotCount} slots (${availableShotCount} captured shots placed, ${missing} open placeholder${missing === 1 ? '' : 's'}).`
    );
  } else if (availableShotCount > target.shotCount) {
    const extra = availableShotCount - target.shotCount;
    notices.push(
      `Showing the first ${target.shotCount} of ${availableShotCount} captured shots. Your ${extra} extra shot${extra === 1 ? '' : 's'} remain preserved in memory if you switch back.`
    );
  }

  // Re-clamp composition crop aspect ratio cleanly if fixed aspect was active
  let nextCompositionCrop = recipe.compositionCrop;
  if (
    recipe.compositionCrop.x !== 0 ||
    recipe.compositionCrop.y !== 0 ||
    recipe.compositionCrop.w !== 1 ||
    recipe.compositionCrop.h !== 1
  ) {
    nextCompositionCrop = computeCropForAspectRatio(
      { ...recipe.compositionCrop, x: 0, y: 0, w: 1, h: 1 },
      recipe.compositionCrop.aspectRatio,
      target.canvasWidth,
      target.canvasHeight
    );
    notices.push('Composition crop was re-fit to the new layout aspect ratio.');
  }

  // Preserve all overlay layers with safe coordinate clamping
  let clampedAnyOverlay = false;
  const nextLayers = recipe.layers.map((layer) => {
    const nx = clamp(layer.x, 0.08, 0.92);
    const ny = clamp(layer.y, 0.08, 0.92);
    if (nx !== layer.x || ny !== layer.y) {
      clampedAnyOverlay = true;
    }
    return { ...layer, x: nx, y: ny };
  });

  if (clampedAnyOverlay) {
    notices.push('Overlays near the edge were re-centered inside the new layout frame.');
  }

  return {
    recipe: {
      ...recipe,
      layoutId: target.id,
      compositionCrop: nextCompositionCrop,
      layers: nextLayers,
    },
    warning: notices.length > 0 ? notices.join(' ') : null,
    preservedShotCount: availableShotCount,
    targetSlotCount: target.shotCount,
  };
}

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PHOTOBOOTH_LAYOUTS } from '../photobooth/layouts';
import {
  ADJUSTMENT_DEFINITIONS,
  DEFAULT_ADJUSTMENTS,
  FILTER_PRESETS,
  validateFilterRegistry,
} from './filters';
import { FRAME_PRESETS, computeFrameInsets } from './frames';
import {
  DATE_STAMP_FORMATS,
  STICKER_CATALOG,
  formatDateStamp,
} from './stickers';
import {
  canRedo,
  canUndo,
  commitDraggedState,
  createHistoryState,
  pushHistoryState,
  redoHistory,
  replacePresentWithoutHistory,
  resetHistoryToBaseline,
  undoHistory,
} from './history';
import {
  addDateStampLayer,
  addStickerLayer,
  addTextLayer,
  applyFilterPreset,
  areRecipesEqual,
  computeCropForAspectRatio,
  createInitialRecipe,
  deleteLayer,
  duplicateLayer,
  reorderLayer,
  resetAllAdjustments,
  resetCropTransform,
  rotateTargetBy90,
  switchStudioLayout,
  updateAdjustment,
  updateBoothFrame,
  updateCropTransform,
  updateFrameStyle,
  updateFrameThickness,
  updateLayer,
} from './recipe';
import { applyColorAndFilterPipeline } from './pixel-processor';
import { computeRenderedDimensions } from './renderer';
import type { AdjustmentKey, AdjustmentValues } from './types';

function createSyntheticTestBuffer(width: number, height: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      // Rich varied shadows, midtones, highlights, and color channels
      data[idx] = Math.round((x / Math.max(1, width - 1)) * 230 + 15);
      data[idx + 1] = Math.round((y / Math.max(1, height - 1)) * 210 + 25);
      data[idx + 2] = Math.round((((width - 1 - x) / Math.max(1, width - 1)) * 200) + 30);
      data[idx + 3] = 255;
    }
  }
  return data;
}

function bufferSignature(data: Uint8ClampedArray): string {
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let hash = 2166136261;
  for (let i = 0; i < data.length; i += 4) {
    sumR += data[i];
    sumG += data[i + 1];
    sumB += data[i + 2];
    hash ^= data[i];
    hash = Math.imul(hash, 16777619);
    hash ^= data[i + 1];
    hash = Math.imul(hash, 16777619);
    hash ^= data[i + 2];
    hash = Math.imul(hash, 16777619);
  }
  return `${sumR}:${sumG}:${sumB}:${hash >>> 0}`;
}

describe('Phase 6 — Creative Studio Filter & Adjustment Registries', () => {
  it('registers exactly 10 unique filter presets and 8 adjustment sliders', () => {
    const validation = validateFilterRegistry();
    assert.equal(validation.valid, true, validation.errors.join('; '));
    assert.equal(FILTER_PRESETS.length, 10);
    assert.equal(ADJUSTMENT_DEFINITIONS.length, 8);
  });

  it('produces 10 distinct deterministic pixel outputs across all filter presets and treats Original/0% intensity as exact no-op', () => {
    const base = createSyntheticTestBuffer(24, 24);
    const baseSig = bufferSignature(base);

    // Original filter must leave pixels completely untouched
    const origCopy = new Uint8ClampedArray(base);
    applyColorAndFilterPipeline(origCopy, 24, 24, DEFAULT_ADJUSTMENTS, 'original', 100);
    assert.equal(bufferSignature(origCopy), baseSig);

    // Non-original filter at 0% intensity must also be an exact no-op
    const zeroCopy = new Uint8ClampedArray(base);
    applyColorAndFilterPipeline(zeroCopy, 24, 24, DEFAULT_ADJUSTMENTS, 'warm_film', 0);
    assert.equal(bufferSignature(zeroCopy), baseSig);

    // Every one of the 10 presets produces a unique, repeatable pixel signature
    const seen = new Set<string>();
    for (const preset of FILTER_PRESETS) {
      const run1 = new Uint8ClampedArray(base);
      const run2 = new Uint8ClampedArray(base);
      applyColorAndFilterPipeline(run1, 24, 24, DEFAULT_ADJUSTMENTS, preset.id, 100);
      applyColorAndFilterPipeline(run2, 24, 24, DEFAULT_ADJUSTMENTS, preset.id, 100);

      const sig1 = bufferSignature(run1);
      const sig2 = bufferSignature(run2);
      assert.equal(sig1, sig2, `Filter ${preset.id} must be deterministic`);
      assert.equal(
        seen.has(sig1),
        false,
        `Filter ${preset.id} must produce a distinct visual output`
      );
      seen.add(sig1);
    }
    assert.equal(seen.size, 10);

    // Classic Monochrome must produce equal R=G=B channels on every pixel
    const mono = new Uint8ClampedArray(base);
    applyColorAndFilterPipeline(mono, 24, 24, DEFAULT_ADJUSTMENTS, 'classic_monochrome', 100);
    for (let i = 0; i < mono.length; i += 4) {
      assert.equal(mono[i], mono[i + 1]);
      assert.equal(mono[i + 1], mono[i + 2]);
    }
  });

  it('applies all 8 adjustment sliders with real pixel changes and resets cleanly', () => {
    const base = createSyntheticTestBuffer(20, 20);
    const baseSig = bufferSignature(base);
    const keys: AdjustmentKey[] = [
      'brightness',
      'contrast',
      'saturation',
      'temperature',
      'tint',
      'exposure',
      'highlights',
      'shadows',
    ];

    for (const key of keys) {
      const pos: AdjustmentValues = { ...DEFAULT_ADJUSTMENTS, [key]: 55 };
      const neg: AdjustmentValues = { ...DEFAULT_ADJUSTMENTS, [key]: -55 };

      const bufPos = new Uint8ClampedArray(base);
      const bufNeg = new Uint8ClampedArray(base);
      applyColorAndFilterPipeline(bufPos, 20, 20, pos, 'original', 100);
      applyColorAndFilterPipeline(bufNeg, 20, 20, neg, 'original', 100);

      const sigPos = bufferSignature(bufPos);
      const sigNeg = bufferSignature(bufNeg);
      assert.notEqual(sigPos, baseSig, `Positive ${key} must modify pixels`);
      assert.notEqual(sigNeg, baseSig, `Negative ${key} must modify pixels`);
      assert.notEqual(sigPos, sigNeg, `Positive and negative ${key} must differ`);
    }

    // Saturation -100 fully desaturates to grayscale
    const desat = new Uint8ClampedArray(base);
    applyColorAndFilterPipeline(
      desat,
      20,
      20,
      { ...DEFAULT_ADJUSTMENTS, saturation: -100 },
      'original',
      100
    );
    for (let i = 0; i < desat.length; i += 4) {
      assert.equal(desat[i], desat[i + 1]);
      assert.equal(desat[i + 1], desat[i + 2]);
    }
  });
});

describe('Phase 6 — Frames, Stickers, Text, Date Stamps & Non-Destructive Recipe', () => {
  it('computes proportional frame insets across all 20 output frame presets and supports non-destructive Sanrio photo frames', () => {
    assert.equal(FRAME_PRESETS.length, 20);
    assert.ok(STICKER_CATALOG.length >= 50, 'Expanded sticker catalog should have 50+ items');
    for (const preset of FRAME_PRESETS) {
      const small = computeFrameInsets(600, 800, preset.id, preset.defaultThickness);
      const large = computeFrameInsets(1200, 1600, preset.id, preset.defaultThickness);
      assert.ok(large.left >= small.left);
      assert.ok(large.bottom >= small.bottom);
      assert.ok(Math.abs(large.left - small.left * 2) <= 1);
    }
    const polaroid = computeFrameInsets(1000, 1200, 'polaroid_print', 20);
    assert.ok(polaroid.bottom > polaroid.top * 2, 'Polaroid frame needs bottom caption margin');

    // Non-destructive character photo frame switching works independently of output border style
    let recipe = createInitialRecipe('four_photo_grid', false);
    assert.equal(recipe.boothFrameId, 'none');
    recipe = updateBoothFrame(recipe, 'hello_kitty');
    recipe = updateFrameStyle(recipe, 'pastel_gingham');
    assert.equal(recipe.boothFrameId, 'hello_kitty');
    assert.equal(recipe.frameId, 'pastel_gingham');
    recipe = updateBoothFrame(recipe, 'cinnamoroll');
    assert.equal(recipe.boothFrameId, 'cinnamoroll');
    assert.equal(recipe.frameId, 'pastel_gingham');
    recipe = updateBoothFrame(recipe, 'none');
    assert.equal(recipe.boothFrameId, 'none');
  });

  it('supports adding, editing, duplicating, reordering, and deleting sticker, text, and date-stamp layers', () => {
    let recipe = createInitialRecipe('four_photo_grid', false);

    const s1 = addStickerLayer(recipe, STICKER_CATALOG[0]);
    recipe = s1.recipe;
    const t1 = addTextLayer(recipe, { text: 'Summer Booth' });
    recipe = t1.recipe;
    const d1 = addDateStampLayer(recipe, 'film_quartz', '2026-11-27T14:30:00.000Z');
    recipe = d1.recipe;

    assert.equal(recipe.layers.length, 3);
    assert.equal(recipe.layers[0].kind, 'sticker');
    assert.equal(recipe.layers[1].kind, 'text');
    assert.equal(recipe.layers[2].kind, 'text');
    assert.equal((recipe.layers[2] as { isDateStamp?: boolean }).isDateStamp, true);

    // Date stamp format switching updates rendered stamp text deterministically
    for (const fmt of DATE_STAMP_FORMATS) {
      const formatted = formatDateStamp('2026-11-27T14:30:00.000Z', fmt.id);
      assert.ok(formatted.length >= 6);
    }
    recipe = updateLayer(recipe, d1.layerId, { dateStampFormat: 'mmm_dd_yyyy' });
    const updatedDate = recipe.layers.find((l) => l.id === d1.layerId);
    assert.ok(updatedDate && updatedDate.kind === 'text' && updatedDate.text.includes('2026'));

    // Reorder sticker to front and verify zIndex ordering
    recipe = reorderLayer(recipe, s1.layerId, 'front');
    const sorted = [...recipe.layers].sort((a, b) => a.zIndex - b.zIndex);
    assert.equal(sorted[sorted.length - 1].id, s1.layerId);

    // Duplicate & delete
    const dup = duplicateLayer(recipe, t1.layerId);
    assert.ok(dup.newLayerId);
    recipe = dup.recipe;
    assert.equal(recipe.layers.length, 4);

    recipe = deleteLayer(recipe, dup.newLayerId!);
    assert.equal(recipe.layers.length, 3);
  });

  it('clamps crop regions, supports aspect ratios & 90° rotations, and updates output dimensions accurately', () => {
    let recipe = createInitialRecipe('four_photo_grid', false);
    const crop11 = computeCropForAspectRatio(recipe.compositionCrop, '1:1', 1200, 1600);
    assert.ok(Math.abs(crop11.w * 1200 - crop11.h * 1600) <= 2, '1:1 crop produces square output');

    recipe = updateCropTransform(recipe, 'composition', crop11);
    const dimsSquare = computeRenderedDimensions(1200, 1600, recipe.compositionCrop);
    assert.equal(dimsSquare.width, dimsSquare.height);

    // Rotate 90° CW -> swapped width/height
    recipe = resetCropTransform(recipe, 'composition');
    recipe = rotateTargetBy90(recipe, 'composition', 'cw');
    assert.equal(recipe.compositionCrop.rotationDeg, 90);
    const dimsRot = computeRenderedDimensions(1200, 1600, recipe.compositionCrop);
    assert.equal(dimsRot.width, 1600);
    assert.equal(dimsRot.height, 1200);

    // Out-of-bounds crop gets safely clamped
    recipe = updateCropTransform(recipe, 0, {
      x: -0.5,
      y: 0.95,
      w: 2,
      h: 0.02,
      rotationDeg: 270,
      aspectRatio: 'free',
    });
    assert.equal(recipe.slotTransforms[0].x, 0);
    assert.equal(recipe.slotTransforms[0].w, 1);
    assert.ok(recipe.slotTransforms[0].h >= 0.15);
    assert.ok(recipe.slotTransforms[0].y + recipe.slotTransforms[0].h <= 1.0001);
  });

  it('switches non-destructively across all 8 Phase 5 layouts without losing source shots or overlays', () => {
    let recipe = createInitialRecipe('four_photo_grid', false);
    const added = addTextLayer(recipe, { text: 'Keep Me' });
    recipe = updateLayer(added.recipe, added.layerId, { x: 0.96, y: 0.96 });

    // Switch 4 captured shots -> 6-shot storyboard (expects open placeholder warning)
    const toSix = switchStudioLayout(recipe, 'premium_six_story', 4);
    assert.equal(toSix.recipe.layoutId, 'premium_six_story');
    assert.equal(toSix.preservedShotCount, 4);
    assert.equal(toSix.targetSlotCount, 6);
    assert.ok(toSix.warning && toSix.warning.includes('2 open placeholders'));
    assert.equal(toSix.recipe.layers.length, 1);
    assert.ok(toSix.recipe.layers[0].x <= 0.92, 'Edge overlay re-clamped safely');

    // Switch 4 captured shots -> 2-shot horizontal diptych (preserves extra shots without deletion)
    const toTwo = switchStudioLayout(toSix.recipe, 'two_photo_horizontal', 4);
    assert.equal(toTwo.recipe.layoutId, 'two_photo_horizontal');
    assert.equal(toTwo.preservedShotCount, 4);
    assert.ok(toTwo.warning && toTwo.warning.includes('2 extra shots remain preserved'));

    // Verify every single one of the 8 layouts can be switched into cleanly
    for (const layout of PHOTOBOOTH_LAYOUTS) {
      const res = switchStudioLayout(recipe, layout.id, 4);
      assert.equal(res.recipe.layoutId, layout.id);
    }
  });
});

describe('Phase 6 — 30+ Step Immutable Undo/Redo History Manager', () => {
  it('supports 35+ sequential edits, full undo/redo traversal, branching redo clear, drag coalescing, and reset', () => {
    const initial = createInitialRecipe('four_photo_grid', false);
    let history = createHistoryState(initial, 50);

    assert.equal(canUndo(history), false);
    assert.equal(canRedo(history), false);

    // Push 35 distinct edits (strictly verifying >= 30 step requirement)
    for (let step = 1; step <= 35; step++) {
      const next = updateAdjustment(history.present, 'brightness', step * 2 - 40);
      history = pushHistoryState(history, next, areRecipesEqual);
    }

    assert.equal(history.past.length, 35);
    assert.equal(history.present.adjustments.brightness, 30);
    assert.equal(canUndo(history), true);

    // Undo 30 consecutive steps cleanly
    for (let i = 0; i < 30; i++) {
      history = undoHistory(history);
    }
    assert.equal(history.past.length, 5);
    assert.equal(history.future.length, 30);
    assert.equal(history.present.adjustments.brightness, 5 * 2 - 40);
    assert.equal(canRedo(history), true);

    // Redo 10 steps
    for (let i = 0; i < 10; i++) {
      history = redoHistory(history);
    }
    assert.equal(history.past.length, 15);
    assert.equal(history.future.length, 20);
    assert.equal(history.present.adjustments.brightness, 15 * 2 - 40);

    // Making a new edit after Undo clears the redo stack
    const branched = applyFilterPreset(history.present, 'cinematic', 85);
    history = pushHistoryState(history, branched, areRecipesEqual);
    assert.equal(history.future.length, 0);
    assert.equal(canRedo(history), false);
    assert.equal(history.present.filterId, 'cinematic');

    // Drag coalescing produces exactly 1 history entry across many live updates
    const pastBeforeDrag = history.past.length;
    const dragBaseline = history.present;
    history = replacePresentWithoutHistory(history, updateFrameThickness(history.present, 10));
    history = replacePresentWithoutHistory(history, updateFrameThickness(history.present, 20));
    history = replacePresentWithoutHistory(history, updateFrameThickness(history.present, 32));
    assert.equal(history.past.length, pastBeforeDrag);
    history = commitDraggedState(history, dragBaseline, history.present, areRecipesEqual);
    assert.equal(history.past.length, pastBeforeDrag + 1);
    assert.equal(history.present.frameThickness, 32);

    // Reset pushes baseline so even Reset All can be undone safely
    history = resetHistoryToBaseline(history, initial, areRecipesEqual);
    assert.equal(history.present.filterId, 'original');
    assert.equal(history.present.adjustments.brightness, 0);
    history = undoHistory(history);
    assert.equal(history.present.filterId, 'cinematic');

    // Reset adjustments helper clears all 8 sliders cleanly
    const adjusted = updateFrameStyle(
      updateAdjustment(history.present, 'contrast', 40),
      'polaroid_print'
    );
    const cleared = resetAllAdjustments(adjusted);
    assert.deepEqual(cleared.adjustments, DEFAULT_ADJUSTMENTS);
    assert.equal(cleared.frameId, 'polaroid_print');
  });
});

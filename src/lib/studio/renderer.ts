import { getPhotoboothLayout } from '../photobooth/layouts';
import { resolveDualSlotSplit } from '../photobooth/composition';
import { computeFrameInsets, getFramePreset } from './frames';
import { applyColorAndFilterPipeline } from './pixel-processor';
import { DEFAULT_CROP_TRANSFORM, clampCropTransform } from './recipe';
import { drawVectorStickerOnCanvas, getStudioFont } from './stickers';
import type {
  CropTransform,
  ExportOptions,
  ExportResult,
  OverlayLayer,
  StudioEditRecipe,
  StudioSessionPayload,
  StudioSourceShot,
} from './types';

interface DecodedShotBitmaps {
  shotId: string;
  localImage: HTMLImageElement | null;
  remoteImage: HTMLImageElement | null;
  urlsToRevoke: string[];
}

function loadImageFromBlob(blob: Blob): Promise<{ image: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => resolve({ image: img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode source image blob.'));
    };
    img.src = objectUrl;
  });
}

function drawCroppedRotatedCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  crop: CropTransform
): void {
  const safeCrop = clampCropTransform(crop);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW <= 0 || srcH <= 0 || dw <= 0 || dh <= 0) return;

  // First extract the normalized crop box from the original immutable source image
  const sx = safeCrop.x * srcW;
  const sy = safeCrop.y * srcH;
  const sw = Math.max(1, safeCrop.w * srcW);
  const sh = Math.max(1, safeCrop.h * srcH);

  // Determine effective aspect ratio after 90/270 rotation
  const swapped = safeCrop.rotationDeg === 90 || safeCrop.rotationDeg === 270;
  const effSrcW = swapped ? sh : sw;
  const effSrcH = swapped ? sw : sh;
  const effRatio = effSrcW / effSrcH;
  const dstRatio = dw / dh;

  // Compute cover dimensions inside target slot rect
  let drawW = dw;
  let drawH = dh;
  if (effRatio > dstRatio) {
    drawH = dh;
    drawW = dh * effRatio;
  } else {
    drawW = dw;
    drawH = dw / effRatio;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  ctx.translate(dx + dw / 2, dy + dh / 2);
  if (safeCrop.rotationDeg !== 0) {
    ctx.rotate((safeCrop.rotationDeg * Math.PI) / 180);
  }
  const targetW = swapped ? drawH : drawW;
  const targetH = swapped ? drawW : drawH;
  ctx.drawImage(img, sx, sy, sw, sh, -targetW / 2, -targetH / 2, targetW, targetH);
  ctx.restore();
}

function drawFrameChrome(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  recipe: StudioEditRecipe,
  insets: { top: number; right: number; bottom: number; left: number },
  layoutName: string
): void {
  const frame = getFramePreset(recipe.frameId);
  const scale = width / 1000;

  if (recipe.frameId === 'film_sprocket') {
    // Draw authentic 35mm sprocket holes along left and right edges
    const holeW = Math.max(8, insets.left * 0.42);
    const holeH = holeW * 1.45;
    const step = holeH * 1.75;
    const leftX = (insets.left - holeW) / 2;
    const rightX = width - insets.right + (insets.right - holeW) / 2;
    ctx.fillStyle = '#2A2930';
    for (let y = insets.top; y < height - insets.bottom - holeH * 0.5; y += step) {
      ctx.beginPath();
      ctx.roundRect(leftX, y, holeW, holeH, Math.max(2, holeW * 0.22));
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(rightX, y, holeW, holeH, Math.max(2, holeW * 0.22));
      ctx.fill();
    }
    // Subtle amber 35mm edge code
    ctx.save();
    ctx.fillStyle = frame.accentHex;
    ctx.font = `600 ${Math.max(10, Math.round(14 * scale))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DUETBOOTH 400 · 35MM', width / 2, height - Math.max(10, insets.bottom * 0.45));
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'editorial_hairline') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.42);
    ctx.save();
    ctx.strokeStyle = frame.accentHex;
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.globalAlpha = 0.45;
    ctx.strokeRect(m + 4 * scale, m + 4 * scale, width - (m + 4 * scale) * 2, height - (m + 4 * scale) * 2);
    ctx.restore();
  }

  // Optional caption / signature line in bottom border for frames that support captions
  if (frame.supportsCaption && insets.bottom >= 24 * scale) {
    const caption = recipe.frameCaption.trim();
    const label = caption || `DUETBOOTH · ${layoutName.toUpperCase()}`;
    ctx.save();
    ctx.fillStyle = frame.textHex;
    ctx.globalAlpha = caption ? 0.92 : 0.65;
    ctx.font = caption
      ? `600 ${Math.max(13, Math.round(24 * scale))}px "Outfit", system-ui, sans-serif`
      : `600 ${Math.max(10, Math.round(15 * scale))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width / 2, height - insets.bottom * 0.48, width - insets.left - insets.right);
    ctx.restore();
  }
}

function drawOverlayLayer(
  ctx: CanvasRenderingContext2D,
  layer: OverlayLayer,
  canvasWidth: number,
  canvasHeight: number
): void {
  const cx = layer.x * canvasWidth;
  const cy = layer.y * canvasHeight;
  const refUnit = Math.min(canvasWidth, canvasHeight) / 1000;

  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(cx, cy);
  ctx.rotate((layer.rotationDeg * Math.PI) / 180);

  if (layer.kind === 'sticker') {
    const basePx = 110 * refUnit * layer.scale;
    if (layer.vectorId) {
      const s = basePx / 100;
      ctx.scale(s, s);
      drawVectorStickerOnCanvas(ctx, layer.vectorId);
    } else if (layer.emoji) {
      ctx.font = `${Math.max(16, Math.round(basePx * 0.88))}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.emoji, 0, 2 * refUnit);
    }
    ctx.restore();
    return;
  }

  // Text or Date Stamp layer
  const fontDef = getStudioFont(layer.fontFamily);
  const pxSize = Math.max(12, Math.round(layer.fontSize * refUnit * layer.scale));
  ctx.font = `${fontDef.weight} ${pxSize}px ${fontDef.cssFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = layer.align;

  const lines = (layer.text || ' ').split('\n');
  const lineHeight = pxSize * 1.24;
  const measuredWidths = lines.map((line) => ctx.measureText(line).width);
  const maxWidth = Math.max(24, ...measuredWidths);
  const totalHeight = lines.length * lineHeight;

  const padX = pxSize * 0.45;
  const padY = pxSize * 0.28;
  const boxW = maxWidth + padX * 2;
  const boxH = totalHeight + padY * 2;
  const boxX = -boxW / 2;
  const boxY = -boxH / 2;

  if (layer.backing !== 'none') {
    ctx.fillStyle =
      layer.backing === 'paper'
        ? 'rgba(250, 248, 244, 0.92)'
        : layer.backing === 'shutter'
          ? 'rgba(224, 83, 60, 0.94)'
          : 'rgba(18, 17, 20, 0.84)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, Math.max(4, pxSize * 0.22));
    ctx.fill();
  }

  // Subtle shadow for legibility when backing === 'none'
  if (layer.backing === 'none') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = Math.max(2, pxSize * 0.14);
    ctx.shadowOffsetY = Math.max(1, pxSize * 0.05);
  }

  ctx.fillStyle = layer.color;
  const textDrawX =
    layer.align === 'left' ? -maxWidth / 2 : layer.align === 'right' ? maxWidth / 2 : 0;
  const startY = -((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, textDrawX, startY + idx * lineHeight);
  });

  ctx.restore();
}

export interface RenderOutputMetrics {
  width: number;
  height: number;
  baseWidth: number;
  baseHeight: number;
}

/**
 * Computes exact output pixel dimensions after global composition crop & 90° rotation.
 */
export function computeRenderedDimensions(
  baseWidth: number,
  baseHeight: number,
  compositionCrop: CropTransform
): { width: number; height: number } {
  const safe = clampCropTransform(compositionCrop);
  const swapped = safe.rotationDeg === 90 || safe.rotationDeg === 270;
  const rotW = swapped ? baseHeight : baseWidth;
  const rotH = swapped ? baseWidth : baseHeight;
  return {
    width: Math.max(64, Math.round(rotW * safe.w)),
    height: Math.max(64, Math.round(rotH * safe.h)),
  };
}

/**
 * Stateful browser Canvas renderer that caches decoded original immutable source Bitmaps
 * and renders non-destructively at either fast preview resolution or exact full export resolution.
 */
export class StudioCanvasRenderer {
  private decodedCache = new Map<string, DecodedShotBitmaps>();

  async preloadSources(shots: StudioSourceShot[]): Promise<void> {
    const activeIds = new Set(shots.map((s) => s.shotId));
    // Revoke any stale shots no longer in session
    for (const [id, entry] of this.decodedCache.entries()) {
      if (!activeIds.has(id)) {
        entry.urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
        this.decodedCache.delete(id);
      }
    }

    await Promise.all(
      shots.map(async (shot) => {
        if (this.decodedCache.has(shot.shotId)) return;
        const urlsToRevoke: string[] = [];
        let localImage: HTMLImageElement | null = null;
        let remoteImage: HTMLImageElement | null = null;

        if (shot.localBlob) {
          const loaded = await loadImageFromBlob(shot.localBlob);
          localImage = loaded.image;
          urlsToRevoke.push(loaded.objectUrl);
        }
        if (shot.remoteBlob) {
          const loaded = await loadImageFromBlob(shot.remoteBlob);
          remoteImage = loaded.image;
          urlsToRevoke.push(loaded.objectUrl);
        }

        this.decodedCache.set(shot.shotId, {
          shotId: shot.shotId,
          localImage,
          remoteImage,
          urlsToRevoke,
        });
      })
    );
  }

  /**
   * Renders the complete composition onto `targetCanvas`.
   * Pass `maxDimension` (~780) for fast real-time slider previews, or omit for full export resolution.
   * When `applyCompositionCrop === false` (used while interactively adjusting the crop box),
   * draws the full rotated sheet so the user sees the entire frame behind the crop handles.
   */
  async renderToCanvas(
    targetCanvas: HTMLCanvasElement,
    session: StudioSessionPayload,
    recipe: StudioEditRecipe,
    options?: {
      maxDimension?: number;
      applyCompositionCrop?: boolean;
    }
  ): Promise<RenderOutputMetrics> {
    await this.preloadSources(session.shots);

    const layout = getPhotoboothLayout(recipe.layoutId);
    let baseWidth = layout.canvasWidth;
    let baseHeight = layout.canvasHeight;

    if (options?.maxDimension && options.maxDimension > 0) {
      const longest = Math.max(baseWidth, baseHeight);
      if (longest > options.maxDimension) {
        const ratio = options.maxDimension / longest;
        baseWidth = Math.max(120, Math.round(baseWidth * ratio));
        baseHeight = Math.max(120, Math.round(baseHeight * ratio));
      }
    }

    // 1. Render full uncropped layout sheet onto a staging canvas
    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = baseWidth;
    sheetCanvas.height = baseHeight;
    const sheetCtx = sheetCanvas.getContext('2d');
    if (!sheetCtx) {
      throw new Error('2D Canvas context is unavailable.');
    }

    const frame = getFramePreset(recipe.frameId);
    sheetCtx.fillStyle = frame.backgroundHex;
    sheetCtx.fillRect(0, 0, baseWidth, baseHeight);

    const insets = computeFrameInsets(baseWidth, baseHeight, recipe.frameId, recipe.frameThickness);
    const innerX = insets.left;
    const innerY = insets.top;
    const innerW = Math.max(32, baseWidth - insets.left - insets.right);
    const innerH = Math.max(32, baseHeight - insets.top - insets.bottom);

    // 2. Render each layout slot using original immutable bitmaps + per-slot crop/rotation + pixel pipeline
    const slotWorkCanvas = document.createElement('canvas');
    const slotWorkCtx = slotWorkCanvas.getContext('2d', { willReadFrequently: true });

    for (let i = 0; i < layout.slots.length; i++) {
      const slot = layout.slots[i];
      const shot = session.shots[i] ?? null;
      const decoded = shot ? this.decodedCache.get(shot.shotId) ?? null : null;
      const slotCrop = recipe.slotTransforms[i] ?? DEFAULT_CROP_TRANSFORM;

      const dx = Math.round(innerX + slot.x * innerW);
      const dy = Math.round(innerY + slot.y * innerH);
      const dw = Math.max(8, Math.round(slot.w * innerW));
      const dh = Math.max(8, Math.round(slot.h * innerH));

      if (decoded && (decoded.localImage || decoded.remoteImage) && slotWorkCtx) {
        slotWorkCanvas.width = dw;
        slotWorkCanvas.height = dh;
        slotWorkCtx.clearRect(0, 0, dw, dh);

        if (decoded.localImage && decoded.remoteImage) {
          const localAspect =
            (decoded.localImage.naturalWidth || decoded.localImage.width || 16) /
            Math.max(1, decoded.localImage.naturalHeight || decoded.localImage.height || 9);
          const remoteAspect =
            (decoded.remoteImage.naturalWidth || decoded.remoteImage.width || 16) /
            Math.max(1, decoded.remoteImage.naturalHeight || decoded.remoteImage.height || 9);
          const splitDir = resolveDualSlotSplit(dw, dh, localAspect, remoteAspect, 'auto');
          if (splitDir === 'stacked') {
            const halfH = Math.floor(dh / 2);
            drawCroppedRotatedCover(slotWorkCtx, decoded.localImage, 0, 0, dw, halfH, slotCrop);
            drawCroppedRotatedCover(
              slotWorkCtx,
              decoded.remoteImage,
              0,
              halfH,
              dw,
              dh - halfH,
              slotCrop
            );
            slotWorkCtx.fillStyle = frame.backgroundHex;
            slotWorkCtx.fillRect(0, halfH - 1, dw, 2);
          } else {
            const halfW = Math.floor(dw / 2);
            drawCroppedRotatedCover(slotWorkCtx, decoded.localImage, 0, 0, halfW, dh, slotCrop);
            drawCroppedRotatedCover(
              slotWorkCtx,
              decoded.remoteImage,
              halfW,
              0,
              dw - halfW,
              dh,
              slotCrop
            );
            // Crisp 2px center seam between dual participants
            slotWorkCtx.fillStyle = frame.backgroundHex;
            slotWorkCtx.fillRect(halfW - 1, 0, 2, dh);
          }
        } else {
          const onlyImg = decoded.localImage ?? decoded.remoteImage!;
          drawCroppedRotatedCover(slotWorkCtx, onlyImg, 0, 0, dw, dh, slotCrop);
        }

        // Apply real deterministic 8-slider adjustments + 10-preset filter pipeline to slot pixels
        const imageData = slotWorkCtx.getImageData(0, 0, dw, dh);
        applyColorAndFilterPipeline(
          imageData.data,
          dw,
          dh,
          recipe.adjustments,
          recipe.filterId,
          recipe.filterIntensity
        );
        slotWorkCtx.putImageData(imageData, 0, 0);

        sheetCtx.drawImage(slotWorkCanvas, dx, dy);
      } else {
        // Graceful empty slot placeholder when switching to a layout requiring more shots
        sheetCtx.fillStyle =
          recipe.frameId === 'darkroom_obsidian' || recipe.frameId === 'film_sprocket'
            ? '#1E1D22'
            : '#EAE4DA';
        sheetCtx.fillRect(dx, dy, dw, dh);

        sheetCtx.strokeStyle = frame.slotBorderHex;
        sheetCtx.lineWidth = Math.max(1, baseWidth / 600);
        sheetCtx.setLineDash([6, 6]);
        sheetCtx.strokeRect(dx + 6, dy + 6, Math.max(4, dw - 12), Math.max(4, dh - 12));
        sheetCtx.setLineDash([]);

        sheetCtx.fillStyle = frame.textHex;
        sheetCtx.font = `600 ${Math.max(11, Math.round((baseWidth / 1000) * 18))}px "JetBrains Mono", monospace`;
        sheetCtx.textAlign = 'center';
        sheetCtx.textBaseline = 'middle';
        sheetCtx.fillText(`OPEN SLOT ${i + 1}`, dx + dw / 2, dy + dh / 2);
      }

      // Crisp inner hairline border around each photo slot
      sheetCtx.strokeStyle = frame.slotBorderHex;
      sheetCtx.lineWidth = Math.max(1, baseWidth / 900);
      sheetCtx.strokeRect(dx + 0.5, dy + 0.5, dw - 1, dh - 1);
    }

    // 3. Draw frame artwork (35mm sprockets, editorial hairlines, caption line)
    drawFrameChrome(sheetCtx, baseWidth, baseHeight, recipe, insets, layout.name);

    // 4. Apply global composition rotation & crop
    const compCrop = clampCropTransform(recipe.compositionCrop);
    const shouldCrop = options?.applyCompositionCrop !== false;
    const swapped = compCrop.rotationDeg === 90 || compCrop.rotationDeg === 270;
    const rotatedW = swapped ? baseHeight : baseWidth;
    const rotatedH = swapped ? baseWidth : baseHeight;

    let rotatedCanvas: HTMLCanvasElement = sheetCanvas;
    if (compCrop.rotationDeg !== 0) {
      rotatedCanvas = document.createElement('canvas');
      rotatedCanvas.width = rotatedW;
      rotatedCanvas.height = rotatedH;
      const rCtx = rotatedCanvas.getContext('2d');
      if (rCtx) {
        rCtx.translate(rotatedW / 2, rotatedH / 2);
        rCtx.rotate((compCrop.rotationDeg * Math.PI) / 180);
        rCtx.drawImage(sheetCanvas, -baseWidth / 2, -baseHeight / 2);
      }
    }

    const outW = shouldCrop ? Math.max(64, Math.round(rotatedW * compCrop.w)) : rotatedW;
    const outH = shouldCrop ? Math.max(64, Math.round(rotatedH * compCrop.h)) : rotatedH;

    targetCanvas.width = outW;
    targetCanvas.height = outH;
    const outCtx = targetCanvas.getContext('2d');
    if (!outCtx) {
      throw new Error('Output 2D Canvas context is unavailable.');
    }

    if (shouldCrop) {
      const sx = Math.round(compCrop.x * rotatedW);
      const sy = Math.round(compCrop.y * rotatedH);
      const sw = Math.max(1, Math.round(compCrop.w * rotatedW));
      const sh = Math.max(1, Math.round(compCrop.h * rotatedH));
      outCtx.drawImage(rotatedCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
    } else {
      outCtx.drawImage(rotatedCanvas, 0, 0);
    }

    // 5. Render z-ordered stickers, emoji, text, and date-stamp layers
    const orderedLayers = [...recipe.layers].sort((a, b) => a.zIndex - b.zIndex);
    for (const layer of orderedLayers) {
      drawOverlayLayer(outCtx, layer, outW, outH);
    }

    return {
      width: outW,
      height: outH,
      baseWidth,
      baseHeight,
    };
  }

  /**
   * Renders at full layout resolution and encodes a real PNG, JPEG, or WebP Blob.
   */
  async exportComposition(
    session: StudioSessionPayload,
    recipe: StudioEditRecipe,
    options: ExportOptions
  ): Promise<ExportResult> {
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const exportCanvas = document.createElement('canvas');

    const metrics = await this.renderToCanvas(exportCanvas, session, recipe, {
      applyCompositionCrop: true,
    });

    const quality =
      options.format === 'image/png' ? undefined : Math.max(0.5, Math.min(1, options.quality));

    const blob = await new Promise<Blob>((resolve, reject) => {
      exportCanvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error(`Unable to encode ${options.format} image.`));
        },
        options.format,
        quality
      );
    });

    const ext =
      options.format === 'image/jpeg' ? 'jpg' : options.format === 'image/webp' ? 'webp' : 'png';
    const safeBase = options.filenameBase.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48) || 'duetbooth-studio';
    const filename = `${safeBase}.${ext}`;
    const objectUrl = URL.createObjectURL(blob);
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

    return {
      blob,
      objectUrl,
      width: metrics.width,
      height: metrics.height,
      byteSize: blob.size,
      format: options.format,
      filename,
      renderDurationMs: Math.max(1, Math.round(end - start)),
    };
  }

  dispose(): void {
    for (const entry of this.decodedCache.values()) {
      entry.urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
    }
    this.decodedCache.clear();
  }
}

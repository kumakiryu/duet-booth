import { getPhotoboothLayout } from '../photobooth/layouts';
import { resolveDualSlotSplit } from '../photobooth/composition';
import {
  FrameAssetCache,
  renderBoothFrameOnCanvas,
  resolveSanrioFramedSlotLayout,
} from '../photobooth/booth-frames';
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

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  fill: string,
  stroke?: string
): void {
  const innerR = outerR * 0.28;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.8, outerR * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSakuraBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-radius * 0.45, -radius * 0.35, -radius * 0.32, -radius, 0, -radius * 0.88);
    ctx.bezierCurveTo(radius * 0.32, -radius, radius * 0.45, -radius * 0.35, 0, 0);
    ctx.fillStyle = 'rgba(247, 173, 198, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(229, 122, 158, 0.65)';
    ctx.lineWidth = Math.max(0.75, radius * 0.06);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = '#F7C97E';
  ctx.fill();
  ctx.restore();
}

/**
 * Paints the base paper/pattern background for the output frame BEFORE photo slots are drawn.
 */
function drawFrameBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  recipe: StudioEditRecipe
): void {
  const frame = getFramePreset(recipe.frameId);
  const scale = width / 1000;

  ctx.fillStyle = frame.backgroundHex;
  ctx.fillRect(0, 0, width, height);

  if (recipe.frameId === 'pastel_gingham') {
    const cell = Math.max(12, Math.round(28 * scale));
    ctx.save();
    ctx.fillStyle = 'rgba(245, 166, 193, 0.24)';
    for (let x = 0; x < width; x += cell * 2) {
      ctx.fillRect(x, 0, cell, height);
    }
    for (let y = 0; y < height; y += cell * 2) {
      ctx.fillRect(0, y, width, cell);
    }
    // Darker weave intersections
    ctx.fillStyle = 'rgba(235, 132, 168, 0.22)';
    for (let x = 0; x < width; x += cell * 2) {
      for (let y = 0; y < height; y += cell * 2) {
        ctx.fillRect(x, y, cell, cell);
      }
    }
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'kawaii_checker') {
    const cell = Math.max(12, Math.round(26 * scale));
    ctx.save();
    ctx.fillStyle = '#E1D2FF';
    for (let row = 0; row * cell < height; row++) {
      for (let col = 0; col * cell < width; col++) {
        if ((row + col) % 2 === 0) {
          ctx.fillRect(col * cell, row * cell, cell, cell);
        }
      }
    }
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'y2k_sparkle') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#FAFBFD');
    grad.addColorStop(0.28, '#D2DBE9');
    grad.addColorStop(0.52, '#F7FAFF');
    grad.addColorStop(0.76, '#BFCBDC');
    grad.addColorStop(1, '#EFF3FA');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'cherry_blossom') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#FFF4F8');
    grad.addColorStop(1, '#FFE6EF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'starry_midnight') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#13182E');
    grad.addColorStop(0.55, '#1D2445');
    grad.addColorStop(1, '#101426');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'strawberry_polka') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#FFF5F8');
    grad.addColorStop(1, '#FFE8F0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    const step = Math.max(18, Math.round(34 * scale));
    const r = Math.max(2.6, 5 * scale);
    ctx.fillStyle = 'rgba(235, 108, 146, 0.38)';
    for (let row = 0; row * step < height + step; row++) {
      const offsetX = row % 2 === 0 ? 0 : step * 0.5;
      for (let col = -1; col * step < width + step; col++) {
        ctx.beginPath();
        ctx.arc(col * step + offsetX, row * step, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'matcha_grid') {
    ctx.save();
    ctx.fillStyle = '#F2F8ED';
    ctx.fillRect(0, 0, width, height);
    const step = Math.max(14, Math.round(24 * scale));
    ctx.strokeStyle = 'rgba(122, 166, 106, 0.28)';
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'dreamy_cloud') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#D4ECFF');
    grad.addColorStop(0.5, '#EDF7FF');
    grad.addColorStop(1, '#DCEEFF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'prism_foil') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#FFD4EA');
    grad.addColorStop(0.24, '#FFF2C2');
    grad.addColorStop(0.5, '#CCF7E8');
    grad.addColorStop(0.75, '#CFE5FF');
    grad.addColorStop(1, '#EAD1FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    // Subtle diagonal iridescent shimmer band
    const sheen = ctx.createLinearGradient(0, height * 0.15, width, height * 0.85);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.46, 'rgba(255,255,255,0.42)');
    sheen.addColorStop(0.54, 'rgba(255,255,255,0.42)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'vintage_postcard') {
    ctx.save();
    ctx.fillStyle = '#FAF3E6';
    ctx.fillRect(0, 0, width, height);
    // Classic par-avion red & navy diagonal airmail stripes along outer border edge
    const band = Math.max(8, Math.round(14 * scale));
    const stripeW = Math.max(12, Math.round(22 * scale));
    ctx.save();
    // Clip to outer band ring only
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.rect(band, band, Math.max(0, width - band * 2), Math.max(0, height - band * 2));
    ctx.clip('evenodd');
    for (let i = -height; i < width + height; i += stripeW * 2) {
      ctx.fillStyle = '#C84B47';
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + stripeW * 0.65, 0);
      ctx.lineTo(i - height + stripeW * 0.65, height);
      ctx.lineTo(i - height, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2B4872';
      ctx.beginPath();
      ctx.moveTo(i + stripeW, 0);
      ctx.lineTo(i + stripeW * 1.65, 0);
      ctx.lineTo(i - height + stripeW * 1.65, height);
      ctx.lineTo(i - height + stripeW, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (recipe.frameId === 'velvet_burgundy') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#441827');
    grad.addColorStop(0.5, '#2B0E18');
    grad.addColorStop(1, '#3D1523');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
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
  } else if (recipe.frameId === 'pastel_gingham') {
    const m = Math.max(5, Math.min(insets.left, insets.top) * 0.36);
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.strokeStyle = 'rgba(225, 114, 152, 0.55)';
    ctx.lineWidth = Math.max(1, 1.25 * scale);
    ctx.setLineDash([5 * scale, 4 * scale]);
    ctx.strokeRect(m + 5 * scale, m + 5 * scale, width - (m + 5 * scale) * 2, height - (m + 5 * scale) * 2);
    ctx.setLineDash([]);
    ctx.restore();
  } else if (recipe.frameId === 'kawaii_checker') {
    const m = Math.max(5, Math.min(insets.left, insets.top) * 0.35);
    ctx.save();
    ctx.strokeStyle = '#9D79E6';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    const r = Math.max(6, Math.min(insets.left, insets.top) * 0.34);
    drawFourPointStar(ctx, m + r * 0.9, m + r * 0.9, r, '#FFFFFF', '#9D79E6');
    drawFourPointStar(ctx, width - m - r * 0.9, m + r * 0.9, r, '#FFFFFF', '#9D79E6');
    drawFourPointStar(ctx, m + r * 0.9, height - m - r * 0.9, r, '#FFFFFF', '#9D79E6');
    drawFourPointStar(ctx, width - m - r * 0.9, height - m - r * 0.9, r, '#FFFFFF', '#9D79E6');
    ctx.restore();
  } else if (recipe.frameId === 'y2k_sparkle') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.36);
    ctx.save();
    ctx.strokeStyle = '#8B9AB7';
    ctx.lineWidth = Math.max(1.2, 2 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.strokeRect(m + 2.5 * scale, m + 2.5 * scale, width - (m + 2.5 * scale) * 2, height - (m + 2.5 * scale) * 2);
    const starR = Math.max(9, Math.min(insets.left, insets.top) * 0.44);
    drawFourPointStar(ctx, insets.left * 0.52, insets.top * 0.55, starR, '#FFFFFF', '#7B8AA8');
    drawFourPointStar(ctx, width - insets.right * 0.52, insets.top * 0.55, starR * 0.82, '#FFFFFF', '#7B8AA8');
    drawFourPointStar(ctx, insets.left * 0.52, height - insets.bottom * 0.48, starR * 0.82, '#FFFFFF', '#7B8AA8');
    drawFourPointStar(ctx, width - insets.right * 0.52, height - insets.bottom * 0.48, starR, '#FFFFFF', '#7B8AA8');
    ctx.restore();
  } else if (recipe.frameId === 'scrapbook_lace') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.42);
    ctx.save();
    // Delicate cream lace scallops along outer border
    const beadR = Math.max(3.5, 6.5 * scale);
    const step = beadR * 2.15;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(216, 166, 136, 0.58)';
    ctx.lineWidth = Math.max(0.8, 1.1 * scale);
    for (let x = m; x <= width - m; x += step) {
      ctx.beginPath();
      ctx.arc(x, m * 0.6, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, height - m * 0.6, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (let y = m + step; y <= height - m - step; y += step) {
      ctx.beginPath();
      ctx.arc(m * 0.6, y, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width - m * 0.6, y, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Stitched scrapbook inner rule
    ctx.strokeStyle = 'rgba(186, 130, 99, 0.55)';
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.setLineDash([6 * scale, 4 * scale]);
    ctx.strokeRect(m * 1.15, m * 1.15, width - m * 2.3, height - m * 2.3);
    ctx.setLineDash([]);
    ctx.restore();
  } else if (recipe.frameId === 'cherry_blossom') {
    const petalR = Math.max(9, Math.min(insets.left, insets.top) * 0.48);
    drawSakuraBlossom(ctx, insets.left * 0.55, insets.top * 0.55, petalR);
    drawSakuraBlossom(ctx, width - insets.right * 0.55, insets.top * 0.55, petalR * 0.85);
    drawSakuraBlossom(ctx, insets.left * 0.55, height - insets.bottom * 0.5, petalR * 0.85);
    drawSakuraBlossom(ctx, width - insets.right * 0.55, height - insets.bottom * 0.5, petalR);
    // Scattered soft floating petals along side margins
    ctx.save();
    ctx.fillStyle = 'rgba(244, 152, 184, 0.62)';
    const sideSpots = [0.28, 0.52, 0.74];
    for (const frac of sideSpots) {
      ctx.beginPath();
      ctx.ellipse(insets.left * 0.48, height * frac, petalR * 0.34, petalR * 0.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(width - insets.right * 0.48, height * frac, petalR * 0.34, petalR * 0.2, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (recipe.frameId === 'starry_midnight') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.34);
    ctx.save();
    ctx.strokeStyle = 'rgba(243, 207, 122, 0.52)';
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    const starR = Math.max(8, Math.min(insets.left, insets.top) * 0.42);
    drawFourPointStar(ctx, insets.left * 0.54, insets.top * 0.54, starR, '#F7DC94');
    drawFourPointStar(ctx, width - insets.right * 0.54, insets.top * 0.54, starR * 0.78, '#F7DC94');
    drawFourPointStar(ctx, insets.left * 0.54, height - insets.bottom * 0.5, starR * 0.78, '#F7DC94');
    drawFourPointStar(ctx, width - insets.right * 0.54, height - insets.bottom * 0.5, starR, '#F7DC94');
    // Subtle gold stardust dots along outer margin
    ctx.fillStyle = 'rgba(247, 220, 148, 0.75)';
    const dotR = Math.max(1.2, 2.2 * scale);
    for (const frac of [0.22, 0.42, 0.62, 0.8]) {
      ctx.beginPath();
      ctx.arc(insets.left * 0.52, height * frac, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width - insets.right * 0.52, height * frac, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (recipe.frameId === 'strawberry_polka') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.42);
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.strokeStyle = 'rgba(222, 92, 132, 0.65)';
    ctx.lineWidth = Math.max(1.2, 1.5 * scale);
    ctx.setLineDash([6 * scale, 4 * scale]);
    ctx.strokeRect(m + 4 * scale, m + 4 * scale, width - (m + 4 * scale) * 2, height - (m + 4 * scale) * 2);
    ctx.setLineDash([]);
    ctx.restore();
  } else if (recipe.frameId === 'matcha_grid') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.4);
    ctx.save();
    ctx.strokeStyle = '#6A9459';
    ctx.lineWidth = Math.max(1.4, 2 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    // Corner botanical dots
    ctx.fillStyle = '#6A9459';
    const r = Math.max(2.5, 4 * scale);
    for (const [cx, cy] of [
      [m, m],
      [width - m, m],
      [m, height - m],
      [width - m, height - m],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (recipe.frameId === 'dreamy_cloud') {
    const drawMiniCloud = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = 'rgba(124, 182, 232, 0.55)';
      ctx.lineWidth = Math.max(1, 1.3 * scale);
      ctx.beginPath();
      ctx.arc(cx - r * 0.65, cy + r * 0.15, r * 0.55, 0, Math.PI * 2);
      ctx.arc(cx, cy - r * 0.12, r * 0.72, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.68, cy + r * 0.15, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    const r = Math.max(7, Math.min(insets.left, insets.top) * 0.42);
    drawMiniCloud(insets.left * 0.58, insets.top * 0.55, r);
    drawMiniCloud(width - insets.right * 0.58, insets.top * 0.55, r * 0.9);
    drawMiniCloud(insets.left * 0.58, height - insets.bottom * 0.52, r * 0.9);
    drawMiniCloud(width - insets.right * 0.58, height - insets.bottom * 0.52, r);
    drawFourPointStar(ctx, width * 0.5, insets.top * 0.48, r * 0.68, '#FFFFFF', '#7CB6E8');
  } else if (recipe.frameId === 'prism_foil') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.38);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = Math.max(1.8, 2.6 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.strokeStyle = 'rgba(164, 128, 224, 0.45)';
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.strokeRect(m + 4 * scale, m + 4 * scale, width - (m + 4 * scale) * 2, height - (m + 4 * scale) * 2);
    const starR = Math.max(8, Math.min(insets.left, insets.top) * 0.42);
    drawFourPointStar(ctx, insets.left * 0.54, insets.top * 0.54, starR, '#FFFFFF', '#B292E6');
    drawFourPointStar(ctx, width - insets.right * 0.54, height - insets.bottom * 0.48, starR, '#FFFFFF', '#B292E6');
    ctx.restore();
  } else if (recipe.frameId === 'vintage_postcard') {
    const m = Math.max(12, Math.round(18 * scale));
    ctx.save();
    ctx.strokeStyle = 'rgba(43, 72, 114, 0.45)';
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.restore();
  } else if (recipe.frameId === 'velvet_burgundy') {
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.36);
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 195, 130, 0.72)';
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.strokeStyle = 'rgba(226, 195, 130, 0.34)';
    ctx.lineWidth = Math.max(1, 1.1 * scale);
    ctx.strokeRect(m + 5 * scale, m + 5 * scale, width - (m + 5 * scale) * 2, height - (m + 5 * scale) * 2);
    ctx.restore();
  } else if (
    recipe.frameId === 'classic_matte' ||
    recipe.frameId === 'blush_paper' ||
    recipe.frameId === 'sage_gallery' ||
    recipe.frameId === 'darkroom_obsidian'
  ) {
    // Crisp museum fillet rule along the outer mount for genuine gallery-print finish
    const m = Math.max(6, Math.min(insets.left, insets.top) * 0.35);
    ctx.save();
    ctx.strokeStyle = frame.accentHex;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
    ctx.restore();
  }

  // Optional caption / signature line in bottom border for frames that support captions
  if (frame.supportsCaption && insets.bottom >= 24 * scale) {
    const caption = recipe.frameCaption.trim();
    const label = caption || `DUETBOOTH · ${layoutName.toUpperCase()}`;
    ctx.save();
    ctx.fillStyle = frame.textHex;
    ctx.globalAlpha = caption ? 0.92 : 0.72;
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
  private frameAssetCache = new FrameAssetCache(10);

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
    drawFrameBackground(sheetCtx, baseWidth, baseHeight, recipe);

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

      let renderedSanrioPhotocard = false;

      if (decoded && (decoded.localImage || decoded.remoteImage) && slotWorkCtx) {
        const wantsSanrioFrame =
          Boolean(recipe.boothFrameId && recipe.boothFrameId !== 'none') &&
          !session.sourceHasBakedBoothFrame;
        const sanrioLayout = wantsSanrioFrame
          ? await resolveSanrioFramedSlotLayout(
              recipe.boothFrameId,
              dx,
              dy,
              dw,
              dh,
              this.frameAssetCache
            )
          : null;

        const targetX = sanrioLayout ? sanrioLayout.photoRect.dx : dx;
        const targetY = sanrioLayout ? sanrioLayout.photoRect.dy : dy;
        const targetW = sanrioLayout ? sanrioLayout.photoRect.dw : dw;
        const targetH = sanrioLayout ? sanrioLayout.photoRect.dh : dh;

        slotWorkCanvas.width = targetW;
        slotWorkCanvas.height = targetH;
        slotWorkCtx.clearRect(0, 0, targetW, targetH);

        if (decoded.localImage && decoded.remoteImage) {
          const localAspect =
            (decoded.localImage.naturalWidth || decoded.localImage.width || 16) /
            Math.max(1, decoded.localImage.naturalHeight || decoded.localImage.height || 9);
          const remoteAspect =
            (decoded.remoteImage.naturalWidth || decoded.remoteImage.width || 16) /
            Math.max(1, decoded.remoteImage.naturalHeight || decoded.remoteImage.height || 9);
          const splitDir = resolveDualSlotSplit(targetW, targetH, localAspect, remoteAspect, 'auto');
          if (splitDir === 'stacked') {
            const halfH = Math.floor(targetH / 2);
            drawCroppedRotatedCover(slotWorkCtx, decoded.localImage, 0, 0, targetW, halfH, slotCrop);
            drawCroppedRotatedCover(
              slotWorkCtx,
              decoded.remoteImage,
              0,
              halfH,
              targetW,
              targetH - halfH,
              slotCrop
            );
            slotWorkCtx.fillStyle = frame.backgroundHex;
            slotWorkCtx.fillRect(0, halfH - 1, targetW, 2);
          } else {
            const halfW = Math.floor(targetW / 2);
            drawCroppedRotatedCover(slotWorkCtx, decoded.localImage, 0, 0, halfW, targetH, slotCrop);
            drawCroppedRotatedCover(
              slotWorkCtx,
              decoded.remoteImage,
              halfW,
              0,
              targetW - halfW,
              targetH,
              slotCrop
            );
            // Crisp 2px center seam between dual participants
            slotWorkCtx.fillStyle = frame.backgroundHex;
            slotWorkCtx.fillRect(halfW - 1, 0, 2, targetH);
          }
        } else {
          const onlyImg = decoded.localImage ?? decoded.remoteImage!;
          drawCroppedRotatedCover(slotWorkCtx, onlyImg, 0, 0, targetW, targetH, slotCrop);
        }

        // Apply real deterministic 8-slider adjustments + 10-preset filter pipeline to slot pixels
        const imageData = slotWorkCtx.getImageData(0, 0, targetW, targetH);
        applyColorAndFilterPipeline(
          imageData.data,
          targetW,
          targetH,
          recipe.adjustments,
          recipe.filterId,
          recipe.filterIntensity
        );
        slotWorkCtx.putImageData(imageData, 0, 0);

        if (sanrioLayout) {
          const { frameRect, frame: sanrioDef, image, natW, natH } = sanrioLayout;
          const minCardSide = Math.min(frameRect.dw, frameRect.dh);

          // Soft photocard drop shadow so the aspect-true Sanrio card floats cleanly on any Output Border
          sheetCtx.save();
          sheetCtx.shadowColor = 'rgba(20, 18, 28, 0.14)';
          sheetCtx.shadowBlur = Math.max(4, Math.round(minCardSide * 0.028));
          sheetCtx.shadowOffsetX = 0;
          sheetCtx.shadowOffsetY = Math.max(2, Math.round(minCardSide * 0.01));
          // Crisp white backing for borderless doodle frames (e.g., Pochacco) so ink outlines stay legible on dark borders
          sheetCtx.fillStyle = sanrioDef.hasSolidOuterBorder ? sanrioDef.palette.stripBg : '#FFFFFF';
          sheetCtx.fillRect(targetX, targetY, targetW, targetH);
          sheetCtx.restore();

          // Draw filtered photo cleanly inside the calibrated inner aperture
          sheetCtx.drawImage(slotWorkCanvas, targetX, targetY);

          // Draw crisp, unstretched licensed Sanrio transparent-center PNG on top
          sheetCtx.save();
          sheetCtx.imageSmoothingEnabled = true;
          sheetCtx.imageSmoothingQuality = 'high';
          sheetCtx.drawImage(
            image,
            0,
            0,
            natW,
            natH,
            frameRect.dx,
            frameRect.dy,
            frameRect.dw,
            frameRect.dh
          );
          sheetCtx.restore();

          // Subtle crisp outer card rule for borderless doodle frames (Pochacco)
          if (!sanrioDef.hasSolidOuterBorder) {
            sheetCtx.save();
            sheetCtx.strokeStyle = sanrioDef.palette.stripBorder;
            sheetCtx.globalAlpha = 0.65;
            sheetCtx.lineWidth = Math.max(1.2, minCardSide * 0.005);
            sheetCtx.strokeRect(targetX, targetY, targetW, targetH);
            sheetCtx.restore();
          }

          renderedSanrioPhotocard = true;
        } else {
          sheetCtx.drawImage(slotWorkCanvas, dx, dy);

          // Fallback vector frame rendering if licensed image could not load
          if (wantsSanrioFrame) {
            await renderBoothFrameOnCanvas(
              sheetCtx,
              recipe.boothFrameId,
              dx,
              dy,
              dw,
              dh,
              this.frameAssetCache
            );
          }
        }
      } else {
        // Graceful empty slot placeholder when switching to a layout requiring more shots
        sheetCtx.fillStyle =
          recipe.frameId === 'darkroom_obsidian' ||
          recipe.frameId === 'film_sprocket' ||
          recipe.frameId === 'starry_midnight' ||
          recipe.frameId === 'velvet_burgundy'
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

      // Crisp inner hairline border around standard unframed photo slots
      if (!renderedSanrioPhotocard) {
        sheetCtx.strokeStyle = frame.slotBorderHex;
        sheetCtx.lineWidth = Math.max(1, baseWidth / 900);
        sheetCtx.strokeRect(dx + 0.5, dy + 0.5, dw - 1, dh - 1);
      }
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
    this.frameAssetCache.dispose();
  }
}

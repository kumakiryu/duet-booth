import {
  buildLivePreviewCssFilter,
  getEffectiveEnvironmentPalette,
  getSeasonalVariant,
  getStudioPropDefinition,
  getVirtualEnvironment,
} from './catalog.ts';
import type {
  StudioCaptionConfig,
  StudioPropPlacement,
  VirtualStudioConfig,
} from './types.ts';

export interface StudioStripTheme {
  readonly backgroundColor: string;
  readonly slotBackgroundColor: string;
  readonly borderColor: string;
  readonly inkColor: string;
  readonly footerSuffix: string;
}

/**
 * Pure helper for PhotoCompositionService: harmonizes photobooth strip backdrop, border,
 * and footer mark with the active Virtual Studio environment while preserving contrast.
 */
export function computeStudioStripTheme(
  config: VirtualStudioConfig | null | undefined,
  darkroomStyle: boolean,
  fallback: {
    backgroundColor: string;
    slotBackgroundColor: string;
    borderColor: string;
  }
): StudioStripTheme {
  if (!config || !config.enabled) {
    return {
      backgroundColor: darkroomStyle ? '#16181D' : fallback.backgroundColor,
      slotBackgroundColor: darkroomStyle ? '#1E2027' : fallback.slotBackgroundColor,
      borderColor: darkroomStyle ? '#2E313B' : fallback.borderColor,
      inkColor: darkroomStyle ? '#A1A1AA' : '#57534E',
      footerSuffix: '',
    };
  }

  const env = getVirtualEnvironment(config.environmentId);
  const palette = getEffectiveEnvironmentPalette(config.environmentId, config.seasonalVariant);
  const seasonLabel =
    env.id === 'seasonal_studio'
      ? ` · ${getSeasonalVariant(config.seasonalVariant).label}`
      : '';

  return {
    backgroundColor: palette.backdropA,
    slotBackgroundColor: palette.backdropB,
    borderColor: palette.border,
    inkColor: palette.frameInk,
    footerSuffix: ` · ${env.name.toUpperCase()}${seasonLabel.toUpperCase()}`,
  };
}

/**
 * Stable fingerprint used by PhotoboothCapturePanel to trigger strip recomposition
 * only when Virtual Studio environment/lighting/caption/props actually change.
 */
export function buildVirtualStudioFingerprint(config: VirtualStudioConfig | null | undefined): string {
  if (!config || !config.enabled) return 'vs:off';
  return JSON.stringify({
    e: config.environmentId,
    sv: config.seasonalVariant,
    l: config.lighting,
    p: config.props,
    c: config.caption,
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawFourPointSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(cx, cy + topCurveHeight);
  ctx.bezierCurveTo(cx, cy, cx - size / 2, cy, cx - size / 2, cy + topCurveHeight);
  ctx.bezierCurveTo(
    cx - size / 2,
    cy + (size + topCurveHeight) / 2,
    cx,
    cy + (size + topCurveHeight) * 0.72,
    cx,
    cy + size
  );
  ctx.bezierCurveTo(
    cx,
    cy + (size + topCurveHeight) * 0.72,
    cx + size / 2,
    cy + (size + topCurveHeight) / 2,
    cx + size / 2,
    cy + topCurveHeight
  );
  ctx.bezierCurveTo(cx + size / 2, cy, cx, cy, cx, cy + topCurveHeight);
  ctx.closePath();
}

/**
 * Draws one curated vector prop onto a 2D canvas, matching StudioPropArt SVG geometry
 * so live previews and final captured photos stay visually consistent.
 */
export function drawStudioPropCanvas(
  ctx: CanvasRenderingContext2D,
  placement: StudioPropPlacement,
  canvasWidth: number,
  canvasHeight: number,
  seasonalAccent?: string
) {
  const def = getStudioPropDefinition(placement.propId);
  const cx = (placement.x / 100) * canvasWidth;
  const cy = (placement.y / 100) * canvasHeight;
  const baseSize = Math.min(canvasWidth, canvasHeight) * 0.16 * placement.scale;
  const half = baseSize / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((placement.rotation * Math.PI) / 180);
  ctx.globalAlpha = Math.max(0.2, Math.min(1, placement.opacity));

  switch (placement.propId) {
    case 'floating_hearts': {
      ctx.fillStyle = '#FB7185';
      drawHeart(ctx, -half * 0.25, -half * 0.45, baseSize * 0.52);
      ctx.fill();
      ctx.fillStyle = '#FDA4AF';
      drawHeart(ctx, half * 0.34, -half * 0.1, baseSize * 0.36);
      ctx.fill();
      ctx.fillStyle = '#FFE4E6';
      drawHeart(ctx, -half * 0.05, half * 0.12, baseSize * 0.26);
      ctx.fill();
      break;
    }
    case 'star_cluster': {
      ctx.fillStyle = '#FBBF24';
      drawFivePointStar(ctx, -half * 0.18, -half * 0.12, baseSize * 0.28, baseSize * 0.12);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      drawFivePointStar(ctx, half * 0.38, -half * 0.32, baseSize * 0.17, baseSize * 0.075);
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      drawFivePointStar(ctx, half * 0.24, half * 0.32, baseSize * 0.14, baseSize * 0.06);
      ctx.fill();
      break;
    }
    case 'sparkle_burst': {
      ctx.fillStyle = '#FEF08A';
      drawFourPointSparkle(ctx, 0, 0, baseSize * 0.42);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      drawFourPointSparkle(ctx, half * 0.56, -half * 0.46, baseSize * 0.2);
      ctx.fill();
      drawFourPointSparkle(ctx, -half * 0.54, half * 0.42, baseSize * 0.16);
      ctx.fill();
      break;
    }
    case 'film_sprockets': {
      const stripW = baseSize * 1.15;
      const stripH = baseSize * 0.42;
      ctx.fillStyle = 'rgba(20, 18, 17, 0.85)';
      drawRoundedRectPath(ctx, -stripW / 2, -stripH / 2, stripW, stripH, baseSize * 0.05);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 240, 232, 0.55)';
      ctx.lineWidth = Math.max(1.5, baseSize * 0.02);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 250, 240, 0.9)';
      const holeCount = 6;
      const holeW = stripW / (holeCount * 2);
      const holeH = stripH * 0.26;
      for (let i = 0; i < holeCount; i += 1) {
        const hx = -stripW / 2 + holeW * 0.5 + i * holeW * 2;
        ctx.fillRect(hx, -stripH * 0.36, holeW, holeH);
        ctx.fillRect(hx, stripH * 0.1, holeW, holeH);
      }
      break;
    }
    case 'seasonal_blossom': {
      const petalColor = seasonalAccent ?? def.accentColor;
      ctx.fillStyle = petalColor;
      for (let i = 0; i < 5; i += 1) {
        const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, -baseSize * 0.24, baseSize * 0.15, baseSize * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(0, 0, baseSize * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'neon_ring': {
      ctx.shadowColor = '#22D3EE';
      ctx.shadowBlur = baseSize * 0.18;
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = Math.max(2.5, baseSize * 0.055);
      ctx.beginPath();
      ctx.ellipse(0, 0, half * 0.85, half * 0.44, -0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowColor = '#EC4899';
      ctx.strokeStyle = '#F472B6';
      ctx.lineWidth = Math.max(1.5, baseSize * 0.025);
      ctx.beginPath();
      ctx.ellipse(0, 0, half * 0.72, half * 0.34, -0.18, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'neon_bolt': {
      ctx.shadowColor = '#E879F9';
      ctx.shadowBlur = baseSize * 0.16;
      ctx.fillStyle = '#F0ABFC';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.5, baseSize * 0.025);
      ctx.beginPath();
      ctx.moveTo(baseSize * 0.08, -half * 0.85);
      ctx.lineTo(-half * 0.46, baseSize * 0.05);
      ctx.lineTo(-baseSize * 0.02, baseSize * 0.05);
      ctx.lineTo(-baseSize * 0.14, half * 0.85);
      ctx.lineTo(half * 0.48, -baseSize * 0.06);
      ctx.lineTo(baseSize * 0.04, -baseSize * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'camera_rec_hud': {
      const boxW = baseSize * 1.15;
      const boxH = baseSize * 0.44;
      ctx.fillStyle = 'rgba(15, 17, 22, 0.74)';
      drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, baseSize * 0.08);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = Math.max(1.2, baseSize * 0.018);
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(-boxW * 0.3, 0, baseSize * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(11, Math.round(baseSize * 0.22))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('REC', -boxW * 0.14, 1);
      break;
    }
    case 'focus_reticle': {
      const r = half * 0.82;
      const leg = r * 0.42;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = Math.max(2, baseSize * 0.032);
      ctx.lineCap = 'square';
      const corners: Array<[number, number, number, number]> = [
        [-r, -r, 1, 1],
        [r, -r, -1, 1],
        [-r, r, 1, -1],
        [r, r, -1, -1],
      ];
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * leg);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * leg, y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-baseSize * 0.1, 0);
      ctx.lineTo(baseSize * 0.1, 0);
      ctx.moveTo(0, -baseSize * 0.1);
      ctx.lineTo(0, baseSize * 0.1);
      ctx.stroke();
      break;
    }
    case 'polaroid_tape': {
      const tapeW = baseSize * 1.15;
      const tapeH = baseSize * 0.34;
      ctx.fillStyle = 'rgba(247, 224, 192, 0.82)';
      ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
      ctx.strokeStyle = 'rgba(180, 142, 102, 0.45)';
      ctx.lineWidth = Math.max(1, baseSize * 0.015);
      ctx.strokeRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
      break;
    }
    case 'rainbow_prism': {
      const grad = ctx.createLinearGradient(-half, -half * 0.5, half, half * 0.5);
      grad.addColorStop(0, 'rgba(244, 114, 182, 0.55)');
      grad.addColorStop(0.35, 'rgba(251, 191, 36, 0.52)');
      grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.55)');
      grad.addColorStop(1, 'rgba(192, 132, 252, 0.55)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, half * 0.96, half * 0.32, -0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'vintage_stamp': {
      const stampW = baseSize * 1.24;
      const stampH = baseSize * 0.46;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
      ctx.lineWidth = Math.max(2, baseSize * 0.028);
      drawRoundedRectPath(ctx, -stampW / 2, -stampH / 2, stampW, stampH, baseSize * 0.06);
      ctx.stroke();
      ctx.fillStyle = 'rgba(24, 20, 17, 0.58)';
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 ${Math.max(10, Math.round(baseSize * 0.17))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DUET STUDIO', 0, 1);
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws environment-specific optical atmosphere, rim lighting, subtle framing, and vignette
 * onto a 2D canvas without obscuring the subject in the center of the camera frame.
 */
export function renderEnvironmentFrameCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: VirtualStudioConfig
) {
  const env = getVirtualEnvironment(config.environmentId);
  const palette = getEffectiveEnvironmentPalette(config.environmentId, config.seasonalVariant);
  const envScale = Math.max(0, Math.min(1, config.lighting.environmentIntensity / 100));
  const glowScale = Math.max(0, Math.min(1, config.lighting.ambientGlow / 100));
  const vignetteScale = Math.max(0, Math.min(1, config.lighting.vignette / 100));
  const softScale = Math.max(0, Math.min(1, config.lighting.softEffect / 100));

  // 1. Directional dual-corner ambient glow wash (screen / soft blend feel)
  if (glowScale > 0.02 && envScale > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, glowScale * envScale * 0.95);
    const radius = Math.max(width, height) * 0.72;

    const gradA = ctx.createRadialGradient(
      width * 0.08,
      height * 0.1,
      0,
      width * 0.08,
      height * 0.1,
      radius
    );
    gradA.addColorStop(0, palette.glowPrimary);
    gradA.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradA;
    ctx.fillRect(0, 0, width, height);

    const gradB = ctx.createRadialGradient(
      width * 0.92,
      height * 0.88,
      0,
      width * 0.92,
      height * 0.88,
      radius
    );
    gradB.addColorStop(0, palette.glowSecondary);
    gradB.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradB;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 2. Subtle warmth / cool tint wash over highlights
  if (Math.abs(config.lighting.warmth) > 2 || Math.abs(config.lighting.colorTint) > 2) {
    ctx.save();
    const warmStrength = config.lighting.warmth / 50;
    if (warmStrength > 0) {
      ctx.fillStyle = `rgba(255, 178, 96, ${(warmStrength * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    } else if (warmStrength < 0) {
      ctx.fillStyle = `rgba(96, 175, 255, ${(Math.abs(warmStrength) * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }
    const tintStrength = config.lighting.colorTint / 50;
    if (tintStrength > 0) {
      ctx.fillStyle = `rgba(244, 114, 182, ${(tintStrength * 0.1).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    } else if (tintStrength < 0) {
      ctx.fillStyle = `rgba(139, 92, 246, ${(Math.abs(tintStrength) * 0.1).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  // 3. Soft dreamy pearl diffusion halo
  if (softScale > 0.15) {
    ctx.save();
    const softGrad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.25,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.78
    );
    softGrad.addColorStop(0, `rgba(255, 255, 255, ${(softScale * 0.09).toFixed(3)})`);
    softGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = softGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 4. Environment-specific subtle edge framing
  if (envScale > 0.05) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.95, 0.35 + envScale * 0.6);
    const pad = Math.round(Math.min(width, height) * 0.028);

    if (env.frameStyle === 'neon_rim') {
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.006));
      ctx.shadowColor = palette.accent;
      ctx.shadowBlur = 18;
      drawRoundedRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 16);
      ctx.stroke();
    } else if (env.frameStyle === 'film_gate') {
      const bandH = Math.max(10, Math.round(height * 0.035));
      ctx.fillStyle = 'rgba(18, 15, 13, 0.65)';
      ctx.fillRect(0, 0, width, bandH);
      ctx.fillRect(0, height - bandH, width, bandH);
      ctx.fillStyle = 'rgba(246, 232, 213, 0.72)';
      const notchCount = 12;
      const notchW = width / (notchCount * 2.1);
      for (let i = 0; i < notchCount; i += 1) {
        const nx = (i + 0.5) * (width / notchCount) - notchW / 2;
        ctx.fillRect(nx, bandH * 0.25, notchW, bandH * 0.5);
        ctx.fillRect(nx, height - bandH * 0.75, notchW, bandH * 0.5);
      }
    } else if (env.frameStyle === 'arcade_crt') {
      ctx.fillStyle = 'rgba(14, 18, 38, 0.18)';
      const step = Math.max(4, Math.round(height / 90));
      for (let y = 0; y < height; y += step * 2) {
        ctx.fillRect(0, y, width, 1.5);
      }
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.0045));
      const cornerLen = Math.round(Math.min(width, height) * 0.075);
      const corners: Array<[number, number, number, number]> = [
        [pad, pad, 1, 1],
        [width - pad, pad, -1, 1],
        [pad, height - pad, 1, -1],
        [width - pad, height - pad, -1, -1],
      ];
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * cornerLen);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * cornerLen, y);
        ctx.stroke();
      }
    } else if (env.frameStyle === 'editorial_hairline') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = Math.max(1.5, Math.round(Math.min(width, height) * 0.0025));
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
    } else {
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = Math.min(0.65, envScale * 0.55);
      ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.004));
      drawRoundedRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Vignette edge falloff
  if (vignetteScale > 0.02) {
    ctx.save();
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.34,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(10, 10, 14, ${(vignetteScale * 0.62).toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

/**
 * Renders the optional user-provided plain-text decorative caption onto the captured canvas.
 * Safe text-only Canvas fillText (no HTML parsing or script execution).
 */
export function renderStudioCaptionCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  caption: StudioCaptionConfig,
  accentColor: string
) {
  const text = caption.text.trim();
  if (!text) return;

  ctx.save();
  const fontSize = Math.max(16, Math.round(Math.min(width, height) * 0.042));
  const y = caption.position === 'top' ? Math.round(height * 0.095) : Math.round(height * 0.905);

  if (caption.style === 'neon') {
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.shadowColor = accentColor;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#FFFFFF';
  } else if (caption.style === 'film') {
    ctx.font = `600 ${Math.round(fontSize * 0.86)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#FDE68A';
  } else if (caption.style === 'handwritten') {
    ctx.font = `italic 600 ${Math.round(fontSize * 1.08)}px Georgia, serif`;
    ctx.fillStyle = '#FFFFFF';
  } else {
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#FFFFFF';
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const metrics = ctx.measureText(text);
  const pillPadX = Math.round(fontSize * 0.72);
  const pillPadY = Math.round(fontSize * 0.36);
  const boxW = Math.min(width * 0.88, metrics.width + pillPadX * 2);
  const boxH = fontSize + pillPadY * 2;

  ctx.save();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(15, 17, 22, 0.56)';
  drawRoundedRectPath(ctx, width / 2 - boxW / 2, y - boxH / 2, boxW, boxH, boxH / 2);
  ctx.fill();
  ctx.restore();

  ctx.fillText(text, width / 2, y, width * 0.84);
  ctx.restore();
}

/**
 * Full unified Virtual Photo Studio rendering pass onto a target 2D canvas.
 * Bakes:
 *   1. Mirrored / aspect-correct camera video frame with lighting filter pass
 *   2. Environment ambient glow, warmth/tint wash, diffusion, edge framing, and vignette
 *   3. All placed curated vector props sorted strictly by zIndex
 *   4. Optional plain-text decorative caption
 */
export function renderVirtualStudioFrame(params: {
  ctx: CanvasRenderingContext2D;
  source: CanvasImageSource;
  width: number;
  height: number;
  mirrored: boolean;
  config: VirtualStudioConfig | null | undefined;
}) {
  const { ctx, source, width, height, mirrored, config } = params;
  const active = Boolean(config && config.enabled);

  // Pass 1: Video frame with lighting & environment CSS filter parity
  ctx.save();
  if (active && config) {
    const cssFilter = buildLivePreviewCssFilter(config);
    if (cssFilter !== 'none' && 'filter' in ctx) {
      ctx.filter = cssFilter;
    }
  }
  if (mirrored) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, width, height);
  ctx.restore();

  if (!active || !config) {
    return;
  }

  // Pass 2: Optical atmosphere, rim lighting, edge framing & vignette
  renderEnvironmentFrameCanvas(ctx, width, height, config);

  // Pass 3: Curated props in deterministic zIndex order
  const palette = getEffectiveEnvironmentPalette(config.environmentId, config.seasonalVariant);
  const sortedProps = [...config.props].sort((a, b) => a.zIndex - b.zIndex);
  for (const prop of sortedProps) {
    drawStudioPropCanvas(ctx, prop, width, height, palette.accent);
  }

  // Pass 4: Optional plain-text decorative caption
  if (config.caption.text.trim()) {
    renderStudioCaptionCanvas(ctx, width, height, config.caption, palette.accent);
  }
}

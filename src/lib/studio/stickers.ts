import type { DateStampFormat, StudioFontFamily, VectorStickerId } from './types';

export interface StickerCatalogItem {
  id: string;
  category: 'studio' | 'sparks' | 'tape' | 'emoji';
  label: string;
  emoji?: string;
  vectorId?: VectorStickerId;
}

export const STICKER_CATEGORIES: readonly { id: StickerCatalogItem['category']; label: string }[] = [
  { id: 'studio', label: 'Studio & Film' },
  { id: 'sparks', label: 'Sparks & Shapes' },
  { id: 'tape', label: 'Tape & Stamps' },
  { id: 'emoji', label: 'Mood & Emoji' },
] as const;

export const STICKER_CATALOG: readonly StickerCatalogItem[] = [
  // Original vector artwork stickers (rendered via Canvas 2D primitives — zero unlicensed assets)
  { id: 'vec-shutter-badge', category: 'studio', label: 'Shutter Mark', vectorId: 'shutter_badge' },
  { id: 'vec-film-frame', category: 'studio', label: '35mm Badge', vectorId: 'film_frame' },
  { id: 'vec-rec-dot', category: 'studio', label: 'Live REC', vectorId: 'rec_dot' },
  { id: 'vec-duet-spark', category: 'studio', label: 'Duet Spark', vectorId: 'duet_spark' },

  { id: 'vec-four-star', category: 'sparks', label: 'Four-Point Star', vectorId: 'four_point_star' },
  { id: 'vec-burst-sun', category: 'sparks', label: 'Studio Sun', vectorId: 'burst_sun' },
  { id: 'vec-heart-outline', category: 'sparks', label: 'Ink Heart', vectorId: 'heart_outline' },
  { id: 'vec-double-ring', category: 'sparks', label: 'Double Ring', vectorId: 'double_ring' },

  { id: 'vec-washi-warm', category: 'tape', label: 'Warm Tape', vectorId: 'washi_tape_warm' },
  { id: 'vec-washi-sage', category: 'tape', label: 'Sage Tape', vectorId: 'washi_tape_sage' },
  { id: 'vec-verified-moment', category: 'tape', label: 'Moment Stamp', vectorId: 'verified_moment' },
  { id: 'vec-corner-bracket', category: 'tape', label: 'Viewfinder', vectorId: 'corner_bracket' },

  // Curated Unicode emoji stickers
  { id: 'emoji-sparkles', category: 'emoji', label: 'Sparkles', emoji: '✨' },
  { id: 'emoji-camera', category: 'emoji', label: 'Camera', emoji: '📸' },
  { id: 'emoji-film', category: 'emoji', label: 'Film Strip', emoji: '🎞️' },
  { id: 'emoji-heart', category: 'emoji', label: 'White Heart', emoji: '🤍' },
  { id: 'emoji-fire', category: 'emoji', label: 'Fire', emoji: '🔥' },
  { id: 'emoji-moon', category: 'emoji', label: 'Crescent Moon', emoji: '🌙' },
  { id: 'emoji-sun', category: 'emoji', label: 'Sun', emoji: '☀️' },
  { id: 'emoji-ribbon', category: 'emoji', label: 'Ribbon', emoji: '🎀' },
  { id: 'emoji-hands', category: 'emoji', label: 'Heart Hands', emoji: '🫶' },
  { id: 'emoji-cheers', category: 'emoji', label: 'Cheers', emoji: '🥂' },
  { id: 'emoji-leaf', category: 'emoji', label: 'Botanical', emoji: '🌿' },
  { id: 'emoji-dizzy', category: 'emoji', label: 'Shooting Star', emoji: '💫' },
  { id: 'emoji-disco', category: 'emoji', label: 'Disco Ball', emoji: '🪩' },
  { id: 'emoji-cherry', category: 'emoji', label: 'Cherries', emoji: '🍒' },
  { id: 'emoji-bolt', category: 'emoji', label: 'Spark Bolt', emoji: '⚡' },
  { id: 'emoji-music', category: 'emoji', label: 'Music Notes', emoji: '🎵' },
] as const;

export interface StudioFontDefinition {
  id: StudioFontFamily;
  label: string;
  cssFamily: string;
  weight: string;
}

export const STUDIO_FONTS: readonly StudioFontDefinition[] = [
  {
    id: 'outfit',
    label: 'Outfit Display',
    cssFamily: '"Outfit", system-ui, sans-serif',
    weight: '600',
  },
  {
    id: 'jakarta',
    label: 'Plus Jakarta',
    cssFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    weight: '600',
  },
  {
    id: 'mono',
    label: 'JetBrains Mono',
    cssFamily: '"JetBrains Mono", ui-monospace, monospace',
    weight: '600',
  },
  {
    id: 'serif',
    label: 'Editorial Serif',
    cssFamily: 'Georgia, "Times New Roman", serif',
    weight: '600',
  },
] as const;

export function getStudioFont(id: StudioFontFamily): StudioFontDefinition {
  return STUDIO_FONTS.find((f) => f.id === id) ?? STUDIO_FONTS[0];
}

export const TEXT_COLOR_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Studio Ink', hex: '#1A191B' },
  { label: 'Paper White', hex: '#FAF8F4' },
  { label: 'Shutter Coral', hex: '#E0533C' },
  { label: 'Quartz Amber', hex: '#F39C38' },
  { label: 'Cobalt Blue', hex: '#2E63C6' },
  { label: 'Sage Green', hex: '#2E7D5B' },
  { label: 'Rose Blush', hex: '#D45B7A' },
  { label: 'Warm Gold', hex: '#C89B3C' },
] as const;

export interface DateStampFormatOption {
  id: DateStampFormat;
  label: string;
  example: string;
}

export const DATE_STAMP_FORMATS: readonly DateStampFormatOption[] = [
  { id: 'film_quartz', label: '35mm Quartz', example: "'26 11 27" },
  { id: 'mmm_dd_yyyy', label: 'Editorial', example: 'NOV 27, 2026' },
  { id: 'yyyy_dot_mm_dd', label: 'Numeric Dot', example: '2026.11.27' },
  { id: 'dd_slash_mm_yyyy', label: 'Day / Month', example: '27/11/2026' },
  { id: 'iso_time', label: 'Timestamp', example: '2026-11-27 · 14:30' },
] as const;

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateStamp(isoOrDate: string | Date, format: DateStampFormat): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  const yyyy = safe.getFullYear();
  const yy = String(yyyy).slice(-2);
  const mm = pad2(safe.getMonth() + 1);
  const dd = pad2(safe.getDate());
  const hh = pad2(safe.getHours());
  const min = pad2(safe.getMinutes());

  switch (format) {
    case 'film_quartz':
      return `'${yy} ${mm} ${dd}`;
    case 'mmm_dd_yyyy':
      return `${MONTHS_SHORT[safe.getMonth()]} ${dd}, ${yyyy}`;
    case 'yyyy_dot_mm_dd':
      return `${yyyy}.${mm}.${dd}`;
    case 'dd_slash_mm_yyyy':
      return `${dd}/${mm}/${yyyy}`;
    case 'iso_time':
      return `${yyyy}-${mm}-${dd} · ${hh}:${min}`;
  }
}

/**
 * Draws an original built-in vector sticker centered at (0, 0) within a [-50..50] local box.
 * Used identically by both preview and export canvases (plus crisp SVG thumbnails).
 */
export function drawVectorStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  vectorId: VectorStickerId
): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (vectorId) {
    case 'shutter_badge': {
      ctx.fillStyle = '#E0533C';
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FAF8F4';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a + 0.55) * 26, Math.sin(a + 0.55) * 26);
        ctx.stroke();
      }
      ctx.fillStyle = '#FAF8F4';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'film_frame': {
      ctx.fillStyle = '#151418';
      ctx.beginPath();
      ctx.roundRect(-46, -24, 92, 48, 8);
      ctx.fill();
      ctx.strokeStyle = '#F39C38';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#F39C38';
      for (let i = -34; i <= 34; i += 17) {
        ctx.fillRect(i - 4, -20, 8, 5);
        ctx.fillRect(i - 4, 15, 8, 5);
      }
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FAF8F4';
      ctx.fillText('35MM', 0, 1);
      break;
    }

    case 'rec_dot': {
      ctx.fillStyle = 'rgba(18, 17, 20, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-44, -18, 88, 36, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(-22, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('REC', -8, 1);
      break;
    }

    case 'duet_spark': {
      ctx.fillStyle = '#FAF8F4';
      ctx.strokeStyle = '#1A191B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-46, -20, 92, 40, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0533C';
      ctx.beginPath();
      ctx.arc(-28, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1A191B';
      ctx.font = '700 15px "Outfit", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('DUET', -14, 1);
      break;
    }

    case 'four_point_star': {
      ctx.fillStyle = '#F6C75B';
      ctx.strokeStyle = '#1A191B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.quadraticCurveTo(6, -6, 44, 0);
      ctx.quadraticCurveTo(6, 6, 0, 44);
      ctx.quadraticCurveTo(-6, 6, -44, 0);
      ctx.quadraticCurveTo(-6, -6, 0, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'burst_sun': {
      ctx.strokeStyle = '#F39C38';
      ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
        ctx.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
        ctx.stroke();
      }
      ctx.fillStyle = '#FBD277';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'heart_outline': {
      ctx.fillStyle = 'rgba(224, 83, 60, 0.92)';
      ctx.strokeStyle = '#FAF8F4';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.bezierCurveTo(-48, 4, -46, -34, -18, -34);
      ctx.bezierCurveTo(-6, -34, 0, -22, 0, -16);
      ctx.bezierCurveTo(0, -22, 6, -34, 18, -34);
      ctx.bezierCurveTo(46, -34, 48, 4, 0, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'double_ring': {
      ctx.strokeStyle = '#FAF8F4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-14, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#E0533C';
      ctx.beginPath();
      ctx.arc(14, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'washi_tape_warm': {
      ctx.fillStyle = 'rgba(237, 198, 152, 0.86)';
      ctx.strokeStyle = 'rgba(180, 126, 74, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-48, -14);
      ctx.lineTo(48, -14);
      ctx.lineTo(43, -4);
      ctx.lineTo(48, 5);
      ctx.lineTo(44, 14);
      ctx.lineTo(-48, 14);
      ctx.lineTo(-43, 4);
      ctx.lineTo(-48, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'washi_tape_sage': {
      ctx.fillStyle = 'rgba(167, 199, 174, 0.86)';
      ctx.strokeStyle = 'rgba(84, 122, 92, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-48, -14);
      ctx.lineTo(48, -14);
      ctx.lineTo(44, -4);
      ctx.lineTo(48, 5);
      ctx.lineTo(43, 14);
      ctx.lineTo(-48, 14);
      ctx.lineTo(-44, 4);
      ctx.lineTo(-48, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'verified_moment': {
      ctx.strokeStyle = '#E0533C';
      ctx.fillStyle = 'rgba(250, 248, 244, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#E0533C';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CAPTURED', 0, -6);
      ctx.fillText('TOGETHER', 0, 9);
      break;
    }

    case 'corner_bracket': {
      ctx.strokeStyle = '#FAF8F4';
      ctx.lineWidth = 4;
      const b = 34;
      const l = 14;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(-b, -b + l);
      ctx.lineTo(-b, -b);
      ctx.lineTo(-b + l, -b);
      // Top-right
      ctx.moveTo(b - l, -b);
      ctx.lineTo(b, -b);
      ctx.lineTo(b, -b + l);
      // Bottom-left
      ctx.moveTo(-b, b - l);
      ctx.lineTo(-b, b);
      ctx.lineTo(-b + l, b);
      // Bottom-right
      ctx.moveTo(b - l, b);
      ctx.lineTo(b, b);
      ctx.lineTo(b, b - l);
      ctx.stroke();
      // Center crosshair
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

import type { DateStampFormat, StudioFontFamily, VectorStickerId } from './types';

export interface StickerCatalogItem {
  id: string;
  category: 'cute' | 'studio' | 'sparks' | 'tape' | 'emoji';
  label: string;
  emoji?: string;
  vectorId?: VectorStickerId;
}

export const STICKER_CATEGORIES: readonly { id: StickerCatalogItem['category']; label: string }[] = [
  { id: 'cute', label: 'Cute & Ribbons' },
  { id: 'studio', label: 'Studio & Film' },
  { id: 'sparks', label: 'Sparks & Shapes' },
  { id: 'tape', label: 'Tape & Stamps' },
  { id: 'emoji', label: 'Mood & Emoji' },
] as const;

export const STICKER_CATALOG: readonly StickerCatalogItem[] = [
  // Cute & Ribbons — original Canvas 2D kawaii & purikura vector artwork
  { id: 'vec-ribbon-bow', category: 'cute', label: 'Satin Bow', vectorId: 'ribbon_bow' },
  { id: 'vec-puffy-cloud', category: 'cute', label: 'Puffy Cloud', vectorId: 'puffy_cloud' },
  { id: 'vec-daisy-blossom', category: 'cute', label: 'Daisy Flower', vectorId: 'daisy_blossom' },
  { id: 'vec-sweet-strawberry', category: 'cute', label: 'Strawberry', vectorId: 'sweet_strawberry' },
  { id: 'vec-pastel-butterfly', category: 'cute', label: 'Butterfly', vectorId: 'pastel_butterfly' },
  { id: 'vec-pixel-heart', category: 'cute', label: 'Pixel Heart', vectorId: 'pixel_heart' },
  { id: 'vec-sparkle-crown', category: 'cute', label: 'Mini Crown', vectorId: 'sparkle_crown' },
  { id: 'vec-happy-smiley', category: 'cute', label: 'Retro Smiley', vectorId: 'happy_smiley' },
  { id: 'vec-paw-stamp', category: 'cute', label: 'Cute Paw', vectorId: 'paw_stamp' },
  { id: 'vec-cherry-pair', category: 'cute', label: 'Twin Cherries', vectorId: 'cherry_pair' },

  // Studio & Film vector stickers
  { id: 'vec-shutter-badge', category: 'studio', label: 'Shutter Mark', vectorId: 'shutter_badge' },
  { id: 'vec-film-frame', category: 'studio', label: '35mm Badge', vectorId: 'film_frame' },
  { id: 'vec-rec-dot', category: 'studio', label: 'Live REC', vectorId: 'rec_dot' },
  { id: 'vec-duet-spark', category: 'studio', label: 'Duet Spark', vectorId: 'duet_spark' },
  { id: 'vec-retro-camera', category: 'studio', label: 'Retro Camera', vectorId: 'retro_camera' },
  { id: 'vec-cinema-ticket', category: 'studio', label: 'Booth Ticket', vectorId: 'cinema_ticket' },

  // Sparks & Shapes vector stickers
  { id: 'vec-four-star', category: 'sparks', label: 'Four-Point Star', vectorId: 'four_point_star' },
  { id: 'vec-burst-sun', category: 'sparks', label: 'Studio Sun', vectorId: 'burst_sun' },
  { id: 'vec-heart-outline', category: 'sparks', label: 'Ink Heart', vectorId: 'heart_outline' },
  { id: 'vec-double-ring', category: 'sparks', label: 'Double Ring', vectorId: 'double_ring' },
  { id: 'vec-star-cluster', category: 'sparks', label: 'Star Cluster', vectorId: 'star_cluster' },
  { id: 'vec-glitter-halo', category: 'sparks', label: 'Glitter Halo', vectorId: 'glitter_halo' },

  // Tape & Stamps vector stickers
  { id: 'vec-washi-warm', category: 'tape', label: 'Warm Tape', vectorId: 'washi_tape_warm' },
  { id: 'vec-washi-sage', category: 'tape', label: 'Sage Tape', vectorId: 'washi_tape_sage' },
  { id: 'vec-washi-blush', category: 'tape', label: 'Blush Tape', vectorId: 'washi_tape_blush' },
  { id: 'vec-verified-moment', category: 'tape', label: 'Moment Stamp', vectorId: 'verified_moment' },
  { id: 'vec-corner-bracket', category: 'tape', label: 'Viewfinder', vectorId: 'corner_bracket' },
  { id: 'vec-scallop-seal', category: 'tape', label: 'Scallop Seal', vectorId: 'scallop_seal' },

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
  { id: 'emoji-butterfly', category: 'emoji', label: 'Butterfly', emoji: '🦋' },
  { id: 'emoji-strawberry', category: 'emoji', label: 'Strawberry', emoji: '🍓' },
  { id: 'emoji-cloud', category: 'emoji', label: 'Cloud', emoji: '☁️' },
  { id: 'emoji-crown', category: 'emoji', label: 'Crown', emoji: '👑' },
  { id: 'emoji-love-letter', category: 'emoji', label: 'Love Letter', emoji: '💌' },
  { id: 'emoji-teddy', category: 'emoji', label: 'Teddy Bear', emoji: '🧸' },
  { id: 'emoji-bubbles', category: 'emoji', label: 'Bubbles', emoji: '🫧' },
  { id: 'emoji-blossom', category: 'emoji', label: 'Cherry Blossom', emoji: '🌸' },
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

    case 'washi_tape_blush': {
      ctx.fillStyle = 'rgba(247, 179, 202, 0.88)';
      ctx.strokeStyle = 'rgba(216, 108, 146, 0.58)';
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
      // Subtle diagonal gingham accent stripes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let x = -34; x <= 34; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x - 6, -12);
        ctx.lineTo(x + 6, 12);
        ctx.stroke();
      }
      break;
    }

    case 'scallop_seal': {
      const petals = 14;
      ctx.fillStyle = '#FAF5E8';
      ctx.strokeStyle = '#C88E55';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= petals * 2; i++) {
        const a = (i * Math.PI) / petals;
        const r = i % 2 === 0 ? 41 : 35;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C88E55';
      ctx.font = '700 11px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SOUVENIR', 0, -5);
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('★ ★ ★', 0, 10);
      break;
    }

    case 'retro_camera': {
      ctx.fillStyle = '#FAF8F4';
      ctx.strokeStyle = '#1E1D21';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-42, -22, 84, 52, 10);
      ctx.fill();
      ctx.stroke();
      // Top viewfinder bump
      ctx.fillStyle = '#E0533C';
      ctx.beginPath();
      ctx.roundRect(-24, -32, 26, 12, 5);
      ctx.fill();
      ctx.stroke();
      // Lens
      ctx.fillStyle = '#2B2B33';
      ctx.beginPath();
      ctx.arc(4, 4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FAF8F4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(4, 4, 11, 0, Math.PI * 2);
      ctx.stroke();
      // Lens glint
      ctx.fillStyle = '#93C5FD';
      ctx.beginPath();
      ctx.arc(-1, -1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Flash dot
      ctx.fillStyle = '#F6C75B';
      ctx.beginPath();
      ctx.arc(-26, -10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cinema_ticket': {
      ctx.fillStyle = '#FDE7B2';
      ctx.strokeStyle = '#9E6225';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-46, -24, 92, 48, 7);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(20, -22);
      ctx.lineTo(20, 22);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#7A4315';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ADMIT 2', -13, -5);
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText('PHOTO BOOTH', -13, 10);
      ctx.fillText('★', 33, 1);
      break;
    }

    case 'star_cluster': {
      const drawTinyStar = (cx: number, cy: number, r: number, fill: string) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#2C2438';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.quadraticCurveTo(cx + r * 0.18, cy - r * 0.18, cx + r, cy);
        ctx.quadraticCurveTo(cx + r * 0.18, cy + r * 0.18, cx, cy + r);
        ctx.quadraticCurveTo(cx - r * 0.18, cy + r * 0.18, cx - r, cy);
        ctx.quadraticCurveTo(cx - r * 0.18, cy - r * 0.18, cx, cy - r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawTinyStar(-12, -8, 26, '#FFE082');
      drawTinyStar(22, 12, 18, '#F9A8D4');
      drawTinyStar(20, -22, 12, '#A5F3FC');
      break;
    }

    case 'glitter_halo': {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      for (const [sx, sy] of [[-34, -10], [32, -8], [0, -17], [18, 14]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'ribbon_bow': {
      ctx.fillStyle = '#F78EB4';
      ctx.strokeStyle = '#8C2D53';
      ctx.lineWidth = 3;
      // Left ribbon loop
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.bezierCurveTo(-44, -34, -48, 22, -6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Right ribbon loop
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.bezierCurveTo(44, -34, 48, 22, 6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ribbon tails
      ctx.beginPath();
      ctx.moveTo(-5, 6);
      ctx.lineTo(-24, 38);
      ctx.lineTo(-10, 32);
      ctx.lineTo(-2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5, 6);
      ctx.lineTo(24, 38);
      ctx.lineTo(10, 32);
      ctx.lineTo(2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Center knot
      ctx.fillStyle = '#FFB5D0';
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 20, 8);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'puffy_cloud': {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#7AAAD8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-22, 8, 16, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(-8, -8, 20, Math.PI, Math.PI * 1.9);
      ctx.arc(16, -4, 18, Math.PI * 1.15, Math.PI * 2.05);
      ctx.arc(24, 10, 14, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rosy cheeks & cute smile
      ctx.fillStyle = '#F9A8C9';
      ctx.beginPath();
      ctx.arc(-12, 10, 4, 0, Math.PI * 2);
      ctx.arc(14, 10, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(-7, 5, 2.3, 0, Math.PI * 2);
      ctx.arc(9, 5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1, 7, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }

    case 'daisy_blossom': {
      const petals = 8;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#D1A054';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / petals);
        ctx.beginPath();
        ctx.ellipse(0, -24, 11, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'sweet_strawberry': {
      ctx.fillStyle = '#F25C78';
      ctx.strokeStyle = '#8F243B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 38);
      ctx.bezierCurveTo(-34, 20, -34, -18, 0, -18);
      ctx.bezierCurveTo(34, -18, 34, 20, 0, 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Leafy crown
      ctx.fillStyle = '#68B96F';
      ctx.strokeStyle = '#2F6E37';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(-22, -26);
      ctx.lineTo(-8, -28);
      ctx.lineTo(0, -38);
      ctx.lineTo(8, -28);
      ctx.lineTo(22, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Seeds
      ctx.fillStyle = '#FDE68A';
      for (const [sx, sy] of [[-12, -2], [0, -4], [12, -2], [-8, 12], [8, 12], [0, 23]]) {
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'pastel_butterfly': {
      ctx.strokeStyle = '#6B4C9A';
      ctx.lineWidth = 2.6;
      // Upper wings
      ctx.fillStyle = '#D8B4FE';
      ctx.beginPath();
      ctx.ellipse(-20, -12, 22, 16, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(20, -12, 22, 16, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Lower wings
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.ellipse(-15, 14, 15, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(15, 14, 15, 12, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Body
      ctx.fillStyle = '#5B3E87';
      ctx.beginPath();
      ctx.roundRect(-4, -22, 8, 44, 4);
      ctx.fill();
      break;
    }

    case 'pixel_heart': {
      const u = 11;
      const grid = [
        [0, 1, 1, 0, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 0, 0],
        [0, 0, 0, 1, 0, 0, 0],
      ];
      const ox = -3.5 * u;
      const oy = -3 * u;
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 1.6;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]) {
            ctx.fillRect(ox + c * u, oy + r * u, u, u);
            ctx.strokeRect(ox + c * u, oy + r * u, u, u);
          }
        }
      }
      // Glossy pixel highlight
      ctx.fillStyle = '#FDA4AF';
      ctx.fillRect(ox + u, oy + u, u, u);
      break;
    }

    case 'sparkle_crown': {
      ctx.fillStyle = '#FCD34D';
      ctx.strokeStyle = '#925B0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-36, 22);
      ctx.lineTo(-40, -16);
      ctx.lineTo(-16, 4);
      ctx.lineTo(0, -26);
      ctx.lineTo(16, 4);
      ctx.lineTo(40, -16);
      ctx.lineTo(36, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Jewels
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(0, 10, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.arc(-18, 12, 3.8, 0, Math.PI * 2);
      ctx.arc(18, 12, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'happy_smiley': {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#1E1D21';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E1D21';
      ctx.beginPath();
      ctx.ellipse(-12, -9, 4.2, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(12, -9, 4.2, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1E1D21';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 2, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }

    case 'paw_stamp': {
      ctx.fillStyle = '#F9A8C9';
      ctx.strokeStyle = '#9D3A65';
      ctx.lineWidth = 2.6;
      // Main pad
      ctx.beginPath();
      ctx.ellipse(0, 14, 21, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Four toe beans
      const toes: [number, number, number][] = [
        [-24, -6, -0.3],
        [-9, -18, -0.1],
        [9, -18, 0.1],
        [24, -6, 0.3],
      ];
      for (const [tx, ty, rot] of toes) {
        ctx.beginPath();
        ctx.ellipse(tx, ty, 8.5, 11, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'cherry_pair': {
      ctx.strokeStyle = '#3F7D47';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-16, 12);
      ctx.quadraticCurveTo(-8, -22, 6, -34);
      ctx.quadraticCurveTo(14, -14, 18, 16);
      ctx.stroke();
      // Leaf
      ctx.fillStyle = '#68B96F';
      ctx.beginPath();
      ctx.ellipse(16, -28, 13, 6.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cherries
      ctx.fillStyle = '#E11D48';
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-18, 18, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, 22, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Specular shines
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(-23, 12, 4, 0, Math.PI * 2);
      ctx.arc(11, 16, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

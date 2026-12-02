import type {
  SeasonalVariantId,
  StudioPropId,
  VirtualEnvironmentId,
} from '../../lib/virtual-studio/types';
import {
  getEffectiveEnvironmentPalette,
  getVirtualEnvironment,
} from '../../lib/virtual-studio/catalog';

interface StudioPropArtProps {
  propId: StudioPropId;
  seasonalAccent?: string;
  className?: string;
}

/**
 * Vector SVG art for all 12 curated Virtual Photo Studio props.
 * Mirrors drawStudioPropCanvas in src/lib/virtual-studio/renderer.ts so live previews
 * and final baked canvas outputs stay visually consistent.
 */
export function StudioPropArt({
  propId,
  seasonalAccent = '#EC4899',
  className = 'w-12 h-12',
}: StudioPropArtProps) {
  switch (propId) {
    case 'floating_hearts':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <path
            d="M38 35 C38 25, 22 25, 22 35 C22 46, 38 55, 38 62 C38 55, 54 46, 54 35 C54 25, 38 25, 38 35 Z"
            fill="#FB7185"
          />
          <path
            d="M68 48 C68 41, 57 41, 57 48 C57 55, 68 62, 68 67 C68 62, 79 55, 79 48 C79 41, 68 41, 68 48 Z"
            fill="#FDA4AF"
          />
          <path
            d="M47 64 C47 59, 39 59, 39 64 C39 69, 47 74, 47 78 C47 74, 55 69, 55 64 C55 59, 47 59, 47 64 Z"
            fill="#FFE4E6"
          />
        </svg>
      );

    case 'star_cluster':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <polygon
            points="40,18 46,34 63,34 49,44 54,60 40,50 26,60 31,44 17,34 34,34"
            fill="#FBBF24"
          />
          <polygon
            points="72,20 75,29 85,29 77,35 80,44 72,38 64,44 67,35 59,29 69,29"
            fill="#FDE68A"
          />
          <polygon
            points="64,58 67,65 75,65 68,70 71,78 64,73 57,78 60,70 53,65 61,65"
            fill="#FFFBEB"
          />
        </svg>
      );

    case 'sparkle_burst':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <path
            d="M50 10 Q56 44 90 50 Q56 56 50 90 Q44 56 10 50 Q44 44 50 10 Z"
            fill="#FEF08A"
          />
          <path
            d="M78 14 Q81 26 92 28 Q81 30 78 42 Q75 30 64 28 Q75 26 78 14 Z"
            fill="#FFFFFF"
          />
          <path
            d="M22 62 Q24 72 34 74 Q24 76 22 86 Q20 76 10 74 Q20 72 22 62 Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'film_sprockets':
      return (
        <svg viewBox="0 0 120 56" className={className} aria-hidden="true">
          <rect
            x="4"
            y="8"
            width="112"
            height="40"
            rx="5"
            fill="rgba(20,18,17,0.88)"
            stroke="rgba(245,240,232,0.58)"
            strokeWidth="2"
          />
          {[12, 30, 48, 66, 84, 102].map((x) => (
            <g key={x} fill="rgba(255,250,240,0.92)">
              <rect x={x} y="14" width="9" height="10" rx="1.5" />
              <rect x={x} y="32" width="9" height="10" rx="1.5" />
            </g>
          ))}
        </svg>
      );

    case 'seasonal_blossom':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="50"
              cy="28"
              rx="14"
              ry="20"
              fill={seasonalAccent}
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="12" fill="#FEF3C7" />
        </svg>
      );

    case 'neon_ring':
      return (
        <svg viewBox="0 0 120 70" className={className} aria-hidden="true">
          <ellipse
            cx="60"
            cy="35"
            rx="48"
            ry="22"
            fill="none"
            stroke="#67E8F9"
            strokeWidth="5"
            transform="rotate(-10 60 35)"
          />
          <ellipse
            cx="60"
            cy="35"
            rx="40"
            ry="16"
            fill="none"
            stroke="#F472B6"
            strokeWidth="2.5"
            transform="rotate(-10 60 35)"
          />
        </svg>
      );

    case 'neon_bolt':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <polygon
            points="56,10 24,54 49,54 41,90 76,46 51,46"
            fill="#F0ABFC"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'camera_rec_hud':
      return (
        <svg viewBox="0 0 120 52" className={className} aria-hidden="true">
          <rect
            x="6"
            y="8"
            width="108"
            height="36"
            rx="8"
            fill="rgba(15,17,22,0.8)"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="2"
          />
          <circle cx="28" cy="26" r="7" fill="#EF4444" />
          <text
            x="44"
            y="32"
            fill="#FFFFFF"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fontSize="18"
          >
            REC
          </text>
        </svg>
      );

    case 'focus_reticle':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <g fill="none" stroke="rgba(255,255,255,0.94)" strokeWidth="4" strokeLinecap="square">
            <path d="M14 34 L14 14 L34 14" />
            <path d="M66 14 L86 14 L86 34" />
            <path d="M14 66 L14 86 L34 86" />
            <path d="M86 66 L86 86 L66 86" />
            <path d="M40 50 L60 50 M50 40 L50 60" strokeWidth="3" />
          </g>
        </svg>
      );

    case 'polaroid_tape':
      return (
        <svg viewBox="0 0 120 44" className={className} aria-hidden="true">
          <rect
            x="8"
            y="8"
            width="104"
            height="28"
            fill="rgba(247,224,192,0.86)"
            stroke="rgba(180,142,102,0.5)"
            strokeWidth="2"
          />
        </svg>
      );

    case 'rainbow_prism':
      return (
        <svg viewBox="0 0 120 60" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="duetPrismGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(244,114,182,0.72)" />
              <stop offset="35%" stopColor="rgba(251,191,36,0.68)" />
              <stop offset="70%" stopColor="rgba(56,189,248,0.72)" />
              <stop offset="100%" stopColor="rgba(192,132,252,0.72)" />
            </linearGradient>
          </defs>
          <ellipse
            cx="60"
            cy="30"
            rx="50"
            ry="15"
            fill="url(#duetPrismGrad)"
            transform="rotate(-14 60 30)"
          />
        </svg>
      );

    case 'vintage_stamp':
      return (
        <svg viewBox="0 0 140 54" className={className} aria-hidden="true">
          <rect
            x="6"
            y="7"
            width="128"
            height="40"
            rx="6"
            fill="rgba(24,20,17,0.68)"
            stroke="rgba(251,191,36,0.92)"
            strokeWidth="2.5"
          />
          <text
            x="70"
            y="32"
            textAnchor="middle"
            fill="#FDE68A"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fontSize="13"
          >
            DUET STUDIO
          </text>
        </svg>
      );
  }
}

export function EnvironmentSwatchThumbnail({
  environmentId,
  seasonalVariant,
  active,
}: {
  environmentId: VirtualEnvironmentId;
  seasonalVariant: SeasonalVariantId;
  active: boolean;
}) {
  const env = getVirtualEnvironment(environmentId);
  const palette = getEffectiveEnvironmentPalette(environmentId, seasonalVariant);

  return (
    <div
      className={[
        'relative h-12 w-full rounded-lg overflow-hidden border transition-all',
        active ? 'border-shutter ring-1 ring-shutter/40' : 'border-hairline',
      ].join(' ')}
      style={{
        background: `linear-gradient(135deg, ${palette.backdropA} 0%, ${palette.backdropB} 100%)`,
      }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 18% 22%, ${palette.glowPrimary}, transparent 65%), radial-gradient(circle at 86% 80%, ${palette.glowSecondary}, transparent 65%)`,
        }}
      />
      {env.frameStyle === 'film_gate' && (
        <div className="absolute inset-x-0 top-0 h-1.5 bg-black/55 border-b border-white/25" />
      )}
      {env.frameStyle === 'arcade_crt' && (
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.45) 4px)',
          }}
        />
      )}
      <div
        className="absolute inset-1.5 rounded border"
        style={{ borderColor: palette.accent, opacity: 0.72 }}
      />
    </div>
  );
}

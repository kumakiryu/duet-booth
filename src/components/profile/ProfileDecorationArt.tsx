import type { ProfileDecorationId } from '../../lib/profile-customization';

export interface ProfileDecorationArtProps {
  decorationId: ProfileDecorationId;
  accentColor: string;
  inkColor: string;
  className?: string;
}

/**
 * Curated inline vector SVG artwork for Profile Customization 2.0.
 * Zero external URLs; subtle animated elements honor prefers-reduced-motion via Tailwind motion-safe.
 */
export function ProfileDecorationArt({
  decorationId,
  accentColor,
  inkColor,
  className = 'w-12 h-12',
}: ProfileDecorationArtProps) {
  switch (decorationId) {
    case 'film_roll':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="14" width="26" height="38" rx="4" fill={inkColor} opacity="0.9" />
          <rect x="15" y="9" width="16" height="5" rx="2" fill={accentColor} />
          <rect x="14" y="21" width="18" height="22" rx="2" fill={accentColor} opacity="0.92" />
          <path d="M36 22H52C54 22 55 23 55 25V41C55 43 54 44 52 44H36V22Z" fill={inkColor} opacity="0.82" />
          <rect x="40" y="25" width="4" height="3" rx="0.8" fill="#FFFFFF" opacity="0.85" />
          <rect x="47" y="25" width="4" height="3" rx="0.8" fill="#FFFFFF" opacity="0.85" />
          <rect x="40" y="38" width="4" height="3" rx="0.8" fill="#FFFFFF" opacity="0.85" />
          <rect x="47" y="38" width="4" height="3" rx="0.8" fill="#FFFFFF" opacity="0.85" />
          <text x="17" y="35" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="monospace">
            35
          </text>
        </svg>
      );

    case 'instant_frame':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="10"
            y="8"
            width="44"
            height="48"
            rx="3"
            fill="#FFFFFF"
            stroke={inkColor}
            strokeWidth="2"
            strokeOpacity="0.35"
          />
          <rect x="15" y="13" width="34" height="31" rx="1.5" fill={accentColor} opacity="0.22" />
          <circle cx="26" cy="24" r="4" fill={accentColor} opacity="0.7" />
          <path d="M16 42L26 31L34 38L40 33L48 42H16Z" fill={inkColor} opacity="0.45" />
        </svg>
      );

    case 'tape_strip':
      return (
        <svg viewBox="0 0 72 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 6L68 4L65 26L7 28L4 6Z"
            fill={accentColor}
            fillOpacity="0.32"
            stroke={accentColor}
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <line x1="14" y1="12" x2="58" y2="11" stroke={inkColor} strokeOpacity="0.2" strokeDasharray="3 4" />
          <line x1="14" y1="20" x2="56" y2="19" stroke={inkColor} strokeOpacity="0.2" strokeDasharray="3 4" />
        </svg>
      );

    case 'shutter_mark':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="24" stroke={inkColor} strokeWidth="2.5" strokeOpacity="0.75" />
          <circle cx="32" cy="32" r="9" stroke={accentColor} strokeWidth="2.5" />
          <path d="M32 8L41 26M53 20L39 36M53 44L32 41M32 56L23 38M11 44L25 28M11 20L32 23" stroke={inkColor} strokeWidth="2" strokeOpacity="0.65" strokeLinecap="round" />
        </svg>
      );

    case 'heart_stamp':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="10"
            y="10"
            width="44"
            height="44"
            rx="4"
            fill="#FFFFFF"
            fillOpacity="0.92"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeDasharray="4 3"
          />
          <path
            d="M32 43C32 43 19 34.8 19 25.8C19 21.8 22.1 19 25.8 19C28.3 19 30.6 20.4 32 22.5C33.4 20.4 35.7 19 38.2 19C41.9 19 45 21.8 45 25.8C45 34.8 32 43 32 43Z"
            fill={accentColor}
          />
        </svg>
      );

    case 'vintage_ticket':
      return (
        <svg viewBox="0 0 76 44" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 8H70V17C67 17 65 19.2 65 22C65 24.8 67 27 70 27V36H6V27C9 27 11 24.8 11 22C11 19.2 9 17 6 17V8Z"
            fill="#FFFFFF"
            fillOpacity="0.92"
            stroke={inkColor}
            strokeWidth="2"
            strokeOpacity="0.7"
          />
          <line x1="22" y1="10" x2="22" y2="34" stroke={accentColor} strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="29" y="21" fill={inkColor} fontSize="7.5" fontWeight="700" fontFamily="monospace">
            DUET
          </text>
          <text x="29" y="30" fill={accentColor} fontSize="7" fontWeight="700" fontFamily="monospace">
            ADMIT 02
          </text>
        </svg>
      );

    case 'flower_doodle':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <g fill={accentColor} opacity="0.85">
            <ellipse cx="32" cy="15" rx="6" ry="10" />
            <ellipse cx="32" cy="49" rx="6" ry="10" />
            <ellipse cx="15" cy="32" rx="10" ry="6" />
            <ellipse cx="49" cy="32" rx="10" ry="6" />
            <ellipse cx="20" cy="20" rx="6" ry="9" transform="rotate(-45 20 20)" />
            <ellipse cx="44" cy="44" rx="6" ry="9" transform="rotate(-45 44 44)" />
            <ellipse cx="44" cy="20" rx="6" ry="9" transform="rotate(45 44 20)" />
            <ellipse cx="20" cy="44" rx="6" ry="9" transform="rotate(45 20 44)" />
          </g>
          <circle cx="32" cy="32" r="8" fill="#FFFFFF" stroke={inkColor} strokeWidth="2" />
          <circle cx="32" cy="32" r="3.5" fill={inkColor} />
        </svg>
      );

    case 'date_badge':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="24" stroke={accentColor} strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="32" cy="32" r="19" stroke={inkColor} strokeWidth="1.5" strokeOpacity="0.65" />
          <text x="32" y="29" textAnchor="middle" fill={inkColor} fontSize="7" fontWeight="700" fontFamily="monospace">
            STUDIO
          </text>
          <text x="32" y="39" textAnchor="middle" fill={accentColor} fontSize="7.5" fontWeight="700" fontFamily="monospace">
            BOOTH
          </text>
        </svg>
      );

    case 'corner_bracket':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M10 24V10H24" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M54 24V10H40" stroke={inkColor} strokeWidth="2.5" strokeOpacity="0.65" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 40V54H24" stroke={inkColor} strokeWidth="2.5" strokeOpacity="0.65" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M54 40V54H40" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="3" fill={accentColor} />
        </svg>
      );

    case 'prism_arc':
      return (
        <svg viewBox="0 0 72 44" fill="none" className={className} aria-hidden="true">
          <path d="M10 38C10 22.5 21.6 10 36 10C50.4 10 62 22.5 62 38" stroke={accentColor} strokeWidth="4" strokeLinecap="round" opacity="0.9" />
          <path d="M18 38C18 27 26 18 36 18C46 18 54 27 54 38" stroke={inkColor} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
          <path d="M26 38C26 31.8 30.5 27 36 27C41.5 27 46 31.8 46 38" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        </svg>
      );

    case 'spark_glint':
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} motion-safe:animate-pulse`}
          aria-hidden="true"
        >
          <path
            d="M32 6L36.8 25.2L56 30L36.8 34.8L32 54L27.2 34.8L8 30L27.2 25.2L32 6Z"
            fill={accentColor}
          />
          <circle cx="50" cy="15" r="3" fill={inkColor} opacity="0.7" />
          <circle cx="15" cy="48" r="2.5" fill={accentColor} opacity="0.7" />
        </svg>
      );

    case 'twinkle_halo':
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${className} motion-safe:animate-pulse`}
          aria-hidden="true"
        >
          <path d="M24 12L26.8 21.2L36 24L26.8 26.8L24 36L21.2 26.8L12 24L21.2 21.2L24 12Z" fill={accentColor} />
          <path d="M46 28L47.8 34.2L54 36L47.8 37.8L46 44L44.2 37.8L38 36L44.2 34.2L46 28Z" fill={inkColor} opacity="0.8" />
          <path d="M32 42L33.4 46.6L38 48L33.4 49.4L32 54L30.6 49.4L26 48L30.6 46.6L32 42Z" fill={accentColor} opacity="0.75" />
        </svg>
      );
  }
}

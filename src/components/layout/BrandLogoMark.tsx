import { useId } from 'react';

export interface BrandLogoMarkProps {
  size?: number;
  className?: string;
}

/**
 * DuetBooth signature monogram: two interlocking studio viewfinder arches
 * (warm archival ivory + shutter vermilion) locked around an optical center flash.
 */
export function BrandLogoMark({ size = 28, className = '' }: BrandLogoMarkProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `db-bg-${uid}`;
  const roseId = `db-rose-${uid}`;
  const ivoryId = `db-ivory-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={['shrink-0 select-none', className].filter(Boolean).join(' ')}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D1E24" />
          <stop offset="100%" stopColor="#0C0D10" />
        </linearGradient>
        <linearGradient id={ivoryId} x1="12" y1="12" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E7E3DC" />
        </linearGradient>
        <linearGradient id={roseId} x1="24" y1="22" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="55%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>

      {/* Deep Obsidian Studio Squircle */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="#FFFFFF"
        strokeOpacity="0.12"
        strokeWidth="1.5"
      />

      {/* Upper-Left Interlocking Viewfinder Arch (Ivory) */}
      <path
        d="M15 20.5C15 16.91 17.91 14 21.5 14H31C38.18 14 44 19.82 44 27V29.5H36.5V27C36.5 23.96 34.04 21.5 31 21.5H22.5V35.5C22.5 38.54 24.96 41 28 41H30.5V48.5H28C20.82 48.5 15 42.68 15 35.5V20.5Z"
        fill={`url(#${ivoryId})`}
      />

      {/* Lower-Right Interlocking Viewfinder Arch (Shutter Vermilion) */}
      <path
        d="M49 43.5C49 47.09 46.09 50 42.5 50H33C25.82 50 20 44.18 20 37V34.5H27.5V37C27.5 40.04 29.96 42.5 33 42.5H41.5V28.5C41.5 25.46 39.04 23 36 23H33.5V15.5H36C43.18 15.5 49 21.32 49 28.5V43.5Z"
        fill={`url(#${roseId})`}
      />

      {/* Center Optical Shutter Spark */}
      <path
        d="M32 25.5L33.9 30.1L38.5 32L33.9 33.9L32 38.5L30.1 33.9L25.5 32L30.1 30.1L32 25.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

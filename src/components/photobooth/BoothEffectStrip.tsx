import {
  CAMERA_EFFECTS,
  type CameraEffectDefinition,
  type CameraEffectId,
} from '../../lib/photobooth/camera-effects';

interface BoothEffectStripProps {
  selectedEffectId: CameraEffectId;
  onSelectEffect: (effectId: CameraEffectId) => void;
  disabled?: boolean;
  compact?: boolean;
}

function EffectThumbnailIcon({ effect }: { effect: CameraEffectDefinition }) {
  const c = effect.accentHex;
  switch (effect.id) {
    case 'none':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="6" width="36" height="24" rx="5" fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.85" />
          <circle cx="24" cy="18" r="3.5" fill="#fff" opacity="0.9" />
        </svg>
      );
    case 'fisheye':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="18" r="13" fill="none" stroke="#fff" strokeWidth="2" />
          <ellipse cx="24" cy="18" rx="6.5" ry="13" fill="none" stroke={c} strokeWidth="1.8" />
          <ellipse cx="24" cy="18" rx="13" ry="6.5" fill="none" stroke={c} strokeWidth="1.8" />
          <circle cx="24" cy="18" r="3" fill="#fff" />
        </svg>
      );
    case 'quadcam':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="7" y="5" width="15" height="11" rx="2.5" fill="#fff" opacity="0.92" />
          <rect x="26" y="5" width="15" height="11" rx="2.5" fill="#fff" opacity="0.72" />
          <rect x="7" y="20" width="15" height="11" rx="2.5" fill="#fff" opacity="0.72" />
          <rect x="26" y="20" width="15" height="11" rx="2.5" fill="#fff" opacity="0.92" />
        </svg>
      );
    case 'grid_3x3':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((col) => (
              <rect
                key={`${r}-${col}`}
                x={8 + col * 11.5}
                y={5 + r * 9.2}
                width="9"
                height="7"
                rx="1.5"
                fill={(r + col) % 2 === 0 ? '#fff' : c}
                opacity={(r + col) % 2 === 0 ? 0.92 : 0.85}
              />
            ))
          )}
        </svg>
      );
    case 'pop_art':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="7" y="5" width="15" height="11" rx="2.5" fill="#FF70B2" />
          <rect x="26" y="5" width="15" height="11" rx="2.5" fill="#4CECE0" />
          <rect x="7" y="20" width="15" height="11" rx="2.5" fill="#FFE048" />
          <rect x="26" y="20" width="15" height="11" rx="2.5" fill="#B2FC6E" />
        </svg>
      );
    case 'mirror_h':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <polygon points="10,18 20,9 20,27" fill="#fff" opacity="0.92" />
          <polygon points="38,18 28,9 28,27" fill={c} opacity="0.95" />
          <line x1="24" y1="5" x2="24" y2="31" stroke="#fff" strokeWidth="1.8" strokeDasharray="3 2" />
        </svg>
      );
    case 'mirror_v':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <polygon points="24,6 12,15 36,15" fill="#fff" opacity="0.92" />
          <polygon points="24,30 12,21 36,21" fill={c} opacity="0.95" />
          <line x1="8" y1="18" x2="40" y2="18" stroke="#fff" strokeWidth="1.8" strokeDasharray="3 2" />
        </svg>
      );
    case 'quad_mirror':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <polygon points="10,7 21,7 10,16" fill="#fff" opacity="0.92" />
          <polygon points="38,7 27,7 38,16" fill={c} opacity="0.95" />
          <polygon points="10,29 21,29 10,20" fill={c} opacity="0.95" />
          <polygon points="38,29 27,29 38,20" fill="#fff" opacity="0.92" />
          <line x1="24" y1="5" x2="24" y2="31" stroke="#fff" strokeWidth="1.3" opacity="0.6" />
          <line x1="8" y1="18" x2="40" y2="18" stroke="#fff" strokeWidth="1.3" opacity="0.6" />
        </svg>
      );
    case 'kaleidoscope':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <polygon points="24,5 31,14 40,18 31,22 24,31 17,22 8,18 17,14" fill={c} opacity="0.88" stroke="#fff" strokeWidth="1.5" />
          <circle cx="24" cy="18" r="4" fill="#fff" />
        </svg>
      );
    case 'bulge':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="18" r="11" fill={c} opacity="0.35" stroke="#fff" strokeWidth="2.2" />
          <circle cx="24" cy="18" r="6" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="2 2" />
        </svg>
      );
    case 'pinch':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <path d="M9 7 Q24 17 39 7 M9 29 Q24 19 39 29" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 6 Q22 18 12 30 M36 6 Q26 18 36 30" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="24" cy="18" r="2.2" fill="#fff" />
        </svg>
      );
    case 'stretch':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="10" width="36" height="16" rx="8" fill="none" stroke="#fff" strokeWidth="2" />
          <path d="M14 18 L10 15 M14 18 L10 21 M34 18 L38 15 M34 18 L38 21" stroke={c} strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="18" x2="36" y2="18" stroke={c} strokeWidth="2" />
        </svg>
      );
    case 'swirl':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <path
            d="M24 18 C24 14, 29 14, 29 18 C29 24, 18 24, 18 18 C18 10, 34 10, 34 18 C34 28, 13 28, 13 18"
            fill="none"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="24" cy="18" r="2.4" fill={c} />
        </svg>
      );
    case 'tunnel':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="18" r="13" fill="none" stroke={c} strokeWidth="1.8" opacity="0.65" />
          <circle cx="24" cy="18" r="8.5" fill="none" stroke="#fff" strokeWidth="2" />
          <circle cx="24" cy="18" r="4" fill={c} opacity="0.9" />
          <line x1="7" y1="6" x2="17" y2="13" stroke="#fff" strokeWidth="1.4" opacity="0.6" />
          <line x1="41" y1="6" x2="31" y2="13" stroke="#fff" strokeWidth="1.4" opacity="0.6" />
          <line x1="7" y1="30" x2="17" y2="23" stroke="#fff" strokeWidth="1.4" opacity="0.6" />
          <line x1="41" y1="30" x2="31" y2="23" stroke="#fff" strokeWidth="1.4" opacity="0.6" />
        </svg>
      );
    case 'dent':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <path d="M7 11 Q15 6 24 11 T41 11" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 18 Q15 13 24 18 T41 18" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 25 Q15 20 24 25 T41 25" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'thermal':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="thermalThumb" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#F97316" />
              <stop offset="78%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </radialGradient>
          </defs>
          <rect x="4" y="4" width="40" height="28" rx="6" fill="url(#thermalThumb)" />
        </svg>
      );
    case 'xray':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="5" y="5" width="38" height="26" rx="5" fill="#0B2239" stroke="#38BDF8" strokeWidth="1.8" />
          <circle cx="24" cy="14" r="5" fill="none" stroke="#BAE6FD" strokeWidth="2" />
          <path d="M15 27 C17 21 31 21 33 27" fill="none" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'night_vision':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="5" y="5" width="38" height="26" rx="5" fill="#052E16" stroke="#22C55E" strokeWidth="1.8" />
          <circle cx="24" cy="18" r="7" fill="none" stroke="#4ADE80" strokeWidth="1.8" />
          <line x1="24" y1="8" x2="24" y2="28" stroke="#4ADE80" strokeWidth="1.2" opacity="0.7" />
          <line x1="14" y1="18" x2="34" y2="18" stroke="#4ADE80" strokeWidth="1.2" opacity="0.7" />
        </svg>
      );
    case 'comic_sketch':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="6" width="36" height="24" rx="4" fill="#F8F5EE" stroke="#1E293B" strokeWidth="2.2" />
          <path d="M12 24 L20 12 L27 20 L33 14 L38 24" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
          <line x1="11" y1="10" x2="17" y2="10" stroke="#1E293B" strokeWidth="1.6" />
        </svg>
      );
    case 'halftone':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="5" y="5" width="38" height="26" rx="5" fill="#FAF4E8" />
          {[12, 20, 28, 36].map((cx, i) =>
            [11, 18, 25].map((cy, j) => (
              <circle key={`${i}-${j}`} cx={cx} cy={cy} r={(i + j) % 2 === 0 ? 2.6 : 1.7} fill={c} />
            ))
          )}
        </svg>
      );
    case 'pixelate':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="8" y="6" width="8" height="8" fill="#FACC15" />
          <rect x="16" y="6" width="8" height="8" fill="#FB923C" />
          <rect x="24" y="6" width="8" height="8" fill="#F43F5E" />
          <rect x="32" y="6" width="8" height="8" fill="#A855F7" />
          <rect x="8" y="14" width="8" height="8" fill="#4ADE80" />
          <rect x="16" y="14" width="8" height="8" fill="#38BDF8" />
          <rect x="24" y="14" width="8" height="8" fill="#FACC15" />
          <rect x="32" y="14" width="8" height="8" fill="#FB7185" />
          <rect x="8" y="22" width="8" height="8" fill="#6366F1" />
          <rect x="16" y="22" width="8" height="8" fill="#2DD4BF" />
          <rect x="24" y="22" width="8" height="8" fill="#A855F7" />
          <rect x="32" y="22" width="8" height="8" fill="#FDE047" />
        </svg>
      );
    case 'rainbow_prism':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="prismThumb" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F43F5E" />
              <stop offset="33%" stopColor="#FACC15" />
              <stop offset="66%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
          <rect x="5" y="5" width="38" height="26" rx="5" fill="url(#prismThumb)" />
          <polygon points="24,10 32,25 16,25" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'retro_crt':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <circle cx="21" cy="18" r="8" fill="none" stroke="#EF4444" strokeWidth="2.4" />
          <circle cx="24" cy="18" r="8" fill="none" stroke="#22C55E" strokeWidth="2.4" />
          <circle cx="27" cy="18" r="8" fill="none" stroke="#06B6D4" strokeWidth="2.4" />
        </svg>
      );
    case 'upside_down':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <path d="M16 10 L16 26 M11 21 L16 26 L21 21" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 26 L32 10 M27 15 L32 10 L37 15" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

/**
 * Compact horizontal carousel of 24 WebcamToy-style live camera effects (Fisheye, QuadCam, 9-Cam,
 * Pinch, Stretch, Tunnel, Wobble, X-Ray, NightCam, 8-Bit, Pop Dots, Prism, Mirror, etc.).
 */
export function BoothEffectStrip({
  selectedEffectId,
  onSelectEffect,
  disabled = false,
  compact = false,
}: BoothEffectStripProps) {
  return (
    <div className="space-y-1.5" data-testid="booth-effect-strip">
      <div
        role="radiogroup"
        aria-label="Camera effects"
        className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5 pt-0.5 px-0.5 snap-x"
      >
        {CAMERA_EFFECTS.map((effect) => {
          const selected = effect.id === selectedEffectId;
          return (
            <button
              key={effect.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              data-testid={`booth-effect-${effect.id}`}
              onClick={() => onSelectEffect(effect.id)}
              className={[
                'group shrink-0 snap-start flex flex-col items-center gap-1 rounded-xl border transition-all duration-150 focus-visible:outline-none',
                compact ? 'w-[68px] p-1' : 'w-[76px] p-1.5',
                selected
                  ? 'bg-subtle border-shutter ring-1 ring-shutter/35'
                  : 'bg-surface border-hairline hover:border-hairline-strong',
                disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
              ].join(' ')}
            >
              <span
                className={[
                  'w-full rounded-lg overflow-hidden bg-[#18181D] border border-white/10 flex items-center justify-center',
                  compact ? 'h-8' : 'h-9',
                ].join(' ')}
              >
                <EffectThumbnailIcon effect={effect} />
              </span>
              <span
                className={[
                  'w-full text-center leading-tight truncate',
                  compact ? 'text-[10px]' : 'text-[11px]',
                  selected ? 'font-semibold text-shutter' : 'font-medium text-ink-secondary',
                ].join(' ')}
              >
                {effect.shortName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

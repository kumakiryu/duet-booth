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

function EffectPreviewIcon({ effect }: { effect: CameraEffectDefinition }) {
  const c = effect.accentHex;
  switch (effect.id) {
    case 'none':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="6" width="36" height="24" rx="4" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2" />
          <circle cx="24" cy="18" r="5" fill="rgba(255,255,255,0.85)" />
        </svg>
      );
    case 'fisheye':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="18" r="13.5" fill="rgba(255,255,255,0.12)" stroke="#fff" strokeWidth="2" />
          <ellipse cx="24" cy="18" rx="7" ry="13" fill="none" stroke={c} strokeWidth="1.6" />
          <ellipse cx="24" cy="18" rx="13" ry="6.5" fill="none" stroke={c} strokeWidth="1.6" />
          <circle cx="24" cy="18" r="2.6" fill="#fff" />
        </svg>
      );
    case 'quadcam':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="5" width="16" height="11.5" rx="2" fill="rgba(255,255,255,0.85)" />
          <rect x="26" y="5" width="16" height="11.5" rx="2" fill="rgba(255,255,255,0.68)" />
          <rect x="6" y="19.5" width="16" height="11.5" rx="2" fill="rgba(255,255,255,0.68)" />
          <rect x="26" y="19.5" width="16" height="11.5" rx="2" fill="rgba(255,255,255,0.85)" />
        </svg>
      );
    case 'pop_art':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="5" width="16" height="11.5" rx="2" fill="#FF70B2" />
          <rect x="26" y="5" width="16" height="11.5" rx="2" fill="#4CECE0" />
          <rect x="6" y="19.5" width="16" height="11.5" rx="2" fill="#FFE048" />
          <rect x="26" y="19.5" width="16" height="11.5" rx="2" fill="#B2FC6E" />
        </svg>
      );
    case 'mirror_h':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <path d="M21 8 L10 18 L21 28 Z" fill="#fff" />
          <path d="M27 8 L38 18 L27 28 Z" fill="rgba(255,255,255,0.5)" stroke="#fff" strokeWidth="1.4" />
          <line x1="24" y1="5" x2="24" y2="31" stroke={c} strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      );
    case 'mirror_v':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <path d="M12 15 L24 6 L36 15 Z" fill="#fff" />
          <path d="M12 21 L24 30 L36 21 Z" fill="rgba(255,255,255,0.45)" stroke="#fff" strokeWidth="1.4" />
          <line x1="8" y1="18" x2="40" y2="18" stroke={c} strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      );
    case 'kaleidoscope':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <polygon points="24,5 32,18 24,31 16,18" fill="rgba(255,255,255,0.85)" />
          <polygon points="9,18 24,11 39,18 24,25" fill="rgba(168,85,247,0.65)" stroke="#fff" strokeWidth="1.4" />
          <circle cx="24" cy="18" r="3" fill="#fff" />
        </svg>
      );
    case 'bulge':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="18" r="11" fill="rgba(249,115,22,0.42)" stroke="#fff" strokeWidth="2" />
          <circle cx="24" cy="18" r="5.5" fill="rgba(255,255,255,0.9)" />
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
    case 'comic_sketch':
      return (
        <svg viewBox="0 0 48 36" className="w-full h-full" aria-hidden="true">
          <rect x="6" y="6" width="36" height="24" rx="4" fill="#F8F5EE" stroke="#1E293B" strokeWidth="2.2" />
          <path d="M12 24 L20 12 L27 20 L33 14 L38 24" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
          <line x1="11" y1="10" x2="17" y2="10" stroke="#1E293B" strokeWidth="1.6" />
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
  }
}

/**
 * Compact horizontal carousel of WebcamToy-style live camera effects (Fisheye, QuadCam, Mirror, etc.).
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
                compact ? 'w-[66px] p-1' : 'w-[74px] p-1.5',
                selected
                  ? 'bg-subtle border-shutter ring-1 ring-shutter/35'
                  : 'bg-surface border-hairline hover:border-hairline-strong',
                disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
              ].join(' ')}
            >
              <span
                className={[
                  'relative block w-full rounded-lg overflow-hidden border border-black/15',
                  compact ? 'h-9' : 'h-10',
                ].join(' ')}
                style={{
                  background: `linear-gradient(145deg, #27272E 0%, #15151A 100%)`,
                }}
              >
                <EffectPreviewIcon effect={effect} />
              </span>
              <span
                className={[
                  'text-[11px] leading-tight text-center truncate w-full',
                  selected ? 'font-semibold text-shutter' : 'font-medium text-ink',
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

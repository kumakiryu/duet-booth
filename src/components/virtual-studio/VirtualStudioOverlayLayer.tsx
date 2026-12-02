import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  getEffectiveEnvironmentPalette,
  getVirtualEnvironment,
} from '../../lib/virtual-studio/catalog';
import type { VirtualStudioConfig } from '../../lib/virtual-studio/types';
import { StudioPropArt } from './StudioPropArt';

interface VirtualStudioOverlayLayerProps {
  config: VirtualStudioConfig;
  /** When true, props can be selected & dragged directly over the viewfinder. */
  interactive?: boolean;
  selectedPropId?: string | null;
  onSelectProp?: (id: string | null) => void;
  onMoveProp?: (id: string, x: number, y: number) => void;
}

/**
 * Live interactive Virtual Photo Studio overlay rendered on top of a camera <video>
 * or standby viewfinder. Mirrors renderEnvironmentFrameCanvas, drawStudioPropCanvas,
 * and renderStudioCaptionCanvas so live preview matches captured output.
 */
export function VirtualStudioOverlayLayer({
  config,
  interactive = false,
  selectedPropId = null,
  onSelectProp,
  onMoveProp,
}: VirtualStudioOverlayLayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  if (!config.enabled) {
    return null;
  }

  const env = getVirtualEnvironment(config.environmentId);
  const palette = getEffectiveEnvironmentPalette(config.environmentId, config.seasonalVariant);
  const envScale = Math.max(0, Math.min(1, config.lighting.environmentIntensity / 100));
  const glowScale = Math.max(0, Math.min(1, config.lighting.ambientGlow / 100));
  const vignetteScale = Math.max(0, Math.min(1, config.lighting.vignette / 100));
  const softScale = Math.max(0, Math.min(1, config.lighting.softEffect / 100));

  const sortedProps = [...config.props].sort((a, b) => a.zIndex - b.zIndex);

  const updatePointerCoords = (propId: string, clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el || !onMoveProp) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.round(Math.max(5, Math.min(95, rawX)) * 10) / 10;
    const clampedY = Math.round(Math.max(5, Math.min(95, rawY)) * 10) / 10;
    onMoveProp(propId, clampedX, clampedY);
  };

  const handlePropPointerDown = (
    propId: string,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (!interactive) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(propId);
    onSelectProp?.(propId);
  };

  const handlePropPointerMove = (
    propId: string,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (!interactive || draggingId !== propId) return;
    e.stopPropagation();
    updatePointerCoords(propId, e.clientX, e.clientY);
  };

  const handlePropPointerUp = (
    propId: string,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (draggingId === propId) {
      e.stopPropagation();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      setDraggingId(null);
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="virtual-studio-overlay"
      data-environment={config.environmentId}
      className="absolute inset-0 overflow-hidden select-none pointer-events-none"
    >
      {/* 1. Directional dual-corner ambient light wash */}
      {glowScale > 0.02 && envScale > 0.02 && (
        <div
          className="absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none"
          style={{
            opacity: Math.min(0.85, glowScale * envScale * 0.95),
            background: `radial-gradient(circle at 8% 10%, ${palette.glowPrimary}, transparent 68%), radial-gradient(circle at 92% 88%, ${palette.glowSecondary}, transparent 68%)`,
          }}
        />
      )}

      {/* 2. Subtle warmth / tint wash */}
      {Math.abs(config.lighting.warmth) > 2 && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor:
              config.lighting.warmth > 0
                ? `rgba(255, 178, 96, ${((config.lighting.warmth / 50) * 0.14).toFixed(3)})`
                : `rgba(96, 175, 255, ${((Math.abs(config.lighting.warmth) / 50) * 0.14).toFixed(3)})`,
          }}
        />
      )}
      {Math.abs(config.lighting.colorTint) > 2 && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor:
              config.lighting.colorTint > 0
                ? `rgba(244, 114, 182, ${((config.lighting.colorTint / 50) * 0.1).toFixed(3)})`
                : `rgba(139, 92, 246, ${((Math.abs(config.lighting.colorTint) / 50) * 0.1).toFixed(3)})`,
          }}
        />
      )}

      {/* 3. Soft dreamy pearl diffusion */}
      {softScale > 0.15 && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,${(softScale * 0.09).toFixed(3)}) 0%, rgba(255,255,255,0) 75%)`,
          }}
        />
      )}

      {/* 4. Environment-specific subtle framing */}
      {envScale > 0.05 && (
        <div
          className="absolute inset-0"
          style={{ opacity: Math.min(0.95, 0.35 + envScale * 0.6) }}
        >
          {env.frameStyle === 'neon_rim' && (
            <div
              className="absolute inset-3 rounded-2xl border-2"
              style={{
                borderColor: palette.accent,
                boxShadow: `0 0 18px ${palette.accent}, inset 0 0 12px ${palette.glowSecondary}`,
              }}
            />
          )}

          {env.frameStyle === 'film_gate' && (
            <>
              <div className="absolute inset-x-0 top-0 h-3.5 bg-black/65 flex items-center justify-around px-3">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span key={idx} className="w-3 h-1.5 rounded-[1px] bg-amber-100/75" />
                ))}
              </div>
              <div className="absolute inset-x-0 bottom-0 h-3.5 bg-black/65 flex items-center justify-around px-3">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span key={idx} className="w-3 h-1.5 rounded-[1px] bg-amber-100/75" />
                ))}
              </div>
            </>
          )}

          {env.frameStyle === 'arcade_crt' && (
            <>
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, transparent, transparent 4px, rgba(14,18,38,0.6) 5px)',
                }}
              />
              <div
                className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2"
                style={{ borderColor: palette.accent }}
              />
              <div
                className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2"
                style={{ borderColor: palette.accent }}
              />
              <div
                className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2"
                style={{ borderColor: palette.accent }}
              />
              <div
                className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2"
                style={{ borderColor: palette.accent }}
              />
            </>
          )}

          {env.frameStyle === 'editorial_hairline' && (
            <div className="absolute inset-3 border border-white/75" />
          )}

          {env.frameStyle !== 'neon_rim' &&
            env.frameStyle !== 'film_gate' &&
            env.frameStyle !== 'arcade_crt' &&
            env.frameStyle !== 'editorial_hairline' && (
              <div
                className="absolute inset-3 rounded-xl border-2"
                style={{ borderColor: palette.accent, opacity: 0.6 }}
              />
            )}
        </div>
      )}

      {/* 5. Vignette edge falloff */}
      {vignetteScale > 0.02 && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 46%, rgba(10,10,14,${(vignetteScale * 0.62).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* 6. Curated vector props in deterministic z-order */}
      {sortedProps.map((prop) => {
        const isSelected = interactive && selectedPropId === prop.id;
        return (
          <button
            key={prop.id}
            type="button"
            disabled={!interactive}
            aria-label={`Studio decoration ${prop.propId.replace(/_/g, ' ')}`}
            onPointerDown={(e) => handlePropPointerDown(prop.id, e)}
            onPointerMove={(e) => handlePropPointerMove(prop.id, e)}
            onPointerUp={(e) => handlePropPointerUp(prop.id, e)}
            onPointerCancel={(e) => handlePropPointerUp(prop.id, e)}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectProp?.(prop.id);
            }}
            style={{
              left: `${prop.x}%`,
              top: `${prop.y}%`,
              zIndex: prop.zIndex,
              opacity: prop.opacity,
              transform: `translate(-50%, -50%) rotate(${prop.rotation}deg) scale(${prop.scale})`,
              touchAction: interactive ? 'none' : 'auto',
            }}
            className={[
              'absolute flex items-center justify-center rounded-xl transition-shadow',
              interactive
                ? 'pointer-events-auto cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-shutter'
                : 'pointer-events-none',
              isSelected ? 'ring-2 ring-shutter bg-black/15 p-1' : 'p-0.5',
            ].join(' ')}
          >
            <StudioPropArt
              propId={prop.propId}
              seasonalAccent={palette.accent}
              className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-sm"
            />
          </button>
        );
      })}

      {/* 7. Optional plain-text decorative caption */}
      {config.caption.text.trim().length > 0 && (
        <div
          className={[
            'absolute inset-x-4 flex justify-center',
            config.caption.position === 'top' ? 'top-5' : 'bottom-5',
          ].join(' ')}
          style={{ zIndex: 25 }}
        >
          <span
            className={[
              'max-w-[90%] truncate px-4 py-1.5 rounded-full bg-black/60 backdrop-blur-xs text-sm sm:text-base',
              config.caption.style === 'film'
                ? 'font-mono text-amber-200 tracking-wide'
                : config.caption.style === 'handwritten'
                  ? 'font-serif italic text-white font-semibold'
                  : config.caption.style === 'neon'
                    ? 'font-display font-bold text-white'
                    : 'font-display font-semibold text-white',
            ].join(' ')}
            style={
              config.caption.style === 'neon'
                ? { textShadow: `0 0 14px ${palette.accent}` }
                : undefined
            }
          >
            {config.caption.text}
          </span>
        </div>
      )}
    </div>
  );
}

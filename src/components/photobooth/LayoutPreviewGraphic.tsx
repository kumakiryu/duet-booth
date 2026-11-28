import type { PhotoboothLayoutDefinition } from '../../lib/photobooth/types';

interface LayoutPreviewGraphicProps {
  layout: PhotoboothLayoutDefinition;
  selected?: boolean;
  className?: string;
}

/**
 * Architectural SVG schematic driven directly by PhotoboothLayoutDefinition.slots.
 * Guarantees UI layout selectors always match the exact geometry of PhotoCompositionService.
 */
export function LayoutPreviewGraphic({
  layout,
  selected = false,
  className = 'h-16 w-auto',
}: LayoutPreviewGraphicProps) {
  const vbW = 100;
  const vbH = Math.max(40, Math.round((layout.canvasHeight / layout.canvasWidth) * vbW));

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className={className}
      role="img"
      aria-label={`${layout.name} layout diagram with ${layout.shotCount} slots`}
    >
      <rect
        x="1"
        y="1"
        width={vbW - 2}
        height={vbH - 2}
        rx="4"
        fill="var(--color-surface)"
        stroke={selected ? 'var(--color-shutter)' : 'var(--color-hairline-strong)'}
        strokeWidth={selected ? 2.2 : 1.3}
      />
      {layout.slots.map((slot) => {
        const sx = slot.x * vbW;
        const sy = slot.y * vbH;
        const sw = slot.w * vbW;
        const sh = slot.h * vbH;
        return (
          <g key={slot.index}>
            <rect
              x={sx}
              y={sy}
              width={sw}
              height={sh}
              rx="2.5"
              fill={selected ? 'var(--color-shutter-tint)' : 'var(--color-subtle)'}
              stroke={selected ? 'var(--color-shutter)' : 'var(--color-hairline-strong)'}
              strokeWidth={selected ? 1.1 : 0.9}
            />
            <text
              x={sx + sw / 2}
              y={sy + sh / 2 + 2.8}
              textAnchor="middle"
              fontSize="8"
              fontWeight="600"
              fontFamily="var(--font-mono)"
              fill={selected ? 'var(--color-shutter)' : 'var(--color-ink-secondary)'}
            >
              {slot.index + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

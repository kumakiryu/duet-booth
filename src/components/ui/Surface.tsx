import type { HTMLAttributes, ReactNode } from 'react';

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  tone?: 'default' | 'subtle';
  children: ReactNode;
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
};

/**
 * Single-elevation studio paper container.
 * Uses hairline border without competing drop shadows or nested card clutter.
 */
export function Surface({
  padding = 'md',
  tone = 'default',
  className = '',
  children,
  ...rest
}: SurfaceProps) {
  return (
    <div
      className={[
        'rounded-2xl border border-hairline',
        tone === 'subtle' ? 'bg-subtle' : 'bg-surface',
        PADDING_CLASSES[padding],
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

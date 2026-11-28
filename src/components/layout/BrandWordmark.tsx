import { Link } from '../../router/RouterProvider';

export interface BrandWordmarkProps {
  to?: string;
  className?: string;
}

/**
 * Single-element geometric wordmark.
 * Adheres strictly to Top Bar Contract: never appends subtitles, badges, or dots.
 */
export function BrandWordmark({ to = '/', className = '' }: BrandWordmarkProps) {
  return (
    <Link
      to={to}
      className={[
        'font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0',
        'hover:opacity-85 transition-opacity duration-150',
        className,
      ].join(' ')}
    >
      DuetBooth
    </Link>
  );
}

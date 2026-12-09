import { Link } from '../../router/RouterProvider';
import { BrandLogoMark } from './BrandLogoMark';

export interface BrandWordmarkProps {
  to?: string;
  className?: string;
}

/**
 * Single-line geometric brand lockup (monogram + wordmark).
 * Adheres strictly to Top Bar Contract: never appends subtitles, badges, or dots.
 */
export function BrandWordmark({ to = '/', className = '' }: BrandWordmarkProps) {
  return (
    <Link
      to={to}
      className={[
        'inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0',
        'hover:opacity-85 transition-opacity duration-150',
        className,
      ].join(' ')}
    >
      <BrandLogoMark size={28} />
      <span>DuetBooth</span>
    </Link>
  );
}

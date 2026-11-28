import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useRouter } from '../../router/RouterProvider';
import { BrandWordmark } from './BrandWordmark';
import { Button } from '../ui/Button';

const LANDING_LINKS = [
  { label: 'Experience', to: '#experience' },
  { label: 'Layouts', to: '#layouts' },
  { label: 'Darkroom', to: '#darkroom' },
  { label: 'Safety', to: '#safety' },
] as const;

/**
 * Strict 3-zone Top Bar Contract:
 * [Brand wordmark] — [4 single-line text links] — [1 primary CTA]
 */
export function LandingHeader() {
  const { navigate } = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 bg-canvas/95 backdrop-blur-sm border-b border-hairline">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        <BrandWordmark to="/" />

        <nav
          aria-label="Landing sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-muted"
        >
          {LANDING_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="hover:text-ink hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate('/home')}
            className="hidden sm:inline-flex"
          >
            Enter Studio
          </Button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="md:hidden bg-surface border-b border-hairline px-4 py-4 space-y-2 shadow-overlay">
          <nav aria-label="Mobile landing navigation" className="flex flex-col gap-1">
            {LANDING_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-11 px-3 flex items-center text-sm font-medium text-ink-secondary hover:text-ink hover:bg-subtle rounded-lg transition-colors duration-150"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="pt-2 border-t border-hairline">
            <Button
              variant="primary"
              size="md"
              className="w-full"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/home');
              }}
            >
              Enter Studio
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}

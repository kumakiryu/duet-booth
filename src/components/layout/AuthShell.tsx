import type { ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../theme/ThemeProvider';
import { BrandWordmark } from './BrandWordmark';
import { StudioImage } from '../ui/StudioImage';

const AUTH_STUDIO_IMAGE = '/src/assets/images/hero_duet_photobooth_1795710908783.jpg';

export interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const { isDarkroom, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Left Form Pane */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-6">
        <header className="flex items-center justify-between gap-4">
          <BrandWordmark to="/" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDarkroom ? 'Switch to Warm Studio Light theme' : 'Switch to Darkroom Capture Mode'
            }
            className="inline-flex items-center gap-2 min-h-10 px-3 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            {isDarkroom ? (
              <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isDarkroom ? 'Studio Light' : 'Darkroom'}</span>
          </button>
        </header>

        <main className="w-full max-w-md mx-auto py-10 space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-muted leading-relaxed">{subtitle}</p>
          </div>
          {children}
        </main>

        <footer className="text-xs text-muted flex flex-wrap items-center gap-2">
          <span>18+ platform</span>
          <span aria-hidden="true">·</span>
          <span>Explicit camera consent</span>
          <span aria-hidden="true">·</span>
          <span>Private-by-default gallery</span>
        </footer>
      </div>

      {/* Right Editorial Studio Frame */}
      <aside className="hidden lg:flex lg:col-span-6 relative bg-subtle border-l border-hairline overflow-hidden">
        <StudioImage
          src={AUTH_STUDIO_IMAGE}
          alt="Two friends laughing together in a bright minimalist photobooth studio"
          fallbackLabel="DuetBooth Studio Preview"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-10 text-white">
          <p className="font-display text-2xl font-semibold tracking-tight max-w-md">
            Meet through shared sparks. Capture the moment together.
          </p>
          <p className="text-sm text-white/80 mt-2 max-w-md leading-relaxed">
            Every photobooth session starts with mutual acceptance, verified 18+ accounts, and
            explicit hardware permission.
          </p>
        </div>
      </aside>
    </div>
  );
}

import type { ReactNode } from 'react';
import { ArrowLeft, Camera, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../theme/ThemeProvider';
import { useRouter } from '../../router/RouterProvider';
import { BrandWordmark } from './BrandWordmark';

export interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const { isDarkroom, toggleTheme } = useTheme();
  const { navigate } = useRouter();

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Left Form Pane */}
      <div className="lg:col-span-6 flex flex-col justify-between px-5 sm:px-10 lg:px-14 pt-safe pb-safe py-5 sm:py-6">
        <header className="flex items-center justify-between gap-4">
          {/* Desktop wordmark */}
          <div className="hidden lg:block">
            <BrandWordmark to="/" />
          </div>

          {/* Mobile compact native-style back + camera glyph */}
          <div className="flex lg:hidden items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="Back to welcome"
              className="w-11 h-11 -ml-1.5 rounded-full inline-flex items-center justify-center text-ink hover:bg-subtle active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="inline-flex items-center gap-2">
              <span
                className="w-7 h-7 rounded-lg bg-shutter/12 text-shutter inline-flex items-center justify-center"
                aria-hidden="true"
              >
                <Camera className="w-3.5 h-3.5" />
              </span>
              <span className="font-display text-base font-bold tracking-tight text-ink">
                DuetBooth
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDarkroom ? 'Switch to Warm Studio Light theme' : 'Switch to Darkroom Capture Mode'
            }
            className="inline-flex items-center gap-2 min-h-11 px-3 rounded-xl text-xs font-medium text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            {isDarkroom ? (
              <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isDarkroom ? 'Studio Light' : 'Darkroom'}</span>
          </button>
        </header>

        <main className="w-full max-w-md mx-auto py-7 sm:py-10 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-muted leading-relaxed">{subtitle}</p>
          </div>
          {children}
        </main>

        <footer className="text-xs text-muted flex flex-wrap items-center gap-2 pb-2">
          <span>Respectful community</span>
          <span aria-hidden="true">·</span>
          <span>Explicit camera consent</span>
          <span aria-hidden="true">·</span>
          <span>Private-by-default gallery</span>
        </footer>
      </div>

      {/* Right Editorial Studio Print Composition (No AI Images) */}
      <aside className="hidden lg:flex lg:col-span-6 flex-col justify-between bg-subtle border-l border-hairline p-12 xl:p-16">
        <div className="flex items-center justify-between text-xs text-muted">
          <span className="font-medium text-ink">DuetBooth Studio</span>
          <span className="font-mono tabular-nums">Live Booth · Private Prints</span>
        </div>

        {/* Minimalist Architectural Print & Photostrip Motif */}
        <div className="my-auto py-8 flex items-center justify-center gap-6">
          <div className="w-[144px] rounded-xl bg-surface border border-hairline-strong p-3 pb-5 shadow-[var(--shadow-card)]">
            <div className="grid grid-rows-4 gap-2 aspect-[1/2.3]">
              {[1, 2, 3, 4].map((slot) => (
                <div
                  key={slot}
                  className="rounded-md bg-subtle border border-hairline grid grid-cols-2 gap-px p-0.5"
                >
                  <div className="bg-canvas/70 rounded-[3px] flex items-center justify-center font-mono text-[9px] text-muted tabular-nums">
                    0{slot}A
                  </div>
                  <div className="bg-surface rounded-[3px] flex items-center justify-center font-mono text-[9px] text-muted tabular-nums">
                    0{slot}B
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-center font-mono text-[9px] tracking-[0.14em] text-muted">
              DUETBOOTH
            </p>
          </div>

          <div className="w-[220px] rounded-xl bg-surface border border-hairline-strong p-4 pb-10 shadow-[var(--shadow-card)] space-y-3">
            <div className="grid grid-cols-2 gap-2 aspect-[4/3]">
              <div className="rounded-md bg-subtle border border-hairline flex items-center justify-center font-mono text-[10px] text-muted">
                CAM A
              </div>
              <div className="rounded-md bg-subtle border border-hairline flex items-center justify-center font-mono text-[10px] text-muted">
                CAM B
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-muted">
              <span>2×1 DUET</span>
              <span>SYNC 3-2-1</span>
            </div>
          </div>
        </div>

        <div className="space-y-4 max-w-md">
          <p className="font-display text-2xl font-semibold tracking-tight text-ink">
            Meet through shared sparks. Capture the moment together.
          </p>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Match through shared hobbies or jump into Random Match—with clear camera controls and a
            private gallery built in from the start.
          </p>
        </div>
      </aside>
    </div>
  );
}

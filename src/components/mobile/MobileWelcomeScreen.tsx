import { useEffect, useState } from 'react';
import { ArrowRight, Camera, Lock, Moon, Sparkles, Sun } from 'lucide-react';
import { Link, useRouter } from '../../router/RouterProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { useAuth } from '../../auth/AuthProvider';

type PreviewPresetId = 'strip' | 'duet' | 'polaroid';

const PREVIEW_PRESETS: ReadonlyArray<{
  id: PreviewPresetId;
  label: string;
  caption: string;
  slots: number;
}> = [
  { id: 'strip', label: '4-Strip', caption: 'Synced 3-2-1 booth strip', slots: 4 },
  { id: 'duet', label: '2×1 Duet', caption: 'Side-by-side live portrait', slots: 2 },
  { id: 'polaroid', label: 'Instant', caption: 'Archival caption print', slots: 1 },
];

/**
 * Native mobile welcome deck displayed on `/` when running as a Capacitor APK,
 * standalone installed PWA, or `?mobileApp=1` preview—replacing the long scrolling
 * desktop marketing website with a thumb-first pocket studio entry.
 */
export function MobileWelcomeScreen() {
  const { navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const { firebaseUser, accountBundle, authLoading } = useAuth();
  const [preset, setPreset] = useState<PreviewPresetId>('strip');

  // Signed-in onboarded users jump straight into the mobile studio instead of landing on welcome
  useEffect(() => {
    if (authLoading) return;
    if (firebaseUser && accountBundle?.account.onboardingCompleted) {
      navigate('/home', { replace: true });
    }
  }, [authLoading, firebaseUser, accountBundle, navigate]);

  const activePreset =
    PREVIEW_PRESETS.find((item) => item.id === preset) ?? PREVIEW_PRESETS[0];

  return (
    <div
      data-testid="mobile-welcome-screen"
      className="min-h-[100dvh] bg-[#0E0F12] text-[#F4F4F5] flex flex-col justify-between pt-safe pb-safe px-5 py-5 selection:bg-[#F43F5E]/25"
    >
      {/* Minimal Native Top Row */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="w-8 h-8 rounded-xl bg-[#16181D] border border-white/10 inline-flex items-center justify-center text-[#F43F5E]"
            aria-hidden="true"
          >
            <Camera className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            DuetBooth
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            isDarkroom ? 'Switch to Warm Studio Light theme' : 'Switch to Darkroom Capture Mode'
          }
          className="w-11 h-11 rounded-full bg-[#16181D] border border-white/10 inline-flex items-center justify-center text-[#D4D4D8] active:scale-95 transition-transform cursor-pointer"
        >
          {isDarkroom ? (
            <Sun className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Center Pocket Viewfinder Stage */}
      <main className="flex-1 flex flex-col justify-center py-6 gap-5 max-w-md w-full mx-auto">
        <div className="rounded-3xl bg-[#16181D] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#9B9DA6]">
            <span className="font-medium text-[#F4F4F5]">Pocket Viewfinder</span>
            <span className="font-mono tabular-nums">{activePreset.caption}</span>
          </div>

          {/* Interactive Print Geometry Preview */}
          <div className="h-[228px] rounded-2xl bg-[#0E0F12] border border-white/8 flex items-center justify-center p-4 overflow-hidden">
            {preset === 'strip' ? (
              <div className="w-[116px] rounded-xl bg-[#F8F7F4] p-2 pb-3 shadow-lg">
                <div className="grid grid-rows-4 gap-1.5 h-[160px]">
                  {[1, 2, 3, 4].map((slot) => (
                    <div
                      key={slot}
                      className="rounded-[4px] bg-[#E5E2DC] grid grid-cols-2 gap-px p-0.5"
                    >
                      <div className="rounded-[2px] bg-[#D6D2C9] flex items-center justify-center font-mono text-[8px] text-[#44403C]">
                        0{slot}A
                      </div>
                      <div className="rounded-[2px] bg-[#F1EFEA] flex items-center justify-center font-mono text-[8px] text-[#44403C]">
                        0{slot}B
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-center font-mono text-[8px] tracking-[0.14em] text-[#6B6660]">
                  DUETBOOTH
                </p>
              </div>
            ) : preset === 'duet' ? (
              <div className="w-[228px] rounded-xl bg-[#F8F7F4] p-3 pb-4 shadow-lg space-y-2.5">
                <div className="grid grid-cols-2 gap-2 aspect-[4/3]">
                  <div className="rounded-lg bg-[#E5E2DC] flex flex-col items-center justify-center gap-1 text-[#44403C]">
                    <span className="font-mono text-[10px]">CAM A</span>
                    <span className="text-[10px] text-[#6B6660]">You</span>
                  </div>
                  <div className="rounded-lg bg-[#EFECE6] flex flex-col items-center justify-center gap-1 text-[#44403C]">
                    <span className="font-mono text-[10px]">CAM B</span>
                    <span className="text-[10px] text-[#6B6660]">Partner</span>
                  </div>
                </div>
                <div className="flex items-center justify-between font-mono text-[9px] text-[#6B6660]">
                  <span>2×1 DUET</span>
                  <span>SYNC 3-2-1</span>
                </div>
              </div>
            ) : (
              <div className="w-[158px] rounded-xl bg-[#F8F7F4] p-3 pb-8 shadow-lg">
                <div className="aspect-square rounded-lg bg-[#E5E2DC] grid grid-cols-2 gap-px p-1">
                  <div className="rounded-md bg-[#D6D2C9] flex items-center justify-center font-mono text-[10px] text-[#44403C]">
                    YOU
                  </div>
                  <div className="rounded-md bg-[#F1EFEA] flex items-center justify-center font-mono text-[10px] text-[#44403C]">
                    DUET
                  </div>
                </div>
                <p className="mt-2.5 text-center font-mono text-[9px] tracking-[0.14em] text-[#6B6660]">
                  INSTANT PRINT
                </p>
              </div>
            )}
          </div>

          {/* Interactive Format Selector */}
          <div
            role="tablist"
            aria-label="Preview booth formats"
            className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0E0F12] border border-white/8"
          >
            {PREVIEW_PRESETS.map((item) => {
              const active = item.id === preset;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPreset(item.id)}
                  className={[
                    'min-h-10 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[#262932] text-white'
                      : 'text-[#9B9DA6] hover:text-white',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Concise Mobile Headline + Value Props */}
        <div className="space-y-3 px-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-white leading-[1.12]">
            Your pocket duet photobooth.
          </h1>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Meet through shared interests, pose together in real time, and keep every strip
            private by default.
          </p>
          <div className="flex items-center gap-3 text-xs text-[#9B9DA6] pt-0.5">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F43F5E]" aria-hidden="true" />
              Interest match
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
              Mutual consent
            </span>
          </div>
        </div>
      </main>

      {/* Bottom Thumb-Zone Action Dock */}
      <footer className="max-w-md w-full mx-auto space-y-3 pt-2">
        {firebaseUser ? (
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="w-full h-12 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
          >
            <span>Continue to Studio</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="w-full h-12 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
            >
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full h-12 rounded-2xl bg-[#16181D] hover:bg-[#1E2027] border border-white/12 text-white font-semibold text-sm flex items-center justify-center active:scale-[0.98] transition-transform cursor-pointer"
            >
              Sign In
            </button>
          </>
        )}

        <div className="flex items-center justify-center gap-4 pt-1 text-xs text-[#9B9DA6]">
          <Link to="/privacy" className="py-1 hover:text-white transition-colors">
            Privacy
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/safety" className="py-1 hover:text-white transition-colors">
            Safety
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/support" className="py-1 hover:text-white transition-colors">
            Support
          </Link>
        </div>
      </footer>
    </div>
  );
}

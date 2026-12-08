import { useEffect, useState } from 'react';
import { hideNativeSplashScreen, isNativeApp } from '../../lib/native-bridge';
import { isMobileAppExperience, shouldSkipSplashOverlay } from '../../lib/mobile-experience';

interface AppSplashScreenProps {
  /** Signals that initial auth hydration has settled. */
  ready: boolean;
  /** Optional subtle status hint when network sync takes >900ms. */
  statusMessage?: string | null;
}

/**
 * Smooth brand splash overlay that eliminates jarring skeleton flashes on app launch
 * and hands off seamlessly from Capacitor's native splash screen on Android & iOS.
 * Only animates compositor properties (transform, opacity) and respects reduced motion.
 */
export function AppSplashScreen({ ready, statusMessage }: AppSplashScreenProps) {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'gone'>(() => {
    if (typeof window === 'undefined') return 'gone';
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (shouldSkipSplashOverlay({ search: window.location.search, reducedMotion: reduced })) {
      return 'gone';
    }
    return 'visible';
  });
  const [minElapsed, setMinElapsed] = useState(false);
  const [maxElapsed, setMaxElapsed] = useState(false);
  const [showStatusHint, setShowStatusHint] = useState(false);

  const mobileApp = isMobileAppExperience();
  const nativeRuntime = isNativeApp();

  // Hand off seamlessly from the native Android/iOS splash screen on first paint
  useEffect(() => {
    if (!nativeRuntime) return;
    const raf = window.requestAnimationFrame(() => {
      void hideNativeSplashScreen();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [nativeRuntime]);

  useEffect(() => {
    if (phase === 'gone') return;

    const minDurationMs = mobileApp ? 560 : 380;
    const minTimer = window.setTimeout(() => setMinElapsed(true), minDurationMs);
    const hintTimer = window.setTimeout(() => setShowStatusHint(true), 950);
    const maxTimer = window.setTimeout(() => setMaxElapsed(true), 2200);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(hintTimer);
      window.clearTimeout(maxTimer);
    };
  }, [mobileApp, phase]);

  useEffect(() => {
    if (phase !== 'visible') return;
    if ((ready && minElapsed) || maxElapsed) {
      setPhase('exiting');
    }
  }, [phase, ready, minElapsed, maxElapsed]);

  useEffect(() => {
    if (phase !== 'exiting') return;
    const doneTimer = window.setTimeout(() => {
      setPhase('gone');
    }, 340);
    return () => window.clearTimeout(doneTimer);
  }, [phase]);

  if (phase === 'gone') {
    return null;
  }

  // Native APK uses #0E0F12 to match Capacitor's native Android/iOS splash background seamlessly
  const surfaceClass = nativeRuntime
    ? 'bg-[#0E0F12] text-[#F4F4F5]'
    : 'bg-canvas text-ink';

  return (
    <div
      data-testid="app-splash-screen"
      data-phase={phase}
      aria-hidden={phase === 'exiting'}
      role="status"
      aria-label="Opening DuetBooth"
      className={[
        'fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 select-none',
        surfaceClass,
        'transition-[opacity,transform] duration-[340ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform]',
        phase === 'exiting'
          ? 'opacity-0 scale-[1.03] pointer-events-none'
          : 'opacity-100 scale-100',
      ].join(' ')}
    >
      <div className="flex flex-col items-center gap-6">
        {/* Dual-Frame Aperture Emblem */}
        <div className="relative w-20 h-20 flex items-center justify-center">
          <svg
            viewBox="0 0 80 80"
            className="w-20 h-20 overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            {/* Left frame sliding cleanly into duet alignment */}
            <rect
              x="12"
              y="18"
              width="28"
              height="40"
              rx="8"
              stroke="currentColor"
              strokeWidth="2.2"
              className="opacity-35 splash-frame-left"
            />
            {/* Right frame */}
            <rect
              x="40"
              y="22"
              width="28"
              height="40"
              rx="8"
              stroke="currentColor"
              strokeWidth="2.2"
              className="opacity-90 splash-frame-right"
            />
            {/* Rose shutter center accent */}
            <circle
              cx="40"
              cy="40"
              r="7"
              fill={nativeRuntime ? '#F43F5E' : 'var(--color-shutter)'}
              className="splash-shutter-mark"
            />
          </svg>
        </div>

        {/* Brand Wordmark */}
        <div className="text-center space-y-1.5">
          <p className="font-display text-2xl font-bold tracking-tight">DuetBooth</p>
          <p
            className={[
              'text-xs transition-opacity duration-200',
              nativeRuntime ? 'text-[#9B9DA6]' : 'text-muted',
            ].join(' ')}
          >
            {showStatusHint && statusMessage ? statusMessage : 'Live social photobooth'}
          </p>
        </div>

        {/* Smooth Hairline Progress Sweep */}
        <div
          className={[
            'w-28 h-[2px] rounded-full overflow-hidden',
            nativeRuntime ? 'bg-white/10' : 'bg-hairline',
          ].join(' ')}
        >
          <div
            className="h-full w-full origin-left splash-progress-sweep"
            style={{ backgroundColor: nativeRuntime ? '#F43F5E' : 'var(--color-shutter)' }}
          />
        </div>
      </div>
    </div>
  );
}

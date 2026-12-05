import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';
import { Button } from '../ui/Button';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'drawer' | 'header' | 'banner';
  onAction?: () => void;
}

export function PWAInstallButton({ variant = 'sidebar', onAction }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    setShowGuide(true);
  };

  const label = isInstallable
    ? 'Install App'
    : isIOS
      ? 'Install on iOS'
      : isAndroid
        ? 'Install on Android'
        : 'Get Mobile App';

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-shutter hover:bg-shutter-tint transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </button>
      ) : variant === 'drawer' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-shutter hover:bg-shutter-tint transition-colors duration-150 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </button>
      ) : variant === 'header' ? (
        <Button
          variant="secondary"
          size="md"
          icon={<Smartphone className="w-4 h-4" />}
          onClick={handleClick}
        >
          {label}
        </Button>
      ) : (
        <Button
          variant="primary"
          size="sm"
          icon={<Download className="w-4 h-4" />}
          onClick={handleClick}
        >
          {label}
        </Button>
      )}

      {showGuide ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install duet-booth on Android or iOS"
            className="w-full max-w-md rounded-2xl bg-surface border border-hairline p-6 shadow-overlay space-y-5 text-ink"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="duet-booth app icon"
                  className="w-11 h-11 rounded-xl shrink-0"
                />
                <div>
                  <h3 className="font-display text-lg font-semibold leading-tight">
                    Install duet-booth
                  </h3>
                  <p className="text-xs text-muted mt-0.5">
                    Fullscreen home screen app for iPhone, iPad &amp; Android
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-subtle/70 border border-hairline p-4 space-y-2">
                <div className="font-semibold text-ink flex items-center gap-2">
                  <Share className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
                  <span>iPhone &amp; iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-ink-secondary text-[13px] leading-relaxed">
                  <li>
                    Open this page in <strong>Safari</strong> and tap the <strong>Share</strong>{' '}
                    icon in the bottom bar.
                  </li>
                  <li>
                    Scroll down and tap{' '}
                    <span className="inline-flex items-center gap-1 font-medium text-ink">
                      <PlusSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      Add to Home Screen
                    </span>
                    .
                  </li>
                  <li>
                    Tap <strong>Add</strong> — duet-booth launches fullscreen with camera &amp; mic
                    support.
                  </li>
                </ol>
              </div>

              <div className="rounded-xl bg-subtle/70 border border-hairline p-4 space-y-2">
                <div className="font-semibold text-ink flex items-center gap-2">
                  <Download className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
                  <span>Android (Chrome)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-ink-secondary text-[13px] leading-relaxed">
                  <li>
                    Open this page in <strong>Chrome</strong> (outside embedded previews) and tap
                    the <strong>⋮</strong> menu.
                  </li>
                  <li>
                    Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </li>
                  <li>Confirm to add the duet-booth icon to your Android launcher.</li>
                </ol>
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="primary" size="md" onClick={() => setShowGuide(false)}>
                Got it
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

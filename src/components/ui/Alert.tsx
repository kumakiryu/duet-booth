import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps {
  tone?: AlertTone;
  title: string;
  children: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<AlertTone, { container: string; icon: ReactNode; label: string }> = {
  info: {
    container: 'bg-cobalt-tint border-hairline text-ink',
    icon: <Info className="w-4 h-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />,
    label: 'Notice',
  },
  success: {
    container: 'bg-consent-tint border-hairline text-ink',
    icon: <CheckCircle2 className="w-4 h-4 text-consent shrink-0 mt-0.5" aria-hidden="true" />,
    label: 'Confirmed',
  },
  warning: {
    container: 'bg-warning-tint border-hairline text-ink',
    icon: <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />,
    label: 'Important',
  },
  danger: {
    container: 'bg-danger-tint border-hairline text-ink',
    icon: <ShieldAlert className="w-4 h-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />,
    label: 'Restricted',
  },
};

/**
 * Semantic inline callout using subtle all-around hairline borders and paired
 * icon + text hierarchy (no thick left accent stripes, no hue-only signaling).
 */
export function Alert({ tone = 'info', title, children, className = '' }: AlertProps) {
  const style = TONE_STYLES[tone];

  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'note'}
      className={['flex items-start gap-3 p-4 rounded-xl border', style.container, className].join(' ')}
    >
      {style.icon}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <div className="text-sm text-ink-secondary mt-1 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

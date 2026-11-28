import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: ReactNode;
  kicker?: string;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
}

export function EmptyState({
  icon,
  kicker,
  title,
  description,
  action,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 p-6 sm:p-8 rounded-2xl bg-surface border border-hairline">
      <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle text-ink">
        {icon}
      </div>
      <div className="space-y-1.5 max-w-xl">
        {kicker ? <p className="text-xs font-medium text-muted">{kicker}</p> : null}
        <h2 className="text-lg font-semibold text-ink tracking-tight">{title}</h2>
        <p className="text-sm text-muted leading-relaxed">{description}</p>
      </div>
      {action || secondaryAction ? (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}

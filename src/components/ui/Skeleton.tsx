export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={['rounded-lg bg-subtle animate-pulse', className].join(' ')}
    />
  );
}

export function PageLoadingFallback({ message }: { message?: string | null }) {
  return (
    <div
      role="status"
      aria-label={message || 'Loading view'}
      className="w-full max-w-5xl mx-auto px-6 py-10 space-y-6"
    >
      <span className="sr-only">{message || 'Loading view…'}</span>
      {message ? (
        <p className="text-sm text-muted font-medium" data-testid="loading-status-message">
          {message}
        </p>
      ) : null}
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
      </div>
    </div>
  );
}

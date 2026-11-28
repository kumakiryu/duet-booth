import { useState, type ImgHTMLAttributes } from 'react';
import { Camera } from 'lucide-react';

export interface StudioImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel: string;
}

/**
 * Resilient image component enforcing referrerPolicy="no-referrer" and a
 * zero-broken-image studio fallback container.
 */
export function StudioImage({
  src,
  alt,
  fallbackLabel,
  className = '',
  ...rest
}: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel}
        className={[
          'flex flex-col items-center justify-center gap-2 bg-subtle text-muted p-6 text-center',
          className,
        ].join(' ')}
      >
        <Camera className="w-6 h-6 text-muted" aria-hidden="true" />
        <span className="text-xs font-medium text-muted">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
}

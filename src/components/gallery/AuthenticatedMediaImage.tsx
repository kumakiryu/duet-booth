import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { fetchAuthenticatedMediaBlob } from '../../lib/gallery-client';

interface AuthenticatedMediaImageProps {
  assetId: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  testId?: string;
}

/**
 * Loads a private DuetBooth photo asset through GET /api/media/:assetId
 * using an Authorization: Bearer Firebase ID token header and renders it via
 * a short-lived local Object URL that is revoked immediately on cleanup.
 */
export function AuthenticatedMediaImage({
  assetId,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'w-full h-full',
  testId,
}: AuthenticatedMediaImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    const controller = new AbortController();

    setLoading(true);
    setError(null);
    setObjectUrl(null);

    void fetchAuthenticatedMediaBlob(assetId, { signal: controller.signal })
      .then(({ blob }) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to load image.');
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [assetId]);

  if (loading) {
    return (
      <div
        className={`animate-pulse bg-subtle flex items-center justify-center ${containerClassName}`}
        aria-busy="true"
        aria-label={`Loading ${alt}`}
      />
    );
  }

  if (error || !objectUrl) {
    return (
      <div
        className={`bg-subtle text-muted flex flex-col items-center justify-center gap-1.5 p-4 text-center ${containerClassName}`}
        role="img"
        aria-label={`${alt} unavailable`}
      >
        <ImageOff className="w-5 h-5 opacity-70" aria-hidden="true" />
        <span className="text-xs leading-snug max-w-[180px]">{error || 'Preview unavailable'}</span>
      </div>
    );
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      className={className}
      loading="lazy"
      data-testid={testId}
    />
  );
}

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ImageOff } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { fetchAuthenticatedMediaBlob } from '../../lib/gallery-client';
import { getCachedMediaUrl, loadCachedMediaUrl } from '../../lib/media-cache';

interface AuthenticatedMediaImageProps {
  assetId: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  imgStyle?: CSSProperties;
  testId?: string;
  /** Load immediately without waiting for viewport intersection (use for highlights & lightboxes) */
  priority?: boolean;
}

/**
 * Loads a private DuetBooth photo asset through GET /api/media/:assetId using an
 * Authorization: Bearer Firebase ID token header and renders it via a user-scoped
 * in-memory LRU Object URL cache (revoked automatically on sign-out, account change,
 * deletion, or TTL expiry).
 */
export function AuthenticatedMediaImage({
  assetId,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'w-full h-full',
  imgStyle,
  testId,
  priority = false,
}: AuthenticatedMediaImageProps) {
  const { firebaseUser } = useAuth();
  const scopeId = firebaseUser?.uid ?? '';
  const containerRef = useRef<HTMLDivElement | null>(null);

  const initialHit = getCachedMediaUrl(scopeId, assetId);
  const [objectUrl, setObjectUrl] = useState<string | null>(initialHit);
  const [loading, setLoading] = useState(!initialHit);
  const [error, setError] = useState<string | null>(null);
  const [shouldLoad, setShouldLoad] = useState(Boolean(initialHit || priority));

  // Sync immediately if assetId or scopeId already has a warm cache hit
  useEffect(() => {
    const hit = getCachedMediaUrl(scopeId, assetId);
    if (hit) {
      setObjectUrl(hit);
      setLoading(false);
      setError(null);
      setShouldLoad(true);
      return;
    }
    setObjectUrl(null);
    setLoading(true);
    setError(null);
    setShouldLoad(priority);
  }, [assetId, scopeId, priority]);

  // Lazy-observe non-priority tiles so off-screen grid images don't starve visible photos
  useEffect(() => {
    if (shouldLoad || priority) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '250px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad, priority, assetId]);

  useEffect(() => {
    if (!shouldLoad || !assetId) return;

    const existingHit = getCachedMediaUrl(scopeId, assetId);
    if (existingHit) {
      setObjectUrl(existingHit);
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    const controller = new AbortController();

    setLoading(true);
    setError(null);

    const loadPromise = scopeId
      ? loadCachedMediaUrl(scopeId, assetId, async () => {
          const { blob } = await fetchAuthenticatedMediaBlob(assetId);
          return blob;
        })
      : fetchAuthenticatedMediaBlob(assetId, { signal: controller.signal }).then(({ blob }) =>
          URL.createObjectURL(blob)
        );

    let fallbackUrlToRevoke: string | null = null;

    void loadPromise
      .then((url) => {
        if (!active) {
          if (!scopeId) URL.revokeObjectURL(url);
          return;
        }
        if (!scopeId) {
          fallbackUrlToRevoke = url;
        }
        setObjectUrl(url);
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
      if (fallbackUrlToRevoke) {
        URL.revokeObjectURL(fallbackUrlToRevoke);
      }
    };
  }, [assetId, scopeId, shouldLoad]);

  if (loading) {
    return (
      <div
        ref={containerRef}
        className={`animate-pulse bg-subtle flex items-center justify-center ${containerClassName}`}
        aria-busy="true"
        aria-label={`Loading ${alt}`}
      />
    );
  }

  if (error || !objectUrl) {
    return (
      <div
        ref={containerRef}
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
      style={imgStyle}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      data-testid={testId}
    />
  );
}

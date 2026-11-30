import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  FolderOpen,
  Heart,
  Images,
  RefreshCw,
  Share2,
  Sliders,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useRouter } from '../router/RouterProvider';
import { useAuth } from '../auth/AuthProvider';
import { AuthenticatedMediaImage } from '../components/gallery/AuthenticatedMediaImage';
import { PhotoDetailModal } from '../components/gallery/PhotoDetailModal';
import { SharePhotoModal } from '../components/gallery/SharePhotoModal';
import { SharedAndConsentsView } from '../components/gallery/SharedAndConsentsView';
import type {
  AuthorizedPhotoDetailView,
  GalleryCollectionSummary,
  GalleryListResponse,
  OwnedPhotoListItem,
  PendingConsentRequestView,
  PhotoSharesOverviewResponse,
  SharedWithMeItem,
  StorageHealthStatus,
} from '../lib/gallery-client';
import { getPhotoboothLayout } from '../lib/photobooth/layouts';
import type { PhotoboothLayoutId } from '../lib/photobooth/types';
import {
  fetchCachedQuery,
  getCachedQuery,
  invalidateQueryPrefix,
} from '../lib/query-cache';

type GalleryTab = 'all' | 'sessions' | 'favorites' | 'shared' | 'consents';

function formatCardDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getLayoutLabel(layoutId: string): string {
  try {
    return getPhotoboothLayout(layoutId as PhotoboothLayoutId).name;
  } catch {
    return layoutId.replace(/_/g, ' ');
  }
}

function normalizeCollections(raw: unknown): GalleryCollectionSummary[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry: unknown) => {
      if (typeof entry === 'string') {
        return { name: entry, count: 0 };
      }
      if (entry && typeof entry === 'object' && 'name' in entry) {
        const rec = entry as { name?: unknown; count?: unknown };
        return {
          name: typeof rec.name === 'string' ? rec.name : String(rec.name ?? ''),
          count: typeof rec.count === 'number' && Number.isFinite(rec.count) ? rec.count : 0,
        };
      }
      return null;
    })
    .filter((c): c is GalleryCollectionSummary => Boolean(c && c.name));
}

export function GalleryPage() {
  const { navigate } = useRouter();
  const { firebaseUser, apiFetch } = useAuth();
  const { pushToast } = useToast();
  const uid = firebaseUser?.uid ?? null;

  const initialOwned = getCachedQuery<GalleryListResponse>(uid, '/api/photos?filter=all&limit=18');
  const initialShares = getCachedQuery<PhotoSharesOverviewResponse>(uid, '/api/photo-shares');
  const initialStorage = getCachedQuery<StorageHealthStatus>(uid, '/api/gallery/storage-status');

  const [activeTab, setActiveTab] = useState<GalleryTab>('all');
  const [selectedCollection, setSelectedCollection] = useState<string>('');
  const [collections, setCollections] = useState<GalleryCollectionSummary[]>(() =>
    normalizeCollections(initialOwned?.collections)
  );
  const [photos, setPhotos] = useState<OwnedPhotoListItem[]>(() => initialOwned?.items ?? []);
  const [nextCursor, setNextCursor] = useState<string | null>(() => initialOwned?.nextCursor ?? null);
  const [loading, setLoading] = useState(() => !initialOwned);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sharing & Consent state
  const [sharedWithMe, setSharedWithMe] = useState<SharedWithMeItem[]>(
    () => initialShares?.sharedWithMe ?? []
  );
  const [pendingConsents, setPendingConsents] = useState<PendingConsentRequestView[]>(
    () => initialShares?.pendingConsents ?? []
  );
  const [loadingShares, setLoadingShares] = useState(() => !initialShares);

  // Storage health transparency
  const [storageStatus, setStorageStatus] = useState<StorageHealthStatus | null>(
    () => initialStorage ?? null
  );

  // Modals
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [detailRefreshSignal, setDetailRefreshSignal] = useState(0);
  const [shareModalPhoto, setShareModalPhoto] = useState<AuthorizedPhotoDetailView | null>(null);
  const [favoriteBusyId, setFavoriteBusyId] = useState<string | null>(null);
  const ownedRequestSeqRef = useRef(0);

  const loadStorageStatus = useCallback(
    async (force = false) => {
      const url = '/api/gallery/storage-status';
      const cached = force ? null : getCachedQuery<StorageHealthStatus>(uid, url);
      if (cached) {
        setStorageStatus(cached);
        return;
      }
      try {
        const status = await fetchCachedQuery<StorageHealthStatus>(
          uid,
          url,
          () => apiFetch<StorageHealthStatus>(url),
          { force }
        );
        setStorageStatus(status);
      } catch {
        // Non-blocking status probe
      }
    },
    [apiFetch, uid]
  );

  const loadShares = useCallback(
    async (force = false) => {
      const url = '/api/photo-shares';
      const cached = force ? null : getCachedQuery<PhotoSharesOverviewResponse>(uid, url);
      if (cached) {
        setSharedWithMe(cached.sharedWithMe);
        setPendingConsents(cached.pendingConsents);
        setLoadingShares(false);
      } else {
        setLoadingShares(true);
      }
      try {
        const data = await fetchCachedQuery<PhotoSharesOverviewResponse>(
          uid,
          url,
          () => apiFetch<PhotoSharesOverviewResponse>(url),
          { force }
        );
        setSharedWithMe(data.sharedWithMe);
        setPendingConsents(data.pendingConsents);
      } catch {
        // Handled gracefully when user opens Shared or Consents tab
      } finally {
        setLoadingShares(false);
      }
    },
    [apiFetch, uid]
  );

  const loadOwnedPhotos = useCallback(
    async (opts?: { cursor?: string | null; append?: boolean; force?: boolean }) => {
      const filterParam =
        activeTab === 'sessions'
          ? 'sessions'
          : activeTab === 'favorites'
            ? 'favorites'
            : 'all';

      const params = new URLSearchParams();
      params.set('filter', filterParam);
      params.set('limit', '18');
      if (selectedCollection) {
        params.set('collection', selectedCollection);
      }
      if (opts?.cursor) {
        params.set('cursor', opts.cursor);
      }

      const url = `/api/photos?${params.toString()}`;
      const seq = ++ownedRequestSeqRef.current;
      const cached =
        !opts?.append && !opts?.force ? getCachedQuery<GalleryListResponse>(uid, url) : null;

      if (opts?.append) {
        setLoadingMore(true);
      } else if (cached) {
        setCollections(normalizeCollections(cached.collections));
        setNextCursor(cached.nextCursor);
        setPhotos(cached.items);
        setLoading(false);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = opts?.append
          ? await apiFetch<GalleryListResponse>(url)
          : await fetchCachedQuery<GalleryListResponse>(
              uid,
              url,
              () => apiFetch<GalleryListResponse>(url),
              { force: opts?.force }
            );
        if (seq !== ownedRequestSeqRef.current) return;

        setCollections(normalizeCollections(data.collections));
        setNextCursor(data.nextCursor);
        if (opts?.append) {
          setPhotos((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...data.items.filter((item) => !seen.has(item.id))];
          });
        } else {
          setPhotos(data.items);
        }
      } catch (err) {
        if (seq !== ownedRequestSeqRef.current) return;
        if (!cached) {
          setError(err instanceof Error ? err.message : 'Unable to load your private gallery.');
        }
      } finally {
        if (seq === ownedRequestSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [activeTab, selectedCollection, apiFetch, uid]
  );

  useEffect(() => {
    void loadStorageStatus();
    if (activeTab !== 'shared' && activeTab !== 'consents') {
      void loadShares();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === 'shared' || activeTab === 'consents') {
      void loadShares();
    } else {
      void loadOwnedPhotos();
    }
  }, [activeTab, selectedCollection, loadOwnedPhotos, loadShares]);

  const handleToggleQuickFavorite = async (item: OwnedPhotoListItem) => {
    setFavoriteBusyId(item.id);
    try {
      const res = await apiFetch<{ photo: AuthorizedPhotoDetailView }>(
        `/api/photos/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isFavorite: !item.isFavorite }),
        }
      );
      invalidateQueryPrefix('/api/photos');
      setPhotos((prev) => {
        if (activeTab === 'favorites' && !res.photo.isFavorite) {
          return prev.filter((p) => p.id !== item.id);
        }
        return prev.map((p) => (p.id === item.id ? { ...p, isFavorite: res.photo.isFavorite } : p));
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not update favorite',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setFavoriteBusyId(null);
    }
  };

  const handlePhotoUpdated = (updated: AuthorizedPhotoDetailView) => {
    invalidateQueryPrefix('/api/photos');
    invalidateQueryPrefix('/api/photo-shares');
    setPhotos((prev) => {
      if (activeTab === 'favorites' && !updated.isFavorite) {
        return prev.filter((p) => p.id !== updated.id);
      }
      return prev.map((p) =>
        p.id === updated.id
          ? {
              ...p,
              title: updated.title,
              caption: updated.caption,
              collectionName: updated.collectionName,
              isFavorite: updated.isFavorite,
              activeShareCount: updated.activeShareCount,
              pendingShareCount: updated.pendingShareCount,
            }
          : p
      );
    });
    void loadShares(true);
  };

  const handlePhotoDeleted = (deletedPhotoId: string) => {
    invalidateQueryPrefix('/api/photos');
    invalidateQueryPrefix('/api/photo-shares');
    setPhotos((prev) => prev.filter((p) => p.id !== deletedPhotoId));
    void loadShares(true);
  };

  const tabs: readonly TabItem<GalleryTab>[] = [
    { id: 'all', label: 'All' },
    { id: 'sessions', label: 'With Friends' },
    { id: 'favorites', label: 'Favorites' },
    {
      id: 'shared',
      label: sharedWithMe.length > 0 ? `Shared (${sharedWithMe.length})` : 'Shared',
    },
    {
      id: 'consents',
      label:
        pendingConsents.length > 0
          ? `Requests (${pendingConsents.length})`
          : 'Requests',
    },
  ];

  const isOwnedTab = activeTab === 'all' || activeTab === 'sessions' || activeTab === 'favorites';

  return (
    <div className="space-y-6" data-testid="gallery-page">
      <PageHeader
        title="My Gallery"
        description="Your private photobooth strips, edits, and shared moments."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => {
                void loadStorageStatus(true);
                void loadShares(true);
                if (isOwnedTab) void loadOwnedPhotos({ force: true });
              }}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              icon={<Camera className="w-4 h-4" />}
              onClick={() => navigate('/booth/live')}
            >
              Take Photos
            </Button>
          </div>
        }
      />

      {/* Filter Tabs */}
      <div className="border-b border-hairline pb-4">
        <Tabs
          items={tabs}
          activeId={activeTab}
          onChange={(next) => {
            setActiveTab(next);
            if (next === 'shared' || next === 'consents') {
              setSelectedCollection('');
            }
          }}
          ariaLabel="Filter personal gallery"
        />
      </div>

      {/* Transparent Storage Notice (only prominent when unconfigured or non-production dev fallback) */}
      {storageStatus && !storageStatus.configured ? (
        <Alert tone="warning" title="Private Cloud Storage Setup Required">
          {storageStatus.notice} Set <code className="font-mono">SUPABASE_URL</code>,{' '}
          <code className="font-mono">SUPABASE_STORAGE_BUCKET=duet-booth</code>, and{' '}
          <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> in your private server
          environment secrets to enable saving new photos.
        </Alert>
      ) : storageStatus && storageStatus.provider === 'local_private' ? (
        <Alert tone="info" title="Development Private Storage Active">
          {storageStatus.notice}
        </Alert>
      ) : null}

      {/* Pending Dual-Consent Banner when browsing other tabs */}
      {pendingConsents.length > 0 && activeTab !== 'consents' ? (
        <Alert
          tone="info"
          title={`${pendingConsents.length} pending dual-consent share ${
            pendingConsents.length === 1 ? 'request' : 'requests'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Review and approve or decline pending two-person photo share requests before access
              is unlocked.
            </span>
            <Button size="sm" variant="secondary" onClick={() => setActiveTab('consents')}>
              Review Requests
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Collection Filter Bar (Owned Tabs Only) */}
      {isOwnedTab && collections.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by collection">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted mr-1">
            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Collections:
          </span>
          <button
            type="button"
            aria-pressed={selectedCollection === ''}
            onClick={() => setSelectedCollection('')}
            className={[
              'px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
              selectedCollection === ''
                ? 'bg-shutter text-shutter-ink border-shutter'
                : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink',
            ].join(' ')}
          >
            All
          </button>
          {collections.map((col) => (
            <button
              key={col.name}
              type="button"
              aria-pressed={selectedCollection === col.name}
              onClick={() => setSelectedCollection(col.name)}
              className={[
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
                selectedCollection === col.name
                  ? 'bg-shutter text-shutter-ink border-shutter'
                  : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink',
              ].join(' ')}
            >
              <span>{col.name}</span>
              {col.count > 0 ? (
                <span className="font-mono text-[11px] opacity-75">{col.count}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <Alert tone="danger" title="Could not load gallery">
          {error}
        </Alert>
      ) : null}

      {/* Main Content Area */}
      {activeTab === 'shared' || activeTab === 'consents' ? (
        loadingShares ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <Surface key={i} padding="md" className="space-y-3">
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </Surface>
            ))}
          </div>
        ) : (
          <SharedAndConsentsView
            mode={activeTab}
            sharedWithMe={sharedWithMe}
            pendingConsents={pendingConsents}
            onSelectPhoto={(photoId) => setSelectedPhotoId(photoId)}
            onRefresh={() => {
              invalidateQueryPrefix('/api/photo-shares');
              void loadShares(true);
            }}
          />
        )
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Surface key={i} padding="none" className="overflow-hidden">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-48" />
              </div>
            </Surface>
          ))}
        </div>
      ) : photos.length === 0 ? (
        <EmptyState
          icon={<Images className="w-5 h-5" aria-hidden="true" />}
          title={
            selectedCollection
              ? `No photos in "${selectedCollection}"`
              : activeTab === 'favorites'
                ? 'No favorites yet'
                : activeTab === 'sessions'
                  ? 'No friend sessions saved yet'
                  : 'Your gallery is empty'
          }
          description={
            selectedCollection
              ? 'Clear the collection filter or save a new strip into this collection.'
              : 'Snap a strip in the Photobooth or edit photos in the Photo Editor, then save them here.'
          }
          action={
            selectedCollection ? (
              <Button variant="secondary" onClick={() => setSelectedCollection('')}>
                Show All Collections
              </Button>
            ) : (
              <Button
                variant="primary"
                icon={<Camera className="w-4 h-4" />}
                onClick={() => navigate('/booth/live')}
              >
                Open Photobooth
              </Button>
            )
          }
          secondaryAction={
            <Button variant="secondary" onClick={() => navigate('/studio/preview')}>
              Photo Editor
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            data-testid="owned-gallery-grid"
          >
            {photos.map((item, idx) => {
              const previewAssetId = item.thumbnailAssetId || item.primaryAsset.id;
              return (
                <Surface
                  key={item.id}
                  padding="none"
                  className="overflow-hidden flex flex-col justify-between group hover:border-hairline-strong transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoId(item.id)}
                    className="block w-full text-left cursor-pointer focus-visible:outline-none"
                    data-testid={`gallery-card-${item.id}`}
                  >
                    <div className="aspect-[4/3] bg-subtle border-b border-hairline overflow-hidden">
                      <AuthenticatedMediaImage
                        assetId={previewAssetId}
                        alt={item.title || 'Private DuetBooth strip'}
                        priority={idx < 6}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <p className="text-[11px] font-mono text-muted truncate">
                        {formatCardDate(item.createdAt)} · {getLayoutLabel(item.layoutId)}
                        {item.coParticipant ? ` · with @${item.coParticipant.username}` : ''}
                      </p>
                      <h3 className="font-display text-sm font-semibold text-ink truncate">
                        {item.title || 'Untitled Photo'}
                      </h3>
                      <p className="text-xs text-muted truncate">
                        {item.collectionName}
                        {item.moderationStatus === 'restricted'
                          ? ' · Moderation restricted (sharing paused)'
                          : item.activeShareCount > 0
                            ? ` · Shared (${item.activeShareCount})`
                            : item.pendingShareCount > 0
                              ? ` · Pending consent (${item.pendingShareCount})`
                              : ' · Private'}
                      </p>
                    </div>
                  </button>

                  <div className="px-4 py-2.5 border-t border-hairline flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={favoriteBusyId === item.id}
                      onClick={() => void handleToggleQuickFavorite(item)}
                      aria-label={item.isFavorite ? 'Remove favorite' : 'Favorite photo'}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          item.isFavorite ? 'fill-shutter text-shutter' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.isFavorite ? 'Favorited' : 'Favorite'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/studio/${encodeURIComponent(item.id)}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer"
                      >
                        <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPhotoId(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-shutter hover:underline cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Details</span>
                      </button>
                    </div>
                  </div>
                </Surface>
              );
            })}
          </div>

          {nextCursor ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                loading={loadingMore}
                onClick={() => void loadOwnedPhotos({ cursor: nextCursor, append: true })}
              >
                Load More Photos
              </Button>
            </div>
          ) : null}
        </div>
      )}

      {/* Photo Detail & Management Lightbox */}
      <PhotoDetailModal
        photoId={selectedPhotoId}
        onClose={() => setSelectedPhotoId(null)}
        onPhotoUpdated={handlePhotoUpdated}
        onPhotoDeleted={handlePhotoDeleted}
        onReferenceRemoved={() => {
          invalidateQueryPrefix('/api/photo-shares');
          void loadShares(true);
        }}
        onOpenShareModal={(photo) => setShareModalPhoto(photo)}
        refreshSignal={detailRefreshSignal}
      />

      {/* Consent-Gated Mutual Share Modal */}
      <SharePhotoModal
        open={Boolean(shareModalPhoto)}
        photo={shareModalPhoto}
        onClose={() => setShareModalPhoto(null)}
        onShared={() => {
          invalidateQueryPrefix('/api/photos');
          invalidateQueryPrefix('/api/photo-shares');
          setDetailRefreshSignal((n) => n + 1);
          void loadShares(true);
          if (isOwnedTab) void loadOwnedPhotos({ force: true });
        }}
      />
    </div>
  );
}

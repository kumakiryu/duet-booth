import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Flag,
  Heart,
  Lock,
  Newspaper,
  Share2,
  Sliders,
  Trash2,
  UserMinus,
  X,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { AuthenticatedMediaImage } from './AuthenticatedMediaImage';
import { ReportUserModal } from '../social/ProfileDetailModal';
import { useAuth } from '../../auth/AuthProvider';
import { useRouter } from '../../router/RouterProvider';
import { useToast } from '../ui/Toast';
import {
  downloadAuthenticatedMedia,
  formatPhotoBytes,
  formatProviderLabel,
  type AuthorizedPhotoDetailView,
  type PhotoShareView,
} from '../../lib/gallery-client';
import { getPhotoboothLayout } from '../../lib/photobooth/layouts';
import type { PhotoboothLayoutId } from '../../lib/photobooth/types';

interface PhotoDetailModalProps {
  photoId: string | null;
  onClose: () => void;
  onPhotoUpdated: (photo: AuthorizedPhotoDetailView) => void;
  onPhotoDeleted: (photoId: string) => void;
  onReferenceRemoved?: (shareId: string) => void;
  onOpenShareModal: (photo: AuthorizedPhotoDetailView) => void;
  refreshSignal?: number;
}

function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatShareStatus(status: PhotoShareView['status']): string {
  switch (status) {
    case 'active':
      return 'Active Access';
    case 'pending_consent':
      return 'Awaiting Dual Consent';
    case 'declined':
      return 'Declined';
    case 'revoked':
      return 'Revoked';
    case 'removed_by_recipient':
      return 'Removed by Recipient';
  }
}

export function PhotoDetailModal({
  photoId,
  onClose,
  onPhotoUpdated,
  onPhotoDeleted,
  onReferenceRemoved,
  onOpenShareModal,
  refreshSignal = 0,
}: PhotoDetailModalProps) {
  const { apiFetch } = useAuth();
  const { navigate } = useRouter();
  const { pushToast } = useToast();

  const [photo, setPhoto] = useState<AuthorizedPhotoDetailView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inline metadata editing (owner only)
  const [editingMeta, setEditingMeta] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editCollection, setEditCollection] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  // Action busy states
  const [downloading, setDownloading] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);
  const [revokingShareId, setRevokingShareId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removingRef, setRemovingRef] = useState(false);
  const [reportSharedOpen, setReportSharedOpen] = useState(false);

  useEffect(() => {
    if (!photoId) {
      setPhoto(null);
      setError(null);
      setEditingMeta(false);
      setConfirmDeleteOpen(false);
      setReportSharedOpen(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    void apiFetch<{ photo: AuthorizedPhotoDetailView }>(
      `/api/photos/${encodeURIComponent(photoId)}`
    )
      .then((res) => {
        if (!active) return;
        setPhoto(res.photo);
        setEditTitle(res.photo.title);
        setEditCaption(res.photo.caption);
        setEditCollection(res.photo.collectionName);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load photo details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [photoId, apiFetch, refreshSignal]);

  useEffect(() => {
    if (!photoId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting && !savingMeta) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [photoId, deleting, savingMeta, onClose]);

  if (!photoId) return null;

  const isOwner = photo?.accessRole === 'owner';
  const layoutName = photo
    ? (() => {
        try {
          return getPhotoboothLayout(photo.layoutId as PhotoboothLayoutId).name;
        } catch {
          return photo.layoutId.replace(/_/g, ' ');
        }
      })()
    : '';

  const handleToggleFavorite = async () => {
    if (!photo || !isOwner) return;
    setTogglingFav(true);
    try {
      const res = await apiFetch<{ photo: AuthorizedPhotoDetailView }>(
        `/api/photos/${encodeURIComponent(photo.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isFavorite: !photo.isFavorite }),
        }
      );
      setPhoto(res.photo);
      onPhotoUpdated(res.photo);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not update favorite',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setTogglingFav(false);
    }
  };

  const handleSaveMetadata = async () => {
    if (!photo || !isOwner) return;
    setSavingMeta(true);
    try {
      const res = await apiFetch<{ photo: AuthorizedPhotoDetailView }>(
        `/api/photos/${encodeURIComponent(photo.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: editTitle.trim(),
            caption: editCaption.trim(),
            collectionName: editCollection.trim() || 'Unsorted',
          }),
        }
      );
      setPhoto(res.photo);
      setEditingMeta(false);
      onPhotoUpdated(res.photo);
      pushToast({ tone: 'success', title: 'Photo details updated' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Please check your input.',
      });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDownload = async () => {
    if (!photo) return;
    setDownloading(true);
    try {
      const ext =
        photo.primaryAsset.mimeType === 'image/jpeg'
          ? 'jpg'
          : photo.primaryAsset.mimeType === 'image/webp'
            ? 'webp'
            : 'png';
      await downloadAuthenticatedMedia(
        photo.primaryAsset.id,
        `duetbooth-${photo.id.slice(0, 8)}.${ext}`
      );
      pushToast({ tone: 'success', title: 'Download started' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleRevokeShare = async (shareId: string) => {
    if (!photo) return;
    setRevokingShareId(shareId);
    try {
      await apiFetch(`/api/photo-shares/${encodeURIComponent(shareId)}/revoke`, {
        method: 'POST',
      });
      const updated = await apiFetch<{ photo: AuthorizedPhotoDetailView }>(
        `/api/photos/${encodeURIComponent(photo.id)}`
      );
      setPhoto(updated.photo);
      onPhotoUpdated(updated.photo);
      pushToast({
        tone: 'info',
        title: 'Sharing access revoked',
        description: 'Future DuetBooth access for this recipient has been cut off immediately.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Revoke failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setRevokingShareId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!photo || !isOwner) return;
    setDeleting(true);
    try {
      const res = await apiFetch<{ deleted: boolean; cleanupPending?: boolean }>(
        `/api/photos/${encodeURIComponent(photo.id)}`,
        { method: 'DELETE' }
      );
      onPhotoDeleted(photo.id);
      onClose();
      pushToast({
        tone: res.cleanupPending ? 'info' : 'success',
        title: res.cleanupPending
          ? 'Photo removed · Storage cleanup queued'
          : 'Photo permanently deleted',
        description: res.cleanupPending
          ? 'Gallery access and shares are immediately removed while background storage cleanup completes.'
          : 'Private storage objects and any sharing access have been permanently removed.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete photo.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleRemoveSharedReference = async () => {
    if (!photo?.recipientShare) return;
    setRemovingRef(true);
    try {
      await apiFetch(
        `/api/photo-shares/${encodeURIComponent(photo.recipientShare.shareId)}/reference`,
        { method: 'DELETE' }
      );
      onReferenceRemoved?.(photo.recipientShare.shareId);
      onClose();
      pushToast({
        tone: 'info',
        title: 'Removed from Shared With Me',
        description: 'Only your shared reference was removed; the owner’s private copy is untouched.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not remove reference',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setRemovingRef(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-detail-modal-title"
      data-testid="photo-detail-modal"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-surface border border-hairline shadow-2xl overflow-hidden flex flex-col">
        {/* Top Lightbox Header */}
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-mono text-muted truncate">
              {isOwner ? 'Private Owner Copy' : `Shared Privately by @${photo?.owner.username ?? '—'}`}
              {photo ? ` · ${layoutName}` : ''}
            </p>
            <h2
              id="photo-detail-modal-title"
              className="font-display text-base sm:text-lg font-semibold text-ink truncate"
            >
              {photo ? photo.title || 'Untitled Photo' : 'Loading photo...'}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {photo && isOwner ? (
              <Button
                size="sm"
                variant="ghost"
                loading={togglingFav}
                aria-label={photo.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                icon={
                  <Heart
                    className={`w-4 h-4 ${photo.isFavorite ? 'fill-shutter text-shutter' : ''}`}
                  />
                }
                onClick={() => void handleToggleFavorite()}
                data-testid="detail-favorite-btn"
              >
                {photo.isFavorite ? 'Favorited' : 'Favorite'}
              </Button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo detail"
              className="p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Content Split: Editorial Lightbox Left + Inspector Right */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Lightbox Canvas */}
          <div className="lg:col-span-7 bg-subtle border-b lg:border-b-0 lg:border-r border-hairline p-4 sm:p-6 flex items-center justify-center min-h-[300px]">
            {loading ? (
              <div className="w-full max-w-md aspect-[4/3] rounded-xl bg-surface animate-pulse" />
            ) : error ? (
              <Alert tone="danger" title="Access unavailable">
                {error}
              </Alert>
            ) : photo ? (
              <AuthenticatedMediaImage
                assetId={photo.primaryAsset.id}
                alt={photo.title || 'Private DuetBooth photo'}
                priority
                containerClassName="w-full flex items-center justify-center"
                className="max-h-[68vh] w-auto max-w-full rounded-xl border border-hairline shadow-sm object-contain"
                testId="photo-detail-image"
              />
            ) : null}
          </div>

          {/* Right Metadata, Actions & Sharing Inspector */}
          <div className="lg:col-span-5 p-5 space-y-5">
            {photo ? (
              <>
                {/* Primary Actions */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    loading={downloading}
                    icon={<Download className="w-4 h-4" />}
                    onClick={() => void handleDownload()}
                    data-testid="detail-download-btn"
                  >
                    Download
                  </Button>

                  {isOwner ? (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Sliders className="w-4 h-4" />}
                        onClick={() => {
                          onClose();
                          navigate(`/studio/${encodeURIComponent(photo.id)}`);
                        }}
                        data-testid="detail-reopen-studio-btn"
                      >
                        Edit in Studio
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Share2 className="w-4 h-4" />}
                        onClick={() => onOpenShareModal(photo)}
                        data-testid="detail-share-btn"
                      >
                        Share
                      </Button>
                      {photo.moderationStatus !== 'restricted' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Newspaper className="w-4 h-4" />}
                          onClick={() => {
                            onClose();
                            navigate(`/feed?composePhotoId=${encodeURIComponent(photo.id)}`);
                          }}
                          data-testid="detail-post-to-feed-btn"
                        >
                          Post to Feed
                        </Button>
                      ) : null}
                    </>
                  ) : photo.recipientShare ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={removingRef}
                      icon={<UserMinus className="w-4 h-4" />}
                      onClick={() => void handleRemoveSharedReference()}
                    >
                      Remove from My Shared View
                    </Button>
                  ) : null}
                </div>

                {/* Metadata Section (Inline Editable for Owner) */}
                <div className="space-y-3 pt-3 border-t border-hairline">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-mono uppercase tracking-wide text-muted">
                      Photo Details
                    </h3>
                    {isOwner && !editingMeta ? (
                      <button
                        type="button"
                        onClick={() => setEditingMeta(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-shutter hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit Details
                      </button>
                    ) : null}
                  </div>

                  {editingMeta && isOwner ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        maxLength={80}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Photo title"
                        className="w-full h-9 rounded-lg bg-subtle border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter"
                      />
                      <textarea
                        rows={2}
                        maxLength={280}
                        value={editCaption}
                        onChange={(e) => setEditCaption(e.target.value)}
                        placeholder="Caption"
                        className="w-full rounded-lg bg-subtle border border-hairline px-3 py-2 text-sm text-ink focus:outline-none focus:border-shutter resize-none"
                      />
                      <input
                        type="text"
                        maxLength={48}
                        value={editCollection}
                        onChange={(e) => setEditCollection(e.target.value)}
                        placeholder="Collection"
                        className="w-full h-9 rounded-lg bg-subtle border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter"
                      />
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          loading={savingMeta}
                          icon={<Check className="w-3.5 h-3.5" />}
                          onClick={() => void handleSaveMetadata()}
                        >
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingMeta(false);
                            setEditTitle(photo.title);
                            setEditCaption(photo.caption);
                            setEditCollection(photo.collectionName);
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs text-ink-secondary">
                      {photo.caption ? (
                        <p className="text-sm text-ink leading-relaxed">{photo.caption}</p>
                      ) : null}
                      {photo.recipientShare?.note ? (
                        <p className="rounded-lg bg-subtle border border-hairline px-3 py-2 text-xs text-ink">
                          Share note: &ldquo;{photo.recipientShare.note}&rdquo;
                        </p>
                      ) : null}
                      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1 font-mono text-[11px]">
                        <dt className="text-muted">Captured</dt>
                        <dd className="text-ink text-right">{formatFullDate(photo.createdAt)}</dd>
                        <dt className="text-muted">Dimensions</dt>
                        <dd className="text-ink text-right">
                          {photo.primaryAsset.width}×{photo.primaryAsset.height}px
                        </dd>
                        <dt className="text-muted">File</dt>
                        <dd className="text-ink text-right">
                          {photo.primaryAsset.mimeType.replace('image/', '').toUpperCase()} ·{' '}
                          {formatPhotoBytes(photo.primaryAsset.byteSize)}
                        </dd>
                        <dt className="text-muted">Capture Mode</dt>
                        <dd className="text-ink text-right capitalize">{photo.captureMode}</dd>
                        {isOwner ? (
                          <>
                            <dt className="text-muted">Collection</dt>
                            <dd className="text-ink text-right">{photo.collectionName}</dd>
                          </>
                        ) : null}
                        {photo.coParticipant ? (
                          <>
                            <dt className="text-muted">Session Partner</dt>
                            <dd className="text-ink text-right">@{photo.coParticipant.username}</dd>
                          </>
                        ) : null}
                        <dt className="text-muted">Storage</dt>
                        <dd className="text-ink text-right truncate">
                          {formatProviderLabel(photo.primaryAsset.storageProvider)}
                        </dd>
                      </dl>
                    </div>
                  )}
                </div>

                {/* Sharing Permissions & Instant Revocation (Owner View) */}
                {isOwner ? (
                  <div className="space-y-3 pt-3 border-t border-hairline">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-mono uppercase tracking-wide text-muted">
                        Private Sharing ({photo.shares.length})
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        No public links
                      </span>
                    </div>

                    {photo.shares.length === 0 ? (
                      <p className="text-xs text-muted">
                        Not shared with anyone. Only you can view or download this photo.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {photo.shares.map((share) => {
                          const canRevoke =
                            share.status === 'active' || share.status === 'pending_consent';
                          return (
                            <div
                              key={share.shareId}
                              className="rounded-xl bg-subtle border border-hairline p-3 flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-xs font-medium text-ink truncate">
                                  {share.recipient.displayName}{' '}
                                  <span className="font-mono text-muted">
                                    @{share.recipient.username}
                                  </span>
                                </p>
                                <p className="text-[11px] font-mono text-muted">
                                  {formatShareStatus(share.status)}
                                  {share.requiresDualConsent ? ' · Dual consent' : ''}
                                </p>
                              </div>
                              {canRevoke ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  loading={revokingShareId === share.shareId}
                                  onClick={() => void handleRevokeShare(share.shareId)}
                                >
                                  Revoke
                                </Button>
                              ) : null}
                            </div>
                          );
                        })}
                        <p className="text-[11px] text-muted leading-relaxed">
                          Revoking immediately blocks future platform viewing and downloads, though
                          it cannot delete copies already downloaded to another device.
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Owner Permanent Deletion */}
                {isOwner ? (
                  <div className="pt-3 border-t border-hairline space-y-3">
                    {!confirmDeleteOpen ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger hover:text-danger"
                        icon={<Trash2 className="w-4 h-4" />}
                        onClick={() => setConfirmDeleteOpen(true)}
                        data-testid="detail-delete-btn"
                      >
                        Delete Photo Permanently
                      </Button>
                    ) : (
                      <Alert tone="danger" title="Permanently delete this photo?">
                        <div className="space-y-3">
                          <p className="text-xs">
                            This permanently deletes the private storage files, thumbnails, source
                            frames, and immediately revokes all sharing access. This cannot be
                            undone.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="destructive"
                              loading={deleting}
                              onClick={() => void handleConfirmDelete()}
                              data-testid="detail-confirm-delete-btn"
                            >
                              Confirm Permanent Delete
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={deleting}
                              onClick={() => setConfirmDeleteOpen(false)}
                            >
                              Keep Photo
                            </Button>
                          </div>
                        </div>
                      </Alert>
                    )}
                  </div>
                ) : null}

                {/* Owner Moderation Notice */}
                {isOwner && photo.moderationStatus === 'restricted' ? (
                  <Alert tone="danger" title="Media restricted by Trust & Safety">
                    {photo.moderationReason ||
                      'This photo is currently restricted following a moderation review and cannot be shared or streamed.'}
                  </Alert>
                ) : null}

                {/* Shared Recipient Safety Report Action */}
                {!isOwner ? (
                  <div className="pt-3 border-t border-hairline space-y-2">
                    <p className="text-xs font-mono uppercase tracking-wide text-muted">
                      Safety Controls
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:text-danger"
                      icon={<Flag className="w-4 h-4" />}
                      onClick={() => setReportSharedOpen(true)}
                      data-testid="detail-report-shared-btn"
                    >
                      Report Shared Photo
                    </Button>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      </div>

      {photo && !isOwner ? (
        <ReportUserModal
          open={reportSharedOpen}
          targetUsername={photo.owner.username}
          targetDisplayName={photo.owner.displayName}
          targetType="shared_media"
          photoId={photo.id}
          shareId={photo.recipientShare?.shareId ?? null}
          onClose={() => setReportSharedOpen(false)}
          onSubmitted={(blocked) => {
            setReportSharedOpen(false);
            if (blocked) {
              if (photo.recipientShare?.shareId) {
                onReferenceRemoved?.(photo.recipientShare.shareId);
              }
              onClose();
            }
          }}
        />
      ) : null}
    </div>
  );
}

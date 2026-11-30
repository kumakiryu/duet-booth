import { useEffect, useRef, useState } from 'react';
import { CloudUpload, Images, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { useRouter } from '../../router/RouterProvider';
import { useToast } from '../ui/Toast';
import { useAuth } from '../../auth/AuthProvider';
import {
  GalleryUploadError,
  createThumbnailBlob,
  formatPhotoBytes,
  generateUploadIdempotencyKey,
  uploadPhotoWithProgress,
  type AuthorizedPhotoDetailView,
} from '../../lib/gallery-client';
import { primeCachedMediaBlob } from '../../lib/media-cache';
import { invalidateQueryPrefix } from '../../lib/query-cache';
import type { PhotoCaptureMode, PhotoMediaCategory } from '../../lib/gallery';

const PRESET_COLLECTIONS = [
  'Unsorted',
  'Photobooth Strips',
  'Dual Sessions',
  'Creative Edits',
  'Favorites',
] as const;

export interface SaveToGalleryPayload {
  /** Resolves the full-resolution composed image blob right before upload */
  getPrimaryBlob: () => Promise<Blob>;
  /** Optional individual source shot blobs so saved photos can be re-opened non-destructively in Studio */
  sourceBlobs?: Blob[];
  layoutId: string;
  captureMode: PhotoCaptureMode;
  mediaCategory: PhotoMediaCategory;
  sessionId?: string | null;
  coParticipantUserId?: string | null;
  peerDisplayName?: string;
  editRecipe?: Record<string, unknown> | null;
  defaultTitle?: string;
}

interface SaveToGalleryModalProps {
  open: boolean;
  payload: SaveToGalleryPayload | null;
  onClose: () => void;
  onSaved?: (photo: AuthorizedPhotoDetailView) => void;
}

export function SaveToGalleryModal({
  open,
  payload,
  onClose,
  onSaved,
}: SaveToGalleryModalProps) {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { firebaseUser } = useAuth();

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [collectionName, setCollectionName] = useState('Photobooth Strips');
  const [confirmSaveConsent, setConfirmSaveConsent] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState('');
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [savedPhoto, setSavedPhoto] = useState<AuthorizedPhotoDetailView | null>(null);
  const [previewSizeBytes, setPreviewSizeBytes] = useState<number | null>(null);

  // Keep a stable Idempotency-Key per modal save attempt so retries never create duplicates
  const idempotencyKeyRef = useRef<string>(generateUploadIdempotencyKey());
  const cachedPrimaryBlobRef = useRef<Blob | null>(null);
  const cachedThumbBlobRef = useRef<Blob | null>(null);

  useEffect(() => {
    if (!open || !payload) return;
    idempotencyKeyRef.current = generateUploadIdempotencyKey();
    cachedPrimaryBlobRef.current = null;
    cachedThumbBlobRef.current = null;
    setTitle(
      payload.defaultTitle ??
        (payload.peerDisplayName
          ? `Session with ${payload.peerDisplayName}`
          : payload.mediaCategory === 'edited_composition'
            ? 'Studio Edit'
            : 'Photobooth Strip')
    );
    setCaption('');
    setCollectionName(
      payload.captureMode === 'dual'
        ? 'Dual Sessions'
        : payload.mediaCategory === 'edited_composition'
          ? 'Creative Edits'
          : 'Photobooth Strips'
    );
    setConfirmSaveConsent(true);
    setUploading(false);
    setProgress(0);
    setPhaseLabel('');
    setError(null);
    setSavedPhoto(null);
    setPreviewSizeBytes(null);
  }, [open, payload]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, uploading, onClose]);

  if (!open || !payload) return null;

  const isDualCapture = payload.captureMode === 'dual';

  const handleSave = async () => {
    if (!confirmSaveConsent) {
      setError({
        code: 'CONSENT_REQUIRED',
        message: 'Confirm that you want to save this photo to your private gallery.',
      });
      return;
    }

    setUploading(true);
    setError(null);
    setProgress(5);

    try {
      let primaryBlob = cachedPrimaryBlobRef.current;
      if (!primaryBlob) {
        setPhaseLabel('Rendering full-resolution composition...');
        primaryBlob = await payload.getPrimaryBlob();
        cachedPrimaryBlobRef.current = primaryBlob;
        setPreviewSizeBytes(primaryBlob.size);
      }

      let thumbBlob = cachedThumbBlobRef.current;
      if (!thumbBlob) {
        setPhaseLabel('Creating private thumbnail...');
        setProgress(15);
        thumbBlob = await createThumbnailBlob(primaryBlob, 440);
        cachedThumbBlobRef.current = thumbBlob;
      }

      setPhaseLabel('Uploading to private storage...');
      const response = await uploadPhotoWithProgress({
        primaryBlob,
        thumbnailBlob: thumbBlob,
        sourceBlobs: payload.sourceBlobs,
        idempotencyKey: idempotencyKeyRef.current,
        metadata: {
          title: title.trim(),
          caption: caption.trim(),
          collectionName: collectionName.trim() || 'Unsorted',
          layoutId: payload.layoutId,
          captureMode: payload.captureMode,
          mediaCategory: payload.mediaCategory,
          sessionId: payload.sessionId ?? null,
          coParticipantUserId: payload.coParticipantUserId ?? null,
          editRecipe: payload.editRecipe ?? null,
          confirmSaveConsent: true,
        },
        onProgress: (pct) => {
          setProgress(Math.max(20, pct));
        },
      });

      const uid = firebaseUser?.uid;
      if (uid) {
        if (response.photo.thumbnailAssetId && thumbBlob) {
          primeCachedMediaBlob(uid, response.photo.thumbnailAssetId, thumbBlob);
        }
        primeCachedMediaBlob(uid, response.photo.primaryAsset.id, primaryBlob);
      }
      invalidateQueryPrefix('/api/photos');

      setSavedPhoto(response.photo);
      setPhaseLabel('Saved to private gallery');
      onSaved?.(response.photo);
      pushToast({
        tone: 'success',
        title: response.deduplicated ? 'Photo already saved' : 'Saved to Private Gallery',
        description: 'Your photo is stored privately and visible only to you unless you share it.',
      });
    } catch (err) {
      if (err instanceof GalleryUploadError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: 'UPLOAD_FAILED',
          message: err instanceof Error ? err.message : 'Unable to save photo right now.',
        });
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-gallery-modal-title"
      data-testid="save-to-gallery-modal"
    >
      <div className="w-full max-w-lg rounded-2xl bg-surface border border-hairline shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-mono text-shutter uppercase tracking-wide">
              Private Gallery Save · Owner Only
            </p>
            <h2 id="save-gallery-modal-title" className="font-display text-lg font-semibold text-ink">
              Save to My Private Gallery
            </h2>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close save dialog"
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {savedPhoto ? (
            <div className="space-y-4">
              <Alert tone="success" title="Photo saved securely">
                Stored in private object storage ({savedPhoto.primaryAsset.width}×
                {savedPhoto.primaryAsset.height}px ·{' '}
                {formatPhotoBytes(savedPhoto.primaryAsset.byteSize)}). Only you can access this
                photo unless you explicitly share it with an accepted connection.
              </Alert>

              <div className="rounded-xl bg-subtle border border-hairline p-4 space-y-1.5 text-xs text-ink-secondary">
                <p>
                  <strong className="text-ink">Title:</strong> {savedPhoto.title || 'Untitled'}
                </p>
                <p>
                  <strong className="text-ink">Collection:</strong> {savedPhoto.collectionName}
                </p>
                <p>
                  <strong className="text-ink">Privacy:</strong> Private · Zero public listing
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <Button variant="secondary" onClick={onClose}>
                  Keep Editing
                </Button>
                <Button
                  variant="primary"
                  icon={<Images className="w-4 h-4" />}
                  onClick={() => {
                    onClose();
                    navigate('/gallery');
                  }}
                  data-testid="save-modal-open-gallery-btn"
                >
                  Open My Gallery
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-xl bg-subtle border border-hairline p-3.5 text-xs text-ink-secondary flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-shutter shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-medium text-ink">Private by default</p>
                  <p className="leading-relaxed">
                    Saved photos live in private object storage and are never posted publicly.
                    {isDualCapture
                      ? ' Because this is a two-person capture, sharing it later with another connection requires explicit approval from both participants.'
                      : ' You stay in complete control to download, edit, share with connections, or permanently delete at any time.'}
                  </p>
                </div>
              </div>

              {error ? (
                <Alert
                  tone="danger"
                  title={
                    error.code === 'STORAGE_NOT_CONFIGURED'
                      ? 'Private storage not configured'
                      : 'Could not save photo'
                  }
                >
                  <div className="space-y-2">
                    <p>{error.message}</p>
                    {error.code === 'STORAGE_NOT_CONFIGURED' ? (
                      <p className="text-xs opacity-90">
                        Configure <code className="font-mono">SUPABASE_URL</code>,{' '}
                        <code className="font-mono">SUPABASE_STORAGE_BUCKET</code>, and{' '}
                        <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> in your server
                        environment secrets to enable cloud saves.
                      </p>
                    ) : null}
                  </div>
                </Alert>
              ) : null}

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="gallery-save-title" className="block text-xs font-medium text-ink">
                    Title
                  </label>
                  <input
                    id="gallery-save-title"
                    type="text"
                    maxLength={80}
                    value={title}
                    disabled={uploading}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Golden Hour Strip"
                    className="w-full h-10 rounded-xl bg-subtle border border-hairline px-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gallery-save-caption" className="block text-xs font-medium text-ink">
                    Caption <span className="text-muted font-normal">(optional)</span>
                  </label>
                  <textarea
                    id="gallery-save-caption"
                    rows={2}
                    maxLength={280}
                    value={caption}
                    disabled={uploading}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Add a short note or memory..."
                    className="w-full rounded-xl bg-subtle border border-hairline px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="gallery-save-collection"
                    className="block text-xs font-medium text-ink"
                  >
                    Collection
                  </label>
                  <input
                    id="gallery-save-collection"
                    type="text"
                    maxLength={48}
                    value={collectionName}
                    disabled={uploading}
                    onChange={(e) => setCollectionName(e.target.value)}
                    className="w-full h-10 rounded-xl bg-subtle border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COLLECTIONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={uploading}
                        onClick={() => setCollectionName(preset)}
                        className={[
                          'px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer',
                          collectionName === preset
                            ? 'bg-shutter text-shutter-ink border-shutter'
                            : 'bg-surface text-muted border-hairline hover:text-ink hover:border-hairline-strong',
                        ].join(' ')}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl bg-subtle border border-hairline p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmSaveConsent}
                    disabled={uploading}
                    onChange={(e) => setConfirmSaveConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-hairline text-shutter focus:ring-shutter"
                    data-testid="save-gallery-consent-checkbox"
                  />
                  <span className="text-xs text-ink-secondary leading-relaxed">
                    <strong className="text-ink">Explicit Save Consent:</strong> I confirm I want to
                    store this photo in my private DuetBooth gallery under my retention settings.
                  </span>
                </label>

                {uploading || progress > 0 ? (
                  <div className="space-y-1.5" role="status" aria-live="polite">
                    <div className="flex items-center justify-between text-xs font-mono text-muted">
                      <span>{phaseLabel || 'Uploading...'}</span>
                      <span>
                        {progress}%
                        {previewSizeBytes ? ` · ${formatPhotoBytes(previewSizeBytes)}` : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-subtle overflow-hidden border border-hairline">
                      <div
                        className="h-full bg-shutter transition-all duration-150"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <ShieldCheck className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                  <span>Magic-byte verified · Max 10 MB</span>
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" disabled={uploading} onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    loading={uploading}
                    disabled={!confirmSaveConsent}
                    icon={
                      error ? (
                        <RefreshCw className="w-4 h-4" />
                      ) : (
                        <CloudUpload className="w-4 h-4" />
                      )
                    }
                    onClick={() => void handleSave()}
                    data-testid="save-gallery-submit-btn"
                  >
                    {error ? 'Retry Save' : 'Save Privately'}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

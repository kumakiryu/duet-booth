import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Check, ImagePlus, Images, Loader2, ShieldAlert, Upload } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { useAuth } from '../../auth/AuthProvider';
import {
  createThumbnailBlob,
  formatPhotoBytes,
  generateUploadIdempotencyKey,
  uploadPhotoWithProgress,
  type GalleryListResponse,
  type OwnedPhotoListItem,
} from '../../lib/gallery-client';
import type { PhotoCaptureMode } from '../../lib/gallery';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';

export interface SelectedPhotoAttachment {
  photoId: string;
  assetId: string;
  thumbnailAssetId: string | null;
  title: string;
  captureMode: PhotoCaptureMode;
}

const ALLOWED_UPLOAD_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function AttachmentPickerModal({
  open,
  peerDisplayName,
  peerUserId,
  onClose,
  onSelectPhoto,
}: {
  open: boolean;
  peerDisplayName: string;
  peerUserId: string;
  onClose: () => void;
  onSelectPhoto: (photo: SelectedPhotoAttachment) => void;
}) {
  const { apiFetch } = useAuth();
  const [tab, setTab] = useState<'gallery' | 'upload'>('gallery');
  const [photos, setPhotos] = useState<OwnedPhotoListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Direct upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setUploadError('');
    let active = true;
    setLoading(true);
    void apiFetch<GalleryListResponse>('/api/photos?filter=all&limit=36')
      .then((res) => {
        if (active) setPhotos(res.items ?? []);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load your private gallery.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, apiFetch]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetUpload = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPickedFile(null);
    setPreviewUrl(null);
    setUploadTitle('');
    setUploadProgress(0);
    setUploadError('');
  };

  const handleClose = () => {
    if (uploading) return;
    resetUpload();
    onClose();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      setUploadError('Only JPEG, PNG, and WebP images are allowed.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Photo must be 10 MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPickedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 60);
    setUploadTitle(baseName || 'Shared moment');
  };

  const handleUploadAndAttach = async () => {
    if (!pickedFile) return;
    setUploadError('');
    setUploading(true);
    setUploadProgress(5);
    try {
      const thumbBlob = await createThumbnailBlob(pickedFile, 440);
      const idempotencyKey = generateUploadIdempotencyKey();
      const res = await uploadPhotoWithProgress({
        primaryBlob: pickedFile,
        thumbnailBlob: thumbBlob,
        idempotencyKey,
        metadata: {
          title: uploadTitle.trim() || 'Shared photo',
          caption: '',
          collectionName: 'Messages',
          layoutId: 'single-frame',
          captureMode: 'upload',
          mediaCategory: 'exported_image',
          confirmSaveConsent: true,
        },
        onProgress: setUploadProgress,
      });

      const saved = res.photo;
      onSelectPhoto({
        photoId: saved.id,
        assetId: saved.primaryAsset.id,
        thumbnailAssetId: saved.thumbnailAssetId,
        title: saved.title,
        captureMode: saved.captureMode,
      });
      resetUpload();
      onClose();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Attach a private photo"
      description={`Share a photo with ${peerDisplayName}. Only participants in this conversation can view it, and deleting the photo from your gallery revokes access immediately.`}
    >
      <div className="space-y-4">
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-subtle border border-hairline"
          role="tablist"
          aria-label="Photo attachment source"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'gallery'}
            onClick={() => setTab('gallery')}
            className={[
              'min-h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
              tab === 'gallery' ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            <Images className="w-3.5 h-3.5" aria-hidden="true" />
            <span>My Private Gallery</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upload'}
            onClick={() => setTab('upload')}
            className={[
              'min-h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
              tab === 'upload' ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Upload Photo</span>
          </button>
        </div>

        {tab === 'gallery' ? (
          <div className="space-y-3">
            {loading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Loading your gallery...</span>
              </div>
            ) : error ? (
              <Alert tone="danger" title="Could not load gallery">
                {error}
              </Alert>
            ) : photos.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl border border-dashed border-hairline bg-canvas space-y-2">
                <ImagePlus className="w-6 h-6 mx-auto text-muted" aria-hidden="true" />
                <p className="text-sm font-medium text-ink">No photos in your gallery yet</p>
                <p className="text-xs text-muted max-w-xs mx-auto">
                  Capture a strip in the Photobooth or switch to Upload Photo to send an image now.
                </p>
                <div className="pt-2">
                  <Button variant="secondary" size="sm" onClick={() => setTab('upload')}>
                    Upload a photo
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
                {photos.map((photo) => {
                  const isRestricted = photo.moderationStatus === 'restricted';
                  const isThirdPartyDual =
                    photo.captureMode === 'dual' &&
                    photo.coParticipant !== null &&
                    photo.coParticipant.userId !== peerUserId;
                  const disabled = isRestricted || isThirdPartyDual;

                  return (
                    <button
                      key={photo.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onSelectPhoto({
                          photoId: photo.id,
                          assetId: photo.primaryAsset.id,
                          thumbnailAssetId: photo.thumbnailAssetId,
                          title: photo.title,
                          captureMode: photo.captureMode,
                        });
                        onClose();
                      }}
                      title={
                        isRestricted
                          ? 'Restricted by moderation'
                          : isThirdPartyDual
                            ? 'Dual-capture photos with another member require co-participant consent before sharing'
                            : photo.title
                      }
                      className={[
                        'group relative aspect-square rounded-xl overflow-hidden border border-hairline bg-subtle text-left transition-all',
                        disabled
                          ? 'opacity-50 cursor-not-allowed'
                          : 'hover:border-shutter focus:outline-none focus:ring-2 focus:ring-shutter cursor-pointer',
                      ].join(' ')}
                    >
                      <AuthenticatedMediaImage
                        assetId={photo.thumbnailAssetId || photo.primaryAsset.id}
                        alt={photo.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent">
                        <p className="text-[11px] font-medium text-white truncate">{photo.title}</p>
                      </div>
                      {isThirdPartyDual ? (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono inline-flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3 text-warning" aria-hidden="true" />
                          Consent
                        </span>
                      ) : null}
                      {!disabled ? (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-shutter text-shutter-ink opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-[11px] text-muted leading-snug">
              Dual-capture photos taken with someone else are protected by co-participant consent and
              cannot be forwarded to third parties here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Choose image file to upload"
            />

            {!pickedFile ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-10 px-4 rounded-xl border-2 border-dashed border-hairline hover:border-shutter bg-canvas transition-colors flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
              >
                <Upload className="w-6 h-6 text-shutter" aria-hidden="true" />
                <span className="text-sm font-medium text-ink">Choose a photo from your device</span>
                <span className="text-xs text-muted">JPEG, PNG, or WebP · Max 10 MB · Saved privately</span>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-hairline bg-subtle max-h-56 flex items-center justify-center">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Selected photo preview"
                      className="max-h-56 w-auto object-contain"
                    />
                  ) : null}
                </div>
                <div className="flex items-center justify-between text-xs text-muted">
                  <span className="truncate">{pickedFile.name}</span>
                  <span className="font-mono shrink-0">{formatPhotoBytes(pickedFile.size)}</span>
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="msg-upload-title"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Photo title (saved to your private Messages collection)
                  </label>
                  <input
                    id="msg-upload-title"
                    type="text"
                    maxLength={80}
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    disabled={uploading}
                    placeholder="Add a title..."
                    className="w-full h-10 px-3 rounded-lg bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:ring-2 focus:ring-shutter"
                  />
                </div>
                {uploading ? (
                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                      <div
                        className="h-full bg-shutter transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-[11px] font-mono text-muted">Uploading privately · {uploadProgress}%</p>
                  </div>
                ) : null}
              </div>
            )}

            {uploadError ? (
              <Alert tone="danger" title="Upload error">
                {uploadError}
              </Alert>
            ) : null}

            <div className="flex items-center justify-between gap-2 pt-1">
              {pickedFile ? (
                <Button variant="ghost" size="sm" disabled={uploading} onClick={resetUpload}>
                  Choose another
                </Button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button variant="ghost" disabled={uploading} onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  disabled={!pickedFile || uploading}
                  loading={uploading}
                  onClick={handleUploadAndAttach}
                >
                  Upload &amp; Attach
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

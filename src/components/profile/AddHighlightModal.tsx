import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Check, ImagePlus, Images, Upload, X } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Alert } from '../ui/Alert';
import { useToast } from '../ui/Toast';
import { useAuth } from '../../auth/AuthProvider';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';
import {
  GalleryUploadError,
  createThumbnailBlob,
  generateUploadIdempotencyKey,
  uploadPhotoWithProgress,
  type AuthorizedPhotoDetailView,
  type OwnedPhotoListItem,
} from '../../lib/gallery-client';
import {
  HIGHLIGHTS_COLLECTION_NAME,
  formatHighlightLabel,
  isHighlightPhoto,
} from '../../lib/profile-view';
import { primeCachedMediaBlob } from '../../lib/media-cache';

export interface AddHighlightModalProps {
  open: boolean;
  ownedPhotos: readonly OwnedPhotoListItem[];
  onClose: () => void;
  onHighlightAdded: (photo: AuthorizedPhotoDetailView) => void;
  onHighlightUpdated: (photo: AuthorizedPhotoDetailView) => void;
}

type HighlightModalTab = 'upload' | 'pick';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function AddHighlightModal({
  open,
  ownedPhotos,
  onClose,
  onHighlightAdded,
  onHighlightUpdated,
}: AddHighlightModalProps) {
  const { apiFetch, firebaseUser } = useAuth();
  const { pushToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pinnedHighlights = useMemo(
    () => ownedPhotos.filter((p) => isHighlightPhoto(p)),
    [ownedPhotos]
  );
  const pickableStrips = useMemo(
    () => ownedPhotos.filter((p) => !isHighlightPhoto(p)),
    [ownedPhotos]
  );

  const [tab, setTab] = useState<HighlightModalTab>('upload');
  const [label, setLabel] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedStripId, setSelectedStripId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [unpinBusyId, setUnpinBusyId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab(pickableStrips.length > 0 ? 'upload' : 'upload');
    setLabel('');
    setSelectedFile(null);
    setSelectedStripId(null);
    setBusy(false);
    setUnpinBusyId(null);
    setUploadProgress(0);
    setError('');
  }, [open, pickableStrips.length]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Please choose a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Image must be 10 MB or smaller.');
      return;
    }

    setSelectedFile(file);
    if (!label.trim()) {
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (baseName) {
        setLabel(baseName.slice(0, 20));
      }
    }
  };

  const handleUploadHighlight = async () => {
    if (!selectedFile) {
      setError('Choose a picture to add to your highlights.');
      return;
    }

    setBusy(true);
    setError('');
    setUploadProgress(10);

    try {
      const thumbBlob = await createThumbnailBlob(selectedFile, 360);
      setUploadProgress(25);

      const finalTitle = label.trim().slice(0, 24) || 'Highlight';
      const response = await uploadPhotoWithProgress({
        primaryBlob: selectedFile,
        thumbnailBlob: thumbBlob,
        idempotencyKey: generateUploadIdempotencyKey(),
        metadata: {
          title: finalTitle,
          caption: '',
          collectionName: HIGHLIGHTS_COLLECTION_NAME,
          layoutId: 'classic_vertical_strip',
          captureMode: 'upload',
          mediaCategory: 'photobooth_composition',
          confirmSaveConsent: true,
        },
        onProgress: (pct) => setUploadProgress(Math.max(25, pct)),
      });

      // Pre-warm client ObjectURL cache so the new highlight circle renders immediately (0ms)
      const uid = firebaseUser?.uid;
      if (uid) {
        if (response.photo.thumbnailAssetId && thumbBlob) {
          primeCachedMediaBlob(uid, response.photo.thumbnailAssetId, thumbBlob);
        }
        primeCachedMediaBlob(uid, response.photo.primaryAsset.id, selectedFile);
      }

      onHighlightAdded(response.photo);
      pushToast({
        tone: 'success',
        title: 'Highlight added',
        description: `"${finalTitle}" is now pinned to your profile highlights.`,
      });
      onClose();
    } catch (err) {
      if (err instanceof GalleryUploadError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to upload highlight picture.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePinExistingStrip = async () => {
    if (!selectedStripId) {
      setError('Select a saved photo strip first.');
      return;
    }
    const target = pickableStrips.find((p) => p.id === selectedStripId);
    if (!target) return;

    setBusy(true);
    setError('');

    try {
      const nextTitle = label.trim().slice(0, 24) || target.title || 'Highlight';
      const res = await apiFetch<{ photo: AuthorizedPhotoDetailView }>(
        `/api/photos/${encodeURIComponent(target.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: nextTitle,
            collectionName: HIGHLIGHTS_COLLECTION_NAME,
          }),
        }
      );

      onHighlightUpdated(res.photo);
      pushToast({
        tone: 'success',
        title: 'Pinned to Highlights',
        description: `"${formatHighlightLabel(nextTitle)}" added to your profile highlights.`,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to pin strip to highlights.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveHighlight = async (photo: OwnedPhotoListItem) => {
    setUnpinBusyId(photo.id);
    setError('');
    try {
      const res = await apiFetch<{ photo: AuthorizedPhotoDetailView }>(
        `/api/photos/${encodeURIComponent(photo.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            collectionName: 'Photobooth Strips',
          }),
        }
      );
      onHighlightUpdated(res.photo);
      pushToast({
        tone: 'info',
        title: 'Removed from Highlights',
        description: 'The photo stays safely in your Strips grid.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove highlight.');
    } finally {
      setUnpinBusyId(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy && !unpinBusyId) onClose();
      }}
      title="Profile Highlights"
      description="Add a picture or pin a favorite strip to your profile highlights."
    >
      <div className="space-y-5">
        {/* Clean Mode Switcher */}
        <div
          role="tablist"
          aria-label="Add highlight source"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upload'}
            onClick={() => {
              setTab('upload');
              setError('');
            }}
            className={[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
              tab === 'upload'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Upload Picture</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pick'}
            onClick={() => {
              setTab('pick');
              setError('');
            }}
            className={[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
              tab === 'pick'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            <Images className="w-3.5 h-3.5" aria-hidden="true" />
            <span>From Your Strips ({pickableStrips.length})</span>
          </button>
        </div>

        {error ? (
          <Alert tone="danger" title="Could not update highlight">
            {error}
          </Alert>
        ) : null}

        {tab === 'upload' ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-3 py-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
                aria-label="Choose a picture for your highlight"
                className="group relative w-24 h-24 rounded-full p-1 ring-2 ring-hairline-strong hover:ring-shutter transition-colors cursor-pointer overflow-hidden bg-subtle"
              >
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Highlight preview"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full flex flex-col items-center justify-center text-muted group-hover:text-ink transition-colors">
                    <ImagePlus className="w-6 h-6" aria-hidden="true" />
                  </div>
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />

              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={busy}
                icon={<ImagePlus className="w-3.5 h-3.5" />}
                onClick={() => fileInputRef.current?.click()}
              >
                {selectedFile ? 'Change Picture' : 'Choose Picture'}
              </Button>
              <p className="text-xs text-muted">PNG, JPEG, or WebP · up to 10 MB</p>
            </div>

            <Input
              label="Highlight name"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={24}
              placeholder="e.g. Summer, Studio, Besties"
              disabled={busy}
            />

            {busy && uploadProgress > 0 ? (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-subtle overflow-hidden">
                  <div
                    className="h-full bg-shutter transition-all duration-150"
                    style={{ width: `${Math.min(100, uploadProgress)}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono text-muted text-right">{uploadProgress}%</p>
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" disabled={busy} onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={busy}
                disabled={!selectedFile}
                onClick={() => void handleUploadHighlight()}
              >
                Add Highlight
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {pickableStrips.length === 0 ? (
              <div className="rounded-xl border border-hairline bg-subtle/50 p-6 text-center space-y-2">
                <p className="text-sm font-medium text-ink">No saved strips left to pin</p>
                <p className="text-xs text-muted">
                  Upload a picture directly or capture a new strip in the Photobooth.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                  {pickableStrips.map((photo) => {
                    const selected = selectedStripId === photo.id;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => {
                          setSelectedStripId(photo.id);
                          setLabel((prev) => prev || formatHighlightLabel(photo.title, ''));
                        }}
                        aria-pressed={selected}
                        aria-label={`Select ${photo.title || 'photo strip'}`}
                        className={[
                          'relative aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer bg-subtle',
                          selected
                            ? 'border-shutter ring-2 ring-shutter/30'
                            : 'border-transparent hover:border-hairline-strong',
                        ].join(' ')}
                      >
                        <AuthenticatedMediaImage
                          assetId={photo.thumbnailAssetId || photo.primaryAsset.id}
                          alt={photo.title || 'Saved strip'}
                          priority
                          className="w-full h-full object-cover"
                        />
                        {selected ? (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-shutter text-shutter-ink flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <Input
                  label="Highlight name"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  maxLength={24}
                  placeholder="Short label for this highlight"
                  disabled={busy}
                />
              </>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" disabled={busy} onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={busy}
                disabled={!selectedStripId}
                onClick={() => void handlePinExistingStrip()}
              >
                Pin Highlight
              </Button>
            </div>
          </div>
        )}

        {/* Manage Existing Pinned Highlights */}
        {pinnedHighlights.length > 0 ? (
          <div className="pt-4 border-t border-hairline space-y-2.5">
            <p className="text-xs font-medium text-muted">
              Current highlights ({pinnedHighlights.length})
            </p>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {pinnedHighlights.map((photo) => (
                <div
                  key={photo.id}
                  className="relative shrink-0 w-16 flex flex-col items-center gap-1 text-center"
                >
                  <div className="relative w-14 h-14 rounded-full p-0.5 ring-1 ring-hairline-strong overflow-hidden bg-subtle">
                    <AuthenticatedMediaImage
                      assetId={photo.thumbnailAssetId || photo.primaryAsset.id}
                      alt={photo.title || 'Highlight'}
                      priority
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={unpinBusyId === photo.id}
                    onClick={() => void handleRemoveHighlight(photo)}
                    aria-label={`Remove ${photo.title || 'highlight'} from highlights`}
                    className="absolute -top-1 right-0 w-5 h-5 rounded-full bg-surface border border-hairline-strong text-muted hover:text-danger hover:border-danger flex items-center justify-center shadow-xs cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <span className="text-[11px] text-muted truncate w-full">
                    {formatHighlightLabel(photo.title)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

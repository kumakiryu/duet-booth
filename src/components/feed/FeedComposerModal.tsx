import { useEffect, useState, type FormEvent } from 'react';
import { Camera, Check, Globe, Image as ImageIcon, Loader2, Lock, Send, Users } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Input';
import { Alert } from '../ui/Alert';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';
import { useAuth } from '../../auth/AuthProvider';
import { useRouter } from '../../router/RouterProvider';
import { useToast } from '../ui/Toast';
import {
  MAX_POST_CAPTION_LENGTH,
  validatePostCaption,
  type FeedAudience,
} from '../../lib/feed';
import type { OwnedPhotoListItem } from '../../lib/gallery-client';
import type { FeedPostItem } from './types';

interface FeedComposerModalProps {
  open: boolean;
  initialPhotoId?: string | null;
  onClose: () => void;
  onPostCreated: (post: FeedPostItem) => void;
}

export function FeedComposerModal({
  open,
  initialPhotoId = null,
  onClose,
  onPostCreated,
}: FeedComposerModalProps) {
  const { apiFetch, accountBundle } = useAuth();
  const { navigate } = useRouter();
  const { pushToast } = useToast();

  const [galleryPhotos, setGalleryPhotos] = useState<OwnedPhotoListItem[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(initialPhotoId);
  const [caption, setCaption] = useState('');
  const [audience, setAudience] = useState<FeedAudience>('connections_only');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const isHiddenProfile = accountBundle?.privacy.profileVisibility === 'hidden';

  useEffect(() => {
    if (!open) return;
    setSubmitError('');
    setLoadError('');
    setCaption('');
    setAudience('connections_only');
    setSelectedPhotoId(initialPhotoId ?? null);

    let active = true;
    setLoadingPhotos(true);
    apiFetch<{ items: OwnedPhotoListItem[] }>('/api/photos?limit=30')
      .then((res) => {
        if (!active) return;
        const activeItems = (res.items ?? []).filter(
          (item) => item.moderationStatus !== 'restricted'
        );
        setGalleryPhotos(activeItems);
        setSelectedPhotoId((prev) => {
          if (prev && activeItems.some((item) => item.id === prev)) return prev;
          return activeItems[0]?.id ?? null;
        });
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load your private gallery.');
      })
      .finally(() => {
        if (active) setLoadingPhotos(false);
      });

    return () => {
      active = false;
    };
  }, [open, initialPhotoId, apiFetch]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!selectedPhotoId) {
      setSubmitError('Choose a saved photobooth memory from your gallery first.');
      return;
    }

    const captionCheck = validatePostCaption(caption);
    if (!captionCheck.valid) {
      setSubmitError(captionCheck.error ?? 'Caption must be plain text.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ post: FeedPostItem }>('/api/feed/posts', {
        method: 'POST',
        body: JSON.stringify({
          photoId: selectedPhotoId,
          caption: captionCheck.value,
          audience,
        }),
      });
      pushToast({
        tone: 'success',
        title: 'Shared to Activity Feed',
        description:
          audience === 'only_me'
            ? 'Saved privately to your personal feed.'
            : audience === 'everyone'
              ? 'Visible to eligible members across DuetBooth.'
              : 'Visible to your mutual connections.',
      });
      onPostCreated(res.post);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to publish post right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPhoto = galleryPhotos.find((p) => p.id === selectedPhotoId) ?? null;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Share a Photobooth Memory"
      description="Choose a saved photo or strip from your Private Gallery. Captures are never auto-posted."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {loadError ? (
          <Alert tone="danger" title="Gallery unavailable">
            {loadError}
          </Alert>
        ) : loadingPhotos ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading your saved photobooth memories...</span>
          </div>
        ) : galleryPhotos.length === 0 ? (
          <div className="py-8 px-4 text-center border border-hairline rounded-xl bg-subtle/50 space-y-3">
            <div className="w-10 h-10 rounded-full bg-surface border border-hairline flex items-center justify-center mx-auto text-muted">
              <ImageIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-base font-semibold text-ink">
                No saved memories yet
              </p>
              <p className="text-sm text-muted max-w-sm mx-auto">
                Take a photo strip in the Photobooth and save it to your gallery before sharing it
                to the feed.
              </p>
            </div>
            <div className="flex justify-center gap-2 pt-1">
              <Button
                variant="primary"
                size="sm"
                icon={<Camera className="w-4 h-4" />}
                onClick={() => {
                  onClose();
                  navigate('/booth/live');
                }}
              >
                Open Photobooth
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-ink">
                  Select from Private Gallery
                </label>
                <span className="text-xs font-mono text-muted tabular-nums">
                  {galleryPhotos.length} saved
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {galleryPhotos.map((item) => {
                  const isSelected = item.id === selectedPhotoId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedPhotoId(item.id)}
                      aria-label={`Select photo ${item.title || 'Untitled memory'}`}
                      aria-pressed={isSelected}
                      className={[
                        'relative aspect-[4/5] rounded-lg overflow-hidden border transition-all cursor-pointer bg-subtle text-left',
                        isSelected
                          ? 'border-shutter ring-2 ring-shutter/35'
                          : 'border-hairline hover:border-hairline-strong',
                      ].join(' ')}
                    >
                      <AuthenticatedMediaImage
                        assetId={item.thumbnailAssetId || item.primaryAsset.id}
                        alt={item.title || 'Saved photobooth strip'}
                        className="w-full h-full object-cover"
                      />
                      {isSelected ? (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-shutter text-white flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </span>
                      ) : null}
                      {item.captureMode === 'dual' ? (
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-canvas/85 text-[10px] font-mono text-ink">
                          Dual
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {selectedPhoto?.captureMode === 'dual' ? (
                <p className="text-xs text-muted">
                  Dual-capture memories require approved co-participant consent before they can be
                  shared.
                </p>
              ) : null}
            </div>

            <Textarea
              label="Caption (optional)"
              placeholder="Add a short note about this strip or studio session..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={MAX_POST_CAPTION_LENGTH}
              rows={3}
              disabled={submitting}
              helperText={`${caption.trim().length} / ${MAX_POST_CAPTION_LENGTH} characters · Plain text only`}
            />

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-ink">Who can see this post</legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: 'connections_only',
                      label: 'Connections',
                      desc: 'Mutual connections only',
                      icon: Users,
                      disabled: false,
                    },
                    {
                      id: 'everyone',
                      label: 'Everyone',
                      desc: isHiddenProfile ? 'Unavailable while profile is Hidden' : 'Eligible members',
                      icon: Globe,
                      disabled: isHiddenProfile,
                    },
                    {
                      id: 'only_me',
                      label: 'Only me',
                      desc: 'Private journal post',
                      icon: Lock,
                      disabled: false,
                    },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = audience === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={opt.disabled || submitting}
                      aria-pressed={active}
                      onClick={() => setAudience(opt.id)}
                      className={[
                        'text-left p-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed space-y-1',
                        active
                          ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                          : 'bg-canvas border-hairline hover:border-hairline-strong',
                      ].join(' ')}
                    >
                      <div className="flex items-center gap-1.5 text-sm font-medium text-ink">
                        <Icon className="w-3.5 h-3.5 text-shutter" aria-hidden="true" />
                        <span>{opt.label}</span>
                      </div>
                      <p className="text-xs text-muted leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </>
        )}

        {submitError ? (
          <Alert tone="danger" title="Could not publish post">
            {submitError}
          </Alert>
        ) : null}

        <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
          <Button variant="ghost" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={submitting}
            disabled={loadingPhotos || !selectedPhotoId}
            icon={<Send className="w-4 h-4" />}
          >
            Publish Post
          </Button>
        </div>
      </form>
    </Modal>
  );
}

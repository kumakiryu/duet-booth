import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Send, ShieldCheck, Users, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { useAuth } from '../../auth/AuthProvider';
import { useToast } from '../ui/Toast';
import { ProfileAvatar } from '../social/ProfileDetailModal';
import type { EstablishedConnectionData } from '../social/types';
import type { AuthorizedPhotoDetailView, PhotoShareView } from '../../lib/gallery-client';

interface SharePhotoModalProps {
  open: boolean;
  photo: AuthorizedPhotoDetailView | null;
  onClose: () => void;
  onShared: (share: PhotoShareView) => void;
}

export function SharePhotoModal({ open, photo, onClose, onShared }: SharePhotoModalProps) {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();

  const [connections, setConnections] = useState<EstablishedConnectionData[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [note, setNote] = useState('');
  const [confirmConsent, setConfirmConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !photo) return;
    setSelectedUserId('');
    setNote('');
    setConfirmConsent(false);
    setError(null);
    setLoadingConnections(true);

    void apiFetch<{ connections: EstablishedConnectionData[] }>('/api/connections')
      .then((res) => {
        setConnections(res.connections);
        if (res.connections.length === 1) {
          setSelectedUserId(res.connections[0].otherUserId);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load accepted connections.');
      })
      .finally(() => {
        setLoadingConnections(false);
      });
  }, [open, photo, apiFetch]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open || !photo) return null;

  const isDualCapture = photo.captureMode === 'dual' && Boolean(photo.coParticipant);

  const handleSubmit = async () => {
    if (!selectedUserId) {
      setError('Select an accepted mutual connection to share with.');
      return;
    }
    if (!confirmConsent) {
      setError('Please confirm your explicit sharing consent before continuing.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ share: PhotoShareView }>(
        `/api/photos/${encodeURIComponent(photo.id)}/shares`,
        {
          method: 'POST',
          body: JSON.stringify({
            recipientUserId: selectedUserId,
            note: note.trim(),
            confirmConsent: true,
          }),
        }
      );

      onShared(res.share);
      pushToast({
        tone: 'success',
        title:
          res.share.status === 'pending_consent'
            ? 'Dual-consent share request sent'
            : 'Photo shared privately',
        description:
          res.share.status === 'pending_consent'
            ? 'Access stays locked until the second participant approves in Consent Requests.'
            : `${res.share.recipient.displayName} can now view this photo in Shared With Me.`,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to share this photo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-photo-modal-title"
      data-testid="share-photo-modal"
    >
      <div className="w-full max-w-lg rounded-2xl bg-surface border border-hairline shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-mono text-shutter uppercase tracking-wide">
              Consent-Gated Private Share
            </p>
            <h2 id="share-photo-modal-title" className="font-display text-lg font-semibold text-ink">
              Share &ldquo;{photo.title || 'Untitled Photo'}&rdquo;
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          <div className="rounded-xl bg-subtle border border-hairline p-3.5 text-xs text-ink-secondary flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-shutter shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium text-ink">
                {isDualCapture
                  ? 'Dual-Participant Consent Required'
                  : 'Accepted Mutual Connections Only'}
              </p>
              <p className="leading-relaxed">
                {isDualCapture
                  ? `This photo includes ${photo.coParticipant?.displayName}. Sending a share request keeps access locked in Pending Consent until both participants approve. Either participant can revoke future platform access at any time.`
                  : 'Photos can only be shared privately with accepted mutual connections — never publicly. You can revoke future access at any time.'}
              </p>
            </div>
          </div>

          {error ? (
            <Alert tone="danger" title="Share error">
              {error}
            </Alert>
          ) : null}

          <div className="space-y-2">
            <p className="text-xs font-medium text-ink">Choose Accepted Connection</p>
            {loadingConnections ? (
              <div className="h-20 rounded-xl bg-subtle animate-pulse" />
            ) : connections.length === 0 ? (
              <div className="rounded-xl bg-subtle border border-hairline p-4 text-xs text-muted flex items-center gap-2.5">
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  You have no accepted mutual connections yet. Connect with members in Discover
                  first to share photos privately.
                </span>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {connections.map((conn) => {
                  const selected = selectedUserId === conn.otherUserId;
                  return (
                    <button
                      key={conn.connectionId}
                      type="button"
                      onClick={() => setSelectedUserId(conn.otherUserId)}
                      className={[
                        'w-full text-left rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer',
                        selected
                          ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                          : 'bg-surface border-hairline hover:border-hairline-strong',
                      ].join(' ')}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ProfileAvatar
                          displayName={conn.profile.displayName}
                          avatarUrl={conn.profile.avatarUrl}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">
                            {conn.profile.displayName}
                          </p>
                          <p className="text-xs font-mono text-muted truncate">
                            @{conn.profile.username}
                            {photo.coParticipant?.userId === conn.otherUserId
                              ? ' · Session partner'
                              : ''}
                          </p>
                        </div>
                      </div>
                      {selected ? (
                        <CheckCircle2 className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="share-note-input" className="block text-xs font-medium text-ink">
              Personal Note <span className="text-muted font-normal">(optional · max 200 chars)</span>
            </label>
            <textarea
              id="share-note-input"
              rows={2}
              maxLength={200}
              value={note}
              disabled={submitting}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Loved how our 4-frame strip turned out!"
              className="w-full rounded-xl bg-subtle border border-hairline px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter resize-none"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-subtle border border-hairline p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmConsent}
              disabled={submitting}
              onChange={(e) => setConfirmConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-hairline text-shutter focus:ring-shutter"
              data-testid="share-consent-checkbox"
            />
            <span className="text-xs text-ink-secondary leading-relaxed">
              <strong className="text-ink">Explicit Share Consent:</strong> I consent to sharing
              this private photo with the selected connection. I understand revoking later blocks
              future DuetBooth access, though it cannot erase files already downloaded to a device.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-success" aria-hidden="true" />
              <span>Revocable anytime</span>
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" disabled={submitting} onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={submitting}
                disabled={!selectedUserId || !confirmConsent || connections.length === 0}
                icon={<Send className="w-4 h-4" />}
                onClick={() => void handleSubmit()}
                data-testid="share-submit-btn"
              >
                {isDualCapture ? 'Request Mutual Share' : 'Share Privately'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

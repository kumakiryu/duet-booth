import { useState } from 'react';
import { Check, Download, Eye, ShieldCheck, UserMinus, X } from 'lucide-react';
import { Surface } from '../ui/Surface';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { AuthenticatedMediaImage } from './AuthenticatedMediaImage';
import { useAuth } from '../../auth/AuthProvider';
import { useToast } from '../ui/Toast';
import {
  downloadAuthenticatedMedia,
  type PendingConsentRequestView,
  type SharedWithMeItem,
} from '../../lib/gallery-client';

interface SharedAndConsentsViewProps {
  mode: 'shared' | 'consents';
  sharedWithMe: SharedWithMeItem[];
  pendingConsents: PendingConsentRequestView[];
  onSelectPhoto: (photoId: string) => void;
  onRefresh: () => void;
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function SharedAndConsentsView({
  mode,
  sharedWithMe,
  pendingConsents,
  onSelectPhoto,
  onRefresh,
}: SharedAndConsentsViewProps) {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const handleConsentDecision = async (shareId: string, decision: 'approved' | 'declined') => {
    setBusyKey(`${shareId}:${decision}`);
    try {
      await apiFetch(`/api/photo-shares/${encodeURIComponent(shareId)}/respond`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      pushToast({
        tone: decision === 'approved' ? 'success' : 'info',
        title:
          decision === 'approved'
            ? 'Dual-consent share approved'
            : 'Share request declined',
        description:
          decision === 'approved'
            ? 'Private access is now active for the approved recipient.'
            : 'The photo stays strictly private; the owner’s copy was not modified.',
      });
      onRefresh();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Consent action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemoveReference = async (shareId: string) => {
    setBusyKey(`remove:${shareId}`);
    try {
      await apiFetch(`/api/photo-shares/${encodeURIComponent(shareId)}/reference`, {
        method: 'DELETE',
      });
      pushToast({
        tone: 'info',
        title: 'Removed from Shared With Me',
        description: 'Your shared view reference was removed without affecting the owner’s photo.',
      });
      onRefresh();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not remove shared item',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadShared = async (item: SharedWithMeItem) => {
    setBusyKey(`download:${item.shareId}`);
    try {
      const ext =
        item.photo.primaryAsset.mimeType === 'image/jpeg'
          ? 'jpg'
          : item.photo.primaryAsset.mimeType === 'image/webp'
            ? 'webp'
            : 'png';
      await downloadAuthenticatedMedia(
        item.photo.primaryAsset.id,
        `duetbooth-shared-${item.photo.id.slice(0, 8)}.${ext}`
      );
      pushToast({ tone: 'success', title: 'Download started' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  if (mode === 'consents') {
    if (pendingConsents.length === 0) {
      return (
        <EmptyState
          icon={<ShieldCheck className="w-5 h-5" aria-hidden="true" />}
          kicker="Dual-Participant Consent Queue"
          title="No pending share consent requests"
          description="When a session partner requests to share a two-person photo with you or another connection, it will appear here for your explicit approval before access is unlocked."
        />
      );
    }

    return (
      <div className="space-y-4" data-testid="pending-consents-list">
        {pendingConsents.map((req) => (
          <Surface
            key={req.shareId}
            padding="md"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-hairline-strong"
          >
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-mono text-shutter uppercase tracking-wide">
                {req.consentType === 'co_participant_share_consent'
                  ? 'Co-Participant Approval Needed'
                  : 'Incoming Mutual Share Approval'}
              </p>
              <h3 className="font-display text-base font-semibold text-ink truncate">
                {req.photoTitle || 'Untitled Photobooth Strip'}
              </h3>
              <p className="text-xs text-ink-secondary leading-relaxed">
                <strong>{req.owner.displayName}</strong> (@{req.owner.username}) wants to share this{' '}
                {req.captureMode} capture with <strong>{req.recipient.displayName}</strong> (@
                {req.recipient.username}). Access remains locked until you approve.
              </p>
              {req.note ? (
                <p className="text-xs text-muted italic">&ldquo;{req.note}&rdquo;</p>
              ) : null}
              <p className="text-[11px] font-mono text-muted">
                Requested {formatShortDate(req.createdAt)} · Captured{' '}
                {formatShortDate(req.photoCreatedAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="primary"
                loading={busyKey === `${req.shareId}:approved`}
                disabled={Boolean(busyKey)}
                icon={<Check className="w-4 h-4" />}
                onClick={() => void handleConsentDecision(req.shareId, 'approved')}
              >
                Approve Share
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={busyKey === `${req.shareId}:declined`}
                disabled={Boolean(busyKey)}
                icon={<X className="w-4 h-4" />}
                onClick={() => void handleConsentDecision(req.shareId, 'declined')}
              >
                Decline
              </Button>
            </div>
          </Surface>
        ))}
      </div>
    );
  }

  if (sharedWithMe.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck className="w-5 h-5" aria-hidden="true" />}
        kicker="Shared With Me · Private Mutual Access"
        title="No photos have been shared with you yet"
        description="Photos explicitly shared with you by accepted mutual connections (after dual consent when both people appear) will appear here."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="shared-with-me-grid">
      {sharedWithMe.map((item) => {
        const previewAssetId = item.photo.thumbnailAssetId || item.photo.primaryAsset.id;
        return (
          <Surface
            key={item.shareId}
            padding="none"
            className="overflow-hidden flex flex-col justify-between group hover:border-hairline-strong transition-colors"
          >
            <button
              type="button"
              onClick={() => onSelectPhoto(item.photoId)}
              className="block w-full text-left cursor-pointer focus-visible:outline-none"
            >
              <div className="aspect-[4/3] bg-subtle border-b border-hairline overflow-hidden">
                <AuthenticatedMediaImage
                  assetId={previewAssetId}
                  alt={item.photo.title || `Photo shared by ${item.owner.displayName}`}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-4 space-y-1">
                <p className="text-xs font-mono text-muted truncate">
                  Shared by @{item.owner.username} · {formatShortDate(item.sharedAt ?? item.createdAt)}
                </p>
                <h3 className="font-display text-sm font-semibold text-ink truncate">
                  {item.photo.title || 'Untitled Photo'}
                </h3>
                {item.note ? (
                  <p className="text-xs text-muted line-clamp-2">&ldquo;{item.note}&rdquo;</p>
                ) : null}
              </div>
            </button>

            <div className="px-4 pb-3.5 pt-2 border-t border-hairline flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Eye className="w-3.5 h-3.5" />}
                  onClick={() => onSelectPhoto(item.photoId)}
                >
                  View
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  loading={busyKey === `download:${item.shareId}`}
                  icon={<Download className="w-3.5 h-3.5" />}
                  onClick={() => void handleDownloadShared(item)}
                >
                  Save
                </Button>
              </div>
              <Button
                size="sm"
                variant="ghost"
                loading={busyKey === `remove:${item.shareId}`}
                icon={<UserMinus className="w-3.5 h-3.5" />}
                title="Remove from your Shared With Me view (does not delete owner's copy)"
                onClick={() => void handleRemoveReference(item.shareId)}
              >
                Remove
              </Button>
            </div>
          </Surface>
        );
      })}
    </div>
  );
}

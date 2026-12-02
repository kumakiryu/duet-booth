import { useEffect, useState, type FormEvent } from 'react';
import {
  Ban,
  Check,
  Clock,
  Flag,
  Loader2,
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Input';
import { Switch } from '../ui/Switch';
import { Alert } from '../ui/Alert';
import { useToast } from '../ui/Toast';
import {
  BOOTH_MODE_LABELS,
  CONNECTION_INTENT_LABELS,
  useAuth,
} from '../../auth/AuthProvider';
import type { BoothModeId, ConnectionIntent } from '../../lib/validation';
import {
  REPORT_CATEGORY_LABELS,
  VALID_REPORT_CATEGORIES,
  type ReportCategory,
} from '../../lib/discovery';
import type { DetailedProfileData } from './types';

export function ProfileAvatar({
  displayName,
  avatarUrl,
  size = 'md',
}: {
  displayName: string;
  avatarUrl: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'lg'
      ? 'w-16 h-16 rounded-2xl text-lg'
      : size === 'sm'
        ? 'w-10 h-10 rounded-xl text-xs'
        : 'w-12 h-12 rounded-xl text-sm';

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (avatarUrl && avatarUrl.startsWith('https://')) {
    return (
      <img
        src={avatarUrl}
        alt={displayName}
        className={`${sizeClass} object-cover border border-hairline shrink-0`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} bg-subtle border border-hairline flex items-center justify-center font-display font-semibold text-ink shrink-0`}
    >
      {initials || 'DB'}
    </div>
  );
}

export function formatAvailabilityLabel(status: string | null): string | null {
  switch (status) {
    case 'online':
      return 'Online';
    case 'in_booth':
      return 'In Photobooth';
    case 'away':
      return 'Away';
    case 'offline':
      return 'Offline';
    default:
      return null;
  }
}

export function SendRequestModal({
  open,
  targetUsername,
  targetDisplayName,
  onClose,
  onCompleted,
}: {
  open: boolean;
  targetUsername: string | null;
  targetDisplayName: string;
  onClose: () => void;
  onCompleted: (outcome: 'request_sent' | 'mutual_connected') => void;
}) {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setNote('');
      setError('');
    }
  }, [open, targetUsername]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetUsername) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        outcome: 'request_sent' | 'mutual_connected';
      }>('/api/connection-requests', {
        method: 'POST',
        body: JSON.stringify({ targetUsername, note: note.trim() }),
      });
      pushToast({
        tone: 'success',
        title:
          res.outcome === 'mutual_connected'
            ? `Connected with ${targetDisplayName}`
            : `Request sent to @${targetUsername}`,
        description:
          res.outcome === 'mutual_connected'
            ? 'They had already requested to connect with you — your mutual connection is now active.'
            : 'They will see your intro note in their Connection Requests queue.',
      });
      onCompleted(res.outcome);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send connection request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={`Connect with ${targetDisplayName}`}
      description={`Send a mutual connection request to @${targetUsername ?? ''}. Connections are established only when accepted by both people.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Textarea
          label="Short intro note (optional)"
          placeholder="Say hello or mention a shared interest..."
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={submitting}
          helperText={`${note.trim().length} / 200 characters · Expires automatically after 14 days if unanswered.`}
        />

        {error ? (
          <Alert tone="danger" title="Could not send request">
            {error}
          </Alert>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={submitting}
            icon={<UserPlus className="w-4 h-4" />}
          >
            Send Request
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function BlockUserModal({
  open,
  targetUsername,
  targetDisplayName,
  onClose,
  onBlocked,
}: {
  open: boolean;
  targetUsername: string | null;
  targetDisplayName: string;
  onClose: () => void;
  onBlocked: () => void;
}) {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open, targetUsername]);

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetUsername) return;
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/api/blocks', {
        method: 'POST',
        body: JSON.stringify({ targetUsername, reason: reason.trim() || undefined }),
      });
      pushToast({
        tone: 'info',
        title: `Blocked @${targetUsername}`,
        description:
          'Any existing connection or pending requests have been removed, and you are mutually hidden.',
      });
      onBlocked();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to block account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={`Block ${targetDisplayName}?`}
      description={`Blocking @${targetUsername ?? ''} immediately severs any connection, cancels pending requests, and hides both profiles from each other.`}
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <Textarea
          label="Private note (optional)"
          placeholder="Optional note for your Privacy Center block list..."
          maxLength={240}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={submitting}
          helperText="Only visible to you in Privacy Center."
        />

        {error ? (
          <Alert tone="danger" title="Block failed">
            {error}
          </Alert>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            loading={submitting}
            icon={<Ban className="w-4 h-4" />}
          >
            Confirm Block
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function ReportUserModal({
  open,
  targetUsername,
  targetDisplayName,
  targetType = 'profile',
  sessionId = null,
  photoId = null,
  shareId = null,
  conversationId = null,
  messageId = null,
  postId = null,
  commentId = null,
  onClose,
  onSubmitted,
}: {
  open: boolean;
  targetUsername: string | null;
  targetDisplayName: string;
  targetType?:
    | 'profile'
    | 'connection'
    | 'session'
    | 'shared_media'
    | 'message'
    | 'feed_post'
    | 'post_comment'
    | 'privacy_violation'
    | 'other';
  sessionId?: string | null;
  photoId?: string | null;
  shareId?: string | null;
  conversationId?: string | null;
  messageId?: string | null;
  postId?: string | null;
  commentId?: string | null;
  onClose: () => void;
  onSubmitted: (blocked: boolean) => void;
}) {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();
  const [category, setCategory] = useState<ReportCategory>(
    targetType === 'shared_media' ? 'non_consensual_sharing' : 'harassment'
  );
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setCategory(targetType === 'shared_media' ? 'non_consensual_sharing' : 'harassment');
      setDetails('');
      setAlsoBlock(true);
      setError('');
    }
  }, [open, targetUsername, targetType]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetUsername) return;
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetUsername,
          targetType,
          category,
          details: details.trim(),
          alsoBlock,
          sessionId: sessionId || undefined,
          photoId: photoId || undefined,
          shareId: shareId || undefined,
          conversationId: conversationId || undefined,
          messageId: messageId || undefined,
          postId: postId || undefined,
          commentId: commentId || undefined,
        }),
      });
      pushToast({
        tone: 'success',
        title: 'Safety report submitted',
        description: alsoBlock
          ? `Report logged for review and @${targetUsername} has been blocked.`
          : 'Your confidential report has been queued for trust and safety review.',
      });
      onSubmitted(alsoBlock);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={`Report ${targetDisplayName}`}
      description={`Submit a confidential safety report regarding @${targetUsername ?? ''}.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {sessionId || photoId || shareId || conversationId || messageId || postId || commentId ? (
          <Alert tone="info" title="Evidence reference attached">
            {sessionId
              ? 'This report automatically includes a server-verified reference to your active session.'
              : commentId
                ? 'This report automatically includes a server-verified reference to this comment so moderators can review and restrict it if needed.'
                : postId
                  ? 'This report automatically includes a server-verified reference to this feed post so moderators can review and restrict it if needed.'
                  : conversationId || messageId
                    ? 'This report automatically includes a server-verified reference to this conversation so moderators can review the reported message.'
                    : 'This report automatically includes a server-verified reference to this shared photo so moderators can review and revoke access if needed.'}
          </Alert>
        ) : null}

        <Select
          label="Report category"
          value={category}
          disabled={submitting}
          onChange={(e) => setCategory(e.target.value as ReportCategory)}
          options={VALID_REPORT_CATEGORIES.map((cat) => ({
            value: cat,
            label: REPORT_CATEGORY_LABELS[cat],
          }))}
        />

        <Textarea
          label="Additional context (optional)"
          placeholder="Describe what happened so our safety team can review..."
          maxLength={1000}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          disabled={submitting}
          helperText={`${details.trim().length} / 1000 characters`}
        />

        <Switch
          label={`Also block @${targetUsername ?? 'this account'}`}
          description="Immediately hides both profiles, removes any connection, terminates live sessions, and revokes shared photo access."
          checked={alsoBlock}
          disabled={submitting}
          onChange={setAlsoBlock}
        />

        {error ? (
          <Alert tone="danger" title="Could not submit report">
            {error}
          </Alert>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            loading={submitting}
            icon={<Flag className="w-4 h-4" />}
          >
            Submit Report
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function ProfileDetailModal({
  username,
  open,
  onClose,
  onMutated,
}: {
  username: string | null;
  open: boolean;
  onClose: () => void;
  onMutated: () => void;
}) {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();

  const [detail, setDetail] = useState<DetailedProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const loadDetail = async (handle: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<DetailedProfileData>(
        `/api/profiles/${encodeURIComponent(handle)}`
      );
      setDetail(data);
    } catch (err) {
      setDetail(null);
      setError(err instanceof Error ? err.message : 'Unable to load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && username) {
      void loadDetail(username);
    } else if (!open) {
      setDetail(null);
      setError('');
    }
  }, [open, username]);

  const handleRequestAction = async (
    requestId: string,
    action: 'accept' | 'decline' | 'cancel'
  ) => {
    setActionBusy(true);
    try {
      await apiFetch(`/api/connection-requests/${encodeURIComponent(requestId)}/${action}`, {
        method: 'POST',
      });
      pushToast({
        tone: action === 'accept' ? 'success' : 'info',
        title:
          action === 'accept'
            ? 'Connection accepted'
            : action === 'decline'
              ? 'Request declined'
              : 'Request canceled',
      });
      onMutated();
      if (username) await loadDetail(username);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveConnection = async (connectionId: string) => {
    setActionBusy(true);
    try {
      await apiFetch(`/api/connections/${encodeURIComponent(connectionId)}`, {
        method: 'DELETE',
      });
      pushToast({
        tone: 'info',
        title: 'Connection removed',
        description: 'Removing a connection does not alter your block list.',
      });
      onMutated();
      onClose();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not remove connection',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const sharedSet = new Set(detail?.compatibility.sharedInterestIds ?? []);
  const availability = formatAvailabilityLabel(detail?.profile.availabilityStatus ?? null);

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={detail ? detail.profile.displayName : 'Member Profile'}
        description={detail ? `@${detail.profile.username}` : undefined}
      >
        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading profile details...</span>
          </div>
        ) : error ? (
          <Alert tone="danger" title="Profile unavailable">
            {error}
          </Alert>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <ProfileAvatar
                displayName={detail.profile.displayName}
                avatarUrl={detail.profile.avatarUrl}
                size="lg"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-mono text-muted">
                  {CONNECTION_INTENT_LABELS[detail.profile.connectionIntent as ConnectionIntent] ??
                    detail.profile.connectionIntent}
                  {availability ? ` · ${availability}` : ''}
                </p>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  {detail.profile.bio || 'No personal intro added yet.'}
                </p>
              </div>
            </div>

            {!detail.isSelf ? (
              <div className="p-3.5 rounded-xl bg-subtle border border-hairline space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                    <Sparkles className="w-3.5 h-3.5 text-shutter" aria-hidden="true" />
                    Shared Compatibility
                  </span>
                  <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                    {detail.compatibility.score}% match
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {detail.compatibility.reasons.length > 0
                    ? detail.compatibility.reasons.join(' · ')
                    : 'Calculated from shared interests, booth styles, and connection intent.'}
                </p>
              </div>
            ) : null}

            {/* Interests */}
            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-wide text-muted">
                Interests ({detail.profile.interests.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {detail.profile.interests.map((item) => {
                  const isShared = !detail.isSelf && sharedSet.has(item.id);
                  return (
                    <span
                      key={item.id}
                      className={[
                        'px-2.5 py-1 rounded-md text-xs border',
                        isShared
                          ? 'bg-subtle border-shutter text-ink font-medium'
                          : 'bg-canvas border-hairline text-muted',
                      ].join(' ')}
                    >
                      {item.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Preferred Photobooth Modes */}
            {detail.profile.preferredBoothModes.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wide text-muted">
                  Preferred Booth Layouts
                </p>
                <p className="text-sm text-ink-secondary">
                  {detail.profile.preferredBoothModes
                    .map((mode) => BOOTH_MODE_LABELS[mode as BoothModeId] ?? mode)
                    .join(' · ')}
                </p>
              </div>
            ) : null}

            {/* Relationship & Safety Actions */}
            {!detail.isSelf ? (
              <div className="pt-3 border-t border-hairline space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {detail.relationship === 'none' ? (
                    <Button
                      variant="primary"
                      icon={<UserPlus className="w-4 h-4" />}
                      onClick={() => setRequestOpen(true)}
                    >
                      Send Connection Request
                    </Button>
                  ) : null}

                  {detail.relationship === 'pending_outgoing' && detail.pendingRequestId ? (
                    <Button
                      variant="secondary"
                      loading={actionBusy}
                      icon={<Clock className="w-4 h-4" />}
                      onClick={() => handleRequestAction(detail.pendingRequestId!, 'cancel')}
                    >
                      Cancel Pending Request
                    </Button>
                  ) : null}

                  {detail.relationship === 'pending_incoming' && detail.pendingRequestId ? (
                    <>
                      <Button
                        variant="primary"
                        loading={actionBusy}
                        icon={<Check className="w-4 h-4" />}
                        onClick={() => handleRequestAction(detail.pendingRequestId!, 'accept')}
                      >
                        Accept Request
                      </Button>
                      <Button
                        variant="secondary"
                        loading={actionBusy}
                        icon={<X className="w-4 h-4" />}
                        onClick={() => handleRequestAction(detail.pendingRequestId!, 'decline')}
                      >
                        Decline
                      </Button>
                    </>
                  ) : null}

                  {detail.relationship === 'connected' && detail.connectionId ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-consent mr-2">
                        <UserCheck className="w-4 h-4" aria-hidden="true" />
                        Mutual Connection
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={actionBusy}
                        icon={<UserMinus className="w-3.5 h-3.5" />}
                        onClick={() => handleRemoveConnection(detail.connectionId!)}
                      >
                        Remove Connection
                      </Button>
                    </>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Report Member</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlockOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-danger hover:opacity-80 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Block Member</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <SendRequestModal
        open={requestOpen}
        targetUsername={detail?.profile.username ?? null}
        targetDisplayName={detail?.profile.displayName ?? ''}
        onClose={() => setRequestOpen(false)}
        onCompleted={() => {
          onMutated();
          if (username) void loadDetail(username);
        }}
      />

      <BlockUserModal
        open={blockOpen}
        targetUsername={detail?.profile.username ?? null}
        targetDisplayName={detail?.profile.displayName ?? ''}
        onClose={() => setBlockOpen(false)}
        onBlocked={() => {
          onMutated();
          onClose();
        }}
      />

      <ReportUserModal
        open={reportOpen}
        targetUsername={detail?.profile.username ?? null}
        targetDisplayName={detail?.profile.displayName ?? ''}
        onClose={() => setReportOpen(false)}
        onSubmitted={(blocked) => {
          if (blocked) {
            onMutated();
            onClose();
          }
        }}
      />
    </>
  );
}

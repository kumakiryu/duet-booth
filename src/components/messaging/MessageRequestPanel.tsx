import { useState, type FormEvent } from 'react';
import { Check, Clock, Inbox, MailPlus, Send, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { Modal } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { ProfileAvatar } from '../social/ProfileDetailModal';
import { MAX_MESSAGE_REQUEST_LENGTH } from '../../lib/messaging';
import type { MessageRequestItem } from './types';

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function MessageRequestPanel({
  incoming,
  outgoing,
  loading,
  busyId,
  onAccept,
  onDecline,
  onCancel,
  onSendNewRequest,
  onOpenProfile,
}: {
  incoming: MessageRequestItem[];
  outgoing: MessageRequestItem[];
  loading: boolean;
  busyId: string | null;
  onAccept: (requestId: string) => Promise<void>;
  onDecline: (requestId: string) => Promise<void>;
  onCancel: (requestId: string) => Promise<void>;
  onSendNewRequest: (targetUsername: string, message: string) => Promise<void>;
  onOpenProfile: (username: string) => void;
}) {
  const [newOpen, setNewOpen] = useState(false);
  const [targetUsername, setTargetUsername] = useState('');
  const [introText, setIntroText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedHandle = targetUsername.trim().replace(/^@+/, '');
    if (!cleanedHandle) {
      setFormError('Enter a member @username.');
      return;
    }
    if (!introText.trim()) {
      setFormError('Write a brief introductory message.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onSendNewRequest(cleanedHandle, introText.trim());
      setTargetUsername('');
      setIntroText('');
      setNewOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send message request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-canvas">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink">Message Requests</h2>
          <p className="text-xs text-muted max-w-lg leading-relaxed">
            People who are not yet mutual connections land here first. Accepting opens a private
            conversation; declining keeps your inbox private.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<MailPlus className="w-4 h-4" />}
          onClick={() => {
            setFormError('');
            setNewOpen(true);
          }}
        >
          New Request
        </Button>
      </div>

      {/* Incoming Requests */}
      <section aria-label="Incoming message requests" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted">
            Incoming ({incoming.length})
          </h3>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[0, 1].map((n) => (
              <div
                key={n}
                className="h-24 rounded-2xl bg-subtle border border-hairline animate-pulse"
              />
            ))}
          </div>
        ) : incoming.length === 0 ? (
          <div className="p-6 rounded-2xl border border-hairline bg-surface text-center space-y-1.5">
            <Inbox className="w-5 h-5 mx-auto text-muted" aria-hidden="true" />
            <p className="text-sm font-medium text-ink">No incoming requests</p>
            <p className="text-xs text-muted">
              When someone outside your connections sends a request, it will appear here.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {incoming.map((req) => {
              const isBusy = busyId === req.id;
              return (
                <li
                  key={req.id}
                  className="p-4 rounded-2xl bg-surface border border-hairline space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(req.peer.username)}
                      className="shrink-0 cursor-pointer rounded-xl focus:outline-none focus:ring-2 focus:ring-shutter"
                      aria-label={`View ${req.peer.displayName}'s profile`}
                    >
                      <ProfileAvatar
                        displayName={req.peer.displayName}
                        avatarUrl={req.peer.avatarUrl}
                        size="md"
                      />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(req.peer.username)}
                          className="text-sm font-semibold text-ink hover:text-shutter transition-colors truncate cursor-pointer"
                        >
                          {req.peer.displayName}
                        </button>
                        <span className="text-[11px] font-mono text-muted">
                          {formatRelativeDate(req.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-muted">
                        @{req.peer.username}
                        {req.sharedInterestCount > 0
                          ? ` · ${req.sharedInterestCount} shared ${req.sharedInterestCount === 1 ? 'spark' : 'sparks'}`
                          : ''}
                      </p>
                      <p className="text-sm text-ink-secondary leading-relaxed pt-1 whitespace-pre-wrap break-words">
                        {req.initialMessage}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-hairline/70">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      icon={<X className="w-3.5 h-3.5" />}
                      onClick={() => void onDecline(req.id)}
                    >
                      Decline
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={isBusy}
                      icon={<Check className="w-3.5 h-3.5" />}
                      onClick={() => void onAccept(req.id)}
                    >
                      Accept &amp; Chat
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Outgoing Requests */}
      <section aria-label="Outgoing message requests" className="space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-muted">
          Sent ({outgoing.length})
        </h3>
        {outgoing.length === 0 ? (
          <p className="text-xs text-muted">No pending outgoing requests.</p>
        ) : (
          <ul className="space-y-2.5">
            {outgoing.map((req) => {
              const isBusy = busyId === req.id;
              return (
                <li
                  key={req.id}
                  className="p-3.5 rounded-2xl bg-surface border border-hairline flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <ProfileAvatar
                      displayName={req.peer.displayName}
                      avatarUrl={req.peer.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium text-ink truncate">
                        {req.peer.displayName}{' '}
                        <span className="text-xs font-mono text-muted">@{req.peer.username}</span>
                      </p>
                      <p className="text-xs text-ink-secondary line-clamp-2 break-words">
                        {req.initialMessage}
                      </p>
                      <p className="text-[11px] font-mono text-muted inline-flex items-center gap-1 pt-0.5">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        Pending · sent {formatRelativeDate(req.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={isBusy}
                    onClick={() => void onCancel(req.id)}
                  >
                    Cancel
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Modal
        open={newOpen}
        onClose={() => {
          if (!submitting) setNewOpen(false);
        }}
        title="Send a message request"
        description="Reach out to a DuetBooth member by @username. If you are already mutually connected, this opens your chat directly."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Member @username"
            placeholder="e.g. maya_studio"
            value={targetUsername}
            onChange={(e) => setTargetUsername(e.target.value)}
            disabled={submitting}
            autoComplete="off"
          />
          <Textarea
            label="Introductory message"
            placeholder="Say hello or mention a shared interest..."
            maxLength={MAX_MESSAGE_REQUEST_LENGTH}
            value={introText}
            onChange={(e) => setIntroText(e.target.value)}
            disabled={submitting}
            helperText={`${introText.trim().length} / ${MAX_MESSAGE_REQUEST_LENGTH} characters · Expires after 14 days if unanswered.`}
          />

          {formError ? (
            <Alert tone="danger" title="Unable to send request">
              {formError}
            </Alert>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" disabled={submitting} onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              icon={<Send className="w-4 h-4" />}
            >
              Send Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

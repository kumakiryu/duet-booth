import { useState } from 'react';
import { Clock, ShieldCheck, Video } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { useToast } from '../ui/Toast';
import { useAuth } from '../../auth/AuthProvider';
import { useRouter } from '../../router/RouterProvider';
import type { SessionDetailData } from './types';

export interface SessionInviteModalProps {
  open: boolean;
  targetUsername: string | null;
  targetDisplayName: string;
  onClose: () => void;
}

export function SessionInviteModal({
  open,
  targetUsername,
  targetDisplayName,
  onClose,
}: SessionInviteModalProps) {
  const { apiFetch } = useAuth();
  const { pushToast } = useToast();
  const { navigate } = useRouter();

  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    if (submitting) return;
    setError('');
    setNote('');
    onClose();
  };

  const handleSendInvite = async () => {
    if (!targetUsername) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch<{ session: SessionDetailData }>('/api/sessions/invitations', {
        method: 'POST',
        body: JSON.stringify({
          targetUsername,
          note: note.trim(),
        }),
      });
      pushToast({
        tone: 'success',
        title: `Session invitation sent to ${targetDisplayName}`,
        description: 'Invitation expires in 60 seconds unless accepted.',
      });
      setNote('');
      onClose();
      navigate(`/session/${res.session.sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send session invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={`Invite ${targetDisplayName} to a Real-Time Session`}
      description={
        targetUsername
          ? `Start a private 1-on-1 real-time WebRTC session with @${targetUsername}.`
          : undefined
      }
      footer={
        <>
          <Button variant="ghost" disabled={submitting} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={submitting}
            icon={<Video className="w-4 h-4" />}
            onClick={() => void handleSendInvite()}
          >
            Send Session Invite
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? (
          <Alert tone="danger" title="Could not send invitation">
            {error}
          </Alert>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="session-invite-note" className="text-sm font-medium text-ink block">
            Optional note (up to 160 characters)
          </label>
          <textarea
            id="session-invite-note"
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 160))}
            rows={2}
            maxLength={160}
            placeholder="Want to hop into a quick live session?"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong hover:border-muted focus:border-cobalt transition-colors duration-150 resize-none"
          />
          <p className="text-xs font-mono text-muted text-right">{note.length}/160</p>
        </div>

        <div className="rounded-xl bg-subtle border border-hairline p-3.5 space-y-2 text-xs text-ink-secondary">
          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-shutter shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Invitations automatically expire after <strong>60 seconds</strong> if unanswered.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Camera and microphone stay <strong>off by default</strong>. Both participants must
              grant explicit consent before peer-to-peer media connects.
            </span>
          </div>
        </div>
      </div>
    </Modal>
  );
}

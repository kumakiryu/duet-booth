import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ImagePlus, Pencil, Reply, Send, WifiOff, X } from 'lucide-react';
import { MAX_MESSAGE_LENGTH } from '../../lib/messaging';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';
import type { SelectedPhotoAttachment } from './AttachmentPickerModal';
import type { MessageItem } from './types';

export function MessageComposer({
  disabled,
  disabledReason,
  wsDisconnected,
  sending,
  replyTarget,
  editingMessage,
  selectedAttachment,
  onOpenAttachmentPicker,
  onClearAttachment,
  onClearReply,
  onCancelEdit,
  onTypingActivity,
  onSend,
  onSubmitEdit,
}: {
  disabled: boolean;
  disabledReason?: string | null;
  wsDisconnected: boolean;
  sending: boolean;
  replyTarget: MessageItem | null;
  editingMessage: MessageItem | null;
  selectedAttachment: SelectedPhotoAttachment | null;
  onOpenAttachmentPicker: () => void;
  onClearAttachment: () => void;
  onClearReply: () => void;
  onCancelEdit: () => void;
  onTypingActivity: (isTyping: boolean) => void;
  onSend: (text: string) => Promise<void>;
  onSubmitEdit: (messageId: string, nextText: string) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const idleTimerRef = useRef<number | null>(null);
  const lastTypingEmitRef = useRef(0);

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.body);
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    if (replyTarget) {
      textareaRef.current?.focus();
    }
  }, [replyTarget]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(140, Math.max(40, el.scrollHeight))}px`;
  }, [text]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  const stopTypingSoon = () => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    onTypingActivity(false);
  };

  const handleChange = (nextValue: string) => {
    setText(nextValue);
    if (editingMessage || disabled) return;

    const hasContent = nextValue.trim().length > 0;
    if (!hasContent) {
      stopTypingSoon();
      return;
    }

    const now = Date.now();
    if (now - lastTypingEmitRef.current > 2400) {
      lastTypingEmitRef.current = now;
      onTypingActivity(true);
    }

    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      onTypingActivity(false);
      idleTimerRef.current = null;
    }, 2800);
  };

  const trimmed = text.trim();
  const canSubmit = Boolean(
    !disabled &&
      !sending &&
      (editingMessage
        ? trimmed.length > 0 && trimmed !== editingMessage.body.trim()
        : trimmed.length > 0 || selectedAttachment !== null) &&
      trimmed.length <= MAX_MESSAGE_LENGTH
  );

  const handleSubmit = async () => {
    if (!canSubmit) return;
    stopTypingSoon();
    if (editingMessage) {
      await onSubmitEdit(editingMessage.id, trimmed);
      setText('');
      return;
    }
    const payload = trimmed;
    setText('');
    await onSend(payload);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    } else if (e.key === 'Escape') {
      if (editingMessage) {
        setText('');
        onCancelEdit();
      } else if (replyTarget) {
        onClearReply();
      }
    }
  };

  if (disabled) {
    return (
      <div className="shrink-0 px-4 py-3.5 bg-surface border-t border-hairline text-center">
        <p className="text-xs text-muted">
          {disabledReason || 'You can no longer send messages in this conversation.'}
        </p>
      </div>
    );
  }

  return (
    <div className="shrink-0 bg-surface border-t border-hairline px-3 sm:px-4 py-2.5 space-y-2">
      {wsDisconnected ? (
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-warning px-1">
          <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Reconnecting live channel — messages still send securely via HTTPS.</span>
        </div>
      ) : null}

      {/* Edit or Reply Context Banner */}
      {editingMessage ? (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-subtle border border-hairline text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Pencil className="w-3.5 h-3.5 text-shutter shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-medium text-ink">Editing message</p>
              <p className="text-muted truncate">{editingMessage.body}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setText('');
              onCancelEdit();
            }}
            aria-label="Cancel editing"
            className="w-6 h-6 rounded-md text-muted hover:text-ink flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : replyTarget ? (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-subtle border border-hairline text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Reply className="w-3.5 h-3.5 text-shutter shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-medium text-ink">Replying to message</p>
              <p className="text-muted truncate">
                {replyTarget.body || (replyTarget.messageType === 'photo' ? 'Photo' : 'Message')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearReply}
            aria-label="Cancel reply"
            className="w-6 h-6 rounded-md text-muted hover:text-ink flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Selected photo attachment preview chip */}
      {selectedAttachment && !editingMessage ? (
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-subtle border border-hairline">
          <div className="w-11 h-11 rounded-lg overflow-hidden border border-hairline shrink-0">
            <AuthenticatedMediaImage
              assetId={selectedAttachment.thumbnailAssetId || selectedAttachment.assetId}
              alt={selectedAttachment.title}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-ink truncate">{selectedAttachment.title}</p>
            <p className="text-[11px] text-muted">Private photo attached · Add a caption or send</p>
          </div>
          <button
            type="button"
            onClick={onClearAttachment}
            aria-label="Remove attached photo"
            className="w-7 h-7 rounded-lg text-muted hover:text-ink hover:bg-canvas flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Main composer row */}
      <div className="flex items-end gap-2">
        {!editingMessage ? (
          <button
            type="button"
            onClick={onOpenAttachmentPicker}
            aria-label="Attach private photo"
            title="Attach photo from gallery or upload"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-hairline bg-canvas text-muted hover:text-ink hover:border-shutter/60 transition-colors cursor-pointer shrink-0"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null}

        <div className="flex-1 min-w-0 relative">
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={MAX_MESSAGE_LENGTH + 50}
            placeholder={
              editingMessage
                ? 'Edit your message...'
                : selectedAttachment
                  ? 'Add an optional caption...'
                  : 'Write a message...'
            }
            aria-label={editingMessage ? 'Edit message text' : 'Message text'}
            className="w-full min-h-10 max-h-36 px-3.5 py-2.5 rounded-xl bg-canvas border border-hairline text-sm text-ink placeholder:text-muted resize-none focus:outline-none focus:ring-2 focus:ring-shutter leading-snug"
          />
        </div>

        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSubmit()}
          aria-label={editingMessage ? 'Save edited message' : 'Send message'}
          className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-shutter text-shutter-ink hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {text.length > MAX_MESSAGE_LENGTH - 250 ? (
        <div className="flex justify-end px-1">
          <span
            className={[
              'text-[11px] font-mono tabular-nums',
              trimmed.length > MAX_MESSAGE_LENGTH ? 'text-danger font-semibold' : 'text-muted',
            ].join(' ')}
          >
            {trimmed.length} / {MAX_MESSAGE_LENGTH}
          </span>
        </div>
      ) : null}
    </div>
  );
}

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageCircle, Mic, MicOff, Send } from 'lucide-react';
import { Surface } from '../ui/Surface';
import { Button } from '../ui/Button';
import { MAX_SESSION_CHAT_LENGTH } from '../../lib/random-match';
import type { SessionChatMessage } from './types';

const QUICK_STARTERS = [
  'Hey! Nice to match with you 👋',
  'Want to talk on mic or snap a photostrip?',
  'What kind of music or movies are you into?',
] as const;

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export interface SessionChatPanelProps {
  myUserId: string;
  peerDisplayName: string;
  messages: readonly SessionChatMessage[];
  onSendMessage: (text: string) => void;
  micEnabled: boolean;
  micBusy: boolean;
  onToggleMic: () => void;
  isRandomMatch: boolean;
  connected: boolean;
}

export function SessionChatPanel({
  myUserId,
  peerDisplayName,
  messages,
  onSendMessage,
  micEnabled,
  micBusy,
  onToggleMic,
  isRandomMatch,
  connected,
}: SessionChatPanelProps) {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  return (
    <Surface padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-subtle text-shutter">
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Live Chat with {peerDisplayName}
            </h2>
            <p className="text-xs text-muted">
              {isRandomMatch
                ? 'Matched live — say hello by text or tap mic to talk right away.'
                : 'Messages stay only in this live session and are not saved afterward.'}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant={micEnabled ? 'secondary' : 'primary'}
          loading={micBusy}
          icon={micEnabled ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          onClick={onToggleMic}
        >
          {micEnabled ? 'Mute Mic' : 'Talk on Mic'}
        </Button>
      </div>

      {/* Scrollable Message Thread */}
      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label={`Chat messages with ${peerDisplayName}`}
        className="h-60 overflow-y-auto rounded-xl bg-canvas border border-hairline p-3.5 space-y-2.5"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4">
            <p className="text-sm text-muted">
              Say hi to <span className="font-medium text-ink">{peerDisplayName}</span> to start
              talking!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {QUICK_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  disabled={!connected}
                  onClick={() => onSendMessage(starter)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-subtle border border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong transition-colors cursor-pointer disabled:opacity-50"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.fromUserId === myUserId;
            return (
              <div
                key={msg.messageId}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={[
                    'max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap',
                    isMine
                      ? 'bg-ink text-canvas rounded-br-sm'
                      : 'bg-subtle text-ink border border-hairline rounded-bl-sm',
                  ].join(' ')}
                >
                  {msg.text}
                </div>
                <span className="text-[11px] text-muted mt-1 px-1">
                  {isMine ? 'You' : peerDisplayName}
                  {msg.createdAt ? ` · ${formatMessageTime(msg.createdAt)}` : ''}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Chat Composer */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor="session-chat-input" className="sr-only">
          Write a message to {peerDisplayName}
        </label>
        <input
          id="session-chat-input"
          type="text"
          value={draft}
          maxLength={MAX_SESSION_CHAT_LENGTH}
          disabled={!connected}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            connected ? `Message ${peerDisplayName}...` : 'Reconnecting live chat...'
          }
          className="flex-1 min-h-11 px-3.5 py-2.5 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong hover:border-muted focus:border-cobalt transition-colors duration-150"
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!connected || draft.trim().length === 0}
          icon={<Send className="w-4 h-4" />}
        >
          Send
        </Button>
      </form>
    </Surface>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  CheckCheck,
  Download,
  Flag,
  ImageOff,
  Loader2,
  Pencil,
  Reply,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import {
  CONVERSATION_THEMES,
  VALID_MESSAGE_REACTIONS,
  evaluateMessageEditEligibility,
  type MessageReactionEmoji,
} from '../../lib/messaging';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';
import { downloadAuthenticatedMedia } from '../../lib/gallery-client';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import type { ConversationDetail, MessageAttachment, MessageItem } from './types';

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatDayDivider(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function MessageTimeline({
  conversation,
  messages,
  currentUserId,
  loading,
  loadingOlder,
  hasMoreOlder,
  isPeerTyping,
  searchQuery,
  onLoadOlder,
  onReply,
  onStartEdit,
  onDeleteMessage,
  onToggleReaction,
  onReportMessage,
}: {
  conversation: ConversationDetail;
  messages: MessageItem[];
  currentUserId: string;
  loading: boolean;
  loadingOlder: boolean;
  hasMoreOlder: boolean;
  isPeerTyping: boolean;
  searchQuery: string;
  onLoadOlder: () => void;
  onReply: (message: MessageItem) => void;
  onStartEdit: (message: MessageItem) => void;
  onDeleteMessage: (messageId: string, scope: 'me' | 'everyone') => void;
  onToggleReaction: (messageId: string, emoji: MessageReactionEmoji) => void;
  onReportMessage: (messageId: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);
  const prevConvIdRef = useRef<string | null>(null);

  const [showJumpBottom, setShowJumpBottom] = useState(false);
  const [reactionMenuMsgId, setReactionMenuMsgId] = useState<string | null>(null);
  const [lightboxAttachment, setLightboxAttachment] = useState<MessageAttachment | null>(null);
  const [downloading, setDownloading] = useState(false);

  const themeSpec = CONVERSATION_THEMES[conversation.theme] ?? CONVERSATION_THEMES.warm_studio;
  const isDarkThemeSurface = conversation.theme === 'darkroom' || conversation.theme === 'midnight';

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const convChanged = prevConvIdRef.current !== conversation.id;
    const grew = messages.length > prevCountRef.current;
    prevConvIdRef.current = conversation.id;
    prevCountRef.current = messages.length;

    if (convChanged) {
      bottomRef.current?.scrollIntoView({ behavior: 'auto' });
      setShowJumpBottom(false);
      return;
    }

    if (grew) {
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (distanceFromBottom < 220) {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      } else {
        setShowJumpBottom(true);
      }
    }
  }, [conversation.id, messages.length]);

  useEffect(() => {
    if (!reactionMenuMsgId) return;
    const close = () => setReactionMenuMsgId(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [reactionMenuMsgId]);

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowJumpBottom(distanceFromBottom > 260);
  };

  // Determine the last own message seen by peer (when reciprocal read receipts are enabled)
  const lastOwnMessageId = [...messages]
    .reverse()
    .find((m) => m.senderId === currentUserId && m.messageType !== 'system')?.id;

  const peerSeenLastOwn = Boolean(
    conversation.canShowReadReceipts &&
      lastOwnMessageId &&
      conversation.peerLastReadMessageId &&
      (conversation.peerLastReadMessageId === lastOwnMessageId ||
        (conversation.peerLastReadAt &&
          new Date(conversation.peerLastReadAt).getTime() >=
            new Date(
              messages.find((m) => m.id === lastOwnMessageId)?.createdAt ?? 0
            ).getTime()))
  );

  const handleDownloadLightbox = async () => {
    if (!lightboxAttachment?.assetId) return;
    setDownloading(true);
    try {
      const safeTitle = (lightboxAttachment.title || 'duetbooth-photo').replace(/[^a-z0-9_-]+/gi, '-');
      await downloadAuthenticatedMedia(lightboxAttachment.assetId, `${safeTitle}.png`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className={`relative flex-1 min-h-0 flex flex-col ${themeSpec.threadSurfaceClass}`}>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-3"
        aria-live="polite"
        aria-label="Conversation messages"
      >
        {/* Load older messages pagination */}
        {hasMoreOlder && !loading ? (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              disabled={loadingOlder}
              onClick={onLoadOlder}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-surface/90 text-ink border border-hairline hover:bg-subtle transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {loadingOlder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>{loadingOlder ? 'Loading earlier messages...' : 'Load earlier messages'}</span>
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-3 py-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`flex ${idx % 2 === 0 ? 'justify-start' : 'justify-end'}`}
              >
                <div className="h-12 w-56 max-w-[75%] rounded-2xl bg-subtle/80 animate-pulse" />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4 space-y-1.5">
            <p
              className={[
                'text-sm font-medium',
                isDarkThemeSurface ? 'text-white/90' : 'text-ink',
              ].join(' ')}
            >
              {searchQuery ? 'No messages matched your search' : `Start chatting with ${conversation.peer.displayName}`}
            </p>
            <p
              className={[
                'text-xs max-w-xs leading-relaxed',
                isDarkThemeSurface ? 'text-white/60' : 'text-muted',
              ].join(' ')}
            >
              {searchQuery
                ? 'Try a different keyword or clear the search filter.'
                : 'Send a note or share a private photobooth strip to kick off the conversation.'}
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const showDayDivider =
              !prevMsg ||
              new Date(prevMsg.createdAt).toDateString() !==
                new Date(msg.createdAt).toDateString();

            const isOwn = msg.senderId === currentUserId;
            const isSystem = msg.messageType === 'system';
            const editCheck = evaluateMessageEditEligibility({
              senderId: msg.senderId,
              actorUserId: currentUserId,
              messageType: msg.messageType,
              deletedForEveryoneAt: msg.deletedForEveryoneAt,
              createdAt: msg.createdAt,
            });

            if (isSystem) {
              return (
                <div key={msg.id} className="space-y-2">
                  {showDayDivider ? (
                    <div className="flex justify-center py-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-surface/85 text-muted border border-hairline">
                        {formatDayDivider(msg.createdAt)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex justify-center py-1">
                    <span className="px-3 py-1 rounded-full text-xs text-muted bg-surface/80 border border-hairline text-center max-w-md">
                      {msg.body}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="space-y-2">
                {showDayDivider ? (
                  <div className="flex justify-center py-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-surface/85 text-muted border border-hairline">
                      {formatDayDivider(msg.createdAt)}
                    </span>
                  </div>
                ) : null}

                <div
                  className={[
                    'group flex flex-col gap-1',
                    isOwn ? 'items-end' : 'items-start',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'flex items-end gap-1.5 max-w-[85%] sm:max-w-[74%] min-w-0',
                      isOwn ? 'flex-row-reverse' : 'flex-row',
                    ].join(' ')}
                  >
                    {/* Message bubble */}
                    <div
                      className={[
                        'rounded-2xl px-3.5 py-2.5 shadow-xs min-w-0 max-w-full',
                        msg.isDeletedForEveryone
                          ? 'bg-surface/85 text-muted border border-dashed border-hairline italic'
                          : isOwn
                            ? `${themeSpec.ownBubbleClass} rounded-br-md`
                            : `${themeSpec.peerBubbleClass} rounded-bl-md`,
                      ].join(' ')}
                    >
                      {/* Reply quote */}
                      {msg.replyTo && !msg.isDeletedForEveryone ? (
                        <div
                          className={[
                            'mb-2 px-2.5 py-1.5 rounded-lg border-l-2 text-xs leading-snug',
                            isOwn ? themeSpec.ownQuoteClass : themeSpec.peerQuoteClass,
                          ].join(' ')}
                        >
                          <p className="font-semibold text-[11px] truncate">
                            {msg.replyTo.senderDisplayName}
                          </p>
                          <p className="truncate opacity-90">
                            {msg.replyTo.isDeletedForEveryone
                              ? 'Message removed'
                              : msg.replyTo.bodyPreview}
                          </p>
                        </div>
                      ) : null}

                      {/* Private photo attachments */}
                      {!msg.isDeletedForEveryone && msg.attachments.length > 0 ? (
                        <div className="space-y-2 mb-1.5">
                          {msg.attachments.map((att) => {
                            const viewableAssetId =
                              att.status === 'active'
                                ? att.thumbnailAssetId || att.assetId
                                : null;
                            if (!viewableAssetId) {
                              return (
                                <div
                                  key={att.id}
                                  className="px-3 py-4 rounded-xl bg-black/15 border border-white/15 flex items-center gap-2 text-xs"
                                >
                                  <ImageOff className="w-4 h-4 shrink-0 opacity-80" aria-hidden="true" />
                                  <span>
                                    {att.status === 'deleted'
                                      ? 'Photo was removed by its owner.'
                                      : att.status === 'restricted'
                                        ? 'Photo unavailable due to safety review.'
                                        : 'Photo access revoked.'}
                                  </span>
                                </div>
                              );
                            }

                            return (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => setLightboxAttachment(att)}
                                aria-label={`View photo ${att.title || 'attachment'} full size`}
                                className="block rounded-xl overflow-hidden border border-black/10 bg-black/10 max-w-[260px] sm:max-w-[300px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/80"
                              >
                                <AuthenticatedMediaImage
                                  assetId={viewableAssetId}
                                  alt={att.title || 'Shared private photo'}
                                  className="w-full max-h-72 object-cover"
                                  containerClassName="w-56 h-44"
                                />
                              </button>
                            );
                          })}
                        </div>
                      ) : null}

                      {/* Message text — strictly plain text */}
                      {msg.isDeletedForEveryone ? (
                        <p className="text-xs">This message was removed.</p>
                      ) : msg.body ? (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                          {msg.body}
                        </p>
                      ) : null}

                      {/* Timestamp + edited + delivery marker */}
                      <div
                        className={[
                          'mt-1 flex items-center justify-end gap-1.5 text-[10px] font-mono tabular-nums',
                          msg.isDeletedForEveryone
                            ? 'text-muted'
                            : isOwn
                              ? 'opacity-80'
                              : 'opacity-70',
                        ].join(' ')}
                      >
                        {msg.editedAt && !msg.isDeletedForEveryone ? <span>edited</span> : null}
                        <span>{formatMessageTime(msg.createdAt)}</span>
                        {isOwn && !msg.isDeletedForEveryone ? (
                          msg.localStatus === 'sending' ? (
                            <span aria-label="Sending">…</span>
                          ) : msg.id === lastOwnMessageId && peerSeenLastOwn ? (
                            <CheckCheck className="w-3.5 h-3.5" aria-label="Seen" />
                          ) : (
                            <Check className="w-3 h-3" aria-label="Delivered" />
                          )
                        ) : null}
                      </div>
                    </div>

                    {/* Hover / Focus Action Toolbar */}
                    {!msg.isDeletedForEveryone && msg.localStatus !== 'sending' ? (
                      <div className="relative opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setReactionMenuMsgId((prev) => (prev === msg.id ? null : msg.id))
                          }
                          aria-label="React to message"
                          title="React"
                          className="w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer"
                        >
                          <SmilePlus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onReply(msg)}
                          aria-label="Reply to message"
                          title="Reply"
                          className="w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer"
                        >
                          <Reply className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        {editCheck.allowed ? (
                          <button
                            type="button"
                            onClick={() => onStartEdit(msg)}
                            aria-label="Edit message"
                            title="Edit (within 15m)"
                            className="w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : null}

                        {isOwn ? (
                          <button
                            type="button"
                            onClick={() => onDeleteMessage(msg.id, 'everyone')}
                            aria-label="Delete message for everyone"
                            title="Delete for everyone"
                            className="w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-danger flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onDeleteMessage(msg.id, 'me')}
                              aria-label="Hide message for me"
                              title="Delete for me"
                              className="w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onReportMessage(msg.id)}
                              aria-label="Report message"
                              title="Report message"
                              className="w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-danger flex items-center justify-center cursor-pointer"
                            >
                              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}

                        {/* Quick emoji reaction tray */}
                        {reactionMenuMsgId === msg.id ? (
                          <div
                            role="toolbar"
                            aria-label="Choose reaction"
                            className={[
                              'absolute bottom-9 z-20 flex items-center gap-0.5 p-1 rounded-full bg-surface border border-hairline shadow-overlay',
                              isOwn ? 'right-0' : 'left-0',
                            ].join(' ')}
                          >
                            {VALID_MESSAGE_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  onToggleReaction(msg.id, emoji);
                                  setReactionMenuMsgId(null);
                                }}
                                aria-label={`React with ${emoji}`}
                                className="w-8 h-8 rounded-full hover:bg-subtle flex items-center justify-center text-base transition-transform hover:scale-110 cursor-pointer"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {/* Reaction chips */}
                  {msg.reactions.length > 0 && !msg.isDeletedForEveryone ? (
                    <div
                      className={[
                        'flex flex-wrap items-center gap-1 px-1',
                        isOwn ? 'justify-end' : 'justify-start',
                      ].join(' ')}
                    >
                      {msg.reactions.map((reaction) => (
                        <button
                          key={reaction.emoji}
                          type="button"
                          onClick={() => onToggleReaction(msg.id, reaction.emoji)}
                          aria-pressed={reaction.reactedByMe}
                          className={[
                            'px-2 py-0.5 rounded-full text-xs inline-flex items-center gap-1 border transition-colors cursor-pointer',
                            reaction.reactedByMe
                              ? 'bg-shutter/15 border-shutter text-ink font-medium'
                              : 'bg-surface/95 border-hairline text-ink hover:bg-subtle',
                          ].join(' ')}
                        >
                          <span>{reaction.emoji}</span>
                          <span className="text-[11px] font-mono tabular-nums">{reaction.count}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {/* Seen receipt text under final own message */}
                  {isOwn && msg.id === lastOwnMessageId && peerSeenLastOwn ? (
                    <span
                      className={[
                        'text-[11px] font-mono px-1',
                        isDarkThemeSurface ? 'text-white/60' : 'text-muted',
                      ].join(' ')}
                    >
                      Seen
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })
        )}

        {/* Ephemeral typing indicator bubble */}
        {isPeerTyping ? (
          <div className="flex justify-start">
            <div className="px-3.5 py-2 rounded-2xl rounded-bl-md bg-surface/90 border border-hairline text-xs text-muted inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-shutter animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-shutter animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-shutter animate-bounce [animation-delay:240ms]" />
              </span>
              <span>{conversation.peer.displayName} is typing...</span>
            </div>
          </div>
        ) : null}

        <div ref={bottomRef} />
      </div>

      {/* Jump to latest floating button */}
      {showJumpBottom ? (
        <button
          type="button"
          onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' })}
          aria-label="Scroll to latest messages"
          className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface text-ink border border-hairline shadow-overlay text-xs font-medium hover:bg-subtle cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5 text-shutter" aria-hidden="true" />
          <span>Latest</span>
        </button>
      ) : null}

      {/* Full-resolution authenticated photo lightbox */}
      <Modal
        open={Boolean(lightboxAttachment)}
        onClose={() => setLightboxAttachment(null)}
        title={lightboxAttachment?.title || 'Shared private photo'}
        description="Authenticated private photo from this conversation."
      >
        {lightboxAttachment?.assetId ? (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-hairline bg-subtle flex items-center justify-center max-h-[65vh]">
              <AuthenticatedMediaImage
                assetId={lightboxAttachment.assetId}
                alt={lightboxAttachment.title || 'Shared photo'}
                className="max-h-[65vh] w-auto object-contain"
                containerClassName="w-full h-72"
                priority
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setLightboxAttachment(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                loading={downloading}
                icon={<Download className="w-4 h-4" />}
                onClick={() => void handleDownloadLightbox()}
              >
                Download
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

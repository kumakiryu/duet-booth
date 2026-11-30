import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, MailPlus } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { useRouter } from '../router/RouterProvider';
import { useSignaling } from '../components/session/SignalingProvider';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { BlockUserModal, ReportUserModal } from '../components/social/ProfileDetailModal';
import {
  ConversationSidebar,
  type SidebarTab,
} from '../components/messaging/ConversationSidebar';
import { ConversationHeader } from '../components/messaging/ConversationHeader';
import { MessageTimeline } from '../components/messaging/MessageTimeline';
import { MessageComposer } from '../components/messaging/MessageComposer';
import { MessageRequestPanel } from '../components/messaging/MessageRequestPanel';
import {
  AttachmentPickerModal,
  type SelectedPhotoAttachment,
} from '../components/messaging/AttachmentPickerModal';
import {
  TYPING_INDICATOR_TTL_MS,
  type ConversationThemeId,
  type MessageReactionEmoji,
} from '../lib/messaging';
import type {
  ConversationDetail,
  ConversationListItem,
  MessageItem,
  MessageRequestItem,
} from '../components/messaging/types';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `msg_${crypto.randomUUID()}`;
  }
  return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function mergeMessages(existing: MessageItem[], incoming: MessageItem[]): MessageItem[] {
  const byId = new Map<string, MessageItem>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    // Replace any optimistic local message with matching idempotencyKey
    if (item.idempotencyKey) {
      for (const [k, existingItem] of byId.entries()) {
        if (existingItem.localStatus === 'sending' && existingItem.idempotencyKey === item.idempotencyKey) {
          byId.delete(k);
        }
      }
    }
    byId.set(item.id, { ...item, localStatus: 'sent' });
  }
  return [...byId.values()].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}

export function MessagesPage({ initialConversationId }: { initialConversationId?: string }) {
  const { accountBundle, apiFetch } = useAuth();
  const { navigate } = useRouter();
  const { status: wsStatus, send: wsSend, subscribe } = useSignaling();
  const { pushToast } = useToast();

  const currentUserId = accountBundle?.account.id ?? '';

  // Sidebar & conversation list state
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('all');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [archivedConversations, setArchivedConversations] = useState<ConversationListItem[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [conversationsError, setConversationsError] = useState('');

  // Message requests state
  const [incomingRequests, setIncomingRequests] = useState<MessageRequestItem[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<MessageRequestItem[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestBusyId, setRequestBusyId] = useState<string | null>(null);

  // Active conversation state
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId ?? null);
  const [activeConversation, setActiveConversation] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);

  // Thread UI state
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadSearchQuery, setThreadSearchQuery] = useState('');
  const [replyTarget, setReplyTarget] = useState<MessageItem | null>(null);
  const [editingMessage, setEditingMessage] = useState<MessageItem | null>(null);
  const [selectedAttachment, setSelectedAttachment] = useState<SelectedPhotoAttachment | null>(
    null
  );
  const [attachmentModalOpen, setAttachmentModalOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [themeBusy, setThemeBusy] = useState(false);

  // Typing indicators by conversationId
  const [typingByConversation, setTypingByConversation] = useState<Record<string, boolean>>({});
  const typingTimersRef = useRef<Record<string, number>>({});

  // Safety modals
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    conversationId: string;
    messageId: string | null;
  } | null>(null);

  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;

  const messagesRef = useRef<MessageItem[]>(messages);
  messagesRef.current = messages;

  const prevWsStatusRef = useRef(wsStatus);

  // Sync URL param into selected conversation
  useEffect(() => {
    if (initialConversationId && initialConversationId !== selectedId) {
      setSelectedId(initialConversationId);
      if (sidebarTab === 'requests') {
        setSidebarTab('all');
      }
    }
  }, [initialConversationId]);

  const loadConversations = useCallback(async () => {
    setConversationsError('');
    try {
      const [inboxRes, archivedRes] = await Promise.all([
        apiFetch<{ items: ConversationListItem[] }>('/api/messages/conversations'),
        apiFetch<{ items: ConversationListItem[] }>('/api/messages/conversations?archived=true'),
      ]);
      setConversations(inboxRes.items ?? []);
      setArchivedConversations(archivedRes.items ?? []);
    } catch (err) {
      setConversationsError(
        err instanceof Error ? err.message : 'Could not fetch conversations.'
      );
    } finally {
      setLoadingConversations(false);
    }
  }, [apiFetch]);

  const loadRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const res = await apiFetch<{
        incoming: MessageRequestItem[];
        outgoing: MessageRequestItem[];
      }>('/api/messages/requests');
      setIncomingRequests(res.incoming ?? []);
      setOutgoingRequests(res.outgoing ?? []);
    } catch {
      // Non-fatal
    } finally {
      setLoadingRequests(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadConversations();
    void loadRequests();
  }, [loadConversations, loadRequests]);

  const markRead = useCallback(
    async (conversationId: string, lastReadMessageId?: string) => {
      if (wsStatus === 'connected') {
        wsSend({
          type: 'message:read',
          conversationId,
          ...(lastReadMessageId ? { lastReadMessageId } : {}),
        });
      }
      try {
        await apiFetch(`/api/messages/conversations/${encodeURIComponent(conversationId)}/read`, {
          method: 'POST',
          body: JSON.stringify(lastReadMessageId ? { lastReadMessageId } : {}),
        });
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0, markedUnread: false } : c))
        );
      } catch {
        // Ignore transient read receipt failures
      }
    },
    [apiFetch, wsSend, wsStatus]
  );

  // Load selected conversation detail + messages (and support in-thread search)
  useEffect(() => {
    if (!selectedId) {
      setActiveConversation(null);
      setMessages([]);
      setNextCursor(null);
      setHasMoreOlder(false);
      return;
    }

    let active = true;
    setLoadingThread(true);
    setReplyTarget(null);
    setEditingMessage(null);
    setSelectedAttachment(null);

    const searchParam = threadSearchQuery.trim()
      ? `&search=${encodeURIComponent(threadSearchQuery.trim())}`
      : '';

    void Promise.all([
      apiFetch<{ conversation: ConversationDetail }>(
        `/api/messages/conversations/${encodeURIComponent(selectedId)}`
      ),
      apiFetch<{
        messages: MessageItem[];
        nextCursor: string | null;
        hasMore: boolean;
      }>(`/api/messages/conversations/${encodeURIComponent(selectedId)}/messages?limit=40${searchParam}`),
    ])
      .then(([detailRes, msgRes]) => {
        if (!active) return;
        setActiveConversation(detailRes.conversation);
        setMessages(msgRes.messages ?? []);
        setNextCursor(msgRes.nextCursor ?? null);
        setHasMoreOlder(Boolean(msgRes.hasMore));

        const latestMsg = msgRes.messages?.[msgRes.messages.length - 1];
        if (!threadSearchQuery.trim() && (detailRes.conversation.unreadCount > 0 || latestMsg)) {
          void markRead(selectedId, latestMsg?.id);
        }
      })
      .catch((err) => {
        if (!active) return;
        pushToast({
          tone: 'error',
          title: 'Could not open conversation',
          description: err instanceof Error ? err.message : 'Please try again.',
        });
        setSelectedId(null);
      })
      .finally(() => {
        if (active) setLoadingThread(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, threadSearchQuery, apiFetch]);

  // Missed-message synchronization on WebSocket reconnect
  useEffect(() => {
    const prev = prevWsStatusRef.current;
    prevWsStatusRef.current = wsStatus;
    if (wsStatus === 'connected' && prev !== 'connected') {
      void loadConversations();
      void loadRequests();

      const activeId = selectedIdRef.current;
      if (activeId) {
        const latest = messagesRef.current[messagesRef.current.length - 1];
        const afterParam = latest ? `&after=${encodeURIComponent(latest.createdAt)}` : '';
        void apiFetch<{ messages: MessageItem[] }>(
          `/api/messages/conversations/${encodeURIComponent(activeId)}/messages?limit=50${afterParam}`
        )
          .then((res) => {
            if (res.messages?.length) {
              setMessages((curr) => mergeMessages(curr, res.messages));
            }
          })
          .catch(() => {});
      }
    }
  }, [wsStatus, apiFetch, loadConversations, loadRequests]);

  // Subscribe to real-time WebSocket messaging events
  useEffect(() => {
    return subscribe((event) => {
      if (event.type === 'message:created') {
        const msg = event.message;
        if (msg.conversationId === selectedIdRef.current) {
          setMessages((prev) => mergeMessages(prev, [msg]));
          if (msg.senderId && msg.senderId !== currentUserId) {
            void markRead(msg.conversationId, msg.id);
          }
          // Clear peer typing when message arrives
          setTypingByConversation((prev) => ({ ...prev, [msg.conversationId]: false }));
        }
        void loadConversations();
      } else if (event.type === 'message:acknowledged') {
        if (event.message.conversationId === selectedIdRef.current) {
          setMessages((prev) => mergeMessages(prev, [event.message]));
        }
      } else if (event.type === 'message:updated') {
        if (event.conversationId === selectedIdRef.current) {
          setMessages((prev) =>
            prev.map((m) => (m.id === event.message.id ? { ...event.message, localStatus: 'sent' } : m))
          );
        }
        void loadConversations();
      } else if (event.type === 'message:deleted') {
        if (event.conversationId === selectedIdRef.current) {
          if (event.scope === 'me') {
            setMessages((prev) => prev.filter((m) => m.id !== event.messageId));
          } else {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === event.messageId
                  ? {
                      ...m,
                      body: '',
                      isDeletedForEveryone: true,
                      deletedForEveryoneAt: new Date().toISOString(),
                      attachments: [],
                      reactions: [],
                    }
                  : m
              )
            );
          }
        }
        void loadConversations();
      } else if (event.type === 'message:reaction_updated') {
        if (event.conversationId === selectedIdRef.current) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === event.messageId
                ? {
                    ...m,
                    reactions: event.reactions.map((r) => ({
                      ...r,
                      reactedByMe: r.userIds.includes(currentUserId),
                    })),
                  }
                : m
            )
          );
        }
      } else if (event.type === 'message:read') {
        if (
          event.conversationId === selectedIdRef.current &&
          event.readerUserId !== currentUserId
        ) {
          setActiveConversation((prev) =>
            prev && prev.id === event.conversationId
              ? {
                  ...prev,
                  peerLastReadMessageId: event.lastReadMessageId,
                  peerLastReadAt: event.lastReadAt,
                }
              : prev
          );
        }
      } else if (event.type === 'message:typing') {
        if (event.fromUserId !== currentUserId) {
          const cid = event.conversationId;
          setTypingByConversation((prev) => ({ ...prev, [cid]: true }));
          if (typingTimersRef.current[cid]) {
            window.clearTimeout(typingTimersRef.current[cid]);
          }
          typingTimersRef.current[cid] = window.setTimeout(() => {
            setTypingByConversation((prev) => ({ ...prev, [cid]: false }));
            delete typingTimersRef.current[cid];
          }, TYPING_INDICATOR_TTL_MS + 500);
        }
      } else if (event.type === 'message:typing_stopped') {
        if (event.fromUserId !== currentUserId) {
          const cid = event.conversationId;
          setTypingByConversation((prev) => ({ ...prev, [cid]: false }));
          if (typingTimersRef.current[cid]) {
            window.clearTimeout(typingTimersRef.current[cid]);
            delete typingTimersRef.current[cid];
          }
        }
      } else if (event.type === 'conversation:updated') {
        void loadConversations();
      } else if (event.type === 'message_request:updated') {
        void loadRequests();
        void loadConversations();
      }
    });
  }, [subscribe, currentUserId, markRead, loadConversations, loadRequests]);

  useEffect(() => {
    return () => {
      for (const timer of Object.values(typingTimersRef.current)) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const handleSelectConversation = (conversationId: string) => {
    setSelectedId(conversationId);
    setThreadSearchOpen(false);
    setThreadSearchQuery('');
    if (sidebarTab === 'requests') {
      setSidebarTab('all');
    }
    navigate(`/messages/${conversationId}`);
  };

  const handleLoadOlder = async () => {
    if (!selectedId || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await apiFetch<{
        messages: MessageItem[];
        nextCursor: string | null;
        hasMore: boolean;
      }>(
        `/api/messages/conversations/${encodeURIComponent(selectedId)}/messages?limit=40&cursor=${encodeURIComponent(nextCursor)}`
      );
      setMessages((prev) => mergeMessages(res.messages ?? [], prev));
      setNextCursor(res.nextCursor ?? null);
      setHasMoreOlder(Boolean(res.hasMore));
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not load earlier messages',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedId || !activeConversation) return;
    const idempotencyKey = createIdempotencyKey();
    const attachmentToSend = selectedAttachment;
    const replyToSend = replyTarget;

    // Optimistic message entry
    const tempId = `local_${idempotencyKey}`;
    const optimistic: MessageItem = {
      id: tempId,
      conversationId: selectedId,
      senderId: currentUserId,
      messageType: attachmentToSend ? 'photo' : 'text',
      body: text,
      replyToMessageId: replyToSend?.id ?? null,
      replyTo: replyToSend
        ? {
            id: replyToSend.id,
            senderId: replyToSend.senderId,
            senderDisplayName:
              replyToSend.senderId === currentUserId
                ? 'You'
                : activeConversation.peer.displayName,
            messageType: replyToSend.messageType,
            bodyPreview: replyToSend.body || 'Photo',
            isDeletedForEveryone: replyToSend.isDeletedForEveryone,
          }
        : null,
      idempotencyKey,
      editedAt: null,
      isDeletedForEveryone: false,
      deletedForEveryoneAt: null,
      attachments: attachmentToSend
        ? [
            {
              id: `local_att_${idempotencyKey}`,
              photoId: attachmentToSend.photoId,
              assetId: attachmentToSend.assetId,
              thumbnailAssetId: attachmentToSend.thumbnailAssetId,
              status: 'active',
              title: attachmentToSend.title,
              width: null,
              height: null,
              mimeType: null,
            },
          ]
        : [],
      reactions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      localStatus: 'sending',
    };

    setMessages((prev) => [...prev, optimistic]);
    setSelectedAttachment(null);
    setReplyTarget(null);
    setSending(true);

    try {
      const wsPayload: Record<string, unknown> = {
        type: 'message:send',
        conversationId: selectedId,
        body: text,
        idempotencyKey,
        ...(replyToSend ? { replyToMessageId: replyToSend.id } : {}),
        ...(attachmentToSend ? { photoId: attachmentToSend.photoId } : {}),
      };

      const sentOverWs = wsStatus === 'connected' && wsSend(wsPayload);
      if (!sentOverWs) {
        const res = await apiFetch<{ message: MessageItem }>(
          `/api/messages/conversations/${encodeURIComponent(selectedId)}/messages`,
          {
            method: 'POST',
            body: JSON.stringify({
              body: text,
              idempotencyKey,
              replyToMessageId: replyToSend?.id ?? undefined,
              photoId: attachmentToSend?.photoId ?? undefined,
            }),
          }
        );
        setMessages((prev) => mergeMessages(prev, [res.message]));
        void loadConversations();
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      pushToast({
        tone: 'error',
        title: 'Message failed to send',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleSubmitEdit = async (messageId: string, nextText: string) => {
    if (!selectedId) return;
    setSending(true);
    try {
      const res = await apiFetch<{ message: MessageItem }>(
        `/api/messages/conversations/${encodeURIComponent(selectedId)}/messages/${encodeURIComponent(messageId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ body: nextText }),
        }
      );
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...res.message, localStatus: 'sent' } : m))
      );
      setEditingMessage(null);
      void loadConversations();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not edit message',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId: string, scope: 'me' | 'everyone') => {
    if (!selectedId) return;
    try {
      await apiFetch(
        `/api/messages/conversations/${encodeURIComponent(selectedId)}/messages/${encodeURIComponent(messageId)}?scope=${scope}`,
        { method: 'DELETE' }
      );
      if (scope === 'me') {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  body: '',
                  isDeletedForEveryone: true,
                  deletedForEveryoneAt: new Date().toISOString(),
                  attachments: [],
                  reactions: [],
                }
              : m
          )
        );
      }
      void loadConversations();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not delete message',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleToggleReaction = async (messageId: string, emoji: MessageReactionEmoji) => {
    if (!selectedId) return;
    try {
      const res = await apiFetch<{ reactions: MessageItem['reactions'] }>(
        `/api/messages/conversations/${encodeURIComponent(selectedId)}/messages/${encodeURIComponent(messageId)}/reaction`,
        {
          method: 'POST',
          body: JSON.stringify({ emoji }),
        }
      );
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions: res.reactions } : m))
      );
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Reaction failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleTypingActivity = (isTyping: boolean) => {
    if (!selectedId || wsStatus !== 'connected') return;
    wsSend({
      type: isTyping ? 'message:typing' : 'message:typing_stopped',
      conversationId: selectedId,
    });
  };

  const handleSelectTheme = async (theme: ConversationThemeId) => {
    if (!selectedId) return;
    setThemeBusy(true);
    try {
      await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ theme }),
      });
      setActiveConversation((prev) => (prev ? { ...prev, theme } : prev));
      setConversations((prev) => prev.map((c) => (c.id === selectedId ? { ...c, theme } : c)));
      pushToast({ tone: 'success', title: 'Conversation theme updated' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not update theme',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setThemeBusy(false);
    }
  };

  const handleUpdatePrefs = async (patch: {
    isPinned?: boolean;
    isMuted?: boolean;
    isArchived?: boolean;
    markedUnread?: boolean;
  }) => {
    if (!selectedId) return;
    try {
      await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setActiveConversation((prev) => (prev ? { ...prev, ...patch } : prev));
      await loadConversations();
      if (patch.isArchived !== undefined) {
        pushToast({
          tone: 'info',
          title: patch.isArchived ? 'Conversation archived' : 'Moved back to Inbox',
        });
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleHideConversation = async () => {
    if (!selectedId) return;
    try {
      await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}`, {
        method: 'DELETE',
      });
      pushToast({
        tone: 'info',
        title: 'Conversation cleared for you',
        description: 'Previous messages are hidden from your view.',
      });
      setSelectedId(null);
      setActiveConversation(null);
      navigate('/messages');
      await loadConversations();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not clear conversation',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleRequestAction = async (
    requestId: string,
    action: 'accept' | 'decline' | 'cancel'
  ) => {
    setRequestBusyId(requestId);
    try {
      const res = await apiFetch<{ conversationId?: string }>(
        `/api/messages/requests/${encodeURIComponent(requestId)}/${action}`,
        { method: 'POST' }
      );
      pushToast({
        tone: action === 'accept' ? 'success' : 'info',
        title:
          action === 'accept'
            ? 'Message request accepted'
            : action === 'decline'
              ? 'Message request declined'
              : 'Message request canceled',
      });
      await Promise.all([loadRequests(), loadConversations()]);
      if (action === 'accept' && res.conversationId) {
        setSidebarTab('all');
        handleSelectConversation(res.conversationId);
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setRequestBusyId(null);
    }
  };

  const handleSendNewRequest = async (targetUsername: string, message: string) => {
    const res = await apiFetch<{
      outcome: 'request_sent' | 'direct_conversation' | 'request_accepted';
      conversationId?: string;
    }>('/api/messages/requests', {
      method: 'POST',
      body: JSON.stringify({ targetUsername, message }),
    });
    await Promise.all([loadRequests(), loadConversations()]);
    if (res.conversationId) {
      pushToast({
        tone: 'success',
        title: 'Conversation ready',
        description:
          res.outcome === 'direct_conversation'
            ? 'You are already connected — opened your conversation.'
            : 'Mutual request matched — your conversation is now open.',
      });
      setSidebarTab('all');
      handleSelectConversation(res.conversationId);
    } else {
      pushToast({
        tone: 'success',
        title: `Message request sent to @${targetUsername}`,
      });
    }
  };

  const filteredSidebarConversations = useMemo(() => {
    const base = sidebarTab === 'archived' ? archivedConversations : conversations;
    const tabFiltered =
      sidebarTab === 'unread'
        ? base.filter((c) => c.unreadCount > 0 || c.markedUnread)
        : base;
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return tabFiltered;
    return tabFiltered.filter(
      (c) =>
        c.peer.displayName.toLowerCase().includes(q) ||
        c.peer.username.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q)
    );
  }, [sidebarTab, conversations, archivedConversations, sidebarSearch]);

  const unreadConversationCount = useMemo(
    () => conversations.filter((c) => c.unreadCount > 0 || c.markedUnread).length,
    [conversations]
  );

  // On mobile (< md), show thread/requests detail pane when a conversation is selected or Requests tab is active
  const showDetailOnMobile = Boolean(selectedId || sidebarTab === 'requests');

  return (
    <section
      aria-label="Messaging workspace"
      className="h-[calc(100dvh-7rem)] sm:h-[calc(100dvh-8.5rem)] lg:h-[calc(100dvh-2.5rem)] min-h-[480px] bg-surface sm:rounded-2xl sm:border sm:border-hairline overflow-hidden grid grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)]"
    >
      {/* Left pane: Conversation Sidebar */}
      <div
        className={[
          'min-w-0 h-full overflow-hidden',
          showDetailOnMobile ? 'hidden md:block' : 'block',
        ].join(' ')}
      >
        <ConversationSidebar
          conversations={filteredSidebarConversations}
          selectedConversationId={selectedId}
          activeTab={sidebarTab}
          searchQuery={sidebarSearch}
          loading={loadingConversations}
          error={conversationsError}
          unreadCount={unreadConversationCount}
          pendingRequestCount={incomingRequests.length}
          archivedCount={archivedConversations.length}
          onSelectTab={(tab) => {
            setSidebarTab(tab);
            if (tab === 'requests') {
              setSelectedId(null);
              navigate('/messages');
            }
          }}
          onSearchChange={setSidebarSearch}
          onSelectConversation={handleSelectConversation}
          onRetry={() => void loadConversations()}
          onStartNewChat={() => {
            setSidebarTab('requests');
            setSelectedId(null);
            navigate('/messages');
          }}
        />
      </div>

      {/* Right pane: Message Requests OR Active Conversation OR Empty State */}
      <div
        className={[
          'min-w-0 h-full flex flex-col overflow-hidden bg-canvas',
          showDetailOnMobile ? 'flex' : 'hidden md:flex',
        ].join(' ')}
      >
        {sidebarTab === 'requests' ? (
          <>
            <div className="md:hidden shrink-0 h-12 px-3 bg-surface border-b border-hairline flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSidebarTab('all')}
                className="text-xs font-medium text-shutter px-2 py-1 rounded-lg hover:bg-subtle cursor-pointer"
              >
                ← Back to Inbox
              </button>
            </div>
            <MessageRequestPanel
              incoming={incomingRequests}
              outgoing={outgoingRequests}
              loading={loadingRequests}
              busyId={requestBusyId}
              onAccept={(id) => handleRequestAction(id, 'accept')}
              onDecline={(id) => handleRequestAction(id, 'decline')}
              onCancel={(id) => handleRequestAction(id, 'cancel')}
              onSendNewRequest={handleSendNewRequest}
              onOpenProfile={(username) => navigate(`/u/${encodeURIComponent(username)}`)}
            />
          </>
        ) : activeConversation ? (
          <>
            <ConversationHeader
              conversation={activeConversation}
              isPeerTyping={Boolean(typingByConversation[activeConversation.id])}
              searchOpen={threadSearchOpen}
              searchQuery={threadSearchQuery}
              themeBusy={themeBusy}
              onBackMobile={() => {
                setSelectedId(null);
                navigate('/messages');
              }}
              onOpenProfile={(username) => navigate(`/u/${encodeURIComponent(username)}`)}
              onToggleSearch={() => setThreadSearchOpen((prev) => !prev)}
              onSearchQueryChange={setThreadSearchQuery}
              onSelectTheme={(theme) => void handleSelectTheme(theme)}
              onUpdatePrefs={(patch) => void handleUpdatePrefs(patch)}
              onHideConversation={() => void handleHideConversation()}
              onInviteBooth={() => navigate('/booth')}
              onReportPeer={() =>
                setReportTarget({ conversationId: activeConversation.id, messageId: null })
              }
              onBlockPeer={() => setBlockModalOpen(true)}
            />

            <MessageTimeline
              conversation={activeConversation}
              messages={messages}
              currentUserId={currentUserId}
              loading={loadingThread}
              loadingOlder={loadingOlder}
              hasMoreOlder={hasMoreOlder}
              isPeerTyping={Boolean(typingByConversation[activeConversation.id])}
              searchQuery={threadSearchQuery}
              onLoadOlder={() => void handleLoadOlder()}
              onReply={(msg) => {
                setEditingMessage(null);
                setReplyTarget(msg);
              }}
              onStartEdit={(msg) => {
                setReplyTarget(null);
                setSelectedAttachment(null);
                setEditingMessage(msg);
              }}
              onDeleteMessage={(id, scope) => void handleDeleteMessage(id, scope)}
              onToggleReaction={(id, emoji) => void handleToggleReaction(id, emoji)}
              onReportMessage={(messageId) =>
                setReportTarget({ conversationId: activeConversation.id, messageId })
              }
            />

            <MessageComposer
              disabled={!activeConversation.canSendMessages}
              disabledReason={
                activeConversation.isBlocked
                  ? 'You cannot message this account while a block is active.'
                  : !activeConversation.peer.accountActive
                    ? 'This account is currently unavailable.'
                    : null
              }
              wsDisconnected={wsStatus !== 'connected'}
              sending={sending}
              replyTarget={replyTarget}
              editingMessage={editingMessage}
              selectedAttachment={selectedAttachment}
              onOpenAttachmentPicker={() => setAttachmentModalOpen(true)}
              onClearAttachment={() => setSelectedAttachment(null)}
              onClearReply={() => setReplyTarget(null)}
              onCancelEdit={() => setEditingMessage(null)}
              onTypingActivity={handleTypingActivity}
              onSend={handleSendMessage}
              onSubmitEdit={handleSubmitEdit}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-subtle border border-hairline flex items-center justify-center text-shutter">
              <MessageCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <h2 className="font-display text-xl font-semibold text-ink">
                Your DuetBooth Inbox
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                Select a conversation on the left to continue chatting, share private photobooth
                strips, or review incoming message requests.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Button
                variant="primary"
                size="sm"
                icon={<MailPlus className="w-4 h-4" />}
                onClick={() => setSidebarTab('requests')}
              >
                Message Requests
                {incomingRequests.length > 0 ? ` (${incomingRequests.length})` : ''}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate('/connections')}>
                Browse Connections
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Private Gallery / Upload Photo Picker */}
      {activeConversation ? (
        <AttachmentPickerModal
          open={attachmentModalOpen}
          peerDisplayName={activeConversation.peer.displayName}
          peerUserId={activeConversation.peer.userId}
          onClose={() => setAttachmentModalOpen(false)}
          onSelectPhoto={(photo) => setSelectedAttachment(photo)}
        />
      ) : null}

      {/* Block Peer Modal */}
      {activeConversation ? (
        <BlockUserModal
          open={blockModalOpen}
          targetUsername={activeConversation.peer.username}
          targetDisplayName={activeConversation.peer.displayName}
          onClose={() => setBlockModalOpen(false)}
          onBlocked={() => {
            setActiveConversation((prev) =>
              prev ? { ...prev, isBlocked: true, isBlockedByMe: true, canSendMessages: false } : prev
            );
            void loadConversations();
          }}
        />
      ) : null}

      {/* Report Conversation / Specific Message Modal */}
      {activeConversation && reportTarget ? (
        <ReportUserModal
          open={Boolean(reportTarget)}
          targetUsername={activeConversation.peer.username}
          targetDisplayName={activeConversation.peer.displayName}
          targetType="message"
          conversationId={reportTarget.conversationId}
          messageId={reportTarget.messageId}
          onClose={() => setReportTarget(null)}
          onSubmitted={(blocked) => {
            if (blocked) {
              setActiveConversation((prev) =>
                prev
                  ? { ...prev, isBlocked: true, isBlockedByMe: true, canSendMessages: false }
                  : prev
              );
              void loadConversations();
            }
          }}
        />
      ) : null}
    </section>
  );
}

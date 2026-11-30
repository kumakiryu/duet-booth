import type {
  ConversationStatus,
  ConversationThemeId,
  MessageReactionSummary,
  MessageRequestStatus,
  MessageType,
} from '../../lib/messaging';

export interface MessagingPeerSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  onlineStatus: string | null;
  accountActive: boolean;
}

export interface ConversationListItem {
  id: string;
  status: ConversationStatus;
  theme: ConversationThemeId;
  peer: MessagingPeerSummary;
  areMutuallyConnected: boolean;
  isBlocked: boolean;
  isBlockedByMe: boolean;
  isBlockedByPeer: boolean;
  lastMessageId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string;
  lastMessageType: MessageType | null;
  unreadCount: number;
  markedUnread: boolean;
  isPinned: boolean;
  isMuted: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail extends ConversationListItem {
  canSendMessages: boolean;
  canShowReadReceipts: boolean;
  canShowTypingIndicators: boolean;
  peerLastReadMessageId: string | null;
  peerLastReadAt: string | null;
  myLastReadMessageId: string | null;
  myLastReadAt: string | null;
}

export interface MessageAttachment {
  id: string;
  photoId: string | null;
  assetId: string | null;
  thumbnailAssetId: string | null;
  status: 'active' | 'revoked' | 'deleted' | 'restricted';
  title: string;
  width: number | null;
  height: number | null;
  mimeType: string | null;
}

export interface MessageReplyPreview {
  id: string;
  senderId: string | null;
  senderDisplayName: string;
  messageType: MessageType;
  bodyPreview: string;
  isDeletedForEveryone: boolean;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string | null;
  messageType: MessageType;
  body: string;
  replyToMessageId: string | null;
  replyTo: MessageReplyPreview | null;
  idempotencyKey: string | null;
  editedAt: string | null;
  isDeletedForEveryone: boolean;
  deletedForEveryoneAt: string | null;
  attachments: MessageAttachment[];
  reactions: MessageReactionSummary[];
  createdAt: string;
  updatedAt: string;
  /** Client-only optimistic delivery state */
  localStatus?: 'sending' | 'sent' | 'failed';
}

export interface MessageRequestItem {
  id: string;
  direction: 'incoming' | 'outgoing';
  status: MessageRequestStatus;
  initialMessage: string;
  conversationId: string | null;
  peer: MessagingPeerSummary;
  sharedInterestCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface MessagingUnreadSummary {
  totalUnreadMessages: number;
  unreadConversations: number;
  pendingIncomingRequests: number;
}

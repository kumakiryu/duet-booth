import type { PublicProfileProjection } from '../../lib/validation';
import type {
  IceConfigurationResponse,
  ParticipantJoinStatus,
  SessionInvitationStatus,
  SessionStatus,
} from '../../lib/session';
import type {
  ConversationThemeId,
  MessageReactionSummary,
  MessageType,
} from '../../lib/messaging';
import type { MessageItem, MessagingUnreadSummary } from '../messaging/types';
import type { SharedSessionStudioState } from '../../lib/virtual-studio/types';

export function isTerminalSessionStatus(status: SessionStatus): boolean {
  return status === 'ended' || status === 'failed' || status === 'expired';
}

export interface SessionParticipantData {
  userId: string;
  role: 'initiator' | 'invitee';
  joinStatus: ParticipantJoinStatus;
  mediaConsentGranted: boolean;
  cameraEnabled: boolean;
  micEnabled: boolean;
  readyForTransport: boolean;
  joinedAt: string | null;
  leftAt: string | null;
  profile: PublicProfileProjection;
}

export interface SessionEventData {
  id: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorUserId: string | null;
  createdAt: string;
}

export interface SessionDetailData {
  sessionId: string;
  status: SessionStatus;
  endReason: string | null;
  initiatorId: string;
  inviteeId: string;
  invitationNote: string;
  invitationExpiresAt: string;
  sessionExpiresAt: string;
  startedAt: string | null;
  connectedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
  myRole: 'initiator' | 'invitee';
  me: SessionParticipantData;
  peer: SessionParticipantData;
  bothConsented: boolean;
  bothJoined: boolean;
  bothReadyForTransport: boolean;
  events: SessionEventData[];
}

export interface SessionInvitationSummaryData {
  invitationId: string;
  sessionId: string;
  direction: 'incoming' | 'outgoing';
  status: SessionInvitationStatus;
  sessionStatus: SessionStatus;
  note: string;
  createdAt: string;
  expiresAt: string;
  otherUserId: string;
  otherProfile: PublicProfileProjection;
}

export interface SessionHistoryItemData {
  sessionId: string;
  status: SessionStatus;
  endReason: string | null;
  createdAt: string;
  connectedAt: string | null;
  endedAt: string | null;
  otherUserId: string;
  otherProfile: PublicProfileProjection;
}

export interface SessionsOverviewData {
  activeSession: SessionDetailData | null;
  incomingInvitations: SessionInvitationSummaryData[];
  outgoingInvitations: SessionInvitationSummaryData[];
  recentHistory: SessionHistoryItemData[];
}

export type IceConfigData = IceConfigurationResponse;

export type ServerWsEvent =
  | { type: 'auth:ok'; userId: string; serverTime: number }
  | { type: 'pong'; clientTime: number | null; serverTime: number }
  | {
      type: 'invitation:received';
      sessionId: string;
      fromProfile: PublicProfileProjection;
      note: string;
      expiresAt: string;
    }
  | { type: 'invitation:accepted'; sessionId: string }
  | { type: 'session:state'; session: SessionDetailData }
  | {
      type: 'session:terminated';
      sessionId: string;
      status: 'ended' | 'failed' | 'expired';
      reason: string;
    }
  | { type: 'peer:reconnecting'; sessionId: string; graceMs: number }
  | { type: 'peer:offline'; sessionId: string }
  | {
      type: 'webrtc:offer';
      sessionId: string;
      fromUserId: string;
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: 'webrtc:answer';
      sessionId: string;
      fromUserId: string;
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: 'webrtc:ice_candidate';
      sessionId: string;
      fromUserId: string;
      candidate: RTCIceCandidateInit;
    }
  | { type: 'webrtc:ice_restart'; sessionId: string; fromUserId: string }
  | { type: 'random_match:queued'; waitingCount: number }
  | { type: 'random_match:left' }
  | {
      type: 'random_match:matched';
      sessionId: string;
      peerProfile: PublicProfileProjection;
      role: 'initiator' | 'invitee';
    }
  | {
      type: 'session:chat';
      sessionId: string;
      messageId: string;
      clientMessageId?: string;
      fromUserId: string;
      text: string;
      createdAt: string;
    }
  | {
      type: 'session:studio_state';
      sessionId: string;
      state: SharedSessionStudioState;
      conflict?: boolean;
    }
  | {
      type: 'message:created';
      conversationId: string;
      message: MessageItem;
    }
  | {
      type: 'message:acknowledged';
      conversationId: string;
      idempotencyKey: string | null;
      deduplicated: boolean;
      message: MessageItem;
    }
  | {
      type: 'message:updated';
      conversationId: string;
      message: MessageItem;
    }
  | {
      type: 'message:deleted';
      conversationId: string;
      messageId: string;
      scope: 'me' | 'everyone';
      deletedForEveryoneAt: string | null;
    }
  | {
      type: 'message:reaction_updated';
      conversationId: string;
      messageId: string;
      reactions: MessageReactionSummary[];
    }
  | {
      type: 'message:read';
      conversationId: string;
      readerUserId: string;
      lastReadMessageId: string | null;
      lastReadAt: string;
    }
  | {
      type: 'message:typing';
      conversationId: string;
      fromUserId: string;
      serverTime: number;
    }
  | {
      type: 'message:typing_stopped';
      conversationId: string;
      fromUserId: string;
      serverTime: number;
    }
  | {
      type: 'conversation:updated';
      conversationId: string;
      lastMessageId?: string;
      lastMessageAt?: string;
      lastMessagePreview?: string;
      lastMessageType?: MessageType;
      unreadCount?: number;
      isMuted?: boolean;
      theme?: ConversationThemeId;
      isBlocked?: boolean;
    }
  | {
      type: 'conversation:unread_updated';
      summary: MessagingUnreadSummary;
    }
  | {
      type: 'message_request:updated';
      event: 'created' | 'accepted' | 'declined' | 'canceled';
      requestId?: string;
      conversationId?: string | null;
    }
  | {
      type: 'feed:notification';
      notification: {
        id: string;
        notificationType: 'post_liked' | 'post_commented' | 'comment_replied' | 'connection_activity';
        postId: string | null;
        commentId: string | null;
        activityEventId: string | null;
        summaryText: string;
        isRead: boolean;
        readAt: string | null;
        createdAt: string;
        actor: {
          userId: string;
          username: string;
          displayName: string;
          avatarUrl: string | null;
        };
      };
      unreadCount: number;
    }
  | {
      type: 'feed:unread_updated';
      unreadCount: number;
    }
  | {
      type: 'error';
      code: string;
      error: string;
      sessionId?: string;
      conversationId?: string;
      idempotencyKey?: string | null;
    };

export interface SessionChatMessage {
  messageId: string;
  clientMessageId?: string;
  fromUserId: string;
  text: string;
  createdAt: string;
}

export interface WebRtcDiagnostics {
  peerConnectionState: RTCPeerConnectionState | 'idle';
  iceConnectionState: RTCIceConnectionState | 'idle';
  iceGatheringState: RTCIceGatheringState | 'idle';
  signalingState: RTCSignalingState | 'idle';
  dataChannelState: RTCDataChannelState | 'idle';
  localCandidateType: string | null;
  remoteCandidateType: string | null;
  transportProtocol: string | null;
  currentRttMs: number | null;
  packetsLost: number | null;
  remoteVideoResolution: string | null;
  turnConfigured: boolean;
  turnCredentialMode: 'ephemeral_hmac' | 'static_env' | 'none';
  usingRelay: boolean;
  lastUpdatedAt: number | null;
}

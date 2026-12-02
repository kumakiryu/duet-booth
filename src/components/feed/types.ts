import type {
  ActivityEventType,
  FeedAudience,
  FeedNotificationType,
} from '../../lib/feed';

export interface FeedAuthorSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface FeedPostItem {
  id: string;
  photoId: string;
  primaryAssetId: string;
  thumbnailAssetId: string | null;
  caption: string;
  audience: FeedAudience;
  layoutId: string;
  captureMode: 'solo' | 'dual';
  studioEnvironmentId: string | null;
  likeCount: number;
  commentCount: number;
  viewerHasLiked: boolean;
  isOwnPost: boolean;
  createdAt: string;
  updatedAt: string;
  author: FeedAuthorSummary;
}

export interface FeedCommentItem {
  id: string;
  postId: string;
  parentCommentId: string | null;
  bodyText: string;
  editedAt: string | null;
  createdAt: string;
  isOwnComment: boolean;
  canEdit: boolean;
  canDelete: boolean;
  author: FeedAuthorSummary;
}

export interface FeedActivityItem {
  id: string;
  eventType: ActivityEventType;
  postId: string | null;
  summaryText: string;
  createdAt: string;
  actor: FeedAuthorSummary;
}

export interface FeedNotificationItem {
  id: string;
  notificationType: FeedNotificationType;
  postId: string | null;
  commentId: string | null;
  activityEventId: string | null;
  summaryText: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  actor: FeedAuthorSummary;
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Heart, Loader2, MessageCircle, Sparkles } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { useAuth } from '../../auth/AuthProvider';
import { deduplicateOrderedItems } from '../../lib/feed';
import { formatRelativeTime, type FeedNotificationItem } from './types';

interface FeedNotificationsPanelProps {
  open: boolean;
  onClose: () => void;
  onSelectPost?: (postId: string) => void;
  onUnreadCountChanged?: (count: number) => void;
}

function NotificationIcon({ type }: { type: FeedNotificationItem['notificationType'] }) {
  switch (type) {
    case 'post_liked':
      return <Heart className="w-4 h-4 text-shutter" aria-hidden="true" />;
    case 'post_commented':
    case 'comment_replied':
      return <MessageCircle className="w-4 h-4 text-cobalt" aria-hidden="true" />;
    case 'connection_activity':
      return <Sparkles className="w-4 h-4 text-ink-secondary" aria-hidden="true" />;
  }
}

export function FeedNotificationsPanel({
  open,
  onClose,
  onSelectPost,
  onUnreadCountChanged,
}: FeedNotificationsPanelProps) {
  const { apiFetch } = useAuth();
  const [items, setItems] = useState<FeedNotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(
    async (nextCursor?: string | null) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({ limit: '25' });
        if (nextCursor) qs.set('cursor', nextCursor);
        const res = await apiFetch<{
          notifications: FeedNotificationItem[];
          unreadCount: number;
          nextCursor: string | null;
          hasMore: boolean;
        }>(`/api/notifications?${qs.toString()}`);

        setItems((prev) =>
          nextCursor ? deduplicateOrderedItems(prev, res.notifications) : res.notifications
        );
        setCursor(res.nextCursor);
        setHasMore(res.hasMore);
        onUnreadCountChanged?.(res.unreadCount);
      } catch {
        // Keep panel resilient
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, onUnreadCountChanged]
  );

  useEffect(() => {
    if (open) {
      void loadNotifications(null);
    }
  }, [open, loadNotifications]);

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      const res = await apiFetch<{ unreadCount: number }>('/api/notifications/read', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onUnreadCountChanged?.(res.unreadCount);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleClickItem = async (item: FeedNotificationItem) => {
    if (!item.isRead) {
      try {
        const res = await apiFetch<{ unreadCount: number }>('/api/notifications/read', {
          method: 'POST',
          body: JSON.stringify({ notificationIds: [item.id] }),
        });
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
        onUnreadCountChanged?.(res.unreadCount);
      } catch {
        // Ignore non-fatal mark-read failure
      }
    }
    if (item.postId && onSelectPost) {
      onSelectPost(item.postId);
      onClose();
    }
  };

  const unreadInList = items.filter((n) => !n.isRead).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Activity Notifications"
      description="Likes, comments, replies, and updates from your connections."
    >
      <div className="space-y-4">
        {items.length > 0 && unreadInList > 0 ? (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              loading={markingAll}
              icon={<CheckCheck className="w-4 h-4" />}
              onClick={() => void handleMarkAllRead()}
            >
              Mark all read
            </Button>
          </div>
        ) : null}

        {loading && items.length === 0 ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading activity notifications...</span>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-5 h-5" aria-hidden="true" />}
            kicker="All Caught Up"
            title="No activity notifications yet"
            description="When connections like or comment on your photobooth posts, updates will appear here."
          />
        ) : (
          <ul className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden max-h-[420px] overflow-y-auto">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => void handleClickItem(item)}
                  className={[
                    'w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer',
                    item.isRead ? 'bg-canvas hover:bg-subtle/60' : 'bg-subtle hover:bg-subtle/80',
                  ].join(' ')}
                >
                  <div className="w-8 h-8 rounded-full bg-surface border border-hairline flex items-center justify-center shrink-0 mt-0.5">
                    <NotificationIcon type={item.notificationType} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p
                      className={[
                        'text-sm leading-snug',
                        item.isRead ? 'text-ink-secondary' : 'text-ink font-medium',
                      ].join(' ')}
                    >
                      {item.summaryText}
                    </p>
                    <p className="text-xs font-mono text-muted">
                      @{item.actor.username} · {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {hasMore && cursor ? (
          <div className="flex justify-center">
            <Button
              size="sm"
              variant="secondary"
              loading={loading}
              onClick={() => void loadNotifications(cursor)}
            >
              Load older notifications
            </Button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

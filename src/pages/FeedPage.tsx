import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Camera,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { FeedPostCard } from '../components/feed/FeedPostCard';
import { FeedComposerModal } from '../components/feed/FeedComposerModal';
import { FeedNotificationsPanel } from '../components/feed/FeedNotificationsPanel';
import {
  formatRelativeTime,
  type FeedActivityItem,
  type FeedPostItem,
} from '../components/feed/types';
import { useAuth } from '../auth/AuthProvider';
import { useRouter } from '../router/RouterProvider';
import { useSignaling } from '../components/session/SignalingProvider';
import { useToast } from '../components/ui/Toast';
import { deduplicateOrderedItems, type FeedFilter } from '../lib/feed';

export function FeedPage() {
  const { apiFetch } = useAuth();
  const { navigate, route } = useRouter();
  const { subscribe } = useSignaling();
  const { pushToast } = useToast();

  const [filter, setFilter] = useState<FeedFilter>('all');
  const [posts, setPosts] = useState<FeedPostItem[]>([]);
  const [recentActivity, setRecentActivity] = useState<FeedActivityItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [composerPhotoId, setComposerPhotoId] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);

  // Support deep-link from Gallery ("Post to Feed") via ?composePhotoId=...
  useEffect(() => {
    const composeId = route.searchParams.get('composePhotoId');
    if (composeId) {
      setComposerPhotoId(composeId);
      setComposerOpen(true);
    }
    const targetPost = route.searchParams.get('post');
    if (targetPost) {
      setHighlightedPostId(targetPost);
    }
  }, [route.searchParams]);

  const fetchFeed = useCallback(
    async (opts: {
      activeFilter: FeedFilter;
      cursor?: string | null;
      mode: 'initial' | 'refresh' | 'more';
    }) => {
      if (opts.mode === 'initial') setLoading(true);
      else if (opts.mode === 'refresh') setRefreshing(true);
      else setLoadingMore(true);

      setError('');
      try {
        const qs = new URLSearchParams({
          filter: opts.activeFilter,
          limit: '15',
        });
        if (opts.cursor) {
          qs.set('cursor', opts.cursor);
        }
        const res = await apiFetch<{
          posts: FeedPostItem[];
          nextCursor: string | null;
          hasMore: boolean;
          recentActivity: FeedActivityItem[];
          unreadNotificationCount: number;
        }>(`/api/feed?${qs.toString()}`);

        if (opts.mode === 'more') {
          setPosts((prev) => deduplicateOrderedItems(prev, res.posts));
        } else {
          setPosts(res.posts);
          setRecentActivity(res.recentActivity ?? []);
        }
        setNextCursor(res.nextCursor);
        setHasMore(res.hasMore);
        setUnreadCount(res.unreadNotificationCount ?? 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load your activity feed.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [apiFetch]
  );

  useEffect(() => {
    void fetchFeed({ activeFilter: filter, cursor: null, mode: 'initial' });
  }, [filter, fetchFeed]);

  // Subscribe to live WS activity notifications
  useEffect(() => {
    return subscribe((event) => {
      if (event.type === 'feed:notification') {
        setUnreadCount(event.unreadCount);
        pushToast({
          tone: 'info',
          title: 'New feed activity',
          description: event.notification.summaryText,
        });
      } else if (event.type === 'feed:unread_updated') {
        setUnreadCount(event.unreadCount);
      }
    });
  }, [subscribe, pushToast]);

  const handleJumpToPost = useCallback(
    async (postId: string) => {
      setHighlightedPostId(postId);
      const existing = posts.find((p) => p.id === postId);
      if (existing) {
        document.getElementById(`feed-post-${postId}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        return;
      }
      // Load single authorized post and prepend if not already in current feed page
      try {
        const res = await apiFetch<{ post: FeedPostItem }>(
          `/api/feed/posts/${encodeURIComponent(postId)}`
        );
        setPosts((prev) => deduplicateOrderedItems([res.post], prev));
        setTimeout(() => {
          document.getElementById(`feed-post-${postId}`)?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }, 60);
      } catch {
        pushToast({
          tone: 'info',
          title: 'Post unavailable',
          description: 'That post may have been removed or its audience changed.',
        });
      }
    },
    [apiFetch, posts, pushToast]
  );

  const handlePostCreated = (newPost: FeedPostItem) => {
    setComposerPhotoId(null);
    if (filter === 'connections') {
      setFilter('all');
    } else {
      setPosts((prev) => deduplicateOrderedItems([newPost], prev));
    }
  };

  const handlePostUpdated = (updated: FeedPostItem) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleAuthorBlocked = (authorUserId: string) => {
    setPosts((prev) => prev.filter((p) => p.author.userId !== authorUserId));
    setRecentActivity((prev) => prev.filter((a) => a.actor.userId !== authorUserId));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Social Feed · Privacy-First"
        title="Activity Feed"
        description="Photobooth moments explicitly shared by you and your connections."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Bell className="w-4 h-4" />}
              onClick={() => setNotificationsOpen(true)}
            >
              {unreadCount > 0 ? (
                <span className="tabular-nums">Notifications ({unreadCount})</span>
              ) : (
                'Notifications'
              )}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              loading={refreshing}
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => void fetchFeed({ activeFilter: filter, cursor: null, mode: 'refresh' })}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setComposerPhotoId(null);
                setComposerOpen(true);
              }}
            >
              Share a Memory
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<FeedFilter>
          ariaLabel="Filter activity feed"
          activeId={filter}
          onChange={setFilter}
          items={[
            { id: 'all', label: 'All' },
            { id: 'connections', label: 'Connections' },
            { id: 'mine', label: 'My Posts' },
          ]}
        />
        <p className="text-xs text-muted">
          Saved captures stay private unless you explicitly post them.
        </p>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load feed">
          {error}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Editorial Feed Stream */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {loading ? (
            <div className="space-y-5" aria-busy="true" aria-label="Loading activity feed">
              {[0, 1].map((idx) => (
                <Surface key={idx} padding="md" className="space-y-4 animate-pulse">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-subtle" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-36 bg-subtle rounded" />
                      <div className="h-3 w-24 bg-subtle rounded" />
                    </div>
                  </div>
                  <div className="h-72 rounded-xl bg-subtle" />
                </Surface>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <EmptyState
                icon={
                  filter === 'connections' ? (
                    <Users className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="w-5 h-5" aria-hidden="true" />
                  )
                }
                kicker={
                  filter === 'mine'
                    ? 'Your Feed'
                    : filter === 'connections'
                      ? 'Connections'
                      : 'Fresh Feed'
                }
                title={
                  filter === 'mine'
                    ? 'You have not shared any posts yet'
                    : filter === 'connections'
                      ? 'No connection posts yet'
                      : 'Your activity feed is quiet'
                }
                description={
                  filter === 'connections'
                    ? 'When mutual connections publish a photobooth memory, their posts will appear here.'
                    : 'Pick a saved strip from your gallery to share with connections, or open the Photobooth to take a new one.'
                }
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Plus className="w-4 h-4" />}
                      onClick={() => {
                        setComposerPhotoId(null);
                        setComposerOpen(true);
                      }}
                    >
                      Share a Memory
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Camera className="w-4 h-4" />}
                      onClick={() => navigate('/booth/live')}
                    >
                      Open Photobooth
                    </Button>
                  </div>
                }
              />
          ) : (
            <>
              <div className="space-y-5">
                {posts.map((post) => (
                  <FeedPostCard
                    key={post.id}
                    post={post}
                    highlighted={highlightedPostId === post.id}
                    onPostUpdated={handlePostUpdated}
                    onPostDeleted={handlePostDeleted}
                    onAuthorBlocked={handleAuthorBlocked}
                  />
                ))}
              </div>

              {hasMore && nextCursor ? (
                <div className="flex justify-center pt-2">
                  <Button
                    variant="secondary"
                    loading={loadingMore}
                    onClick={() =>
                      void fetchFeed({ activeFilter: filter, cursor: nextCursor, mode: 'more' })
                    }
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Loading more...</span>
                      </>
                    ) : (
                      'Load more posts'
                    )}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Right Rail: Connection Activity & Quick Studio Actions */}
        <aside className="lg:col-span-4 space-y-5 min-w-0">
          <Surface padding="md" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-shutter" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-ink">
                  Connection Activity
                </h2>
              </div>
              <span className="text-xs font-mono text-muted">Recent</span>
            </div>

            {recentActivity.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">
                Recent updates from your mutual connections—such as new photobooth posts or
                refreshed profile looks—will appear here when they enable activity sharing.
              </p>
            ) : (
              <ul className="divide-y divide-hairline">
                {recentActivity.map((item) => (
                  <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="space-y-0.5">
                      <p className="text-xs text-ink leading-snug">
                        <button
                          type="button"
                          onClick={() => navigate(`/u/${item.actor.username}`)}
                          className="font-semibold hover:underline cursor-pointer"
                        >
                          {item.actor.displayName}
                        </button>{' '}
                        <span className="text-ink-secondary">{item.summaryText}</span>
                      </p>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted">
                        <span>
                          @{item.actor.username} · {formatRelativeTime(item.createdAt)}
                        </span>
                        {item.postId ? (
                          <button
                            type="button"
                            onClick={() => void handleJumpToPost(item.postId!)}
                            className="text-shutter hover:underline font-sans font-medium cursor-pointer"
                          >
                            View
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Surface>

          <Surface padding="md" className="space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-muted" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-ink">
                Feed Privacy &amp; Controls
              </h2>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Every photobooth photo uses private authenticated delivery. Dual captures require
              approved co-participant consent before they can be posted.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigate('/settings/privacy')}
              >
                Privacy Center
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate('/gallery')}
              >
                My Gallery
              </Button>
            </div>
          </Surface>
        </aside>
      </div>

      <FeedComposerModal
        open={composerOpen}
        initialPhotoId={composerPhotoId}
        onClose={() => {
          setComposerOpen(false);
          setComposerPhotoId(null);
        }}
        onPostCreated={handlePostCreated}
      />

      <FeedNotificationsPanel
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        onSelectPost={(postId) => void handleJumpToPost(postId)}
        onUnreadCountChanged={setUnreadCount}
      />
    </div>
  );
}

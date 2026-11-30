import { Archive, BellOff, Inbox, MailPlus, MessageCircle, Pin, Search, X } from 'lucide-react';
import { ProfileAvatar } from '../social/ProfileDetailModal';
import type { ConversationListItem } from './types';

export type SidebarTab = 'all' | 'unread' | 'requests' | 'archived';

function formatShortTime(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function ConversationSidebar({
  conversations,
  selectedConversationId,
  activeTab,
  searchQuery,
  loading,
  error,
  unreadCount,
  pendingRequestCount,
  archivedCount,
  onSelectTab,
  onSearchChange,
  onSelectConversation,
  onRetry,
  onStartNewChat,
}: {
  conversations: ConversationListItem[];
  selectedConversationId: string | null;
  activeTab: SidebarTab;
  searchQuery: string;
  loading: boolean;
  error: string;
  unreadCount: number;
  pendingRequestCount: number;
  archivedCount: number;
  onSelectTab: (tab: SidebarTab) => void;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onRetry: () => void;
  onStartNewChat: () => void;
}) {
  const tabs: Array<{ id: SidebarTab; label: string; count?: number }> = [
    { id: 'all', label: 'Inbox' },
    { id: 'unread', label: 'Unread', count: unreadCount },
    { id: 'requests', label: 'Requests', count: pendingRequestCount },
    { id: 'archived', label: 'Archived', count: archivedCount },
  ];

  return (
    <aside
      aria-label="Conversations list"
      className="flex flex-col h-full bg-surface border-r border-hairline min-w-0"
    >
      {/* Top header */}
      <div className="px-4 pt-4 pb-3 border-b border-hairline space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-semibold text-ink tracking-tight">Messages</h1>
            <p className="text-[11px] text-muted">Private 1:1 conversations</p>
          </div>
          <button
            type="button"
            onClick={onStartNewChat}
            aria-label="Start a new message or request"
            title="New message"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-shutter text-shutter-ink hover:opacity-90 transition-opacity cursor-pointer shrink-0"
          >
            <MailPlus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations by name or message"
            className="w-full h-9 pl-9 pr-8 rounded-xl bg-canvas border border-hairline text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-shutter"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md text-muted hover:text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Clean segmented tabs */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar" role="tablist">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(tab.id)}
                className={[
                  'px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer shrink-0',
                  active
                    ? 'bg-subtle text-ink border border-hairline'
                    : 'text-muted hover:text-ink hover:bg-subtle/50 border border-transparent',
                ].join(' ')}
              >
                <span>{tab.label}</span>
                {tab.count && tab.count > 0 ? (
                  <span
                    className={[
                      'inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-mono font-semibold tabular-nums',
                      tab.id === 'requests' || tab.id === 'unread'
                        ? 'bg-shutter text-shutter-ink'
                        : 'bg-canvas text-muted border border-hairline',
                    ].join(' ')}
                  >
                    {tab.count > 99 ? '99+' : tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation list body */}
      <div className="flex-1 overflow-y-auto divide-y divide-hairline/60">
        {loading ? (
          <div className="p-3 space-y-2.5">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl animate-pulse">
                <div className="w-11 h-11 rounded-xl bg-subtle shrink-0" />
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="h-3.5 w-2/3 rounded bg-subtle" />
                  <div className="h-3 w-5/6 rounded bg-subtle" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-5 text-center space-y-2.5">
            <p className="text-sm font-medium text-ink">Unable to load conversations</p>
            <p className="text-xs text-muted">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-subtle text-ink hover:bg-subtle/80 border border-hairline cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-6 text-center space-y-2">
            {activeTab === 'archived' ? (
              <Archive className="w-5 h-5 mx-auto text-muted" aria-hidden="true" />
            ) : activeTab === 'requests' ? (
              <Inbox className="w-5 h-5 mx-auto text-muted" aria-hidden="true" />
            ) : (
              <MessageCircle className="w-5 h-5 mx-auto text-muted" aria-hidden="true" />
            )}
            <p className="text-sm font-medium text-ink">
              {searchQuery
                ? 'No matching conversations'
                : activeTab === 'unread'
                  ? 'All caught up'
                  : activeTab === 'archived'
                    ? 'No archived conversations'
                    : 'No conversations yet'}
            </p>
            <p className="text-xs text-muted leading-relaxed">
              {searchQuery
                ? 'Try searching a different name or handle.'
                : activeTab === 'unread'
                  ? 'You have read all your messages.'
                  : activeTab === 'archived'
                    ? 'Conversations you archive stay tucked away here.'
                    : 'Start a conversation from your Connections or send a message request.'}
            </p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isSelected = conv.id === selectedConversationId && activeTab !== 'requests';
            const isUnread = conv.unreadCount > 0 || conv.markedUnread;
            const isOnline = conv.peer.onlineStatus === 'online' || conv.peer.onlineStatus === 'in_booth';

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={[
                  'w-full px-3.5 py-3 text-left flex items-center gap-3 transition-colors cursor-pointer min-w-0',
                  isSelected
                    ? 'bg-subtle border-l-2 border-l-shutter'
                    : 'hover:bg-subtle/50 border-l-2 border-l-transparent',
                ].join(' ')}
              >
                <div className="relative shrink-0">
                  <ProfileAvatar
                    displayName={conv.peer.displayName}
                    avatarUrl={conv.peer.avatarUrl}
                    size="md"
                  />
                  {isOnline ? (
                    <span
                      title={conv.peer.onlineStatus === 'in_booth' ? 'In Photobooth' : 'Online'}
                      aria-label={conv.peer.onlineStatus === 'in_booth' ? 'In Photobooth' : 'Online'}
                      className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-consent ring-2 ring-surface"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={[
                        'text-sm truncate',
                        isUnread ? 'font-semibold text-ink' : 'font-medium text-ink',
                      ].join(' ')}
                    >
                      {conv.peer.displayName}
                    </span>
                    <span className="text-[11px] font-mono text-muted shrink-0 tabular-nums">
                      {formatShortTime(conv.lastMessageAt || conv.updatedAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={[
                        'text-xs truncate',
                        isUnread ? 'text-ink font-medium' : 'text-muted',
                      ].join(' ')}
                    >
                      {conv.isBlocked
                        ? 'Messaging unavailable'
                        : conv.lastMessagePreview || 'Say hello to start chatting'}
                    </p>

                    <div className="flex items-center gap-1 shrink-0">
                      {conv.isPinned ? (
                        <Pin className="w-3 h-3 text-muted" aria-label="Pinned" />
                      ) : null}
                      {conv.isMuted ? (
                        <BellOff className="w-3 h-3 text-muted" aria-label="Muted" />
                      ) : null}
                      {conv.unreadCount > 0 ? (
                        <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold tabular-nums">
                          {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                        </span>
                      ) : conv.markedUnread ? (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-shutter"
                          aria-label="Marked unread"
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}

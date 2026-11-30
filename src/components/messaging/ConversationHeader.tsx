import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  Camera,
  Flag,
  MailOpen,
  MoreHorizontal,
  Palette,
  Pin,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ProfileAvatar } from '../social/ProfileDetailModal';
import {
  CONVERSATION_THEMES,
  type ConversationThemeId,
} from '../../lib/messaging';
import { ConversationThemePicker } from './ConversationThemePicker';
import type { ConversationDetail } from './types';

function formatPeerPresence(status: string | null): string | null {
  if (status === 'online') return 'Online';
  if (status === 'in_booth') return 'In Photobooth';
  if (status === 'away') return 'Away';
  return null;
}

export function ConversationHeader({
  conversation,
  isPeerTyping,
  searchOpen,
  searchQuery,
  themeBusy,
  onBackMobile,
  onOpenProfile,
  onToggleSearch,
  onSearchQueryChange,
  onSelectTheme,
  onUpdatePrefs,
  onHideConversation,
  onInviteBooth,
  onReportPeer,
  onBlockPeer,
}: {
  conversation: ConversationDetail;
  isPeerTyping: boolean;
  searchOpen: boolean;
  searchQuery: string;
  themeBusy: boolean;
  onBackMobile: () => void;
  onOpenProfile: (username: string) => void;
  onToggleSearch: () => void;
  onSearchQueryChange: (value: string) => void;
  onSelectTheme: (theme: ConversationThemeId) => void;
  onUpdatePrefs: (patch: {
    isPinned?: boolean;
    isMuted?: boolean;
    isArchived?: boolean;
    markedUnread?: boolean;
  }) => void;
  onHideConversation: () => void;
  onInviteBooth: () => void;
  onReportPeer: () => void;
  onBlockPeer: () => void;
}) {
  const [themeOpen, setThemeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setThemeOpen(false);
    setMenuOpen(false);
  }, [conversation.id]);

  useEffect(() => {
    if (!themeOpen && !menuOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(ev.target as Node)) {
        setThemeOpen(false);
        setMenuOpen(false);
      }
    };
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setThemeOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [themeOpen, menuOpen]);

  const themeSpec = CONVERSATION_THEMES[conversation.theme] ?? CONVERSATION_THEMES.warm_studio;
  const presenceLabel = formatPeerPresence(conversation.peer.onlineStatus);
  const isOnline =
    conversation.peer.onlineStatus === 'online' || conversation.peer.onlineStatus === 'in_booth';

  return (
    <header
      className={[
        'shrink-0 bg-surface border-b px-3 sm:px-5 py-2.5 flex flex-col gap-2',
        themeSpec.headerAccentClass,
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Back to conversations"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl text-ink hover:bg-subtle transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onOpenProfile(conversation.peer.username)}
            className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer rounded-xl focus:outline-none focus:ring-2 focus:ring-shutter"
          >
            <div className="relative shrink-0">
              <ProfileAvatar
                displayName={conversation.peer.displayName}
                avatarUrl={conversation.peer.avatarUrl}
                size="sm"
              />
              {isOnline ? (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-consent ring-2 ring-surface"
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink group-hover:text-shutter transition-colors truncate">
                {conversation.peer.displayName}
              </p>
              <p className="text-[11px] font-mono text-muted truncate">
                {isPeerTyping ? (
                  <span className="text-shutter font-medium">Typing...</span>
                ) : presenceLabel ? (
                  <span>
                    @{conversation.peer.username} · {presenceLabel}
                  </span>
                ) : (
                  <span>@{conversation.peer.username}</span>
                )}
              </p>
            </div>
          </button>
        </div>

        {/* Contextual header actions */}
        <div ref={popoverRef} className="relative flex items-center gap-1 shrink-0">
          {conversation.areMutuallyConnected && !conversation.isBlocked ? (
            <button
              type="button"
              onClick={onInviteBooth}
              title="Open Photobooth"
              aria-label="Open Photobooth with connection"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Search messages in conversation"
            aria-pressed={searchOpen}
            title="Search in conversation"
            className={[
              'inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors cursor-pointer',
              searchOpen ? 'bg-subtle text-shutter' : 'text-muted hover:text-ink hover:bg-subtle',
            ].join(' ')}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setThemeOpen((prev) => !prev);
            }}
            aria-label="Change conversation theme"
            aria-expanded={themeOpen}
            title="Conversation theme"
            className={[
              'inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors cursor-pointer',
              themeOpen ? 'bg-subtle text-shutter' : 'text-muted hover:text-ink hover:bg-subtle',
            ].join(' ')}
          >
            <Palette className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              setThemeOpen(false);
              setMenuOpen((prev) => !prev);
            }}
            aria-label="More conversation actions"
            aria-expanded={menuOpen}
            title="More actions"
            className={[
              'inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors cursor-pointer',
              menuOpen ? 'bg-subtle text-ink' : 'text-muted hover:text-ink hover:bg-subtle',
            ].join(' ')}
          >
            <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>

          {themeOpen ? (
            <div className="absolute right-0 top-11 z-30">
              <ConversationThemePicker
                activeTheme={conversation.theme}
                busy={themeBusy}
                onSelect={(theme) => {
                  onSelectTheme(theme);
                  setThemeOpen(false);
                }}
              />
            </div>
          ) : null}

          {menuOpen ? (
            <div
              role="menu"
              aria-label="Conversation options"
              className="absolute right-0 top-11 z-30 w-56 rounded-2xl bg-surface border border-hairline shadow-overlay py-1.5 text-sm"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onUpdatePrefs({ isPinned: !conversation.isPinned });
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer"
              >
                <Pin className="w-4 h-4 text-muted" aria-hidden="true" />
                <span>{conversation.isPinned ? 'Unpin conversation' : 'Pin conversation'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onUpdatePrefs({ isMuted: !conversation.isMuted });
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer"
              >
                {conversation.isMuted ? (
                  <Bell className="w-4 h-4 text-muted" aria-hidden="true" />
                ) : (
                  <BellOff className="w-4 h-4 text-muted" aria-hidden="true" />
                )}
                <span>{conversation.isMuted ? 'Unmute notifications' : 'Mute notifications'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onUpdatePrefs({ markedUnread: !conversation.markedUnread });
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer"
              >
                <MailOpen className="w-4 h-4 text-muted" aria-hidden="true" />
                <span>{conversation.markedUnread ? 'Mark as read' : 'Mark as unread'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onUpdatePrefs({ isArchived: !conversation.isArchived });
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer"
              >
                <Archive className="w-4 h-4 text-muted" aria-hidden="true" />
                <span>{conversation.isArchived ? 'Move to Inbox' : 'Archive conversation'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onHideConversation();
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-muted" aria-hidden="true" />
                <span>Clear &amp; hide for me</span>
              </button>

              <div className="my-1.5 border-t border-hairline" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onReportPeer();
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer"
              >
                <Flag className="w-4 h-4 text-muted" aria-hidden="true" />
                <span>Report conversation</span>
              </button>

              {!conversation.isBlockedByMe ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onBlockPeer();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-danger hover:bg-subtle cursor-pointer"
                >
                  <Ban className="w-4 h-4" aria-hidden="true" />
                  <span>Block @{conversation.peer.username}</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Inline in-conversation search bar */}
      {searchOpen ? (
        <div className="flex items-center gap-2 pt-1">
          <div className="relative flex-1">
            <Search
              className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Find messages in this chat..."
              aria-label="Find messages in this conversation"
              autoFocus
              className="w-full h-8 pl-8 pr-8 rounded-lg bg-canvas border border-hairline text-xs text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-shutter"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear message search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded text-muted hover:text-ink flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => {
              onSearchQueryChange('');
              onToggleSearch();
            }}
            className="text-xs font-medium text-muted hover:text-ink px-2 py-1 cursor-pointer"
          >
            Done
          </button>
        </div>
      ) : null}
    </header>
  );
}

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Camera,
  Compass,
  Gavel,
  Home,
  Images,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Newspaper,
  Settings,
  Shield,
  Sun,
  User,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { Link, useRouter } from '../../router/RouterProvider';
import { PRIMARY_NAV_ITEMS, type PrimaryNavId } from '../../router/routes';
import { useTheme } from '../../theme/ThemeProvider';
import { useAuth } from '../../auth/AuthProvider';
import { isAdminRole, isStaffRole } from '../../lib/safety';
import { fetchCachedQuery, getCachedQuery } from '../../lib/query-cache';
import { useToast } from '../ui/Toast';
import { BrandWordmark } from './BrandWordmark';
import { SignalingProvider, useSignaling } from '../session/SignalingProvider';
import { IncomingInviteBanner } from '../session/IncomingInviteBanner';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { isActiveSessionWorkspaceRoute } from '../../lib/photobooth/workspace-state';
import type { MessagingUnreadSummary } from '../messaging/types';

const NAV_ICONS: Record<PrimaryNavId, ReactNode> = {
  home: <Home className="w-4 h-4 shrink-0" aria-hidden="true" />,
  feed: <Newspaper className="w-4 h-4 shrink-0" aria-hidden="true" />,
  discover: <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />,
  connections: <Users className="w-4 h-4 shrink-0" aria-hidden="true" />,
  messages: <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
  booth: <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />,
  studio: <Wand2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
  gallery: <Images className="w-4 h-4 shrink-0" aria-hidden="true" />,
  profile: <User className="w-4 h-4 shrink-0" aria-hidden="true" />,
  settings: <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />,
};

function AppShellLayout({ children }: { children: ReactNode }) {
  const { route, navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const { firebaseUser, accountBundle, apiFetch, logout } = useAuth();
  const { subscribe } = useSignaling();
  const { pushToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const [unreadSummary, setUnreadSummary] = useState<MessagingUnreadSummary>({
    totalUnreadMessages: 0,
    unreadConversations: 0,
    pendingIncomingRequests: 0,
  });
  const [feedUnreadCount, setFeedUnreadCount] = useState<number>(0);

  useEffect(() => {
    setDrawerOpen(false);
  }, [route.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    drawerCloseRef.current?.focus();
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = originalOverflow;
      previousFocus?.focus?.();
    };
  }, [drawerOpen]);

  const mobilePrimaryItems = PRIMARY_NAV_ITEMS.filter((item) => item.mobilePrimary);

  const handleSignOut = async () => {
    await logout();
    setDrawerOpen(false);
    pushToast({ tone: 'info', title: 'Signed out' });
    navigate('/');
  };

  const identityLabel = accountBundle?.profile
    ? `@${accountBundle.profile.username}`
    : firebaseUser?.email ?? null;
  const isStaff = Boolean(accountBundle && isStaffRole(accountBundle.account.role));
  const isAdmin = Boolean(
    accountBundle &&
      isAdminRole(accountBundle.account.role) &&
      accountBundle.account.accountStatus === 'active'
  );
  const canPrefetchMemberData = Boolean(
    firebaseUser?.uid &&
      accountBundle?.account.onboardingCompleted &&
      accountBundle.account.ageVerificationStatus !== 'underage_blocked' &&
      accountBundle.account.accountStatus === 'active'
  );

  const refreshUnreadSummary = useCallback(async () => {
    if (!canPrefetchMemberData) return;
    try {
      const [msgRes, feedRes] = await Promise.allSettled([
        apiFetch<MessagingUnreadSummary>('/api/messages/summary'),
        apiFetch<{ unreadCount: number }>('/api/notifications/summary'),
      ]);
      if (msgRes.status === 'fulfilled') {
        setUnreadSummary(msgRes.value);
      }
      if (feedRes.status === 'fulfilled') {
        setFeedUnreadCount(feedRes.value.unreadCount ?? 0);
      }
    } catch {
      // Non-fatal; unread badge will refresh on next event or navigation
    }
  }, [apiFetch, canPrefetchMemberData]);

  useEffect(() => {
    if (!canPrefetchMemberData) {
      setUnreadSummary({
        totalUnreadMessages: 0,
        unreadConversations: 0,
        pendingIncomingRequests: 0,
      });
      setFeedUnreadCount(0);
      return;
    }
    void refreshUnreadSummary();
  }, [canPrefetchMemberData, refreshUnreadSummary]);

  useEffect(() => {
    if (!canPrefetchMemberData) return;
    return subscribe((event) => {
      if (event.type === 'conversation:unread_updated') {
        setUnreadSummary(event.summary);
      } else if (event.type === 'message_request:updated') {
        void refreshUnreadSummary();
      } else if (event.type === 'feed:notification' || event.type === 'feed:unread_updated') {
        setFeedUnreadCount(event.unreadCount);
      }
    });
  }, [canPrefetchMemberData, subscribe, refreshUnreadSummary]);

  const totalMessageBadge =
    unreadSummary.totalUnreadMessages + unreadSummary.pendingIncomingRequests;
  const badgeLabel = totalMessageBadge > 99 ? '99+' : String(totalMessageBadge);
  const feedBadgeLabel = feedUnreadCount > 99 ? '99+' : String(feedUnreadCount);

  const prefetchDestination = useCallback(
    (path: string) => {
      if (path.startsWith('/admin')) {
        void import('../../pages/admin/AdminDashboard').catch(() => {});
        return;
      }
      if (path.startsWith('/moderation')) {
        void import('../../pages/ModerationPage').catch(() => {});
        return;
      }
      if (path.startsWith('/session/')) {
        void import('../../pages/SessionPage').catch(() => {});
        return;
      }
      if (path.startsWith('/studio/')) {
        void import('../../pages/StudioPage').catch(() => {});
        return;
      }
      if (path === '/messages' || path.startsWith('/messages/')) {
        void import('../../pages/MessagesPage').catch(() => {});
      }
      if (path === '/feed') {
        void import('../../pages/FeedPage').catch(() => {});
      }

      const uid = firebaseUser?.uid;
      if (!uid || !canPrefetchMemberData) return;

      const warm = (key: string) => {
        if (getCachedQuery(uid, key) !== null) return;
        void fetchCachedQuery(uid, key, () => apiFetch(key)).catch(() => {});
      };

      if (path === '/feed') {
        warm('/api/feed?filter=all&limit=15');
      } else if (path === '/discover') {
        warm('/api/discover?limit=12');
      } else if (path === '/connections') {
        warm('/api/connections?');
        warm('/api/connection-requests');
      } else if (path === '/messages') {
        warm('/api/messages/conversations');
        warm('/api/messages/requests');
      } else if (path === '/gallery') {
        warm('/api/photos?filter=all&limit=18');
        warm('/api/photo-shares');
        warm('/api/gallery/storage-status');
      } else if (path === '/profile') {
        warm('/api/photos?limit=36');
        warm('/api/connections');
      }
    },
    [apiFetch, canPrefetchMemberData, firebaseUser?.uid]
  );

  const isMessagesRoute = route.screen === 'messages' && canPrefetchMemberData;
  const isCameraWorkspaceRoute =
    isActiveSessionWorkspaceRoute(route.screen, route.params.id) && canPrefetchMemberData;
  const isStudioWorkspaceRoute = route.screen === 'photo-editor' && canPrefetchMemberData;
  const isBoothLiveRoute =
    (isCameraWorkspaceRoute || route.screen === 'virtual-studio') && canPrefetchMemberData;

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-shutter focus:text-shutter-ink text-sm font-medium"
      >
        Skip to content
      </a>

      {/* Desktop Left Studio Rail (240px) */}
      <aside
        aria-label="Studio sidebar"
        className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface border-r border-hairline"
      >
        <div className="h-16 px-6 flex items-center border-b border-hairline">
          <BrandWordmark to="/" />
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive = route.activeNav === item.id;
            const showMsgBadge = item.id === 'messages' && totalMessageBadge > 0;
            const showFeedBadge = item.id === 'feed' && feedUnreadCount > 0;
            return (
              <Link
                key={item.id}
                to={item.path}
                onMouseEnter={() => prefetchDestination(item.path)}
                onFocus={() => prefetchDestination(item.path)}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium',
                  'transition-colors duration-150 whitespace-nowrap',
                  isActive
                    ? 'bg-subtle text-ink'
                    : 'text-muted hover:text-ink hover:bg-subtle/60',
                ].join(' ')}
              >
                <span className={isActive ? 'text-shutter' : 'text-muted'}>
                  {NAV_ICONS[item.id]}
                </span>
                <span className="truncate flex-1">{item.label}</span>
                {showMsgBadge ? (
                  <span
                    aria-label={`${totalMessageBadge} unread messages or requests`}
                    className="ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums"
                  >
                    {badgeLabel}
                  </span>
                ) : showFeedBadge ? (
                  <span
                    aria-label={`${feedUnreadCount} unread activity notifications`}
                    className="ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums"
                  >
                    {feedBadgeLabel}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-hairline space-y-1">
          {identityLabel ? (
            <div className="px-3.5 py-1.5 text-xs font-mono text-muted truncate" title={identityLabel}>
              {identityLabel}
            </div>
          ) : null}

          {isAdmin ? (
            <Link
              to="/admin"
              onMouseEnter={() => prefetchDestination('/admin')}
              onFocus={() => prefetchDestination('/admin')}
              className="min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap"
            >
              <LayoutDashboard className="w-4 h-4 shrink-0 text-shutter" aria-hidden="true" />
              <span>Admin Dashboard</span>
            </Link>
          ) : null}

          {isStaff ? (
            <Link
              to="/moderation"
              onMouseEnter={() => prefetchDestination('/moderation')}
              onFocus={() => prefetchDestination('/moderation')}
              aria-current={route.screen === 'moderation' ? 'page' : undefined}
              className={[
                'min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                route.screen === 'moderation'
                  ? 'bg-subtle text-ink'
                  : 'text-muted hover:text-ink hover:bg-subtle/60',
              ].join(' ')}
            >
              <Gavel className="w-4 h-4 shrink-0 text-shutter" aria-hidden="true" />
              <span>Moderation</span>
            </Link>
          ) : null}

          <Link
            to="/safety"
            aria-current={route.screen === 'safety-center' ? 'page' : undefined}
            className={[
              'min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
              route.screen === 'safety-center'
                ? 'bg-subtle text-ink'
                : 'text-muted hover:text-ink hover:bg-subtle/60',
            ].join(' ')}
          >
            <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Safety Center</span>
          </Link>

          <PWAInstallButton variant="sidebar" />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDarkroom ? 'Switch to Warm Studio Light theme' : 'Switch to Darkroom Capture Mode'
            }
            className="w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            {isDarkroom ? (
              <Sun className="w-4 h-4 shrink-0 text-warning" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isDarkroom ? 'Studio Light' : 'Darkroom Mode'}</span>
          </button>

          {firebaseUser ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile & Tablet Compact Top Bar (56px) — hidden inside active camera & studio workspaces which have their own compact top bar */}
      {!isCameraWorkspaceRoute && !isStudioWorkspaceRoute ? (
        <header className="lg:hidden sticky top-0 z-40 h-14 bg-surface/95 backdrop-blur-sm border-b border-hairline px-4 flex items-center justify-between gap-2">
          <BrandWordmark to="/" className="text-lg" />
          <div className="flex items-center gap-1">
            {canPrefetchMemberData ? (
              <Link
                to="/studio/preview"
                onTouchStart={() => prefetchDestination('/studio/preview')}
                onFocus={() => prefetchDestination('/studio/preview')}
                aria-label="Open Creative Studio"
                data-testid="mobile-header-studio-btn"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-subtle border border-hairline text-xs font-medium text-ink hover:border-shutter hover:text-shutter transition-colors duration-150 whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5 text-shutter shrink-0" aria-hidden="true" />
                <span>Studio</span>
              </Link>
            ) : null}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDarkroom ? 'Switch to Warm Studio Light theme' : 'Switch to Darkroom Capture Mode'
              }
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer"
            >
              {isDarkroom ? (
                <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>
      ) : null}

      {/* Mobile / Tablet Slide-Over Navigation Drawer */}
      {drawerOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/45"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full navigation menu"
            className="w-72 max-w-[85vw] h-full bg-surface border-l border-hairline flex flex-col shadow-overlay"
          >
            <div className="h-14 px-5 flex items-center justify-between border-b border-hairline">
              <span className="font-display text-base font-semibold text-ink">Navigation</span>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Drawer navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
              {identityLabel ? (
                <div className="px-3.5 py-2 mb-1 text-xs font-mono text-muted truncate border-b border-hairline">
                  {identityLabel}
                </div>
              ) : null}

              {PRIMARY_NAV_ITEMS.map((item) => {
                const isActive = route.activeNav === item.id;
                const showMsgBadge = item.id === 'messages' && totalMessageBadge > 0;
                const showFeedBadge = item.id === 'feed' && feedUnreadCount > 0;
                return (
                  <Link
                    key={item.id}
                    to={item.path}
                    onMouseEnter={() => prefetchDestination(item.path)}
                    onFocus={() => prefetchDestination(item.path)}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150',
                      isActive ? 'bg-subtle text-ink' : 'text-muted hover:text-ink hover:bg-subtle/60',
                    ].join(' ')}
                  >
                    <span className={isActive ? 'text-shutter' : 'text-muted'}>
                      {NAV_ICONS[item.id]}
                    </span>
                    <span className="flex-1">{item.label}</span>
                    {showMsgBadge ? (
                      <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums">
                        {badgeLabel}
                      </span>
                    ) : showFeedBadge ? (
                      <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums">
                        {feedBadgeLabel}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
              <div className="pt-3 mt-3 border-t border-hairline space-y-1">
                <PWAInstallButton variant="drawer" onAction={() => setDrawerOpen(false)} />
                <Link
                  to="/settings/privacy"
                  className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60"
                >
                  <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Privacy Center</span>
                </Link>
                <Link
                  to="/safety"
                  className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60"
                >
                  <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Report &amp; Safety</span>
                </Link>
                {isAdmin ? (
                  <Link
                    to="/admin"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60"
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0 text-shutter" aria-hidden="true" />
                    <span>Admin Dashboard</span>
                  </Link>
                ) : null}
                {isStaff ? (
                  <Link
                    to="/moderation"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60"
                  >
                    <Gavel className="w-4 h-4 shrink-0 text-shutter" aria-hidden="true" />
                    <span>Moderation Console</span>
                  </Link>
                ) : null}
                {firebaseUser ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60"
                  >
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sign In / Register</span>
                  </Link>
                )}
              </div>
            </nav>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <main
        id="main-content"
        className={
          isMessagesRoute
            ? 'flex-1 min-w-0 pb-14 lg:pb-0'
            : isCameraWorkspaceRoute
              ? 'flex-1 min-w-0 pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0 overflow-x-hidden'
              : isStudioWorkspaceRoute
                ? 'flex-1 min-w-0 pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-10 overflow-x-hidden'
                : isBoothLiveRoute
                  ? 'flex-1 min-w-0 pb-16 lg:pb-4 overflow-x-hidden'
                  : 'flex-1 min-w-0 pb-20 lg:pb-12'
        }
      >
        <div
          className={
            isMessagesRoute
              ? 'max-w-7xl mx-auto px-0 sm:px-4 lg:px-6 py-0 sm:py-4 lg:py-5'
              : isCameraWorkspaceRoute
                ? 'max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-5 py-1.5 sm:py-2 lg:py-3'
                : isStudioWorkspaceRoute
                  ? 'max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-1.5 sm:py-2 lg:py-8'
                  : isBoothLiveRoute
                    ? 'max-w-7xl mx-auto px-2.5 sm:px-5 lg:px-6 py-2 sm:py-3 lg:py-4'
                    : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-10'
          }
        >
          <IncomingInviteBanner />
          {children}
        </div>
      </main>

      {/* Mobile Compact Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 min-h-14 pb-safe bg-surface/95 backdrop-blur-sm border-t border-hairline grid grid-cols-5"
      >
        {mobilePrimaryItems.map((item) => {
          const isActive = route.activeNav === item.id;
          const showBadge = item.id === 'messages' && totalMessageBadge > 0;
          return (
            <Link
              key={item.id}
              to={item.path}
              onTouchStart={() => prefetchDestination(item.path)}
              onFocus={() => prefetchDestination(item.path)}
              aria-current={isActive ? 'page' : undefined}
              className={[
                'relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150',
                isActive ? 'text-shutter' : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <span className="relative inline-flex">
                {NAV_ICONS[item.id]}
                {showBadge ? (
                  <span
                    aria-label={`${totalMessageBadge} unread`}
                    className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums"
                  >
                    {badgeLabel}
                  </span>
                ) : null}
              </span>
              <span className="truncate max-w-[68px]">
                {item.id === 'gallery' ? 'Gallery' : item.label}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="More navigation destinations"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted hover:text-ink transition-colors duration-150 cursor-pointer"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SignalingProvider>
      <AppShellLayout>{children}</AppShellLayout>
    </SignalingProvider>
  );
}

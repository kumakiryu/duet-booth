import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Camera,
  Compass,
  Gavel,
  Grid2x2,
  Home,
  Images,
  LayoutDashboard,
  LogIn,
  LogOut,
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
import {
  isMobileAppExperience,
  resolveMobileHeaderTitle,
  shouldShowMobileBackButton,
} from '../../lib/mobile-experience';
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
        warm('/api/discover?limit=50');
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

      {/* Mobile & Tablet Native Top App Bar (52px) — distinct from desktop sidebar & marketing navbar */}
      {!isCameraWorkspaceRoute && !isStudioWorkspaceRoute ? (
        <header
          data-testid="mobile-app-header"
          className="lg:hidden sticky top-0 z-40 pt-safe bg-canvas/90 backdrop-blur-md border-b border-hairline/80"
        >
          <div className="h-[52px] px-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {shouldShowMobileBackButton(route.screen) ? (
                <button
                  type="button"
                  onClick={() => {
                    if (window.history.length > 1) {
                      window.history.back();
                    } else {
                      navigate('/home');
                    }
                  }}
                  aria-label="Go back"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full text-ink hover:bg-subtle active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  to={firebaseUser ? '/profile' : '/login'}
                  aria-label={firebaseUser ? 'Open your profile' : 'Sign in'}
                  className="inline-flex items-center justify-center w-9 h-9 ml-1 rounded-full bg-subtle border border-hairline text-xs font-display font-bold text-ink active:scale-95 transition-transform shrink-0 overflow-hidden"
                >
                  {accountBundle?.profile?.avatarUrl ? (
                    <img
                      src={accountBundle.profile.avatarUrl}
                      alt={accountBundle.profile.displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>
                      {(accountBundle?.profile?.displayName ?? firebaseUser?.email ?? 'D')
                        .slice(0, 1)
                        .toUpperCase()}
                    </span>
                  )}
                </Link>
              )}
              <span className="font-display text-base font-bold tracking-tight text-ink truncate">
                {resolveMobileHeaderTitle(route.screen)}
              </span>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {canPrefetchMemberData ? (
                <Link
                  to="/studio/preview"
                  onTouchStart={() => prefetchDestination('/studio/preview')}
                  onFocus={() => prefetchDestination('/studio/preview')}
                  aria-label="Open Creative Studio"
                  data-testid="mobile-header-studio-btn"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full text-ink hover:bg-subtle active:scale-95 transition-transform"
                >
                  <Wand2 className="w-[18px] h-[18px] text-shutter" aria-hidden="true" />
                </Link>
              ) : null}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  isDarkroom
                    ? 'Switch to Warm Studio Light theme'
                    : 'Switch to Darkroom Capture Mode'
                }
                className="inline-flex items-center justify-center w-11 h-11 rounded-full text-muted hover:text-ink hover:bg-subtle active:scale-95 transition-transform cursor-pointer"
              >
                {isDarkroom ? (
                  <Sun className="w-[18px] h-[18px] text-warning" aria-hidden="true" />
                ) : (
                  <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>
      ) : null}

      {/* Mobile Native Bottom Sheet Navigation Drawer */}
      {drawerOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="App navigation sheet"
            data-testid="mobile-bottom-sheet"
            className="mobile-sheet-rise w-full max-h-[82dvh] rounded-t-3xl bg-surface border-t border-hairline flex flex-col shadow-[var(--shadow-overlay)] pb-safe"
          >
            {/* Native Grab Handle */}
            <div className="pt-2.5 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-hairline-strong" aria-hidden="true" />
            </div>

            <div className="px-5 py-2.5 flex items-center justify-between border-b border-hairline">
              <div className="min-w-0">
                <span className="font-display text-base font-bold text-ink block">
                  Studio Menu
                </span>
                {identityLabel ? (
                  <span className="text-xs font-mono text-muted truncate block">
                    {identityLabel}
                  </span>
                ) : null}
              </div>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex items-center justify-center w-11 h-11 rounded-full text-muted hover:text-ink hover:bg-subtle cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Bottom sheet navigation"
              className="flex-1 p-4 space-y-4 overflow-y-auto"
            >
              {/* 2-Column Tactile Native App Tile Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const isActive = route.activeNav === item.id;
                  const showMsgBadge = item.id === 'messages' && totalMessageBadge > 0;
                  const showFeedBadge = item.id === 'feed' && feedUnreadCount > 0;
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      onTouchStart={() => prefetchDestination(item.path)}
                      onFocus={() => prefetchDestination(item.path)}
                      aria-current={isActive ? 'page' : undefined}
                      className={[
                        'min-h-[54px] px-3.5 py-3 rounded-2xl flex items-center gap-3 text-sm font-medium border transition-transform active:scale-[0.98]',
                        isActive
                          ? 'bg-subtle border-hairline-strong text-ink'
                          : 'bg-canvas/70 border-hairline text-ink-secondary hover:text-ink',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0',
                          isActive
                            ? 'bg-shutter/12 text-shutter'
                            : 'bg-subtle text-muted',
                        ].join(' ')}
                      >
                        {NAV_ICONS[item.id]}
                      </span>
                      <span className="truncate flex-1">
                        {item.id === 'studio' ? 'Editor' : item.id === 'gallery' ? 'Gallery' : item.label}
                      </span>
                      {showMsgBadge ? (
                        <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold tabular-nums">
                          {badgeLabel}
                        </span>
                      ) : showFeedBadge ? (
                        <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold tabular-nums">
                          {feedBadgeLabel}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>

              {/* Staff, Safety & Account Controls */}
              <div className="pt-3 border-t border-hairline space-y-1">
                {!isMobileAppExperience() ? (
                  <PWAInstallButton variant="drawer" onAction={() => setDrawerOpen(false)} />
                ) : null}
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/settings/privacy"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-medium text-muted hover:text-ink bg-canvas/50 border border-hairline"
                  >
                    <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">Privacy Center</span>
                  </Link>
                  <Link
                    to="/safety"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-medium text-muted hover:text-ink bg-canvas/50 border border-hairline"
                  >
                    <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">Safety Center</span>
                  </Link>
                </div>

                {isAdmin ? (
                  <Link
                    to="/admin"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-ink bg-subtle/70 border border-hairline"
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0 text-shutter" aria-hidden="true" />
                    <span>Admin Dashboard</span>
                  </Link>
                ) : null}

                {isStaff ? (
                  <Link
                    to="/moderation"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-ink bg-subtle/70 border border-hairline"
                  >
                    <Gavel className="w-4 h-4 shrink-0 text-shutter" aria-hidden="true" />
                    <span>Moderation Console</span>
                  </Link>
                ) : null}

                {firebaseUser ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-medium text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold bg-shutter text-shutter-ink"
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
            ? 'flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0'
            : isCameraWorkspaceRoute
              ? 'flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0 overflow-x-hidden'
              : isStudioWorkspaceRoute
                ? 'flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-10 overflow-x-hidden'
                : isBoothLiveRoute
                  ? 'flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-4 overflow-x-hidden'
                  : 'flex-1 min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-12'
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
                    : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-4 sm:py-7 lg:py-10'
          }
        >
          <IncomingInviteBanner />
          {children}
        </div>
      </main>

      {/* Mobile Native Floating Docked Bottom Tab Bar with Raised Shutter Booth CTA */}
      <nav
        aria-label="Mobile quick navigation"
        data-testid="mobile-floating-dock"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 pb-safe px-3 pb-2 pointer-events-none"
      >
        <div className="pointer-events-auto max-w-md mx-auto h-[58px] rounded-2xl bg-surface/95 backdrop-blur-md border border-hairline shadow-[var(--shadow-overlay)] grid grid-cols-5 items-center px-1">
          {/* Tab 1: Home / Studio */}
          {(() => {
            const homeItem = mobilePrimaryItems.find((i) => i.id === 'home') ?? mobilePrimaryItems[0];
            const discoverItem = mobilePrimaryItems.find((i) => i.id === 'discover') ?? mobilePrimaryItems[1];
            const boothItem = mobilePrimaryItems.find((i) => i.id === 'booth') ?? mobilePrimaryItems[3];
            const msgItem = mobilePrimaryItems.find((i) => i.id === 'messages') ?? mobilePrimaryItems[2];

            const renderStandardTab = (item: (typeof mobilePrimaryItems)[number], shortLabel: string) => {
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
                    'relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-tight transition-colors duration-150 active:scale-95',
                    isActive ? 'text-shutter' : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <span className="relative inline-flex">
                    {NAV_ICONS[item.id]}
                    {showBadge ? (
                      <span
                        aria-label={`${totalMessageBadge} unread`}
                        className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-shutter text-shutter-ink text-[9px] font-mono font-semibold flex items-center justify-center tabular-nums"
                      >
                        {badgeLabel}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate max-w-[60px]">{shortLabel}</span>
                </Link>
              );
            };

            const isBoothActive = route.activeNav === 'booth';

            return (
              <>
                {renderStandardTab(homeItem, 'Studio')}
                {renderStandardTab(discoverItem, 'Discover')}

                {/* Center Raised Shutter CTA */}
                <div className="flex items-center justify-center">
                  <Link
                    to={boothItem.path}
                    onTouchStart={() => prefetchDestination(boothItem.path)}
                    onFocus={() => prefetchDestination(boothItem.path)}
                    aria-label="Open Photobooth"
                    aria-current={isBoothActive ? 'page' : undefined}
                    className={[
                      '-mt-5 w-12 h-12 rounded-full flex items-center justify-center shadow-lg ring-4 ring-canvas transition-transform duration-150 active:scale-95',
                      isBoothActive
                        ? 'bg-shutter-hover text-shutter-ink'
                        : 'bg-shutter text-shutter-ink hover:bg-shutter-hover',
                    ].join(' ')}
                  >
                    <Camera className="w-5 h-5" aria-hidden="true" />
                  </Link>
                </div>

                {renderStandardTab(msgItem, 'Chat')}

                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="More navigation destinations"
                  aria-expanded={drawerOpen}
                  className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-tight text-muted hover:text-ink transition-colors duration-150 active:scale-95 cursor-pointer"
                >
                  <Grid2x2 className="w-4 h-4" aria-hidden="true" />
                  <span>Menu</span>
                </button>
              </>
            );
          })()}
        </div>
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

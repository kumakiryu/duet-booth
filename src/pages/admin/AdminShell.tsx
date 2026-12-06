import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  FileText,
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { Link, useRouter } from '../../router/RouterProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { useAuth } from '../../auth/AuthProvider';
import { useToast } from '../../components/ui/Toast';
import { BrandWordmark } from '../../components/layout/BrandWordmark';
import type { AdminSectionId } from './types';

interface AdminNavItem {
  id: AdminSectionId;
  label: string;
  path: string;
  icon: ReactNode;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/admin',
    icon: <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'users',
    label: 'Users',
    path: '/admin/users',
    icon: <Users className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'staff',
    label: 'Staff & Roles',
    path: '/admin/staff',
    icon: <UserCog className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'moderation',
    label: 'Reports & Moderation',
    path: '/admin/moderation',
    icon: <Gavel className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/admin/analytics',
    icon: <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'health',
    label: 'System Health',
    path: '/admin/health',
    icon: <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'audit',
    label: 'Audit Logs',
    path: '/admin/audit',
    icon: <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />,
  },
];

export const ADMIN_SECTION_TITLES: Record<AdminSectionId, string> = {
  overview: 'Overview',
  users: 'User Management',
  staff: 'Staff & Roles',
  moderation: 'Reports & Moderation',
  analytics: 'Activity & Analytics',
  health: 'System Health',
  audit: 'Audit Logs',
};

interface AdminShellProps {
  section: AdminSectionId;
  children: ReactNode;
}

export function AdminShell({ section, children }: AdminShellProps) {
  const { route, navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const { accountBundle, logout } = useAuth();
  const { pushToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setDrawerOpen(false);
  }, [route.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    closeBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  const adminHandle = accountBundle?.profile?.username
    ? `@${accountBundle.profile.username}`
    : accountBundle?.account.email ?? 'Administrator';

  const handleSignOut = async () => {
    await logout();
    setDrawerOpen(false);
    pushToast({ tone: 'info', title: 'Signed out' });
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-shutter focus:text-shutter-ink text-sm font-medium"
      >
        Skip to admin content
      </a>

      {/* Desktop Admin Sidebar (256px) */}
      <aside
        aria-label="Administrator sidebar"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface border-r border-hairline"
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-hairline">
          <BrandWordmark to="/admin" />
        </div>

        <nav aria-label="Admin sections" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {ADMIN_NAV_ITEMS.map((item) => {
            const isActive = section === item.id;
            return (
              <Link
                key={item.id}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                  isActive
                    ? 'bg-subtle text-ink'
                    : 'text-muted hover:text-ink hover:bg-subtle/60',
                ].join(' ')}
              >
                <span className={isActive ? 'text-shutter' : 'text-muted'}>{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-hairline space-y-1">
          <Link
            to="/moderation"
            className="min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0 text-cobalt" aria-hidden="true" />
            <span className="truncate">Moderation Console</span>
          </Link>

          <Link
            to="/home"
            className="min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Return to DuetBooth</span>
          </Link>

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

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column: Top Bar + Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-surface/95 backdrop-blur-sm border-b border-hairline px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              aria-expanded={drawerOpen}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-lg text-ink hover:bg-subtle transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <Link
                to="/admin"
                className="text-muted hover:text-ink transition-colors whitespace-nowrap shrink-0"
              >
                Admin
              </Link>
              <span className="text-muted" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-ink truncate">
                {ADMIN_SECTION_TITLES[section]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 text-xs text-muted shrink-0">
            <span className="hidden sm:inline font-mono text-ink truncate max-w-[180px]" title={adminHandle}>
              {adminHandle}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-shutter whitespace-nowrap">Administrator</span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDarkroom ? 'Switch to Warm Studio Light theme' : 'Switch to Darkroom Capture Mode'
              }
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
            >
              {isDarkroom ? (
                <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Admin Navigation Drawer */}
        {drawerOpen ? (
          <div
            className="lg:hidden fixed inset-0 z-50 flex bg-black/45"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation menu"
              className="w-72 max-w-[85vw] h-full bg-surface border-r border-hairline flex flex-col shadow-overlay"
            >
              <div className="h-14 px-5 flex items-center justify-between border-b border-hairline">
                <BrandWordmark to="/admin" className="text-lg" />
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close admin navigation"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Mobile admin sections" className="flex-1 p-3 space-y-1 overflow-y-auto">
                <div className="px-3.5 py-2 mb-1 text-xs font-mono text-muted truncate border-b border-hairline">
                  {adminHandle} · Administrator
                </div>

                {ADMIN_NAV_ITEMS.map((item) => {
                  const isActive = section === item.id;
                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      aria-current={isActive ? 'page' : undefined}
                      className={[
                        'min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-subtle text-ink'
                          : 'text-muted hover:text-ink hover:bg-subtle/60',
                      ].join(' ')}
                    >
                      <span className={isActive ? 'text-shutter' : 'text-muted'}>{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <div className="pt-3 mt-3 border-t border-hairline space-y-1">
                  <Link
                    to="/moderation"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0 text-cobalt" aria-hidden="true" />
                    <span>Moderation Console</span>
                  </Link>
                  <Link
                    to="/home"
                    className="min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Return to DuetBooth</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </nav>
            </div>
          </div>
        ) : null}

        {/* Content Viewport */}
        <main id="admin-main-content" className="flex-1 min-w-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export type PrimaryNavId =
  | 'home'
  | 'feed'
  | 'discover'
  | 'connections'
  | 'messages'
  | 'booth'
  | 'studio'
  | 'gallery'
  | 'profile'
  | 'settings';

export type ShellKind = 'landing' | 'auth' | 'app' | 'admin';

export type ScreenId =
  | 'landing'
  | 'public-privacy'
  | 'public-delete-account'
  | 'public-child-safety'
  | 'public-support'
  | 'register'
  | 'login'
  | 'auth-action'
  | 'onboarding'
  | 'home'
  | 'feed'
  | 'discover'
  | 'random-match'
  | 'connections'
  | 'connection-requests'
  | 'connection-session'
  | 'messages'
  | 'photobooth'
  | 'virtual-studio'
  | 'camera-setup'
  | 'photobooth-live'
  | 'photo-editor'
  | 'photo-gallery'
  | 'profile'
  | 'user-profile'
  | 'profile-customize'
  | 'settings'
  | 'privacy-center'
  | 'safety-center'
  | 'moderation'
  | 'admin-overview'
  | 'admin-users'
  | 'admin-staff'
  | 'admin-moderation'
  | 'admin-analytics'
  | 'admin-health'
  | 'admin-audit'
  | 'not-found';

export interface RouteDefinition {
  id: Exclude<ScreenId, 'not-found'>;
  pattern: string;
  title: string;
  shell: ShellKind;
  navId?: PrimaryNavId;
  requiresAuth: boolean;
  phaseTarget: string;
}

export interface RouteMatch {
  screen: ScreenId;
  definition: RouteDefinition | null;
  pathname: string;
  params: Record<string, string>;
  searchParams: URLSearchParams;
  activeNav: PrimaryNavId | null;
  shell: ShellKind;
  title: string;
}

/**
 * Authoritative registry of all approved DuetBooth screens mapped cleanly to
 * their shell and primary navigation.
 */
export const ROUTE_DEFINITIONS: readonly RouteDefinition[] = [
  { id: 'landing', pattern: '/', title: 'DuetBooth — Social Discovery & Digital Photobooth', shell: 'landing', requiresAuth: false, phaseTarget: 'Phase 1' },
  { id: 'public-privacy', pattern: '/privacy', title: 'Privacy Policy — DuetBooth', shell: 'landing', requiresAuth: false, phaseTarget: 'Mobile Release' },
  { id: 'public-delete-account', pattern: '/delete-account', title: 'Account & Data Deletion — DuetBooth', shell: 'landing', requiresAuth: false, phaseTarget: 'Mobile Release' },
  { id: 'public-child-safety', pattern: '/child-safety', title: 'Child Safety Standards — DuetBooth', shell: 'landing', requiresAuth: false, phaseTarget: 'Mobile Release' },
  { id: 'public-support', pattern: '/support', title: 'Support — DuetBooth', shell: 'landing', requiresAuth: false, phaseTarget: 'Mobile Release' },
  { id: 'register', pattern: '/register', title: 'Create Account — DuetBooth', shell: 'auth', requiresAuth: false, phaseTarget: 'Phase 2' },
  { id: 'login', pattern: '/login', title: 'Sign In — DuetBooth', shell: 'auth', requiresAuth: false, phaseTarget: 'Phase 2' },
  { id: 'auth-action', pattern: '/auth/action', title: 'Reset Password — DuetBooth', shell: 'auth', requiresAuth: false, phaseTarget: 'Phase 2' },
  { id: 'auth-action', pattern: '/reset-password', title: 'Reset Password — DuetBooth', shell: 'auth', requiresAuth: false, phaseTarget: 'Phase 2' },
  { id: 'onboarding', pattern: '/onboarding', title: 'Complete Setup — DuetBooth', shell: 'auth', requiresAuth: true, phaseTarget: 'Phase 2' },
  { id: 'home', pattern: '/home', title: 'Home — DuetBooth', shell: 'app', navId: 'home', requiresAuth: true, phaseTarget: 'Phase 2' },
  { id: 'feed', pattern: '/feed', title: 'Activity Feed — DuetBooth', shell: 'app', navId: 'feed', requiresAuth: true, phaseTarget: 'Phase 14' },
  { id: 'discover', pattern: '/discover', title: 'Discover — DuetBooth', shell: 'app', navId: 'discover', requiresAuth: true, phaseTarget: 'Phase 3' },
  { id: 'random-match', pattern: '/match', title: 'Random Match — DuetBooth', shell: 'app', navId: 'discover', requiresAuth: true, phaseTarget: 'Phase 4' },
  { id: 'connections', pattern: '/connections', title: 'Connections — DuetBooth', shell: 'app', navId: 'connections', requiresAuth: true, phaseTarget: 'Phase 3' },
  { id: 'connection-requests', pattern: '/connections/requests', title: 'Connection Requests — DuetBooth', shell: 'app', navId: 'connections', requiresAuth: true, phaseTarget: 'Phase 3' },
  { id: 'connection-session', pattern: '/session/:id', title: 'Connection Session — DuetBooth', shell: 'app', navId: 'connections', requiresAuth: true, phaseTarget: 'Phase 4' },
  { id: 'messages', pattern: '/messages', title: 'Messages — DuetBooth', shell: 'app', navId: 'messages', requiresAuth: true, phaseTarget: 'Phase 11' },
  { id: 'messages', pattern: '/messages/:conversationId', title: 'Messages — DuetBooth', shell: 'app', navId: 'messages', requiresAuth: true, phaseTarget: 'Phase 11' },
  { id: 'photobooth', pattern: '/booth', title: 'Photobooth — DuetBooth', shell: 'app', navId: 'booth', requiresAuth: true, phaseTarget: 'Phase 5' },
  { id: 'virtual-studio', pattern: '/booth/virtual', title: 'Virtual Photo Studio — DuetBooth', shell: 'app', navId: 'booth', requiresAuth: true, phaseTarget: 'Phase 13' },
  { id: 'camera-setup', pattern: '/booth/setup', title: 'Camera Setup — DuetBooth', shell: 'app', navId: 'booth', requiresAuth: true, phaseTarget: 'Phase 5' },
  { id: 'photobooth-live', pattern: '/booth/live', title: 'Live Photobooth — DuetBooth', shell: 'app', navId: 'booth', requiresAuth: true, phaseTarget: 'Phase 5' },
  { id: 'photobooth-live', pattern: '/booth/live/:id', title: 'Live Photobooth — DuetBooth', shell: 'app', navId: 'booth', requiresAuth: true, phaseTarget: 'Phase 5' },
  { id: 'photo-editor', pattern: '/studio/:photoSessionId', title: 'Creative Studio — DuetBooth', shell: 'app', navId: 'studio', requiresAuth: true, phaseTarget: 'Phase 6' },
  { id: 'photo-gallery', pattern: '/gallery', title: 'My Gallery — DuetBooth', shell: 'app', navId: 'gallery', requiresAuth: true, phaseTarget: 'Phase 7' },
  { id: 'profile', pattern: '/profile', title: 'Profile — DuetBooth', shell: 'app', navId: 'profile', requiresAuth: true, phaseTarget: 'Phase 2' },
  { id: 'user-profile', pattern: '/u/:username', title: 'Profile — DuetBooth', shell: 'app', navId: 'discover', requiresAuth: true, phaseTarget: 'Phase 3' },
  { id: 'profile-customize', pattern: '/settings/profile/customize', title: 'Customize Profile — DuetBooth', shell: 'app', navId: 'profile', requiresAuth: true, phaseTarget: 'Phase 12' },
  { id: 'settings', pattern: '/settings', title: 'Settings — DuetBooth', shell: 'app', navId: 'settings', requiresAuth: true, phaseTarget: 'Phase 1 / Phase 2' },
  { id: 'privacy-center', pattern: '/settings/privacy', title: 'Privacy Center — DuetBooth', shell: 'app', navId: 'settings', requiresAuth: true, phaseTarget: 'Phase 2 / Phase 8' },
  { id: 'safety-center', pattern: '/safety', title: 'Report & Safety Center — DuetBooth', shell: 'app', navId: 'settings', requiresAuth: true, phaseTarget: 'Phase 8' },
  { id: 'moderation', pattern: '/moderation', title: 'Moderation Workspace — DuetBooth', shell: 'app', navId: 'settings', requiresAuth: true, phaseTarget: 'Phase 8' },
  { id: 'admin-overview', pattern: '/admin', title: 'Admin Dashboard — DuetBooth', shell: 'admin', requiresAuth: true, phaseTarget: 'Phase 15' },
  { id: 'admin-users', pattern: '/admin/users', title: 'User Management — Admin — DuetBooth', shell: 'admin', requiresAuth: true, phaseTarget: 'Phase 15' },
  { id: 'admin-staff', pattern: '/admin/staff', title: 'Staff & Roles — Admin — DuetBooth', shell: 'admin', requiresAuth: true, phaseTarget: 'Phase 15' },
  { id: 'admin-moderation', pattern: '/admin/moderation', title: 'Reports & Moderation — Admin — DuetBooth', shell: 'admin', requiresAuth: true, phaseTarget: 'Phase 15' },
  { id: 'admin-analytics', pattern: '/admin/analytics', title: 'Analytics — Admin — DuetBooth', shell: 'admin', requiresAuth: true, phaseTarget: 'Phase 15' },
  { id: 'admin-health', pattern: '/admin/health', title: 'System Health — Admin — DuetBooth', shell: 'admin', requiresAuth: true, phaseTarget: 'Phase 15' },
  { id: 'admin-audit', pattern: '/admin/audit', title: 'Audit Logs — Admin — DuetBooth', shell: 'admin', requiresAuth: true, phaseTarget: 'Phase 15' },
];

export interface PrimaryNavItem {
  id: PrimaryNavId;
  label: string;
  path: string;
  mobilePrimary: boolean;
}

/**
 * Approved primary navigation structure including Phase 11 Messaging & Phase 14 Feed.
 * Mobile bottom bar displays 4 primary items + More drawer trigger (5 columns).
 */
export const PRIMARY_NAV_ITEMS: readonly PrimaryNavItem[] = [
  { id: 'home', label: 'Home', path: '/home', mobilePrimary: true },
  { id: 'feed', label: 'Feed', path: '/feed', mobilePrimary: false },
  { id: 'discover', label: 'Discover', path: '/discover', mobilePrimary: true },
  { id: 'connections', label: 'Connections', path: '/connections', mobilePrimary: false },
  { id: 'messages', label: 'Messages', path: '/messages', mobilePrimary: true },
  { id: 'booth', label: 'Photobooth', path: '/booth', mobilePrimary: true },
  { id: 'studio', label: 'Creative Studio', path: '/studio/preview', mobilePrimary: false },
  { id: 'gallery', label: 'My Gallery', path: '/gallery', mobilePrimary: false },
  { id: 'profile', label: 'Profile', path: '/profile', mobilePrimary: false },
  { id: 'settings', label: 'Settings', path: '/settings', mobilePrimary: false },
];

export function normalizePathname(rawPathname: string): string {
  const withoutQuery = rawPathname.split('?')[0].split('#')[0];
  if (!withoutQuery || withoutQuery === '/') return '/';
  const collapsed = withoutQuery.replace(/\/+/g, '/');
  return collapsed.endsWith('/') ? collapsed.slice(0, -1) : collapsed;
}

function matchPattern(pattern: string, pathname: string): Record<string, string> | null {
  const patternParts = normalizePathname(pattern).split('/').filter(Boolean);
  const pathParts = normalizePathname(pathname).split('/').filter(Boolean);

  if (patternParts.length !== pathParts.length) {
    return null;
  }

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const pSegment = patternParts[i];
    const aSegment = pathParts[i];
    if (pSegment.startsWith(':')) {
      const key = pSegment.slice(1);
      try {
        params[key] = decodeURIComponent(aSegment);
      } catch {
        params[key] = aSegment;
      }
    } else if (pSegment !== aSegment) {
      return null;
    }
  }
  return params;
}

export function matchRoute(rawPathname: string, rawSearch = ''): RouteMatch {
  const pathname = normalizePathname(rawPathname);
  const searchParams = new URLSearchParams(rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch);

  for (const definition of ROUTE_DEFINITIONS) {
    const params = matchPattern(definition.pattern, pathname);
    if (params) {
      return {
        screen: definition.id,
        definition,
        pathname,
        params,
        searchParams,
        activeNav: definition.navId ?? null,
        shell: definition.shell,
        title: definition.title,
      };
    }
  }

  return {
    screen: 'not-found',
    definition: null,
    pathname,
    params: {},
    searchParams,
    activeNav: null,
    shell: 'app',
    title: 'Page Not Found — DuetBooth',
  };
}

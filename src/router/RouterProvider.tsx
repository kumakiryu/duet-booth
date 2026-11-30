import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { matchRoute, type RouteMatch } from './routes';

interface RouterContextValue {
  route: RouteMatch;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  goBack: () => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function getCurrentLocation(): { pathname: string; search: string } {
  if (typeof window === 'undefined') {
    return { pathname: '/', search: '' };
  }
  return {
    pathname: window.location.pathname,
    search: window.location.search,
  };
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(getCurrentLocation);

  useEffect(() => {
    const handlePopState = () => {
      setLocation(getCurrentLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const route = useMemo(
    () => matchRoute(location.pathname, location.search),
    [location.pathname, location.search]
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = route.title;
    }
  }, [route.title]);

  const scrollToHashTarget = useCallback((hash: string) => {
    const id = hash.startsWith('#') ? hash.slice(1) : hash;
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const headerEl = document.querySelector('header');
    const headerOffset = headerEl ? Math.ceil(headerEl.getBoundingClientRect().height) : 64;
    const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerOffset);

    window.scrollTo({
      top,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (typeof window === 'undefined') return;

    if (to.startsWith('#')) {
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}${to}`);
      scrollToHashTarget(to);
      return;
    }

    const url = new URL(to, window.location.origin);
    const nextPath = `${url.pathname}${url.search}${url.hash}`;

    if (options?.replace) {
      window.history.replaceState({}, '', nextPath);
    } else {
      window.history.pushState({}, '', nextPath);
    }

    setLocation({ pathname: url.pathname, search: url.search });

    if (url.hash) {
      window.requestAnimationFrame(() => {
        scrollToHashTarget(url.hash);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [scrollToHashTarget]);

  const goBack = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigate('/home');
    }
  }, [navigate]);

  const value = useMemo(
    () => ({ route, navigate, goBack }),
    [route, navigate, goBack]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  replace?: boolean;
}

export function Link({ to, replace, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    event.preventDefault();
    navigate(to, { replace });
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}

const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/ModerationPage-DsdOC-hH.js","assets/vendor-icons-BEWcrFZh.js","assets/rolldown-runtime-B8NLbhFH.js","assets/PageHeader-dn89srtG.js","assets/vendor-react-B-rKNXdk.js","assets/Surface-CryCBXlG.js","assets/Tabs-CAd1w-H6.js","assets/firebase-mF8QDULL.js","assets/vendor-firebase-DizeW23y.js","assets/SessionPage-BZDHC8Yi.js","assets/SessionInviteModal-Z3WhZxlj.js","assets/LiveCameraEffectCanvas-BbTjBiC8.js","assets/layouts-Ckv7kf4E.js","assets/handoff-store-CSMx15Gi.js","assets/gallery-client-CLnj_3Eo.js","assets/catalog-BKiaLmvN.js","assets/StudioPage-Dcdsj3YL.js","assets/MessagesPage-DfOTi8i2.js","assets/messaging-C_psRShQ.js","assets/AuthenticatedMediaImage-DvMmXIR4.js","assets/FeedPage-Cg0dvoSw.js","assets/LandingPage-BVlbHJwx.js","assets/AuthPages-BDvw3neJ.js","assets/AuthShell-C9DiT_Ig.js","assets/validation-C3iBt2mC.js","assets/AuthActionPage-DEIq2H3C.js","assets/HomePage-r1jbIxW9.js","assets/DiscoverPage-BvU2ic5z.js","assets/profile-view-Dk8kZ8Ad.js","assets/RandomMatchPage-CEV30weP.js","assets/ConnectionsPages-Zj2nHw-w.js","assets/PhotoboothPages-ZMFfUWUc.js","assets/GalleryPage-BEguKpQ5.js","assets/SharePhotoModal-B8ilD_EC.js","assets/ProfilePage-S660maVD.js","assets/EditProfileModal-CO22Brz_.js","assets/SettingsPages-D3r_sLoc.js","assets/NotFoundPage-0cm9Sq5F.js","assets/ProfileCustomizePage-DC9ncNRb.js","assets/VirtualStudioPage-CpaJ4y_w.js"])))=>i.map(i=>d[i]);
import { $ as Moon, A as Shield, C as SquarePlus, E as Smartphone, Et as Gavel, F as Settings, Gt as CircleX, H as RefreshCw, Ht as Compass, Jt as Check, Kt as CircleCheck, M as ShieldAlert, N as Share, St as House, Wt as Clock, Xt as Camera, Z as Newspaper, a as Users, at as Menu, b as Sun, dt as Lock, ft as LoaderCircle, gt as Info, i as Video, it as MessageCircle, jt as Flag, l as UserPlus, ln as require_react, lt as LogOut, m as TriangleAlert, n as WifiOff, o as User, qt as ChevronDown, t as X, tn as Ban, u as UserCheck, ut as LogIn, vt as Images, zt as Download } from "./vendor-icons-BEWcrFZh.js";
import { n as require_client, t as require_jsx_runtime } from "./vendor-react-B-rKNXdk.js";
import { _ as signOut, c as getRedirectResult, f as onIdTokenChanged, g as signInWithRedirect, h as signInWithPopup, m as signInWithEmailAndPassword, o as createUserWithEmailAndPassword, p as sendPasswordResetEmail } from "./vendor-firebase-DizeW23y.js";
import { a as resolveApiUrl, i as isSameOriginAuthDomain, n as formatFirebaseAuthError, o as resolveWsUrl, r as googleAuthProvider, t as auth } from "./firebase-mF8QDULL.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// src/router/routes.ts
var import_react = require_react();
var import_client = require_client();
/**
* Authoritative registry of all approved DuetBooth screens mapped cleanly to
* their shell and primary navigation.
*/
var ROUTE_DEFINITIONS = [
	{
		id: "landing",
		pattern: "/",
		title: "DuetBooth — Social Discovery & Digital Photobooth",
		shell: "landing",
		requiresAuth: false,
		phaseTarget: "Phase 1"
	},
	{
		id: "register",
		pattern: "/register",
		title: "Create Account — DuetBooth",
		shell: "auth",
		requiresAuth: false,
		phaseTarget: "Phase 2"
	},
	{
		id: "login",
		pattern: "/login",
		title: "Sign In — DuetBooth",
		shell: "auth",
		requiresAuth: false,
		phaseTarget: "Phase 2"
	},
	{
		id: "auth-action",
		pattern: "/auth/action",
		title: "Reset Password — duet-booth",
		shell: "auth",
		requiresAuth: false,
		phaseTarget: "Phase 2"
	},
	{
		id: "auth-action",
		pattern: "/reset-password",
		title: "Reset Password — duet-booth",
		shell: "auth",
		requiresAuth: false,
		phaseTarget: "Phase 2"
	},
	{
		id: "onboarding",
		pattern: "/onboarding",
		title: "Complete Setup — DuetBooth",
		shell: "auth",
		requiresAuth: true,
		phaseTarget: "Phase 2"
	},
	{
		id: "home",
		pattern: "/home",
		title: "Home — DuetBooth",
		shell: "app",
		navId: "home",
		requiresAuth: true,
		phaseTarget: "Phase 2"
	},
	{
		id: "feed",
		pattern: "/feed",
		title: "Activity Feed — DuetBooth",
		shell: "app",
		navId: "feed",
		requiresAuth: true,
		phaseTarget: "Phase 14"
	},
	{
		id: "discover",
		pattern: "/discover",
		title: "Discover — DuetBooth",
		shell: "app",
		navId: "discover",
		requiresAuth: true,
		phaseTarget: "Phase 3"
	},
	{
		id: "random-match",
		pattern: "/match",
		title: "Random Match — DuetBooth",
		shell: "app",
		navId: "discover",
		requiresAuth: true,
		phaseTarget: "Phase 4"
	},
	{
		id: "connections",
		pattern: "/connections",
		title: "Connections — DuetBooth",
		shell: "app",
		navId: "connections",
		requiresAuth: true,
		phaseTarget: "Phase 3"
	},
	{
		id: "connection-requests",
		pattern: "/connections/requests",
		title: "Connection Requests — DuetBooth",
		shell: "app",
		navId: "connections",
		requiresAuth: true,
		phaseTarget: "Phase 3"
	},
	{
		id: "connection-session",
		pattern: "/session/:id",
		title: "Connection Session — DuetBooth",
		shell: "app",
		navId: "connections",
		requiresAuth: true,
		phaseTarget: "Phase 4"
	},
	{
		id: "messages",
		pattern: "/messages",
		title: "Messages — DuetBooth",
		shell: "app",
		navId: "messages",
		requiresAuth: true,
		phaseTarget: "Phase 11"
	},
	{
		id: "messages",
		pattern: "/messages/:conversationId",
		title: "Messages — DuetBooth",
		shell: "app",
		navId: "messages",
		requiresAuth: true,
		phaseTarget: "Phase 11"
	},
	{
		id: "photobooth",
		pattern: "/booth",
		title: "Photobooth — DuetBooth",
		shell: "app",
		navId: "booth",
		requiresAuth: true,
		phaseTarget: "Phase 5"
	},
	{
		id: "virtual-studio",
		pattern: "/booth/virtual",
		title: "Virtual Photo Studio — DuetBooth",
		shell: "app",
		navId: "booth",
		requiresAuth: true,
		phaseTarget: "Phase 13"
	},
	{
		id: "camera-setup",
		pattern: "/booth/setup",
		title: "Camera Setup — DuetBooth",
		shell: "app",
		navId: "booth",
		requiresAuth: true,
		phaseTarget: "Phase 5"
	},
	{
		id: "photobooth-live",
		pattern: "/booth/live",
		title: "Live Photobooth — DuetBooth",
		shell: "app",
		navId: "booth",
		requiresAuth: true,
		phaseTarget: "Phase 5"
	},
	{
		id: "photobooth-live",
		pattern: "/booth/live/:id",
		title: "Live Photobooth — DuetBooth",
		shell: "app",
		navId: "booth",
		requiresAuth: true,
		phaseTarget: "Phase 5"
	},
	{
		id: "photo-editor",
		pattern: "/studio/:photoSessionId",
		title: "Photo Editor — DuetBooth",
		shell: "app",
		navId: "booth",
		requiresAuth: true,
		phaseTarget: "Phase 6"
	},
	{
		id: "photo-gallery",
		pattern: "/gallery",
		title: "My Gallery — DuetBooth",
		shell: "app",
		navId: "gallery",
		requiresAuth: true,
		phaseTarget: "Phase 7"
	},
	{
		id: "profile",
		pattern: "/profile",
		title: "Profile — DuetBooth",
		shell: "app",
		navId: "profile",
		requiresAuth: true,
		phaseTarget: "Phase 2"
	},
	{
		id: "user-profile",
		pattern: "/u/:username",
		title: "Profile — DuetBooth",
		shell: "app",
		navId: "discover",
		requiresAuth: true,
		phaseTarget: "Phase 3"
	},
	{
		id: "profile-customize",
		pattern: "/settings/profile/customize",
		title: "Customize Profile — DuetBooth",
		shell: "app",
		navId: "profile",
		requiresAuth: true,
		phaseTarget: "Phase 12"
	},
	{
		id: "settings",
		pattern: "/settings",
		title: "Settings — DuetBooth",
		shell: "app",
		navId: "settings",
		requiresAuth: true,
		phaseTarget: "Phase 1 / Phase 2"
	},
	{
		id: "privacy-center",
		pattern: "/settings/privacy",
		title: "Privacy Center — DuetBooth",
		shell: "app",
		navId: "settings",
		requiresAuth: true,
		phaseTarget: "Phase 2 / Phase 8"
	},
	{
		id: "safety-center",
		pattern: "/safety",
		title: "Report & Safety Center — DuetBooth",
		shell: "app",
		navId: "settings",
		requiresAuth: true,
		phaseTarget: "Phase 8"
	},
	{
		id: "moderation",
		pattern: "/moderation",
		title: "Moderation Workspace — DuetBooth",
		shell: "app",
		navId: "settings",
		requiresAuth: true,
		phaseTarget: "Phase 8"
	}
];
/**
* Approved primary navigation structure including Phase 11 Messaging & Phase 14 Feed.
* Mobile bottom bar displays 4 primary items + More drawer trigger (5 columns).
*/
var PRIMARY_NAV_ITEMS = [
	{
		id: "home",
		label: "Home",
		path: "/home",
		mobilePrimary: true
	},
	{
		id: "feed",
		label: "Feed",
		path: "/feed",
		mobilePrimary: false
	},
	{
		id: "discover",
		label: "Discover",
		path: "/discover",
		mobilePrimary: true
	},
	{
		id: "connections",
		label: "Connections",
		path: "/connections",
		mobilePrimary: false
	},
	{
		id: "messages",
		label: "Messages",
		path: "/messages",
		mobilePrimary: true
	},
	{
		id: "booth",
		label: "Photobooth",
		path: "/booth",
		mobilePrimary: true
	},
	{
		id: "gallery",
		label: "My Gallery",
		path: "/gallery",
		mobilePrimary: false
	},
	{
		id: "profile",
		label: "Profile",
		path: "/profile",
		mobilePrimary: false
	},
	{
		id: "settings",
		label: "Settings",
		path: "/settings",
		mobilePrimary: false
	}
];
function normalizePathname(rawPathname) {
	const withoutQuery = rawPathname.split("?")[0].split("#")[0];
	if (!withoutQuery || withoutQuery === "/") return "/";
	const collapsed = withoutQuery.replace(/\/+/g, "/");
	return collapsed.endsWith("/") ? collapsed.slice(0, -1) : collapsed;
}
function matchPattern(pattern, pathname) {
	const patternParts = normalizePathname(pattern).split("/").filter(Boolean);
	const pathParts = normalizePathname(pathname).split("/").filter(Boolean);
	if (patternParts.length !== pathParts.length) return null;
	const params = {};
	for (let i = 0; i < patternParts.length; i += 1) {
		const pSegment = patternParts[i];
		const aSegment = pathParts[i];
		if (pSegment.startsWith(":")) {
			const key = pSegment.slice(1);
			try {
				params[key] = decodeURIComponent(aSegment);
			} catch {
				params[key] = aSegment;
			}
		} else if (pSegment !== aSegment) return null;
	}
	return params;
}
function matchRoute(rawPathname, rawSearch = "") {
	const pathname = normalizePathname(rawPathname);
	const searchParams = new URLSearchParams(rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch);
	for (const definition of ROUTE_DEFINITIONS) {
		const params = matchPattern(definition.pattern, pathname);
		if (params) return {
			screen: definition.id,
			definition,
			pathname,
			params,
			searchParams,
			activeNav: definition.navId ?? null,
			shell: definition.shell,
			title: definition.title
		};
	}
	return {
		screen: "not-found",
		definition: null,
		pathname,
		params: {},
		searchParams,
		activeNav: null,
		shell: "app",
		title: "Page Not Found — DuetBooth"
	};
}
// src/router/RouterProvider.tsx
var import_jsx_runtime = require_jsx_runtime();
var RouterContext = (0, import_react.createContext)(null);
function getCurrentLocation() {
	if (typeof window === "undefined") return {
		pathname: "/",
		search: ""
	};
	return {
		pathname: window.location.pathname,
		search: window.location.search
	};
}
function RouterProvider({ children }) {
	const [location, setLocation] = (0, import_react.useState)(getCurrentLocation);
	(0, import_react.useEffect)(() => {
		const handlePopState = () => {
			setLocation(getCurrentLocation());
		};
		window.addEventListener("popstate", handlePopState);
		return () => window.removeEventListener("popstate", handlePopState);
	}, []);
	const route = (0, import_react.useMemo)(() => matchRoute(location.pathname, location.search), [location.pathname, location.search]);
	(0, import_react.useEffect)(() => {
		if (typeof document !== "undefined") document.title = route.title;
	}, [route.title]);
	const scrollToHashTarget = (0, import_react.useCallback)((hash) => {
		const id = hash.startsWith("#") ? hash.slice(1) : hash;
		if (!id) return;
		const target = document.getElementById(id);
		if (!target) return;
		const prefersReducedMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const headerEl = document.querySelector("header");
		const headerOffset = headerEl ? Math.ceil(headerEl.getBoundingClientRect().height) : 64;
		const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerOffset);
		window.scrollTo({
			top,
			behavior: prefersReducedMotion ? "auto" : "smooth"
		});
	}, []);
	const navigate = (0, import_react.useCallback)((to, options) => {
		if (typeof window === "undefined") return;
		if (to.startsWith("#")) {
			window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}${to}`);
			scrollToHashTarget(to);
			return;
		}
		const url = new URL(to, window.location.origin);
		const nextPath = `${url.pathname}${url.search}${url.hash}`;
		if (options?.replace) window.history.replaceState({}, "", nextPath);
		else window.history.pushState({}, "", nextPath);
		setLocation({
			pathname: url.pathname,
			search: url.search
		});
		if (url.hash) window.requestAnimationFrame(() => {
			scrollToHashTarget(url.hash);
		});
		else window.scrollTo({
			top: 0,
			behavior: "auto"
		});
	}, [scrollToHashTarget]);
	const goBack = (0, import_react.useCallback)(() => {
		if (typeof window === "undefined") return;
		if (window.history.length > 1) window.history.back();
		else navigate("/home");
	}, [navigate]);
	const value = (0, import_react.useMemo)(() => ({
		route,
		navigate,
		goBack
	}), [
		route,
		navigate,
		goBack
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouterContext.Provider, {
		value,
		children
	});
}
function useRouter() {
	const ctx = (0, import_react.useContext)(RouterContext);
	if (!ctx) throw new Error("useRouter must be used inside RouterProvider");
	return ctx;
}
function Link({ to, replace, onClick, children, ...rest }) {
	const { navigate } = useRouter();
	const handleClick = (event) => {
		onClick?.(event);
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || rest.target === "_blank") return;
		event.preventDefault();
		navigate(to, { replace });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
		href: to,
		onClick: handleClick,
		...rest,
		children
	});
}
// src/theme/theme.ts
var THEME_STORAGE_KEY = "duetbooth-theme";
/**
* Resolves the initial DuetBooth theme.
* Warm Studio Light ('light') is the approved default theme unless the user
* has explicitly saved Darkroom Capture Mode ('dark').
*/
function resolveInitialTheme(storage) {
	if (!storage) return "light";
	try {
		return storage.getItem("duetbooth-theme") === "dark" ? "dark" : "light";
	} catch {
		return "light";
	}
}
function persistTheme(mode, storage) {
	if (!storage) return;
	try {
		storage.setItem(THEME_STORAGE_KEY, mode);
	} catch {}
}
function getNextTheme(current) {
	return current === "light" ? "dark" : "light";
}
function getThemeLabel(mode) {
	return mode === "dark" ? "Darkroom Capture Mode" : "Warm Studio Light";
}
// src/theme/ThemeProvider.tsx
var ThemeContext = (0, import_react.createContext)(null);
function applyDocumentTheme(mode) {
	if (typeof document === "undefined") return;
	const root = document.documentElement;
	if (mode === "dark") {
		root.classList.add("dark");
		root.style.colorScheme = "dark";
	} else {
		root.classList.remove("dark");
		root.style.colorScheme = "light";
	}
}
function ThemeProvider({ children }) {
	const [theme, setThemeState] = (0, import_react.useState)(() => resolveInitialTheme(typeof window !== "undefined" ? window.localStorage : null));
	(0, import_react.useEffect)(() => {
		applyDocumentTheme(theme);
		persistTheme(theme, typeof window !== "undefined" ? window.localStorage : null);
	}, [theme]);
	const setTheme = (0, import_react.useCallback)((mode) => {
		setThemeState(mode);
	}, []);
	const toggleTheme = (0, import_react.useCallback)(() => {
		setThemeState((prev) => getNextTheme(prev));
	}, []);
	const value = (0, import_react.useMemo)(() => ({
		theme,
		isDarkroom: theme === "dark",
		setTheme,
		toggleTheme
	}), [
		theme,
		setTheme,
		toggleTheme
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThemeContext.Provider, {
		value,
		children
	});
}
function useTheme() {
	const ctx = (0, import_react.useContext)(ThemeContext);
	if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
	return ctx;
}
// src/lib/resilience.ts
/**
* Shared resilience helpers for transient cold-start wake-ups (Cloud SQL scale-to-zero,
* Cloud Run / Render cold boots) and brief network interruptions.
*
* Strictly retries ONLY transient infrastructure/transport failures—never authentication,
* permission, or validation errors (400/401/403/404/409/422/429).
*/
var RETRYABLE_HTTP_STATUSES = /* @__PURE__ */ new Set([
	408,
	502,
	503,
	504
]);
var RETRYABLE_ERROR_CODES = /* @__PURE__ */ new Set([
	"REQUEST_TIMEOUT",
	"AUTH_SYNC_FAILED",
	"SERVICE_UNAVAILABLE"
]);
function asErrorLike(err) {
	if (!err || typeof err !== "object") return null;
	return err;
}
/**
* Returns true when an account-sync fetch failure is transient (timeout, cold-start 502/503/504,
* or browser network drop) and safe to retry automatically.
*/
function isRetryableSyncError(err) {
	const e = asErrorLike(err);
	if (!e) return false;
	if (e.name === "AbortError") return false;
	const status = typeof e.status === "number" ? e.status : typeof e.statusCode === "number" ? e.statusCode : null;
	if (status !== null) return RETRYABLE_HTTP_STATUSES.has(status);
	if (typeof e.code === "string" && RETRYABLE_ERROR_CODES.has(e.code)) return true;
	if (err instanceof TypeError) return true;
	const msg = typeof e.message === "string" ? e.message : "";
	return /failed to fetch|networkerror|load failed|network request failed/i.test(msg);
}
function defaultSleep(ms) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}
/**
* Executes an async operation with bounded exponential backoff on retryable errors.
*/
async function withRetry(operation, options) {
	const maxAttempts = Math.max(1, Math.floor(options.maxAttempts));
	const sleepFn = options.sleep ?? defaultSleep;
	const maxDelay = options.maxDelayMs ?? Math.max(options.baseDelayMs * 4, 5e3);
	let lastError;
	for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
		if (options.isCancelled?.()) throw lastError ?? /* @__PURE__ */ new Error("Operation cancelled.");
		try {
			return await operation(attempt);
		} catch (err) {
			lastError = err;
			if (!(attempt < maxAttempts) || options.isCancelled?.() || !options.shouldRetry(err, attempt)) throw err;
			const delayMs = Math.min(options.baseDelayMs * Math.pow(2, attempt - 1), maxDelay);
			options.onRetry?.(err, attempt + 1, delayMs);
			await sleepFn(delayMs);
		}
	}
	throw lastError;
}
// src/lib/media-cache.ts
var DEFAULT_MAX_ENTRIES$1 = 120;
var DEFAULT_TTL_MS$1 = 6e5;
var ScopedMediaUrlCache = class {
	constructor(options = {}) {
		this.activeScopeId = null;
		this.entries = /* @__PURE__ */ new Map();
		this.inFlight = /* @__PURE__ */ new Map();
		this.maxEntries = Math.max(4, options.maxEntries ?? DEFAULT_MAX_ENTRIES$1);
		this.ttlMs = Math.max(1e3, options.ttlMs ?? DEFAULT_TTL_MS$1);
		this.createUrl = options.urlOps?.createObjectURL ?? ((blob) => URL.createObjectURL(blob));
		this.revokeUrl = options.urlOps?.revokeObjectURL ?? ((url) => URL.revokeObjectURL(url));
		this.now = options.urlOps?.now ?? (() => Date.now());
	}
	ensureScope(scopeId) {
		if (this.activeScopeId !== scopeId) {
			this.clear();
			this.activeScopeId = scopeId;
		}
	}
	isExpired(entry) {
		return this.now() - entry.createdAtMs >= this.ttlMs;
	}
	evictIfNeeded() {
		while (this.entries.size > this.maxEntries) {
			const oldestKey = this.entries.keys().next().value;
			if (!oldestKey) break;
			const oldest = this.entries.get(oldestKey);
			this.entries.delete(oldestKey);
			if (oldest) this.revokeUrl(oldest.url);
		}
	}
	get(scopeId, assetId) {
		if (!scopeId || !assetId) return null;
		if (this.activeScopeId !== scopeId) return null;
		const existing = this.entries.get(assetId);
		if (!existing) return null;
		if (this.isExpired(existing)) {
			this.entries.delete(assetId);
			this.revokeUrl(existing.url);
			return null;
		}
		this.entries.delete(assetId);
		this.entries.set(assetId, existing);
		return existing.url;
	}
	prime(scopeId, assetId, blob) {
		this.ensureScope(scopeId);
		const prev = this.entries.get(assetId);
		if (prev) {
			this.entries.delete(assetId);
			this.revokeUrl(prev.url);
		}
		const url = this.createUrl(blob);
		this.entries.set(assetId, {
			url,
			createdAtMs: this.now()
		});
		this.evictIfNeeded();
		return url;
	}
	async load(scopeId, assetId, fetcher) {
		this.ensureScope(scopeId);
		const hit = this.get(scopeId, assetId);
		if (hit) return hit;
		const pending = this.inFlight.get(assetId);
		if (pending) return pending;
		const scopeAtStart = scopeId;
		const promise = fetcher().then((blob) => {
			if (this.activeScopeId !== scopeAtStart) throw new Error("Media load aborted because account session changed.");
			return this.prime(scopeAtStart, assetId, blob);
		}).finally(() => {
			if (this.inFlight.get(assetId) === promise) this.inFlight.delete(assetId);
		});
		this.inFlight.set(assetId, promise);
		return promise;
	}
	invalidate(assetId) {
		this.inFlight.delete(assetId);
		const existing = this.entries.get(assetId);
		if (existing) {
			this.entries.delete(assetId);
			this.revokeUrl(existing.url);
		}
	}
	clear() {
		this.inFlight.clear();
		for (const entry of this.entries.values()) this.revokeUrl(entry.url);
		this.entries.clear();
		this.activeScopeId = null;
	}
	size() {
		return this.entries.size;
	}
};
var globalMediaCache = new ScopedMediaUrlCache();
function getCachedMediaUrl(scopeId, assetId) {
	if (!scopeId) return null;
	return globalMediaCache.get(scopeId, assetId);
}
function primeCachedMediaBlob(scopeId, assetId, blob) {
	if (!scopeId || !assetId) return null;
	return globalMediaCache.prime(scopeId, assetId, blob);
}
function loadCachedMediaUrl(scopeId, assetId, fetcher) {
	return globalMediaCache.load(scopeId, assetId, fetcher);
}
function invalidateCachedMediaAsset(assetId) {
	globalMediaCache.invalidate(assetId);
}
function clearMediaCache() {
	globalMediaCache.clear();
}
// src/lib/query-cache.ts
var DEFAULT_MAX_ENTRIES = 80;
var DEFAULT_TTL_MS = 12e4;
var ScopedQueryCache = class {
	constructor(options = {}) {
		this.activeScopeId = null;
		this.entries = /* @__PURE__ */ new Map();
		this.inFlight = /* @__PURE__ */ new Map();
		this.maxEntries = Math.max(8, options.maxEntries ?? DEFAULT_MAX_ENTRIES);
		this.ttlMs = Math.max(1e3, options.ttlMs ?? DEFAULT_TTL_MS);
		this.now = options.now ?? (() => Date.now());
	}
	ensureScope(scopeId) {
		if (this.activeScopeId !== scopeId) {
			this.clear();
			this.activeScopeId = scopeId;
		}
	}
	get(scopeId, key) {
		if (!scopeId || !key || this.activeScopeId !== scopeId) return null;
		const entry = this.entries.get(key);
		if (!entry) return null;
		if (this.now() - entry.storedAtMs >= this.ttlMs) {
			this.entries.delete(key);
			return null;
		}
		this.entries.delete(key);
		this.entries.set(key, entry);
		return entry.data;
	}
	set(scopeId, key, data) {
		if (!scopeId || !key) return;
		this.ensureScope(scopeId);
		this.entries.delete(key);
		this.entries.set(key, {
			data,
			storedAtMs: this.now()
		});
		while (this.entries.size > this.maxEntries) {
			const oldestKey = this.entries.keys().next().value;
			if (!oldestKey) break;
			this.entries.delete(oldestKey);
		}
	}
	async fetch(scopeId, key, fetcher, options) {
		if (!scopeId) return fetcher();
		this.ensureScope(scopeId);
		if (!options?.force) {
			const pending = this.inFlight.get(key);
			if (pending) return pending;
		}
		const scopeAtStart = scopeId;
		const promise = fetcher().then((data) => {
			if (this.activeScopeId === scopeAtStart) this.set(scopeAtStart, key, data);
			return data;
		}).finally(() => {
			if (this.inFlight.get(key) === promise) this.inFlight.delete(key);
		});
		this.inFlight.set(key, promise);
		return promise;
	}
	invalidatePrefix(prefix) {
		for (const key of Array.from(this.entries.keys())) if (key.startsWith(prefix)) this.entries.delete(key);
		for (const key of Array.from(this.inFlight.keys())) if (key.startsWith(prefix)) this.inFlight.delete(key);
	}
	clear() {
		this.entries.clear();
		this.inFlight.clear();
		this.activeScopeId = null;
	}
	size() {
		return this.entries.size;
	}
};
var globalQueryCache = new ScopedQueryCache();
function getCachedQuery(scopeId, key) {
	return globalQueryCache.get(scopeId, key);
}
function fetchCachedQuery(scopeId, key, fetcher, options) {
	return globalQueryCache.fetch(scopeId, key, fetcher, options);
}
function invalidateQueryPrefix(prefix) {
	globalQueryCache.invalidatePrefix(prefix);
}
function clearQueryCache() {
	globalQueryCache.clear();
}
// src/auth/AuthProvider.tsx
var ApiRequestError = class extends Error {
	constructor(status, code, message) {
		super(message);
		this.name = "ApiRequestError";
		this.status = status;
		this.code = code;
	}
};
var BOOTH_MODE_LABELS = {
	classic_two_panel: "Classic 2-Panel",
	vertical_split: "Vertical Split",
	horizontal_split: "Horizontal Split",
	four_frame_strip: "4-Frame Strip",
	polaroid: "Polaroid Frame",
	collage: "Collage Grid",
	minimalist_studio: "Minimalist Studio",
	custom_creative: "Custom Creative"
};
var CONNECTION_INTENT_LABELS = {
	creative_hangout: "Creative Hangout",
	make_friends: "Make New Friends",
	photo_buddies: "Photobooth Buddies",
	shared_hobbies: "Shared Hobbies"
};
var AuthContext = (0, import_react.createContext)(null);
var TOKEN_FETCH_TIMEOUT_MS = 12e3;
var API_FETCH_TIMEOUT_MS = 15e3;
var ACCOUNT_SYNC_TIMEOUT_MS = 25e3;
var ACCOUNT_SYNC_MAX_ATTEMPTS = 3;
var AUTH_INIT_WATCHDOG_MS = 1e4;
var ACCOUNT_BUNDLE_CACHE_KEY = "duetbooth_account_cache_v1";
function readCachedAccountBundle(uid) {
	try {
		const raw = window.sessionStorage.getItem(ACCOUNT_BUNDLE_CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (parsed?.uid !== uid || !parsed.bundle?.account?.id) return null;
		if (typeof parsed.cachedAt === "number" && Date.now() - parsed.cachedAt > 18e5) return null;
		return parsed.bundle;
	} catch {
		return null;
	}
}
function writeCachedAccountBundle(uid, bundle) {
	try {
		window.sessionStorage.setItem(ACCOUNT_BUNDLE_CACHE_KEY, JSON.stringify({
			uid,
			bundle,
			cachedAt: Date.now()
		}));
	} catch {}
}
function clearCachedAccountBundle() {
	try {
		window.sessionStorage.removeItem(ACCOUNT_BUNDLE_CACHE_KEY);
	} catch {}
}
function withTimeout(promise, timeoutMs, errorMessage) {
	return new Promise((resolve, reject) => {
		const timer = window.setTimeout(() => {
			reject(new ApiRequestError(408, "REQUEST_TIMEOUT", errorMessage));
		}, timeoutMs);
		promise.then((value) => {
			window.clearTimeout(timer);
			resolve(value);
		}, (err) => {
			window.clearTimeout(timer);
			reject(err);
		});
	});
}
async function performAuthorizedFetch(user, path, init = {}, options) {
	const headers = new Headers(init.headers);
	if (user) {
		const token = await withTimeout(user.getIdToken(), TOKEN_FETCH_TIMEOUT_MS, "Authentication took too long to verify. Please try again.");
		headers.set("Authorization", `Bearer ${token}`);
	}
	if (init.body && !headers.has("Content-Type") && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
	const controller = new AbortController();
	let timedOut = false;
	const externalSignal = init.signal;
	const onExternalAbort = () => controller.abort();
	if (externalSignal) {
		if (externalSignal.aborted) controller.abort();
		else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
	}
	const timeoutMs = options?.timeoutMs ?? API_FETCH_TIMEOUT_MS;
	const timeoutId = window.setTimeout(() => {
		timedOut = true;
		controller.abort();
	}, timeoutMs);
	let response;
	try {
		response = await fetch(resolveApiUrl(path), {
			...init,
			headers,
			signal: controller.signal
		});
	} catch (err) {
		if (timedOut) throw new ApiRequestError(408, "REQUEST_TIMEOUT", "The server took too long to respond. Please check your connection and try again.");
		throw err;
	} finally {
		window.clearTimeout(timeoutId);
		externalSignal?.removeEventListener("abort", onExternalAbort);
	}
	const text = await response.text();
	let data = null;
	if (text) try {
		data = JSON.parse(text);
	} catch {
		data = null;
	}
	if (!response.ok) {
		const errPayload = data;
		throw new ApiRequestError(response.status, errPayload?.code ?? "REQUEST_FAILED", errPayload?.error ?? `Request failed with status ${response.status}.`);
	}
	return data;
}
function AuthProvider({ children }) {
	const [firebaseUser, setFirebaseUser] = (0, import_react.useState)(null);
	const [accountBundle, setAccountBundle] = (0, import_react.useState)(null);
	const [authLoading, setAuthLoading] = (0, import_react.useState)(true);
	const [syncError, setSyncError] = (0, import_react.useState)(null);
	const [syncStatusMessage, setSyncStatusMessage] = (0, import_react.useState)(null);
	const [tokenRefreshSeq, setTokenRefreshSeq] = (0, import_react.useState)(0);
	const mountedRef = (0, import_react.useRef)(true);
	const firebaseUserRef = (0, import_react.useRef)(null);
	firebaseUserRef.current = firebaseUser;
	const lastAuthUidRef = (0, import_react.useRef)(null);
	const inFlightSyncRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);
	/**
	* Synchronizes the authenticated Firebase user with the backend database.
	* - Deduplicates concurrent sync calls for the same user (e.g. signIn + onIdTokenChanged).
	* - Automatically retries transient cold-start timeouts / 502 / 503 / 504 responses so
	*   scale-to-zero database or server wake-ups recover smoothly without flashing an error.
	*/
	const syncWithBackend = (0, import_react.useCallback)(async (user) => {
		const existing = inFlightSyncRef.current;
		if (existing && existing.uid === user.uid) return existing.promise;
		const runSync = withRetry(() => performAuthorizedFetch(user, "/api/auth/sync", { method: "POST" }, { timeoutMs: ACCOUNT_SYNC_TIMEOUT_MS }), {
			maxAttempts: ACCOUNT_SYNC_MAX_ATTEMPTS,
			baseDelayMs: 1e3,
			maxDelayMs: 3e3,
			shouldRetry: (err) => isRetryableSyncError(err),
			isCancelled: () => !mountedRef.current || auth.currentUser !== null && auth.currentUser.uid !== user.uid,
			onRetry: (_err, nextAttempt) => {
				if (!mountedRef.current) return;
				setSyncStatusMessage(nextAttempt === 2 ? "Waking up the server… retrying sync automatically." : "Still connecting to the server… one more moment.");
			}
		}).then((bundle) => {
			if (mountedRef.current && (!auth.currentUser || auth.currentUser.uid === user.uid)) {
				setAccountBundle(bundle);
				writeCachedAccountBundle(user.uid, bundle);
				setSyncError(null);
				setSyncStatusMessage(null);
			}
			return bundle;
		}).finally(() => {
			if (inFlightSyncRef.current?.promise === runSync) inFlightSyncRef.current = null;
		});
		inFlightSyncRef.current = {
			uid: user.uid,
			promise: runSync
		};
		return runSync;
	}, []);
	(0, import_react.useEffect)(() => {
		let active = true;
		let initialResolved = false;
		const markInitialized = () => {
			initialResolved = true;
			if (active) setAuthLoading(false);
		};
		let pendingRedirect = false;
		if (isSameOriginAuthDomain) try {
			pendingRedirect = window.sessionStorage.getItem("duetbooth_google_redirect_pending") === "1";
		} catch {
			pendingRedirect = false;
		}
		if (pendingRedirect) getRedirectResult(auth).catch((err) => {
			if (!active) return;
			setSyncError(formatFirebaseAuthError(err));
		});
		const watchdogTimer = window.setTimeout(() => {
			if (!active || initialResolved) return;
			const fallbackUser = auth.currentUser;
			setFirebaseUser(fallbackUser);
			if (!fallbackUser) {
				setAccountBundle(null);
				markInitialized();
				return;
			}
			setSyncError("Session took longer than expected to restore. Tap Retry Sync to continue.");
			markInitialized();
		}, AUTH_INIT_WATCHDOG_MS);
		const unsubscribe = onIdTokenChanged(auth, async (user) => {
			window.clearTimeout(watchdogTimer);
			if (!active) return;
			const prevUid = lastAuthUidRef.current;
			const nextUid = user?.uid ?? null;
			const isAccountSwitch = Boolean(prevUid && nextUid && prevUid !== nextUid);
			const isSameUserTokenRefresh = Boolean(prevUid && nextUid && prevUid === nextUid);
			lastAuthUidRef.current = nextUid;
			setFirebaseUser(user);
			if (!user) {
				inFlightSyncRef.current = null;
				clearCachedAccountBundle();
				clearMediaCache();
				clearQueryCache();
				setAccountBundle(null);
				setSyncError(null);
				setSyncStatusMessage(null);
				markInitialized();
				return;
			}
			if (isAccountSwitch) {
				inFlightSyncRef.current = null;
				clearCachedAccountBundle();
				clearMediaCache();
				clearQueryCache();
				setAccountBundle(null);
				setSyncError(null);
				setSyncStatusMessage(null);
			}
			if (isSameUserTokenRefresh) setTokenRefreshSeq((seq) => seq + 1);
			const cachedBundle = !isAccountSwitch ? readCachedAccountBundle(user.uid) : null;
			if (cachedBundle) {
				setAccountBundle(cachedBundle);
				setSyncError(null);
				markInitialized();
			}
			try {
				await syncWithBackend(user);
			} catch (err) {
				if (!active) return;
				setSyncStatusMessage(null);
				if (err instanceof ApiRequestError && (err.status === 401 || err.status === 403)) {
					clearCachedAccountBundle();
					clearMediaCache();
					clearQueryCache();
					setAccountBundle(null);
					setSyncError(err.message);
				} else if (!cachedBundle) {
					const message = err instanceof Error ? err.message : "Unable to synchronize your account with the server.";
					setSyncError(message);
				}
			} finally {
				markInitialized();
			}
		});
		return () => {
			active = false;
			window.clearTimeout(watchdogTimer);
			unsubscribe();
		};
	}, [syncWithBackend]);
	const apiFetch = (0, import_react.useCallback)(async (path, init) => {
		return performAuthorizedFetch(auth.currentUser ?? firebaseUserRef.current, path, init);
	}, []);
	const refreshAccount = (0, import_react.useCallback)(async () => {
		const currentUser = auth.currentUser ?? firebaseUser;
		if (!currentUser) {
			inFlightSyncRef.current = null;
			setAccountBundle(null);
			setSyncError(null);
			setSyncStatusMessage(null);
			return null;
		}
		setSyncError(null);
		try {
			return await syncWithBackend(currentUser);
		} catch (err) {
			setSyncStatusMessage(null);
			const message = err instanceof Error ? err.message : "Unable to synchronize your account with the server.";
			setSyncError(message);
			return null;
		}
	}, [firebaseUser, syncWithBackend]);
	const signInWithGoogle = (0, import_react.useCallback)(async () => {
		try {
			const credential = await signInWithPopup(auth, googleAuthProvider);
			return await syncWithBackend(credential.user);
		} catch (error) {
			if (error instanceof ApiRequestError) throw error;
			const code = error?.code ?? "";
			if (isSameOriginAuthDomain && (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment")) {
				try {
					window.sessionStorage.setItem("duetbooth_google_redirect_pending", "1");
				} catch {}
				try {
					await signInWithRedirect(auth, googleAuthProvider);
					return null;
				} catch (redirectError) {
					throw new Error(formatFirebaseAuthError(redirectError));
				}
			}
			throw new Error(formatFirebaseAuthError(error));
		}
	}, [syncWithBackend]);
	const signInWithEmail = (0, import_react.useCallback)(async (email, password) => {
		try {
			const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
			return await syncWithBackend(credential.user);
		} catch (error) {
			if (error instanceof ApiRequestError) throw error;
			throw new Error(formatFirebaseAuthError(error));
		}
	}, [syncWithBackend]);
	const registerWithEmail = (0, import_react.useCallback)(async (email, password) => {
		try {
			const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
			return await syncWithBackend(credential.user);
		} catch (error) {
			if (error instanceof ApiRequestError) throw error;
			throw new Error(formatFirebaseAuthError(error));
		}
	}, [syncWithBackend]);
	const sendPasswordReset = (0, import_react.useCallback)(async (email) => {
		const trimmed = email.trim();
		try {
			const response = await fetch(resolveApiUrl("/api/auth/password-reset"), {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email: trimmed })
			});
			if (response.status === 429) {
				const body = await response.json().catch(() => ({}));
				throw new Error(body.error || "Too many password reset requests. Please wait a few minutes and try again.");
			}
			if (response.status === 400) {
				const body = await response.json().catch(() => ({}));
				throw new Error(body.error || "Enter a valid email address.");
			}
			if (response.ok) {
				if ((await response.json().catch(() => ({}))).delivery === "custom_branded") return;
			}
		} catch (error) {
			if (error instanceof Error && (error.message.includes("Too many") || error.message.includes("valid email"))) throw error;
		}
		try {
			const actionUrl = typeof window !== "undefined" && window.location?.origin ? `${window.location.origin}/login` : void 0;
			await sendPasswordResetEmail(auth, trimmed, actionUrl ? {
				url: actionUrl,
				handleCodeInApp: false
			} : void 0);
		} catch (error) {
			if ((error?.code ?? "") === "auth/user-not-found") return;
			throw new Error(formatFirebaseAuthError(error));
		}
	}, []);
	const logout = (0, import_react.useCallback)(async () => {
		inFlightSyncRef.current = null;
		lastAuthUidRef.current = null;
		clearCachedAccountBundle();
		clearMediaCache();
		clearQueryCache();
		await signOut(auth);
		setAccountBundle(null);
		setSyncError(null);
		setSyncStatusMessage(null);
	}, []);
	const value = (0, import_react.useMemo)(() => ({
		firebaseUser,
		accountBundle,
		authLoading,
		syncError,
		syncStatusMessage,
		tokenRefreshSeq,
		signInWithGoogle,
		signInWithEmail,
		registerWithEmail,
		sendPasswordReset,
		logout,
		refreshAccount,
		setAccountBundle,
		apiFetch
	}), [
		firebaseUser,
		accountBundle,
		authLoading,
		syncError,
		syncStatusMessage,
		tokenRefreshSeq,
		signInWithGoogle,
		signInWithEmail,
		registerWithEmail,
		sendPasswordReset,
		logout,
		refreshAccount,
		apiFetch
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthContext.Provider, {
		value,
		children
	});
}
function useAuth() {
	const ctx = (0, import_react.useContext)(AuthContext);
	if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
	return ctx;
}
// src/lib/discovery.ts
var VALID_REPORT_CATEGORIES = [
	"harassment",
	"inappropriate_content",
	"underage_concern",
	"impersonation",
	"spam",
	"non_consensual_sharing",
	"privacy_violation",
	"other"
];
var REPORT_CATEGORY_LABELS = {
	harassment: "Harassment or unwanted behavior",
	inappropriate_content: "Inappropriate profile or session content",
	underage_concern: "Underage concern",
	impersonation: "Impersonation or fake identity",
	spam: "Spam or commercial solicitation",
	non_consensual_sharing: "Non-consensual photo sharing",
	privacy_violation: "Privacy violation or unauthorized recording",
	other: "Other safety concern"
};
// src/lib/safety.ts
/**
* Pure deterministic domain logic for DuetBooth Phase 8:
* - Safety reporting validation & duplicate protection rules
* - Account standing & restriction expiry evaluation
* - Role-based moderation access control (RBAC) matrix
* - Moderation action & report status transition validation
* - Security & moderation audit metadata sanitization (zero secrets/PII)
*/
var VALID_REPORT_TARGET_TYPES = [
	"profile",
	"connection",
	"session",
	"shared_media",
	"message",
	"feed_post",
	"post_comment",
	"privacy_violation",
	"other"
];
var REPORT_TARGET_TYPE_LABELS = {
	profile: "Profile",
	connection: "Connection",
	session: "Live Session",
	shared_media: "Shared Media",
	message: "Direct Message",
	feed_post: "Feed Post",
	post_comment: "Post Comment",
	privacy_violation: "Privacy Violation",
	other: "Other"
};
var VALID_REPORT_STATUSES = [
	"open",
	"reviewing",
	"needs_more_review",
	"resolved",
	"dismissed"
];
var REPORT_STATUS_LABELS = {
	open: "Open",
	reviewing: "Under Review",
	needs_more_review: "Additional Review",
	resolved: "Resolved",
	dismissed: "Dismissed"
};
var VALID_MODERATION_ACTION_TYPES = [
	"dismiss_report",
	"mark_reviewed",
	"request_additional_review",
	"warning",
	"restrict_account",
	"suspend_account",
	"disable_account",
	"reinstate_account",
	"restrict_media",
	"restore_media",
	"revoke_share",
	"restrict_post",
	"restore_post",
	"restrict_comment",
	"restore_comment"
];
var MODERATION_ACTION_LABELS = {
	dismiss_report: "Dismiss Report",
	mark_reviewed: "Mark Under Review",
	request_additional_review: "Request Additional Review",
	warning: "Issue Account Warning",
	restrict_account: "Temporarily Restrict Account",
	suspend_account: "Suspend Account",
	disable_account: "Permanently Disable Account",
	reinstate_account: "Reinstate Account",
	restrict_media: "Restrict Reported Media",
	restore_media: "Restore Restricted Media",
	revoke_share: "Revoke Photo Share Access",
	restrict_post: "Restrict Reported Feed Post",
	restore_post: "Restore Restricted Feed Post",
	restrict_comment: "Restrict Reported Comment",
	restore_comment: "Restore Restricted Comment"
};
var CONSEQUENTIAL_MODERATION_ACTIONS = /* @__PURE__ */ new Set([
	"restrict_account",
	"suspend_account",
	"disable_account",
	"restrict_media",
	"revoke_share",
	"restrict_post",
	"restrict_comment"
]);
function isStaffRole(role) {
	return role === "moderator" || role === "admin";
}
// src/components/ui/Toast.tsx
var ToastContext = (0, import_react.createContext)(null);
var TONE_ICONS = {
	info: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
		className: "w-4 h-4 text-cobalt shrink-0 mt-0.5",
		"aria-hidden": "true"
	}),
	success: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
		className: "w-4 h-4 text-consent shrink-0 mt-0.5",
		"aria-hidden": "true"
	}),
	warning: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
		className: "w-4 h-4 text-warning shrink-0 mt-0.5",
		"aria-hidden": "true"
	}),
	error: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, {
		className: "w-4 h-4 text-danger shrink-0 mt-0.5",
		"aria-hidden": "true"
	})
};
function ToastProvider({ children }) {
	const [toasts, setToasts] = (0, import_react.useState)([]);
	const dismissToast = (0, import_react.useCallback)((id) => {
		setToasts((prev) => prev.filter((item) => item.id !== id));
	}, []);
	const pushToast = (0, import_react.useCallback)((toast) => {
		const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
		setToasts((prev) => [...prev.slice(-3), {
			...toast,
			id
		}]);
		window.setTimeout(() => {
			dismissToast(id);
		}, 4500);
	}, [dismissToast]);
	const value = (0, import_react.useMemo)(() => ({
		pushToast,
		dismissToast
	}), [pushToast, dismissToast]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ToastContext.Provider, {
		value,
		children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"aria-live": "polite",
			"aria-label": "Notifications",
			className: "fixed bottom-18 md:bottom-6 right-4 z-50 flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))] pointer-events-none",
			children: toasts.map((toast) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "pointer-events-auto flex items-start gap-3 p-4 rounded-xl bg-surface border border-hairline-strong shadow-overlay",
				children: [
					TONE_ICONS[toast.tone],
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium text-ink",
							children: toast.title
						}), toast.description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted mt-0.5 leading-relaxed",
							children: toast.description
						}) : null]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => dismissToast(toast.id),
						"aria-label": `Dismiss notification: ${toast.title}`,
						className: "inline-flex items-center justify-center w-7 h-7 rounded-md text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						})
					})
				]
			}, toast.id))
		})]
	});
}
function useToast() {
	const ctx = (0, import_react.useContext)(ToastContext);
	if (!ctx) throw new Error("useToast must be used inside ToastProvider");
	return ctx;
}
// src/components/layout/BrandWordmark.tsx
/**
* Single-element geometric wordmark.
* Adheres strictly to Top Bar Contract: never appends subtitles, badges, or dots.
*/
function BrandWordmark({ to = "/", className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to,
		className: [
			"font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0",
			"hover:opacity-85 transition-opacity duration-150",
			className
		].join(" "),
		children: "DuetBooth"
	});
}
// src/lib/signaling-client.ts
var SignalingClient = class {
	constructor(options) {
		this.ws = null;
		this.status = "disconnected";
		this.closedManually = false;
		this.reconnectAttempts = 0;
		this.reconnectTimer = null;
		this.heartbeatTimer = null;
		this.rttMs = null;
		this.joinedSessionId = null;
		this.pendingQueue = [];
		this.visibilityHandler = null;
		this.getToken = options.getToken;
		this.onEvent = options.onEvent;
		this.onStatusChange = options.onStatusChange;
		this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 1e4;
		this.wsUrl = options.wsUrl ?? resolveWsUrl();
	}
	setStatus(next) {
		this.status = next;
		this.onStatusChange?.(next, this.rttMs);
	}
	getStatus() {
		return this.status;
	}
	getRttMs() {
		return this.rttMs;
	}
	setActiveSession(sessionId) {
		this.joinedSessionId = sessionId;
		if (sessionId && this.status === "connected") this.send({
			type: "session:join",
			sessionId
		});
	}
	/**
	* Re-authenticates an active WebSocket connection with a freshly issued ID token
	* without dropping the transport or disrupting an active live session.
	*/
	async reauthenticate() {
		if (this.closedManually || !this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
		try {
			const token = await this.getToken();
			if (!token) {
				if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.close(4001, "NO_TOKEN");
				return false;
			}
			if (this.ws && this.ws.readyState === WebSocket.OPEN) {
				this.ws.send(JSON.stringify({
					type: "auth",
					token
				}));
				return true;
			}
			return false;
		} catch {
			return false;
		}
	}
	connect() {
		this.closedManually = false;
		if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
		this.openSocket();
	}
	openSocket() {
		if (this.closedManually) return;
		this.clearTimers();
		this.setStatus(this.reconnectAttempts > 0 ? "reconnecting" : "connecting");
		let ws;
		try {
			ws = new WebSocket(this.wsUrl);
		} catch {
			this.scheduleReconnect();
			return;
		}
		this.ws = ws;
		ws.onopen = () => {
			if (this.ws !== ws) return;
			this.setStatus("authenticating");
			this.getToken().then((token) => {
				if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) return;
				if (!token) {
					ws.close(4001, "NO_TOKEN");
					return;
				}
				ws.send(JSON.stringify({
					type: "auth",
					token
				}));
			}).catch(() => {
				if (this.ws === ws && ws.readyState === WebSocket.OPEN) ws.close(4001, "TOKEN_ERROR");
			});
		};
		ws.onmessage = (evt) => {
			if (this.ws !== ws || typeof evt.data !== "string") return;
			let parsed;
			try {
				parsed = JSON.parse(evt.data);
			} catch {
				return;
			}
			if (parsed.type === "auth:ok") {
				const wasConnected = this.status === "connected";
				this.reconnectAttempts = 0;
				if (!wasConnected) {
					this.setStatus("connected");
					this.startHeartbeat();
					if (this.joinedSessionId) this.sendRaw({
						type: "session:join",
						sessionId: this.joinedSessionId
					});
				}
				this.flushQueue();
			} else if (parsed.type === "pong") {
				if (typeof parsed.clientTime === "number") {
					this.rttMs = Math.max(0, Math.round(Date.now() - parsed.clientTime));
					this.onStatusChange?.(this.status, this.rttMs);
				}
			}
			this.onEvent?.(parsed);
		};
		ws.onclose = (evt) => {
			if (this.ws !== ws) return;
			this.ws = null;
			this.clearHeartbeat();
			if (this.closedManually || evt.code === 4001 || evt.code === 4003 || evt.code === 4009) {
				this.setStatus("closed");
				return;
			}
			this.scheduleReconnect();
		};
		ws.onerror = () => {};
	}
	startHeartbeat() {
		this.clearHeartbeat();
		this.heartbeatTimer = window.setInterval(() => {
			if (this.ws && this.ws.readyState === WebSocket.OPEN && this.status === "connected") this.sendRaw({
				type: "ping",
				clientTime: Date.now()
			});
		}, this.heartbeatIntervalMs);
		if (typeof document !== "undefined" && !this.visibilityHandler) {
			this.visibilityHandler = () => {
				if (document.visibilityState === "visible" && this.ws && this.ws.readyState === WebSocket.OPEN && this.status === "connected") this.sendRaw({
					type: "ping",
					clientTime: Date.now()
				});
			};
			document.addEventListener("visibilitychange", this.visibilityHandler);
		}
	}
	clearHeartbeat() {
		if (this.heartbeatTimer !== null) {
			window.clearInterval(this.heartbeatTimer);
			this.heartbeatTimer = null;
		}
		if (typeof document !== "undefined" && this.visibilityHandler) {
			document.removeEventListener("visibilitychange", this.visibilityHandler);
			this.visibilityHandler = null;
		}
	}
	clearTimers() {
		this.clearHeartbeat();
		if (this.reconnectTimer !== null) {
			window.clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
	}
	scheduleReconnect() {
		if (this.closedManually) return;
		this.reconnectAttempts += 1;
		const delayMs = Math.min(5e3, 500 * Math.pow(2, Math.min(4, this.reconnectAttempts - 1)));
		this.setStatus("reconnecting");
		this.reconnectTimer = window.setTimeout(() => {
			this.reconnectTimer = null;
			this.openSocket();
		}, delayMs);
	}
	sendRaw(payload) {
		if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(payload));
	}
	flushQueue() {
		while (this.pendingQueue.length > 0 && this.status === "connected") {
			const next = this.pendingQueue.shift();
			if (next) this.sendRaw(next);
		}
	}
	send(payload) {
		if (this.status === "connected" && this.ws && this.ws.readyState === WebSocket.OPEN) {
			this.sendRaw(payload);
			return true;
		}
		if (!this.closedManually && this.pendingQueue.length < 32) this.pendingQueue.push(payload);
		return false;
	}
	disconnect() {
		this.closedManually = true;
		this.joinedSessionId = null;
		this.pendingQueue = [];
		this.clearTimers();
		if (this.ws) {
			try {
				this.ws.close(1e3, "CLIENT_DISCONNECT");
			} catch {}
			this.ws = null;
		}
		this.setStatus("closed");
	}
};
// src/components/session/SignalingProvider.tsx
var SignalingContext = (0, import_react.createContext)(null);
function SignalingProvider({ children }) {
	const { firebaseUser, accountBundle, tokenRefreshSeq } = useAuth();
	const [status, setStatus] = (0, import_react.useState)("disconnected");
	const [rttMs, setRttMs] = (0, import_react.useState)(null);
	const clientRef = (0, import_react.useRef)(null);
	const listenersRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const activeSessionRef = (0, import_react.useRef)(null);
	const firebaseUserRef = (0, import_react.useRef)(firebaseUser);
	firebaseUserRef.current = firebaseUser;
	const authUid = firebaseUser?.uid ?? null;
	const isEligible = Boolean(authUid && accountBundle && accountBundle.account.ageVerified18Plus && accountBundle.account.onboardingCompleted && accountBundle.account.accountStatus === "active");
	(0, import_react.useEffect)(() => {
		if (!isEligible || !authUid) {
			activeSessionRef.current = null;
			if (clientRef.current) {
				clientRef.current.disconnect();
				clientRef.current = null;
			}
			setStatus("disconnected");
			setRttMs(null);
			return;
		}
		const client = new SignalingClient({
			getToken: async () => {
				const user = auth.currentUser ?? firebaseUserRef.current;
				if (!user || user.uid !== authUid) return null;
				return user.getIdToken();
			},
			onStatusChange: (nextStatus, nextRtt) => {
				setStatus(nextStatus);
				setRttMs(nextRtt);
			},
			onEvent: (event) => {
				for (const listener of listenersRef.current) try {
					listener(event);
				} catch (err) {
					console.error("Signaling event subscriber error:", err);
				}
			}
		});
		clientRef.current = client;
		if (activeSessionRef.current) client.setActiveSession(activeSessionRef.current);
		client.connect();
		return () => {
			activeSessionRef.current = null;
			client.disconnect();
			if (clientRef.current === client) clientRef.current = null;
		};
	}, [isEligible, authUid]);
	(0, import_react.useEffect)(() => {
		if (tokenRefreshSeq === 0 || !isEligible || !clientRef.current) return;
		clientRef.current.reauthenticate();
	}, [tokenRefreshSeq, isEligible]);
	const send = (0, import_react.useCallback)((payload) => {
		return clientRef.current ? clientRef.current.send(payload) : false;
	}, []);
	const setActiveSession = (0, import_react.useCallback)((sessionId) => {
		activeSessionRef.current = sessionId;
		clientRef.current?.setActiveSession(sessionId);
	}, []);
	const subscribe = (0, import_react.useCallback)((listener) => {
		listenersRef.current.add(listener);
		return () => {
			listenersRef.current.delete(listener);
		};
	}, []);
	const reconnect = (0, import_react.useCallback)(() => {
		clientRef.current?.connect();
	}, []);
	const value = (0, import_react.useMemo)(() => ({
		status,
		rttMs,
		send,
		setActiveSession,
		subscribe,
		reconnect
	}), [
		status,
		rttMs,
		send,
		setActiveSession,
		subscribe,
		reconnect
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalingContext.Provider, {
		value,
		children
	});
}
function useSignaling() {
	const ctx = (0, import_react.useContext)(SignalingContext);
	if (!ctx) throw new Error("useSignaling must be used inside SignalingProvider");
	return ctx;
}
// src/components/ui/Button.tsx
var VARIANT_CLASSES = {
	primary: "bg-shutter text-shutter-ink hover:bg-shutter-hover border border-transparent shadow-xs",
	secondary: "bg-surface text-ink hover:bg-surface-hover border border-hairline-strong",
	ghost: "bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink border border-transparent",
	destructive: "bg-danger text-white hover:opacity-90 border border-transparent"
};
var SIZE_CLASSES = {
	sm: "min-h-9 px-3.5 py-1.5 text-xs gap-1.5 rounded-lg",
	md: "min-h-10 px-4 py-2 text-sm gap-2 rounded-lg",
	lg: "min-h-11 px-5 py-2.5 text-sm gap-2 rounded-xl"
};
var Button = (0, import_react.forwardRef)(function Button({ variant = "primary", size = "md", loading = false, icon, disabled, className = "", type = "button", children, ...rest }, ref) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		ref,
		type,
		disabled: disabled || loading,
		className: [
			"inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0",
			"transition-colors duration-150 cursor-pointer",
			"disabled:opacity-50 disabled:cursor-not-allowed",
			VARIANT_CLASSES[variant],
			SIZE_CLASSES[size],
			className
		].join(" "),
		...rest,
		children: [loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
			className: "w-4 h-4 animate-spin shrink-0",
			"aria-hidden": "true"
		}) : icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "shrink-0",
			"aria-hidden": "true",
			children: icon
		}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children })]
	});
});
// src/components/ui/Modal.tsx
var FOCUSABLE_SELECTOR = "a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex=\"-1\"])";
var activeModalScrollLocks = 0;
var savedBodyOverflow = null;
function acquireBodyScrollLock() {
	if (activeModalScrollLocks === 0) {
		savedBodyOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
	}
	activeModalScrollLocks += 1;
}
function releaseBodyScrollLock() {
	activeModalScrollLocks = Math.max(0, activeModalScrollLocks - 1);
	if (activeModalScrollLocks === 0) {
		document.body.style.overflow = savedBodyOverflow ?? "";
		savedBodyOverflow = null;
	}
}
function Modal({ open, onClose, title, description, children, footer }) {
	const titleId = (0, import_react.useId)();
	const descriptionId = (0, import_react.useId)();
	const dialogRef = (0, import_react.useRef)(null);
	const closeButtonRef = (0, import_react.useRef)(null);
	const onCloseRef = (0, import_react.useRef)(onClose);
	onCloseRef.current = onClose;
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const previousFocus = document.activeElement;
		if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
			const firstInput = dialogRef.current.querySelector("textarea:not([disabled]), input:not([disabled]):not([type=\"hidden\"]), select:not([disabled])");
			if (firstInput && firstInput.offsetParent !== null) firstInput.focus();
			else closeButtonRef.current?.focus();
		}
		const handleKeyDown = (event) => {
			if (event.key === "Escape") {
				event.preventDefault();
				onCloseRef.current();
				return;
			}
			if (event.key === "Tab" && dialogRef.current) {
				const focusables = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => el.offsetParent !== null);
				if (focusables.length === 0) return;
				const first = focusables[0];
				const last = focusables[focusables.length - 1];
				if (event.shiftKey) {
					if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
						event.preventDefault();
						last.focus();
					}
				} else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
					event.preventDefault();
					first.focus();
				}
			}
		};
		document.addEventListener("keydown", handleKeyDown);
		acquireBodyScrollLock();
		return () => {
			document.removeEventListener("keydown", handleKeyDown);
			releaseBodyScrollLock();
			if (previousFocus && document.contains(previousFocus)) previousFocus.focus?.();
		};
	}, [open]);
	if (!open) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]",
		role: "presentation",
		onMouseDown: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			ref: dialogRef,
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": titleId,
			"aria-describedby": description ? descriptionId : void 0,
			className: "w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-surface border border-hairline shadow-overlay overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: titleId,
							className: "text-lg font-semibold text-ink tracking-tight",
							children: title
						}), description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							id: descriptionId,
							className: "text-sm text-muted mt-1 leading-relaxed",
							children: description
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						ref: closeButtonRef,
						type: "button",
						onClick: onClose,
						"aria-label": `Close ${title}`,
						className: "inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-6 py-5 text-sm text-ink-secondary leading-relaxed overflow-y-auto",
					children
				}),
				footer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center justify-end gap-3 px-6 py-4 bg-subtle/60 border-t border-hairline shrink-0",
					children: footer
				}) : null
			]
		})
	});
}
// src/components/ui/Select.tsx
var Select = (0, import_react.forwardRef)(function Select({ label, options, helperText, id, className = "", ...rest }, ref) {
	const generatedId = (0, import_react.useId)();
	const selectId = id ?? generatedId;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-1.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				htmlFor: selectId,
				className: "text-sm font-medium text-ink",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					ref,
					id: selectId,
					className: [
						"w-full min-h-11 appearance-none pl-3.5 pr-10 py-2.5 text-sm rounded-lg",
						"bg-surface text-ink border border-hairline-strong",
						"hover:border-muted focus:border-cobalt transition-colors duration-150",
						"disabled:opacity-60 disabled:cursor-not-allowed",
						className
					].join(" "),
					...rest,
					children: options.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: opt.value,
						disabled: opt.disabled,
						children: opt.label
					}, opt.value))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
					className: "w-4 h-4 text-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2",
					"aria-hidden": "true"
				})]
			}),
			helperText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted",
				children: helperText
			}) : null
		]
	});
});
// src/components/ui/Input.tsx
var Input = (0, import_react.forwardRef)(function Input({ label, helperText, error, id, className = "", ...rest }, ref) {
	const generatedId = (0, import_react.useId)();
	const inputId = id ?? generatedId;
	const descId = error || helperText ? `${inputId}-desc` : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-1.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				htmlFor: inputId,
				className: "text-sm font-medium text-ink",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref,
				id: inputId,
				"aria-invalid": error ? "true" : void 0,
				"aria-describedby": descId,
				className: [
					"w-full min-h-11 px-3.5 py-2.5 text-sm rounded-lg",
					"bg-surface text-ink placeholder:text-muted",
					"border transition-colors duration-150",
					error ? "border-danger focus:border-danger" : "border-hairline-strong hover:border-muted focus:border-cobalt",
					"disabled:opacity-60 disabled:cursor-not-allowed",
					className
				].join(" "),
				...rest
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				id: descId,
				role: "alert",
				className: "text-xs text-danger",
				children: error
			}) : helperText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				id: descId,
				className: "text-xs text-muted",
				children: helperText
			}) : null
		]
	});
});
var Textarea = (0, import_react.forwardRef)(function Textarea({ label, helperText, error, id, className = "", ...rest }, ref) {
	const generatedId = (0, import_react.useId)();
	const textareaId = id ?? generatedId;
	const descId = error || helperText ? `${textareaId}-desc` : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-1.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				htmlFor: textareaId,
				className: "text-sm font-medium text-ink",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				ref,
				id: textareaId,
				"aria-invalid": error ? "true" : void 0,
				"aria-describedby": descId,
				className: [
					"w-full min-h-24 px-3.5 py-2.5 text-sm rounded-lg resize-y",
					"bg-surface text-ink placeholder:text-muted",
					"border transition-colors duration-150",
					error ? "border-danger focus:border-danger" : "border-hairline-strong hover:border-muted focus:border-cobalt",
					"disabled:opacity-60 disabled:cursor-not-allowed",
					className
				].join(" "),
				...rest
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				id: descId,
				role: "alert",
				className: "text-xs text-danger",
				children: error
			}) : helperText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				id: descId,
				className: "text-xs text-muted",
				children: helperText
			}) : null
		]
	});
});
// src/components/ui/Switch.tsx
function Switch({ label, description, checked, onChange, disabled = false }) {
	const id = (0, import_react.useId)();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-start justify-between gap-4 py-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				htmlFor: id,
				className: "text-sm font-medium text-ink block cursor-pointer",
				children: label
			}), description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted mt-0.5 leading-relaxed",
				children: description
			}) : null]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			id,
			type: "button",
			role: "switch",
			"aria-checked": checked,
			disabled,
			onClick: () => onChange(!checked),
			className: [
				"relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer",
				"disabled:opacity-50 disabled:cursor-not-allowed",
				checked ? "bg-shutter border-shutter" : "bg-subtle border-hairline-strong"
			].join(" "),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "sr-only",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: ["pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150", checked ? "translate-x-5" : "translate-x-1"].join(" ") })]
		})]
	});
}
// src/components/ui/Alert.tsx
var TONE_STYLES = {
	info: {
		container: "bg-cobalt-tint border-hairline text-ink",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
			className: "w-4 h-4 text-cobalt shrink-0 mt-0.5",
			"aria-hidden": "true"
		}),
		label: "Notice"
	},
	success: {
		container: "bg-consent-tint border-hairline text-ink",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
			className: "w-4 h-4 text-consent shrink-0 mt-0.5",
			"aria-hidden": "true"
		}),
		label: "Confirmed"
	},
	warning: {
		container: "bg-warning-tint border-hairline text-ink",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
			className: "w-4 h-4 text-warning shrink-0 mt-0.5",
			"aria-hidden": "true"
		}),
		label: "Important"
	},
	danger: {
		container: "bg-danger-tint border-hairline text-ink",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
			className: "w-4 h-4 text-danger shrink-0 mt-0.5",
			"aria-hidden": "true"
		}),
		label: "Restricted"
	}
};
/**
* Semantic inline callout using subtle all-around hairline borders and paired
* icon + text hierarchy (no thick left accent stripes, no hue-only signaling).
*/
function Alert({ tone = "info", title, children, className = "" }) {
	const style = TONE_STYLES[tone];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: tone === "danger" || tone === "warning" ? "alert" : "note",
		className: [
			"flex items-start gap-3 p-4 rounded-xl border",
			style.container,
			className
		].join(" "),
		children: [style.icon, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0 flex-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold text-ink",
				children: title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-sm text-ink-secondary mt-1 leading-relaxed",
				children
			})]
		})]
	});
}
// src/components/social/ProfileDetailModal.tsx
function ProfileAvatar({ displayName, avatarUrl, size = "md" }) {
	const sizeClass = size === "lg" ? "w-16 h-16 rounded-2xl text-lg" : size === "sm" ? "w-10 h-10 rounded-xl text-xs" : "w-12 h-12 rounded-xl text-sm";
	const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
	if (avatarUrl && avatarUrl.startsWith("https://")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: avatarUrl,
		alt: displayName,
		className: `${sizeClass} object-cover border border-hairline shrink-0`
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": "true",
		className: `${sizeClass} bg-subtle border border-hairline flex items-center justify-center font-display font-semibold text-ink shrink-0`,
		children: initials || "DB"
	});
}
function formatAvailabilityLabel(status) {
	switch (status) {
		case "online": return "Online";
		case "in_booth": return "In Photobooth";
		case "away": return "Away";
		case "offline": return "Offline";
		default: return null;
	}
}
function SendRequestModal({ open, targetUsername, targetDisplayName, onClose, onCompleted }) {
	const { apiFetch } = useAuth();
	const { pushToast } = useToast();
	const [note, setNote] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (open) {
			setNote("");
			setError("");
		}
	}, [open, targetUsername]);
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!targetUsername) return;
		setError("");
		setSubmitting(true);
		try {
			const res = await apiFetch("/api/connection-requests", {
				method: "POST",
				body: JSON.stringify({
					targetUsername,
					note: note.trim()
				})
			});
			pushToast({
				tone: "success",
				title: res.outcome === "mutual_connected" ? `Connected with ${targetDisplayName}` : `Request sent to @${targetUsername}`,
				description: res.outcome === "mutual_connected" ? "They had already requested to connect with you — your mutual connection is now active." : "They will see your intro note in their Connection Requests queue."
			});
			onCompleted(res.outcome);
			onClose();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to send connection request.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: () => {
			if (!submitting) onClose();
		},
		title: `Connect with ${targetDisplayName}`,
		description: `Send a mutual connection request to @${targetUsername ?? ""}. Connections are established only when accepted by both people.`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
					label: "Short intro note (optional)",
					placeholder: "Say hello or mention a shared interest...",
					maxLength: 200,
					value: note,
					onChange: (e) => setNote(e.target.value),
					disabled: submitting,
					helperText: `${note.trim().length} / 200 characters · Expires automatically after 14 days if unanswered.`
				}),
				error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Could not send request",
					children: error
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						disabled: submitting,
						onClick: onClose,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "primary",
						loading: submitting,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }),
						children: "Send Request"
					})]
				})
			]
		})
	});
}
function BlockUserModal({ open, targetUsername, targetDisplayName, onClose, onBlocked }) {
	const { apiFetch } = useAuth();
	const { pushToast } = useToast();
	const [reason, setReason] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (open) {
			setReason("");
			setError("");
		}
	}, [open, targetUsername]);
	const handleConfirm = async (e) => {
		e.preventDefault();
		if (!targetUsername) return;
		setError("");
		setSubmitting(true);
		try {
			await apiFetch("/api/blocks", {
				method: "POST",
				body: JSON.stringify({
					targetUsername,
					reason: reason.trim() || void 0
				})
			});
			pushToast({
				tone: "info",
				title: `Blocked @${targetUsername}`,
				description: "Any existing connection or pending requests have been removed, and you are mutually hidden."
			});
			onBlocked();
			onClose();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to block account right now.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: () => {
			if (!submitting) onClose();
		},
		title: `Block ${targetDisplayName}?`,
		description: `Blocking @${targetUsername ?? ""} immediately severs any connection, cancels pending requests, and hides both profiles from each other.`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleConfirm,
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
					label: "Private note (optional)",
					placeholder: "Optional note for your Privacy Center block list...",
					maxLength: 240,
					value: reason,
					onChange: (e) => setReason(e.target.value),
					disabled: submitting,
					helperText: "Only visible to you in Privacy Center."
				}),
				error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Block failed",
					children: error
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						disabled: submitting,
						onClick: onClose,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "destructive",
						loading: submitting,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-4 h-4" }),
						children: "Confirm Block"
					})]
				})
			]
		})
	});
}
function ReportUserModal({ open, targetUsername, targetDisplayName, targetType = "profile", sessionId = null, photoId = null, shareId = null, conversationId = null, messageId = null, postId = null, commentId = null, onClose, onSubmitted }) {
	const { apiFetch } = useAuth();
	const { pushToast } = useToast();
	const [category, setCategory] = (0, import_react.useState)(targetType === "shared_media" ? "non_consensual_sharing" : "harassment");
	const [details, setDetails] = (0, import_react.useState)("");
	const [alsoBlock, setAlsoBlock] = (0, import_react.useState)(true);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (open) {
			setCategory(targetType === "shared_media" ? "non_consensual_sharing" : "harassment");
			setDetails("");
			setAlsoBlock(true);
			setError("");
		}
	}, [
		open,
		targetUsername,
		targetType
	]);
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!targetUsername) return;
		setError("");
		setSubmitting(true);
		try {
			await apiFetch("/api/reports", {
				method: "POST",
				body: JSON.stringify({
					targetUsername,
					targetType,
					category,
					details: details.trim(),
					alsoBlock,
					sessionId: sessionId || void 0,
					photoId: photoId || void 0,
					shareId: shareId || void 0,
					conversationId: conversationId || void 0,
					messageId: messageId || void 0,
					postId: postId || void 0,
					commentId: commentId || void 0
				})
			});
			pushToast({
				tone: "success",
				title: "Safety report submitted",
				description: alsoBlock ? `Report logged for review and @${targetUsername} has been blocked.` : "Your confidential report has been queued for trust and safety review."
			});
			onSubmitted(alsoBlock);
			onClose();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to submit report right now.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: () => {
			if (!submitting) onClose();
		},
		title: `Report ${targetDisplayName}`,
		description: `Submit a confidential safety report regarding @${targetUsername ?? ""}.`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-4",
			children: [
				sessionId || photoId || shareId || conversationId || messageId || postId || commentId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "info",
					title: "Evidence reference attached",
					children: sessionId ? "This report automatically includes a server-verified reference to your active session." : commentId ? "This report automatically includes a server-verified reference to this comment so moderators can review and restrict it if needed." : postId ? "This report automatically includes a server-verified reference to this feed post so moderators can review and restrict it if needed." : conversationId || messageId ? "This report automatically includes a server-verified reference to this conversation so moderators can review the reported message." : "This report automatically includes a server-verified reference to this shared photo so moderators can review and revoke access if needed."
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
					label: "Report category",
					value: category,
					disabled: submitting,
					onChange: (e) => setCategory(e.target.value),
					options: VALID_REPORT_CATEGORIES.map((cat) => ({
						value: cat,
						label: REPORT_CATEGORY_LABELS[cat]
					}))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
					label: "Additional context (optional)",
					placeholder: "Describe what happened so our safety team can review...",
					maxLength: 1e3,
					value: details,
					onChange: (e) => setDetails(e.target.value),
					disabled: submitting,
					helperText: `${details.trim().length} / 1000 characters`
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
					label: `Also block @${targetUsername ?? "this account"}`,
					description: "Immediately hides both profiles, removes any connection, terminates live sessions, and revokes shared photo access.",
					checked: alsoBlock,
					disabled: submitting,
					onChange: setAlsoBlock
				}),
				error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Could not submit report",
					children: error
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						disabled: submitting,
						onClick: onClose,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "destructive",
						loading: submitting,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-4 h-4" }),
						children: "Submit Report"
					})]
				})
			]
		})
	});
}
// src/components/session/IncomingInviteBanner.tsx
function computeSecondsLeft(expiresAt, nowMs) {
	const exp = new Date(expiresAt).getTime();
	if (Number.isNaN(exp)) return 0;
	return Math.max(0, Math.ceil((exp - nowMs) / 1e3));
}
function IncomingInviteBanner() {
	const { firebaseUser, accountBundle, apiFetch } = useAuth();
	const { route, navigate } = useRouter();
	const { pushToast } = useToast();
	const { subscribe } = useSignaling();
	const [invitations, setInvitations] = (0, import_react.useState)([]);
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const [busySessionId, setBusySessionId] = (0, import_react.useState)(null);
	const isEligible = Boolean(firebaseUser && accountBundle && accountBundle.account.ageVerified18Plus && accountBundle.account.onboardingCompleted && accountBundle.account.accountStatus === "active");
	const fetchIncoming = (0, import_react.useCallback)(async () => {
		if (!isEligible) {
			setInvitations([]);
			return;
		}
		try {
			const overview = await apiFetch("/api/sessions");
			setInvitations(overview.incomingInvitations);
		} catch {}
	}, [apiFetch, isEligible]);
	(0, import_react.useEffect)(() => {
		fetchIncoming();
	}, [fetchIncoming]);
	(0, import_react.useEffect)(() => {
		if (!isEligible) return;
		return subscribe((event) => {
			if (event.type === "invitation:received") {
				fetchIncoming();
				pushToast({
					tone: "info",
					title: `Session invite from ${event.fromProfile.displayName}`,
					description: event.note || "Accept within 60 seconds to enter the preparation screen."
				});
			} else if (event.type === "session:terminated") setInvitations((prev) => prev.filter((inv) => inv.sessionId !== event.sessionId));
			else if (event.type === "session:state") setInvitations((prev) => prev.filter((inv) => inv.sessionId !== event.session.sessionId));
		});
	}, [
		isEligible,
		subscribe,
		fetchIncoming,
		pushToast
	]);
	(0, import_react.useEffect)(() => {
		if (invitations.length === 0) return;
		const timer = window.setInterval(() => {
			const current = Date.now();
			setNowMs(current);
			setInvitations((prev) => prev.filter((inv) => computeSecondsLeft(inv.expiresAt, current) > 0));
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [invitations.length]);
	const activeInvite = invitations.find((inv) => {
		if (route.screen === "connection-session" && route.params.id === inv.sessionId) return false;
		return computeSecondsLeft(inv.expiresAt, nowMs) > 0;
	});
	if (!isEligible || !activeInvite) return null;
	const secondsLeft = computeSecondsLeft(activeInvite.expiresAt, nowMs);
	const handleAccept = async () => {
		setBusySessionId(activeInvite.sessionId);
		try {
			await apiFetch(`/api/sessions/${encodeURIComponent(activeInvite.sessionId)}/accept`, { method: "POST" });
			setInvitations((prev) => prev.filter((i) => i.sessionId !== activeInvite.sessionId));
			navigate(`/session/${activeInvite.sessionId}`);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not accept invitation",
				description: err instanceof Error ? err.message : "The invitation may have expired."
			});
			fetchIncoming();
		} finally {
			setBusySessionId(null);
		}
	};
	const handleDecline = async () => {
		setBusySessionId(activeInvite.sessionId);
		try {
			await apiFetch(`/api/sessions/${encodeURIComponent(activeInvite.sessionId)}/reject`, { method: "POST" });
			setInvitations((prev) => prev.filter((i) => i.sessionId !== activeInvite.sessionId));
			pushToast({
				tone: "info",
				title: `Declined session invite from ${activeInvite.otherProfile.displayName}`
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not decline invitation",
				description: err instanceof Error ? err.message : "Please try again."
			});
			fetchIncoming();
		} finally {
			setBusySessionId(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "region",
		"aria-label": "Incoming session invitation",
		className: "mb-6 rounded-2xl bg-surface border-2 border-shutter p-4 shadow-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-3.5 min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
				displayName: activeInvite.otherProfile.displayName,
				avatarUrl: activeInvite.otherProfile.avatarUrl
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 space-y-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-x-2 gap-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 text-xs font-medium text-shutter",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), "Incoming Real-Time Session Invite"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1 text-xs font-mono text-muted",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
									className: "w-3 h-3",
									"aria-hidden": "true"
								}),
								secondsLeft,
								"s left"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-display text-base font-semibold text-ink truncate",
						children: [
							activeInvite.otherProfile.displayName,
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-xs font-normal text-muted",
								children: ["@", activeInvite.otherProfile.username]
							})
						]
					}),
					activeInvite.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-ink-secondary line-clamp-2",
						children: [
							"“",
							activeInvite.note,
							"”"
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Camera & microphone remain off until you explicitly enable them."
					})
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-2 shrink-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "primary",
				loading: busySessionId === activeInvite.sessionId,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }),
				onClick: () => void handleAccept(),
				children: "Accept & Prepare"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "secondary",
				disabled: busySessionId === activeInvite.sessionId,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
				onClick: () => void handleDecline(),
				children: "Decline"
			})]
		})]
	});
}
// src/components/pwa/usePWAInstall.ts
var cachedDeferredPrompt = null;
var promptListeners = /* @__PURE__ */ new Set();
if (typeof window !== "undefined") {
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		cachedDeferredPrompt = event;
		promptListeners.forEach((listener) => listener());
	});
	window.addEventListener("appinstalled", () => {
		cachedDeferredPrompt = null;
		promptListeners.forEach((listener) => listener());
	});
}
function usePWAInstall() {
	const [deferredPrompt, setDeferredPrompt] = (0, import_react.useState)(cachedDeferredPrompt);
	const [isInstalled, setIsInstalled] = (0, import_react.useState)(false);
	const [isIOS, setIsIOS] = (0, import_react.useState)(false);
	const [isAndroid, setIsAndroid] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const checkStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
		setIsInstalled(checkStandalone());
		const ua = window.navigator.userAgent.toLowerCase();
		const isIOSDevice = /iphone|ipad|ipod/.test(ua) || window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
		setIsIOS(isIOSDevice);
		setIsAndroid(/android/.test(ua));
		const syncPrompt = () => setDeferredPrompt(cachedDeferredPrompt);
		promptListeners.add(syncPrompt);
		const handleInstalled = () => {
			setIsInstalled(true);
			setDeferredPrompt(null);
		};
		const mediaQuery = window.matchMedia("(display-mode: standalone)");
		const handleMediaChange = (e) => {
			if (e.matches) setIsInstalled(true);
		};
		window.addEventListener("appinstalled", handleInstalled);
		mediaQuery.addEventListener?.("change", handleMediaChange);
		return () => {
			promptListeners.delete(syncPrompt);
			window.removeEventListener("appinstalled", handleInstalled);
			mediaQuery.removeEventListener?.("change", handleMediaChange);
		};
	}, []);
	const install = (0, import_react.useCallback)(async () => {
		if (!deferredPrompt) return false;
		await deferredPrompt.prompt();
		const { outcome } = await deferredPrompt.userChoice;
		if (outcome === "accepted") {
			cachedDeferredPrompt = null;
			setDeferredPrompt(null);
			setIsInstalled(true);
			return true;
		}
		return false;
	}, [deferredPrompt]);
	return {
		isInstallable: Boolean(deferredPrompt),
		isInstalled,
		isIOS,
		isAndroid,
		install
	};
}
function useOnlineStatus() {
	const [isOnline, setIsOnline] = (0, import_react.useState)(typeof navigator !== "undefined" ? navigator.onLine : true);
	(0, import_react.useEffect)(() => {
		const handleOnline = () => setIsOnline(true);
		const handleOffline = () => setIsOnline(false);
		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);
		return () => {
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
		};
	}, []);
	return isOnline;
}
// src/components/pwa/PWAInstallButton.tsx
function PWAInstallButton({ variant = "sidebar", onAction }) {
	const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
	const [showGuide, setShowGuide] = (0, import_react.useState)(false);
	if (isInstalled) return null;
	const handleClick = async () => {
		if (isInstallable) {
			await install();
			onAction?.();
			return;
		}
		setShowGuide(true);
	};
	const label = isInstallable ? "Install App" : isIOS ? "Install on iOS" : isAndroid ? "Install on Android" : "Get Mobile App";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [variant === "sidebar" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick: handleClick,
		className: "w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-shutter hover:bg-shutter-tint transition-colors duration-150 cursor-pointer whitespace-nowrap",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
	}) : variant === "drawer" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick: handleClick,
		className: "w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-shutter hover:bg-shutter-tint transition-colors duration-150 cursor-pointer",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
	}) : variant === "header" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
		variant: "secondary",
		size: "md",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "w-4 h-4" }),
		onClick: handleClick,
		children: label
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
		variant: "primary",
		size: "sm",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }),
		onClick: handleClick,
		children: label
	}), showGuide ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4",
		role: "presentation",
		onMouseDown: (e) => {
			if (e.target === e.currentTarget) setShowGuide(false);
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			role: "dialog",
			"aria-modal": "true",
			"aria-label": "Install duet-booth on Android or iOS",
			className: "w-full max-w-md rounded-2xl bg-surface border border-hairline p-6 shadow-overlay space-y-5 text-ink",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: "/pwa-192x192.png",
							alt: "duet-booth app icon",
							className: "w-11 h-11 rounded-xl shrink-0"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-lg font-semibold leading-tight",
							children: "Install duet-booth"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted mt-0.5",
							children: "Fullscreen home screen app for iPhone, iPad & Android"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setShowGuide(false),
						"aria-label": "Close install instructions",
						className: "inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-subtle/70 border border-hairline p-4 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "font-semibold text-ink flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share, {
								className: "w-4 h-4 text-shutter shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "iPhone & iPad (Safari)" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
							className: "list-decimal list-inside space-y-1 text-ink-secondary text-[13px] leading-relaxed",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Open this page in ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Safari" }),
									" and tap the ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Share" }),
									" ",
									"icon in the bottom bar."
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Scroll down and tap",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 font-medium text-ink",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SquarePlus, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										}), "Add to Home Screen"]
									}),
									"."
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Tap ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Add" }),
									" — duet-booth launches fullscreen with camera & mic support."
								] })
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-subtle/70 border border-hairline p-4 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "font-semibold text-ink flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
								className: "w-4 h-4 text-shutter shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Android (Chrome)" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
							className: "list-decimal list-inside space-y-1 text-ink-secondary text-[13px] leading-relaxed",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Open this page in ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Chrome" }),
									" (outside embedded previews) and tap the ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "⋮" }),
									" menu."
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Tap ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Install app" }),
									" or ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Add to Home screen" }),
									"."
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Confirm to add the duet-booth icon to your Android launcher." })
							]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						size: "md",
						onClick: () => setShowGuide(false),
						children: "Got it"
					})
				})
			]
		})
	}) : null] });
}
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep) {
	return "/" + dep;
};
var seen = {};
var failedCssLinks = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		delete seen[href];
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				const preloadedHrefSet = isCss ? preloadedHrefs.styles : preloadedHrefs.all;
				const failedCssLink = isCss ? failedCssLinks[dep.href] : void 0;
				if (!failedCssLink && preloadedHrefSet.has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				if (failedCssLink) delete failedCssLinks[dep.href];
				if (failedCssLink?.isConnected) failedCssLink.replaceWith(link);
				else document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") {
							failedCssLinks[dep.href] = link;
							rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						} else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// src/components/layout/AppShell.tsx
var NAV_ICONS = {
	home: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	feed: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Newspaper, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	discover: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	connections: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	messages: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	booth: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	gallery: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	profile: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	}),
	settings: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, {
		className: "w-4 h-4 shrink-0",
		"aria-hidden": "true"
	})
};
function AppShellLayout({ children }) {
	const { route, navigate } = useRouter();
	const { isDarkroom, toggleTheme } = useTheme();
	const { firebaseUser, accountBundle, apiFetch, logout } = useAuth();
	const { subscribe } = useSignaling();
	const { pushToast } = useToast();
	const [drawerOpen, setDrawerOpen] = (0, import_react.useState)(false);
	const drawerCloseRef = (0, import_react.useRef)(null);
	const [unreadSummary, setUnreadSummary] = (0, import_react.useState)({
		totalUnreadMessages: 0,
		unreadConversations: 0,
		pendingIncomingRequests: 0
	});
	const [feedUnreadCount, setFeedUnreadCount] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		setDrawerOpen(false);
	}, [route.pathname]);
	(0, import_react.useEffect)(() => {
		if (!drawerOpen) return;
		const previousFocus = document.activeElement;
		drawerCloseRef.current?.focus();
		const originalOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const handleKey = (event) => {
			if (event.key === "Escape") setDrawerOpen(false);
		};
		document.addEventListener("keydown", handleKey);
		return () => {
			document.removeEventListener("keydown", handleKey);
			document.body.style.overflow = originalOverflow;
			previousFocus?.focus?.();
		};
	}, [drawerOpen]);
	const mobilePrimaryItems = PRIMARY_NAV_ITEMS.filter((item) => item.mobilePrimary);
	const handleSignOut = async () => {
		await logout();
		setDrawerOpen(false);
		pushToast({
			tone: "info",
			title: "Signed out"
		});
		navigate("/");
	};
	const identityLabel = accountBundle?.profile ? `@${accountBundle.profile.username}` : firebaseUser?.email ?? null;
	const isStaff = Boolean(accountBundle && isStaffRole(accountBundle.account.role));
	const canPrefetchMemberData = Boolean(firebaseUser?.uid && accountBundle?.account.onboardingCompleted && accountBundle.account.ageVerificationStatus !== "underage_blocked" && accountBundle.account.accountStatus === "active");
	const refreshUnreadSummary = (0, import_react.useCallback)(async () => {
		if (!canPrefetchMemberData) return;
		try {
			const [msgRes, feedRes] = await Promise.allSettled([apiFetch("/api/messages/summary"), apiFetch("/api/notifications/summary")]);
			if (msgRes.status === "fulfilled") setUnreadSummary(msgRes.value);
			if (feedRes.status === "fulfilled") setFeedUnreadCount(feedRes.value.unreadCount ?? 0);
		} catch {}
	}, [apiFetch, canPrefetchMemberData]);
	(0, import_react.useEffect)(() => {
		if (!canPrefetchMemberData) {
			setUnreadSummary({
				totalUnreadMessages: 0,
				unreadConversations: 0,
				pendingIncomingRequests: 0
			});
			setFeedUnreadCount(0);
			return;
		}
		refreshUnreadSummary();
	}, [canPrefetchMemberData, refreshUnreadSummary]);
	(0, import_react.useEffect)(() => {
		if (!canPrefetchMemberData) return;
		return subscribe((event) => {
			if (event.type === "conversation:unread_updated") setUnreadSummary(event.summary);
			else if (event.type === "message_request:updated") refreshUnreadSummary();
			else if (event.type === "feed:notification" || event.type === "feed:unread_updated") setFeedUnreadCount(event.unreadCount);
		});
	}, [
		canPrefetchMemberData,
		subscribe,
		refreshUnreadSummary
	]);
	const totalMessageBadge = unreadSummary.totalUnreadMessages + unreadSummary.pendingIncomingRequests;
	const badgeLabel = totalMessageBadge > 99 ? "99+" : String(totalMessageBadge);
	const feedBadgeLabel = feedUnreadCount > 99 ? "99+" : String(feedUnreadCount);
	const prefetchDestination = (0, import_react.useCallback)((path) => {
		if (path.startsWith("/moderation")) {
			__vitePreload(() => import("./ModerationPage-DsdOC-hH.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8])).catch(() => {});
			return;
		}
		if (path.startsWith("/session/")) {
			__vitePreload(() => import("./SessionPage-BZDHC8Yi.js"), __vite__mapDeps([9,1,2,3,4,7,8,5,10,11,12,13,14,15])).catch(() => {});
			return;
		}
		if (path.startsWith("/studio/")) {
			__vitePreload(() => import("./StudioPage-Dcdsj3YL.js"), __vite__mapDeps([16,1,2,5,4,13,14,7,8,12,15])).catch(() => {});
			return;
		}
		if (path === "/messages" || path.startsWith("/messages/")) __vitePreload(() => import("./MessagesPage-DfOTi8i2.js"), __vite__mapDeps([17,1,2,4,18,19,14,7,8])).catch(() => {});
		if (path === "/feed") __vitePreload(() => import("./FeedPage-Cg0dvoSw.js"), __vite__mapDeps([20,1,2,3,4,5,6,19,14,7,8,12,15])).catch(() => {});
		const uid = firebaseUser?.uid;
		if (!uid || !canPrefetchMemberData) return;
		const warm = (key) => {
			if (getCachedQuery(uid, key) !== null) return;
			fetchCachedQuery(uid, key, () => apiFetch(key)).catch(() => {});
		};
		if (path === "/feed") warm("/api/feed?filter=all&limit=15");
		else if (path === "/discover") warm("/api/discover?limit=12");
		else if (path === "/connections") {
			warm("/api/connections?");
			warm("/api/connection-requests");
		} else if (path === "/messages") {
			warm("/api/messages/conversations");
			warm("/api/messages/requests");
		} else if (path === "/gallery") {
			warm("/api/photos?filter=all&limit=18");
			warm("/api/photo-shares");
			warm("/api/gallery/storage-status");
		} else if (path === "/profile") {
			warm("/api/photos?limit=36");
			warm("/api/connections");
		}
	}, [
		apiFetch,
		canPrefetchMemberData,
		firebaseUser?.uid
	]);
	const isMessagesRoute = route.screen === "messages" && canPrefetchMemberData;
	const isBoothLiveRoute = (route.screen === "photobooth-live" || route.screen === "virtual-studio") && canPrefetchMemberData;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-canvas text-ink flex flex-col lg:flex-row",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
				href: "#main-content",
				className: "sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-shutter focus:text-shutter-ink text-sm font-medium",
				children: "Skip to content"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				"aria-label": "Studio sidebar",
				className: "hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface border-r border-hairline",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-16 px-6 flex items-center border-b border-hairline",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, { to: "/" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						"aria-label": "Primary navigation",
						className: "flex-1 px-3 py-5 space-y-1 overflow-y-auto",
						children: PRIMARY_NAV_ITEMS.map((item) => {
							const isActive = route.activeNav === item.id;
							const showMsgBadge = item.id === "messages" && totalMessageBadge > 0;
							const showFeedBadge = item.id === "feed" && feedUnreadCount > 0;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: item.path,
								onMouseEnter: () => prefetchDestination(item.path),
								onFocus: () => prefetchDestination(item.path),
								"aria-current": isActive ? "page" : void 0,
								className: [
									"min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium",
									"transition-colors duration-150 whitespace-nowrap",
									isActive ? "bg-subtle text-ink" : "text-muted hover:text-ink hover:bg-subtle/60"
								].join(" "),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: isActive ? "text-shutter" : "text-muted",
										children: NAV_ICONS[item.id]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate flex-1",
										children: item.label
									}),
									showMsgBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-label": `${totalMessageBadge} unread messages or requests`,
										className: "ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums",
										children: badgeLabel
									}) : showFeedBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-label": `${feedUnreadCount} unread activity notifications`,
										className: "ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums",
										children: feedBadgeLabel
									}) : null
								]
							}, item.id);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3 py-4 border-t border-hairline space-y-1",
						children: [
							identityLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "px-3.5 py-1.5 text-xs font-mono text-muted truncate",
								title: identityLabel,
								children: identityLabel
							}) : null,
							isStaff ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/moderation",
								onMouseEnter: () => prefetchDestination("/moderation"),
								onFocus: () => prefetchDestination("/moderation"),
								"aria-current": route.screen === "moderation" ? "page" : void 0,
								className: ["min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap", route.screen === "moderation" ? "bg-subtle text-ink" : "text-muted hover:text-ink hover:bg-subtle/60"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, {
									className: "w-4 h-4 shrink-0 text-shutter",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Moderation" })]
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/safety",
								"aria-current": route.screen === "safety-center" ? "page" : void 0,
								className: ["min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap", route.screen === "safety-center" ? "bg-subtle text-ink" : "text-muted hover:text-ink hover:bg-subtle/60"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
									className: "w-4 h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Safety Center" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, { variant: "sidebar" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: toggleTheme,
								"aria-label": isDarkroom ? "Switch to Warm Studio Light theme" : "Switch to Darkroom Capture Mode",
								className: "w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 cursor-pointer whitespace-nowrap",
								children: [isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
									className: "w-4 h-4 shrink-0 text-warning",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
									className: "w-4 h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDarkroom ? "Studio Light" : "Darkroom Mode" })]
							}),
							firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleSignOut,
								className: "w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
									className: "w-4 h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign Out" })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/login",
								className: "min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, {
									className: "w-4 h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign In" })]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "lg:hidden sticky top-0 z-40 h-14 bg-surface/95 backdrop-blur-sm border-b border-hairline px-4 flex items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, {
					to: "/",
					className: "text-lg"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: toggleTheme,
						"aria-label": isDarkroom ? "Switch to Warm Studio Light theme" : "Switch to Darkroom Capture Mode",
						className: "inline-flex items-center justify-center w-11 h-11 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer",
						children: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
							className: "w-4 h-4 text-warning",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setDrawerOpen(true),
						"aria-label": "Open navigation menu",
						"aria-expanded": drawerOpen,
						className: "inline-flex items-center justify-center w-11 h-11 rounded-lg text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
							className: "w-5 h-5",
							"aria-hidden": "true"
						})
					})]
				})]
			}),
			drawerOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "lg:hidden fixed inset-0 z-50 flex justify-end bg-black/45",
				role: "presentation",
				onMouseDown: (e) => {
					if (e.target === e.currentTarget) setDrawerOpen(false);
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "dialog",
					"aria-modal": "true",
					"aria-label": "Full navigation menu",
					className: "w-72 max-w-[85vw] h-full bg-surface border-l border-hairline flex flex-col shadow-overlay",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "h-14 px-5 flex items-center justify-between border-b border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-base font-semibold text-ink",
							children: "Navigation"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							ref: drawerCloseRef,
							type: "button",
							onClick: () => setDrawerOpen(false),
							"aria-label": "Close navigation menu",
							className: "inline-flex items-center justify-center w-10 h-10 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						"aria-label": "Drawer navigation",
						className: "flex-1 p-3 space-y-1 overflow-y-auto",
						children: [
							identityLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "px-3.5 py-2 mb-1 text-xs font-mono text-muted truncate border-b border-hairline",
								children: identityLabel
							}) : null,
							PRIMARY_NAV_ITEMS.map((item) => {
								const isActive = route.activeNav === item.id;
								const showMsgBadge = item.id === "messages" && totalMessageBadge > 0;
								const showFeedBadge = item.id === "feed" && feedUnreadCount > 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: item.path,
									onMouseEnter: () => prefetchDestination(item.path),
									onFocus: () => prefetchDestination(item.path),
									"aria-current": isActive ? "page" : void 0,
									className: ["min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150", isActive ? "bg-subtle text-ink" : "text-muted hover:text-ink hover:bg-subtle/60"].join(" "),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: isActive ? "text-shutter" : "text-muted",
											children: NAV_ICONS[item.id]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "flex-1",
											children: item.label
										}),
										showMsgBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums",
											children: badgeLabel
										}) : showFeedBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[11px] font-mono font-semibold tabular-nums",
											children: feedBadgeLabel
										}) : null
									]
								}, item.id);
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-3 mt-3 border-t border-hairline space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, {
										variant: "drawer",
										onAction: () => setDrawerOpen(false)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/settings/privacy",
										className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
											className: "w-4 h-4 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Privacy Center" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/safety",
										className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
											className: "w-4 h-4 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Report & Safety" })]
									}),
									isStaff ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/moderation",
										className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, {
											className: "w-4 h-4 shrink-0 text-shutter",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Moderation Console" })]
									}) : null,
									firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleSignOut,
										className: "w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
											className: "w-4 h-4 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign Out" })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/login",
										className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, {
											className: "w-4 h-4 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign In / Register" })]
									})
								]
							})
						]
					})]
				})
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				id: "main-content",
				className: isMessagesRoute ? "flex-1 min-w-0 pb-14 lg:pb-0" : isBoothLiveRoute ? "flex-1 min-w-0 pb-16 lg:pb-4 overflow-x-hidden" : "flex-1 min-w-0 pb-20 lg:pb-12",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: isMessagesRoute ? "max-w-7xl mx-auto px-0 sm:px-4 lg:px-6 py-0 sm:py-4 lg:py-5" : isBoothLiveRoute ? "max-w-7xl mx-auto px-2.5 sm:px-5 lg:px-6 py-2 sm:py-3 lg:py-4" : "max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IncomingInviteBanner, {}), children]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				"aria-label": "Mobile quick navigation",
				className: "lg:hidden fixed bottom-0 inset-x-0 z-40 min-h-14 pb-safe bg-surface/95 backdrop-blur-sm border-t border-hairline grid grid-cols-5",
				children: [mobilePrimaryItems.map((item) => {
					const isActive = route.activeNav === item.id;
					const showBadge = item.id === "messages" && totalMessageBadge > 0;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: item.path,
						onTouchStart: () => prefetchDestination(item.path),
						onFocus: () => prefetchDestination(item.path),
						"aria-current": isActive ? "page" : void 0,
						className: ["relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150", isActive ? "text-shutter" : "text-muted hover:text-ink"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "relative inline-flex",
							children: [NAV_ICONS[item.id], showBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-label": `${totalMessageBadge} unread`,
								className: "absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums",
								children: badgeLabel
							}) : null]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate max-w-[68px]",
							children: item.id === "gallery" ? "Gallery" : item.label
						})]
					}, item.id);
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setDrawerOpen(true),
					"aria-label": "More navigation destinations",
					className: "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted hover:text-ink transition-colors duration-150 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "More" })]
				})]
			})
		]
	});
}
function AppShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalingProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShellLayout, { children }) });
}
// src/components/feedback/ErrorBoundary.tsx
var ErrorBoundary = class extends import_react.Component {
	constructor(props) {
		super(props);
		this.handleReset = () => {
			this.setState({
				hasError: false,
				errorMessage: ""
			});
			this.props.onReset?.();
		};
		this.state = {
			hasError: false,
			errorMessage: ""
		};
	}
	static getDerivedStateFromError(error) {
		return {
			hasError: true,
			errorMessage: error.message || "An unexpected rendering error occurred."
		};
	}
	componentDidUpdate(prevProps) {
		if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) this.setState({
			hasError: false,
			errorMessage: ""
		});
	}
	componentDidCatch(error, info) {
		console.error(`[DuetBooth ${this.props.scope ?? "app"} boundary]`, error, info.componentStack);
	}
	render() {
		if (this.state.hasError) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "alert",
			className: "min-h-[60vh] flex items-center justify-center p-6 bg-canvas text-ink",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full max-w-md rounded-2xl bg-surface border border-hairline p-8 space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "inline-flex items-center justify-center w-11 h-11 rounded-xl bg-danger-tint text-danger",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
							className: "w-5 h-5",
							"aria-hidden": "true"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xl font-semibold text-ink tracking-tight",
								children: "Something interrupted this view"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted leading-relaxed",
								children: "DuetBooth caught an unexpected interface error so the rest of your session stays protected. You can retry this screen or reload the studio."
							}),
							this.state.errorMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-mono text-muted pt-1 break-words",
								children: this.state.errorMessage
							}) : null
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
							onClick: this.handleReset,
							children: "Try Again"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => {
								window.location.href = "/";
							},
							children: "Return Home"
						})]
					})
				]
			})
		});
		return this.props.children;
	}
};
// src/components/ui/Skeleton.tsx
function Skeleton({ className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": "true",
		className: ["rounded-lg bg-subtle animate-pulse", className].join(" ")
	});
}
function PageLoadingFallback({ message }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		"aria-label": message || "Loading view",
		className: "w-full max-w-5xl mx-auto px-6 py-10 space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "sr-only",
				children: message || "Loading view…"
			}),
			message ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted font-medium",
				"data-testid": "loading-status-message",
				children: message
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-4 w-32" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-9 w-72 max-w-full" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-4 w-96 max-w-full" })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-3 gap-6 pt-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-44 rounded-2xl" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-44 rounded-2xl" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-44 rounded-2xl" })
				]
			})
		]
	});
}
// src/components/ui/EmptyState.tsx
function EmptyState({ icon, kicker, title, description, action, secondaryAction }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col items-start gap-4 p-6 sm:p-8 rounded-2xl bg-surface border border-hairline",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle text-ink",
				children: icon
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1.5 max-w-xl",
				children: [
					kicker ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium text-muted",
						children: kicker
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold text-ink tracking-tight",
						children: title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted leading-relaxed",
						children: description
					})
				]
			}),
			action || secondaryAction ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-3 pt-1",
				children: [action, secondaryAction]
			}) : null
		]
	});
}
// src/components/pwa/OfflineIndicator.tsx
function OfflineIndicator() {
	if (useOnlineStatus()) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		"aria-live": "polite",
		className: "fixed bottom-16 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-warning text-white px-3.5 py-2 text-xs font-medium shadow-overlay",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, {
			className: "w-3.5 h-3.5 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "You are offline — cached studio assets remain available." })]
	});
}
// src/App.tsx
var LandingPage = (0, import_react.lazy)(() => __vitePreload(() => import("./LandingPage-BVlbHJwx.js").then((m) => ({ default: m.LandingPage })), __vite__mapDeps([21,1,2,4,5])));
var LoginPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthPages-BDvw3neJ.js").then((m) => ({ default: m.LoginPage })), __vite__mapDeps([22,1,2,23,4,5,7,8,24])));
var RegisterPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthPages-BDvw3neJ.js").then((m) => ({ default: m.RegisterPage })), __vite__mapDeps([22,1,2,23,4,5,7,8,24])));
var OnboardingPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthPages-BDvw3neJ.js").then((m) => ({ default: m.OnboardingPage })), __vite__mapDeps([22,1,2,23,4,5,7,8,24])));
var AuthActionPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthActionPage-DEIq2H3C.js").then((m) => ({ default: m.AuthActionPage })), __vite__mapDeps([25,1,2,23,4,8,7])));
var HomePage = (0, import_react.lazy)(() => __vitePreload(() => import("./HomePage-r1jbIxW9.js").then((m) => ({ default: m.HomePage })), __vite__mapDeps([26,1,2,3,4,5])));
var DiscoverPage = (0, import_react.lazy)(() => __vitePreload(() => import("./DiscoverPage-BvU2ic5z.js").then((m) => ({ default: m.DiscoverPage })), __vite__mapDeps([27,1,2,3,4,6,5,24,28])));
var RandomMatchPage = (0, import_react.lazy)(() => __vitePreload(() => import("./RandomMatchPage-CEV30weP.js").then((m) => ({ default: m.RandomMatchPage })), __vite__mapDeps([29,1,2,3,4,5])));
var ConnectionsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./ConnectionsPages-Zj2nHw-w.js").then((m) => ({ default: m.ConnectionsPage })), __vite__mapDeps([30,1,2,3,4,5,6,24,10,28])));
var ConnectionRequestsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./ConnectionsPages-Zj2nHw-w.js").then((m) => ({ default: m.ConnectionRequestsPage })), __vite__mapDeps([30,1,2,3,4,5,6,24,10,28])));
var CameraSetupPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PhotoboothPages-ZMFfUWUc.js").then((m) => ({ default: m.CameraSetupPage })), __vite__mapDeps([31,1,2,3,4,5,11,12,13,14,7,8,15])));
var PhotoboothHubPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PhotoboothPages-ZMFfUWUc.js").then((m) => ({ default: m.PhotoboothHubPage })), __vite__mapDeps([31,1,2,3,4,5,11,12,13,14,7,8,15])));
var PhotoboothLivePage = (0, import_react.lazy)(() => __vitePreload(() => import("./PhotoboothPages-ZMFfUWUc.js").then((m) => ({ default: m.PhotoboothLivePage })), __vite__mapDeps([31,1,2,3,4,5,11,12,13,14,7,8,15])));
var GalleryPage = (0, import_react.lazy)(() => __vitePreload(() => import("./GalleryPage-BEguKpQ5.js").then((m) => ({ default: m.GalleryPage })), __vite__mapDeps([32,1,2,3,4,6,5,19,14,7,8,33,12])));
var ProfilePage = (0, import_react.lazy)(() => __vitePreload(() => import("./ProfilePage-S660maVD.js").then((m) => ({ default: m.ProfilePage })), __vite__mapDeps([34,1,2,18,28,10,4,33,14,7,8,19,12,35,24])));
var PrivacyCenterPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SettingsPages-D3r_sLoc.js").then((m) => ({ default: m.PrivacyCenterPage })), __vite__mapDeps([36,1,2,3,4,5])));
var SafetyCenterPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SettingsPages-D3r_sLoc.js").then((m) => ({ default: m.SafetyCenterPage })), __vite__mapDeps([36,1,2,3,4,5])));
var SettingsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SettingsPages-D3r_sLoc.js").then((m) => ({ default: m.SettingsPage })), __vite__mapDeps([36,1,2,3,4,5])));
var NotFoundPage = (0, import_react.lazy)(() => __vitePreload(() => import("./NotFoundPage-0cm9Sq5F.js").then((m) => ({ default: m.NotFoundPage })), __vite__mapDeps([37,1,2,4])));
var ConnectionSessionPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SessionPage-BZDHC8Yi.js").then((m) => ({ default: m.SessionPage })), __vite__mapDeps([9,1,2,3,4,7,8,5,10,11,12,13,14,15])));
var StudioPage = (0, import_react.lazy)(() => __vitePreload(() => import("./StudioPage-Dcdsj3YL.js").then((m) => ({ default: m.StudioPage })), __vite__mapDeps([16,1,2,5,4,13,14,7,8,12,15])));
var ModerationPage = (0, import_react.lazy)(() => __vitePreload(() => import("./ModerationPage-DsdOC-hH.js").then((m) => ({ default: m.ModerationPage })), __vite__mapDeps([0,1,2,3,4,5,6,7,8])));
var MessagesPage = (0, import_react.lazy)(() => __vitePreload(() => import("./MessagesPage-DfOTi8i2.js").then((m) => ({ default: m.MessagesPage })), __vite__mapDeps([17,1,2,4,18,19,14,7,8])));
var ProfileCustomizePage = (0, import_react.lazy)(() => __vitePreload(() => import("./ProfileCustomizePage-DC9ncNRb.js").then((m) => ({ default: m.ProfileCustomizePage })), __vite__mapDeps([38,1,2,5,4,7,8,28,35,24,19,14])));
var VirtualStudioPage = (0, import_react.lazy)(() => __vitePreload(() => import("./VirtualStudioPage-CpaJ4y_w.js").then((m) => ({ default: m.VirtualStudioPage })), __vite__mapDeps([39,31,1,2,3,4,5,11,12,13,14,7,8,15])));
var FeedPage = (0, import_react.lazy)(() => __vitePreload(() => import("./FeedPage-Cg0dvoSw.js").then((m) => ({ default: m.FeedPage })), __vite__mapDeps([20,1,2,3,4,5,6,19,14,7,8,12,15])));
var PUBLIC_SCREENS = /* @__PURE__ */ new Set([
	"landing",
	"login",
	"register",
	"auth-action",
	"onboarding",
	"settings",
	"safety-center",
	"not-found"
]);
var ADULT_ONBOARDED_SCREENS = /* @__PURE__ */ new Set([
	"home",
	"feed",
	"discover",
	"random-match",
	"connections",
	"connection-requests",
	"connection-session",
	"messages",
	"photobooth",
	"virtual-studio",
	"camera-setup",
	"photobooth-live",
	"photo-editor",
	"photo-gallery",
	"profile",
	"user-profile",
	"profile-customize",
	"moderation"
]);
var SOCIAL_RESTRICTED_SCREENS = /* @__PURE__ */ new Set([
	"discover",
	"random-match",
	"connections",
	"connection-requests",
	"connection-session",
	"messages",
	"photobooth",
	"virtual-studio",
	"camera-setup",
	"photobooth-live"
]);
function AuthGateView() {
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "py-10",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
				className: "w-5 h-5",
				"aria-hidden": "true"
			}),
			title: "Sign in to open DuetBooth",
			description: "Sign in with Google or email to take photobooth strips, connect with people, and view your private gallery.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/login"),
					children: "Sign In"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/register"),
					children: "Create Account"
				})]
			})
		})
	});
}
function UnderageRestrictionGate() {
	const { navigate } = useRouter();
	const { logout } = useAuth();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-10 max-w-xl mx-auto space-y-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
			tone: "danger",
			title: "Access Restricted",
			children: "This account does not meet our age eligibility requirement and cannot access discovery, matching, or photobooth sessions."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-4 h-4" }),
				onClick: async () => {
					await logout();
					navigate("/");
				},
				children: "Sign Out"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				onClick: () => navigate("/settings"),
				children: "Delete Account in Settings"
			})]
		})]
	});
}
function OnboardingRequiredGate() {
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "py-10",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
				className: "w-5 h-5",
				"aria-hidden": "true"
			}),
			kicker: "Profile Setup",
			title: "Complete setup to open DuetBooth",
			description: "Finish setting up your birthday, @username, interests, and privacy settings.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "primary",
				onClick: () => navigate("/onboarding"),
				children: "Continue Setup"
			})
		})
	});
}
function ModerationRestrictedGate() {
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-10 max-w-xl mx-auto space-y-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
			tone: "danger",
			title: "Restricted Trust & Safety Workspace",
			children: "Access to the DuetBooth Moderation Console is strictly limited to authorized moderators and administrators. All access attempts are enforced server-side."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "primary",
				onClick: () => navigate("/safety"),
				children: "Go to Report & Safety Center"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				onClick: () => navigate("/home"),
				children: "Return Home"
			})]
		})]
	});
}
function AccountRestrictedGate({ reason, expiresAt }) {
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-10 max-w-xl mx-auto space-y-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
			tone: "danger",
			title: "Account Temporarily Restricted",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Your account is temporarily restricted from social discovery, connection requests, live sessions, and photobooth capture." }),
				reason ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Reason:" }),
						" ",
						reason
					]
				}) : null,
				expiresAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 font-mono text-xs",
					children: ["Restriction scheduled to lift: ", new Date(expiresAt).toLocaleString()]
				}) : null
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "primary",
				onClick: () => navigate("/safety"),
				children: "View Standing in Safety Center"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				onClick: () => navigate("/settings"),
				children: "Account Settings"
			})]
		})]
	});
}
function SyncRecoveryGate({ message }) {
	const { navigate } = useRouter();
	const { refreshAccount, logout } = useAuth();
	const [retrying, setRetrying] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "py-10 max-w-xl mx-auto space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
			tone: "danger",
			title: "Could not sync your account",
			children: message || "Your session needs a quick refresh before loading your studio."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "primary",
				loading: retrying,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-4 h-4" }),
				onClick: async () => {
					setRetrying(true);
					try {
						await refreshAccount();
					} finally {
						setRetrying(false);
					}
				},
				children: "Retry Sync"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-4 h-4" }),
				onClick: async () => {
					await logout();
					navigate("/login");
				},
				children: "Sign Out"
			})]
		})]
	});
}
function ActiveScreen() {
	const { route } = useRouter();
	const { firebaseUser, accountBundle, authLoading, syncError, syncStatusMessage } = useAuth();
	if (!PUBLIC_SCREENS.has(route.screen)) {
		if (authLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageLoadingFallback, { message: syncStatusMessage });
		if (!firebaseUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthGateView, {});
		if (!accountBundle) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyncRecoveryGate, { message: syncError });
		if (accountBundle?.account.ageVerificationStatus === "underage_blocked") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnderageRestrictionGate, {});
		if (ADULT_ONBOARDED_SCREENS.has(route.screen) && accountBundle && !accountBundle.account.onboardingCompleted) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OnboardingRequiredGate, {});
		if (route.screen === "moderation" && (!accountBundle || !isStaffRole(accountBundle.account.role))) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModerationRestrictedGate, {});
		if (SOCIAL_RESTRICTED_SCREENS.has(route.screen) && accountBundle?.account.accountStatus === "restricted") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountRestrictedGate, {
			reason: accountBundle.account.restrictionReason,
			expiresAt: accountBundle.account.restrictionExpiresAt
		});
	}
	switch (route.screen) {
		case "landing": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingPage, {});
		case "login": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoginPage, {});
		case "register": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RegisterPage, {});
		case "auth-action": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthActionPage, {});
		case "onboarding": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OnboardingPage, {});
		case "home": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HomePage, {});
		case "feed": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedPage, {});
		case "discover": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DiscoverPage, {});
		case "random-match": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RandomMatchPage, {});
		case "connections": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectionsPage, {});
		case "connection-requests": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectionRequestsPage, {});
		case "connection-session": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectionSessionPage, { sessionId: route.params.id ?? "preview" });
		case "messages": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessagesPage, { initialConversationId: route.params.conversationId });
		case "photobooth": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoboothHubPage, {});
		case "virtual-studio": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VirtualStudioPage, {});
		case "camera-setup": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraSetupPage, {});
		case "photobooth-live": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoboothLivePage, { sessionId: route.params.id });
		case "photo-editor": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StudioPage, { photoSessionId: route.params.photoSessionId ?? "preview" });
		case "photo-gallery": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GalleryPage, {});
		case "profile": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfilePage, {});
		case "user-profile": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfilePage, { targetUsername: route.params.username });
		case "profile-customize": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileCustomizePage, {});
		case "settings": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsPage, {});
		case "privacy-center": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrivacyCenterPage, {});
		case "safety-center": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SafetyCenterPage, {});
		case "moderation": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModerationPage, {});
		default: return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFoundPage, { pathname: route.pathname });
	}
}
function App() {
	const { route } = useRouter();
	const content = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
		resetKey: route.pathname,
		scope: "route",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageLoadingFallback, {}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActiveScreen, {})
		})
	});
	if (route.shell === "app") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, { children: content }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineIndicator, {})] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [content, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineIndicator, {})] });
}
// ../../@vite-plugin-pwa/virtual:pwa-register
var autoUpdateMode = "true";
var selfDestroying = "false";
var auto = autoUpdateMode === "true";
var autoDestroy = selfDestroying === "true";
function registerSW(options = {}) {
	const { immediate = false, onNeedReload, onNeedRefresh, onOfflineReady, onRegistered, onRegisteredSW, onRegisterError } = options;
	let wb;
	let registerPromise;
	let sendSkipWaitingMessage;
	const updateServiceWorker = async (_reloadPage = true) => {
		await registerPromise;
		if (!auto) sendSkipWaitingMessage?.();
	};
	async function register() {
		if ("serviceWorker" in navigator) {
			wb = await __vitePreload(async () => {
				const { Workbox } = await import("./workbox-window.prod.es5-CzJxx9q2.js");
				return { Workbox };
			}, []).then(({ Workbox }) => {
				return new Workbox("/sw.js", {
					scope: "/",
					type: "classic"
				});
			}).catch((e) => {
				onRegisterError?.(e);
			});
			if (!wb) return;
			sendSkipWaitingMessage = () => {
				wb?.messageSkipWaiting();
			};
			if (!autoDestroy) {
				if (auto) {
					wb.addEventListener("activated", (event) => {
						if (event.isUpdate || event.isExternal) {
							if (onNeedReload) onNeedReload();
							else window.location.reload();
						}
					});
					wb.addEventListener("installed", (event) => {
						if (!event.isUpdate) onOfflineReady?.();
					});
				} else {
					let onNeedRefreshCalled = false;
					const showSkipWaitingPrompt = () => {
						onNeedRefreshCalled = true;
						wb?.addEventListener("controlling", (event) => {
							if (event.isUpdate) {
								if (onNeedReload) onNeedReload();
								else window.location.reload();
							}
						});
						onNeedRefresh?.();
					};
					wb.addEventListener("installed", (event) => {
						if (typeof event.isUpdate === "undefined") {
							if (typeof event.isExternal !== "undefined") {
								if (event.isExternal) showSkipWaitingPrompt();
								else !onNeedRefreshCalled && onOfflineReady?.();
							} else !onNeedRefreshCalled && onOfflineReady?.();
						} else if (!event.isUpdate) onOfflineReady?.();
					});
					wb.addEventListener("waiting", showSkipWaitingPrompt);
				}
			}
			wb.register({ immediate }).then((r) => {
				if (onRegisteredSW) onRegisteredSW("/sw.js", r);
				else onRegistered?.(r);
			}).catch((e) => {
				onRegisterError?.(e);
			});
		}
	}
	registerPromise = register();
	return updateServiceWorker;
}
// src/main.tsx
if (typeof window !== "undefined" && "serviceWorker" in navigator) registerSW({ immediate: true });
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.StrictMode, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
	scope: "app",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThemeProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToastProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouterProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {}) }) }) }) })
}) }));
export { BOOTH_MODE_LABELS as A, useTheme as B, VALID_MODERATION_ACTION_TYPES as C, REPORT_CATEGORY_LABELS as D, isStaffRole as E, invalidateQueryPrefix as F, Link as H, getCachedMediaUrl as I, invalidateCachedMediaAsset as L, useAuth as M, fetchCachedQuery as N, VALID_REPORT_CATEGORIES as O, getCachedQuery as P, loadCachedMediaUrl as R, REPORT_TARGET_TYPE_LABELS as S, VALID_REPORT_TARGET_TYPES as T, useRouter as U, getThemeLabel as V, BrandWordmark as _, ProfileAvatar as a, MODERATION_ACTION_LABELS as b, formatAvailabilityLabel as c, Input as d, Textarea as f, useSignaling as g, Button as h, BlockUserModal as i, CONNECTION_INTENT_LABELS as j, ApiRequestError as k, Alert as l, Modal as m, Skeleton as n, ReportUserModal as o, Select as p, PWAInstallButton as r, SendRequestModal as s, EmptyState as t, Switch as u, useToast as v, VALID_REPORT_STATUSES as w, REPORT_STATUS_LABELS as x, CONSEQUENTIAL_MODERATION_ACTIONS as y, primeCachedMediaBlob as z };

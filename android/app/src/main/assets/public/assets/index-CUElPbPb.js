const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/esm-Bxbq0laW.js","assets/dist-DLMdeT6V.js","assets/esm-DR41DZ8f.js","assets/preload-helper-DCCMlpyX.js","assets/esm-D8Dbcy8E.js","assets/AdminDashboard-_OkYyUI1.js","assets/vendor-icons-T4_T01LK.js","assets/rolldown-runtime-B8NLbhFH.js","assets/vendor-react-Sl1V0Y62.js","assets/ModerationPage-AwsJl0eH.js","assets/PageHeader-DCIahOCo.js","assets/Surface-BDpbkP95.js","assets/Tabs-DPjDQpPw.js","assets/firebase-f0o1UZft.js","assets/vendor-firebase-DizeW23y.js","assets/SessionPage-DAkBa-XY.js","assets/SessionInviteModal-BKcbmvgX.js","assets/UnifiedCameraWorkspace-BGO1fjUC.js","assets/handoff-store-C-7Q4D3Q.js","assets/gallery-client-BKneIXxK.js","assets/catalog-BlCzyafU.js","assets/StudioPage-BGTZ40KU.js","assets/MessagesPage-NBI1htRd.js","assets/messaging-C_psRShQ.js","assets/AuthenticatedMediaImage-CXJ0iicD.js","assets/FeedPage-COWve-Oh.js","assets/LandingPage-CfD_w1OH.js","assets/PublicCompliancePages-CqLzniWY.js","assets/AuthPages-BsK0-fKc.js","assets/AuthShell-DDikqR-b.js","assets/validation-D48Hy6Wo.js","assets/AuthActionPage-D_ntPDOO.js","assets/HomePage-B6Nt7HYz.js","assets/DiscoverPage-BhLEQXxe.js","assets/profile-view-Dk8kZ8Ad.js","assets/RandomMatchPage-CmU00lfr.js","assets/ConnectionsPages-DTlUdn31.js","assets/PhotoboothPages-C7nbrCWH.js","assets/GalleryPage-H6o5oteE.js","assets/SharePhotoModal-Ccpodnle.js","assets/ProfilePage-BG2ZEAPR.js","assets/EditProfileModal-DKV2smvU.js","assets/SettingsPages-CRDfOfng.js","assets/NotFoundPage-CvyfnjI6.js","assets/ProfileCustomizePage-CKWhHqGO.js","assets/VirtualStudioPage-jwk9DFm9.js"])))=>i.map(i=>d[i]);
import { D as Smartphone, Et as House, F as ShieldAlert, G as RefreshCw, I as Share, It as Flag, Qt as CircleCheck, R as Settings, St as Images, Wt as Download, Xt as CircleX, Yt as Clock, _t as LayoutDashboard, a as Video, an as Camera, bt as Info, et as Newspaper, f as UserCheck, ft as LogOut, g as TriangleAlert, hn as ArrowLeft, ht as LoaderCircle, j as Shield, jt as Gavel, kt as Grid2x2, mt as Lock, n as WifiOff, nn as Check, nt as Moon, o as Users, pt as LogIn, qt as Compass, r as WandSparkles, s as User, st as MessageCircle, t as X, tn as ChevronDown, u as UserPlus, un as Ban, w as SquarePlus, x as Sun, yn as require_react } from "./vendor-icons-T4_T01LK.js";
import { n as require_client, t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
import { _ as signOut, c as getRedirectResult, f as onIdTokenChanged, g as signInWithRedirect, h as signInWithPopup, m as signInWithEmailAndPassword, o as createUserWithEmailAndPassword, p as sendPasswordResetEmail } from "./vendor-firebase-DizeW23y.js";
import { a as getCapacitorPlatform, c as resolveApiUrl, i as isSameOriginAuthDomain, l as resolveWsUrl, n as formatFirebaseAuthError, o as isCapacitorNativeRuntime, r as googleAuthProvider, s as isNativeApiBaseMissing, t as auth } from "./firebase-f0o1UZft.js";
import { t as __vitePreload } from "./preload-helper-DCCMlpyX.js";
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
		id: "public-privacy",
		pattern: "/privacy",
		title: "Privacy Policy — DuetBooth",
		shell: "landing",
		requiresAuth: false,
		phaseTarget: "Mobile Release"
	},
	{
		id: "public-delete-account",
		pattern: "/delete-account",
		title: "Account & Data Deletion — DuetBooth",
		shell: "landing",
		requiresAuth: false,
		phaseTarget: "Mobile Release"
	},
	{
		id: "public-child-safety",
		pattern: "/child-safety",
		title: "Child Safety Standards — DuetBooth",
		shell: "landing",
		requiresAuth: false,
		phaseTarget: "Mobile Release"
	},
	{
		id: "public-support",
		pattern: "/support",
		title: "Support — DuetBooth",
		shell: "landing",
		requiresAuth: false,
		phaseTarget: "Mobile Release"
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
		title: "Reset Password — DuetBooth",
		shell: "auth",
		requiresAuth: false,
		phaseTarget: "Phase 2"
	},
	{
		id: "auth-action",
		pattern: "/reset-password",
		title: "Reset Password — DuetBooth",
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
		title: "Creative Studio — DuetBooth",
		shell: "app",
		navId: "studio",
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
	},
	{
		id: "admin-overview",
		pattern: "/admin",
		title: "Admin Dashboard — DuetBooth",
		shell: "admin",
		requiresAuth: true,
		phaseTarget: "Phase 15"
	},
	{
		id: "admin-users",
		pattern: "/admin/users",
		title: "User Management — Admin — DuetBooth",
		shell: "admin",
		requiresAuth: true,
		phaseTarget: "Phase 15"
	},
	{
		id: "admin-staff",
		pattern: "/admin/staff",
		title: "Staff & Roles — Admin — DuetBooth",
		shell: "admin",
		requiresAuth: true,
		phaseTarget: "Phase 15"
	},
	{
		id: "admin-moderation",
		pattern: "/admin/moderation",
		title: "Reports & Moderation — Admin — DuetBooth",
		shell: "admin",
		requiresAuth: true,
		phaseTarget: "Phase 15"
	},
	{
		id: "admin-analytics",
		pattern: "/admin/analytics",
		title: "Analytics — Admin — DuetBooth",
		shell: "admin",
		requiresAuth: true,
		phaseTarget: "Phase 15"
	},
	{
		id: "admin-health",
		pattern: "/admin/health",
		title: "System Health — Admin — DuetBooth",
		shell: "admin",
		requiresAuth: true,
		phaseTarget: "Phase 15"
	},
	{
		id: "admin-audit",
		pattern: "/admin/audit",
		title: "Audit Logs — Admin — DuetBooth",
		shell: "admin",
		requiresAuth: true,
		phaseTarget: "Phase 15"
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
		id: "studio",
		label: "Creative Studio",
		path: "/studio/preview",
		mobilePrimary: false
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
// src/lib/native-bridge.ts
function isNativeApp() {
	return isCapacitorNativeRuntime();
}
function getNativePlatform() {
	return getCapacitorPlatform();
}
var ALLOWED_DEEP_LINK_WEB_HOSTS = /* @__PURE__ */ new Set([
	"duet-booth.vercel.app",
	"duetbooth.app",
	"www.duetbooth.app"
]);
var ROOT_EXIT_PATHS = /* @__PURE__ */ new Set([
	"/",
	"/home",
	"/login"
]);
/**
* Converts an incoming custom-scheme (`app.duetbooth.mobile://...`) or
* verified universal/app link (`https://duet-booth.vercel.app/...`) into
* a safe internal SPA path. Returns `null` for untrusted hosts or schemes.
*/
function parseDeepLinkToAppPath(rawUrl) {
	const trimmed = (rawUrl ?? "").trim();
	if (!trimmed) return null;
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		return null;
	}
	const protocol = parsed.protocol.toLowerCase();
	if (protocol === "app.duetbooth.mobile:") {
		const normalized = (`${parsed.hostname ? `/${parsed.hostname}` : ""}${parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : ""}` || "/").replace(/\/{2,}/g, "/");
		if (normalized.includes("..")) return null;
		return `${normalized}${parsed.search || ""}`;
	}
	if (protocol === "https:") {
		if (!ALLOWED_DEEP_LINK_WEB_HOSTS.has(parsed.hostname.toLowerCase())) return null;
		const normalized = (parsed.pathname || "/").replace(/\/{2,}/g, "/");
		if (normalized.includes("..")) return null;
		return `${normalized}${parsed.search || ""}`;
	}
	return null;
}
/**
* Determines whether the Android hardware back button should exit/minimize
* the app vs navigate backward inside the SPA history.
*/
function shouldExitOnAndroidBackButton(pathname, canGoBack) {
	const normalized = (pathname || "/").replace(/\/+$/, "") || "/";
	if (ROOT_EXIT_PATHS.has(normalized)) return true;
	return !canGoBack;
}
/**
* Computes a Firebase-safe continue URL for password reset links.
* Returns `undefined` inside native Capacitor runtimes or localhost origins
* so Firebase uses the project's authorized web domain instead of failing
* with an unauthorized continue URL error.
*/
function resolvePasswordResetContinueUrl(browserLocation, nativeOverride) {
	if (nativeOverride ?? isCapacitorNativeRuntime(browserLocation)) return;
	const loc = browserLocation !== void 0 ? browserLocation : typeof window !== "undefined" ? window.location : null;
	if (!loc?.origin || loc.origin === "null") return void 0;
	const proto = (loc.protocol ?? "").toLowerCase();
	const host = (loc.hostname ?? "").toLowerCase();
	if (proto !== "https:" && proto !== "http:") return void 0;
	if (host === "localhost" || host === "127.0.0.1") return void 0;
	return `${loc.origin}/login`;
}
async function syncNativeStatusBar(isDarkroom) {
	if (!isNativeApp()) return;
	try {
		const { StatusBar, Style } = await __vitePreload(async () => {
			const { StatusBar, Style } = await import("./esm-Bxbq0laW.js");
			return {
				StatusBar,
				Style
			};
		}, __vite__mapDeps([0,1]));
		await StatusBar.setStyle({ style: isDarkroom ? Style.Dark : Style.Light });
		if (getNativePlatform() === "android") await StatusBar.setBackgroundColor({ color: isDarkroom ? "#0E0F12" : "#F8F7F4" });
	} catch {}
}
async function hideNativeSplashScreen() {
	if (!isNativeApp()) return;
	try {
		const { SplashScreen } = await __vitePreload(async () => {
			const { SplashScreen } = await import("./esm-DR41DZ8f.js");
			return { SplashScreen };
		}, __vite__mapDeps([2,1,3]));
		await SplashScreen.hide({ fadeOutDuration: 280 });
	} catch {}
}
/**
* Registers Capacitor native lifecycle listeners (Android hardware back button,
* app foreground resume, and incoming deep links). Safe no-op on web browsers.
*/
function registerNativeLifecycleListeners(handlers) {
	if (!isNativeApp()) return () => {};
	let disposed = false;
	const removers = [];
	(async () => {
		try {
			const { App } = await __vitePreload(async () => {
				const { App } = await import("./esm-D8Dbcy8E.js");
				return { App };
			}, __vite__mapDeps([4,1,3]));
			if (disposed) return;
			if (handlers.onBackButton) {
				const backHandle = await App.addListener("backButton", ({ canGoBack }) => {
					handlers.onBackButton?.(canGoBack);
				});
				if (disposed) await backHandle.remove();
				else removers.push(() => backHandle.remove());
			}
			if (handlers.onAppResume) {
				const stateHandle = await App.addListener("appStateChange", ({ isActive }) => {
					if (isActive) handlers.onAppResume?.();
				});
				if (disposed) await stateHandle.remove();
				else removers.push(() => stateHandle.remove());
			}
			if (handlers.onDeepLink) {
				const urlHandle = await App.addListener("appUrlOpen", ({ url }) => {
					const parsedPath = parseDeepLinkToAppPath(url);
					if (parsedPath) handlers.onDeepLink?.(parsedPath);
				});
				if (disposed) await urlHandle.remove();
				else removers.push(() => urlHandle.remove());
			}
		} catch {}
	})();
	return () => {
		disposed = true;
		for (const remove of removers) remove();
		removers.length = 0;
	};
}
async function minimizeOrExitNativeApp() {
	if (!isNativeApp()) return;
	try {
		const { App } = await __vitePreload(async () => {
			const { App } = await import("./esm-D8Dbcy8E.js");
			return { App };
		}, __vite__mapDeps([4,1,3]));
		if (typeof App.minimizeApp === "function") await App.minimizeApp();
		else await App.exitApp();
	} catch {}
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
	headers.set("X-DuetBooth-Platform", getCapacitorPlatform());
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
	if (!/^https?:\/\//i.test(path) && isNativeApiBaseMissing()) throw new ApiRequestError(503, "MOBILE_API_UNCONFIGURED", "This mobile build is missing its backend URL (VITE_API_BASE_URL). Add VITE_API_BASE_URL=https://<your-render-service>.onrender.com to .env.production.local, run npm run mobile:sync, and rebuild the APK.");
	let response;
	try {
		response = await fetch(resolveApiUrl(path), {
			...init,
			headers,
			signal: controller.signal
		});
	} catch (err) {
		if (timedOut) throw new ApiRequestError(408, "REQUEST_TIMEOUT", "The server took too long to respond. Please check your connection and try again.");
		if (isCapacitorNativeRuntime() && err instanceof TypeError) throw new ApiRequestError(0, "NETWORK_ERROR", "Unable to reach the DuetBooth server. Check your internet connection and confirm your Render backend has https://localhost in CORS_ALLOWED_ORIGINS.");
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
	if (response.status !== 204 && text.trim().length > 0 && data === null) throw new ApiRequestError(502, "INVALID_API_RESPONSE", "The app received a webpage instead of API data. Confirm VITE_API_BASE_URL points to your Render backend URL (not Vercel), run npm run mobile:sync, and rebuild.");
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
		if (isCapacitorNativeRuntime()) throw new Error("Google Sign-In inside the native mobile app requires native OAuth setup. Please sign in with your email and password.");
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
			const bundle = await syncWithBackend(credential.user);
			if (!bundle || !bundle.account) throw new ApiRequestError(502, "INVALID_API_RESPONSE", "Your account was created, but the backend returned an empty profile response. Tap Retry Account Setup to finish.");
			return bundle;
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
			const actionUrl = resolvePasswordResetContinueUrl();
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
var VALID_ACCOUNT_STATUSES = [
	"active",
	"restricted",
	"suspended",
	"disabled",
	"deleted"
];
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
function isAdminRole(role) {
	return role === "admin";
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
// src/components/layout/BrandLogoMark.tsx
/**
* DuetBooth signature monogram: two interlocking studio viewfinder arches
* (warm archival ivory + shutter vermilion) locked around an optical center flash.
*/
function BrandLogoMark({ size = 28, className = "" }) {
	const uid = (0, import_react.useId)().replace(/:/g, "");
	const bgId = `db-bg-${uid}`;
	const roseId = `db-rose-${uid}`;
	const ivoryId = `db-ivory-${uid}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width: size,
		height: size,
		viewBox: "0 0 64 64",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg",
		"aria-hidden": "true",
		className: ["shrink-0 select-none", className].filter(Boolean).join(" "),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
					id: bgId,
					x1: "6",
					y1: "4",
					x2: "58",
					y2: "60",
					gradientUnits: "userSpaceOnUse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "0%",
						stopColor: "#1D1E24"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "100%",
						stopColor: "#0C0D10"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
					id: ivoryId,
					x1: "12",
					y1: "12",
					x2: "40",
					y2: "42",
					gradientUnits: "userSpaceOnUse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "0%",
						stopColor: "#FFFFFF"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "100%",
						stopColor: "#E7E3DC"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
					id: roseId,
					x1: "24",
					y1: "22",
					x2: "54",
					y2: "54",
					gradientUnits: "userSpaceOnUse",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "0%",
							stopColor: "#FB7185"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "55%",
							stopColor: "#F43F5E"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "100%",
							stopColor: "#BE123C"
						})
					]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "2",
				y: "2",
				width: "60",
				height: "60",
				rx: "16",
				fill: `url(#${bgId})`
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "2.75",
				y: "2.75",
				width: "58.5",
				height: "58.5",
				rx: "15.25",
				stroke: "#FFFFFF",
				strokeOpacity: "0.12",
				strokeWidth: "1.5"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M15 20.5C15 16.91 17.91 14 21.5 14H31C38.18 14 44 19.82 44 27V29.5H36.5V27C36.5 23.96 34.04 21.5 31 21.5H22.5V35.5C22.5 38.54 24.96 41 28 41H30.5V48.5H28C20.82 48.5 15 42.68 15 35.5V20.5Z",
				fill: `url(#${ivoryId})`
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M49 43.5C49 47.09 46.09 50 42.5 50H33C25.82 50 20 44.18 20 37V34.5H27.5V37C27.5 40.04 29.96 42.5 33 42.5H41.5V28.5C41.5 25.46 39.04 23 36 23H33.5V15.5H36C43.18 15.5 49 21.32 49 28.5V43.5Z",
				fill: `url(#${roseId})`
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M32 25.5L33.9 30.1L38.5 32L33.9 33.9L32 38.5L30.1 33.9L25.5 32L30.1 30.1L32 25.5Z",
				fill: "#FFFFFF"
			})
		]
	});
}
// src/components/layout/BrandWordmark.tsx
/**
* Single-line geometric brand lockup (monogram + wordmark).
* Adheres strictly to Top Bar Contract: never appends subtitles, badges, or dots.
*/
function BrandWordmark({ to = "/", className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		className: [
			"inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0",
			"hover:opacity-85 transition-opacity duration-150",
			className
		].join(" "),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogoMark, { size: 28 }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "DuetBooth" })]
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
		this.onlineHandler = null;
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
		this.installNetworkListeners();
		if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
		this.openSocket();
	}
	installNetworkListeners() {
		if (typeof window !== "undefined" && !this.onlineHandler) {
			this.onlineHandler = () => {
				if (this.closedManually) return;
				if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
					this.reconnectAttempts = 0;
					this.openSocket();
				}
			};
			window.addEventListener("online", this.onlineHandler);
		}
		if (typeof document !== "undefined" && !this.visibilityHandler) {
			this.visibilityHandler = () => {
				if (this.closedManually || document.visibilityState !== "visible") return;
				if (this.ws && this.ws.readyState === WebSocket.OPEN && this.status === "connected") this.sendRaw({
					type: "ping",
					clientTime: Date.now()
				});
				else if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
					this.reconnectAttempts = 0;
					this.openSocket();
				}
			};
			document.addEventListener("visibilitychange", this.visibilityHandler);
		}
	}
	removeNetworkListeners() {
		if (typeof window !== "undefined" && this.onlineHandler) {
			window.removeEventListener("online", this.onlineHandler);
			this.onlineHandler = null;
		}
		if (typeof document !== "undefined" && this.visibilityHandler) {
			document.removeEventListener("visibilitychange", this.visibilityHandler);
			this.visibilityHandler = null;
		}
	}
	openSocket() {
		if (this.closedManually) return;
		this.clearTimers();
		this.setStatus(this.reconnectAttempts > 0 ? "reconnecting" : "connecting");
		const tokenPromise = this.getToken().catch(() => null);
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
			tokenPromise.then((token) => {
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
	}
	clearHeartbeat() {
		if (this.heartbeatTimer !== null) {
			window.clearInterval(this.heartbeatTimer);
			this.heartbeatTimer = null;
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
		const delayMs = Math.min(4e3, 250 * Math.pow(2, Math.min(4, this.reconnectAttempts - 1)));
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
		this.removeNetworkListeners();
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
if (typeof window !== "undefined" && !isCapacitorNativeRuntime()) {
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
	const [deferredPrompt, setDeferredPrompt] = (0, import_react.useState)(() => isCapacitorNativeRuntime() ? null : cachedDeferredPrompt);
	const [isInstalled, setIsInstalled] = (0, import_react.useState)(() => isCapacitorNativeRuntime());
	const [isIOS, setIsIOS] = (0, import_react.useState)(false);
	const [isAndroid, setIsAndroid] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const checkStandalone = () => isCapacitorNativeRuntime() || window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
		setIsInstalled(checkStandalone());
		const ua = window.navigator.userAgent.toLowerCase();
		const isIOSDevice = /iphone|ipad|ipod/.test(ua) || window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
		setIsIOS(isIOSDevice);
		setIsAndroid(/android/.test(ua));
		if (isCapacitorNativeRuntime()) {
			setDeferredPrompt(null);
			return;
		}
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
// src/lib/studio/filters.ts
var DEFAULT_ADJUSTMENTS = {
	brightness: 0,
	contrast: 0,
	saturation: 0,
	temperature: 0,
	tint: 0,
	exposure: 0,
	highlights: 0,
	shadows: 0
};
var ADJUSTMENT_DEFINITIONS = [
	{
		key: "exposure",
		label: "Exposure",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "EV",
		formatValue: (v) => `${v >= 0 ? "+" : ""}${(v / 50).toFixed(2)} EV`
	},
	{
		key: "brightness",
		label: "Brightness",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "contrast",
		label: "Contrast",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "highlights",
		label: "Highlights",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "shadows",
		label: "Shadows",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "saturation",
		label: "Saturation",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "temperature",
		label: "Temperature",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "tint",
		label: "Tint",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	}
];
var FILTER_PRESETS = [
	{
		id: "original",
		name: "Original",
		shortLabel: "Original",
		description: "Unmodified natural color from your captured frame.",
		swatchGradient: "linear-gradient(135deg, #E8E3DC 0%, #B8B0A6 100%)",
		profile: {
			rgbGain: [
				1,
				1,
				1
			],
			rgbOffset: [
				0,
				0,
				0
			],
			contrast: 1,
			saturation: 1,
			blackLift: 0,
			highlightRollOff: 0,
			shadowTint: [
				0,
				0,
				0
			],
			highlightTint: [
				0,
				0,
				0
			],
			softGlow: 0,
			vignette: 0,
			grain: 0
		}
	},
	{
		id: "warm_film",
		name: "Warm Film",
		shortLabel: "Warm Film",
		description: "Amber-balanced 35mm portrait stock with creamy highlights and gentle grain.",
		swatchGradient: "linear-gradient(135deg, #F0C49A 0%, #B96B48 100%)",
		profile: {
			rgbGain: [
				1.07,
				1.01,
				.91
			],
			rgbOffset: [
				6,
				2,
				-6
			],
			contrast: 1.06,
			saturation: 1.08,
			blackLift: 10,
			highlightRollOff: 6,
			shadowTint: [
				10,
				4,
				-6
			],
			highlightTint: [
				14,
				7,
				-8
			],
			softGlow: .08,
			vignette: .16,
			grain: 6
		}
	},
	{
		id: "soft_matte",
		name: "Soft Matte",
		shortLabel: "Soft Matte",
		description: "Velvety lifted blacks, gentle highlight roll-off, and calm muted tones.",
		swatchGradient: "linear-gradient(135deg, #E2D9CE 0%, #8F867D 100%)",
		profile: {
			rgbGain: [
				1.01,
				1,
				.98
			],
			rgbOffset: [
				2,
				2,
				1
			],
			contrast: .88,
			saturation: .82,
			blackLift: 28,
			highlightRollOff: 16,
			shadowTint: [
				8,
				6,
				8
			],
			highlightTint: [
				4,
				2,
				-2
			],
			softGlow: .12,
			vignette: .08,
			grain: 3
		}
	},
	{
		id: "classic_monochrome",
		name: "Classic Monochrome",
		shortLabel: "Mono",
		description: "Timeless silver-gelatin black & white with crisp tonal separation.",
		swatchGradient: "linear-gradient(135deg, #F2F2F2 0%, #242427 100%)",
		profile: {
			rgbGain: [
				1.02,
				1.02,
				1.02
			],
			rgbOffset: [
				0,
				0,
				0
			],
			contrast: 1.24,
			saturation: 0,
			blackLift: 4,
			highlightRollOff: 4,
			shadowTint: [
				0,
				0,
				0
			],
			highlightTint: [
				0,
				0,
				0
			],
			softGlow: 0,
			vignette: .18,
			grain: 7
		}
	},
	{
		id: "cool_studio",
		name: "Cool Studio",
		shortLabel: "Cool Studio",
		description: "Clean daylight strobe balance with crisp cobalt-tinted shadows.",
		swatchGradient: "linear-gradient(135deg, #CFE2F5 0%, #3F638E 100%)",
		profile: {
			rgbGain: [
				.93,
				1.01,
				1.09
			],
			rgbOffset: [
				-5,
				1,
				8
			],
			contrast: 1.1,
			saturation: .96,
			blackLift: 4,
			highlightRollOff: 2,
			shadowTint: [
				-8,
				2,
				16
			],
			highlightTint: [
				-4,
				2,
				8
			],
			softGlow: 0,
			vignette: .08,
			grain: 0
		}
	},
	{
		id: "golden_hour",
		name: "Golden Hour",
		shortLabel: "Golden Hr",
		description: "Sunlit honey highlights, warm terracotta glow, and rich luminous midtones.",
		swatchGradient: "linear-gradient(135deg, #FBD28B 0%, #D96D36 100%)",
		profile: {
			rgbGain: [
				1.14,
				1.04,
				.84
			],
			rgbOffset: [
				12,
				5,
				-10
			],
			contrast: 1.08,
			saturation: 1.2,
			blackLift: 8,
			highlightRollOff: 6,
			shadowTint: [
				14,
				2,
				-10
			],
			highlightTint: [
				24,
				14,
				-14
			],
			softGlow: .22,
			vignette: .14,
			grain: 2
		}
	},
	{
		id: "vintage_fade",
		name: "Vintage Fade",
		shortLabel: "Vintage",
		description: "Archival 70s print fade with dusty teal shadows and sun-warmed cream whites.",
		swatchGradient: "linear-gradient(135deg, #E8D5B5 0%, #5B736E 100%)",
		profile: {
			rgbGain: [
				1.04,
				1.01,
				.92
			],
			rgbOffset: [
				6,
				4,
				-2
			],
			contrast: .86,
			saturation: .72,
			blackLift: 34,
			highlightRollOff: 20,
			shadowTint: [
				-6,
				12,
				14
			],
			highlightTint: [
				18,
				12,
				-10
			],
			softGlow: .1,
			vignette: .24,
			grain: 11
		}
	},
	{
		id: "high_contrast",
		name: "High Contrast",
		shortLabel: "Hi-Contrast",
		description: "Bold editorial punch with deep shadows, crisp highlights, and vivid color.",
		swatchGradient: "linear-gradient(135deg, #FF7058 0%, #191820 100%)",
		profile: {
			rgbGain: [
				1.03,
				1.02,
				1.03
			],
			rgbOffset: [
				-4,
				-4,
				-4
			],
			contrast: 1.38,
			saturation: 1.22,
			blackLift: 0,
			highlightRollOff: 0,
			shadowTint: [
				-6,
				-6,
				-4
			],
			highlightTint: [
				8,
				8,
				6
			],
			softGlow: 0,
			vignette: .12,
			grain: 0
		}
	},
	{
		id: "soft_glow",
		name: "Soft Glow",
		shortLabel: "Soft Glow",
		description: "Airy pro-mist diffusion with pastel highlight bloom and flattering skin warmth.",
		swatchGradient: "linear-gradient(135deg, #FCE7EC 0%, #D99B9C 100%)",
		profile: {
			rgbGain: [
				1.05,
				1.02,
				1.01
			],
			rgbOffset: [
				10,
				8,
				8
			],
			contrast: .91,
			saturation: .94,
			blackLift: 16,
			highlightRollOff: 10,
			shadowTint: [
				10,
				6,
				10
			],
			highlightTint: [
				16,
				12,
				14
			],
			softGlow: .36,
			vignette: .06,
			grain: 2
		}
	},
	{
		id: "cinematic",
		name: "Cinematic",
		shortLabel: "Cinematic",
		description: "Theatrical teal-shadow and warm-amber highlight split toning with dramatic depth.",
		swatchGradient: "linear-gradient(135deg, #E8A76E 0%, #1D4B5A 100%)",
		profile: {
			rgbGain: [
				1.04,
				1,
				.98
			],
			rgbOffset: [
				-2,
				0,
				2
			],
			contrast: 1.2,
			saturation: 1.04,
			blackLift: 6,
			highlightRollOff: 8,
			shadowTint: [
				-18,
				8,
				22
			],
			highlightTint: [
				22,
				10,
				-14
			],
			softGlow: .06,
			vignette: .28,
			grain: 5
		}
	}
];
function getFilterPreset(id) {
	return FILTER_PRESETS.find((preset) => preset.id === id) ?? FILTER_PRESETS[0];
}
function hasNonDefaultAdjustments(adjustments) {
	return Object.keys(DEFAULT_ADJUSTMENTS).some((key) => adjustments[key] !== DEFAULT_ADJUSTMENTS[key]);
}
// src/lib/studio/pixel-processor.ts
function clamp255(value) {
	if (value <= 0) return 0;
	if (value >= 255) return 255;
	return value;
}
/**
* Deterministic fast hash for repeatable film grain across preview and export renders.
*/
function deterministicNoise(index) {
	let n = index ^ 61 ^ index >>> 16;
	n = n + (n << 3);
	n = n ^ n >>> 4;
	n = Math.imul(n, 668265261);
	n = n ^ n >>> 15;
	return (n >>> 0) / 0xffffffff * 2 - 1;
}
/**
* Applies a Phase 6 FilterColorProfile directly onto an RGBA buffer with smooth 0..100 intensity blending.
* Shared by both Creative Studio and the filter-first Photobooth capture pipeline.
*/
function applyFilterProfileToRgba(rgba, width, height, preset, filterIntensity) {
	const t = Math.max(0, Math.min(100, filterIntensity)) / 100;
	if (t <= 0) return;
	const fGainR = 1 + (preset.rgbGain[0] - 1) * t;
	const fGainG = 1 + (preset.rgbGain[1] - 1) * t;
	const fGainB = 1 + (preset.rgbGain[2] - 1) * t;
	const fOffR = preset.rgbOffset[0] * t;
	const fOffG = preset.rgbOffset[1] * t;
	const fOffB = preset.rgbOffset[2] * t;
	const fContrast = 1 + (preset.contrast - 1) * t;
	const fSat = 1 + (preset.saturation - 1) * t;
	const fBlackLift = preset.blackLift * t;
	const fHighRoll = preset.highlightRollOff * t;
	const fShadowR = preset.shadowTint[0] * t;
	const fShadowG = preset.shadowTint[1] * t;
	const fShadowB = preset.shadowTint[2] * t;
	const fHighR = preset.highlightTint[0] * t;
	const fHighG = preset.highlightTint[1] * t;
	const fHighB = preset.highlightTint[2] * t;
	const fGlow = preset.softGlow * t;
	const fVignette = preset.vignette * t;
	const fGrain = preset.grain * t;
	const invHalfW = width > 1 ? 2 / width : 0;
	const invHalfH = height > 1 ? 2 / height : 0;
	let pixelIndex = 0;
	for (let y = 0; y < height; y++) {
		const ny = y * invHalfH - 1;
		const ny2 = ny * ny;
		for (let x = 0; x < width; x++) {
			const i = pixelIndex * 4;
			let r = rgba[i] * fGainR + fOffR;
			let g = rgba[i + 1] * fGainG + fOffG;
			let b = rgba[i + 2] * fGainB + fOffB;
			if (fContrast !== 1) {
				r = (r - 128) * fContrast + 128;
				g = (g - 128) * fContrast + 128;
				b = (b - 128) * fContrast + 128;
			}
			if (fSat !== 1) {
				const luma = .2126 * r + .7152 * g + .0722 * b;
				r = luma + (r - luma) * fSat;
				g = luma + (g - luma) * fSat;
				b = luma + (b - luma) * fSat;
			}
			const normLuma = clamp255(.2126 * r + .7152 * g + .0722 * b) / 255;
			const shadowWeight = Math.max(0, 1 - normLuma * 1.65);
			const highlightWeight = Math.max(0, (normLuma - .38) / .62);
			r += fShadowR * shadowWeight + fHighR * highlightWeight;
			g += fShadowG * shadowWeight + fHighG * highlightWeight;
			b += fShadowB * shadowWeight + fHighB * highlightWeight;
			if (fGlow > 0) {
				const bloom = Math.pow(normLuma, 1.4) * 34 * fGlow;
				r += bloom;
				g += bloom * .96;
				b += bloom * .94;
			}
			if (fBlackLift > 0 || fHighRoll > 0) {
				const span = (255 - fBlackLift - fHighRoll) / 255;
				r = fBlackLift + clamp255(r) * span;
				g = fBlackLift + clamp255(g) * span;
				b = fBlackLift + clamp255(b) * span;
			}
			if (fVignette > 0) {
				const nx = x * invHalfW - 1;
				const dist2 = nx * nx + ny2;
				if (dist2 > .35) {
					const vigFactor = Math.max(.45, 1 - (dist2 - .35) * fVignette * .85);
					r *= vigFactor;
					g *= vigFactor;
					b *= vigFactor;
				}
			}
			if (fGrain > 0) {
				const noise = deterministicNoise(pixelIndex) * fGrain;
				r += noise;
				g += noise;
				b += noise;
			}
			rgba[i] = clamp255(r);
			rgba[i + 1] = clamp255(g);
			rgba[i + 2] = clamp255(b);
			pixelIndex += 1;
		}
	}
}
/**
* Applies all 8 real-time color adjustments followed by the selected filter preset
* (blended smoothly by filterIntensity 0..100) directly onto an RGBA Uint8ClampedArray.
*
* Pure and DOM-free: runs identically in unit tests, preview canvases, and full-res export canvases.
*/
function applyColorAndFilterPipeline(rgba, width, height, adjustments, filterId, filterIntensity) {
	const hasAdj = hasNonDefaultAdjustments(adjustments);
	const t = Math.max(0, Math.min(100, filterIntensity)) / 100;
	const applyFilter = filterId !== "original" && t > 0;
	if (!hasAdj && !applyFilter) return;
	const preset = getFilterPreset(filterId).profile;
	const exposureGain = Math.pow(2, adjustments.exposure / 50);
	const brightnessOffset = adjustments.brightness * 1.15;
	const contrastFactor = adjustments.contrast >= 0 ? 1 + adjustments.contrast / 100 * 1.15 : 1 + adjustments.contrast / 100 * .72;
	const satFactor = 1 + adjustments.saturation / 100;
	const tempShift = adjustments.temperature * .65;
	const tintShift = adjustments.tint * .55;
	const highlightAdj = adjustments.highlights * .9;
	const shadowAdj = adjustments.shadows * .9;
	const fGainR = 1 + (preset.rgbGain[0] - 1) * t;
	const fGainG = 1 + (preset.rgbGain[1] - 1) * t;
	const fGainB = 1 + (preset.rgbGain[2] - 1) * t;
	const fOffR = preset.rgbOffset[0] * t;
	const fOffG = preset.rgbOffset[1] * t;
	const fOffB = preset.rgbOffset[2] * t;
	const fContrast = 1 + (preset.contrast - 1) * t;
	const fSat = 1 + (preset.saturation - 1) * t;
	const fBlackLift = preset.blackLift * t;
	const fHighRoll = preset.highlightRollOff * t;
	const fShadowR = preset.shadowTint[0] * t;
	const fShadowG = preset.shadowTint[1] * t;
	const fShadowB = preset.shadowTint[2] * t;
	const fHighR = preset.highlightTint[0] * t;
	const fHighG = preset.highlightTint[1] * t;
	const fHighB = preset.highlightTint[2] * t;
	const fGlow = preset.softGlow * t;
	const fVignette = preset.vignette * t;
	const fGrain = preset.grain * t;
	const invHalfW = width > 1 ? 2 / width : 0;
	const invHalfH = height > 1 ? 2 / height : 0;
	let pixelIndex = 0;
	for (let y = 0; y < height; y++) {
		const ny = y * invHalfH - 1;
		const ny2 = ny * ny;
		for (let x = 0; x < width; x++) {
			const i = pixelIndex * 4;
			let r = rgba[i];
			let g = rgba[i + 1];
			let b = rgba[i + 2];
			if (hasAdj) {
				if (adjustments.exposure !== 0) {
					r *= exposureGain;
					g *= exposureGain;
					b *= exposureGain;
				}
				if (adjustments.brightness !== 0) {
					r += brightnessOffset;
					g += brightnessOffset;
					b += brightnessOffset;
				}
				if (adjustments.contrast !== 0) {
					r = (r - 128) * contrastFactor + 128;
					g = (g - 128) * contrastFactor + 128;
					b = (b - 128) * contrastFactor + 128;
				}
				if (adjustments.highlights !== 0 || adjustments.shadows !== 0) {
					const luma = (.2126 * clamp255(r) + .7152 * clamp255(g) + .0722 * clamp255(b)) / 255;
					if (adjustments.highlights !== 0 && luma > .45) {
						const delta = highlightAdj * Math.pow((luma - .45) / .55, 1.35);
						r += delta;
						g += delta;
						b += delta;
					}
					if (adjustments.shadows !== 0 && luma < .55) {
						const delta = shadowAdj * Math.pow((.55 - luma) / .55, 1.35);
						r += delta;
						g += delta;
						b += delta;
					}
				}
				if (adjustments.temperature !== 0) {
					r += tempShift;
					g += tempShift * .14;
					b -= tempShift;
				}
				if (adjustments.tint !== 0) {
					g += tintShift;
					r -= tintShift * .45;
					b -= tintShift * .45;
				}
				if (adjustments.saturation !== 0) {
					const luma = .2126 * r + .7152 * g + .0722 * b;
					r = luma + (r - luma) * satFactor;
					g = luma + (g - luma) * satFactor;
					b = luma + (b - luma) * satFactor;
				}
				r = clamp255(r);
				g = clamp255(g);
				b = clamp255(b);
			}
			if (applyFilter) {
				r = r * fGainR + fOffR;
				g = g * fGainG + fOffG;
				b = b * fGainB + fOffB;
				if (fContrast !== 1) {
					r = (r - 128) * fContrast + 128;
					g = (g - 128) * fContrast + 128;
					b = (b - 128) * fContrast + 128;
				}
				if (fSat !== 1) {
					const luma = .2126 * r + .7152 * g + .0722 * b;
					r = luma + (r - luma) * fSat;
					g = luma + (g - luma) * fSat;
					b = luma + (b - luma) * fSat;
				}
				const normLuma = clamp255(.2126 * r + .7152 * g + .0722 * b) / 255;
				const shadowWeight = Math.max(0, 1 - normLuma * 1.65);
				const highlightWeight = Math.max(0, (normLuma - .38) / .62);
				r += fShadowR * shadowWeight + fHighR * highlightWeight;
				g += fShadowG * shadowWeight + fHighG * highlightWeight;
				b += fShadowB * shadowWeight + fHighB * highlightWeight;
				if (fGlow > 0) {
					const bloom = Math.pow(normLuma, 1.4) * 34 * fGlow;
					r += bloom;
					g += bloom * .96;
					b += bloom * .94;
				}
				if (fBlackLift > 0 || fHighRoll > 0) {
					const span = (255 - fBlackLift - fHighRoll) / 255;
					r = fBlackLift + clamp255(r) * span;
					g = fBlackLift + clamp255(g) * span;
					b = fBlackLift + clamp255(b) * span;
				}
				if (fVignette > 0) {
					const nx = x * invHalfW - 1;
					const dist2 = nx * nx + ny2;
					if (dist2 > .35) {
						const vigFactor = Math.max(.45, 1 - (dist2 - .35) * fVignette * .85);
						r *= vigFactor;
						g *= vigFactor;
						b *= vigFactor;
					}
				}
				if (fGrain > 0) {
					const noise = deterministicNoise(pixelIndex) * fGrain;
					r += noise;
					g += noise;
					b += noise;
				}
			}
			rgba[i] = clamp255(r);
			rgba[i + 1] = clamp255(g);
			rgba[i + 2] = clamp255(b);
			pixelIndex += 1;
		}
	}
}
// src/lib/photobooth/booth-filters.ts
var DEFAULT_BOOTH_FILTER_ID = "original";
/**
* Curated 8-filter preset registry for the filter-first Photobooth experience (v1.3.1).
* Reuses Phase 6 Creative Studio filter profiles and pixel pipeline for consistent
* live camera preview and captured frame rendering.
*/
var BOOTH_FILTERS = [
	{
		id: "original",
		name: "Original",
		shortName: "Original",
		studioPresetId: "original",
		swatchGradient: "linear-gradient(135deg, #E8DFD4 0%, #B8ABA0 100%)",
		cssParams: {
			brightness: 1,
			contrast: 1,
			saturate: 1,
			sepia: 0,
			hueRotateDeg: 0
		},
		profile: getFilterPreset("original").profile
	},
	{
		id: "natural",
		name: "Natural",
		shortName: "Natural",
		studioPresetId: "cool_studio",
		swatchGradient: "linear-gradient(135deg, #F4E6D8 0%, #C99D82 100%)",
		cssParams: {
			brightness: 1.04,
			contrast: 1.04,
			saturate: 1.03,
			sepia: .04,
			hueRotateDeg: 0
		},
		profile: {
			rgbGain: [
				1.03,
				1.02,
				1
			],
			rgbOffset: [
				4,
				3,
				2
			],
			contrast: 1.04,
			saturation: 1.05,
			blackLift: 3,
			highlightRollOff: 3,
			shadowTint: [
				3,
				2,
				0
			],
			highlightTint: [
				5,
				4,
				1
			],
			softGlow: .06,
			vignette: .04,
			grain: 0
		}
	},
	{
		id: "warm",
		name: "Warm",
		shortName: "Warm",
		studioPresetId: "warm_film",
		swatchGradient: "linear-gradient(135deg, #F6C58F 0%, #C66D42 100%)",
		cssParams: {
			brightness: 1.05,
			contrast: 1.06,
			saturate: 1.12,
			sepia: .24,
			hueRotateDeg: -4
		},
		profile: getFilterPreset("warm_film").profile
	},
	{
		id: "vintage",
		name: "Vintage",
		shortName: "Vintage",
		studioPresetId: "vintage_fade",
		swatchGradient: "linear-gradient(135deg, #DFC7A5 0%, #7F6354 100%)",
		cssParams: {
			brightness: 1.03,
			contrast: .92,
			saturate: .82,
			sepia: .34,
			hueRotateDeg: -6
		},
		profile: getFilterPreset("vintage_fade").profile
	},
	{
		id: "soft",
		name: "Soft",
		shortName: "Soft",
		studioPresetId: "soft_matte",
		swatchGradient: "linear-gradient(135deg, #EAE2DB 0%, #B9AEAC 100%)",
		cssParams: {
			brightness: 1.06,
			contrast: .92,
			saturate: .92,
			sepia: .08,
			hueRotateDeg: 0
		},
		profile: getFilterPreset("soft_matte").profile
	},
	{
		id: "vivid",
		name: "Vivid",
		shortName: "Vivid",
		studioPresetId: "high_contrast",
		swatchGradient: "linear-gradient(135deg, #F98B62 0%, #5273D8 100%)",
		cssParams: {
			brightness: 1.03,
			contrast: 1.12,
			saturate: 1.32,
			sepia: 0,
			hueRotateDeg: 0
		},
		profile: {
			rgbGain: [
				1.05,
				1.03,
				1.04
			],
			rgbOffset: [
				2,
				1,
				0
			],
			contrast: 1.12,
			saturation: 1.28,
			blackLift: 0,
			highlightRollOff: 2,
			shadowTint: [
				2,
				0,
				5
			],
			highlightTint: [
				6,
				4,
				-2
			],
			softGlow: .04,
			vignette: .05,
			grain: 0
		}
	},
	{
		id: "bw",
		name: "Black & White",
		shortName: "B&W",
		studioPresetId: "classic_monochrome",
		swatchGradient: "linear-gradient(135deg, #ECECEB 0%, #242327 100%)",
		cssParams: {
			brightness: 1.02,
			contrast: 1.16,
			saturate: 0,
			sepia: 0,
			hueRotateDeg: 0
		},
		profile: getFilterPreset("classic_monochrome").profile
	},
	{
		id: "dreamy",
		name: "Dreamy",
		shortName: "Dreamy",
		studioPresetId: "soft_glow",
		swatchGradient: "linear-gradient(135deg, #FADAD4 0%, #C6A6CF 100%)",
		cssParams: {
			brightness: 1.09,
			contrast: .94,
			saturate: 1.08,
			sepia: .14,
			hueRotateDeg: 6
		},
		profile: getFilterPreset("soft_glow").profile
	}
];
var BOOTH_FILTER_MAP = new Map(BOOTH_FILTERS.map((preset) => [preset.id, preset]));
function getBoothFilter(id) {
	if (id && BOOTH_FILTER_MAP.has(id)) return BOOTH_FILTER_MAP.get(id);
	return BOOTH_FILTER_MAP.get("original");
}
function clampBoothFilterIntensity(value) {
	if (!Number.isFinite(value)) return 85;
	return Math.max(0, Math.min(100, Math.round(value)));
}
/**
* Generates an instant GPU-accelerated CSS filter string for the live camera preview.
* Blends linearly with intensity (0..100) so live preview and baked canvas output stay aligned.
*/
function buildBoothFilterCss(filterId, intensity = 85) {
	const preset = getBoothFilter(filterId);
	const clamped = clampBoothFilterIntensity(intensity);
	if (preset.id === "original" || clamped <= 0) return "none";
	const t = clamped / 100;
	const parts = [];
	const brightness = 1 + (preset.cssParams.brightness - 1) * t;
	const contrast = 1 + (preset.cssParams.contrast - 1) * t;
	const saturate = 1 + (preset.cssParams.saturate - 1) * t;
	const sepia = preset.cssParams.sepia * t;
	const hueRotate = preset.cssParams.hueRotateDeg * t;
	if (Math.abs(brightness - 1) > .005) parts.push(`brightness(${brightness.toFixed(3)})`);
	if (Math.abs(contrast - 1) > .005) parts.push(`contrast(${contrast.toFixed(3)})`);
	if (Math.abs(saturate - 1) > .005) parts.push(`saturate(${saturate.toFixed(3)})`);
	if (sepia > .005) parts.push(`sepia(${sepia.toFixed(3)})`);
	if (Math.abs(hueRotate) > .1) parts.push(`hue-rotate(${hueRotate.toFixed(1)}deg)`);
	return parts.length > 0 ? parts.join(" ") : "none";
}
/**
* Applies the selected booth filter directly to RGBA pixel data using the shared Phase 6 pixel pipeline.
*/
function applyBoothFilterToRgba(rgba, width, height, filterId, intensity = 85) {
	const preset = getBoothFilter(filterId);
	const clamped = clampBoothFilterIntensity(intensity);
	if (preset.id === "original" || clamped <= 0) return;
	applyFilterProfileToRgba(rgba, width, height, preset.profile, clamped);
}
// src/lib/photobooth/camera-effects.ts
var CAMERA_EFFECTS = [
	{
		id: "none",
		name: "Normal",
		shortName: "Normal",
		category: "lens",
		accentHex: "#94A3B8"
	},
	{
		id: "fisheye",
		name: "Fisheye",
		shortName: "Fisheye",
		category: "lens",
		accentHex: "#E0533C"
	},
	{
		id: "quadcam",
		name: "QuadCam",
		shortName: "QuadCam",
		category: "grid",
		accentHex: "#2563EB"
	},
	{
		id: "grid_3x3",
		name: "9-Cam Grid",
		shortName: "9-Cam",
		category: "grid",
		accentHex: "#4F46E5"
	},
	{
		id: "pop_art",
		name: "Pop Art",
		shortName: "Pop Art",
		category: "art",
		accentHex: "#EC4899"
	},
	{
		id: "mirror_h",
		name: "Mirror",
		shortName: "Mirror",
		category: "mirror",
		accentHex: "#0EA5E9"
	},
	{
		id: "mirror_v",
		name: "Reflect",
		shortName: "Reflect",
		category: "mirror",
		accentHex: "#6366F1"
	},
	{
		id: "quad_mirror",
		name: "Quad Mirror",
		shortName: "4-Mirror",
		category: "mirror",
		accentHex: "#8B5CF6"
	},
	{
		id: "kaleidoscope",
		name: "Kaleidoscope",
		shortName: "Kaleido",
		category: "mirror",
		accentHex: "#A855F7"
	},
	{
		id: "bulge",
		name: "Pop Bulge",
		shortName: "Bulge",
		category: "lens",
		accentHex: "#F97316"
	},
	{
		id: "pinch",
		name: "Alien Pinch",
		shortName: "Pinch",
		category: "lens",
		accentHex: "#F59E0B"
	},
	{
		id: "stretch",
		name: "Stretch",
		shortName: "Stretch",
		category: "lens",
		accentHex: "#FB7185"
	},
	{
		id: "swirl",
		name: "Swirl",
		shortName: "Swirl",
		category: "lens",
		accentHex: "#14B8A6"
	},
	{
		id: "tunnel",
		name: "Tunnel",
		shortName: "Tunnel",
		category: "lens",
		accentHex: "#0284C7"
	},
	{
		id: "dent",
		name: "Wobble Wave",
		shortName: "Wobble",
		category: "lens",
		accentHex: "#10B981"
	},
	{
		id: "thermal",
		name: "Thermal",
		shortName: "Thermal",
		category: "art",
		accentHex: "#EF4444"
	},
	{
		id: "xray",
		name: "X-Ray",
		shortName: "X-Ray",
		category: "art",
		accentHex: "#38BDF8"
	},
	{
		id: "night_vision",
		name: "Night Vision",
		shortName: "NightCam",
		category: "art",
		accentHex: "#22C55E"
	},
	{
		id: "comic_sketch",
		name: "Comic Ink",
		shortName: "Sketch",
		category: "art",
		accentHex: "#334155"
	},
	{
		id: "halftone",
		name: "Pop Dots",
		shortName: "Pop Dots",
		category: "art",
		accentHex: "#F43F5E"
	},
	{
		id: "pixelate",
		name: "8-Bit Pixel",
		shortName: "8-Bit",
		category: "art",
		accentHex: "#EAB308"
	},
	{
		id: "rainbow_prism",
		name: "Rainbow Prism",
		shortName: "Prism",
		category: "art",
		accentHex: "#D946EF"
	},
	{
		id: "retro_crt",
		name: "RGB Glitch",
		shortName: "Glitch",
		category: "art",
		accentHex: "#06B6D4"
	},
	{
		id: "upside_down",
		name: "Upside Down",
		shortName: "Flip",
		category: "mirror",
		accentHex: "#64748B"
	}
];
var DEFAULT_CAMERA_EFFECT_ID = "none";
var EFFECT_BY_ID = new Map(CAMERA_EFFECTS.map((e) => [e.id, e]));
function getCameraEffect(id) {
	if (typeof id === "string" && EFFECT_BY_ID.has(id)) return EFFECT_BY_ID.get(id);
	return CAMERA_EFFECTS[0];
}
function clampNorm(v) {
	return v < -1 ? -1 : v > 1 ? 1 : v;
}
/**
* Maps a normalized destination coordinate (nx, ny) in [-1, 1] to a source coordinate
* in [-1, 1] for barrel fisheye distortion (classic WebcamToy ultra-wide lens).
*/
function computeFisheyeSourceCoords(nx, ny) {
	const r = Math.hypot(nx, ny);
	if (r === 0) return {
		sx: 0,
		sy: 0
	};
	const rn = Math.min(1.42, r);
	const factor = Math.pow(rn, 1.62) / rn;
	const zoom = .86;
	return {
		sx: clampNorm(nx * factor * zoom),
		sy: clampNorm(ny * factor * zoom)
	};
}
/**
* Maps a normalized destination coordinate (nx, ny) in [-1, 1] for playful center bulge.
*/
function computeBulgeSourceCoords(nx, ny) {
	const r = Math.hypot(nx, ny);
	const radius = .88;
	if (r === 0 || r >= radius) return {
		sx: nx,
		sy: ny
	};
	const frac = r / radius;
	const scale = Math.pow(frac, 1.85) / frac;
	return {
		sx: clampNorm(nx * scale),
		sy: clampNorm(ny * scale)
	};
}
/**
* Classic WebcamToy center pinch (pulls center inward for playful alien-face squeeze).
*/
function computePinchSourceCoords(nx, ny) {
	const r = Math.hypot(nx, ny);
	const radius = .92;
	if (r === 0 || r >= radius) return {
		sx: nx,
		sy: ny
	};
	const frac = r / radius;
	const scale = Math.pow(frac, .56) / frac;
	return {
		sx: clampNorm(nx * scale),
		sy: clampNorm(ny * scale)
	};
}
/**
* Funhouse horizontal stretch warp (widens center horizontally like a carnival mirror).
*/
function computeStretchSourceCoords(nx, ny) {
	const ax = Math.abs(nx);
	const sx = Math.sign(nx) * Math.pow(ax, 1.68);
	const sy = ny * (.94 + .08 * ax);
	return {
		sx: clampNorm(sx),
		sy: clampNorm(sy)
	};
}
/**
* Maps a normalized destination coordinate (nx, ny) in [-1, 1] for center vortex swirl.
*/
function computeSwirlSourceCoords(nx, ny) {
	const r = Math.hypot(nx, ny);
	const radius = .96;
	if (r === 0 || r >= radius) return {
		sx: nx,
		sy: ny
	};
	const pct = 1 - r / radius;
	const angle = pct * pct * 2.7;
	const cosA = Math.cos(angle);
	const sinA = Math.sin(angle);
	return {
		sx: clampNorm(nx * cosA - ny * sinA),
		sy: clampNorm(nx * sinA + ny * cosA)
	};
}
/**
* Classic WebcamToy Tunnel lens (keeps center clear while stretching outer ring radially into a hyperspace tunnel).
*/
function computeTunnelSourceCoords(nx, ny) {
	const r = Math.hypot(nx, ny);
	const ring = .44;
	if (r <= ring || r === 0) return {
		sx: nx,
		sy: ny
	};
	const factor = ring / r;
	return {
		sx: clampNorm(nx * factor),
		sy: clampNorm(ny * factor)
	};
}
/**
* Playful sinusoidal funhouse wave ripple ("Wobble").
*/
function computeWobbleSourceCoords(nx, ny) {
	const sx = nx + Math.sin(ny * Math.PI * 2.5) * .085;
	const sy = ny + Math.sin(nx * Math.PI * 2) * .055;
	return {
		sx: clampNorm(sx),
		sy: clampNorm(sy)
	};
}
/**
* Maps grayscale luminance (0..255) to an infrared thermal false-color RGB triple.
*/
function mapLuminanceToThermalRgb(lum) {
	const t = Math.max(0, Math.min(1, lum / 255));
	if (t < .25) {
		const u = t / .25;
		return [
			Math.round(14 + u * 54),
			Math.round(8 + u * 22),
			Math.round(70 + u * 145)
		];
	}
	if (t < .5) {
		const u = (t - .25) / .25;
		return [
			Math.round(68 + u * 165),
			Math.round(30 + u * 18),
			Math.round(215 - u * 105)
		];
	}
	if (t < .78) {
		const u = (t - .5) / .28;
		return [
			Math.round(233 + u * 22),
			Math.round(48 + u * 150),
			Math.round(110 - u * 96)
		];
	}
	const u = (t - .78) / .22;
	return [
		255,
		Math.round(198 + u * 57),
		Math.round(14 + u * 220)
	];
}
var THERMAL_LUT = /* @__PURE__ */ new Uint8Array(768);
for (let i = 0; i < 256; i++) {
	const [r, g, b] = mapLuminanceToThermalRgb(i);
	THERMAL_LUT[i * 3] = r;
	THERMAL_LUT[i * 3 + 1] = g;
	THERMAL_LUT[i * 3 + 2] = b;
}
function isGpuFastPathEffect(id) {
	return id === "quadcam" || id === "grid_3x3" || id === "mirror_h" || id === "mirror_v" || id === "quad_mirror" || id === "kaleidoscope" || id === "upside_down";
}
function isWarpLensEffect(id) {
	return id === "fisheye" || id === "bulge" || id === "pinch" || id === "stretch" || id === "swirl" || id === "tunnel" || id === "dent";
}
/**
* Computes crisp, DPR-aware internal canvas dimensions for live camera effects
* without ever upscaling past the camera's true native resolution or starving WebRTC.
*/
function computeCrispPreviewDimensions(options) {
	const { videoWidth, videoHeight, effectId } = options;
	if (videoWidth <= 0 || videoHeight <= 0) return {
		width: 2,
		height: 2
	};
	const nativeMax = Math.max(videoWidth, videoHeight);
	const callerCap = options.maxPreviewWidth ?? 1280;
	const tierCap = isGpuFastPathEffect(effectId) ? Math.min(1280, callerCap) : isWarpLensEffect(effectId) ? Math.min(960, callerCap) : Math.min(800, callerCap);
	const dpr = Math.max(1, Math.min(2, options.devicePixelRatio ?? 1));
	const displayMax = Math.max(options.displayWidth ?? 0, options.displayHeight ?? 0);
	const targetMax = displayMax > 0 ? Math.min(nativeMax, tierCap, Math.max(540, Math.round(displayMax * dpr))) : Math.min(nativeMax, tierCap);
	const adaptive = Math.max(.55, Math.min(1, options.adaptiveScale ?? 1));
	const finalMax = Math.max(2, Math.round(targetMax * adaptive));
	const scale = Math.min(1, finalMax / nativeMax);
	return {
		width: Math.max(2, Math.round(videoWidth * scale)),
		height: Math.max(2, Math.round(videoHeight * scale))
	};
}
/**
* Cached pixel-index lookup tables for radial/geometric warp effects so live preview
* performs a single flat 32-bit word copy per pixel instead of trigonometry every frame.
*/
var warpLutCache = /* @__PURE__ */ new Map();
var MAX_LUT_ENTRIES = 24;
function isWarpEffect(id) {
	return isWarpLensEffect(id);
}
function getWarpLookupTable(effectId, width, height) {
	const key = `${effectId}:${width}x${height}`;
	const cached = warpLutCache.get(key);
	if (cached) return cached;
	const total = width * height;
	const lut = new Int32Array(total);
	const halfW = width * .5;
	const halfH = height * .5;
	const invHalfW = 1 / Math.max(1, halfW);
	const invHalfH = 1 / Math.max(1, halfH);
	const maxX = width - 1;
	const maxY = height - 1;
	for (let y = 0; y < height; y++) {
		const ny = (y - halfH) * invHalfH;
		const rowOff = y * width;
		for (let x = 0; x < width; x++) {
			const nx = (x - halfW) * invHalfW;
			let mapped;
			switch (effectId) {
				case "fisheye":
					mapped = computeFisheyeSourceCoords(nx, ny);
					break;
				case "bulge":
					mapped = computeBulgeSourceCoords(nx, ny);
					break;
				case "pinch":
					mapped = computePinchSourceCoords(nx, ny);
					break;
				case "stretch":
					mapped = computeStretchSourceCoords(nx, ny);
					break;
				case "swirl":
					mapped = computeSwirlSourceCoords(nx, ny);
					break;
				case "tunnel":
					mapped = computeTunnelSourceCoords(nx, ny);
					break;
				case "dent": mapped = computeWobbleSourceCoords(nx, ny);
			}
			const srcX = Math.max(0, Math.min(maxX, Math.round((mapped.sx + 1) * halfW)));
			const srcY = Math.max(0, Math.min(maxY, Math.round((mapped.sy + 1) * halfH)));
			lut[rowOff + x] = srcY * width + srcX;
		}
	}
	if (warpLutCache.size >= MAX_LUT_ENTRIES) {
		const oldest = warpLutCache.keys().next().value;
		if (oldest) warpLutCache.delete(oldest);
	}
	warpLutCache.set(key, lut);
	return lut;
}
function clampByte(v) {
	return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}
/**
* Pure RGBA pixel effect engine. Reads `src` and writes transformed pixels to `dst`.
* Both `src` and `dst` must have length `width * height * 4`.
*/
function applyCameraEffectToRgba(src, dst, width, height, effectId, scratchLumBuf) {
	if (width <= 0 || height <= 0) return;
	if (effectId === "none") {
		dst.set(src);
		return;
	}
	if (isWarpEffect(effectId)) {
		const lut = getWarpLookupTable(effectId, width, height);
		const total = width * height;
		if ((src.byteOffset & 3) === 0 && (dst.byteOffset & 3) === 0 && src.byteLength >= total * 4 && dst.byteLength >= total * 4) {
			const src32 = new Uint32Array(src.buffer, src.byteOffset, total);
			const dst32 = new Uint32Array(dst.buffer, dst.byteOffset, total);
			for (let i = 0; i < total; i++) dst32[i] = src32[lut[i]];
		} else for (let i = 0; i < total; i++) {
			const s = lut[i] * 4;
			const d = i * 4;
			dst[d] = src[s];
			dst[d + 1] = src[s + 1];
			dst[d + 2] = src[s + 2];
			dst[d + 3] = src[s + 3];
		}
		return;
	}
	if (effectId === "mirror_h") {
		const halfW = Math.floor(width / 2);
		for (let y = 0; y < height; y++) {
			const row = y * width;
			for (let x = 0; x < width; x++) {
				const s = (row + (x < halfW ? x : Math.max(0, width - 1 - x))) * 4;
				const d = (row + x) * 4;
				dst[d] = src[s];
				dst[d + 1] = src[s + 1];
				dst[d + 2] = src[s + 2];
				dst[d + 3] = src[s + 3];
			}
		}
		return;
	}
	if (effectId === "mirror_v") {
		const halfH = Math.floor(height / 2);
		for (let y = 0; y < height; y++) {
			const srcRow = (y < halfH ? y : Math.max(0, height - 1 - y)) * width * 4;
			const dstRow = y * width * 4;
			dst.set(src.subarray(srcRow, srcRow + width * 4), dstRow);
		}
		return;
	}
	if (effectId === "upside_down") {
		for (let y = 0; y < height; y++) {
			const srcRow = (height - 1 - y) * width * 4;
			const dstRow = y * width * 4;
			dst.set(src.subarray(srcRow, srcRow + width * 4), dstRow);
		}
		return;
	}
	if (effectId === "kaleidoscope") {
		const halfW = Math.floor(width / 2);
		const halfH = Math.floor(height / 2);
		for (let y = 0; y < height; y++) {
			const srcRow = (y < halfH ? y : Math.max(0, height - 1 - y)) * width;
			const dstRow = y * width;
			for (let x = 0; x < width; x++) {
				const s = (srcRow + (x < halfW ? x : Math.max(0, width - 1 - x))) * 4;
				const d = (dstRow + x) * 4;
				dst[d] = src[s];
				dst[d + 1] = src[s + 1];
				dst[d + 2] = src[s + 2];
				dst[d + 3] = src[s + 3];
			}
		}
		return;
	}
	if (effectId === "quad_mirror") {
		const halfW = Math.max(1, Math.floor(width / 2));
		const halfH = Math.max(1, Math.floor(height / 2));
		for (let y = 0; y < height; y++) {
			const localY = (y < halfH ? 0 : 1) === 0 ? y : height - 1 - y;
			const srcRow = Math.min(height - 1, Math.floor(localY / Math.max(1, halfH) * height)) * width;
			const dstRow = y * width;
			for (let x = 0; x < width; x++) {
				const localX = (x < halfW ? 0 : 1) === 0 ? x : width - 1 - x;
				const s = (srcRow + Math.min(width - 1, Math.floor(localX / Math.max(1, halfW) * width))) * 4;
				const d = (dstRow + x) * 4;
				dst[d] = src[s];
				dst[d + 1] = src[s + 1];
				dst[d + 2] = src[s + 2];
				dst[d + 3] = src[s + 3];
			}
		}
		return;
	}
	if (effectId === "grid_3x3") {
		const tileW = Math.max(1, Math.floor(width / 3));
		const tileH = Math.max(1, Math.floor(height / 3));
		for (let y = 0; y < height; y++) {
			const ty = Math.min(2, Math.floor(y / tileH));
			const localY = y - ty * tileH;
			const isYSeam = ty > 0 && localY === 0 || ty < 2 && localY === tileH - 1;
			const srcRow = Math.min(height - 1, Math.floor(localY / tileH * height)) * width;
			const dstRow = y * width;
			for (let x = 0; x < width; x++) {
				const tx = Math.min(2, Math.floor(x / tileW));
				const localX = x - tx * tileW;
				const d = (dstRow + x) * 4;
				if (isYSeam || tx > 0 && localX === 0 || tx < 2 && localX === tileW - 1) {
					dst[d] = 248;
					dst[d + 1] = 246;
					dst[d + 2] = 242;
					dst[d + 3] = 255;
					continue;
				}
				const s = (srcRow + Math.min(width - 1, Math.floor(localX / tileW * width))) * 4;
				dst[d] = src[s];
				dst[d + 1] = src[s + 1];
				dst[d + 2] = src[s + 2];
				dst[d + 3] = src[s + 3];
			}
		}
		return;
	}
	if (effectId === "quadcam" || effectId === "pop_art") {
		const halfW = Math.max(1, Math.floor(width / 2));
		const halfH = Math.max(1, Math.floor(height / 2));
		const popPalettes = [
			[[
				42,
				18,
				92
			], [
				255,
				112,
				178
			]],
			[[
				14,
				62,
				108
			], [
				76,
				236,
				224
			]],
			[[
				116,
				22,
				54
			], [
				255,
				224,
				72
			]],
			[[
				24,
				78,
				52
			], [
				178,
				252,
				110
			]]
		];
		for (let y = 0; y < height; y++) {
			const qy = y < halfH ? 0 : 1;
			const localY = qy === 0 ? y : y - halfH;
			const tileH = qy === 0 ? halfH : height - halfH;
			const sy = Math.min(height - 1, Math.floor(localY / Math.max(1, tileH) * height));
			const dstRow = y * width;
			const srcRow = sy * width;
			for (let x = 0; x < width; x++) {
				const d = (dstRow + x) * 4;
				if (Math.abs(x - halfW) <= 1 || Math.abs(y - halfH) <= 1) {
					dst[d] = 248;
					dst[d + 1] = 246;
					dst[d + 2] = 242;
					dst[d + 3] = 255;
					continue;
				}
				const qx = x < halfW ? 0 : 1;
				const localX = qx === 0 ? x : x - halfW;
				const tileW = qx === 0 ? halfW : width - halfW;
				const s = (srcRow + Math.min(width - 1, Math.floor(localX / Math.max(1, tileW) * width))) * 4;
				if (effectId === "quadcam") {
					dst[d] = src[s];
					dst[d + 1] = src[s + 1];
					dst[d + 2] = src[s + 2];
					dst[d + 3] = src[s + 3];
				} else {
					const lum = src[s] * 77 + src[s + 1] * 150 + src[s + 2] * 29 >> 8;
					const t = Math.max(0, Math.min(1, lum / 255 - .16) * 1.42);
					const [dark, light] = popPalettes[qy * 2 + qx];
					dst[d] = clampByte(dark[0] + (light[0] - dark[0]) * t);
					dst[d + 1] = clampByte(dark[1] + (light[1] - dark[1]) * t);
					dst[d + 2] = clampByte(dark[2] + (light[2] - dark[2]) * t);
					dst[d + 3] = src[s + 3];
				}
			}
		}
		return;
	}
	if (effectId === "thermal") {
		for (let i = 0; i < src.length; i += 4) {
			const off = (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29 >> 8) * 3;
			dst[i] = THERMAL_LUT[off];
			dst[i + 1] = THERMAL_LUT[off + 1];
			dst[i + 2] = THERMAL_LUT[off + 2];
			dst[i + 3] = src[i + 3];
		}
		return;
	}
	if (effectId === "xray") {
		for (let i = 0; i < src.length; i += 4) {
			const inv = 255 - (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29 >> 8);
			dst[i] = Math.round(inv * .28);
			dst[i + 1] = clampByte(inv * .88 + 14);
			dst[i + 2] = clampByte(inv * 1.15 + 24);
			dst[i + 3] = src[i + 3];
		}
		return;
	}
	if (effectId === "night_vision") {
		const cx = width * .5;
		const cy = height * .5;
		const invMaxR2 = 1 / Math.max(1, cx * cx + cy * cy);
		for (let y = 0; y < height; y++) {
			const dy = y - cy;
			const scan = y % 2 === 0 ? 1.06 : .84;
			const row = y * width;
			for (let x = 0; x < width; x++) {
				const dx = x - cx;
				const vig = Math.max(.32, 1 - (dx * dx + dy * dy) * invMaxR2 * .72);
				const i = (row + x) * 4;
				const lum = src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29 >> 8;
				const boosted = Math.min(255, lum * 1.28 * scan * vig);
				dst[i] = Math.round(boosted * .14);
				dst[i + 1] = clampByte(boosted * 1.08 + 8);
				dst[i + 2] = Math.round(boosted * .24);
				dst[i + 3] = src[i + 3];
			}
		}
		return;
	}
	if (effectId === "pixelate") {
		const block = Math.max(4, Math.round(Math.min(width, height) / 36));
		for (let by = 0; by < height; by += block) {
			const sy = Math.min(height - 1, by + (block >> 1));
			const maxY = Math.min(height, by + block);
			for (let bx = 0; bx < width; bx += block) {
				const sx = Math.min(width - 1, bx + (block >> 1));
				const s = (sy * width + sx) * 4;
				const r = src[s] & 240;
				const g = src[s + 1] & 240;
				const b = src[s + 2] & 240;
				const a = src[s + 3];
				const maxX = Math.min(width, bx + block);
				for (let y = by; y < maxY; y++) {
					let d = (y * width + bx) * 4;
					for (let x = bx; x < maxX; x++, d += 4) {
						dst[d] = r;
						dst[d + 1] = g;
						dst[d + 2] = b;
						dst[d + 3] = a;
					}
				}
			}
		}
		return;
	}
	if (effectId === "halftone") {
		const cell = Math.max(5, Math.round(Math.min(width, height) / 44));
		const half = cell * .5;
		for (let y = 0; y < height; y++) {
			const cy = Math.floor(y / cell) * cell + half;
			const dy = y - cy;
			const sampleY = Math.min(height - 1, Math.floor(cy));
			const row = y * width;
			const sampleRow = sampleY * width;
			for (let x = 0; x < width; x++) {
				const cx = Math.floor(x / cell) * cell + half;
				const dx = x - cx;
				const s = (sampleRow + Math.min(width - 1, Math.floor(cx))) * 4;
				const dotR = (1 - (src[s] * 77 + src[s + 1] * 150 + src[s + 2] * 29 >> 8) / 255) * half * 1.18;
				const d = (row + x) * 4;
				if (dx * dx + dy * dy <= dotR * dotR) {
					dst[d] = Math.round(src[s] * .42 + 18);
					dst[d + 1] = Math.round(src[s + 1] * .32 + 14);
					dst[d + 2] = Math.round(src[s + 2] * .52 + 32);
				} else {
					dst[d] = 250;
					dst[d + 1] = 244;
					dst[d + 2] = 232;
				}
				dst[d + 3] = src[d + 3];
			}
		}
		return;
	}
	if (effectId === "rainbow_prism") {
		const invSpan = 1 / Math.max(1, width + height);
		const shift = Math.max(2, Math.round(width * .008));
		for (let y = 0; y < height; y++) {
			const row = y * width;
			for (let x = 0; x < width; x++) {
				const t = (x + y) * invSpan * 6.283185;
				const pr = 128 + 127 * Math.sin(t);
				const pg = 128 + 127 * Math.sin(t + 2.0944);
				const pb = 128 + 127 * Math.sin(t + 4.1888);
				const rx = Math.max(0, x - shift);
				const bx = Math.min(width - 1, x + shift);
				const rIdx = (row + rx) * 4;
				const gIdx = (row + x) * 4;
				const bIdx = (row + bx) * 4;
				dst[gIdx] = clampByte(src[rIdx] * .72 + pr * .34);
				dst[gIdx + 1] = clampByte(src[gIdx + 1] * .72 + pg * .34);
				dst[gIdx + 2] = clampByte(src[bIdx + 2] * .72 + pb * .34);
				dst[gIdx + 3] = src[gIdx + 3];
			}
		}
		return;
	}
	if (effectId === "comic_sketch") {
		const pixelCount = width * height;
		const lumBuf = scratchLumBuf && scratchLumBuf.length === pixelCount ? scratchLumBuf : new Uint8Array(pixelCount);
		for (let i = 0, p = 0; i < src.length; i += 4, p++) lumBuf[p] = src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29 >> 8;
		for (let y = 0; y < height; y++) {
			const yPrev = y > 0 ? y - 1 : 0;
			const yNext = y < height - 1 ? y + 1 : height - 1;
			for (let x = 0; x < width; x++) {
				const xPrev = x > 0 ? x - 1 : 0;
				const xNext = x < width - 1 ? x + 1 : width - 1;
				const gx = Math.abs(lumBuf[y * width + xNext] - lumBuf[y * width + xPrev]);
				const gy = Math.abs(lumBuf[yNext * width + x] - lumBuf[yPrev * width + x]);
				const edge = Math.min(255, (gx + gy) * 2.6);
				const baseLum = lumBuf[y * width + x];
				const ink = Math.max(18, Math.round((baseLum > 165 ? 250 : baseLum > 95 ? 222 : 168) - edge * .92));
				const d = (y * width + x) * 4;
				dst[d] = ink;
				dst[d + 1] = Math.max(16, ink - 3);
				dst[d + 2] = Math.max(14, ink - 8);
				dst[d + 3] = src[d + 3];
			}
		}
		return;
	}
	if (effectId === "retro_crt") {
		const shift = Math.max(2, Math.round(width * .011));
		for (let y = 0; y < height; y++) {
			const row = y * width;
			const scanline = y % 3 === 0 ? .82 : 1.03;
			for (let x = 0; x < width; x++) {
				const rx = Math.max(0, x - shift);
				const bx = Math.min(width - 1, x + shift);
				const rIdx = (row + rx) * 4;
				const gIdx = (row + x) * 4;
				const bIdx = (row + bx) * 4;
				dst[gIdx] = clampByte(src[rIdx] * scanline);
				dst[gIdx + 1] = clampByte(src[gIdx + 1] * scanline);
				dst[gIdx + 2] = clampByte(src[bIdx + 2] * scanline);
				dst[gIdx + 3] = src[gIdx + 3];
			}
		}
	}
}
function getScratchCanvas(width, height, scratch) {
	if (typeof document === "undefined") return null;
	let canvas = scratch?.scratchCanvas ?? null;
	let ephemeral = false;
	if (!canvas) {
		canvas = document.createElement("canvas");
		if (scratch) scratch.scratchCanvas = canvas;
		else ephemeral = true;
	}
	if (canvas.width !== width || canvas.height !== height) {
		canvas.width = width;
		canvas.height = height;
	}
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	return {
		canvas,
		ctx,
		ephemeral
	};
}
/**
* Applies any WebcamToy-style camera effect onto a 2D canvas.
* Uses GPU-native `drawImage` fast paths for tiling & mirror effects to keep dual live sessions
* silky smooth without blocking WebRTC or WebSocket heartbeats.
*/
function applyCameraEffectToCanvas(ctx, width, height, effectId, scratch) {
	if (effectId === "none" || width <= 0 || height <= 0) return;
	if (isGpuFastPathEffect(effectId)) {
		const temp = getScratchCanvas(width, height, scratch);
		if (temp) {
			const { canvas: snap, ctx: snapCtx, ephemeral } = temp;
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			snapCtx.imageSmoothingEnabled = true;
			snapCtx.imageSmoothingQuality = "high";
			snapCtx.clearRect(0, 0, width, height);
			snapCtx.drawImage(ctx.canvas, 0, 0, width, height);
			if (effectId === "quadcam") {
				const halfW = Math.floor(width / 2);
				const halfH = Math.floor(height / 2);
				ctx.clearRect(0, 0, width, height);
				ctx.drawImage(snap, 0, 0, width, height, 0, 0, halfW, halfH);
				ctx.drawImage(snap, 0, 0, width, height, halfW, 0, width - halfW, halfH);
				ctx.drawImage(snap, 0, 0, width, height, 0, halfH, halfW, height - halfH);
				ctx.drawImage(snap, 0, 0, width, height, halfW, halfH, width - halfW, height - halfH);
				const seam = Math.max(2, Math.round(Math.min(width, height) * .004));
				ctx.fillStyle = "#F8F6F2";
				ctx.fillRect(halfW - Math.floor(seam / 2), 0, seam, height);
				ctx.fillRect(0, halfH - Math.floor(seam / 2), width, seam);
			} else if (effectId === "grid_3x3") {
				const cw = width / 3;
				const ch = height / 3;
				ctx.clearRect(0, 0, width, height);
				for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.drawImage(snap, 0, 0, width, height, c * cw, r * ch, cw, ch);
				const seam = Math.max(2, Math.round(Math.min(width, height) * .004));
				ctx.fillStyle = "#F8F6F2";
				ctx.fillRect(Math.round(cw) - Math.floor(seam / 2), 0, seam, height);
				ctx.fillRect(Math.round(cw * 2) - Math.floor(seam / 2), 0, seam, height);
				ctx.fillRect(0, Math.round(ch) - Math.floor(seam / 2), width, seam);
				ctx.fillRect(0, Math.round(ch * 2) - Math.floor(seam / 2), width, seam);
			} else if (effectId === "mirror_h") {
				const halfW = Math.floor(width / 2);
				ctx.save();
				ctx.translate(width, 0);
				ctx.scale(-1, 1);
				ctx.drawImage(snap, 0, 0, halfW, height, 0, 0, width - halfW, height);
				ctx.restore();
			} else if (effectId === "mirror_v") {
				const halfH = Math.floor(height / 2);
				ctx.save();
				ctx.translate(0, height);
				ctx.scale(1, -1);
				ctx.drawImage(snap, 0, 0, width, halfH, 0, 0, width, height - halfH);
				ctx.restore();
			} else if (effectId === "upside_down") {
				ctx.save();
				ctx.clearRect(0, 0, width, height);
				ctx.translate(0, height);
				ctx.scale(1, -1);
				ctx.drawImage(snap, 0, 0, width, height);
				ctx.restore();
			} else if (effectId === "kaleidoscope") {
				const halfW = Math.floor(width / 2);
				const halfH = Math.floor(height / 2);
				ctx.save();
				ctx.translate(width, 0);
				ctx.scale(-1, 1);
				ctx.drawImage(snap, 0, 0, halfW, halfH, 0, 0, width - halfW, halfH);
				ctx.restore();
				snapCtx.clearRect(0, 0, width, height);
				snapCtx.drawImage(ctx.canvas, 0, 0, width, height);
				ctx.save();
				ctx.translate(0, height);
				ctx.scale(1, -1);
				ctx.drawImage(snap, 0, 0, width, halfH, 0, 0, width, height - halfH);
				ctx.restore();
			} else if (effectId === "quad_mirror") {
				const halfW = Math.floor(width / 2);
				const halfH = Math.floor(height / 2);
				ctx.clearRect(0, 0, width, height);
				ctx.drawImage(snap, 0, 0, width, height, 0, 0, halfW, halfH);
				ctx.save();
				ctx.translate(width, 0);
				ctx.scale(-1, 1);
				ctx.drawImage(snap, 0, 0, width, height, 0, 0, width - halfW, halfH);
				ctx.restore();
				ctx.save();
				ctx.translate(0, height);
				ctx.scale(1, -1);
				ctx.drawImage(snap, 0, 0, width, height, 0, 0, halfW, height - halfH);
				ctx.restore();
				ctx.save();
				ctx.translate(width, height);
				ctx.scale(-1, -1);
				ctx.drawImage(snap, 0, 0, width, height, 0, 0, width - halfW, height - halfH);
				ctx.restore();
			}
			if (ephemeral) {
				snap.width = 0;
				snap.height = 0;
			}
			return;
		}
	}
	const imgData = ctx.getImageData(0, 0, width, height);
	const byteLen = imgData.data.length;
	let srcCopy = scratch?.srcBuffer ?? null;
	if (!srcCopy || srcCopy.length !== byteLen) {
		srcCopy = new Uint8ClampedArray(byteLen);
		if (scratch) scratch.srcBuffer = srcCopy;
	}
	srcCopy.set(imgData.data);
	let lumBuf = scratch?.lumBuffer ?? null;
	if (effectId === "comic_sketch") {
		const pixelCount = width * height;
		if (!lumBuf || lumBuf.length !== pixelCount) {
			lumBuf = new Uint8Array(pixelCount);
			if (scratch) scratch.lumBuffer = lumBuf;
		}
	}
	applyCameraEffectToRgba(srcCopy, imgData.data, width, height, effectId, lumBuf);
	ctx.putImageData(imgData, 0, 0);
}
// src/lib/photobooth/layouts.ts
function slot(index, label, canvasWidth, canvasHeight, pxX, pxY, pxW, pxH) {
	return {
		index,
		label,
		x: pxX / canvasWidth,
		y: pxY / canvasHeight,
		w: pxW / canvasWidth,
		h: pxH / canvasHeight,
		aspectRatio: pxW / pxH
	};
}
/**
* Authoritative registry of all 14 distinct DuetBooth photobooth layouts.
* Drives both UI layout selector previews and the PhotoCompositionService / Studio canvas engines.
*/
var PHOTOBOOTH_LAYOUTS = [
	{
		id: "single_portrait",
		name: "Single Portrait",
		category: "Solo",
		description: "Generous single-shot studio portrait framed with classic gallery breathing room.",
		shotCount: 1,
		canvasWidth: 1080,
		canvasHeight: 1350,
		aspectRatioLabel: "1 shot · 4:5",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · STUDIO PORTRAIT",
		slots: [slot(0, "Hero Portrait", 1080, 1350, 56, 56, 968, 1140)]
	},
	{
		id: "classic_vertical_strip",
		name: "Classic Vertical Strip",
		category: "Strip",
		description: "Two generous stacked booth portraits with balanced studio margins.",
		shotCount: 2,
		canvasWidth: 720,
		canvasHeight: 1320,
		aspectRatioLabel: "2 shots · 6:11",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · CLASSIC STRIP",
		slots: [slot(0, "Top Frame", 720, 1320, 48, 56, 624, 540), slot(1, "Bottom Frame", 720, 1320, 48, 624, 624, 540)]
	},
	{
		id: "two_photo_horizontal",
		name: "Two-Photo Horizontal",
		category: "Duet",
		description: "Side-by-side landscape diptych tailored for paired moments.",
		shotCount: 2,
		canvasWidth: 1440,
		canvasHeight: 900,
		aspectRatioLabel: "2 shots · 16:10",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · HORIZONTAL DIPTYCH",
		slots: [slot(0, "Left Panel", 1440, 900, 48, 56, 656, 720), slot(1, "Right Panel", 1440, 900, 736, 56, 656, 720)]
	},
	{
		id: "three_photo_vertical",
		name: "Three-Photo Vertical Strip",
		category: "Strip",
		description: "Three sequential cinema frames stacked into a classic tall strip.",
		shotCount: 3,
		canvasWidth: 680,
		canvasHeight: 1640,
		aspectRatioLabel: "3 shots · 2:5",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · TRIO STRIP",
		slots: [
			slot(0, "Shot 1", 680, 1640, 44, 48, 592, 468),
			slot(1, "Shot 2", 680, 1640, 44, 540, 592, 468),
			slot(2, "Shot 3", 680, 1640, 44, 1032, 592, 468)
		]
	},
	{
		id: "three_photo_horizontal",
		name: "Cinema Triptych",
		category: "Duet",
		description: "Three side-by-side editorial panels across a wide panoramic print.",
		shotCount: 3,
		canvasWidth: 1680,
		canvasHeight: 780,
		aspectRatioLabel: "3 shots · 21:10",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · CINEMA TRIPTYCH",
		slots: [
			slot(0, "Left Frame", 1680, 780, 48, 48, 508, 612),
			slot(1, "Center Frame", 1680, 780, 586, 48, 508, 612),
			slot(2, "Right Frame", 1680, 780, 1124, 48, 508, 612)
		]
	},
	{
		id: "four_photo_grid",
		name: "Four-Photo Grid",
		category: "Grid",
		description: "Crisp 2×2 square contact sheet showing all four expressions at once.",
		shotCount: 4,
		canvasWidth: 1200,
		canvasHeight: 1280,
		aspectRatioLabel: "4 shots · 15:16",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · 2×2 CONTACT GRID",
		slots: [
			slot(0, "Top Left", 1200, 1280, 48, 48, 536, 536),
			slot(1, "Top Right", 1200, 1280, 616, 48, 536, 536),
			slot(2, "Bottom Left", 1200, 1280, 48, 616, 536, 536),
			slot(3, "Bottom Right", 1200, 1280, 616, 616, 536, 536)
		]
	},
	{
		id: "four_photo_vertical_strip",
		name: "Four-Photo Vertical Strip",
		category: "Strip",
		description: "Signature 1×4 arcade photobooth strip with four crisp frames.",
		shotCount: 4,
		canvasWidth: 640,
		canvasHeight: 1920,
		aspectRatioLabel: "4 shots · 1:3",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · FOUR-FRAME STRIP",
		slots: [
			slot(0, "Frame 1", 640, 1920, 40, 44, 560, 420),
			slot(1, "Frame 2", 640, 1920, 40, 488, 560, 420),
			slot(2, "Frame 3", 640, 1920, 40, 932, 560, 420),
			slot(3, "Frame 4", 640, 1920, 40, 1376, 560, 420)
		]
	},
	{
		id: "four_photo_wide_strip",
		name: "Wide Filmstrip",
		category: "Strip",
		description: "Four sequential horizontal frames arranged like an uncut 35mm roll.",
		shotCount: 4,
		canvasWidth: 1840,
		canvasHeight: 680,
		aspectRatioLabel: "4 shots · 27:10",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · WIDE FILMSTRIP",
		slots: [
			slot(0, "Roll 1", 1840, 680, 44, 48, 418, 512),
			slot(1, "Roll 2", 1840, 680, 488, 48, 418, 512),
			slot(2, "Roll 3", 1840, 680, 932, 48, 418, 512),
			slot(3, "Roll 4", 1840, 680, 1376, 48, 418, 512)
		]
	},
	{
		id: "asymmetric_editorial",
		name: "Asymmetric Editorial",
		category: "Editorial",
		description: "Dominant tall feature portrait paired with two stacked side studies.",
		shotCount: 3,
		canvasWidth: 1320,
		canvasHeight: 1060,
		aspectRatioLabel: "3 shots · 5:4",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · EDITORIAL SPREAD",
		slots: [
			slot(0, "Feature Hero", 1320, 1060, 48, 48, 760, 888),
			slot(1, "Side Upper", 1320, 1060, 836, 48, 436, 430),
			slot(2, "Side Lower", 1320, 1060, 836, 506, 436, 430)
		]
	},
	{
		id: "two_column_collage",
		name: "Two-Column Collage",
		category: "Collage",
		description: "Staggered two-column editorial mosaic mixing tall and compact frames.",
		shotCount: 4,
		canvasWidth: 1200,
		canvasHeight: 1400,
		aspectRatioLabel: "4 shots · 6:7",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · TWO-COLUMN COLLAGE",
		slots: [
			slot(0, "Left Tall", 1200, 1400, 48, 48, 536, 740),
			slot(1, "Right Compact", 1200, 1400, 616, 48, 536, 480),
			slot(2, "Left Compact", 1200, 1400, 48, 816, 536, 464),
			slot(3, "Right Tall", 1200, 1400, 616, 556, 536, 724)
		]
	},
	{
		id: "five_photo_bento",
		name: "Five-Shot Bento",
		category: "Collage",
		description: "Wide lead cover shot crowning a crisp 2×2 set of candid reactions.",
		shotCount: 5,
		canvasWidth: 1200,
		canvasHeight: 1520,
		aspectRatioLabel: "5 shots · 4:5",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · BENTO BOARD",
		slots: [
			slot(0, "Lead Cover", 1200, 1520, 48, 48, 1104, 520),
			slot(1, "Bento 2", 1200, 1520, 48, 596, 538, 384),
			slot(2, "Bento 3", 1200, 1520, 614, 596, 538, 384),
			slot(3, "Bento 4", 1200, 1520, 48, 1008, 538, 384),
			slot(4, "Bento 5", 1200, 1520, 614, 1008, 538, 384)
		]
	},
	{
		id: "six_photo_grid",
		name: "2×3 Purikura Grid",
		category: "Grid",
		description: "Classic Japanese 2×3 sticker-sheet print with six matching frames.",
		shotCount: 6,
		canvasWidth: 1120,
		canvasHeight: 1620,
		aspectRatioLabel: "6 shots · 2:3",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · 2×3 PURIKURA SHEET",
		slots: [
			slot(0, "Pose 1", 1120, 1620, 48, 48, 498, 456),
			slot(1, "Pose 2", 1120, 1620, 574, 48, 498, 456),
			slot(2, "Pose 3", 1120, 1620, 48, 532, 498, 456),
			slot(3, "Pose 4", 1120, 1620, 574, 532, 498, 456),
			slot(4, "Pose 5", 1120, 1620, 48, 1016, 498, 456),
			slot(5, "Pose 6", 1120, 1620, 574, 1016, 498, 456)
		]
	},
	{
		id: "premium_six_story",
		name: "Studio Multi-Shot Story",
		category: "Multi-Shot",
		description: "Six-shot contact board pairing a wide panoramic header with five story frames.",
		shotCount: 6,
		canvasWidth: 1260,
		canvasHeight: 1580,
		aspectRatioLabel: "6 shots · 4:5",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · STUDIO STORYBOARD",
		slots: [
			slot(0, "Opening Panorama", 1260, 1580, 48, 48, 1164, 420),
			slot(1, "Story 2", 1260, 1580, 48, 496, 568, 444),
			slot(2, "Story 3", 1260, 1580, 644, 496, 568, 444),
			slot(3, "Story 4", 1260, 1580, 48, 968, 370, 468),
			slot(4, "Story 5", 1260, 1580, 445, 968, 370, 468),
			slot(5, "Finale", 1260, 1580, 842, 968, 370, 468)
		]
	},
	{
		id: "nine_photo_contact_sheet",
		name: "3×3 Contact Sheet",
		category: "Multi-Shot",
		description: "Nine-frame darkroom contact grid built for rapid-fire sequences.",
		shotCount: 9,
		canvasWidth: 1320,
		canvasHeight: 1400,
		aspectRatioLabel: "9 shots · 3×3",
		backgroundColor: "#FAF9F6",
		slotBackgroundColor: "#ECE9E2",
		borderColor: "#DCD7CE",
		footerLabel: "DUETBOOTH · 3×3 CONTACT SHEET",
		slots: [
			slot(0, "Frame 1", 1320, 1400, 48, 48, 392, 392),
			slot(1, "Frame 2", 1320, 1400, 464, 48, 392, 392),
			slot(2, "Frame 3", 1320, 1400, 880, 48, 392, 392),
			slot(3, "Frame 4", 1320, 1400, 48, 464, 392, 392),
			slot(4, "Frame 5", 1320, 1400, 464, 464, 392, 392),
			slot(5, "Frame 6", 1320, 1400, 880, 464, 392, 392),
			slot(6, "Frame 7", 1320, 1400, 48, 880, 392, 392),
			slot(7, "Frame 8", 1320, 1400, 464, 880, 392, 392),
			slot(8, "Frame 9", 1320, 1400, 880, 880, 392, 392)
		]
	}
];
var LAYOUT_BY_ID = new Map(PHOTOBOOTH_LAYOUTS.map((layout) => [layout.id, layout]));
var DEFAULT_PHOTOBOOTH_LAYOUT_ID = "four_photo_vertical_strip";
function isValidPhotoboothLayoutId(value) {
	return typeof value === "string" && LAYOUT_BY_ID.has(value);
}
function getPhotoboothLayout(id) {
	const found = LAYOUT_BY_ID.get(id);
	if (!found) throw new Error(`Unknown photobooth layout: ${id}`);
	return found;
}
// src/lib/photobooth/workspace-state.ts
var CAMERA_DOCK_TABS = [
	{
		id: "effects",
		label: "Effects"
	},
	{
		id: "filters",
		label: "Filters"
	},
	{
		id: "layout",
		label: "Layout"
	},
	{
		id: "timer",
		label: "Timer"
	}
];
/**
* Pure view-model helper for the Unified Camera Workspace capture bar.
* Guarantees consistent, short, user-friendly labels across Solo, Together Booth,
* and Random Match without technical jargon.
*/
function derivePrimaryCaptureCta(input) {
	const { mode, snapshot, localCameraEnabled, dataChannelOpen, peerDisplayName } = input;
	const friendName = peerDisplayName?.trim() || "your friend";
	if (snapshot.state === "countdown" || snapshot.state === "capturing") {
		const shotNum = (snapshot.activeShotIndex ?? 0) + 1;
		return {
			kind: "cancel",
			label: "Cancel",
			helperText: snapshot.state === "capturing" ? `Photo ${shotNum} of ${snapshot.shotCount}` : snapshot.countdownDisplaySecond === 0 ? "Smile!" : `Photo ${shotNum} of ${snapshot.shotCount}`,
			disabled: false,
			tone: "destructive"
		};
	}
	if (snapshot.state === "waiting_for_participant") return {
		kind: "cancel",
		label: "Cancel",
		helperText: "Waiting for your friend...",
		disabled: false,
		tone: "secondary"
	};
	if (snapshot.state === "preparing" || snapshot.state === "ready") {
		if (snapshot.localReady && !snapshot.remoteReady) return {
			kind: "unmark_ready",
			label: "You're ready!",
			helperText: "Waiting for your friend...",
			disabled: false,
			tone: "secondary"
		};
		if (!snapshot.localReady && snapshot.remoteReady) return {
			kind: "mark_ready",
			label: "Take Photo",
			helperText: `${friendName} is ready`,
			disabled: false,
			tone: "shutter"
		};
		if (snapshot.state === "ready") return {
			kind: "cancel",
			label: "Cancel",
			helperText: "Starting...",
			disabled: false,
			tone: "secondary"
		};
		return {
			kind: "mark_ready",
			label: "Take Photo",
			helperText: null,
			disabled: false,
			tone: "shutter"
		};
	}
	if (snapshot.state === "reviewing") return {
		kind: "keep_photo",
		label: "Keep Photo",
		helperText: null,
		disabled: false,
		tone: "shutter"
	};
	if (mode === "solo" && !localCameraEnabled) return {
		kind: "enable_camera",
		label: "Turn On Camera",
		helperText: null,
		disabled: false,
		tone: "shutter"
	};
	if (mode === "dual" && !dataChannelOpen) return {
		kind: "take_photo",
		label: "Take Photo",
		helperText: "Waiting for your friend...",
		disabled: true,
		tone: "shutter"
	};
	if (mode === "dual" && !localCameraEnabled) return {
		kind: "enable_camera",
		label: "Turn On Camera",
		helperText: null,
		disabled: false,
		tone: "shutter"
	};
	return {
		kind: "take_photo",
		label: "Take Photo",
		helperText: null,
		disabled: false,
		tone: "shutter"
	};
}
function getDockActiveValueLabel(tab, state) {
	switch (tab) {
		case "effects": return getCameraEffect(state.effectId).shortName;
		case "filters": return getBoothFilter(state.filterId).shortName;
		case "layout": return getPhotoboothLayout(state.layoutId).name;
		case "timer": return state.countdownSeconds === 0 ? "Off" : `${state.countdownSeconds}s`;
	}
}
function countUnreadChatMessages(messages, myUserId, lastSeenCount) {
	if (messages.length <= lastSeenCount) return 0;
	let unread = 0;
	for (let i = Math.max(0, lastSeenCount); i < messages.length; i++) if (messages[i]?.fromUserId !== myUserId) unread += 1;
	return unread;
}
function isActiveSessionWorkspaceRoute(screen, sessionId) {
	if (screen === "photobooth-live") return true;
	if ((screen === "connection-session" || screen === "session") && sessionId && sessionId !== "preview") return true;
	return false;
}
// src/lib/mobile-experience.ts
/**
* Pure runtime helpers that differentiate the DuetBooth mobile app shell
* (native Capacitor APK/iOS or standalone installed PWA) from the desktop web app,
* plus deterministic screen titles and splash screen timing rules.
*/
/**
* Returns true when running inside the Capacitor native app (Android/iOS),
* an installed standalone PWA, or when explicitly previewed via `?mobileApp=1`.
*/
function isMobileAppExperience(context) {
	if (context?.isNativeOverride === true) return true;
	const search = context?.search !== void 0 ? context.search : typeof window !== "undefined" ? window.location.search : "";
	if (search) {
		const previewFlag = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("mobileApp");
		if (previewFlag === "1" || previewFlag === "true") return true;
		if (previewFlag === "0" || previewFlag === "false") return false;
	}
	if (isCapacitorNativeRuntime(context?.protocol !== void 0 ? { protocol: context.protocol } : void 0)) return true;
	if (context?.standaloneMediaMatch === true || context?.navigatorStandalone === true) return true;
	if (typeof window !== "undefined") {
		if (window.navigator.standalone === true) return true;
		if (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches) return true;
	}
	return false;
}
var MOBILE_SCREEN_TITLES = {
	home: "Studio",
	feed: "Activity",
	discover: "Discover",
	"random-match": "Random Match",
	connections: "Connections",
	"connection-requests": "Requests",
	"connection-session": "Live Session",
	messages: "Messages",
	photobooth: "Photobooth",
	"virtual-studio": "Virtual Studio",
	"camera-setup": "Camera Setup",
	"photobooth-live": "Live Booth",
	"photo-editor": "Creative Studio",
	"photo-gallery": "Gallery",
	profile: "Profile",
	"user-profile": "Profile",
	"profile-customize": "Customize",
	settings: "Settings",
	"privacy-center": "Privacy",
	"safety-center": "Safety",
	moderation: "Moderation"
};
/**
* Resolves a concise 1–2 word native mobile top-bar title for the active screen.
*/
function resolveMobileHeaderTitle(screen) {
	return MOBILE_SCREEN_TITLES[screen] ?? "DuetBooth";
}
var TOP_LEVEL_MOBILE_SCREENS = /* @__PURE__ */ new Set([
	"home",
	"discover",
	"messages",
	"photobooth",
	"feed"
]);
/**
* Returns true when the mobile top bar should show a native back button
* instead of the profile/studio shortcut.
*/
function shouldShowMobileBackButton(screen) {
	return !TOP_LEVEL_MOBILE_SCREENS.has(screen);
}
/**
* Determines whether the animated brand splash overlay should skip immediately
* (e.g. `?autostart=1` or user prefers reduced motion).
*/
function shouldSkipSplashOverlay(options) {
	if (options?.reducedMotion) return true;
	const search = options?.search !== void 0 ? options.search : typeof window !== "undefined" ? window.location.search : "";
	if (search) {
		if (new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("autostart") === "1") return true;
	}
	return false;
}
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
	studio: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, {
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
	const isAdmin = Boolean(accountBundle && isAdminRole(accountBundle.account.role) && accountBundle.account.accountStatus === "active");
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
		if (path.startsWith("/admin")) {
			__vitePreload(() => import("./AdminDashboard-_OkYyUI1.js"), __vite__mapDeps([5,6,7,8])).catch(() => {});
			return;
		}
		if (path.startsWith("/moderation")) {
			__vitePreload(() => import("./ModerationPage-AwsJl0eH.js"), __vite__mapDeps([9,6,7,10,8,11,12,13,14])).catch(() => {});
			return;
		}
		if (path.startsWith("/session/")) {
			__vitePreload(() => import("./SessionPage-DAkBa-XY.js"), __vite__mapDeps([15,6,7,10,8,13,14,11,16,17,18,19,20])).catch(() => {});
			return;
		}
		if (path.startsWith("/studio/")) {
			__vitePreload(() => import("./StudioPage-BGTZ40KU.js"), __vite__mapDeps([21,6,7,11,8,18,19,13,14,20])).catch(() => {});
			return;
		}
		if (path === "/messages" || path.startsWith("/messages/")) __vitePreload(() => import("./MessagesPage-NBI1htRd.js"), __vite__mapDeps([22,6,7,8,23,24,19,13,14])).catch(() => {});
		if (path === "/feed") __vitePreload(() => import("./FeedPage-COWve-Oh.js"), __vite__mapDeps([25,6,7,10,8,11,12,24,19,13,14,20])).catch(() => {});
		const uid = firebaseUser?.uid;
		if (!uid || !canPrefetchMemberData) return;
		const warm = (key) => {
			if (getCachedQuery(uid, key) !== null) return;
			fetchCachedQuery(uid, key, () => apiFetch(key)).catch(() => {});
		};
		if (path === "/feed") warm("/api/feed?filter=all&limit=15");
		else if (path === "/discover") warm("/api/discover?limit=50");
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
	const isCameraWorkspaceRoute = isActiveSessionWorkspaceRoute(route.screen, route.params.id) && canPrefetchMemberData;
	const isStudioWorkspaceRoute = route.screen === "photo-editor" && canPrefetchMemberData;
	const isBoothLiveRoute = (isCameraWorkspaceRoute || route.screen === "virtual-studio") && canPrefetchMemberData;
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
							isAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/admin",
								onMouseEnter: () => prefetchDestination("/admin"),
								onFocus: () => prefetchDestination("/admin"),
								className: "min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, {
									className: "w-4 h-4 shrink-0 text-shutter",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Admin Dashboard" })]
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
			!isCameraWorkspaceRoute && !isStudioWorkspaceRoute ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				"data-testid": "mobile-app-header",
				className: "lg:hidden sticky top-0 z-40 pt-safe bg-canvas/90 backdrop-blur-md border-b border-hairline/80",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "h-[52px] px-3 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [shouldShowMobileBackButton(route.screen) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								if (window.history.length > 1) window.history.back();
								else navigate("/home");
							},
							"aria-label": "Go back",
							className: "inline-flex items-center justify-center w-11 h-11 rounded-full text-ink hover:bg-subtle active:scale-95 transition-transform cursor-pointer shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: firebaseUser ? "/profile" : "/login",
							"aria-label": firebaseUser ? "Open your profile" : "Sign in",
							className: "inline-flex items-center justify-center w-9 h-9 ml-1 rounded-full bg-subtle border border-hairline text-xs font-display font-bold text-ink active:scale-95 transition-transform shrink-0 overflow-hidden",
							children: accountBundle?.profile?.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: accountBundle.profile.avatarUrl,
								alt: accountBundle.profile.displayName,
								referrerPolicy: "no-referrer",
								className: "w-full h-full object-cover"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: (accountBundle?.profile?.displayName ?? firebaseUser?.email ?? "D").slice(0, 1).toUpperCase() })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-base font-bold tracking-tight text-ink truncate",
							children: resolveMobileHeaderTitle(route.screen)
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-0.5 shrink-0",
						children: [canPrefetchMemberData ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/studio/preview",
							onTouchStart: () => prefetchDestination("/studio/preview"),
							onFocus: () => prefetchDestination("/studio/preview"),
							"aria-label": "Open Creative Studio",
							"data-testid": "mobile-header-studio-btn",
							className: "inline-flex items-center justify-center w-11 h-11 rounded-full text-ink hover:bg-subtle active:scale-95 transition-transform",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, {
								className: "w-[18px] h-[18px] text-shutter",
								"aria-hidden": "true"
							})
						}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: toggleTheme,
							"aria-label": isDarkroom ? "Switch to Warm Studio Light theme" : "Switch to Darkroom Capture Mode",
							className: "inline-flex items-center justify-center w-11 h-11 rounded-full text-muted hover:text-ink hover:bg-subtle active:scale-95 transition-transform cursor-pointer",
							children: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
								className: "w-[18px] h-[18px] text-warning",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
								className: "w-[18px] h-[18px]",
								"aria-hidden": "true"
							})
						})]
					})]
				})
			}) : null,
			drawerOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-[2px]",
				role: "presentation",
				onMouseDown: (e) => {
					if (e.target === e.currentTarget) setDrawerOpen(false);
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "dialog",
					"aria-modal": "true",
					"aria-label": "App navigation sheet",
					"data-testid": "mobile-bottom-sheet",
					className: "mobile-sheet-rise w-full max-h-[82dvh] rounded-t-3xl bg-surface border-t border-hairline flex flex-col shadow-[var(--shadow-overlay)] pb-safe",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-2.5 pb-1 flex justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-1.5 rounded-full bg-hairline-strong",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-5 py-2.5 flex items-center justify-between border-b border-hairline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-base font-bold text-ink block",
									children: "Studio Menu"
								}), identityLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-mono text-muted truncate block",
									children: identityLabel
								}) : null]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								ref: drawerCloseRef,
								type: "button",
								onClick: () => setDrawerOpen(false),
								"aria-label": "Close navigation menu",
								className: "inline-flex items-center justify-center w-11 h-11 rounded-full text-muted hover:text-ink hover:bg-subtle cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
							"aria-label": "Bottom sheet navigation",
							className: "flex-1 p-4 space-y-4 overflow-y-auto",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2.5",
								children: PRIMARY_NAV_ITEMS.map((item) => {
									const isActive = route.activeNav === item.id;
									const showMsgBadge = item.id === "messages" && totalMessageBadge > 0;
									const showFeedBadge = item.id === "feed" && feedUnreadCount > 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: item.path,
										onTouchStart: () => prefetchDestination(item.path),
										onFocus: () => prefetchDestination(item.path),
										"aria-current": isActive ? "page" : void 0,
										className: ["min-h-[54px] px-3.5 py-3 rounded-2xl flex items-center gap-3 text-sm font-medium border transition-transform active:scale-[0.98]", isActive ? "bg-subtle border-hairline-strong text-ink" : "bg-canvas/70 border-hairline text-ink-secondary hover:text-ink"].join(" "),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: ["w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0", isActive ? "bg-shutter/12 text-shutter" : "bg-subtle text-muted"].join(" "),
												children: NAV_ICONS[item.id]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate flex-1",
												children: item.id === "studio" ? "Editor" : item.id === "gallery" ? "Gallery" : item.label
											}),
											showMsgBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold tabular-nums",
												children: badgeLabel
											}) : showFeedBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold tabular-nums",
												children: feedBadgeLabel
											}) : null
										]
									}, item.id);
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-3 border-t border-hairline space-y-1",
								children: [
									!isMobileAppExperience() ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, {
										variant: "drawer",
										onAction: () => setDrawerOpen(false)
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: "/settings/privacy",
											className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-medium text-muted hover:text-ink bg-canvas/50 border border-hairline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
												className: "w-4 h-4 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: "Privacy Center"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: "/safety",
											className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-medium text-muted hover:text-ink bg-canvas/50 border border-hairline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
												className: "w-4 h-4 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: "Safety Center"
											})]
										})]
									}),
									isAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/admin",
										className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-ink bg-subtle/70 border border-hairline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, {
											className: "w-4 h-4 shrink-0 text-shutter",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Admin Dashboard" })]
									}) : null,
									isStaff ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/moderation",
										className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-ink bg-subtle/70 border border-hairline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, {
											className: "w-4 h-4 shrink-0 text-shutter",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Moderation Console" })]
									}) : null,
									firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleSignOut,
										className: "w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-medium text-muted hover:text-ink hover:bg-subtle cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
											className: "w-4 h-4 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign Out" })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/login",
										className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold bg-shutter text-shutter-ink",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, {
											className: "w-4 h-4 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign In / Register" })]
									})
								]
							})]
						})
					]
				})
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				id: "main-content",
				className: isMessagesRoute ? "flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0" : isCameraWorkspaceRoute ? "flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0 overflow-x-hidden" : isStudioWorkspaceRoute ? "flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-10 overflow-x-hidden" : isBoothLiveRoute ? "flex-1 min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-4 overflow-x-hidden" : "flex-1 min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-12",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: isMessagesRoute ? "max-w-7xl mx-auto px-0 sm:px-4 lg:px-6 py-0 sm:py-4 lg:py-5" : isCameraWorkspaceRoute ? "max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-5 py-1.5 sm:py-2 lg:py-3" : isStudioWorkspaceRoute ? "max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-1.5 sm:py-2 lg:py-8" : isBoothLiveRoute ? "max-w-7xl mx-auto px-2.5 sm:px-5 lg:px-6 py-2 sm:py-3 lg:py-4" : "max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-4 sm:py-7 lg:py-10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IncomingInviteBanner, {}), children]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				"aria-label": "Mobile quick navigation",
				"data-testid": "mobile-floating-dock",
				className: "lg:hidden fixed bottom-0 inset-x-0 z-40 pb-safe px-3 pb-2 pointer-events-none",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pointer-events-auto max-w-md mx-auto h-[58px] rounded-2xl bg-surface/95 backdrop-blur-md border border-hairline shadow-[var(--shadow-overlay)] grid grid-cols-5 items-center px-1",
					children: (() => {
						const homeItem = mobilePrimaryItems.find((i) => i.id === "home") ?? mobilePrimaryItems[0];
						const discoverItem = mobilePrimaryItems.find((i) => i.id === "discover") ?? mobilePrimaryItems[1];
						const boothItem = mobilePrimaryItems.find((i) => i.id === "booth") ?? mobilePrimaryItems[3];
						const msgItem = mobilePrimaryItems.find((i) => i.id === "messages") ?? mobilePrimaryItems[2];
						const renderStandardTab = (item, shortLabel) => {
							const isActive = route.activeNav === item.id;
							const showBadge = item.id === "messages" && totalMessageBadge > 0;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: item.path,
								onTouchStart: () => prefetchDestination(item.path),
								onFocus: () => prefetchDestination(item.path),
								"aria-current": isActive ? "page" : void 0,
								className: ["relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-tight transition-colors duration-150 active:scale-95", isActive ? "text-shutter" : "text-muted hover:text-ink"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "relative inline-flex",
									children: [NAV_ICONS[item.id], showBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-label": `${totalMessageBadge} unread`,
										className: "absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-shutter text-shutter-ink text-[9px] font-mono font-semibold flex items-center justify-center tabular-nums",
										children: badgeLabel
									}) : null]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate max-w-[60px]",
									children: shortLabel
								})]
							}, item.id);
						};
						const isBoothActive = route.activeNav === "booth";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							renderStandardTab(homeItem, "Studio"),
							renderStandardTab(discoverItem, "Discover"),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: boothItem.path,
									onTouchStart: () => prefetchDestination(boothItem.path),
									onFocus: () => prefetchDestination(boothItem.path),
									"aria-label": "Open Photobooth",
									"aria-current": isBoothActive ? "page" : void 0,
									className: ["-mt-5 w-12 h-12 rounded-full flex items-center justify-center shadow-lg ring-4 ring-canvas transition-transform duration-150 active:scale-95", isBoothActive ? "bg-shutter-hover text-shutter-ink" : "bg-shutter text-shutter-ink hover:bg-shutter-hover"].join(" "),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
										className: "w-5 h-5",
										"aria-hidden": "true"
									})
								})
							}),
							renderStandardTab(msgItem, "Chat"),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setDrawerOpen(true),
								"aria-label": "More navigation destinations",
								"aria-expanded": drawerOpen,
								className: "min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-tight text-muted hover:text-ink transition-colors duration-150 active:scale-95 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Grid2x2, {
									className: "w-4 h-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Menu" })]
							})
						] });
					})()
				})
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
		className: "fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-xl bg-warning text-white px-3.5 py-2.5 text-xs font-medium shadow-overlay",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, {
			className: "w-3.5 h-3.5 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "You are offline — reconnect to sync live sessions and your private gallery." })]
	});
}
// src/components/feedback/AppSplashScreen.tsx
/**
* Fast brand splash overlay that eliminates jarring skeleton flashes on app launch
* and hands off seamlessly from Capacitor's native splash screen on Android & iOS.
* Only animates compositor properties (transform, opacity) and respects reduced motion.
*/
function AppSplashScreen({ ready, statusMessage }) {
	const [phase, setPhase] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return "gone";
		const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (shouldSkipSplashOverlay({
			search: window.location.search,
			reducedMotion: reduced
		})) return "gone";
		return "visible";
	});
	const [minElapsed, setMinElapsed] = (0, import_react.useState)(false);
	const [maxElapsed, setMaxElapsed] = (0, import_react.useState)(false);
	const [showStatusHint, setShowStatusHint] = (0, import_react.useState)(false);
	const mobileApp = isMobileAppExperience();
	const nativeRuntime = isNativeApp();
	(0, import_react.useEffect)(() => {
		if (!nativeRuntime) return;
		const raf = window.requestAnimationFrame(() => {
			hideNativeSplashScreen();
		});
		return () => window.cancelAnimationFrame(raf);
	}, [nativeRuntime]);
	(0, import_react.useEffect)(() => {
		if (phase === "gone") return;
		const minDurationMs = mobileApp ? 200 : 140;
		const minTimer = window.setTimeout(() => setMinElapsed(true), minDurationMs);
		const hintTimer = window.setTimeout(() => setShowStatusHint(true), 850);
		const maxTimer = window.setTimeout(() => setMaxElapsed(true), 1800);
		return () => {
			window.clearTimeout(minTimer);
			window.clearTimeout(hintTimer);
			window.clearTimeout(maxTimer);
		};
	}, [mobileApp, phase]);
	(0, import_react.useEffect)(() => {
		if (phase !== "visible") return;
		if (ready && minElapsed || maxElapsed) setPhase("exiting");
	}, [
		phase,
		ready,
		minElapsed,
		maxElapsed
	]);
	(0, import_react.useEffect)(() => {
		if (phase !== "exiting") return;
		const doneTimer = window.setTimeout(() => {
			setPhase("gone");
		}, 200);
		return () => window.clearTimeout(doneTimer);
	}, [phase]);
	if (phase === "gone") return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-testid": "app-splash-screen",
		"data-phase": phase,
		"aria-hidden": phase === "exiting",
		role: "status",
		"aria-label": "Opening DuetBooth",
		className: [
			"fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 select-none",
			nativeRuntime ? "bg-[#0E0F12] text-[#F4F4F5]" : "bg-canvas text-ink",
			"transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform]",
			phase === "exiting" ? "opacity-0 scale-[1.02] pointer-events-none" : "opacity-100 scale-100"
		].join(" "),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center gap-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "relative flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogoMark, {
						size: 72,
						className: "shadow-xl rounded-[18px]"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-2xl font-bold tracking-tight",
						children: "DuetBooth"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: ["text-xs transition-opacity duration-200", nativeRuntime ? "text-[#9B9DA6]" : "text-muted"].join(" "),
						children: showStatusHint && statusMessage ? statusMessage : "Live social photobooth"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: ["w-28 h-[2px] rounded-full overflow-hidden", nativeRuntime ? "bg-white/10" : "bg-hairline"].join(" "),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-full w-full origin-left splash-progress-sweep",
						style: { backgroundColor: nativeRuntime ? "#F43F5E" : "var(--color-shutter)" }
					})
				})
			]
		})
	});
}
// src/App.tsx
var LandingPage = (0, import_react.lazy)(() => __vitePreload(() => import("./LandingPage-CfD_w1OH.js").then((m) => ({ default: m.LandingPage })), __vite__mapDeps([26,6,7,8,11])));
var PublicPrivacyPolicyPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PublicCompliancePages-CqLzniWY.js").then((m) => ({ default: m.PublicPrivacyPolicyPage })), __vite__mapDeps([27,6,7,11,8])));
var PublicAccountDeletionPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PublicCompliancePages-CqLzniWY.js").then((m) => ({ default: m.PublicAccountDeletionPage })), __vite__mapDeps([27,6,7,11,8])));
var PublicChildSafetyPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PublicCompliancePages-CqLzniWY.js").then((m) => ({ default: m.PublicChildSafetyPage })), __vite__mapDeps([27,6,7,11,8])));
var PublicSupportPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PublicCompliancePages-CqLzniWY.js").then((m) => ({ default: m.PublicSupportPage })), __vite__mapDeps([27,6,7,11,8])));
var LoginPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthPages-BsK0-fKc.js").then((m) => ({ default: m.LoginPage })), __vite__mapDeps([28,6,7,29,8,11,13,14,30])));
var RegisterPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthPages-BsK0-fKc.js").then((m) => ({ default: m.RegisterPage })), __vite__mapDeps([28,6,7,29,8,11,13,14,30])));
var OnboardingPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthPages-BsK0-fKc.js").then((m) => ({ default: m.OnboardingPage })), __vite__mapDeps([28,6,7,29,8,11,13,14,30])));
var AuthActionPage = (0, import_react.lazy)(() => __vitePreload(() => import("./AuthActionPage-D_ntPDOO.js").then((m) => ({ default: m.AuthActionPage })), __vite__mapDeps([31,6,7,29,8,14,13])));
var HomePage = (0, import_react.lazy)(() => __vitePreload(() => import("./HomePage-B6Nt7HYz.js").then((m) => ({ default: m.HomePage })), __vite__mapDeps([32,6,7,10,8,11])));
var DiscoverPage = (0, import_react.lazy)(() => __vitePreload(() => import("./DiscoverPage-BhLEQXxe.js").then((m) => ({ default: m.DiscoverPage })), __vite__mapDeps([33,6,7,10,8,12,11,30,16,34])));
var RandomMatchPage = (0, import_react.lazy)(() => __vitePreload(() => import("./RandomMatchPage-CmU00lfr.js").then((m) => ({ default: m.RandomMatchPage })), __vite__mapDeps([35,6,7,10,8,11])));
var ConnectionsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./ConnectionsPages-DTlUdn31.js").then((m) => ({ default: m.ConnectionsPage })), __vite__mapDeps([36,6,7,10,8,11,12,30,16,34])));
var ConnectionRequestsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./ConnectionsPages-DTlUdn31.js").then((m) => ({ default: m.ConnectionRequestsPage })), __vite__mapDeps([36,6,7,10,8,11,12,30,16,34])));
var CameraSetupPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PhotoboothPages-C7nbrCWH.js").then((m) => ({ default: m.CameraSetupPage })), __vite__mapDeps([37,6,7,10,8,11,17,18,19,13,14,20])));
var PhotoboothHubPage = (0, import_react.lazy)(() => __vitePreload(() => import("./PhotoboothPages-C7nbrCWH.js").then((m) => ({ default: m.PhotoboothHubPage })), __vite__mapDeps([37,6,7,10,8,11,17,18,19,13,14,20])));
var PhotoboothLivePage = (0, import_react.lazy)(() => __vitePreload(() => import("./PhotoboothPages-C7nbrCWH.js").then((m) => ({ default: m.PhotoboothLivePage })), __vite__mapDeps([37,6,7,10,8,11,17,18,19,13,14,20])));
var GalleryPage = (0, import_react.lazy)(() => __vitePreload(() => import("./GalleryPage-H6o5oteE.js").then((m) => ({ default: m.GalleryPage })), __vite__mapDeps([38,6,7,10,8,12,11,24,19,13,14,39])));
var ProfilePage = (0, import_react.lazy)(() => __vitePreload(() => import("./ProfilePage-BG2ZEAPR.js").then((m) => ({ default: m.ProfilePage })), __vite__mapDeps([40,6,7,23,34,16,8,39,19,13,14,24,41,30])));
var PrivacyCenterPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SettingsPages-CRDfOfng.js").then((m) => ({ default: m.PrivacyCenterPage })), __vite__mapDeps([42,6,7,10,8,11,30])));
var SafetyCenterPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SettingsPages-CRDfOfng.js").then((m) => ({ default: m.SafetyCenterPage })), __vite__mapDeps([42,6,7,10,8,11,30])));
var SettingsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SettingsPages-CRDfOfng.js").then((m) => ({ default: m.SettingsPage })), __vite__mapDeps([42,6,7,10,8,11,30])));
var NotFoundPage = (0, import_react.lazy)(() => __vitePreload(() => import("./NotFoundPage-CvyfnjI6.js").then((m) => ({ default: m.NotFoundPage })), __vite__mapDeps([43,6,7,8])));
var ConnectionSessionPage = (0, import_react.lazy)(() => __vitePreload(() => import("./SessionPage-DAkBa-XY.js").then((m) => ({ default: m.SessionPage })), __vite__mapDeps([15,6,7,10,8,13,14,11,16,17,18,19,20])));
var StudioPage = (0, import_react.lazy)(() => __vitePreload(() => import("./StudioPage-BGTZ40KU.js").then((m) => ({ default: m.StudioPage })), __vite__mapDeps([21,6,7,11,8,18,19,13,14,20])));
var ModerationPage = (0, import_react.lazy)(() => __vitePreload(() => import("./ModerationPage-AwsJl0eH.js").then((m) => ({ default: m.ModerationPage })), __vite__mapDeps([9,6,7,10,8,11,12,13,14])));
var AdminDashboard = (0, import_react.lazy)(() => __vitePreload(() => import("./AdminDashboard-_OkYyUI1.js").then((m) => ({ default: m.AdminDashboard })), __vite__mapDeps([5,6,7,8])));
var MessagesPage = (0, import_react.lazy)(() => __vitePreload(() => import("./MessagesPage-NBI1htRd.js").then((m) => ({ default: m.MessagesPage })), __vite__mapDeps([22,6,7,8,23,24,19,13,14])));
var ProfileCustomizePage = (0, import_react.lazy)(() => __vitePreload(() => import("./ProfileCustomizePage-CKWhHqGO.js").then((m) => ({ default: m.ProfileCustomizePage })), __vite__mapDeps([44,6,7,11,8,13,14,34,41,30,24,19])));
var VirtualStudioPage = (0, import_react.lazy)(() => __vitePreload(() => import("./VirtualStudioPage-jwk9DFm9.js").then((m) => ({ default: m.VirtualStudioPage })), __vite__mapDeps([45,37,6,7,10,8,11,17,18,19,13,14,20])));
var FeedPage = (0, import_react.lazy)(() => __vitePreload(() => import("./FeedPage-COWve-Oh.js").then((m) => ({ default: m.FeedPage })), __vite__mapDeps([25,6,7,10,8,11,12,24,19,13,14,20])));
var PUBLIC_SCREENS = /* @__PURE__ */ new Set([
	"landing",
	"public-privacy",
	"public-delete-account",
	"public-child-safety",
	"public-support",
	"login",
	"register",
	"auth-action",
	"onboarding",
	"settings",
	"safety-center",
	"not-found"
]);
var ADMIN_SCREENS = /* @__PURE__ */ new Set([
	"admin-overview",
	"admin-users",
	"admin-staff",
	"admin-moderation",
	"admin-analytics",
	"admin-health",
	"admin-audit"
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
	"moderation",
	"admin-overview",
	"admin-users",
	"admin-staff",
	"admin-moderation",
	"admin-analytics",
	"admin-health",
	"admin-audit"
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
		className: "py-12 px-4 max-w-xl mx-auto",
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
function AdminRestrictedGate() {
	const { navigate } = useRouter();
	const { accountBundle } = useAuth();
	const isMod = Boolean(accountBundle && isStaffRole(accountBundle.account.role));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-canvas flex items-center justify-center px-4 py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-xl w-full space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Administrator Access Required",
				children: "The DuetBooth Admin Dashboard is strictly limited to active, verified platform administrators. Moderator and member accounts cannot access platform administration. All requests are enforced server-side."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-3",
				children: [isMod ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/moderation"),
					children: "Open Moderation Console"
				}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: isMod ? "secondary" : "primary",
					onClick: () => navigate("/home"),
					children: "Return Home"
				})]
			})]
		})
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
		if (ADMIN_SCREENS.has(route.screen) && (!accountBundle || !isAdminRole(accountBundle.account.role) || accountBundle.account.accountStatus !== "active")) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminRestrictedGate, {});
		if (SOCIAL_RESTRICTED_SCREENS.has(route.screen) && accountBundle?.account.accountStatus === "restricted") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountRestrictedGate, {
			reason: accountBundle.account.restrictionReason,
			expiresAt: accountBundle.account.restrictionExpiresAt
		});
	}
	switch (route.screen) {
		case "landing": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingPage, {});
		case "public-privacy": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PublicPrivacyPolicyPage, {});
		case "public-delete-account": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PublicAccountDeletionPage, {});
		case "public-child-safety": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PublicChildSafetyPage, {});
		case "public-support": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PublicSupportPage, {});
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
		case "admin-overview": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { section: "overview" }, accountBundle?.account.id ?? "admin");
		case "admin-users": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { section: "users" }, accountBundle?.account.id ?? "admin");
		case "admin-staff": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { section: "staff" }, accountBundle?.account.id ?? "admin");
		case "admin-moderation": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { section: "moderation" }, accountBundle?.account.id ?? "admin");
		case "admin-analytics": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { section: "analytics" }, accountBundle?.account.id ?? "admin");
		case "admin-health": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { section: "health" }, accountBundle?.account.id ?? "admin");
		case "admin-audit": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboard, { section: "audit" }, accountBundle?.account.id ?? "admin");
		default: return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotFoundPage, { pathname: route.pathname });
	}
}
function NativeRuntimeManager() {
	const { route, navigate } = useRouter();
	const { isDarkroom } = useTheme();
	const { firebaseUser, refreshAccount } = useAuth();
	const pathnameRef = (0, import_react.useRef)(route.pathname);
	(0, import_react.useEffect)(() => {
		pathnameRef.current = route.pathname;
	}, [route.pathname]);
	(0, import_react.useEffect)(() => {
		if (!isNativeApp()) return;
		syncNativeStatusBar(isDarkroom);
	}, [isDarkroom]);
	(0, import_react.useEffect)(() => {
		if (!isNativeApp()) return;
		return registerNativeLifecycleListeners({
			onBackButton: (canGoBack) => {
				if (shouldExitOnAndroidBackButton(pathnameRef.current, canGoBack)) {
					minimizeOrExitNativeApp();
					return;
				}
				window.history.back();
			},
			onAppResume: () => {
				if (firebaseUser) {
					firebaseUser.getIdToken(true).catch(() => {});
					refreshAccount();
				}
			},
			onDeepLink: (appPath) => {
				navigate(appPath);
			}
		});
	}, [
		firebaseUser,
		navigate,
		refreshAccount
	]);
	return null;
}
function App() {
	const { route } = useRouter();
	const { authLoading, syncStatusMessage } = useAuth();
	const content = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
		resetKey: route.pathname,
		scope: "route",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageLoadingFallback, {}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActiveScreen, {})
		})
	});
	const splash = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppSplashScreen, {
		ready: !authLoading,
		statusMessage: syncStatusMessage
	});
	if (route.shell === "app") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeRuntimeManager, {}),
		splash,
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, { children: content }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineIndicator, {})
	] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeRuntimeManager, {}),
		splash,
		content,
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineIndicator, {})
	] });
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
if (typeof window !== "undefined" && "serviceWorker" in navigator && !isCapacitorNativeRuntime()) registerSW({ immediate: true });
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.StrictMode, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBoundary, {
	scope: "app",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThemeProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToastProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouterProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {}) }) }) }) })
}) }));
export { VALID_REPORT_STATUSES as $, PWAInstallButton as A, Select as B, getBoothFilter as C, FILTER_PRESETS as D, DEFAULT_ADJUSTMENTS as E, formatAvailabilityLabel as F, BrandLogoMark as G, Button as H, Alert as I, MODERATION_ACTION_LABELS as J, useToast as K, Switch as L, ProfileAvatar as M, ReportUserModal as N, getFilterPreset as O, SendRequestModal as P, VALID_MODERATION_ACTION_TYPES as Q, Input as R, clampBoothFilterIntensity as S, ADJUSTMENT_DEFINITIONS as T, useSignaling as U, Modal as V, BrandWordmark as W, REPORT_TARGET_TYPE_LABELS as X, REPORT_STATUS_LABELS as Y, VALID_ACCOUNT_STATUSES as Z, isGpuFastPathEffect as _, getThemeLabel as _t, countUnreadChatMessages as a, BOOTH_MODE_LABELS as at, applyBoothFilterToRgba as b, DEFAULT_PHOTOBOOTH_LAYOUT_ID as c, fetchCachedQuery as ct, isValidPhotoboothLayoutId as d, getCachedMediaUrl as dt, VALID_REPORT_TARGET_TYPES as et, CAMERA_EFFECTS as f, invalidateCachedMediaAsset as ft, getCameraEffect as g, useTheme as gt, computeCrispPreviewDimensions as h, isNativeApp as ht, CAMERA_DOCK_TABS as i, ApiRequestError as it, BlockUserModal as j, hasNonDefaultAdjustments as k, PHOTOBOOTH_LAYOUTS as l, getCachedQuery as lt, applyCameraEffectToCanvas as m, primeCachedMediaBlob as mt, Skeleton as n, REPORT_CATEGORY_LABELS as nt, derivePrimaryCaptureCta as o, CONNECTION_INTENT_LABELS as ot, DEFAULT_CAMERA_EFFECT_ID as p, loadCachedMediaUrl as pt, CONSEQUENTIAL_MODERATION_ACTIONS as q, isMobileAppExperience as r, VALID_REPORT_CATEGORIES as rt, getDockActiveValueLabel as s, useAuth as st, EmptyState as t, isStaffRole as tt, getPhotoboothLayout as u, invalidateQueryPrefix as ut, BOOTH_FILTERS as v, Link as vt, applyColorAndFilterPipeline as w, buildBoothFilterCss as x, DEFAULT_BOOTH_FILTER_ID as y, useRouter as yt, Textarea as z };

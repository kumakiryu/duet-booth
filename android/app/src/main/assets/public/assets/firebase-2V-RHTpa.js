import { b as initializeApp, d as initializeAuth, i as browserSessionPersistence, l as inMemoryPersistence, n as browserLocalPersistence, r as browserPopupRedirectResolver, s as getAuth, t as GoogleAuthProvider, u as indexedDBLocalPersistence, y as getApps } from "./vendor-firebase-DizeW23y.js";
var firebase_applet_config_default = {
	projectId: "oval-graph-w40px",
	appId: "1:286613490797:web:0a1c508ea2b6180a8a0364",
	apiKey: "AIzaSyDuP2XMiIC8DtYgFOEIdHS8YAsJJVOHrCA",
	authDomain: "oval-graph-w40px.firebaseapp.com",
	storageBucket: "oval-graph-w40px.firebasestorage.app",
	messagingSenderId: "286613490797",
	measurementId: "",
	oAuthClientId: "286613490797-2561sburhs1stp6c33pd765mqrh23g69.apps.googleusercontent.com",
	recaptchaSiteKey: ""
};
// src/lib/runtime-config.ts
function readViteEnv() {
	try {
		const metaEnv = {
			"BASE_URL": "/",
			"DEV": false,
			"MODE": "production",
			"PROD": true,
			"SSR": false,
			"VITE_API_BASE_URL": "https://duetbooth-api.onrender.com",
			"VITE_WS_BASE_URL": "https://duetbooth-api.onrender.com"
		};
		return {
			DEV: metaEnv?.DEV,
			VITE_API_BASE_URL: metaEnv?.VITE_API_BASE_URL,
			VITE_WS_BASE_URL: metaEnv?.VITE_WS_BASE_URL,
			VITE_FIREBASE_AUTH_DOMAIN: metaEnv?.VITE_FIREBASE_AUTH_DOMAIN
		};
	} catch {
		return {};
	}
}
/**
* Normalizes and validates an optional HTTP(S) base URL.
* Rejects non-HTTP(S) schemes and strips trailing slashes.
*/
function normalizeHttpBaseUrl(raw) {
	const trimmed = (raw ?? "").trim();
	if (!trimmed) return "";
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
		return parsed.origin + parsed.pathname.replace(/\/+$/, "");
	} catch {
		return "";
	}
}
/**
* Normalizes and validates an optional WS(S) URL.
* Ensures the path defaults to `/ws` when only an origin is supplied.
*/
function normalizeWsBaseUrl(raw) {
	const trimmed = (raw ?? "").trim();
	if (!trimmed) return "";
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "wss:" && parsed.protocol !== "ws:") return "";
		const cleanPath = parsed.pathname.replace(/\/+$/, "");
		const wsPath = cleanPath ? cleanPath.endsWith("/ws") ? cleanPath : `${cleanPath}/ws` : "/ws";
		return `${parsed.origin}${wsPath}`;
	} catch {
		return "";
	}
}
function isCapacitorNativeRuntime(browserLocation) {
	if (browserLocation?.protocol === "capacitor:") return true;
	if (typeof window === "undefined") return false;
	if (window.location?.protocol === "capacitor:") return true;
	const win = window;
	if (win.androidBridge || win.webkit?.messageHandlers?.bridge) return true;
	return typeof win.Capacitor?.isNativePlatform === "function" ? Boolean(win.Capacitor.isNativePlatform()) : false;
}
function getCapacitorPlatform(browserLocation) {
	if (browserLocation?.protocol === "capacitor:") return "ios";
	if (typeof window !== "undefined") {
		if (window.location?.protocol === "capacitor:") return "ios";
		const win = window;
		if (win.androidBridge) return "android";
		if (win.webkit?.messageHandlers?.bridge) return "ios";
		if (typeof win.Capacitor?.getPlatform === "function") {
			const p = String(win.Capacitor.getPlatform()).toLowerCase();
			if (p === "android" || p === "ios") return p;
		}
	}
	return "web";
}
/**
* Returns true when the frontend is served directly by the full-stack DuetBooth
* Express server (local development, Vite middleware mode, or Cloud Run / AI Studio
* preview containers), where `/api/*` and `/ws` live on the same origin and must
* not be rerouted to a separate Render backend.
*/
function isSameOriginHosted(browserLocation, env) {
	if (isCapacitorNativeRuntime(browserLocation)) return false;
	if (env?.DEV === true) return true;
	const loc = browserLocation !== void 0 ? browserLocation : typeof window !== "undefined" ? window.location : null;
	if (!loc) return false;
	const rawHost = (loc.hostname || loc.host || "").trim().toLowerCase();
	if (!rawHost) return false;
	const hostname = rawHost.startsWith("[") ? rawHost.replace(/\]:\d+$/, "]") : rawHost.replace(/:\d+$/, "");
	return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1" || hostname.endsWith(".run.app") || hostname.endsWith(".scf.usercontent.goog") || hostname.endsWith(".googleusercontent.com") || hostname.endsWith(".cloudworkstations.dev");
}
/**
* Resolves a relative API path (e.g. `/api/auth/sync`) against `VITE_API_BASE_URL`
* when configured for split-origin deployments (e.g. Vercel -> Render), or returns
* the relative same-origin path for local dev and single-origin Cloud Run previews.
*/
function resolveApiUrl(path, env = readViteEnv(), browserLocation) {
	if (/^https?:\/\//i.test(path)) return path;
	const normalizedPath = path.startsWith("/") ? path : `/${path}`;
	if (isSameOriginHosted(browserLocation, env)) return normalizedPath;
	const base = normalizeHttpBaseUrl(env.VITE_API_BASE_URL);
	return base ? `${base}${normalizedPath}` : normalizedPath;
}
/**
* Returns true when running inside a native Capacitor app (Android/iOS) without a valid
* remote `VITE_API_BASE_URL` baked into the bundle. Without it, relative `/api/*` calls
* hit Capacitor's local asset server (`https://localhost`) and return `index.html` instead of JSON.
*/
function isNativeApiBaseMissing(env = readViteEnv(), browserLocation) {
	if (!isCapacitorNativeRuntime(browserLocation)) return false;
	return !normalizeHttpBaseUrl(env.VITE_API_BASE_URL);
}
/**
* Resolves the WebSocket signaling URL:
* 1. Same-origin `ws(s)://<host>/ws` when hosted on local dev or Cloud Run (`*.run.app`).
* 2. Explicit `VITE_WS_BASE_URL` if configured.
* 3. Derived from `VITE_API_BASE_URL` (`https:` -> `wss:`, `http:` -> `ws:`) + `/ws`.
* 4. Current browser origin (`window.location.host`) + `/ws`.
* 5. Local fallback `ws://localhost:3000/ws` outside the browser.
*/
function resolveWsUrl(env = readViteEnv(), browserLocation) {
	const loc = browserLocation !== void 0 ? browserLocation : typeof window !== "undefined" ? window.location : null;
	if (loc && loc.host && isSameOriginHosted(loc, env)) return `${loc.protocol === "https:" ? "wss:" : "ws:"}//${loc.host}/ws`;
	const explicitWs = normalizeWsBaseUrl(env.VITE_WS_BASE_URL);
	if (explicitWs) return explicitWs;
	const apiBase = normalizeHttpBaseUrl(env.VITE_API_BASE_URL);
	if (apiBase) {
		const parsed = new URL(apiBase);
		const wsProto = parsed.protocol === "https:" ? "wss:" : "ws:";
		const basePath = parsed.pathname.replace(/\/+$/, "");
		return `${wsProto}//${parsed.host}${basePath}/ws`;
	}
	if (loc && loc.host) return `${loc.protocol === "https:" ? "wss:" : "ws:"}//${loc.host}/ws`;
	return "ws://localhost:3000/ws";
}
var SAFE_AUTH_HOST_RE = /^[a-z0-9.-]+(?::\d{1,5})?$/;
/**
* Normalizes a Firebase authDomain string (accepts host or full https:// URL).
*/
function normalizeAuthDomainHost(raw) {
	const trimmed = (raw ?? "").trim();
	if (!trimmed) return "";
	let candidate = trimmed;
	if (/^https?:\/\//i.test(candidate)) try {
		candidate = new URL(candidate).host;
	} catch {
		return "";
	}
	candidate = candidate.replace(/\/+$/, "").toLowerCase();
	return SAFE_AUTH_HOST_RE.test(candidate) ? candidate : "";
}
/**
* Resolves the Firebase Auth domain:
* 1. Explicit `VITE_FIREBASE_AUTH_DOMAIN` if configured (e.g. `duet-booth.vercel.app` once
*    `https://duet-booth.vercel.app/__/auth/handler` is registered on your OAuth Web Client).
* 2. Default `firebaseConfig.authDomain` otherwise, preserving compatibility with managed
*    Firebase projects where OAuth redirect URIs cannot be modified.
*/
function resolveFirebaseAuthDomain(defaultAuthDomain, env = readViteEnv()) {
	const explicit = normalizeAuthDomainHost(env.VITE_FIREBASE_AUTH_DOMAIN);
	if (explicit) return explicit;
	return defaultAuthDomain;
}
// src/lib/firebase.ts
var effectiveAuthDomain = resolveFirebaseAuthDomain(firebase_applet_config_default.authDomain);
var isSameOriginAuthDomain = typeof window !== "undefined" && Boolean(window.location?.host) && effectiveAuthDomain.toLowerCase() === window.location.host.toLowerCase();
var isEmbeddedIframe = (() => {
	if (typeof window === "undefined") return false;
	try {
		return window.self !== window.top;
	} catch {
		return true;
	}
})();
var isNativeWebView = isCapacitorNativeRuntime();
var app = getApps().length ? getApps()[0] : initializeApp({
	...firebase_applet_config_default,
	authDomain: effectiveAuthDomain
});
function createResilientAuth() {
	try {
		if (isNativeWebView) return initializeAuth(app, { persistence: [
			browserLocalPersistence,
			browserSessionPersistence,
			inMemoryPersistence
		] });
		return initializeAuth(app, {
			persistence: isEmbeddedIframe ? [
				browserLocalPersistence,
				browserSessionPersistence,
				inMemoryPersistence
			] : [
				indexedDBLocalPersistence,
				browserLocalPersistence,
				browserSessionPersistence,
				inMemoryPersistence
			],
			popupRedirectResolver: browserPopupRedirectResolver
		});
	} catch {
		return getAuth(app);
	}
}
var auth = createResilientAuth();
var googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: "select_account" });
/**
* Translates Firebase Auth error codes into clear, actionable studio messages
* without exposing raw internal stack traces.
*/
function formatFirebaseAuthError(error) {
	switch (error?.code ?? "") {
		case "auth/popup-closed-by-user": return "Sign-in popup was closed before finishing. Try again when ready.";
		case "auth/cancelled-popup-request": return "Another sign-in window is already open. Finish that prompt or try again.";
		case "auth/popup-blocked": return "Your browser blocked the Google sign-in window. Allow popups in Chrome/Safari or sign in with Email & Password.";
		case "auth/redirect-cancelled-by-user": return "Google sign-in was canceled before finishing. Try again when ready.";
		case "auth/missing-initial-state": return "Your browser cleared temporary sign-in storage. Retry in a standard Chrome or Safari tab (outside Incognito or in-app browsers).";
		case "auth/operation-not-supported-in-this-environment": return "This browser environment restricts sign-in windows. Open DuetBooth directly in Chrome or Safari and try again.";
		case "auth/invalid-credential":
		case "auth/wrong-password":
		case "auth/user-not-found": return "Email or password is incorrect. Check your credentials or reset your password.";
		case "auth/email-already-in-use": return "An account with this email already exists. Try signing in instead.";
		case "auth/weak-password": return "Choose a stronger password (at least 8 characters with letters and numbers).";
		case "auth/invalid-email": return "Enter a valid email address.";
		case "auth/too-many-requests": return "Too many attempts. Wait a few minutes before trying again.";
		case "auth/operation-not-allowed": return "Email/Password sign-in is not yet enabled in the Firebase Console for this project. Enable Email/Password in Firebase Auth settings, or sign in with Google.";
		case "auth/unauthorized-domain": return `Google Sign-In is blocked because "${typeof window !== "undefined" && window.location?.hostname ? window.location.hostname : "this domain"}" is not in Firebase Authentication → Settings → Authorized domains for project "${firebase_applet_config_default.projectId}". Add this domain in the Firebase Console and retry.`;
		case "auth/expired-action-code": return "This password reset link has expired. Request a fresh link from the sign-in screen.";
		case "auth/invalid-action-code": return "This password reset link is invalid or has already been used. Request a fresh link to continue.";
		case "auth/network-request-failed": return "Network error while reaching authentication servers. Check your connection and retry.";
		default: return error instanceof Error && error.message ? error.message : "Unable to complete authentication right now. Please try again.";
	}
}
export { getCapacitorPlatform as a, resolveApiUrl as c, isSameOriginAuthDomain as i, resolveWsUrl as l, formatFirebaseAuthError as n, isCapacitorNativeRuntime as o, googleAuthProvider as r, isNativeApiBaseMissing as s, auth as t };

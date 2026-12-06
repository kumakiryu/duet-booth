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
export { resolveWsUrl as a, resolveFirebaseAuthDomain as i, isCapacitorNativeRuntime as n, resolveApiUrl as r, getCapacitorPlatform as t };

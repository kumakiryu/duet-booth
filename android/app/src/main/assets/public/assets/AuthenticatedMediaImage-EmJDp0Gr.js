import { vn as require_react, wt as ImageOff } from "./vendor-icons-BkaLwKQl.js";
import { at as useAuth, dt as loadCachedMediaUrl, lt as getCachedMediaUrl } from "./index-1IvEd3t8.js";
import { i as fetchAuthenticatedMediaBlob } from "./gallery-client-CunSZEsZ.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
// src/components/gallery/AuthenticatedMediaImage.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
/**
* Loads a private DuetBooth photo asset through GET /api/media/:assetId using an
* Authorization: Bearer Firebase ID token header and renders it via a user-scoped
* in-memory LRU Object URL cache (revoked automatically on sign-out, account change,
* deletion, or TTL expiry).
*/
function AuthenticatedMediaImage({ assetId, alt, className = "w-full h-full object-cover", containerClassName = "w-full h-full", imgStyle, testId, priority = false }) {
	const { firebaseUser } = useAuth();
	const scopeId = firebaseUser?.uid ?? "";
	const containerRef = (0, import_react.useRef)(null);
	const initialHit = getCachedMediaUrl(scopeId, assetId);
	const [objectUrl, setObjectUrl] = (0, import_react.useState)(initialHit);
	const [loading, setLoading] = (0, import_react.useState)(!initialHit);
	const [error, setError] = (0, import_react.useState)(null);
	const [shouldLoad, setShouldLoad] = (0, import_react.useState)(Boolean(initialHit || priority));
	(0, import_react.useEffect)(() => {
		const hit = getCachedMediaUrl(scopeId, assetId);
		if (hit) {
			setObjectUrl(hit);
			setLoading(false);
			setError(null);
			setShouldLoad(true);
			return;
		}
		setObjectUrl(null);
		setLoading(true);
		setError(null);
		setShouldLoad(priority);
	}, [
		assetId,
		scopeId,
		priority
	]);
	(0, import_react.useEffect)(() => {
		if (shouldLoad || priority) return;
		const node = containerRef.current;
		if (!node || typeof IntersectionObserver === "undefined") {
			setShouldLoad(true);
			return;
		}
		const observer = new IntersectionObserver((entries) => {
			for (const entry of entries) if (entry.isIntersecting) {
				setShouldLoad(true);
				observer.disconnect();
				break;
			}
		}, { rootMargin: "250px" });
		observer.observe(node);
		return () => observer.disconnect();
	}, [
		shouldLoad,
		priority,
		assetId
	]);
	(0, import_react.useEffect)(() => {
		if (!shouldLoad || !assetId) return;
		const existingHit = getCachedMediaUrl(scopeId, assetId);
		if (existingHit) {
			setObjectUrl(existingHit);
			setLoading(false);
			setError(null);
			return;
		}
		let active = true;
		const controller = new AbortController();
		setLoading(true);
		setError(null);
		const loadPromise = scopeId ? loadCachedMediaUrl(scopeId, assetId, async () => {
			const { blob } = await fetchAuthenticatedMediaBlob(assetId);
			return blob;
		}) : fetchAuthenticatedMediaBlob(assetId, { signal: controller.signal }).then(({ blob }) => URL.createObjectURL(blob));
		let fallbackUrlToRevoke = null;
		loadPromise.then((url) => {
			if (!active) {
				if (!scopeId) URL.revokeObjectURL(url);
				return;
			}
			if (!scopeId) fallbackUrlToRevoke = url;
			setObjectUrl(url);
			setLoading(false);
		}).catch((err) => {
			if (!active || err instanceof DOMException && err.name === "AbortError") return;
			setError(err instanceof Error ? err.message : "Unable to load image.");
			setLoading(false);
		});
		return () => {
			active = false;
			controller.abort();
			if (fallbackUrlToRevoke) URL.revokeObjectURL(fallbackUrlToRevoke);
		};
	}, [
		assetId,
		scopeId,
		shouldLoad
	]);
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: containerRef,
		className: `animate-pulse bg-subtle flex items-center justify-center ${containerClassName}`,
		"aria-busy": "true",
		"aria-label": `Loading ${alt}`
	});
	if (error || !objectUrl) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: containerRef,
		className: `bg-subtle text-muted flex flex-col items-center justify-center gap-1.5 p-4 text-center ${containerClassName}`,
		role: "img",
		"aria-label": `${alt} unavailable`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageOff, {
			className: "w-5 h-5 opacity-70",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs leading-snug max-w-[180px]",
			children: error || "Preview unavailable"
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: objectUrl,
		alt,
		className,
		style: imgStyle,
		loading: priority ? "eager" : "lazy",
		decoding: "async",
		"data-testid": testId
	});
}
export { AuthenticatedMediaImage as t };

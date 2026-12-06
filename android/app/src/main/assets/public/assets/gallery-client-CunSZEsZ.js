import { t as auth } from "./firebase-puuvyTd4.js";
import { r as resolveApiUrl } from "./runtime-config-CkkcPJBG.js";
// src/lib/gallery-client.ts
var GalleryUploadError = class extends Error {
	constructor(status, code, message) {
		super(message);
		this.name = "GalleryUploadError";
		this.status = status;
		this.code = code;
	}
};
function generateUploadIdempotencyKey() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `duet_${crypto.randomUUID()}`;
	return `duet_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}
function formatPhotoBytes(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	const kb = bytes / 1024;
	if (kb < 1024) return `${kb.toFixed(1)} KB`;
	return `${(kb / 1024).toFixed(2)} MB`;
}
function formatProviderLabel(provider) {
	switch (provider) {
		case "supabase": return "Supabase Private Storage (duet-booth)";
		case "gcs": return "Private Cloud Storage";
		case "local_private": return "Private Local Storage (Dev)";
		case "unconfigured": return "Storage Setup Required";
	}
}
/**
* Generates a crisp private thumbnail Blob (max 440px edge) via browser Canvas
* so gallery grid cards load quickly while keeping full-resolution archival images intact.
*/
async function createThumbnailBlob(sourceBlob, maxDimension = 440) {
	if (typeof document === "undefined" || typeof Image === "undefined") return null;
	const objectUrl = URL.createObjectURL(sourceBlob);
	try {
		const img = await new Promise((resolve, reject) => {
			const el = new Image();
			el.onload = () => resolve(el);
			el.onerror = () => reject(/* @__PURE__ */ new Error("Unable to decode image for thumbnail generation."));
			el.src = objectUrl;
		});
		const srcW = img.naturalWidth || img.width;
		const srcH = img.naturalHeight || img.height;
		if (srcW <= 0 || srcH <= 0) return null;
		const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
		const dstW = Math.max(1, Math.round(srcW * scale));
		const dstH = Math.max(1, Math.round(srcH * scale));
		const canvas = document.createElement("canvas");
		canvas.width = dstW;
		canvas.height = dstH;
		const ctx = canvas.getContext("2d");
		if (!ctx) return null;
		ctx.drawImage(img, 0, 0, dstW, dstH);
		return await new Promise((resolve) => {
			canvas.toBlob((b) => {
				if (b) {
					resolve(b);
					return;
				}
				canvas.toBlob((fallback) => resolve(fallback), "image/jpeg", .84);
			}, "image/webp", .82);
		});
	} catch {
		return null;
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}
async function getFreshBearerToken() {
	const user = auth.currentUser;
	if (!user) throw new GalleryUploadError(401, "UNAUTHORIZED", "Sign in to save or access private gallery photos.");
	return user.getIdToken();
}
function extensionForMime(mime) {
	if (mime === "image/jpeg") return "jpg";
	if (mime === "image/webp") return "webp";
	return "png";
}
/**
* Uploads a primary composition (+ optional thumbnail & source frames) to POST /api/photos
* with real XHR upload progress tracking and reusable Idempotency-Key deduplication.
*/
async function uploadPhotoWithProgress(req) {
	const token = await getFreshBearerToken();
	const form = new FormData();
	form.append("metadata", JSON.stringify(req.metadata));
	const primaryExt = extensionForMime(req.primaryBlob.type || "image/png");
	form.append("primary", req.primaryBlob, `composition.${primaryExt}`);
	if (req.thumbnailBlob) {
		const thumbExt = extensionForMime(req.thumbnailBlob.type || "image/webp");
		form.append("thumbnail", req.thumbnailBlob, `thumbnail.${thumbExt}`);
	}
	if (req.sourceBlobs && req.sourceBlobs.length > 0) req.sourceBlobs.slice(0, 6).forEach((blob, idx) => {
		const ext = extensionForMime(blob.type || "image/png");
		form.append(`source_${idx}`, blob, `source-${idx + 1}.${ext}`);
	});
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open("POST", resolveApiUrl("/api/photos"), true);
		xhr.timeout = 6e4;
		xhr.setRequestHeader("Authorization", `Bearer ${token}`);
		xhr.setRequestHeader("Idempotency-Key", req.idempotencyKey);
		xhr.upload.onprogress = (ev) => {
			if (ev.lengthComputable && ev.total > 0) {
				const pct = Math.min(99, Math.max(1, Math.round(ev.loaded / ev.total * 100)));
				req.onProgress?.(pct);
			}
		};
		xhr.onerror = () => {
			reject(new GalleryUploadError(0, "NETWORK_ERROR", "Network connection interrupted while uploading. You can safely retry without creating duplicates."));
		};
		xhr.ontimeout = () => {
			reject(new GalleryUploadError(408, "UPLOAD_TIMEOUT", "Upload timed out. Click Retry to safely complete the save."));
		};
		xhr.onload = () => {
			let parsed = null;
			try {
				parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
			} catch {
				parsed = null;
			}
			if (xhr.status >= 200 && xhr.status < 300 && parsed && parsed.photo) {
				req.onProgress?.(100);
				resolve(parsed);
				return;
			}
			const code = typeof parsed?.code === "string" ? parsed.code : "UPLOAD_FAILED";
			const msg = typeof parsed?.error === "string" ? parsed.error : `Upload failed with status ${xhr.status}.`;
			reject(new GalleryUploadError(xhr.status, code, msg));
		};
		xhr.send(form);
	});
}
/**
* Fetches a private media asset binary using Firebase Bearer authorization
* (never leaks auth tokens in query strings or browser history).
*/
async function fetchAuthenticatedMediaBlob(assetId, options) {
	const token = await getFreshBearerToken();
	const qs = options?.download ? "?download=1" : "";
	const response = await fetch(resolveApiUrl(`/api/media/${encodeURIComponent(assetId)}${qs}`), {
		method: "GET",
		headers: { Authorization: `Bearer ${token}` },
		signal: options?.signal,
		cache: "no-store"
	});
	if (!response.ok) {
		let message = `Unable to load private photo (${response.status}).`;
		try {
			const data = await response.json();
			if (data?.error) message = data.error;
		} catch {}
		throw new GalleryUploadError(response.status, "MEDIA_FETCH_FAILED", message);
	}
	const disposition = response.headers.get("Content-Disposition") ?? "";
	const filenameMatch = /filename="([^"]+)"/i.exec(disposition);
	return {
		blob: await response.blob(),
		filename: filenameMatch?.[1] ?? null
	};
}
/**
* Triggers a clean browser download of an authenticated private media asset.
*/
async function downloadAuthenticatedMedia(assetId, fallbackFilename) {
	const { blob, filename } = await fetchAuthenticatedMediaBlob(assetId, { download: true });
	const objectUrl = URL.createObjectURL(blob);
	try {
		const anchor = document.createElement("a");
		anchor.href = objectUrl;
		anchor.download = filename || fallbackFilename;
		document.body.appendChild(anchor);
		anchor.click();
		anchor.remove();
	} finally {
		window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
	}
}
export { formatPhotoBytes as a, uploadPhotoWithProgress as c, fetchAuthenticatedMediaBlob as i, createThumbnailBlob as n, formatProviderLabel as o, downloadAuthenticatedMedia as r, generateUploadIdempotencyKey as s, GalleryUploadError as t };

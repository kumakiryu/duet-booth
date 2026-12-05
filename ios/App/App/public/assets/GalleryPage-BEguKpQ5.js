import { Ct as Heart, H as RefreshCw, It as Eye, Jt as Check, O as SlidersVertical, Ot as FolderOpen, P as Share2, Xt as Camera, c as UserMinus, j as ShieldCheck, ln as require_react, t as X, vt as Images, zt as Download } from "./vendor-icons-BEWcrFZh.js";
import { t as PageHeader } from "./PageHeader-dn89srtG.js";
import { t as Tabs } from "./Tabs-CAd1w-H6.js";
import { F as invalidateQueryPrefix, M as useAuth, N as fetchCachedQuery, P as getCachedQuery, U as useRouter, h as Button, l as Alert, n as Skeleton, t as EmptyState, v as useToast } from "./index-ClV2PDR6.js";
import { t as Surface } from "./Surface-CryCBXlG.js";
import { t as AuthenticatedMediaImage } from "./AuthenticatedMediaImage-DvMmXIR4.js";
import { n as PhotoDetailModal, t as SharePhotoModal } from "./SharePhotoModal-B8ilD_EC.js";
import { r as downloadAuthenticatedMedia } from "./gallery-client-CLnj_3Eo.js";
import { t as require_jsx_runtime } from "./vendor-react-B-rKNXdk.js";
import { r as getPhotoboothLayout } from "./layouts-Ckv7kf4E.js";
// src/components/gallery/SharedAndConsentsView.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function formatShortDate(iso) {
	if (!iso) return "—";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function SharedAndConsentsView({ mode, sharedWithMe, pendingConsents, onSelectPhoto, onRefresh }) {
	const { apiFetch } = useAuth();
	const { pushToast } = useToast();
	const [busyKey, setBusyKey] = (0, import_react.useState)(null);
	const handleConsentDecision = async (shareId, decision) => {
		setBusyKey(`${shareId}:${decision}`);
		try {
			await apiFetch(`/api/photo-shares/${encodeURIComponent(shareId)}/respond`, {
				method: "POST",
				body: JSON.stringify({ decision })
			});
			pushToast({
				tone: decision === "approved" ? "success" : "info",
				title: decision === "approved" ? "Dual-consent share approved" : "Share request declined",
				description: decision === "approved" ? "Private access is now active for the approved recipient." : "The photo stays strictly private; the owner’s copy was not modified."
			});
			onRefresh();
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Consent action failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setBusyKey(null);
		}
	};
	const handleRemoveReference = async (shareId) => {
		setBusyKey(`remove:${shareId}`);
		try {
			await apiFetch(`/api/photo-shares/${encodeURIComponent(shareId)}/reference`, { method: "DELETE" });
			pushToast({
				tone: "info",
				title: "Removed from Shared With Me",
				description: "Your shared view reference was removed without affecting the owner’s photo."
			});
			onRefresh();
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not remove shared item",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setBusyKey(null);
		}
	};
	const handleDownloadShared = async (item) => {
		setBusyKey(`download:${item.shareId}`);
		try {
			const ext = item.photo.primaryAsset.mimeType === "image/jpeg" ? "jpg" : item.photo.primaryAsset.mimeType === "image/webp" ? "webp" : "png";
			await downloadAuthenticatedMedia(item.photo.primaryAsset.id, `duetbooth-shared-${item.photo.id.slice(0, 8)}.${ext}`);
			pushToast({
				tone: "success",
				title: "Download started"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Download failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setBusyKey(null);
		}
	};
	if (mode === "consents") {
		if (pendingConsents.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
				className: "w-5 h-5",
				"aria-hidden": "true"
			}),
			kicker: "Dual-Participant Consent Queue",
			title: "No pending share consent requests",
			description: "When a session partner requests to share a two-person photo with you or another connection, it will appear here for your explicit approval before access is unlocked."
		});
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-4",
			"data-testid": "pending-consents-list",
			children: pendingConsents.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-hairline-strong",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-mono text-shutter uppercase tracking-wide",
							children: req.consentType === "co_participant_share_consent" ? "Co-Participant Approval Needed" : "Incoming Mutual Share Approval"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-base font-semibold text-ink truncate",
							children: req.photoTitle || "Untitled Photobooth Strip"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-ink-secondary leading-relaxed",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: req.owner.displayName }),
								" (@",
								req.owner.username,
								") wants to share this",
								" ",
								req.captureMode,
								" capture with ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: req.recipient.displayName }),
								" (@",
								req.recipient.username,
								"). Access remains locked until you approve."
							]
						}),
						req.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted italic",
							children: [
								"“",
								req.note,
								"”"
							]
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-mono text-muted",
							children: [
								"Requested ",
								formatShortDate(req.createdAt),
								" · Captured",
								" ",
								formatShortDate(req.photoCreatedAt)
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "primary",
						loading: busyKey === `${req.shareId}:approved`,
						disabled: Boolean(busyKey),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }),
						onClick: () => void handleConsentDecision(req.shareId, "approved"),
						children: "Approve Share"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						loading: busyKey === `${req.shareId}:declined`,
						disabled: Boolean(busyKey),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
						onClick: () => void handleConsentDecision(req.shareId, "declined"),
						children: "Decline"
					})]
				})]
			}, req.shareId))
		});
	}
	if (sharedWithMe.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
			className: "w-5 h-5",
			"aria-hidden": "true"
		}),
		kicker: "Shared With Me · Private Mutual Access",
		title: "No photos have been shared with you yet",
		description: "Photos explicitly shared with you by accepted mutual connections (after dual consent when both people appear) will appear here."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5",
		"data-testid": "shared-with-me-grid",
		children: sharedWithMe.map((item) => {
			const previewAssetId = item.photo.thumbnailAssetId || item.photo.primaryAsset.id;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "none",
				className: "overflow-hidden flex flex-col justify-between group hover:border-hairline-strong transition-colors",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onSelectPhoto(item.photoId),
					className: "block w-full text-left cursor-pointer focus-visible:outline-none",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "aspect-[4/3] bg-subtle border-b border-hairline overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
							assetId: previewAssetId,
							alt: item.photo.title || `Photo shared by ${item.owner.displayName}`,
							className: "w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-mono text-muted truncate",
								children: [
									"Shared by @",
									item.owner.username,
									" · ",
									formatShortDate(item.sharedAt ?? item.createdAt)
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-sm font-semibold text-ink truncate",
								children: item.photo.title || "Untitled Photo"
							}),
							item.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted line-clamp-2",
								children: [
									"“",
									item.note,
									"”"
								]
							}) : null
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 pb-3.5 pt-2 border-t border-hairline flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }),
							onClick: () => onSelectPhoto(item.photoId),
							children: "View"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							loading: busyKey === `download:${item.shareId}`,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }),
							onClick: () => void handleDownloadShared(item),
							children: "Save"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						loading: busyKey === `remove:${item.shareId}`,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-3.5 h-3.5" }),
						title: "Remove from your Shared With Me view (does not delete owner's copy)",
						onClick: () => void handleRemoveReference(item.shareId),
						children: "Remove"
					})]
				})]
			}, item.shareId);
		})
	});
}
// src/pages/GalleryPage.tsx
function formatCardDate(iso) {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function getLayoutLabel(layoutId) {
	try {
		return getPhotoboothLayout(layoutId).name;
	} catch {
		return layoutId.replace(/_/g, " ");
	}
}
function normalizeCollections(raw) {
	if (!Array.isArray(raw)) return [];
	return raw.map((entry) => {
		if (typeof entry === "string") return {
			name: entry,
			count: 0
		};
		if (entry && typeof entry === "object" && "name" in entry) {
			const rec = entry;
			return {
				name: typeof rec.name === "string" ? rec.name : String(rec.name ?? ""),
				count: typeof rec.count === "number" && Number.isFinite(rec.count) ? rec.count : 0
			};
		}
		return null;
	}).filter((c) => Boolean(c && c.name));
}
function GalleryPage() {
	const { navigate } = useRouter();
	const { firebaseUser, apiFetch } = useAuth();
	const { pushToast } = useToast();
	const uid = firebaseUser?.uid ?? null;
	const initialOwned = getCachedQuery(uid, "/api/photos?filter=all&limit=18");
	const initialShares = getCachedQuery(uid, "/api/photo-shares");
	const initialStorage = getCachedQuery(uid, "/api/gallery/storage-status");
	const [activeTab, setActiveTab] = (0, import_react.useState)("all");
	const [selectedCollection, setSelectedCollection] = (0, import_react.useState)("");
	const [collections, setCollections] = (0, import_react.useState)(() => normalizeCollections(initialOwned?.collections));
	const [photos, setPhotos] = (0, import_react.useState)(() => initialOwned?.items ?? []);
	const [nextCursor, setNextCursor] = (0, import_react.useState)(() => initialOwned?.nextCursor ?? null);
	const [loading, setLoading] = (0, import_react.useState)(() => !initialOwned);
	const [loadingMore, setLoadingMore] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [sharedWithMe, setSharedWithMe] = (0, import_react.useState)(() => initialShares?.sharedWithMe ?? []);
	const [pendingConsents, setPendingConsents] = (0, import_react.useState)(() => initialShares?.pendingConsents ?? []);
	const [loadingShares, setLoadingShares] = (0, import_react.useState)(() => !initialShares);
	const [storageStatus, setStorageStatus] = (0, import_react.useState)(() => initialStorage ?? null);
	const [selectedPhotoId, setSelectedPhotoId] = (0, import_react.useState)(null);
	const [detailRefreshSignal, setDetailRefreshSignal] = (0, import_react.useState)(0);
	const [shareModalPhoto, setShareModalPhoto] = (0, import_react.useState)(null);
	const [favoriteBusyId, setFavoriteBusyId] = (0, import_react.useState)(null);
	const ownedRequestSeqRef = (0, import_react.useRef)(0);
	const loadStorageStatus = (0, import_react.useCallback)(async (force = false) => {
		const url = "/api/gallery/storage-status";
		const cached = force ? null : getCachedQuery(uid, url);
		if (cached) {
			setStorageStatus(cached);
			return;
		}
		try {
			const status = await fetchCachedQuery(uid, url, () => apiFetch(url), { force });
			setStorageStatus(status);
		} catch {}
	}, [apiFetch, uid]);
	const loadShares = (0, import_react.useCallback)(async (force = false) => {
		const url = "/api/photo-shares";
		const cached = force ? null : getCachedQuery(uid, url);
		if (cached) {
			setSharedWithMe(cached.sharedWithMe);
			setPendingConsents(cached.pendingConsents);
			setLoadingShares(false);
		} else setLoadingShares(true);
		try {
			const data = await fetchCachedQuery(uid, url, () => apiFetch(url), { force });
			setSharedWithMe(data.sharedWithMe);
			setPendingConsents(data.pendingConsents);
		} catch {} finally {
			setLoadingShares(false);
		}
	}, [apiFetch, uid]);
	const loadOwnedPhotos = (0, import_react.useCallback)(async (opts) => {
		const filterParam = activeTab === "sessions" ? "sessions" : activeTab === "favorites" ? "favorites" : "all";
		const params = new URLSearchParams();
		params.set("filter", filterParam);
		params.set("limit", "18");
		if (selectedCollection) params.set("collection", selectedCollection);
		if (opts?.cursor) params.set("cursor", opts.cursor);
		const url = `/api/photos?${params.toString()}`;
		const seq = ++ownedRequestSeqRef.current;
		const cached = !opts?.append && !opts?.force ? getCachedQuery(uid, url) : null;
		if (opts?.append) setLoadingMore(true);
		else if (cached) {
			setCollections(normalizeCollections(cached.collections));
			setNextCursor(cached.nextCursor);
			setPhotos(cached.items);
			setLoading(false);
		} else setLoading(true);
		setError(null);
		try {
			const data = opts?.append ? await apiFetch(url) : await fetchCachedQuery(uid, url, () => apiFetch(url), { force: opts?.force });
			if (seq !== ownedRequestSeqRef.current) return;
			setCollections(normalizeCollections(data.collections));
			setNextCursor(data.nextCursor);
			if (opts?.append) setPhotos((prev) => {
				const seen = new Set(prev.map((p) => p.id));
				return [...prev, ...data.items.filter((item) => !seen.has(item.id))];
			});
			else setPhotos(data.items);
		} catch (err) {
			if (seq !== ownedRequestSeqRef.current) return;
			if (!cached) setError(err instanceof Error ? err.message : "Unable to load your private gallery.");
		} finally {
			if (seq === ownedRequestSeqRef.current) {
				setLoading(false);
				setLoadingMore(false);
			}
		}
	}, [
		activeTab,
		selectedCollection,
		apiFetch,
		uid
	]);
	(0, import_react.useEffect)(() => {
		loadStorageStatus();
		if (activeTab !== "shared" && activeTab !== "consents") loadShares();
	}, []);
	(0, import_react.useEffect)(() => {
		if (activeTab === "shared" || activeTab === "consents") loadShares();
		else loadOwnedPhotos();
	}, [
		activeTab,
		selectedCollection,
		loadOwnedPhotos,
		loadShares
	]);
	const handleToggleQuickFavorite = async (item) => {
		setFavoriteBusyId(item.id);
		try {
			const res = await apiFetch(`/api/photos/${encodeURIComponent(item.id)}`, {
				method: "PATCH",
				body: JSON.stringify({ isFavorite: !item.isFavorite })
			});
			invalidateQueryPrefix("/api/photos");
			setPhotos((prev) => {
				if (activeTab === "favorites" && !res.photo.isFavorite) return prev.filter((p) => p.id !== item.id);
				return prev.map((p) => p.id === item.id ? {
					...p,
					isFavorite: res.photo.isFavorite
				} : p);
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not update favorite",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setFavoriteBusyId(null);
		}
	};
	const handlePhotoUpdated = (updated) => {
		invalidateQueryPrefix("/api/photos");
		invalidateQueryPrefix("/api/photo-shares");
		setPhotos((prev) => {
			if (activeTab === "favorites" && !updated.isFavorite) return prev.filter((p) => p.id !== updated.id);
			return prev.map((p) => p.id === updated.id ? {
				...p,
				title: updated.title,
				caption: updated.caption,
				collectionName: updated.collectionName,
				isFavorite: updated.isFavorite,
				activeShareCount: updated.activeShareCount,
				pendingShareCount: updated.pendingShareCount
			} : p);
		});
		loadShares(true);
	};
	const handlePhotoDeleted = (deletedPhotoId) => {
		invalidateQueryPrefix("/api/photos");
		invalidateQueryPrefix("/api/photo-shares");
		setPhotos((prev) => prev.filter((p) => p.id !== deletedPhotoId));
		loadShares(true);
	};
	const tabs = [
		{
			id: "all",
			label: "All"
		},
		{
			id: "sessions",
			label: "With Friends"
		},
		{
			id: "favorites",
			label: "Favorites"
		},
		{
			id: "shared",
			label: sharedWithMe.length > 0 ? `Shared (${sharedWithMe.length})` : "Shared"
		},
		{
			id: "consents",
			label: pendingConsents.length > 0 ? `Requests (${pendingConsents.length})` : "Requests"
		}
	];
	const isOwnedTab = activeTab === "all" || activeTab === "sessions" || activeTab === "favorites";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		"data-testid": "gallery-page",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "My Gallery",
				description: "Your private photobooth strips, edits, and shared moments.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
						onClick: () => {
							loadStorageStatus(true);
							loadShares(true);
							if (isOwnedTab) loadOwnedPhotos({ force: true });
						},
						children: "Refresh"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
						onClick: () => navigate("/booth/live"),
						children: "Take Photos"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-b border-hairline pb-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tabs, {
					items: tabs,
					activeId: activeTab,
					onChange: (next) => {
						setActiveTab(next);
						if (next === "shared" || next === "consents") setSelectedCollection("");
					},
					ariaLabel: "Filter personal gallery"
				})
			}),
			storageStatus && !storageStatus.configured ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
				tone: "warning",
				title: "Private Cloud Storage Setup Required",
				children: [
					storageStatus.notice,
					" Set ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
						className: "font-mono",
						children: "SUPABASE_URL"
					}),
					",",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
						className: "font-mono",
						children: "SUPABASE_STORAGE_BUCKET=duet-booth"
					}),
					", and",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
						className: "font-mono",
						children: "SUPABASE_SERVICE_ROLE_KEY"
					}),
					" in your private server environment secrets to enable saving new photos."
				]
			}) : storageStatus && storageStatus.provider === "local_private" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "info",
				title: "Development Private Storage Active",
				children: storageStatus.notice
			}) : null,
			pendingConsents.length > 0 && activeTab !== "consents" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "info",
				title: `${pendingConsents.length} pending dual-consent share ${pendingConsents.length === 1 ? "request" : "requests"}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Review and approve or decline pending two-person photo share requests before access is unlocked." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						onClick: () => setActiveTab("consents"),
						children: "Review Requests"
					})]
				})
			}) : null,
			isOwnedTab && collections.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				role: "group",
				"aria-label": "Filter by collection",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 text-xs font-mono text-muted mr-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderOpen, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), "Collections:"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-pressed": selectedCollection === "",
						onClick: () => setSelectedCollection(""),
						className: ["px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer", selectedCollection === "" ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink"].join(" "),
						children: "All"
					}),
					collections.map((col) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": selectedCollection === col.name,
						onClick: () => setSelectedCollection(col.name),
						className: ["inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer", selectedCollection === col.name ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: col.name }), col.count > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-[11px] opacity-75",
							children: col.count
						}) : null]
					}, col.name))
				]
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load gallery",
				children: error
			}) : null,
			activeTab === "shared" || activeTab === "consents" ? loadingShares ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5",
				"aria-busy": "true",
				children: [
					0,
					1,
					2
				].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "aspect-[4/3] w-full rounded-xl" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-4 w-32" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3 w-48" })
					]
				}, i))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SharedAndConsentsView, {
				mode: activeTab,
				sharedWithMe,
				pendingConsents,
				onSelectPhoto: (photoId) => setSelectedPhotoId(photoId),
				onRefresh: () => {
					invalidateQueryPrefix("/api/photo-shares");
					loadShares(true);
				}
			}) : loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5",
				"aria-busy": "true",
				children: [
					0,
					1,
					2,
					3,
					4,
					5
				].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "none",
					className: "overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "aspect-[4/3] w-full rounded-none" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-4 w-36" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3 w-48" })]
					})]
				}, i))
			}) : photos.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {
					className: "w-5 h-5",
					"aria-hidden": "true"
				}),
				title: selectedCollection ? `No photos in "${selectedCollection}"` : activeTab === "favorites" ? "No favorites yet" : activeTab === "sessions" ? "No friend sessions saved yet" : "Your gallery is empty",
				description: selectedCollection ? "Clear the collection filter or save a new strip into this collection." : "Snap a strip in the Photobooth or edit photos in the Photo Editor, then save them here.",
				action: selectedCollection ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => setSelectedCollection(""),
					children: "Show All Collections"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
					onClick: () => navigate("/booth/live"),
					children: "Open Photobooth"
				}),
				secondaryAction: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/studio/preview"),
					children: "Photo Editor"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5",
					"data-testid": "owned-gallery-grid",
					children: photos.map((item, idx) => {
						const previewAssetId = item.thumbnailAssetId || item.primaryAsset.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
							padding: "none",
							className: "overflow-hidden flex flex-col justify-between group hover:border-hairline-strong transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setSelectedPhotoId(item.id),
								className: "block w-full text-left cursor-pointer focus-visible:outline-none",
								"data-testid": `gallery-card-${item.id}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "aspect-[4/3] bg-subtle border-b border-hairline overflow-hidden",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
										assetId: previewAssetId,
										alt: item.title || "Private DuetBooth strip",
										priority: idx < 6,
										className: "w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] font-mono text-muted truncate",
											children: [
												formatCardDate(item.createdAt),
												" · ",
												getLayoutLabel(item.layoutId),
												item.coParticipant ? ` · with @${item.coParticipant.username}` : ""
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-display text-sm font-semibold text-ink truncate",
											children: item.title || "Untitled Photo"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-muted truncate",
											children: [item.collectionName, item.moderationStatus === "restricted" ? " · Moderation restricted (sharing paused)" : item.activeShareCount > 0 ? ` · Shared (${item.activeShareCount})` : item.pendingShareCount > 0 ? ` · Pending consent (${item.pendingShareCount})` : " · Private"]
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-4 py-2.5 border-t border-hairline flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: favoriteBusyId === item.id,
									onClick: () => void handleToggleQuickFavorite(item),
									"aria-label": item.isFavorite ? "Remove favorite" : "Favorite photo",
									className: "inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, {
										className: `w-3.5 h-3.5 ${item.isFavorite ? "fill-shutter text-shutter" : ""}`,
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.isFavorite ? "Favorited" : "Favorite" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => navigate(`/studio/${encodeURIComponent(item.id)}`),
										className: "inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSelectedPhotoId(item.id),
										className: "inline-flex items-center gap-1 text-xs font-medium text-shutter hover:underline cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Details" })]
									})]
								})]
							})]
						}, item.id);
					})
				}), nextCursor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-center pt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						loading: loadingMore,
						onClick: () => void loadOwnedPhotos({
							cursor: nextCursor,
							append: true
						}),
						children: "Load More Photos"
					})
				}) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoDetailModal, {
				photoId: selectedPhotoId,
				onClose: () => setSelectedPhotoId(null),
				onPhotoUpdated: handlePhotoUpdated,
				onPhotoDeleted: handlePhotoDeleted,
				onReferenceRemoved: () => {
					invalidateQueryPrefix("/api/photo-shares");
					loadShares(true);
				},
				onOpenShareModal: (photo) => setShareModalPhoto(photo),
				refreshSignal: detailRefreshSignal
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SharePhotoModal, {
				open: Boolean(shareModalPhoto),
				photo: shareModalPhoto,
				onClose: () => setShareModalPhoto(null),
				onShared: () => {
					invalidateQueryPrefix("/api/photos");
					invalidateQueryPrefix("/api/photo-shares");
					setDetailRefreshSignal((n) => n + 1);
					loadShares(true);
					if (isOwnedTab) loadOwnedPhotos({ force: true });
				}
			})
		]
	});
}
export { GalleryPage };

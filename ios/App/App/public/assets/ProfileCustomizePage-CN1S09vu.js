import { B as Save, D as SlidersHorizontal, E as Smartphone, H as RotateCcw, Mt as FolderHeart, Q as Palette, X as Pencil, _n as require_react, en as Check, f as Upload, g as Trash2, ln as Award, m as Type, mn as ArrowDown, mt as LayoutGrid, nt as Monitor, pn as ArrowLeft, q as Plus, un as ArrowUp, w as Sparkles, x as Sticker, xt as Image, zt as Eye } from "./vendor-icons-R3Xuohtn.js";
import { B as Modal, F as Alert, I as Switch, L as Input, R as Textarea, V as Button, W as useToast, _t as useRouter, at as useAuth, ct as invalidateQueryPrefix, ot as fetchCachedQuery, st as getCachedQuery, ut as invalidateCachedMediaAsset } from "./index-CS0LzYIn.js";
import { t as Surface } from "./Surface-DY083Fis.js";
import { r as resolveApiUrl } from "./runtime-config-CkkcPJBG.js";
import { s as selectOwnHighlightPhotos } from "./profile-view-Dk8kZ8Ad.js";
import { _ as getRecommendedPreviewTabForStudioCategory, d as PROFILE_INTRO_ACCENTS, f as PROFILE_INTRO_STYLES, h as PROFILE_WIDGET_CATALOG, l as PRESET_BANNERS, m as PROFILE_THEMES, n as UnifiedProfileView, p as PROFILE_LAYOUTS, r as ProfileDecorationArt, t as EditProfileModal, u as PROFILE_DECORATIONS_CATALOG } from "./EditProfileModal-D_SpEN2E.js";
import { t as AuthenticatedMediaImage } from "./AuthenticatedMediaImage-DDYs8wds.js";
import { t as require_jsx_runtime } from "./vendor-react-D6YvSmbZ.js";
// src/pages/ProfileCustomizePage.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var STUDIO_CATEGORIES = [
	{
		id: "theme",
		label: "Theme",
		icon: Palette
	},
	{
		id: "layout",
		label: "Layout",
		icon: LayoutGrid
	},
	{
		id: "banner",
		label: "Banner",
		icon: Image
	},
	{
		id: "intro",
		label: "Intro",
		icon: Type
	},
	{
		id: "featured",
		label: "Featured",
		icon: FolderHeart
	},
	{
		id: "widgets",
		label: "Widgets",
		icon: SlidersHorizontal
	},
	{
		id: "decorations",
		label: "Stickers",
		icon: Sticker
	},
	{
		id: "badges",
		label: "Badges",
		icon: Award
	}
];
function buildDraftFromWorkspace(ws) {
	return {
		themeId: ws.customization.themeId,
		layoutId: ws.customization.layoutId,
		introStyle: ws.customization.introStyle,
		introAccent: ws.customization.introAccent,
		bannerType: ws.customization.bannerType,
		bannerPresetId: ws.customization.bannerPresetId,
		bannerAssetId: ws.customization.bannerAssetId,
		bannerCrop: { ...ws.customization.bannerCrop },
		showBadges: ws.customization.showBadges,
		widgets: ws.customization.widgets.map((w) => ({
			...w,
			config: { ...w.config }
		})),
		featuredItems: ws.rawFeaturedItems.map((f) => ({ ...f })),
		decorations: ws.customization.decorations.map((d) => ({ ...d }))
	};
}
function ProfileCustomizePage() {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, accountBundle, apiFetch } = useAuth();
	const uid = firebaseUser?.uid ?? null;
	const initialCachedPhotos = getCachedQuery(uid, "/api/photos?limit=36");
	const [workspace, setWorkspace] = (0, import_react.useState)(null);
	const [studioOwnedPhotos, setStudioOwnedPhotos] = (0, import_react.useState)(() => initialCachedPhotos?.items ?? []);
	const [draft, setDraft] = (0, import_react.useState)(null);
	const [savedSnapshotJson, setSavedSnapshotJson] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [loadError, setLoadError] = (0, import_react.useState)("");
	const [saveError, setSaveError] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [activeCategory, setActiveCategory] = (0, import_react.useState)("theme");
	const [previewTab, setPreviewTab] = (0, import_react.useState)("strips");
	const [previewViewport, setPreviewViewport] = (0, import_react.useState)("desktop");
	const [mobilePane, setMobilePane] = (0, import_react.useState)("editor");
	const [bannerUploading, setBannerUploading] = (0, import_react.useState)(false);
	const [bannerRemoving, setBannerRemoving] = (0, import_react.useState)(false);
	const [bannerLocalPreviewUrl, setBannerLocalPreviewUrl] = (0, import_react.useState)(null);
	const bannerInputRef = (0, import_react.useRef)(null);
	const [selectedDecorationId, setSelectedDecorationId] = (0, import_react.useState)(null);
	const [resetModalOpen, setResetModalOpen] = (0, import_react.useState)(false);
	const [resetting, setResetting] = (0, import_react.useState)(false);
	const [discardModalOpen, setDiscardModalOpen] = (0, import_react.useState)(false);
	const [editIdentityOpen, setEditIdentityOpen] = (0, import_react.useState)(false);
	const handleSelectCategory = (0, import_react.useCallback)((category) => {
		setActiveCategory(category);
		setPreviewTab(getRecommendedPreviewTabForStudioCategory(category));
	}, []);
	const loadWorkspace = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setLoadError("");
		try {
			const photosKey = "/api/photos?limit=36";
			const [data, photosRes] = await Promise.all([apiFetch("/api/me/profile-customization"), fetchCachedQuery(uid, photosKey, () => apiFetch(photosKey)).catch(() => ({ items: [] }))]);
			setWorkspace(data);
			if (photosRes.items.length > 0) setStudioOwnedPhotos(photosRes.items);
			const initialDraft = buildDraftFromWorkspace(data);
			setDraft(initialDraft);
			setSavedSnapshotJson(JSON.stringify(initialDraft));
			setSelectedDecorationId(initialDraft.decorations[0]?.id ?? null);
		} catch (err) {
			const apiErr = err;
			if (apiErr?.status === 404 || apiErr?.code === "NOT_FOUND") setLoadError("Profile Customization API endpoint was not found on the connected backend server. If you are using a separate deployed API (such as Render), please redeploy the backend with the latest changes and refresh.");
			else setLoadError(err instanceof Error ? err.message : "Unable to load Profile Customization Studio.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch, uid]);
	(0, import_react.useEffect)(() => {
		loadWorkspace();
	}, [loadWorkspace]);
	const previewHighlights = (0, import_react.useMemo)(() => {
		if (studioOwnedPhotos.length > 0) return selectOwnHighlightPhotos(studioOwnedPhotos, 12);
		if (!workspace) return [];
		return workspace.eligiblePhotos.filter((p) => (p.collectionName ?? "").trim().toLowerCase() === "highlights").slice(0, 12).map((p) => ({
			photoId: p.id,
			assetId: p.thumbnailAssetId || p.primaryAssetId,
			title: p.title ?? "",
			caption: p.caption ?? "",
			layoutId: p.layoutType,
			captureMode: p.captureMode || "solo",
			isFavorite: p.isFavorite,
			createdAt: p.createdAt
		}));
	}, [studioOwnedPhotos, workspace]);
	const previewGridPhotos = (0, import_react.useMemo)(() => {
		if (studioOwnedPhotos.length > 0) return studioOwnedPhotos.map((photo) => ({
			photoId: photo.id,
			assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
			title: photo.title,
			caption: photo.caption,
			layoutId: photo.layoutId,
			captureMode: photo.captureMode,
			isFavorite: photo.isFavorite,
			createdAt: photo.createdAt,
			moderationStatus: photo.moderationStatus
		}));
		if (!workspace) return [];
		return workspace.eligiblePhotos.map((p) => ({
			photoId: p.id,
			assetId: p.thumbnailAssetId || p.primaryAssetId,
			title: p.title ?? "",
			caption: p.caption ?? "",
			layoutId: p.layoutType,
			captureMode: p.captureMode || "solo",
			isFavorite: p.isFavorite,
			createdAt: p.createdAt
		}));
	}, [studioOwnedPhotos, workspace]);
	const previewFavoritePhotos = (0, import_react.useMemo)(() => previewGridPhotos.filter((p) => p.isFavorite), [previewGridPhotos]);
	const isDirty = (0, import_react.useMemo)(() => {
		if (!draft) return false;
		return JSON.stringify(draft) !== savedSnapshotJson;
	}, [draft, savedSnapshotJson]);
	(0, import_react.useEffect)(() => {
		if (!isDirty) return;
		const handler = (e) => {
			e.preventDefault();
			e.returnValue = "";
		};
		window.addEventListener("beforeunload", handler);
		return () => window.removeEventListener("beforeunload", handler);
	}, [isDirty]);
	const livePreviewCustomization = (0, import_react.useMemo)(() => {
		if (!workspace || !draft) return null;
		const photoMap = new Map(workspace.eligiblePhotos.map((p) => [p.id, p]));
		const albumMap = new Map(workspace.eligibleAlbums.map((a) => [a.albumName.toLowerCase(), a]));
		const featuredPhotos = [];
		const featuredAlbums = [];
		for (const item of draft.featuredItems) if (item.itemType === "photo" && item.photoId) {
			const photo = photoMap.get(item.photoId);
			if (!photo) continue;
			featuredPhotos.push({
				id: item.id,
				photoId: photo.id,
				audience: item.audience,
				sortOrder: item.sortOrder,
				primaryAssetId: photo.primaryAssetId,
				thumbnailAssetId: photo.thumbnailAssetId,
				layoutType: photo.layoutType,
				captureMode: photo.captureMode,
				title: photo.title,
				caption: photo.caption,
				collectionName: photo.collectionName,
				isFavorite: photo.isFavorite,
				createdAt: photo.createdAt
			});
		} else if (item.itemType === "album" && item.albumName) {
			const album = albumMap.get(item.albumName.toLowerCase());
			if (!album) continue;
			featuredAlbums.push({
				id: item.id,
				albumName: album.albumName,
				audience: item.audience,
				sortOrder: item.sortOrder,
				photoCount: album.photoCount,
				coverAssetId: album.coverAssetId,
				previewAssetIds: album.coverAssetId ? [album.coverAssetId] : []
			});
		}
		return {
			themeId: draft.themeId,
			layoutId: draft.layoutId,
			introStyle: draft.introStyle,
			introAccent: draft.introAccent,
			bannerType: draft.bannerType,
			bannerPresetId: draft.bannerPresetId,
			bannerAssetId: draft.bannerAssetId,
			bannerCrop: draft.bannerCrop,
			showBadges: draft.showBadges,
			widgets: draft.widgets,
			featuredPhotos,
			featuredAlbums,
			favoriteMemories: workspace.customization.favoriteMemories,
			decorations: draft.decorations,
			badges: workspace.customization.badges,
			stats: workspace.customization.stats,
			updatedAt: workspace.customization.updatedAt
		};
	}, [workspace, draft]);
	const activeProfileIdentity = (0, import_react.useMemo)(() => ({
		displayName: accountBundle?.profile?.displayName ?? "Member",
		username: accountBundle?.profile?.username ?? "",
		bio: accountBundle?.profile?.bio ?? "",
		avatarUrl: accountBundle?.profile?.avatarUrl ?? null,
		connectionIntent: accountBundle?.profile?.connectionIntent ?? "creative_hangout",
		availabilityStatus: accountBundle?.profile?.availabilityStatus ?? null,
		preferredBoothModes: accountBundle?.profile?.preferredBoothModes ?? [],
		interests: accountBundle?.interests ?? []
	}), [accountBundle]);
	const handleSave = async () => {
		if (!draft) return;
		setSaving(true);
		setSaveError("");
		try {
			const updated = await apiFetch("/api/me/profile-customization", {
				method: "PUT",
				body: JSON.stringify({
					themeId: draft.themeId,
					layoutId: draft.layoutId,
					introStyle: draft.introStyle,
					introAccent: draft.introAccent,
					bannerType: draft.bannerType,
					bannerPresetId: draft.bannerPresetId,
					bannerCrop: draft.bannerCrop,
					showBadges: draft.showBadges,
					widgets: draft.widgets,
					featuredItems: draft.featuredItems.map((item, idx) => ({
						itemType: item.itemType,
						photoId: item.photoId,
						albumName: item.albumName,
						audience: item.audience,
						sortOrder: idx
					})),
					decorations: draft.decorations
				})
			});
			setWorkspace(updated);
			const nextDraft = buildDraftFromWorkspace(updated);
			setDraft(nextDraft);
			setSavedSnapshotJson(JSON.stringify(nextDraft));
			invalidateQueryPrefix("/api/profiles/");
			invalidateQueryPrefix("/api/me/profile-customization");
			pushToast({
				tone: "success",
				title: "Profile customization published",
				description: "Your theme, layout, and profile sections are now live."
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Unable to save profile customization.";
			setSaveError(msg);
			pushToast({
				tone: "error",
				title: "Could not save",
				description: msg
			});
		} finally {
			setSaving(false);
		}
	};
	const handleBannerFileSelected = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file || !firebaseUser || !draft) return;
		if (![
			"image/png",
			"image/jpeg",
			"image/webp"
		].includes(file.type)) {
			pushToast({
				tone: "error",
				title: "Unsupported file format",
				description: "Please upload a PNG, JPEG, or WebP banner image."
			});
			return;
		}
		const previewUrl = URL.createObjectURL(file);
		setBannerLocalPreviewUrl(previewUrl);
		setBannerUploading(true);
		setSaveError("");
		try {
			const token = await firebaseUser.getIdToken();
			const formData = new FormData();
			formData.append("banner", file, file.name);
			formData.append("crop", JSON.stringify(draft.bannerCrop));
			const response = await fetch(resolveApiUrl("/api/me/profile-customization/banner"), {
				method: "POST",
				headers: { Authorization: `Bearer ${token}` },
				body: formData
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) throw new Error(data.error || "Failed to upload custom banner.");
			const prevAssetId = draft.bannerAssetId;
			if (prevAssetId) invalidateCachedMediaAsset(prevAssetId);
			const updatedWorkspace = data.workspace;
			setWorkspace(updatedWorkspace);
			setDraft((prev) => prev ? {
				...prev,
				bannerType: "custom",
				bannerPresetId: null,
				bannerAssetId: updatedWorkspace.customization.bannerAssetId
			} : buildDraftFromWorkspace(updatedWorkspace));
			setSavedSnapshotJson((prevJson) => {
				try {
					const parsed = JSON.parse(prevJson);
					return JSON.stringify({
						...parsed,
						bannerType: "custom",
						bannerPresetId: null,
						bannerAssetId: updatedWorkspace.customization.bannerAssetId
					});
				} catch {
					return prevJson;
				}
			});
			invalidateQueryPrefix("/api/profiles/");
			pushToast({
				tone: "success",
				title: "Custom banner uploaded",
				description: "Stored privately and verified. Adjust crop position or Save Changes."
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Unable to upload banner.";
			setSaveError(msg);
			pushToast({
				tone: "error",
				title: "Banner upload failed",
				description: msg
			});
		} finally {
			setBannerUploading(false);
			URL.revokeObjectURL(previewUrl);
			setBannerLocalPreviewUrl(null);
		}
	};
	const handleRemoveCustomBanner = async () => {
		if (!draft) return;
		setBannerRemoving(true);
		setSaveError("");
		try {
			const prevAssetId = draft.bannerAssetId;
			const updated = await apiFetch("/api/me/profile-customization/banner", { method: "DELETE" });
			if (prevAssetId) invalidateCachedMediaAsset(prevAssetId);
			setWorkspace(updated);
			setDraft((prev) => prev ? {
				...prev,
				bannerType: "none",
				bannerPresetId: null,
				bannerAssetId: null,
				bannerCrop: {
					positionX: 50,
					positionY: 50,
					zoom: 100
				}
			} : buildDraftFromWorkspace(updated));
			setSavedSnapshotJson((prevJson) => {
				try {
					const parsed = JSON.parse(prevJson);
					return JSON.stringify({
						...parsed,
						bannerType: "none",
						bannerPresetId: null,
						bannerAssetId: null,
						bannerCrop: {
							positionX: 50,
							positionY: 50,
							zoom: 100
						}
					});
				} catch {
					return prevJson;
				}
			});
			invalidateQueryPrefix("/api/profiles/");
			pushToast({
				tone: "info",
				title: "Banner removed"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not remove banner",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setBannerRemoving(false);
		}
	};
	const handleConfirmReset = async () => {
		setResetting(true);
		try {
			const prevAssetId = draft?.bannerAssetId ?? null;
			const updated = await apiFetch("/api/me/profile-customization/reset", { method: "POST" });
			if (prevAssetId) invalidateCachedMediaAsset(prevAssetId);
			setWorkspace(updated);
			const freshDraft = buildDraftFromWorkspace(updated);
			setDraft(freshDraft);
			setSavedSnapshotJson(JSON.stringify(freshDraft));
			setSelectedDecorationId(null);
			setResetModalOpen(false);
			invalidateQueryPrefix("/api/profiles/");
			pushToast({
				tone: "info",
				title: "Profile customization reset",
				description: "Restored Warm Studio theme, Classic layout, and default widgets."
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Reset failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setResetting(false);
		}
	};
	const handleBackOrCancel = () => {
		if (isDirty) setDiscardModalOpen(true);
		else navigate("/profile");
	};
	const moveWidget = (index, direction) => {
		setDraft((prev) => {
			if (!prev) return prev;
			const target = index + direction;
			if (target < 0 || target >= prev.widgets.length) return prev;
			const next = [...prev.widgets];
			const [moved] = next.splice(index, 1);
			next.splice(target, 0, moved);
			return {
				...prev,
				widgets: next.map((w, idx) => ({
					...w,
					sortOrder: idx
				}))
			};
		});
	};
	const updateWidget = (id, patch) => {
		setDraft((prev) => {
			if (!prev) return prev;
			return {
				...prev,
				widgets: prev.widgets.map((w) => w.id === id ? {
					...w,
					...patch
				} : w)
			};
		});
	};
	const addCustomTextWidget = () => {
		setDraft((prev) => {
			if (!prev) return prev;
			if (prev.widgets.filter((w) => w.widgetType === "custom_text").length >= 2) return prev;
			const nextItem = {
				id: `custom-text-${Date.now()}`,
				widgetType: "custom_text",
				enabled: true,
				sortOrder: prev.widgets.length,
				visibility: "everyone",
				appearance: "soft",
				config: {
					title: "Studio Prompt",
					body: ""
				}
			};
			return {
				...prev,
				widgets: [...prev.widgets, nextItem]
			};
		});
	};
	const toggleFeaturedPhoto = (photoId) => {
		setDraft((prev) => {
			if (!prev) return prev;
			if (prev.featuredItems.some((f) => f.itemType === "photo" && f.photoId === photoId)) return {
				...prev,
				featuredItems: prev.featuredItems.filter((f) => !(f.itemType === "photo" && f.photoId === photoId)).map((f, idx) => ({
					...f,
					sortOrder: idx
				}))
			};
			if (prev.featuredItems.length >= 12) {
				pushToast({
					tone: "info",
					title: `Maximum 12 featured items reached`
				});
				return prev;
			}
			return {
				...prev,
				featuredItems: [...prev.featuredItems, {
					id: `feat-photo-${photoId}`,
					itemType: "photo",
					photoId,
					albumName: null,
					audience: "connections_only",
					sortOrder: prev.featuredItems.length
				}]
			};
		});
	};
	const toggleFeaturedAlbum = (albumName) => {
		setDraft((prev) => {
			if (!prev) return prev;
			if (prev.featuredItems.some((f) => f.itemType === "album" && f.albumName?.toLowerCase() === albumName.toLowerCase())) return {
				...prev,
				featuredItems: prev.featuredItems.filter((f) => !(f.itemType === "album" && f.albumName?.toLowerCase() === albumName.toLowerCase())).map((f, idx) => ({
					...f,
					sortOrder: idx
				}))
			};
			if (prev.featuredItems.length >= 12) {
				pushToast({
					tone: "info",
					title: `Maximum 12 featured items reached`
				});
				return prev;
			}
			return {
				...prev,
				featuredItems: [...prev.featuredItems, {
					id: `feat-album-${albumName}`,
					itemType: "album",
					photoId: null,
					albumName,
					audience: "connections_only",
					sortOrder: prev.featuredItems.length
				}]
			};
		});
	};
	const moveFeaturedItem = (index, direction) => {
		setDraft((prev) => {
			if (!prev) return prev;
			const target = index + direction;
			if (target < 0 || target >= prev.featuredItems.length) return prev;
			const next = [...prev.featuredItems];
			const [moved] = next.splice(index, 1);
			next.splice(target, 0, moved);
			return {
				...prev,
				featuredItems: next.map((f, idx) => ({
					...f,
					sortOrder: idx
				}))
			};
		});
	};
	const addDecoration = (decorationId) => {
		setDraft((prev) => {
			if (!prev) return prev;
			if (prev.decorations.length >= 8) {
				pushToast({
					tone: "info",
					title: `Limit of 8 decorative elements reached`
				});
				return prev;
			}
			const hasBanner = prev.bannerType !== "none";
			const newDec = {
				id: `dec-${decorationId}-${Date.now()}`,
				decorationId,
				placement: hasBanner ? "banner" : "header",
				posX: 16 + prev.decorations.length * 19 % 68,
				posY: 28 + prev.decorations.length * 23 % 44,
				scale: 100,
				rotation: 0,
				zIndex: Math.min(10, 2 + prev.decorations.length)
			};
			setSelectedDecorationId(newDec.id);
			return {
				...prev,
				decorations: [...prev.decorations, newDec]
			};
		});
	};
	const updateDecoration = (id, patch) => {
		setDraft((prev) => {
			if (!prev) return prev;
			return {
				...prev,
				decorations: prev.decorations.map((d) => d.id === id ? {
					...d,
					...patch
				} : d)
			};
		});
	};
	const removeDecoration = (id) => {
		setDraft((prev) => {
			if (!prev) return prev;
			const remaining = prev.decorations.filter((d) => d.id !== id);
			if (selectedDecorationId === id) setSelectedDecorationId(remaining[0]?.id ?? null);
			return {
				...prev,
				decorations: remaining
			};
		});
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 animate-pulse",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-12 w-full rounded-xl bg-subtle" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 lg:grid-cols-12 gap-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "lg:col-span-2 h-80 rounded-xl bg-subtle" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "lg:col-span-6 h-[520px] rounded-2xl bg-subtle" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "lg:col-span-4 h-[520px] rounded-xl bg-subtle" })
			]
		})]
	});
	if (loadError || !workspace || !draft || !livePreviewCustomization) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-xl mx-auto py-8 space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
			tone: "danger",
			title: "Could not open Profile Customization Studio",
			children: loadError || "Unable to load your profile customization workspace."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "primary",
				onClick: () => void loadWorkspace(),
				children: "Retry"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				onClick: () => navigate("/profile"),
				children: "Back to Profile"
			})]
		})]
	});
	const selectedDecoration = draft.decorations.find((d) => d.id === selectedDecorationId) ?? draft.decorations[0] ?? null;
	const renderInspectorPanel = () => {
		switch (activeCategory) {
			case "theme": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-base font-semibold text-ink",
					children: "Profile Theme"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted mt-0.5",
					children: "Choose a curated palette with accessible typography contrast across desktop and mobile."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5",
					children: PROFILE_THEMES.map((themeOption) => {
						const selected = draft.themeId === themeOption.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": selected,
							onClick: () => setDraft({
								...draft,
								themeId: themeOption.id
							}),
							className: ["w-full text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3", selected ? "border-shutter bg-subtle ring-1 ring-shutter/30" : "border-hairline bg-canvas hover:border-hairline-strong"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex -space-x-1.5 shrink-0",
								"aria-hidden": "true",
								children: themeOption.swatchColors.map((hex, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: { backgroundColor: hex },
									className: "w-6 h-6 rounded-full border border-hairline-strong shadow-xs"
								}, i))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-ink truncate",
										children: themeOption.name
									}), selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										className: "w-4 h-4 text-shutter shrink-0",
										"aria-hidden": "true"
									}) : null]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-muted line-clamp-1",
									children: themeOption.tagline
								})]
							})]
						}, themeOption.id);
					})
				})]
			});
			case "layout": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-base font-semibold text-ink",
					children: "Layout Template"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted mt-0.5",
					children: "Pick how your featured strips, albums, and widgets are arranged on your profile."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2.5",
					children: PROFILE_LAYOUTS.map((layoutOption) => {
						const selected = draft.layoutId === layoutOption.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": selected,
							onClick: () => setDraft({
								...draft,
								layoutId: layoutOption.id
							}),
							className: ["w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1", selected ? "border-shutter bg-subtle ring-1 ring-shutter/30" : "border-hairline bg-canvas hover:border-hairline-strong"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-sm font-semibold text-ink",
									children: layoutOption.name
								}), selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
									className: "w-4 h-4 text-shutter shrink-0",
									"aria-hidden": "true"
								}) : null]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted leading-relaxed",
								children: layoutOption.description
							})]
						}, layoutOption.id);
					})
				})]
			});
			case "banner": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-ink",
						children: "Profile Banner"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted mt-0.5",
						children: "Upload a private studio banner or choose an approved preset backdrop."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-2",
						children: [
							{
								id: "none",
								label: "None"
							},
							{
								id: "preset",
								label: "Preset"
							},
							{
								id: "custom",
								label: "Upload"
							}
						].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": draft.bannerType === mode.id,
							onClick: () => {
								if (mode.id === "preset") setDraft({
									...draft,
									bannerType: "preset",
									bannerPresetId: draft.bannerPresetId ?? "studio_linen"
								});
								else if (mode.id === "custom") {
									if (draft.bannerAssetId) setDraft({
										...draft,
										bannerType: "custom"
									});
									else bannerInputRef.current?.click();
								} else setDraft({
									...draft,
									bannerType: "none",
									bannerPresetId: null
								});
							},
							className: ["py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer", draft.bannerType === mode.id ? "border-shutter bg-subtle text-ink" : "border-hairline bg-canvas text-muted hover:text-ink"].join(" "),
							children: mode.label
						}, mode.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5 p-3.5 rounded-xl border border-hairline bg-canvas",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: bannerInputRef,
								type: "file",
								accept: "image/png,image/jpeg,image/webp",
								onChange: handleBannerFileSelected,
								className: "sr-only",
								"aria-label": "Upload custom profile banner"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									loading: bannerUploading,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }),
									onClick: () => bannerInputRef.current?.click(),
									children: draft.bannerAssetId ? "Replace Banner" : "Upload Image"
								}), draft.bannerAssetId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									loading: bannerRemoving,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }),
									onClick: () => void handleRemoveCustomBanner(),
									children: "Remove"
								}) : null]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-muted leading-snug",
								children: "PNG, JPEG, or WebP · min 320×120px · up to 8 MB · stored privately with your profile visibility rules."
							})
						]
					}),
					draft.bannerType === "custom" && draft.bannerAssetId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 p-3.5 rounded-xl border border-hairline bg-canvas",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-ink",
								children: "Crop & Position"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-[11px] text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Horizontal focus" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono",
										children: [draft.bannerCrop.positionX, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 100,
									value: draft.bannerCrop.positionX,
									onChange: (e) => setDraft({
										...draft,
										bannerCrop: {
											...draft.bannerCrop,
											positionX: Number(e.target.value)
										}
									}),
									className: "w-full accent-shutter"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-[11px] text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Vertical focus" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono",
										children: [draft.bannerCrop.positionY, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 100,
									value: draft.bannerCrop.positionY,
									onChange: (e) => setDraft({
										...draft,
										bannerCrop: {
											...draft.bannerCrop,
											positionY: Number(e.target.value)
										}
									}),
									className: "w-full accent-shutter"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-[11px] text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Zoom" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono",
										children: [draft.bannerCrop.zoom, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 100,
									max: 250,
									value: draft.bannerCrop.zoom,
									onChange: (e) => setDraft({
										...draft,
										bannerCrop: {
											...draft.bannerCrop,
											zoom: Number(e.target.value)
										}
									}),
									className: "w-full accent-shutter"
								})]
							})
						]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-ink",
							children: "Approved Preset Banners"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2",
							children: PRESET_BANNERS.map((preset) => {
								const active = draft.bannerType === "preset" && draft.bannerPresetId === preset.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => setDraft({
										...draft,
										bannerType: "preset",
										bannerPresetId: preset.id
									}),
									className: ["rounded-xl border overflow-hidden text-left transition-all cursor-pointer", active ? "border-shutter ring-1 ring-shutter/40" : "border-hairline hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-12 w-full",
										style: { background: preset.gradient }
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "px-2.5 py-1.5 bg-canvas",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-ink truncate",
											children: preset.name
										})
									})]
								}, preset.id);
							})
						})]
					})
				]
			});
			case "intro": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-ink",
						children: "Profile Introduction"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted mt-0.5",
						children: "Customize how your name, bio, and header framing appear while preserving your verified @username."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl border border-hairline bg-canvas flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-ink truncate",
								children: activeProfileIdentity.displayName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] font-mono text-muted truncate",
								children: ["@", activeProfileIdentity.username]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-3.5 h-3.5" }),
							onClick: () => setEditIdentityOpen(true),
							children: "Edit Bio"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-ink",
							children: "Header Style"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: PROFILE_INTRO_STYLES.map((styleOpt) => {
								const active = draft.introStyle === styleOpt.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => setDraft({
										...draft,
										introStyle: styleOpt.id
									}),
									className: ["w-full text-left p-3 rounded-xl border cursor-pointer transition-colors", active ? "border-shutter bg-subtle ring-1 ring-shutter/30" : "border-hairline bg-canvas hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-ink",
										children: styleOpt.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-muted mt-0.5",
										children: styleOpt.description
									})]
								}, styleOpt.id);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-ink",
							children: "Decorative Accent"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2",
							children: PROFILE_INTRO_ACCENTS.map((accentOpt) => {
								const active = draft.introAccent === accentOpt.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => setDraft({
										...draft,
										introAccent: accentOpt.id
									}),
									className: ["text-left p-2.5 rounded-lg border cursor-pointer transition-colors", active ? "border-shutter bg-subtle text-ink" : "border-hairline bg-canvas text-muted hover:text-ink"].join(" "),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-ink",
										children: accentOpt.name
									})
								}, accentOpt.id);
							})
						})]
					})
				]
			});
			case "featured": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-ink",
						children: "Featured Strips & Albums"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted mt-0.5",
						children: "Every item is re-authorized live. Deleted, restricted, or unconsented dual strips are automatically hidden."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-between",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-semibold text-ink",
								children: [
									"Selected (",
									draft.featuredItems.length,
									"/",
									12,
									")"
								]
							})
						}), draft.featuredItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted p-3 rounded-lg border border-dashed border-hairline",
							children: "Select strips or albums below to feature them on your profile."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: draft.featuredItems.map((item, idx) => {
								const photo = item.itemType === "photo" ? workspace.eligiblePhotos.find((p) => p.id === item.photoId) : null;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-xl border border-hairline bg-canvas space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-semibold text-ink truncate",
												children: item.itemType === "album" ? `Album: ${item.albumName}` : photo?.title || "Photobooth Strip"
											}), photo?.isDualWithCoParticipant ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] text-muted",
												children: "Dual strip · only visible to co-participant unless shared"
											}) : null]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1 shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-label": "Move up",
													disabled: idx === 0,
													onClick: () => moveFeaturedItem(idx, -1),
													className: "p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3.5 h-3.5" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-label": "Move down",
													disabled: idx === draft.featuredItems.length - 1,
													onClick: () => moveFeaturedItem(idx, 1),
													className: "p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "w-3.5 h-3.5" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													"aria-label": "Remove featured item",
													onClick: () => setDraft({
														...draft,
														featuredItems: draft.featuredItems.filter((_, i) => i !== idx).map((f, i) => ({
															...f,
															sortOrder: i
														}))
													}),
													className: "p-1 rounded text-muted hover:text-danger hover:bg-subtle cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted",
											children: "Audience"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": "Featured item audience",
											value: item.audience,
											onChange: (e) => {
												const nextAud = e.target.value;
												setDraft({
													...draft,
													featuredItems: draft.featuredItems.map((f, i) => i === idx ? {
														...f,
														audience: nextAud
													} : f)
												});
											},
											className: "rounded-md border border-hairline bg-surface px-2 py-1 text-xs text-ink",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "connections_only",
												children: "Connections only"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "eligible_discovery",
												children: "Eligible viewers"
											})]
										})]
									})]
								}, item.id);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-ink",
							children: "Your Gallery Albums"
						}), workspace.eligibleAlbums.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "No named albums yet. Assign photos to collections in My Gallery."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-1.5",
							children: workspace.eligibleAlbums.map((album) => {
								const selected = draft.featuredItems.some((f) => f.itemType === "album" && f.albumName?.toLowerCase() === album.albumName.toLowerCase());
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => toggleFeaturedAlbum(album.albumName),
									className: ["w-full flex items-center justify-between gap-2 p-2.5 rounded-lg border text-left cursor-pointer transition-colors", selected ? "border-shutter bg-subtle" : "border-hairline bg-canvas hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-ink truncate",
											children: album.albumName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] font-mono text-muted",
											children: [
												album.photoCount,
												" ",
												album.photoCount === 1 ? "strip" : "strips"
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold text-shutter",
										children: selected ? "Featured" : "Add"
									})]
								}, album.albumName);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-ink",
							children: "Your Photobooth Strips"
						}), workspace.eligiblePhotos.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Save a photobooth strip first to feature it on your profile."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-3 gap-2",
							children: workspace.eligiblePhotos.slice(0, 18).map((photo) => {
								const selected = draft.featuredItems.some((f) => f.itemType === "photo" && f.photoId === photo.id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => toggleFeaturedPhoto(photo.id),
									className: ["relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-all", selected ? "border-shutter ring-1 ring-shutter/40" : "border-hairline"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
										assetId: photo.thumbnailAssetId || photo.primaryAssetId,
										alt: photo.title || "Strip",
										className: "w-full h-full object-cover",
										containerClassName: "w-full h-full"
									}), selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute top-1 right-1 w-5 h-5 rounded-full bg-shutter text-shutter-ink flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3" })
									}) : null]
								}, photo.id);
							})
						})]
					})
				]
			});
			case "widgets": {
				const customCount = draft.widgets.filter((w) => w.widgetType === "custom_text").length;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-ink",
							children: "Profile Widgets"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted mt-0.5",
							children: "Toggle, reorder, and set audience visibility for each curated section."
						})] }), customCount < 2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }),
							onClick: addCustomTextWidget,
							children: "Text Card"
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: draft.widgets.map((widget, idx) => {
							const meta = PROFILE_WIDGET_CATALOG.find((m) => m.type === widget.widgetType);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl border border-hairline bg-canvas space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex-1 min-w-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
											label: meta?.label ?? widget.widgetType,
											checked: widget.enabled,
											onChange: (checked) => updateWidget(widget.id, { enabled: checked })
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Move widget up",
											disabled: idx === 0,
											onClick: () => moveWidget(idx, -1),
											className: "p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3.5 h-3.5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Move widget down",
											disabled: idx === draft.widgets.length - 1,
											onClick: () => moveWidget(idx, 1),
											className: "p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "w-3.5 h-3.5" })
										})]
									})]
								}), widget.enabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5 pt-1 border-t border-hairline",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] text-muted",
												children: "Visibility"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: widget.visibility,
												onChange: (e) => updateWidget(widget.id, { visibility: e.target.value }),
												className: "w-full rounded-md border border-hairline bg-surface px-2 py-1 text-xs text-ink",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "everyone",
														children: "Profile viewers"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "connections_only",
														children: "Connections only"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "only_me",
														children: "Only me"
													})
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[11px] text-muted",
												children: "Card Style"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: widget.appearance,
												onChange: (e) => updateWidget(widget.id, { appearance: e.target.value }),
												className: "w-full rounded-md border border-hairline bg-surface px-2 py-1 text-xs text-ink",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "default",
														children: "Default"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "elevated",
														children: "Elevated"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "soft",
														children: "Soft Tint"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "outline",
														children: "Outline"
													})
												]
											})]
										})]
									}), widget.widgetType === "custom_text" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											label: "Card Title",
											maxLength: 60,
											value: widget.config.title ?? "",
											onChange: (e) => updateWidget(widget.id, { config: {
												...widget.config,
												title: e.target.value
											} }),
											placeholder: "Studio Note"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
											label: "Plain Text Body",
											rows: 3,
											maxLength: 400,
											value: widget.config.body ?? "",
											onChange: (e) => updateWidget(widget.id, { config: {
												...widget.config,
												body: e.target.value
											} }),
											placeholder: "Share a favorite photobooth prompt or creative note..."
										})]
									}) : null]
								}) : null]
							}, widget.id);
						})
					})]
				});
			}
			case "decorations": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-ink",
						children: "Stickers & Decorative Elements"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted mt-0.5",
						children: [
							"Add curated studio stickers (",
							draft.decorations.length,
							"/",
							8,
							"). Drag directly on the preview or adjust controls below."
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: PROFILE_DECORATIONS_CATALOG.map((dec) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => addDecoration(dec.id),
							className: "p-2.5 rounded-xl border border-hairline bg-canvas hover:border-shutter transition-colors flex flex-col items-center gap-1.5 text-center cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileDecorationArt, {
								decorationId: dec.id,
								accentColor: "#C4344D",
								inkColor: "#1C1917",
								className: "w-9 h-9 shrink-0"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-medium text-ink leading-snug line-clamp-2",
								children: dec.name
							})]
						}, dec.id))
					}),
					draft.decorations.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 pt-2 border-t border-hairline",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-ink",
								children: "Placed Elements"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-1.5",
								children: draft.decorations.map((item, idx) => {
									const active = selectedDecoration?.id === item.id;
									const catalogEntry = PROFILE_DECORATIONS_CATALOG.find((c) => c.id === item.decorationId);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSelectedDecorationId(item.id),
										className: ["px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer", active ? "border-shutter bg-subtle text-ink" : "border-hairline bg-canvas text-muted"].join(" "),
										children: [
											"#",
											idx + 1,
											" ",
											catalogEntry?.name ?? item.decorationId.replace(/_/g, " ")
										]
									}, item.id);
								})
							}),
							selectedDecoration ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl border border-hairline bg-canvas space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-ink",
											children: PROFILE_DECORATIONS_CATALOG.find((c) => c.id === selectedDecoration.decorationId)?.name ?? selectedDecoration.decorationId.replace(/_/g, " ")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => removeDecoration(selectedDecoration.id),
											className: "inline-flex items-center gap-1 text-xs font-medium text-danger hover:underline cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), "Remove"]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-2 gap-2",
										children: ["banner", "header"].map((place) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: place === "banner" && draft.bannerType === "none",
											onClick: () => updateDecoration(selectedDecoration.id, { placement: place }),
											className: ["py-1.5 px-2 rounded-lg border text-xs font-medium capitalize cursor-pointer disabled:opacity-40", selectedDecoration.placement === place ? "border-shutter bg-subtle text-ink" : "border-hairline bg-surface text-muted"].join(" "),
											children: ["On ", place]
										}, place))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] text-muted",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Horizontal (X)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono",
												children: [selectedDecoration.posX, "%"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: 4,
											max: 96,
											value: selectedDecoration.posX,
											onChange: (e) => updateDecoration(selectedDecoration.id, { posX: Number(e.target.value) }),
											className: "w-full accent-shutter"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] text-muted",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Vertical (Y)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono",
												children: [selectedDecoration.posY, "%"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: 8,
											max: 92,
											value: selectedDecoration.posY,
											onChange: (e) => updateDecoration(selectedDecoration.id, { posY: Number(e.target.value) }),
											className: "w-full accent-shutter"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] text-muted",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Size" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono",
												children: [selectedDecoration.scale, "%"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: 50,
											max: 200,
											value: selectedDecoration.scale,
											onChange: (e) => updateDecoration(selectedDecoration.id, { scale: Number(e.target.value) }),
											className: "w-full accent-shutter"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] text-muted",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Rotation" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono",
												children: [selectedDecoration.rotation, "°"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: -45,
											max: 45,
											value: selectedDecoration.rotation,
											onChange: (e) => updateDecoration(selectedDecoration.id, { rotation: Number(e.target.value) }),
											className: "w-full accent-shutter"
										})]
									})
								]
							}) : null
						]
					}) : null
				]
			});
			case "badges": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-ink",
						children: "Verifiable Achievement Badges"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted mt-0.5",
						children: "Badges are awarded strictly server-side from your real DuetBooth sessions, strips, and mutual connections."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-3.5 rounded-xl border border-hairline bg-canvas",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
							label: "Show earned badges on profile",
							description: "Hide or showcase your verified milestones anytime.",
							checked: draft.showBadges,
							onChange: (checked) => setDraft({
								...draft,
								showBadges: checked
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: workspace.customization.badges.map((badge) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl border border-hairline bg-canvas space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold text-ink",
									children: badge.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: ["font-mono text-[11px] font-semibold", badge.earned ? "text-shutter" : "text-muted"].join(" "),
									children: badge.earned ? "Earned" : `${badge.progressCurrent}/${badge.progressTarget}`
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-muted",
								children: badge.description
							})]
						}, badge.id))
					})
				]
			});
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5 pb-20 lg:pb-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "sm",
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleBackOrCancel,
							className: "inline-flex items-center gap-1.5 min-h-9 px-2.5 rounded-lg text-sm font-medium text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Profile" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-5 w-px bg-hairline hidden sm:block" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-base sm:text-lg font-semibold text-ink truncate",
								children: "Profile Customization Studio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted hidden sm:block",
								children: isDirty ? "Unsaved changes · live preview active" : "All changes saved"
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "group",
							"aria-label": "Preview viewport",
							className: "hidden lg:inline-flex items-center rounded-lg border border-hairline bg-canvas p-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": previewViewport === "desktop",
								onClick: () => setPreviewViewport("desktop"),
								className: ["inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors", previewViewport === "desktop" ? "bg-surface text-ink shadow-2xs" : "text-muted hover:text-ink"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Desktop" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": previewViewport === "mobile",
								onClick: () => setPreviewViewport("mobile"),
								className: ["inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors", previewViewport === "mobile" ? "bg-surface text-ink shadow-2xs" : "text-muted hover:text-ink"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mobile" })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }),
							onClick: () => setResetModalOpen(true),
							children: "Reset"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							onClick: handleBackOrCancel,
							className: "hidden sm:inline-flex",
							children: "Cancel"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "primary",
							loading: saving,
							disabled: !isDirty && !saving,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }),
							onClick: () => void handleSave(),
							children: "Save Changes"
						})
					]
				})]
			}),
			saveError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not save customization",
				children: saveError
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "lg:hidden flex items-center justify-between gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex rounded-lg border border-hairline bg-surface p-0.5 w-full",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setMobilePane("editor"),
						className: ["flex-1 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer", mobilePane === "editor" ? "bg-subtle text-ink" : "text-muted"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Customize" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setMobilePane("preview"),
						className: ["flex-1 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer", mobilePane === "preview" ? "bg-subtle text-ink" : "text-muted"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Live Preview" })]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "lg:hidden overflow-x-auto pb-1 -mx-1 px-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1.5 w-max",
					children: STUDIO_CATEGORIES.map((cat) => {
						const Icon = cat.icon;
						const active = activeCategory === cat.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								handleSelectCategory(cat.id);
								setMobilePane("editor");
							},
							className: ["inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer", active ? "border-shutter bg-subtle text-ink" : "border-hairline bg-surface text-muted"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: cat.label })]
						}, cat.id);
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-[176px_minmax(0,1fr)_308px] gap-5 items-start",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "sm",
						className: "hidden lg:block space-y-1 sticky top-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted",
							children: "Studio Tools"
						}), STUDIO_CATEGORIES.map((cat) => {
							const Icon = cat.icon;
							const active = activeCategory === cat.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-current": active ? "page" : void 0,
								onClick: () => handleSelectCategory(cat.id),
								className: ["w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left", active ? "bg-subtle text-ink font-semibold" : "text-muted hover:text-ink hover:bg-subtle/60"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
									className: `w-4 h-4 shrink-0 ${active ? "text-shutter" : ""}`,
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: cat.label })]
							}, cat.id);
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: mobilePane === "preview" ? "block" : "hidden lg:block",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: previewViewport === "mobile" ? "max-w-[390px] mx-auto transition-all duration-200" : "w-full transition-all duration-200",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnifiedProfileView, {
								profile: activeProfileIdentity,
								customization: {
									...livePreviewCustomization,
									stats: {
										...livePreviewCustomization.stats,
										stripsCount: Math.max(livePreviewCustomization.stats.stripsCount, previewGridPhotos.length),
										interestsCount: activeProfileIdentity.interests.length
									}
								},
								isOwnProfile: true,
								highlights: previewHighlights,
								gridPhotos: previewGridPhotos,
								favoritePhotos: previewFavoritePhotos,
								activeTab: previewTab,
								onTabChange: (tab) => {
									if (tab === "strips" || tab === "favorites" || tab === "about") setPreviewTab(tab);
								},
								profileVisibilityLabel: workspace.profileVisibility.replace(/_/g, " "),
								privateEmailNote: accountBundle?.account.email ?? null,
								previewMode: previewViewport,
								bannerPreviewDataUrl: bannerLocalPreviewUrl,
								interactiveDecorations: {
									selectedId: selectedDecorationId,
									onSelect: (id) => {
										setSelectedDecorationId(id);
										setActiveCategory("decorations");
									},
									onMove: (id, posX, posY) => updateDecoration(id, {
										posX,
										posY
									})
								}
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Surface, {
						padding: "md",
						className: [mobilePane === "editor" ? "block" : "hidden lg:block", "lg:sticky lg:top-6 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto"].join(" "),
						children: renderInspectorPanel()
					})
				]
			}),
			isDirty ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "lg:hidden fixed inset-x-0 bottom-16 z-30 px-4 py-2.5 bg-surface/95 backdrop-blur border-t border-hairline flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs font-medium text-muted",
					children: "Unsaved changes"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						onClick: handleBackOrCancel,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "primary",
						loading: saving,
						onClick: () => void handleSave(),
						children: "Save"
					})]
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: resetModalOpen,
				onClose: () => setResetModalOpen(false),
				title: "Reset profile customization?",
				description: "This restores Warm Studio theme, Classic layout, default widgets, and removes any custom banner or decorative stickers.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						onClick: () => setResetModalOpen(false),
						children: "Keep Current Look"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "destructive",
						loading: resetting,
						onClick: () => void handleConfirmReset(),
						children: "Reset to Defaults"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: discardModalOpen,
				onClose: () => setDiscardModalOpen(false),
				title: "Discard unsaved changes?",
				description: "You have unpublished customization edits. Leave without saving?",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						onClick: () => setDiscardModalOpen(false),
						children: "Stay in Studio"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "destructive",
						onClick: () => {
							setDiscardModalOpen(false);
							navigate("/profile");
						},
						children: "Discard & Leave"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditProfileModal, {
				open: editIdentityOpen,
				initialTab: "details",
				onClose: () => setEditIdentityOpen(false)
			})
		]
	});
}
export { ProfileCustomizePage };

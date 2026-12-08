import { $ as Palette, It as Flag, Kt as Copy, R as Settings, St as Images, Yt as Clock, Z as Pencil, a as Video, f as UserCheck, hn as ArrowLeft, l as UserMinus, nn as Check, p as Upload, s as User, st as MessageCircle, t as X, u as UserPlus, un as Ban, wt as ImagePlus, yn as require_react, z as Send } from "./vendor-icons-T4_T01LK.js";
import { G as useToast, H as Button, I as Alert, N as ReportUserModal, P as SendRequestModal, R as Input, V as Modal, ct as getCachedQuery, dt as invalidateCachedMediaAsset, j as BlockUserModal, lt as invalidateQueryPrefix, ot as useAuth, pt as primeCachedMediaBlob, st as fetchCachedQuery, t as EmptyState, vt as useRouter, z as Textarea } from "./index-6L4Qx6vk.js";
import "./messaging-C_psRShQ.js";
import { c as selectSharedPhotosBetweenUsers, n as buildUserProfilePath, o as isHighlightPhoto, r as formatHighlightLabel, s as selectOwnHighlightPhotos, t as HIGHLIGHTS_COLLECTION_NAME } from "./profile-view-Dk8kZ8Ad.js";
import { t as SessionInviteModal } from "./SessionInviteModal-C_viN_bG.js";
import { n as PhotoDetailModal, t as SharePhotoModal } from "./SharePhotoModal-BMC4wdSH.js";
import { a as DEFAULT_INTRO_ACCENT_ID, c as DEFAULT_THEME_ID, g as createDefaultProfileWidgets, i as DEFAULT_BANNER_CROP, n as UnifiedProfileView, o as DEFAULT_INTRO_STYLE_ID, s as DEFAULT_LAYOUT_ID, t as EditProfileModal } from "./EditProfileModal-DZsAumGM.js";
import { t as AuthenticatedMediaImage } from "./AuthenticatedMediaImage-TRJrG6im.js";
import { c as uploadPhotoWithProgress, n as createThumbnailBlob, s as generateUploadIdempotencyKey, t as GalleryUploadError } from "./gallery-client-BKneIXxK.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
// src/components/profile/AddHighlightModal.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var MAX_UPLOAD_BYTES = 0xa00000;
var ALLOWED_TYPES = /* @__PURE__ */ new Set([
	"image/png",
	"image/jpeg",
	"image/webp"
]);
function AddHighlightModal({ open, ownedPhotos, onClose, onHighlightAdded, onHighlightUpdated }) {
	const { apiFetch, firebaseUser } = useAuth();
	const { pushToast } = useToast();
	const fileInputRef = (0, import_react.useRef)(null);
	const pinnedHighlights = (0, import_react.useMemo)(() => ownedPhotos.filter((p) => isHighlightPhoto(p)), [ownedPhotos]);
	const pickableStrips = (0, import_react.useMemo)(() => ownedPhotos.filter((p) => !isHighlightPhoto(p)), [ownedPhotos]);
	const [tab, setTab] = (0, import_react.useState)("upload");
	const [label, setLabel] = (0, import_react.useState)("");
	const [selectedFile, setSelectedFile] = (0, import_react.useState)(null);
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)(null);
	const [selectedStripId, setSelectedStripId] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [unpinBusyId, setUnpinBusyId] = (0, import_react.useState)(null);
	const [uploadProgress, setUploadProgress] = (0, import_react.useState)(0);
	const [error, setError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setTab(pickableStrips.length > 0 ? "upload" : "upload");
		setLabel("");
		setSelectedFile(null);
		setSelectedStripId(null);
		setBusy(false);
		setUnpinBusyId(null);
		setUploadProgress(0);
		setError("");
	}, [open, pickableStrips.length]);
	(0, import_react.useEffect)(() => {
		if (!selectedFile) {
			setPreviewUrl(null);
			return;
		}
		const url = URL.createObjectURL(selectedFile);
		setPreviewUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [selectedFile]);
	const handleFileChange = (e) => {
		setError("");
		const file = e.target.files?.[0];
		if (!file) return;
		if (!ALLOWED_TYPES.has(file.type)) {
			setError("Please choose a PNG, JPEG, or WebP image.");
			return;
		}
		if (file.size > MAX_UPLOAD_BYTES) {
			setError("Image must be 10 MB or smaller.");
			return;
		}
		setSelectedFile(file);
		if (!label.trim()) {
			const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
			if (baseName) setLabel(baseName.slice(0, 20));
		}
	};
	const handleUploadHighlight = async () => {
		if (!selectedFile) {
			setError("Choose a picture to add to your highlights.");
			return;
		}
		setBusy(true);
		setError("");
		setUploadProgress(10);
		try {
			const thumbBlob = await createThumbnailBlob(selectedFile, 360);
			setUploadProgress(25);
			const finalTitle = label.trim().slice(0, 24) || "Highlight";
			const response = await uploadPhotoWithProgress({
				primaryBlob: selectedFile,
				thumbnailBlob: thumbBlob,
				idempotencyKey: generateUploadIdempotencyKey(),
				metadata: {
					title: finalTitle,
					caption: "",
					collectionName: HIGHLIGHTS_COLLECTION_NAME,
					layoutId: "classic_vertical_strip",
					captureMode: "upload",
					mediaCategory: "photobooth_composition",
					confirmSaveConsent: true
				},
				onProgress: (pct) => setUploadProgress(Math.max(25, pct))
			});
			const uid = firebaseUser?.uid;
			if (uid) {
				if (response.photo.thumbnailAssetId && thumbBlob) primeCachedMediaBlob(uid, response.photo.thumbnailAssetId, thumbBlob);
				primeCachedMediaBlob(uid, response.photo.primaryAsset.id, selectedFile);
			}
			onHighlightAdded(response.photo);
			pushToast({
				tone: "success",
				title: "Highlight added",
				description: `"${finalTitle}" is now pinned to your profile highlights.`
			});
			onClose();
		} catch (err) {
			if (err instanceof GalleryUploadError) setError(err.message);
			else setError(err instanceof Error ? err.message : "Unable to upload highlight picture.");
		} finally {
			setBusy(false);
		}
	};
	const handlePinExistingStrip = async () => {
		if (!selectedStripId) {
			setError("Select a saved photo strip first.");
			return;
		}
		const target = pickableStrips.find((p) => p.id === selectedStripId);
		if (!target) return;
		setBusy(true);
		setError("");
		try {
			const nextTitle = label.trim().slice(0, 24) || target.title || "Highlight";
			onHighlightUpdated((await apiFetch(`/api/photos/${encodeURIComponent(target.id)}`, {
				method: "PATCH",
				body: JSON.stringify({
					title: nextTitle,
					collectionName: HIGHLIGHTS_COLLECTION_NAME
				})
			})).photo);
			pushToast({
				tone: "success",
				title: "Pinned to Highlights",
				description: `"${formatHighlightLabel(nextTitle)}" added to your profile highlights.`
			});
			onClose();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to pin strip to highlights.");
		} finally {
			setBusy(false);
		}
	};
	const handleRemoveHighlight = async (photo) => {
		setUnpinBusyId(photo.id);
		setError("");
		try {
			onHighlightUpdated((await apiFetch(`/api/photos/${encodeURIComponent(photo.id)}`, {
				method: "PATCH",
				body: JSON.stringify({ collectionName: "Photobooth Strips" })
			})).photo);
			pushToast({
				tone: "info",
				title: "Removed from Highlights",
				description: "The photo stays safely in your Strips grid."
			});
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not remove highlight.");
		} finally {
			setUnpinBusyId(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: () => {
			if (!busy && !unpinBusyId) onClose();
		},
		title: "Profile Highlights",
		description: "Add a picture or pin a favorite strip to your profile highlights.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "tablist",
					"aria-label": "Add highlight source",
					className: "inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": tab === "upload",
						onClick: () => {
							setTab("upload");
							setError("");
						},
						className: ["inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer", tab === "upload" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Upload Picture" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": tab === "pick",
						onClick: () => {
							setTab("pick");
							setError("");
						},
						className: ["inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer", tab === "pick" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"From Your Strips (",
							pickableStrips.length,
							")"
						] })]
					})]
				}),
				error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Could not update highlight",
					children: error
				}) : null,
				tab === "upload" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center gap-3 py-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => fileInputRef.current?.click(),
									disabled: busy,
									"aria-label": "Choose a picture for your highlight",
									className: "group relative w-24 h-24 rounded-full p-1 ring-2 ring-hairline-strong hover:ring-shutter transition-colors cursor-pointer overflow-hidden bg-subtle",
									children: previewUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: previewUrl,
										alt: "Highlight preview",
										className: "w-full h-full rounded-full object-cover"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-full h-full rounded-full flex flex-col items-center justify-center text-muted group-hover:text-ink transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
											className: "w-6 h-6",
											"aria-hidden": "true"
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: fileInputRef,
									type: "file",
									accept: "image/png,image/jpeg,image/webp",
									onChange: handleFileChange,
									className: "sr-only"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									size: "sm",
									variant: "secondary",
									disabled: busy,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3.5 h-3.5" }),
									onClick: () => fileInputRef.current?.click(),
									children: selectedFile ? "Change Picture" : "Choose Picture"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted",
									children: "PNG, JPEG, or WebP · up to 10 MB"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Highlight name",
							value: label,
							onChange: (e) => setLabel(e.target.value),
							maxLength: 24,
							placeholder: "e.g. Summer, Studio, Besties",
							disabled: busy
						}),
						busy && uploadProgress > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-1.5 w-full rounded-full bg-subtle overflow-hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full bg-shutter transition-all duration-150",
									style: { width: `${Math.min(100, uploadProgress)}%` }
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] font-mono text-muted text-right",
								children: [uploadProgress, "%"]
							})]
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								disabled: busy,
								onClick: onClose,
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								loading: busy,
								disabled: !selectedFile,
								onClick: () => void handleUploadHighlight(),
								children: "Add Highlight"
							})]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [pickableStrips.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-hairline bg-subtle/50 p-6 text-center space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium text-ink",
							children: "No saved strips left to pin"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Upload a picture directly or capture a new strip in the Photobooth."
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1",
						children: pickableStrips.map((photo) => {
							const selected = selectedStripId === photo.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setSelectedStripId(photo.id);
									setLabel((prev) => prev || formatHighlightLabel(photo.title, ""));
								},
								"aria-pressed": selected,
								"aria-label": `Select ${photo.title || "photo strip"}`,
								className: ["relative aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer bg-subtle", selected ? "border-shutter ring-2 ring-shutter/30" : "border-transparent hover:border-hairline-strong"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
									assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
									alt: photo.title || "Saved strip",
									priority: true,
									className: "w-full h-full object-cover"
								}), selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-shutter text-shutter-ink flex items-center justify-center shadow-xs",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									})
								}) : null]
							}, photo.id);
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						label: "Highlight name",
						value: label,
						onChange: (e) => setLabel(e.target.value),
						maxLength: 24,
						placeholder: "Short label for this highlight",
						disabled: busy
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							disabled: busy,
							onClick: onClose,
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							loading: busy,
							disabled: !selectedStripId,
							onClick: () => void handlePinExistingStrip(),
							children: "Pin Highlight"
						})]
					})]
				}),
				pinnedHighlights.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-4 border-t border-hairline space-y-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-medium text-muted",
						children: [
							"Current highlights (",
							pinnedHighlights.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-3 overflow-x-auto pb-1",
						children: pinnedHighlights.map((photo) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative shrink-0 w-16 flex flex-col items-center gap-1 text-center",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "relative w-14 h-14 rounded-full p-0.5 ring-1 ring-hairline-strong overflow-hidden bg-subtle",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
										assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
										alt: photo.title || "Highlight",
										priority: true,
										className: "w-full h-full rounded-full object-cover"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: unpinBusyId === photo.id,
									onClick: () => void handleRemoveHighlight(photo),
									"aria-label": `Remove ${photo.title || "highlight"} from highlights`,
									className: "absolute -top-1 right-0 w-5 h-5 rounded-full bg-surface border border-hairline-strong text-muted hover:text-danger hover:border-danger flex items-center justify-center shadow-xs cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-muted truncate w-full",
									children: formatHighlightLabel(photo.title)
								})
							]
						}, photo.id))
					})]
				}) : null
			]
		})
	});
}
// src/pages/ProfilePage.tsx
function ProfilePage({ targetUsername }) {
	const { navigate, goBack } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, accountBundle, apiFetch } = useAuth();
	const uid = firebaseUser?.uid ?? null;
	const ownUsername = accountBundle?.profile?.username ?? "";
	const normalizedTarget = (targetUsername ?? "").trim().toLowerCase().replace(/^@+/, "");
	const isOwnProfile = !normalizedTarget || normalizedTarget === ownUsername.toLowerCase();
	const initialOwnPhotos = getCachedQuery(uid, "/api/photos?limit=36");
	const initialOwnConns = getCachedQuery(uid, "/api/connections");
	const initialOwnCustomization = getCachedQuery(uid, "/api/me/profile-customization");
	const initialOtherProfile = !isOwnProfile && normalizedTarget ? getCachedQuery(uid, `/api/profiles/${encodeURIComponent(normalizedTarget)}`) : null;
	const [editModalOpen, setEditModalOpen] = (0, import_react.useState)(false);
	const [editModalTab, setEditModalTab] = (0, import_react.useState)("details");
	const [highlightModalOpen, setHighlightModalOpen] = (0, import_react.useState)(false);
	const [ownTab, setOwnTab] = (0, import_react.useState)("strips");
	const [ownedPhotos, setOwnedPhotos] = (0, import_react.useState)(() => initialOwnPhotos?.items ?? []);
	const [ownPhotosLoading, setOwnPhotosLoading] = (0, import_react.useState)(() => isOwnProfile && !initialOwnPhotos);
	const [ownConnectionsCount, setOwnConnectionsCount] = (0, import_react.useState)(() => initialOwnConns?.totalCount ?? initialOwnConns?.connections?.length ?? 0);
	const [ownCustomization, setOwnCustomization] = (0, import_react.useState)(() => initialOwnCustomization?.customization ?? null);
	const [otherTab, setOtherTab] = (0, import_react.useState)("shared");
	const [otherProfile, setOtherProfile] = (0, import_react.useState)(() => initialOtherProfile ?? null);
	const [otherLoading, setOtherLoading] = (0, import_react.useState)(() => !isOwnProfile && !initialOtherProfile);
	const [otherError, setOtherError] = (0, import_react.useState)("");
	const [sharedGridPhotos, setSharedGridPhotos] = (0, import_react.useState)([]);
	const [sharedPhotosLoading, setSharedPhotosLoading] = (0, import_react.useState)(false);
	const otherRequestSeqRef = (0, import_react.useRef)(0);
	const [activePhotoId, setActivePhotoId] = (0, import_react.useState)(null);
	const [shareModalPhoto, setShareModalPhoto] = (0, import_react.useState)(null);
	const [photoRefreshSignal, setPhotoRefreshSignal] = (0, import_react.useState)(0);
	const [connectOpen, setConnectOpen] = (0, import_react.useState)(false);
	const [inviteOpen, setInviteOpen] = (0, import_react.useState)(false);
	const [reportOpen, setReportOpen] = (0, import_react.useState)(false);
	const [blockOpen, setBlockOpen] = (0, import_react.useState)(false);
	const [removeConfirmOpen, setRemoveConfirmOpen] = (0, import_react.useState)(false);
	const [socialBusy, setSocialBusy] = (0, import_react.useState)(null);
	const [messageRequestOpen, setMessageRequestOpen] = (0, import_react.useState)(false);
	const [messageRequestText, setMessageRequestText] = (0, import_react.useState)("");
	const [messageRequestError, setMessageRequestError] = (0, import_react.useState)("");
	const openEditModal = (tab = "details") => {
		setEditModalTab(tab);
		setEditModalOpen(true);
	};
	const loadOwnProfileData = (0, import_react.useCallback)(async (force = false) => {
		const photosKey = "/api/photos?limit=36";
		const connsKey = "/api/connections";
		const customKey = "/api/me/profile-customization";
		const cachedPhotos = force ? null : getCachedQuery(uid, photosKey);
		const cachedConns = force ? null : getCachedQuery(uid, connsKey);
		const cachedCustom = force ? null : getCachedQuery(uid, customKey);
		if (cachedPhotos) {
			setOwnedPhotos(cachedPhotos.items ?? []);
			setOwnPhotosLoading(false);
		} else setOwnPhotosLoading(true);
		if (cachedConns) setOwnConnectionsCount(cachedConns.totalCount ?? cachedConns.connections?.length ?? 0);
		if (cachedCustom?.customization) setOwnCustomization(cachedCustom.customization);
		try {
			const [photosRes, connsRes, customRes] = await Promise.all([
				fetchCachedQuery(uid, photosKey, () => apiFetch(photosKey), { force }).catch(() => ({ items: cachedPhotos?.items ?? [] })),
				fetchCachedQuery(uid, connsKey, () => apiFetch(connsKey), { force }).catch(() => ({
					connections: cachedConns?.connections ?? [],
					totalCount: cachedConns?.totalCount ?? 0
				})),
				fetchCachedQuery(uid, customKey, () => apiFetch(customKey), { force }).catch(() => cachedCustom ? cachedCustom : null)
			]);
			setOwnedPhotos(photosRes.items ?? []);
			setOwnConnectionsCount(connsRes.totalCount ?? connsRes.connections?.length ?? 0);
			if (customRes?.customization) setOwnCustomization(customRes.customization);
		} finally {
			setOwnPhotosLoading(false);
		}
	}, [apiFetch, uid]);
	const loadOtherProfileData = (0, import_react.useCallback)(async (handle, force = false) => {
		const normalized = handle.trim().toLowerCase();
		const profileKey = `/api/profiles/${encodeURIComponent(normalized)}`;
		const sharesKey = "/api/photo-shares";
		const ownPhotosKey = "/api/photos?limit=50";
		const seq = ++otherRequestSeqRef.current;
		const cachedDetail = force ? null : getCachedQuery(uid, profileKey);
		const cachedShares = force ? null : getCachedQuery(uid, sharesKey);
		const cachedOwnPhotos = force ? null : getCachedQuery(uid, ownPhotosKey) ?? getCachedQuery(uid, "/api/photos?limit=36");
		if (cachedDetail) {
			setOtherProfile(cachedDetail);
			setOtherLoading(false);
			if (cachedDetail.profile.displayName) document.title = `${cachedDetail.profile.displayName} (@${cachedDetail.profile.username}) — DuetBooth`;
			if (cachedShares && cachedOwnPhotos) {
				setSharedGridPhotos(selectSharedPhotosBetweenUsers({
					otherUserId: cachedDetail.userId,
					sharedWithMe: cachedShares.sharedWithMe ?? [],
					ownedPhotos: cachedOwnPhotos.items ?? [],
					outgoingShares: cachedShares.outgoingShares ?? []
				}));
				setSharedPhotosLoading(false);
			} else setSharedPhotosLoading(true);
		} else {
			setOtherProfile(null);
			setSharedGridPhotos([]);
			setOtherLoading(true);
			setSharedPhotosLoading(true);
		}
		setOtherError("");
		try {
			const [detail, sharesRes, ownRes] = await Promise.all([
				fetchCachedQuery(uid, profileKey, () => apiFetch(profileKey), { force }),
				fetchCachedQuery(uid, sharesKey, () => apiFetch(sharesKey), { force }).catch(() => ({
					sharedWithMe: [],
					outgoingShares: []
				})),
				fetchCachedQuery(uid, ownPhotosKey, () => apiFetch(ownPhotosKey), { force }).catch(() => ({ items: [] }))
			]);
			if (seq !== otherRequestSeqRef.current) return;
			setOtherProfile(detail);
			if (detail.profile.displayName) document.title = `${detail.profile.displayName} (@${detail.profile.username}) — DuetBooth`;
			const mutual = selectSharedPhotosBetweenUsers({
				otherUserId: detail.userId,
				sharedWithMe: sharesRes.sharedWithMe ?? [],
				ownedPhotos: ownRes.items ?? [],
				outgoingShares: sharesRes.outgoingShares ?? []
			});
			setSharedGridPhotos(mutual);
		} catch (err) {
			if (seq !== otherRequestSeqRef.current) return;
			if (!cachedDetail) {
				setOtherProfile(null);
				setSharedGridPhotos([]);
				setOtherError(err instanceof Error ? err.message : "Unable to load this profile.");
			}
		} finally {
			if (seq === otherRequestSeqRef.current) {
				setOtherLoading(false);
				setSharedPhotosLoading(false);
			}
		}
	}, [apiFetch, uid]);
	(0, import_react.useEffect)(() => {
		if (isOwnProfile) {
			setOtherProfile(null);
			setOtherError("");
			loadOwnProfileData();
		} else if (normalizedTarget) {
			setOtherTab("shared");
			loadOtherProfileData(normalizedTarget);
		}
	}, [
		isOwnProfile,
		normalizedTarget,
		loadOwnProfileData,
		loadOtherProfileData
	]);
	const ownHighlights = (0, import_react.useMemo)(() => selectOwnHighlightPhotos(ownedPhotos, 12), [ownedPhotos]);
	const ownAllGridPhotos = (0, import_react.useMemo)(() => ownedPhotos.map((photo) => ({
		photoId: photo.id,
		assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
		title: photo.title,
		caption: photo.caption,
		layoutId: photo.layoutId,
		captureMode: photo.captureMode,
		isFavorite: photo.isFavorite,
		createdAt: photo.createdAt,
		moderationStatus: photo.moderationStatus
	})), [ownedPhotos]);
	const ownFavoriteGridPhotos = (0, import_react.useMemo)(() => ownAllGridPhotos.filter((photo) => photo.isFavorite), [ownAllGridPhotos]);
	const handleCopyProfileLink = async (handle) => {
		const shareUrl = `${window.location.origin}${buildUserProfilePath(handle)}`;
		try {
			await navigator.clipboard.writeText(shareUrl);
			pushToast({
				tone: "success",
				title: "Profile link copied",
				description: `Copied @${handle}'s DuetBooth profile link.`
			});
		} catch {
			pushToast({
				tone: "info",
				title: `@${handle}`,
				description: shareUrl
			});
		}
	};
	const invalidateSocialCaches = () => {
		invalidateQueryPrefix("/api/profiles/");
		invalidateQueryPrefix("/api/connections");
		invalidateQueryPrefix("/api/connection-requests");
		invalidateQueryPrefix("/api/discover");
	};
	const handleRequestAction = async (action) => {
		if (!otherProfile?.pendingRequestId) return;
		setSocialBusy(action);
		try {
			await apiFetch(`/api/connection-requests/${encodeURIComponent(otherProfile.pendingRequestId)}/respond`, {
				method: "POST",
				body: JSON.stringify({ action })
			});
			invalidateSocialCaches();
			pushToast({
				tone: action === "accept" ? "success" : "info",
				title: action === "accept" ? `Connected with ${otherProfile.profile.displayName}` : action === "cancel" ? "Request canceled" : "Request declined"
			});
			await loadOtherProfileData(otherProfile.profile.username, true);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Action failed",
				description: err instanceof Error ? err.message : "Unable to update request."
			});
		} finally {
			setSocialBusy(null);
		}
	};
	const handleConfirmRemoveConnection = async () => {
		if (!otherProfile?.connectionId) return;
		setSocialBusy("remove");
		try {
			await apiFetch(`/api/connections/${encodeURIComponent(otherProfile.connectionId)}`, { method: "DELETE" });
			invalidateSocialCaches();
			setRemoveConfirmOpen(false);
			pushToast({
				tone: "info",
				title: `Removed ${otherProfile.profile.displayName}`,
				description: "You are no longer connected."
			});
			await loadOtherProfileData(otherProfile.profile.username, true);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not remove connection",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setSocialBusy(null);
		}
	};
	const handlePhotoUpdated = (updated) => {
		invalidateQueryPrefix("/api/photos");
		invalidateQueryPrefix("/api/photo-shares");
		setOwnedPhotos((prev) => prev.map((item) => item.id === updated.id ? {
			...item,
			title: updated.title,
			caption: updated.caption,
			collectionName: updated.collectionName,
			isFavorite: updated.isFavorite
		} : item));
		setPhotoRefreshSignal((v) => v + 1);
	};
	const handleHighlightAdded = (created) => {
		invalidateQueryPrefix("/api/photos");
		setOwnedPhotos((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
		setPhotoRefreshSignal((v) => v + 1);
	};
	const handlePhotoDeleted = (deletedId) => {
		invalidateQueryPrefix("/api/photos");
		invalidateQueryPrefix("/api/photo-shares");
		const removed = ownedPhotos.find((item) => item.id === deletedId);
		if (removed) {
			if (removed.thumbnailAssetId) invalidateCachedMediaAsset(removed.thumbnailAssetId);
			invalidateCachedMediaAsset(removed.primaryAsset.id);
		}
		setOwnedPhotos((prev) => prev.filter((item) => item.id !== deletedId));
		setSharedGridPhotos((prev) => prev.filter((item) => item.photoId !== deletedId));
		setActivePhotoId(null);
	};
	if (!isOwnProfile && otherLoading && !otherProfile) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-4xl mx-auto space-y-6 animate-pulse",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-8 w-28 rounded-lg bg-subtle" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-24 h-24 sm:w-36 sm:h-36 rounded-full bg-subtle shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 space-y-3 w-full",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-6 w-48 rounded bg-subtle" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-72 rounded bg-subtle" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-64 rounded bg-subtle" })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-3 gap-2 sm:gap-3 pt-4 border-t border-hairline",
				children: Array.from({ length: 6 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aspect-square rounded-xl bg-subtle" }, idx))
			})
		]
	});
	if (!isOwnProfile && (otherError || !otherProfile)) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-2xl mx-auto space-y-5 py-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: goBack,
			className: "inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink transition-colors cursor-pointer",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
				className: "w-4 h-4",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Back" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, {
				className: "w-5 h-5",
				"aria-hidden": "true"
			}),
			title: "Profile unavailable",
			description: otherError || "This profile may be hidden, restricted to connections, or no longer available.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "primary",
				onClick: () => navigate("/discover"),
				children: "Explore Discover"
			})
		})]
	});
	const activeProfile = isOwnProfile ? {
		displayName: accountBundle?.profile?.displayName ?? "Member",
		username: accountBundle?.profile?.username ?? "",
		bio: accountBundle?.profile?.bio ?? "",
		avatarUrl: accountBundle?.profile?.avatarUrl ?? null,
		connectionIntent: accountBundle?.profile?.connectionIntent ?? "creative_hangout",
		availabilityStatus: accountBundle?.profile?.availabilityStatus ?? null,
		preferredBoothModes: accountBundle?.profile?.preferredBoothModes ?? [],
		interests: accountBundle?.interests ?? []
	} : {
		displayName: otherProfile.profile.displayName,
		username: otherProfile.profile.username,
		bio: otherProfile.profile.bio,
		avatarUrl: otherProfile.profile.avatarUrl,
		connectionIntent: otherProfile.profile.connectionIntent,
		availabilityStatus: otherProfile.profile.availabilityStatus,
		preferredBoothModes: otherProfile.profile.preferredBoothModes,
		interests: otherProfile.profile.interests
	};
	const gridLoading = isOwnProfile ? ownPhotosLoading : sharedPhotosLoading;
	const fallbackCustomization = {
		themeId: DEFAULT_THEME_ID,
		layoutId: DEFAULT_LAYOUT_ID,
		introStyle: DEFAULT_INTRO_STYLE_ID,
		introAccent: DEFAULT_INTRO_ACCENT_ID,
		bannerType: "none",
		bannerPresetId: null,
		bannerAssetId: null,
		bannerCrop: { ...DEFAULT_BANNER_CROP },
		showBadges: true,
		widgets: createDefaultProfileWidgets().filter((w) => w.enabled),
		featuredPhotos: [],
		featuredAlbums: [],
		favoriteMemories: [],
		decorations: [],
		badges: [],
		stats: {
			stripsCount: ownedPhotos.length,
			albumsCount: 0,
			connectionsCount: isOwnProfile ? ownConnectionsCount : otherProfile?.connectionsCount ?? 0,
			interestsCount: activeProfile.interests.length
		},
		updatedAt: null
	};
	const activeCustomization = isOwnProfile ? ownCustomization ? {
		...ownCustomization,
		widgets: ownCustomization.widgets.filter((w) => w.enabled)
	} : fallbackCustomization : otherProfile?.customization ?? fallbackCustomization;
	const headerActionsNode = isOwnProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-wrap items-center gap-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "primary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, { className: "w-3.5 h-3.5" }),
				onClick: () => navigate("/settings/profile/customize"),
				children: "Customize"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "secondary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-3.5 h-3.5" }),
				onClick: () => openEditModal("details"),
				children: "Edit Profile"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "ghost",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }),
				onClick: () => void handleCopyProfileLink(activeProfile.username),
				children: "Share Link"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": "Privacy settings",
				onClick: () => navigate("/settings/privacy"),
				className: "inline-flex items-center justify-center w-9 h-9 rounded-lg border border-hairline bg-surface text-muted hover:text-ink hover:border-hairline-strong transition-colors cursor-pointer",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, {
					className: "w-4 h-4",
					"aria-hidden": "true"
				})
			})
		]
	}) : otherProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-wrap items-center gap-2",
		children: [
			otherProfile.relationship === "none" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "primary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-3.5 h-3.5" }),
				onClick: () => setConnectOpen(true),
				children: "Connect"
			}) : null,
			otherProfile.relationship === "pending_outgoing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "secondary",
				loading: socialBusy === "cancel",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }),
				onClick: () => void handleRequestAction("cancel"),
				children: "Cancel Request"
			}) : null,
			otherProfile.relationship === "pending_incoming" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "primary",
				loading: socialBusy === "accept",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
				onClick: () => void handleRequestAction("accept"),
				children: "Accept Request"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "secondary",
				loading: socialBusy === "decline",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
				onClick: () => void handleRequestAction("decline"),
				children: "Decline"
			})] }) : null,
			otherProfile.relationship === "connected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "primary",
					loading: socialBusy === "message",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-3.5 h-3.5" }),
					onClick: async () => {
						setSocialBusy("message");
						try {
							const res = await apiFetch("/api/messages/conversations", {
								method: "POST",
								body: JSON.stringify({ targetUserId: otherProfile.userId })
							});
							navigate(`/messages/${res.conversation.id}`);
						} catch (err) {
							pushToast({
								tone: "error",
								title: "Could not open conversation",
								description: err instanceof Error ? err.message : "Please try again."
							});
						} finally {
							setSocialBusy(null);
						}
					},
					children: "Message"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "secondary",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-3.5 h-3.5" }),
					onClick: () => setInviteOpen(true),
					children: "Start Session"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-3.5 h-3.5" }),
					onClick: () => setRemoveConfirmOpen(true),
					children: "Connected"
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "secondary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-3.5 h-3.5" }),
				onClick: () => {
					setMessageRequestText("");
					setMessageRequestError("");
					setMessageRequestOpen(true);
				},
				children: "Message"
			}), otherProfile.canInviteToSession ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "secondary",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-3.5 h-3.5" }),
				onClick: () => setInviteOpen(true),
				children: "Invite to Booth"
			}) : null] })
		]
	}) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-4xl mx-auto space-y-6 pb-8",
		children: [
			!isOwnProfile && otherProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3 pb-2 border-b border-hairline",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: goBack,
						className: "inline-flex items-center gap-1.5 min-h-10 px-2 -ml-2 rounded-lg text-sm font-medium text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Back" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono text-xs text-muted truncate",
						children: ["@", otherProfile.profile.username]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-label": `Report ${otherProfile.profile.displayName}`,
							onClick: () => setReportOpen(true),
							className: "inline-flex items-center gap-1 min-h-9 px-2.5 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: "Report"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-label": `Block ${otherProfile.profile.displayName}`,
							onClick: () => setBlockOpen(true),
							className: "inline-flex items-center gap-1 min-h-9 px-2.5 rounded-lg text-xs font-medium text-muted hover:text-danger hover:bg-subtle transition-colors cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: "Block"
							})]
						})]
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnifiedProfileView, {
				profile: activeProfile,
				customization: {
					...activeCustomization,
					stats: {
						...activeCustomization.stats,
						stripsCount: isOwnProfile ? Math.max(activeCustomization.stats.stripsCount, ownedPhotos.length) : activeCustomization.stats.stripsCount,
						connectionsCount: isOwnProfile ? Math.max(activeCustomization.stats.connectionsCount, ownConnectionsCount) : otherProfile?.connectionsCount ?? activeCustomization.stats.connectionsCount,
						interestsCount: activeProfile.interests.length
					}
				},
				isOwnProfile,
				highlights: isOwnProfile ? ownHighlights : sharedGridPhotos.slice(0, 8),
				gridPhotos: isOwnProfile ? ownAllGridPhotos : sharedGridPhotos,
				favoritePhotos: isOwnProfile ? ownFavoriteGridPhotos : void 0,
				photosLoading: gridLoading,
				activeTab: isOwnProfile ? ownTab : otherTab,
				onTabChange: (tab) => {
					if (isOwnProfile) {
						if (tab === "strips" || tab === "favorites" || tab === "about") setOwnTab(tab);
					} else if (tab === "shared" || tab === "about") setOtherTab(tab);
				},
				sharedInterests: !isOwnProfile && otherProfile ? otherProfile.sharedInterests : [],
				compatibilityScore: !isOwnProfile && otherProfile ? otherProfile.compatibility.score : null,
				compatibilityReasons: !isOwnProfile && otherProfile ? otherProfile.compatibility.reasons : [],
				profileVisibilityLabel: isOwnProfile && accountBundle?.privacy.profileVisibility ? accountBundle.privacy.profileVisibility : null,
				privateEmailNote: isOwnProfile ? accountBundle?.account.email ?? "private" : null,
				headerActions: headerActionsNode,
				emptyGridAction: isOwnProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/booth/setup"),
					children: "Open Photobooth"
				}) : otherProfile?.relationship === "connected" || otherProfile?.canInviteToSession ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-4 h-4" }),
					onClick: () => setInviteOpen(true),
					children: "Start Photobooth Session"
				}) : otherProfile?.relationship === "none" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "primary",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }),
					onClick: () => setConnectOpen(true),
					children: ["Connect with ", activeProfile.displayName]
				}) : void 0,
				onAvatarClick: isOwnProfile ? () => openEditModal("details") : void 0,
				onAddHighlight: isOwnProfile ? () => setHighlightModalOpen(true) : void 0,
				onStatClick: (stat) => {
					if (stat === "strips") {
						if (isOwnProfile) setOwnTab("strips");
						else setOtherTab("shared");
					} else if (stat === "connections") {
						if (isOwnProfile) navigate("/connections");
					} else if (stat === "sparks") {
						if (isOwnProfile) setOwnTab("about");
						else setOtherTab("about");
					}
				},
				onOpenPhoto: (photoId) => setActivePhotoId(photoId),
				onOpenAlbum: isOwnProfile ? () => navigate("/gallery") : void 0,
				onEditSparks: isOwnProfile ? () => openEditModal("interests") : void 0,
				onEditDetails: isOwnProfile ? () => openEditModal("details") : void 0
			}),
			isOwnProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditProfileModal, {
				open: editModalOpen,
				initialTab: editModalTab,
				onClose: () => setEditModalOpen(false)
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddHighlightModal, {
				open: highlightModalOpen,
				ownedPhotos,
				onClose: () => setHighlightModalOpen(false),
				onHighlightAdded: handleHighlightAdded,
				onHighlightUpdated: handlePhotoUpdated
			})] }) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoDetailModal, {
				photoId: activePhotoId,
				onClose: () => setActivePhotoId(null),
				onPhotoUpdated: handlePhotoUpdated,
				onPhotoDeleted: handlePhotoDeleted,
				onOpenShareModal: (photo) => setShareModalPhoto(photo),
				refreshSignal: photoRefreshSignal
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SharePhotoModal, {
				open: Boolean(shareModalPhoto),
				photo: shareModalPhoto,
				onClose: () => setShareModalPhoto(null),
				onShared: () => {
					invalidateQueryPrefix("/api/photos");
					invalidateQueryPrefix("/api/photo-shares");
					setShareModalPhoto(null);
					setPhotoRefreshSignal((v) => v + 1);
					if (isOwnProfile) loadOwnProfileData(true);
					else if (otherProfile) loadOtherProfileData(otherProfile.profile.username, true);
				}
			}),
			!isOwnProfile && otherProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SendRequestModal, {
					open: connectOpen,
					targetUsername: otherProfile.profile.username,
					targetDisplayName: otherProfile.profile.displayName,
					onClose: () => setConnectOpen(false),
					onCompleted: () => {
						invalidateSocialCaches();
						loadOtherProfileData(otherProfile.profile.username, true);
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SessionInviteModal, {
					open: inviteOpen,
					targetUsername: otherProfile.profile.username,
					targetDisplayName: otherProfile.profile.displayName,
					onClose: () => setInviteOpen(false)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
					open: reportOpen,
					targetUsername: otherProfile.profile.username,
					targetDisplayName: otherProfile.profile.displayName,
					onClose: () => setReportOpen(false),
					onSubmitted: (blocked) => {
						if (blocked) {
							invalidateSocialCaches();
							navigate("/discover");
						}
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlockUserModal, {
					open: blockOpen,
					targetUsername: otherProfile.profile.username,
					targetDisplayName: otherProfile.profile.displayName,
					onClose: () => setBlockOpen(false),
					onBlocked: () => {
						invalidateSocialCaches();
						navigate("/discover");
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
					open: removeConfirmOpen,
					onClose: () => {
						if (!socialBusy) setRemoveConfirmOpen(false);
					},
					title: `Remove ${otherProfile.profile.displayName}?`,
					description: "You will no longer appear in each other's Connections list.",
					footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						disabled: Boolean(socialBusy),
						onClick: () => setRemoveConfirmOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "destructive",
						loading: socialBusy === "remove",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-4 h-4" }),
						onClick: () => void handleConfirmRemoveConnection(),
						children: "Remove Connection"
					})] }),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-ink-secondary",
						children: "Removing a connection does not block either account. You can reconnect later if you both choose to."
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
					open: messageRequestOpen,
					onClose: () => {
						if (socialBusy !== "message-request") setMessageRequestOpen(false);
					},
					title: `Message ${otherProfile.profile.displayName}`,
					description: `You are not yet mutual connections with @${otherProfile.profile.username}. Send a message request to start chatting.`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: async (e) => {
							e.preventDefault();
							const trimmed = messageRequestText.trim();
							if (!trimmed) {
								setMessageRequestError("Write a brief introductory message.");
								return;
							}
							setMessageRequestError("");
							setSocialBusy("message-request");
							try {
								const res = await apiFetch("/api/messages/requests", {
									method: "POST",
									body: JSON.stringify({
										targetUserId: otherProfile.userId,
										message: trimmed
									})
								});
								setMessageRequestOpen(false);
								if (res.conversationId) {
									pushToast({
										tone: "success",
										title: "Conversation opened"
									});
									navigate(`/messages/${res.conversationId}`);
								} else pushToast({
									tone: "success",
									title: `Message request sent to @${otherProfile.profile.username}`,
									description: "They can accept or decline it in their Messages inbox."
								});
							} catch (err) {
								setMessageRequestError(err instanceof Error ? err.message : "Unable to send message request.");
							} finally {
								setSocialBusy(null);
							}
						},
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								label: "Introductory message",
								placeholder: `Say hi to ${otherProfile.profile.displayName}...`,
								maxLength: 500,
								value: messageRequestText,
								onChange: (e) => setMessageRequestText(e.target.value),
								disabled: socialBusy === "message-request",
								helperText: `${messageRequestText.trim().length} / 500 characters · Respects their messaging privacy settings.`
							}),
							messageRequestError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
								tone: "danger",
								title: "Could not send message request",
								children: messageRequestError
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									disabled: socialBusy === "message-request",
									onClick: () => setMessageRequestOpen(false),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									variant: "primary",
									loading: socialBusy === "message-request",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }),
									children: "Send Request"
								})]
							})
						]
					})
				})
			] }) : null
		]
	});
}
export { ProfilePage };

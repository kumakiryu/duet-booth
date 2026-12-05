import { M as useAuth, U as useRouter, a as ProfileAvatar, h as Button, l as Alert, o as ReportUserModal, v as useToast } from "./index-ClV2PDR6.js";
import { Ct as Heart, I as Send, Jt as Check, Kt as CircleCheck, O as SlidersVertical, P as Share2, Y as PenLine, Z as Newspaper, a as Users, c as UserMinus, dt as Lock, h as Trash2, j as ShieldCheck, jt as Flag, ln as require_react, t as X, zt as Download } from "./vendor-icons-BEWcrFZh.js";
import { t as require_jsx_runtime } from "./vendor-react-B-rKNXdk.js";
import { a as formatPhotoBytes, o as formatProviderLabel, r as downloadAuthenticatedMedia } from "./gallery-client-CLnj_3Eo.js";
import { t as AuthenticatedMediaImage } from "./AuthenticatedMediaImage-DvMmXIR4.js";
import { r as getPhotoboothLayout } from "./layouts-Ckv7kf4E.js";
// src/components/gallery/PhotoDetailModal.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function formatFullDate(iso) {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleString(void 0, {
		month: "short",
		day: "numeric",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit"
	});
}
function formatShareStatus(status) {
	switch (status) {
		case "active": return "Active Access";
		case "pending_consent": return "Awaiting Dual Consent";
		case "declined": return "Declined";
		case "revoked": return "Revoked";
		case "removed_by_recipient": return "Removed by Recipient";
	}
}
function PhotoDetailModal({ photoId, onClose, onPhotoUpdated, onPhotoDeleted, onReferenceRemoved, onOpenShareModal, refreshSignal = 0 }) {
	const { apiFetch } = useAuth();
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const [photo, setPhoto] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [editingMeta, setEditingMeta] = (0, import_react.useState)(false);
	const [editTitle, setEditTitle] = (0, import_react.useState)("");
	const [editCaption, setEditCaption] = (0, import_react.useState)("");
	const [editCollection, setEditCollection] = (0, import_react.useState)("");
	const [savingMeta, setSavingMeta] = (0, import_react.useState)(false);
	const [downloading, setDownloading] = (0, import_react.useState)(false);
	const [togglingFav, setTogglingFav] = (0, import_react.useState)(false);
	const [revokingShareId, setRevokingShareId] = (0, import_react.useState)(null);
	const [confirmDeleteOpen, setConfirmDeleteOpen] = (0, import_react.useState)(false);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [removingRef, setRemovingRef] = (0, import_react.useState)(false);
	const [reportSharedOpen, setReportSharedOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!photoId) {
			setPhoto(null);
			setError(null);
			setEditingMeta(false);
			setConfirmDeleteOpen(false);
			setReportSharedOpen(false);
			return;
		}
		let active = true;
		setLoading(true);
		setError(null);
		apiFetch(`/api/photos/${encodeURIComponent(photoId)}`).then((res) => {
			if (!active) return;
			setPhoto(res.photo);
			setEditTitle(res.photo.title);
			setEditCaption(res.photo.caption);
			setEditCollection(res.photo.collectionName);
		}).catch((err) => {
			if (!active) return;
			setError(err instanceof Error ? err.message : "Unable to load photo details.");
		}).finally(() => {
			if (active) setLoading(false);
		});
		return () => {
			active = false;
		};
	}, [
		photoId,
		apiFetch,
		refreshSignal
	]);
	(0, import_react.useEffect)(() => {
		if (!photoId) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape" && !deleting && !savingMeta) onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		photoId,
		deleting,
		savingMeta,
		onClose
	]);
	if (!photoId) return null;
	const isOwner = photo?.accessRole === "owner";
	const layoutName = photo ? (() => {
		try {
			return getPhotoboothLayout(photo.layoutId).name;
		} catch {
			return photo.layoutId.replace(/_/g, " ");
		}
	})() : "";
	const handleToggleFavorite = async () => {
		if (!photo || !isOwner) return;
		setTogglingFav(true);
		try {
			const res = await apiFetch(`/api/photos/${encodeURIComponent(photo.id)}`, {
				method: "PATCH",
				body: JSON.stringify({ isFavorite: !photo.isFavorite })
			});
			setPhoto(res.photo);
			onPhotoUpdated(res.photo);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not update favorite",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setTogglingFav(false);
		}
	};
	const handleSaveMetadata = async () => {
		if (!photo || !isOwner) return;
		setSavingMeta(true);
		try {
			const res = await apiFetch(`/api/photos/${encodeURIComponent(photo.id)}`, {
				method: "PATCH",
				body: JSON.stringify({
					title: editTitle.trim(),
					caption: editCaption.trim(),
					collectionName: editCollection.trim() || "Unsorted"
				})
			});
			setPhoto(res.photo);
			setEditingMeta(false);
			onPhotoUpdated(res.photo);
			pushToast({
				tone: "success",
				title: "Photo details updated"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Update failed",
				description: err instanceof Error ? err.message : "Please check your input."
			});
		} finally {
			setSavingMeta(false);
		}
	};
	const handleDownload = async () => {
		if (!photo) return;
		setDownloading(true);
		try {
			const ext = photo.primaryAsset.mimeType === "image/jpeg" ? "jpg" : photo.primaryAsset.mimeType === "image/webp" ? "webp" : "png";
			await downloadAuthenticatedMedia(photo.primaryAsset.id, `duetbooth-${photo.id.slice(0, 8)}.${ext}`);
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
			setDownloading(false);
		}
	};
	const handleRevokeShare = async (shareId) => {
		if (!photo) return;
		setRevokingShareId(shareId);
		try {
			await apiFetch(`/api/photo-shares/${encodeURIComponent(shareId)}/revoke`, { method: "POST" });
			const updated = await apiFetch(`/api/photos/${encodeURIComponent(photo.id)}`);
			setPhoto(updated.photo);
			onPhotoUpdated(updated.photo);
			pushToast({
				tone: "info",
				title: "Sharing access revoked",
				description: "Future DuetBooth access for this recipient has been cut off immediately."
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Revoke failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setRevokingShareId(null);
		}
	};
	const handleConfirmDelete = async () => {
		if (!photo || !isOwner) return;
		setDeleting(true);
		try {
			const res = await apiFetch(`/api/photos/${encodeURIComponent(photo.id)}`, { method: "DELETE" });
			onPhotoDeleted(photo.id);
			onClose();
			pushToast({
				tone: res.cleanupPending ? "info" : "success",
				title: res.cleanupPending ? "Photo removed · Storage cleanup queued" : "Photo permanently deleted",
				description: res.cleanupPending ? "Gallery access and shares are immediately removed while background storage cleanup completes." : "Private storage objects and any sharing access have been permanently removed."
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Delete failed",
				description: err instanceof Error ? err.message : "Unable to delete photo."
			});
		} finally {
			setDeleting(false);
		}
	};
	const handleRemoveSharedReference = async () => {
		if (!photo?.recipientShare) return;
		setRemovingRef(true);
		try {
			await apiFetch(`/api/photo-shares/${encodeURIComponent(photo.recipientShare.shareId)}/reference`, { method: "DELETE" });
			onReferenceRemoved?.(photo.recipientShare.shareId);
			onClose();
			pushToast({
				tone: "info",
				title: "Removed from Shared With Me",
				description: "Only your shared reference was removed; the owner’s private copy is untouched."
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not remove reference",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setRemovingRef(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "photo-detail-modal-title",
		"data-testid": "photo-detail-modal",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-5xl max-h-[92vh] rounded-2xl bg-surface border border-hairline shadow-2xl overflow-hidden flex flex-col",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-5 py-3.5 border-b border-hairline flex items-center justify-between gap-3 shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-mono text-muted truncate",
						children: [isOwner ? "Private Owner Copy" : `Shared Privately by @${photo?.owner.username ?? "—"}`, photo ? ` · ${layoutName}` : ""]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "photo-detail-modal-title",
						className: "font-display text-base sm:text-lg font-semibold text-ink truncate",
						children: photo ? photo.title || "Untitled Photo" : "Loading photo..."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [photo && isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						loading: togglingFav,
						"aria-label": photo.isFavorite ? "Remove from favorites" : "Mark as favorite",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: `w-4 h-4 ${photo.isFavorite ? "fill-shutter text-shutter" : ""}` }),
						onClick: () => void handleToggleFavorite(),
						"data-testid": "detail-favorite-btn",
						children: photo.isFavorite ? "Favorited" : "Favorite"
					}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "Close photo detail",
						className: "p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lg:col-span-7 bg-subtle border-b lg:border-b-0 lg:border-r border-hairline p-4 sm:p-6 flex items-center justify-center min-h-[300px]",
					children: loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-full max-w-md aspect-[4/3] rounded-xl bg-surface animate-pulse" }) : error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Access unavailable",
						children: error
					}) : photo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
						assetId: photo.primaryAsset.id,
						alt: photo.title || "Private DuetBooth photo",
						priority: true,
						containerClassName: "w-full flex items-center justify-center",
						className: "max-h-[68vh] w-auto max-w-full rounded-xl border border-hairline shadow-sm object-contain",
						testId: "photo-detail-image"
					}) : null
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lg:col-span-5 p-5 space-y-5",
					children: photo ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								loading: downloading,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }),
								onClick: () => void handleDownload(),
								"data-testid": "detail-download-btn",
								children: "Download"
							}), isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-4 h-4" }),
									onClick: () => {
										onClose();
										navigate(`/studio/${encodeURIComponent(photo.id)}`);
									},
									"data-testid": "detail-reopen-studio-btn",
									children: "Edit in Studio"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" }),
									onClick: () => onOpenShareModal(photo),
									"data-testid": "detail-share-btn",
									children: "Share"
								}),
								photo.moderationStatus !== "restricted" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Newspaper, { className: "w-4 h-4" }),
									onClick: () => {
										onClose();
										navigate(`/feed?composePhotoId=${encodeURIComponent(photo.id)}`);
									},
									"data-testid": "detail-post-to-feed-btn",
									children: "Post to Feed"
								}) : null
							] }) : photo.recipientShare ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "secondary",
								loading: removingRef,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-4 h-4" }),
								onClick: () => void handleRemoveSharedReference(),
								children: "Remove from My Shared View"
							}) : null]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3 pt-3 border-t border-hairline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-xs font-mono uppercase tracking-wide text-muted",
									children: "Photo Details"
								}), isOwner && !editingMeta ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setEditingMeta(true),
									className: "inline-flex items-center gap-1 text-xs font-medium text-shutter hover:underline cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), "Edit Details"]
								}) : null]
							}), editingMeta && isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										maxLength: 80,
										value: editTitle,
										onChange: (e) => setEditTitle(e.target.value),
										placeholder: "Photo title",
										className: "w-full h-9 rounded-lg bg-subtle border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										maxLength: 280,
										value: editCaption,
										onChange: (e) => setEditCaption(e.target.value),
										placeholder: "Caption",
										className: "w-full rounded-lg bg-subtle border border-hairline px-3 py-2 text-sm text-ink focus:outline-none focus:border-shutter resize-none"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										maxLength: 48,
										value: editCollection,
										onChange: (e) => setEditCollection(e.target.value),
										placeholder: "Collection",
										className: "w-full h-9 rounded-lg bg-subtle border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "primary",
											loading: savingMeta,
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
											onClick: () => void handleSaveMetadata(),
											children: "Save"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "ghost",
											onClick: () => {
												setEditingMeta(false);
												setEditTitle(photo.title);
												setEditCaption(photo.caption);
												setEditCollection(photo.collectionName);
											},
											children: "Cancel"
										})]
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 text-xs text-ink-secondary",
								children: [
									photo.caption ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-ink leading-relaxed",
										children: photo.caption
									}) : null,
									photo.recipientShare?.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "rounded-lg bg-subtle border border-hairline px-3 py-2 text-xs text-ink",
										children: [
											"Share note: “",
											photo.recipientShare.note,
											"”"
										]
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
										className: "grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1 font-mono text-[11px]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-muted",
												children: "Captured"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "text-ink text-right",
												children: formatFullDate(photo.createdAt)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-muted",
												children: "Dimensions"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
												className: "text-ink text-right",
												children: [
													photo.primaryAsset.width,
													"×",
													photo.primaryAsset.height,
													"px"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-muted",
												children: "File"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
												className: "text-ink text-right",
												children: [
													photo.primaryAsset.mimeType.replace("image/", "").toUpperCase(),
													" ·",
													" ",
													formatPhotoBytes(photo.primaryAsset.byteSize)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-muted",
												children: "Capture Mode"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "text-ink text-right capitalize",
												children: photo.captureMode
											}),
											isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-muted",
												children: "Collection"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "text-ink text-right",
												children: photo.collectionName
											})] }) : null,
											photo.coParticipant ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-muted",
												children: "Session Partner"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
												className: "text-ink text-right",
												children: ["@", photo.coParticipant.username]
											})] }) : null,
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-muted",
												children: "Storage"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "text-ink text-right truncate",
												children: formatProviderLabel(photo.primaryAsset.storageProvider)
											})
										]
									})
								]
							})]
						}),
						isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3 pt-3 border-t border-hairline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-xs font-mono uppercase tracking-wide text-muted",
									children: [
										"Private Sharing (",
										photo.shares.length,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 text-[11px] text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									}), "No public links"]
								})]
							}), photo.shares.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: "Not shared with anyone. Only you can view or download this photo."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [photo.shares.map((share) => {
									const canRevoke = share.status === "active" || share.status === "pending_consent";
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-subtle border border-hairline p-3 flex items-start justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-medium text-ink truncate",
												children: [
													share.recipient.displayName,
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-muted",
														children: ["@", share.recipient.username]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] font-mono text-muted",
												children: [formatShareStatus(share.status), share.requiresDualConsent ? " · Dual consent" : ""]
											})]
										}), canRevoke ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "ghost",
											loading: revokingShareId === share.shareId,
											onClick: () => void handleRevokeShare(share.shareId),
											children: "Revoke"
										}) : null]
									}, share.shareId);
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-muted leading-relaxed",
									children: "Revoking immediately blocks future platform viewing and downloads, though it cannot delete copies already downloaded to another device."
								})]
							})]
						}) : null,
						isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-3 border-t border-hairline space-y-3",
							children: !confirmDeleteOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								className: "text-danger hover:text-danger",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" }),
								onClick: () => setConfirmDeleteOpen(true),
								"data-testid": "detail-delete-btn",
								children: "Delete Photo Permanently"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
								tone: "danger",
								title: "Permanently delete this photo?",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs",
										children: "This permanently deletes the private storage files, thumbnails, source frames, and immediately revokes all sharing access. This cannot be undone."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "destructive",
											loading: deleting,
											onClick: () => void handleConfirmDelete(),
											"data-testid": "detail-confirm-delete-btn",
											children: "Confirm Permanent Delete"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "secondary",
											disabled: deleting,
											onClick: () => setConfirmDeleteOpen(false),
											children: "Keep Photo"
										})]
									})]
								})
							})
						}) : null,
						isOwner && photo.moderationStatus === "restricted" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Media restricted by Trust & Safety",
							children: photo.moderationReason || "This photo is currently restricted following a moderation review and cannot be shared or streamed."
						}) : null,
						!isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-hairline space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-mono uppercase tracking-wide text-muted",
								children: "Safety Controls"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								className: "text-danger hover:text-danger",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-4 h-4" }),
								onClick: () => setReportSharedOpen(true),
								"data-testid": "detail-report-shared-btn",
								children: "Report Shared Photo"
							})]
						}) : null
					] }) : null
				})]
			})]
		}), photo && !isOwner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
			open: reportSharedOpen,
			targetUsername: photo.owner.username,
			targetDisplayName: photo.owner.displayName,
			targetType: "shared_media",
			photoId: photo.id,
			shareId: photo.recipientShare?.shareId ?? null,
			onClose: () => setReportSharedOpen(false),
			onSubmitted: (blocked) => {
				setReportSharedOpen(false);
				if (blocked) {
					if (photo.recipientShare?.shareId) onReferenceRemoved?.(photo.recipientShare.shareId);
					onClose();
				}
			}
		}) : null]
	});
}
// src/components/gallery/SharePhotoModal.tsx
function SharePhotoModal({ open, photo, onClose, onShared }) {
	const { apiFetch } = useAuth();
	const { pushToast } = useToast();
	const [connections, setConnections] = (0, import_react.useState)([]);
	const [loadingConnections, setLoadingConnections] = (0, import_react.useState)(false);
	const [selectedUserId, setSelectedUserId] = (0, import_react.useState)("");
	const [note, setNote] = (0, import_react.useState)("");
	const [confirmConsent, setConfirmConsent] = (0, import_react.useState)(false);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!open || !photo) return;
		setSelectedUserId("");
		setNote("");
		setConfirmConsent(false);
		setError(null);
		setLoadingConnections(true);
		apiFetch("/api/connections").then((res) => {
			setConnections(res.connections);
			if (res.connections.length === 1) setSelectedUserId(res.connections[0].otherUserId);
		}).catch((err) => {
			setError(err instanceof Error ? err.message : "Unable to load accepted connections.");
		}).finally(() => {
			setLoadingConnections(false);
		});
	}, [
		open,
		photo,
		apiFetch
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape" && !submitting) onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		open,
		submitting,
		onClose
	]);
	if (!open || !photo) return null;
	const isDualCapture = photo.captureMode === "dual" && Boolean(photo.coParticipant);
	const handleSubmit = async () => {
		if (!selectedUserId) {
			setError("Select an accepted mutual connection to share with.");
			return;
		}
		if (!confirmConsent) {
			setError("Please confirm your explicit sharing consent before continuing.");
			return;
		}
		setSubmitting(true);
		setError(null);
		try {
			const res = await apiFetch(`/api/photos/${encodeURIComponent(photo.id)}/shares`, {
				method: "POST",
				body: JSON.stringify({
					recipientUserId: selectedUserId,
					note: note.trim(),
					confirmConsent: true
				})
			});
			onShared(res.share);
			pushToast({
				tone: "success",
				title: res.share.status === "pending_consent" ? "Dual-consent share request sent" : "Photo shared privately",
				description: res.share.status === "pending_consent" ? "Access stays locked until the second participant approves in Consent Requests." : `${res.share.recipient.displayName} can now view this photo in Shared With Me.`
			});
			onClose();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to share this photo.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "share-photo-modal-title",
		"data-testid": "share-photo-modal",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg rounded-2xl bg-surface border border-hairline shadow-xl overflow-hidden",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-6 py-4 border-b border-hairline flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-mono text-shutter uppercase tracking-wide",
						children: "Consent-Gated Private Share"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						id: "share-photo-modal-title",
						className: "font-display text-lg font-semibold text-ink",
						children: [
							"Share “",
							photo.title || "Untitled Photo",
							"”"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: submitting,
					onClick: onClose,
					"aria-label": "Close share dialog",
					className: "p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-6 space-y-5 max-h-[78vh] overflow-y-auto",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-subtle border border-hairline p-3.5 text-xs text-ink-secondary flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
							className: "w-4 h-4 text-shutter shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-medium text-ink",
								children: isDualCapture ? "Dual-Participant Consent Required" : "Accepted Mutual Connections Only"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "leading-relaxed",
								children: isDualCapture ? `This photo includes ${photo.coParticipant?.displayName}. Sending a share request keeps access locked in Pending Consent until both participants approve. Either participant can revoke future platform access at any time.` : "Photos can only be shared privately with accepted mutual connections — never publicly. You can revoke future access at any time."
							})]
						})]
					}),
					error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Share error",
						children: error
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-ink",
							children: "Choose Accepted Connection"
						}), loadingConnections ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 rounded-xl bg-subtle animate-pulse" }) : connections.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-subtle border border-hairline p-4 text-xs text-muted flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "You have no accepted mutual connections yet. Connect with members in Discover first to share photos privately." })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2 max-h-48 overflow-y-auto pr-1",
							children: connections.map((conn) => {
								const selected = selectedUserId === conn.otherUserId;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setSelectedUserId(conn.otherUserId),
									className: ["w-full text-left rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer", selected ? "bg-subtle border-shutter ring-1 ring-shutter/30" : "bg-surface border-hairline hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
											displayName: conn.profile.displayName,
											avatarUrl: conn.profile.avatarUrl
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-medium text-ink truncate",
												children: conn.profile.displayName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-mono text-muted truncate",
												children: [
													"@",
													conn.profile.username,
													photo.coParticipant?.userId === conn.otherUserId ? " · Session partner" : ""
												]
											})]
										})]
									}), selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
										className: "w-4 h-4 text-shutter shrink-0",
										"aria-hidden": "true"
									}) : null]
								}, conn.connectionId);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "share-note-input",
							className: "block text-xs font-medium text-ink",
							children: ["Personal Note ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted font-normal",
								children: "(optional · max 200 chars)"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							id: "share-note-input",
							rows: 2,
							maxLength: 200,
							value: note,
							disabled: submitting,
							onChange: (e) => setNote(e.target.value),
							placeholder: "e.g. Loved how our 4-frame strip turned out!",
							className: "w-full rounded-xl bg-subtle border border-hairline px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter resize-none"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-start gap-2.5 rounded-xl bg-subtle border border-hairline p-3 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: confirmConsent,
							disabled: submitting,
							onChange: (e) => setConfirmConsent(e.target.checked),
							className: "mt-0.5 h-4 w-4 rounded border-hairline text-shutter focus:ring-shutter",
							"data-testid": "share-consent-checkbox"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-ink-secondary leading-relaxed",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "Explicit Share Consent:"
							}), " I consent to sharing this private photo with the selected connection. I understand revoking later blocks future DuetBooth access, though it cannot erase files already downloaded to a device."]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 text-xs text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "w-3.5 h-3.5 text-success",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Revocable anytime" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								disabled: submitting,
								onClick: onClose,
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								loading: submitting,
								disabled: !selectedUserId || !confirmConsent || connections.length === 0,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }),
								onClick: () => void handleSubmit(),
								"data-testid": "share-submit-btn",
								children: isDualCapture ? "Request Mutual Share" : "Share Privately"
							})]
						})]
					})
				]
			})]
		})
	});
}
export { PhotoDetailModal as n, SharePhotoModal as t };

import { $t as Bell, A as Shield, Ct as Heart, G as Plus, H as RefreshCw, I as Send, Jt as Check, Rt as Ellipsis, Tt as Globe, V as Reply, Xt as Camera, Y as PenLine, Yt as CheckCheck, a as Users, dt as Lock, ft as LoaderCircle, h as Trash2, it as MessageCircle, jt as Flag, ln as require_react, t as X, w as Sparkles, yt as Image } from "./vendor-icons-BEWcrFZh.js";
import { t as PageHeader } from "./PageHeader-dn89srtG.js";
import { t as Surface } from "./Surface-CryCBXlG.js";
import { M as useAuth, U as useRouter, f as Textarea, g as useSignaling, h as Button, l as Alert, m as Modal, o as ReportUserModal, p as Select, t as EmptyState, v as useToast } from "./index-ClV2PDR6.js";
import { t as Tabs } from "./Tabs-CAd1w-H6.js";
import { t as AuthenticatedMediaImage } from "./AuthenticatedMediaImage-DvMmXIR4.js";
import { r as getPhotoboothLayout } from "./layouts-Ckv7kf4E.js";
import { a as getVirtualEnvironment, o as isValidVirtualEnvironmentId } from "./catalog-BKiaLmvN.js";
import { t as require_jsx_runtime } from "./vendor-react-B-rKNXdk.js";
// src/lib/feed.ts
var import_react = require_react();
var FEED_AUDIENCE_LABELS = {
	connections_only: "Connections",
	everyone: "Everyone",
	only_me: "Only me"
};
var HTML_TAG_RE = /<\/?[a-z][^>]*>/i;
var SCRIPT_PROTOCOL_RE = /(?:javascript:|data:text\/html|<\s*script)/i;
var CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
function validatePostCaption(raw) {
	if (raw === void 0 || raw === null) return {
		valid: true,
		value: ""
	};
	if (typeof raw !== "string") return {
		valid: false,
		value: "",
		error: "Caption must be plain text."
	};
	if (CONTROL_CHAR_RE.test(raw)) return {
		valid: false,
		value: "",
		error: "Caption contains unsupported control characters."
	};
	const normalized = raw.replace(/\r\n/g, "\n").trim();
	if (normalized.length > 500) return {
		valid: false,
		value: normalized,
		error: `Caption must be 500 characters or fewer.`
	};
	if (HTML_TAG_RE.test(normalized) || SCRIPT_PROTOCOL_RE.test(normalized)) return {
		valid: false,
		value: "",
		error: "Captions must be plain text and cannot include HTML or scripts."
	};
	return {
		valid: true,
		value: normalized
	};
}
function validateCommentBody(raw) {
	if (typeof raw !== "string") return {
		valid: false,
		value: "",
		error: "Comment text is required."
	};
	if (CONTROL_CHAR_RE.test(raw)) return {
		valid: false,
		value: "",
		error: "Comment contains unsupported control characters."
	};
	const normalized = raw.replace(/\r\n/g, "\n").trim();
	if (normalized.length < 1) return {
		valid: false,
		value: "",
		error: "Comment cannot be empty."
	};
	if (normalized.length > 500) return {
		valid: false,
		value: normalized,
		error: `Comment must be 500 characters or fewer.`
	};
	if (HTML_TAG_RE.test(normalized) || SCRIPT_PROTOCOL_RE.test(normalized)) return {
		valid: false,
		value: "",
		error: "Comments must be plain text and cannot include HTML or scripts."
	};
	return {
		valid: true,
		value: normalized
	};
}
function deduplicateOrderedItems(existing, incoming) {
	const seen = /* @__PURE__ */ new Set();
	const merged = [];
	for (const item of existing) if (!seen.has(item.id)) {
		seen.add(item.id);
		merged.push(item);
	}
	for (const item of incoming) if (!seen.has(item.id)) {
		seen.add(item.id);
		merged.push(item);
	}
	return merged;
}
// src/components/feed/types.ts
function formatRelativeTime(iso) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1e3));
	if (diffSec < 45) return "Just now";
	const diffMin = Math.floor(diffSec / 60);
	if (diffMin < 60) return `${diffMin}m ago`;
	const diffHr = Math.floor(diffMin / 60);
	if (diffHr < 24) return `${diffHr}h ago`;
	const diffDay = Math.floor(diffHr / 24);
	if (diffDay < 7) return `${diffDay}d ago`;
	return date.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric"
	});
}
// src/components/feed/FeedPostCard.tsx
var import_jsx_runtime = require_jsx_runtime();
function AudienceIcon({ audience }) {
	if (audience === "everyone") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, {
		className: "w-3.5 h-3.5",
		"aria-hidden": "true"
	});
	if (audience === "only_me") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
		className: "w-3.5 h-3.5",
		"aria-hidden": "true"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
		className: "w-3.5 h-3.5",
		"aria-hidden": "true"
	});
}
function FeedPostCard({ post, highlighted = false, onPostUpdated, onPostDeleted, onAuthorBlocked }) {
	const { apiFetch, accountBundle } = useAuth();
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const [editingPost, setEditingPost] = (0, import_react.useState)(false);
	const [editCaption, setEditCaption] = (0, import_react.useState)(post.caption);
	const [editAudience, setEditAudience] = (0, import_react.useState)(post.audience);
	const [savingPost, setSavingPost] = (0, import_react.useState)(false);
	const [deletingPost, setDeletingPost] = (0, import_react.useState)(false);
	const [confirmDeleteOpen, setConfirmDeleteOpen] = (0, import_react.useState)(false);
	const [liking, setLiking] = (0, import_react.useState)(false);
	const [commentsOpen, setCommentsOpen] = (0, import_react.useState)(false);
	const [comments, setComments] = (0, import_react.useState)([]);
	const [commentsLoaded, setCommentsLoaded] = (0, import_react.useState)(false);
	const [commentsLoading, setCommentsLoading] = (0, import_react.useState)(false);
	const [commentsCursor, setCommentsCursor] = (0, import_react.useState)(null);
	const [commentsHasMore, setCommentsHasMore] = (0, import_react.useState)(false);
	const [commentDraft, setCommentDraft] = (0, import_react.useState)("");
	const [replyToComment, setReplyToComment] = (0, import_react.useState)(null);
	const [postingComment, setPostingComment] = (0, import_react.useState)(false);
	const [commentError, setCommentError] = (0, import_react.useState)("");
	const [editingCommentId, setEditingCommentId] = (0, import_react.useState)(null);
	const [editingCommentBody, setEditingCommentBody] = (0, import_react.useState)("");
	const [savingCommentEdit, setSavingCommentEdit] = (0, import_react.useState)(false);
	const [deletingCommentId, setDeletingCommentId] = (0, import_react.useState)(null);
	const [reportTarget, setReportTarget] = (0, import_react.useState)(null);
	const isHiddenProfile = accountBundle?.privacy.profileVisibility === "hidden";
	const layoutInfo = getPhotoboothLayout(post.layoutId);
	const studioEnv = isValidVirtualEnvironmentId(post.studioEnvironmentId) ? getVirtualEnvironment(post.studioEnvironmentId) : null;
	const metaParts = [
		layoutInfo?.name ?? "Photobooth Strip",
		...studioEnv ? [studioEnv.name] : [],
		post.captureMode === "dual" ? "Dual Capture" : "Solo Capture"
	];
	const loadComments = (0, import_react.useCallback)(async (cursor) => {
		setCommentsLoading(true);
		setCommentError("");
		try {
			const qs = new URLSearchParams({ limit: "20" });
			if (cursor) qs.set("cursor", cursor);
			const res = await apiFetch(`/api/feed/posts/${encodeURIComponent(post.id)}/comments?${qs.toString()}`);
			setComments((prev) => cursor ? deduplicateOrderedItems(prev, res.comments) : res.comments);
			setCommentsCursor(res.nextCursor);
			setCommentsHasMore(res.hasMore);
			setCommentsLoaded(true);
		} catch (err) {
			setCommentError(err instanceof Error ? err.message : "Unable to load comments.");
		} finally {
			setCommentsLoading(false);
		}
	}, [apiFetch, post.id]);
	const handleToggleComments = () => {
		const next = !commentsOpen;
		setCommentsOpen(next);
		if (next && !commentsLoaded) loadComments(null);
	};
	const handleToggleLike = async () => {
		if (liking) return;
		setLiking(true);
		try {
			const method = post.viewerHasLiked ? "DELETE" : "POST";
			const res = await apiFetch(`/api/feed/posts/${encodeURIComponent(post.id)}/like`, { method });
			onPostUpdated({
				...post,
				likeCount: res.likeCount,
				viewerHasLiked: res.viewerHasLiked
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not update reaction",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setLiking(false);
		}
	};
	const handleSavePostEdit = async (e) => {
		e.preventDefault();
		const check = validatePostCaption(editCaption);
		if (!check.valid) {
			pushToast({
				tone: "error",
				title: "Invalid caption",
				description: check.error
			});
			return;
		}
		setSavingPost(true);
		try {
			onPostUpdated((await apiFetch(`/api/feed/posts/${encodeURIComponent(post.id)}`, {
				method: "PATCH",
				body: JSON.stringify({
					caption: check.value,
					audience: editAudience
				})
			})).post);
			setEditingPost(false);
			pushToast({
				tone: "success",
				title: "Post updated"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not update post",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setSavingPost(false);
		}
	};
	const handleDeletePost = async () => {
		setDeletingPost(true);
		try {
			await apiFetch(`/api/feed/posts/${encodeURIComponent(post.id)}`, { method: "DELETE" });
			setConfirmDeleteOpen(false);
			onPostDeleted(post.id);
			pushToast({
				tone: "info",
				title: "Post removed from feed"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not delete post",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setDeletingPost(false);
		}
	};
	const handleCreateComment = async (e) => {
		e.preventDefault();
		setCommentError("");
		const check = validateCommentBody(commentDraft);
		if (!check.valid) {
			setCommentError(check.error ?? "Write a comment first.");
			return;
		}
		setPostingComment(true);
		try {
			const res = await apiFetch(`/api/feed/posts/${encodeURIComponent(post.id)}/comments`, {
				method: "POST",
				body: JSON.stringify({
					bodyText: check.value,
					...replyToComment ? { parentCommentId: replyToComment.id } : {}
				})
			});
			setComments((prev) => deduplicateOrderedItems(prev, [res.comment]));
			setCommentsLoaded(true);
			setCommentDraft("");
			setReplyToComment(null);
			onPostUpdated({
				...post,
				commentCount: res.commentCount
			});
		} catch (err) {
			setCommentError(err instanceof Error ? err.message : "Unable to post comment.");
		} finally {
			setPostingComment(false);
		}
	};
	const handleSaveCommentEdit = async (commentId) => {
		const check = validateCommentBody(editingCommentBody);
		if (!check.valid) {
			setCommentError(check.error ?? "Invalid comment.");
			return;
		}
		setSavingCommentEdit(true);
		try {
			const res = await apiFetch(`/api/feed/comments/${encodeURIComponent(commentId)}`, {
				method: "PATCH",
				body: JSON.stringify({ bodyText: check.value })
			});
			setComments((prev) => prev.map((c) => c.id === commentId ? res.comment : c));
			setEditingCommentId(null);
			setEditingCommentBody("");
		} catch (err) {
			setCommentError(err instanceof Error ? err.message : "Unable to update comment.");
		} finally {
			setSavingCommentEdit(false);
		}
	};
	const handleDeleteComment = async (commentId) => {
		setDeletingCommentId(commentId);
		try {
			const res = await apiFetch(`/api/feed/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
			setComments((prev) => prev.filter((c) => c.id !== commentId));
			onPostUpdated({
				...post,
				commentCount: res.commentCount
			});
			pushToast({
				tone: "info",
				title: "Comment deleted"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not delete comment",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setDeletingCommentId(null);
		}
	};
	const initials = (post.author.displayName || post.author.username || "?").slice(0, 1).toUpperCase();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		id: `feed-post-${post.id}`,
		className: highlighted ? "ring-2 ring-shutter/40 rounded-2xl transition-shadow" : void 0,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
			padding: "none",
			className: "overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "px-4 sm:px-5 pt-4 pb-3 flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => navigate(post.isOwnPost ? "/profile" : `/u/${post.author.username}`),
							"aria-label": `Open ${post.author.displayName}'s profile`,
							className: "w-10 h-10 rounded-full overflow-hidden bg-subtle border border-hairline shrink-0 flex items-center justify-center font-display font-semibold text-sm text-ink cursor-pointer",
							children: post.author.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: post.author.avatarUrl,
								alt: post.author.displayName,
								className: "w-full h-full object-cover"
							}) : initials
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => navigate(post.isOwnPost ? "/profile" : `/u/${post.author.username}`),
									className: "text-sm font-semibold text-ink hover:underline truncate cursor-pointer",
									children: post.author.displayName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono text-muted truncate",
									children: ["@", post.author.username]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-x-1.5 text-xs text-muted mt-0.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
										dateTime: post.createdAt,
										className: "tabular-nums",
										children: formatRelativeTime(post.createdAt)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AudienceIcon, { audience: post.audience }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: FEED_AUDIENCE_LABELS[post.audience] })]
									})
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": `More actions for post by @${post.author.username}`,
							"aria-expanded": menuOpen,
							onClick: () => setMenuOpen((prev) => !prev),
							className: "w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}), menuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute right-0 mt-1 w-44 rounded-xl border border-hairline bg-surface shadow-lg py-1 z-20",
							children: post.isOwnPost ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setMenuOpen(false);
									setEditCaption(post.caption);
									setEditAudience(post.audience);
									setEditingPost(true);
								},
								className: "w-full px-3 py-2 text-left text-xs font-medium text-ink hover:bg-subtle flex items-center gap-2 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, {
									className: "w-3.5 h-3.5 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit caption & audience" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setMenuOpen(false);
									setConfirmDeleteOpen(true);
								},
								className: "w-full px-3 py-2 text-left text-xs font-medium text-danger hover:bg-danger-tint/40 flex items-center gap-2 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete post" })]
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setMenuOpen(false);
									setReportTarget({
										username: post.author.username,
										displayName: post.author.displayName,
										targetType: "feed_post",
										postId: post.id,
										commentId: null,
										authorUserId: post.author.userId
									});
								},
								className: "w-full px-3 py-2 text-left text-xs font-medium text-danger hover:bg-danger-tint/40 flex items-center gap-2 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Report post" })]
							})
						}) : null]
					})]
				}),
				confirmDeleteOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-4 sm:mx-5 mb-3 p-3 rounded-xl border border-danger/30 bg-danger-tint/25 flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-ink",
						children: "Remove this post from the feed? Your original photo stays safely in your Private Gallery."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							disabled: deletingPost,
							onClick: () => setConfirmDeleteOpen(false),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "destructive",
							loading: deletingPost,
							onClick: () => void handleDeletePost(),
							children: "Delete Post"
						})]
					})]
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-subtle/60 border-y border-hairline flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
						assetId: post.primaryAssetId,
						alt: post.caption || `Photobooth strip by @${post.author.username}`,
						className: "w-full max-h-[560px] object-contain"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 sm:px-5 py-4 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-mono text-muted",
							children: metaParts.join(" · ")
						}),
						editingPost ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSavePostEdit,
							className: "space-y-3 pt-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
									label: "Edit caption",
									value: editCaption,
									onChange: (e) => setEditCaption(e.target.value),
									maxLength: 500,
									rows: 2,
									disabled: savingPost
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
									label: "Audience",
									value: editAudience,
									disabled: savingPost,
									onChange: (e) => setEditAudience(e.target.value),
									options: [
										{
											value: "connections_only",
											label: "Connections only"
										},
										...!isHiddenProfile ? [{
											value: "everyone",
											label: "Everyone (eligible members)"
										}] : [],
										{
											value: "only_me",
											label: "Only me (private)"
										}
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-end gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										disabled: savingPost,
										onClick: () => setEditingPost(false),
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										type: "submit",
										variant: "primary",
										loading: savingPost,
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
										children: "Save Changes"
									})]
								})
							]
						}) : post.caption ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-ink leading-relaxed whitespace-pre-wrap break-words",
							children: post.caption
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-2 border-t border-hairline flex items-center justify-between gap-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: liking,
									"aria-pressed": post.viewerHasLiked,
									"aria-label": post.viewerHasLiked ? `Unlike post by @${post.author.username}` : `Like post by @${post.author.username}`,
									onClick: () => void handleToggleLike(),
									className: ["inline-flex items-center gap-1.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60", post.viewerHasLiked ? "text-shutter" : "text-ink-secondary hover:text-ink"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, {
										className: ["w-4 h-4", post.viewerHasLiked ? "fill-shutter" : ""].join(" "),
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "tabular-nums",
										children: post.likeCount
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-expanded": commentsOpen,
									"aria-label": `Comments on post by @${post.author.username} (${post.commentCount})`,
									onClick: handleToggleComments,
									className: "inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink transition-colors cursor-pointer",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums",
											children: post.commentCount
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-muted hidden sm:inline",
											children: post.commentCount === 1 ? "Comment" : "Comments"
										})
									]
								})]
							})
						}),
						commentsOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"aria-label": `Comments for post by @${post.author.username}`,
							className: "pt-3 border-t border-hairline space-y-3",
							children: [
								commentError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-danger",
									role: "alert",
									children: commentError
								}) : null,
								commentsLoading && !commentsLoaded ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-4 flex items-center gap-2 text-xs text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
										className: "w-3.5 h-3.5 animate-spin",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading comments..." })]
								}) : comments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted py-1",
									children: "No comments yet. Start the conversation below."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "space-y-3",
									children: comments.map((comment) => {
										const isEditingThis = editingCommentId === comment.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: ["text-sm space-y-1", comment.parentCommentId ? "pl-4 border-l border-hairline" : ""].join(" "),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-baseline justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-baseline gap-x-1.5 min-w-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => navigate(comment.isOwnComment ? "/profile" : `/u/${comment.author.username}`),
															className: "text-xs font-semibold text-ink hover:underline cursor-pointer",
															children: comment.author.displayName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-[11px] font-mono text-muted",
															children: ["@", comment.author.username]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[11px] text-muted",
															"aria-hidden": "true",
															children: "·"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
															dateTime: comment.createdAt,
															className: "text-[11px] text-muted tabular-nums",
															children: formatRelativeTime(comment.createdAt)
														}),
														comment.editedAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[11px] text-muted",
															children: "· Edited"
														}) : null
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 shrink-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															"aria-label": `Reply to @${comment.author.username}`,
															onClick: () => setReplyToComment(comment),
															className: "text-[11px] text-muted hover:text-ink inline-flex items-center gap-0.5 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reply, {
																className: "w-3 h-3",
																"aria-hidden": "true"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reply" })]
														}),
														comment.canEdit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": "Edit comment",
															onClick: () => {
																setEditingCommentId(comment.id);
																setEditingCommentBody(comment.bodyText);
															},
															className: "text-[11px] text-muted hover:text-ink cursor-pointer",
															children: "Edit"
														}) : null,
														comment.canDelete ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: deletingCommentId === comment.id,
															"aria-label": "Delete comment",
															onClick: () => void handleDeleteComment(comment.id),
															className: "text-[11px] text-muted hover:text-danger cursor-pointer disabled:opacity-50",
															children: "Delete"
														}) : null,
														!comment.isOwnComment ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															"aria-label": `Report comment by @${comment.author.username}`,
															onClick: () => setReportTarget({
																username: comment.author.username,
																displayName: comment.author.displayName,
																targetType: "post_comment",
																postId: post.id,
																commentId: comment.id,
																authorUserId: comment.author.userId
															}),
															className: "text-[11px] text-muted hover:text-danger cursor-pointer",
															children: "Report"
														}) : null
													]
												})]
											}), isEditingThis ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2 pt-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
													label: "Edit comment",
													value: editingCommentBody,
													onChange: (e) => setEditingCommentBody(e.target.value),
													maxLength: 500,
													rows: 2,
													disabled: savingCommentEdit
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex justify-end gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														size: "sm",
														variant: "ghost",
														disabled: savingCommentEdit,
														onClick: () => setEditingCommentId(null),
														children: "Cancel"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														size: "sm",
														variant: "primary",
														loading: savingCommentEdit,
														onClick: () => void handleSaveCommentEdit(comment.id),
														children: "Save"
													})]
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm text-ink-secondary whitespace-pre-wrap break-words leading-relaxed",
												children: comment.bodyText
											})]
										}, comment.id);
									})
								}),
								commentsHasMore && commentsCursor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									loading: commentsLoading,
									onClick: () => void loadComments(commentsCursor),
									children: "Load more comments"
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleCreateComment,
									className: "space-y-2 pt-1",
									children: [replyToComment ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 text-xs text-muted bg-subtle px-3 py-1.5 rounded-lg",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Replying to ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-ink",
											children: ["@", replyToComment.author.username]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Cancel reply",
											onClick: () => setReplyToComment(null),
											className: "text-muted hover:text-ink cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
												className: "w-3.5 h-3.5",
												"aria-hidden": "true"
											})
										})]
									}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-end gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex-1 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: `comment-input-${post.id}`,
												className: "sr-only",
												children: "Write a comment"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												id: `comment-input-${post.id}`,
												value: commentDraft,
												onChange: (e) => setCommentDraft(e.target.value),
												placeholder: "Write a plain-text comment...",
												maxLength: 500,
												rows: 1,
												disabled: postingComment,
												className: "w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter resize-none"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "submit",
											size: "sm",
											variant: "primary",
											loading: postingComment,
											disabled: !commentDraft.trim(),
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-3.5 h-3.5" }),
											children: "Post"
										})]
									})]
								})
							]
						}) : null
					]
				})
			]
		}), reportTarget ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
			open: Boolean(reportTarget),
			targetUsername: reportTarget.username,
			targetDisplayName: reportTarget.displayName,
			targetType: reportTarget.targetType,
			postId: reportTarget.postId,
			commentId: reportTarget.commentId,
			onClose: () => setReportTarget(null),
			onSubmitted: (blocked) => {
				if (blocked && reportTarget.targetType === "feed_post") onAuthorBlocked?.(reportTarget.authorUserId);
				else if (blocked && reportTarget.commentId) setComments((prev) => prev.filter((c) => c.author.userId !== reportTarget.authorUserId));
			}
		}) : null]
	});
}
// src/components/feed/FeedComposerModal.tsx
function FeedComposerModal({ open, initialPhotoId = null, onClose, onPostCreated }) {
	const { apiFetch, accountBundle } = useAuth();
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const [galleryPhotos, setGalleryPhotos] = (0, import_react.useState)([]);
	const [loadingPhotos, setLoadingPhotos] = (0, import_react.useState)(false);
	const [loadError, setLoadError] = (0, import_react.useState)("");
	const [selectedPhotoId, setSelectedPhotoId] = (0, import_react.useState)(initialPhotoId);
	const [caption, setCaption] = (0, import_react.useState)("");
	const [audience, setAudience] = (0, import_react.useState)("connections_only");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [submitError, setSubmitError] = (0, import_react.useState)("");
	const isHiddenProfile = accountBundle?.privacy.profileVisibility === "hidden";
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setSubmitError("");
		setLoadError("");
		setCaption("");
		setAudience("connections_only");
		setSelectedPhotoId(initialPhotoId ?? null);
		let active = true;
		setLoadingPhotos(true);
		apiFetch("/api/photos?limit=30").then((res) => {
			if (!active) return;
			const activeItems = (res.items ?? []).filter((item) => item.moderationStatus !== "restricted");
			setGalleryPhotos(activeItems);
			setSelectedPhotoId((prev) => {
				if (prev && activeItems.some((item) => item.id === prev)) return prev;
				return activeItems[0]?.id ?? null;
			});
		}).catch((err) => {
			if (!active) return;
			setLoadError(err instanceof Error ? err.message : "Unable to load your private gallery.");
		}).finally(() => {
			if (active) setLoadingPhotos(false);
		});
		return () => {
			active = false;
		};
	}, [
		open,
		initialPhotoId,
		apiFetch
	]);
	const handleSubmit = async (e) => {
		e.preventDefault();
		setSubmitError("");
		if (!selectedPhotoId) {
			setSubmitError("Choose a saved photobooth memory from your gallery first.");
			return;
		}
		const captionCheck = validatePostCaption(caption);
		if (!captionCheck.valid) {
			setSubmitError(captionCheck.error ?? "Caption must be plain text.");
			return;
		}
		setSubmitting(true);
		try {
			const res = await apiFetch("/api/feed/posts", {
				method: "POST",
				body: JSON.stringify({
					photoId: selectedPhotoId,
					caption: captionCheck.value,
					audience
				})
			});
			pushToast({
				tone: "success",
				title: "Shared to Activity Feed",
				description: audience === "only_me" ? "Saved privately to your personal feed." : audience === "everyone" ? "Visible to eligible members across DuetBooth." : "Visible to your mutual connections."
			});
			onPostCreated(res.post);
			onClose();
		} catch (err) {
			setSubmitError(err instanceof Error ? err.message : "Unable to publish post right now.");
		} finally {
			setSubmitting(false);
		}
	};
	const selectedPhoto = galleryPhotos.find((p) => p.id === selectedPhotoId) ?? null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: () => {
			if (!submitting) onClose();
		},
		title: "Share a Photobooth Memory",
		description: "Choose a saved photo or strip from your Private Gallery. Captures are never auto-posted.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-5",
			children: [
				loadError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Gallery unavailable",
					children: loadError
				}) : loadingPhotos ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-10 flex items-center justify-center gap-2 text-sm text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
						className: "w-4 h-4 animate-spin",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading your saved photobooth memories..." })]
				}) : galleryPhotos.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-8 px-4 text-center border border-hairline rounded-xl bg-subtle/50 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-10 rounded-full bg-surface border border-hairline flex items-center justify-center mx-auto text-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-base font-semibold text-ink",
								children: "No saved memories yet"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted max-w-sm mx-auto",
								children: "Take a photo strip in the Photobooth and save it to your gallery before sharing it to the feed."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-center gap-2 pt-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								size: "sm",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
								onClick: () => {
									onClose();
									navigate("/booth/live");
								},
								children: "Open Photobooth"
							})
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-sm font-medium text-ink",
									children: "Select from Private Gallery"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono text-muted tabular-nums",
									children: [galleryPhotos.length, " saved"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1",
								children: galleryPhotos.map((item) => {
									const isSelected = item.id === selectedPhotoId;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSelectedPhotoId(item.id),
										"aria-label": `Select photo ${item.title || "Untitled memory"}`,
										"aria-pressed": isSelected,
										className: ["relative aspect-[4/5] rounded-lg overflow-hidden border transition-all cursor-pointer bg-subtle text-left", isSelected ? "border-shutter ring-2 ring-shutter/35" : "border-hairline hover:border-hairline-strong"].join(" "),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
												assetId: item.thumbnailAssetId || item.primaryAsset.id,
												alt: item.title || "Saved photobooth strip",
												className: "w-full h-full object-cover"
											}),
											isSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-shutter text-white flex items-center justify-center shadow-sm",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
													className: "w-3 h-3",
													"aria-hidden": "true"
												})
											}) : null,
											item.captureMode === "dual" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-canvas/85 text-[10px] font-mono text-ink",
												children: "Dual"
											}) : null
										]
									}, item.id);
								})
							}),
							selectedPhoto?.captureMode === "dual" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: "Dual-capture memories require approved co-participant consent before they can be shared."
							}) : null
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						label: "Caption (optional)",
						placeholder: "Add a short note about this strip or studio session...",
						value: caption,
						onChange: (e) => setCaption(e.target.value),
						maxLength: 500,
						rows: 3,
						disabled: submitting,
						helperText: `${caption.trim().length} / 500 characters · Plain text only`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
							className: "text-sm font-medium text-ink",
							children: "Who can see this post"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
							children: [
								{
									id: "connections_only",
									label: "Connections",
									desc: "Mutual connections only",
									icon: Users,
									disabled: false
								},
								{
									id: "everyone",
									label: "Everyone",
									desc: isHiddenProfile ? "Unavailable while profile is Hidden" : "Eligible members",
									icon: Globe,
									disabled: isHiddenProfile
								},
								{
									id: "only_me",
									label: "Only me",
									desc: "Private journal post",
									icon: Lock,
									disabled: false
								}
							].map((opt) => {
								const Icon = opt.icon;
								const active = audience === opt.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: opt.disabled || submitting,
									"aria-pressed": active,
									onClick: () => setAudience(opt.id),
									className: ["text-left p-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed space-y-1", active ? "bg-subtle border-shutter ring-1 ring-shutter/30" : "bg-canvas border-hairline hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 text-sm font-medium text-ink",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
											className: "w-3.5 h-3.5 text-shutter",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted leading-snug",
										children: opt.desc
									})]
								}, opt.id);
							})
						})]
					})
				] }),
				submitError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Could not publish post",
					children: submitError
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2 border-t border-hairline",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						disabled: submitting,
						onClick: onClose,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "primary",
						loading: submitting,
						disabled: loadingPhotos || !selectedPhotoId,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }),
						children: "Publish Post"
					})]
				})
			]
		})
	});
}
// src/components/feed/FeedNotificationsPanel.tsx
function NotificationIcon({ type }) {
	switch (type) {
		case "post_liked": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, {
			className: "w-4 h-4 text-shutter",
			"aria-hidden": "true"
		});
		case "post_commented":
		case "comment_replied": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
			className: "w-4 h-4 text-cobalt",
			"aria-hidden": "true"
		});
		case "connection_activity": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
			className: "w-4 h-4 text-ink-secondary",
			"aria-hidden": "true"
		});
	}
}
function FeedNotificationsPanel({ open, onClose, onSelectPost, onUnreadCountChanged }) {
	const { apiFetch } = useAuth();
	const [items, setItems] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [cursor, setCursor] = (0, import_react.useState)(null);
	const [hasMore, setHasMore] = (0, import_react.useState)(false);
	const [markingAll, setMarkingAll] = (0, import_react.useState)(false);
	const loadNotifications = (0, import_react.useCallback)(async (nextCursor) => {
		setLoading(true);
		try {
			const qs = new URLSearchParams({ limit: "25" });
			if (nextCursor) qs.set("cursor", nextCursor);
			const res = await apiFetch(`/api/notifications?${qs.toString()}`);
			setItems((prev) => nextCursor ? deduplicateOrderedItems(prev, res.notifications) : res.notifications);
			setCursor(res.nextCursor);
			setHasMore(res.hasMore);
			onUnreadCountChanged?.(res.unreadCount);
		} catch {} finally {
			setLoading(false);
		}
	}, [apiFetch, onUnreadCountChanged]);
	(0, import_react.useEffect)(() => {
		if (open) loadNotifications(null);
	}, [open, loadNotifications]);
	const handleMarkAllRead = async () => {
		setMarkingAll(true);
		try {
			const res = await apiFetch("/api/notifications/read", {
				method: "POST",
				body: JSON.stringify({})
			});
			setItems((prev) => prev.map((n) => ({
				...n,
				isRead: true
			})));
			onUnreadCountChanged?.(res.unreadCount);
		} finally {
			setMarkingAll(false);
		}
	};
	const handleClickItem = async (item) => {
		if (!item.isRead) try {
			const res = await apiFetch("/api/notifications/read", {
				method: "POST",
				body: JSON.stringify({ notificationIds: [item.id] })
			});
			setItems((prev) => prev.map((n) => n.id === item.id ? {
				...n,
				isRead: true
			} : n));
			onUnreadCountChanged?.(res.unreadCount);
		} catch {}
		if (item.postId && onSelectPost) {
			onSelectPost(item.postId);
			onClose();
		}
	};
	const unreadInList = items.filter((n) => !n.isRead).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Activity Notifications",
		description: "Likes, comments, replies, and updates from your connections.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				items.length > 0 && unreadInList > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						loading: markingAll,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "w-4 h-4" }),
						onClick: () => void handleMarkAllRead(),
						children: "Mark all read"
					})
				}) : null,
				loading && items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-10 flex items-center justify-center gap-2 text-sm text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
						className: "w-4 h-4 animate-spin",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading activity notifications..." })]
				}) : items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, {
						className: "w-5 h-5",
						"aria-hidden": "true"
					}),
					kicker: "All Caught Up",
					title: "No activity notifications yet",
					description: "When connections like or comment on your photobooth posts, updates will appear here."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "divide-y divide-hairline border border-hairline rounded-xl overflow-hidden max-h-[420px] overflow-y-auto",
					children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void handleClickItem(item),
						className: ["w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer", item.isRead ? "bg-canvas hover:bg-subtle/60" : "bg-subtle hover:bg-subtle/80"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-8 h-8 rounded-full bg-surface border border-hairline flex items-center justify-center shrink-0 mt-0.5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationIcon, { type: item.notificationType })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1 space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: ["text-sm leading-snug", item.isRead ? "text-ink-secondary" : "text-ink font-medium"].join(" "),
								children: item.summaryText
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-mono text-muted",
								children: [
									"@",
									item.actor.username,
									" · ",
									formatRelativeTime(item.createdAt)
								]
							})]
						})]
					}) }, item.id))
				}),
				hasMore && cursor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						loading,
						onClick: () => void loadNotifications(cursor),
						children: "Load older notifications"
					})
				}) : null
			]
		})
	});
}
// src/pages/FeedPage.tsx
function FeedPage() {
	const { apiFetch } = useAuth();
	const { navigate, route } = useRouter();
	const { subscribe } = useSignaling();
	const { pushToast } = useToast();
	const [filter, setFilter] = (0, import_react.useState)("all");
	const [posts, setPosts] = (0, import_react.useState)([]);
	const [recentActivity, setRecentActivity] = (0, import_react.useState)([]);
	const [unreadCount, setUnreadCount] = (0, import_react.useState)(0);
	const [nextCursor, setNextCursor] = (0, import_react.useState)(null);
	const [hasMore, setHasMore] = (0, import_react.useState)(false);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [loadingMore, setLoadingMore] = (0, import_react.useState)(false);
	const [refreshing, setRefreshing] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [composerOpen, setComposerOpen] = (0, import_react.useState)(false);
	const [composerPhotoId, setComposerPhotoId] = (0, import_react.useState)(null);
	const [notificationsOpen, setNotificationsOpen] = (0, import_react.useState)(false);
	const [highlightedPostId, setHighlightedPostId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const composeId = route.searchParams.get("composePhotoId");
		if (composeId) {
			setComposerPhotoId(composeId);
			setComposerOpen(true);
		}
		const targetPost = route.searchParams.get("post");
		if (targetPost) setHighlightedPostId(targetPost);
	}, [route.searchParams]);
	const fetchFeed = (0, import_react.useCallback)(async (opts) => {
		if (opts.mode === "initial") setLoading(true);
		else if (opts.mode === "refresh") setRefreshing(true);
		else setLoadingMore(true);
		setError("");
		try {
			const qs = new URLSearchParams({
				filter: opts.activeFilter,
				limit: "15"
			});
			if (opts.cursor) qs.set("cursor", opts.cursor);
			const res = await apiFetch(`/api/feed?${qs.toString()}`);
			if (opts.mode === "more") setPosts((prev) => deduplicateOrderedItems(prev, res.posts));
			else {
				setPosts(res.posts);
				setRecentActivity(res.recentActivity ?? []);
			}
			setNextCursor(res.nextCursor);
			setHasMore(res.hasMore);
			setUnreadCount(res.unreadNotificationCount ?? 0);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load your activity feed.");
		} finally {
			setLoading(false);
			setRefreshing(false);
			setLoadingMore(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		fetchFeed({
			activeFilter: filter,
			cursor: null,
			mode: "initial"
		});
	}, [filter, fetchFeed]);
	(0, import_react.useEffect)(() => {
		return subscribe((event) => {
			if (event.type === "feed:notification") {
				setUnreadCount(event.unreadCount);
				pushToast({
					tone: "info",
					title: "New feed activity",
					description: event.notification.summaryText
				});
			} else if (event.type === "feed:unread_updated") setUnreadCount(event.unreadCount);
		});
	}, [subscribe, pushToast]);
	const handleJumpToPost = (0, import_react.useCallback)(async (postId) => {
		setHighlightedPostId(postId);
		if (posts.find((p) => p.id === postId)) {
			document.getElementById(`feed-post-${postId}`)?.scrollIntoView({
				behavior: "smooth",
				block: "center"
			});
			return;
		}
		try {
			const res = await apiFetch(`/api/feed/posts/${encodeURIComponent(postId)}`);
			setPosts((prev) => deduplicateOrderedItems([res.post], prev));
			setTimeout(() => {
				document.getElementById(`feed-post-${postId}`)?.scrollIntoView({
					behavior: "smooth",
					block: "center"
				});
			}, 60);
		} catch {
			pushToast({
				tone: "info",
				title: "Post unavailable",
				description: "That post may have been removed or its audience changed."
			});
		}
	}, [
		apiFetch,
		posts,
		pushToast
	]);
	const handlePostCreated = (newPost) => {
		setComposerPhotoId(null);
		if (filter === "connections") setFilter("all");
		else setPosts((prev) => deduplicateOrderedItems([newPost], prev));
	};
	const handlePostUpdated = (updated) => {
		setPosts((prev) => prev.map((p) => p.id === updated.id ? updated : p));
	};
	const handlePostDeleted = (postId) => {
		setPosts((prev) => prev.filter((p) => p.id !== postId));
	};
	const handleAuthorBlocked = (authorUserId) => {
		setPosts((prev) => prev.filter((p) => p.author.userId !== authorUserId));
		setRecentActivity((prev) => prev.filter((a) => a.actor.userId !== authorUserId));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				kicker: "Social Feed · Privacy-First",
				title: "Activity Feed",
				description: "Photobooth moments explicitly shared by you and your connections.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-4 h-4" }),
							onClick: () => setNotificationsOpen(true),
							children: unreadCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "tabular-nums",
								children: [
									"Notifications (",
									unreadCount,
									")"
								]
							}) : "Notifications"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							loading: refreshing,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
							onClick: () => void fetchFeed({
								activeFilter: filter,
								cursor: null,
								mode: "refresh"
							}),
							children: "Refresh"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "primary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }),
							onClick: () => {
								setComposerPhotoId(null);
								setComposerOpen(true);
							},
							children: "Share a Memory"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tabs, {
					ariaLabel: "Filter activity feed",
					activeId: filter,
					onChange: setFilter,
					items: [
						{
							id: "all",
							label: "All"
						},
						{
							id: "connections",
							label: "Connections"
						},
						{
							id: "mine",
							label: "My Posts"
						}
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted",
					children: "Saved captures stay private unless you explicitly post them."
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load feed",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lg:col-span-8 space-y-5 min-w-0",
					children: loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-5",
						"aria-busy": "true",
						"aria-label": "Loading activity feed",
						children: [0, 1].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
							padding: "md",
							className: "space-y-4 animate-pulse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-10 h-10 rounded-full bg-subtle" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-36 bg-subtle rounded" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-24 bg-subtle rounded" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-72 rounded-xl bg-subtle" })]
						}, idx))
					}) : posts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: filter === "connections" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
							className: "w-5 h-5",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, {
							className: "w-5 h-5",
							"aria-hidden": "true"
						}),
						kicker: filter === "mine" ? "Your Feed" : filter === "connections" ? "Connections" : "Fresh Feed",
						title: filter === "mine" ? "You have not shared any posts yet" : filter === "connections" ? "No connection posts yet" : "Your activity feed is quiet",
						description: filter === "connections" ? "When mutual connections publish a photobooth memory, their posts will appear here." : "Pick a saved strip from your gallery to share with connections, or open the Photobooth to take a new one.",
						action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap justify-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								size: "sm",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }),
								onClick: () => {
									setComposerPhotoId(null);
									setComposerOpen(true);
								},
								children: "Share a Memory"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
								onClick: () => navigate("/booth/live"),
								children: "Open Photobooth"
							})]
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-5",
						children: posts.map((post) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedPostCard, {
							post,
							highlighted: highlightedPostId === post.id,
							onPostUpdated: handlePostUpdated,
							onPostDeleted: handlePostDeleted,
							onAuthorBlocked: handleAuthorBlocked
						}, post.id))
					}), hasMore && nextCursor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-center pt-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							loading: loadingMore,
							onClick: () => void fetchFeed({
								activeFilter: filter,
								cursor: nextCursor,
								mode: "more"
							}),
							children: loadingMore ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
								className: "w-4 h-4 animate-spin",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading more..." })] }) : "Load more posts"
						})
					}) : null] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "lg:col-span-4 space-y-5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
									className: "w-4 h-4 text-shutter",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base font-semibold text-ink",
									children: "Connection Activity"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-mono text-muted",
								children: "Recent"
							})]
						}), recentActivity.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted leading-relaxed",
							children: "Recent updates from your mutual connections—such as new photobooth posts or refreshed profile looks—will appear here when they enable activity sharing."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "divide-y divide-hairline",
							children: recentActivity.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
								className: "py-2.5 first:pt-0 last:pb-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-ink leading-snug",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => navigate(`/u/${item.actor.username}`),
												className: "font-semibold hover:underline cursor-pointer",
												children: item.actor.displayName
											}),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-ink-secondary",
												children: item.summaryText
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 text-[11px] font-mono text-muted",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"@",
											item.actor.username,
											" · ",
											formatRelativeTime(item.createdAt)
										] }), item.postId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => void handleJumpToPost(item.postId),
											className: "text-shutter hover:underline font-sans font-medium cursor-pointer",
											children: "View"
										}) : null]
									})]
								})
							}, item.id))
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base font-semibold text-ink",
									children: "Feed Privacy & Controls"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted leading-relaxed",
								children: "Every photobooth photo uses private authenticated delivery. Dual captures require approved co-participant consent before they can be posted."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									onClick: () => navigate("/settings/privacy"),
									children: "Privacy Center"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									onClick: () => navigate("/gallery"),
									children: "My Gallery"
								})]
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedComposerModal, {
				open: composerOpen,
				initialPhotoId: composerPhotoId,
				onClose: () => {
					setComposerOpen(false);
					setComposerPhotoId(null);
				},
				onPostCreated: handlePostCreated
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedNotificationsPanel, {
				open: notificationsOpen,
				onClose: () => setNotificationsOpen(false),
				onSelectPost: (postId) => void handleJumpToPost(postId),
				onUnreadCountChanged: setUnreadCount
			})
		]
	});
}
export { FeedPage };

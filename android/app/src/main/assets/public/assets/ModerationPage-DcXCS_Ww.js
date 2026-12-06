import { At as Gavel, Bt as Eye, F as ShieldAlert, G as RefreshCw, Jt as Clock, Rt as FileText, St as Image, Zt as CircleCheck, a as Video, et as Newspaper, f as UserCheck, g as TriangleAlert, j as Shield, mt as LoaderCircle, ot as MessageSquare, pt as Lock, vn as require_react } from "./vendor-icons-BkaLwKQl.js";
import { t as PageHeader } from "./PageHeader-DfzOc4B5.js";
import { t as Surface } from "./Surface-CyGDDIwZ.js";
import { B as Modal, F as Alert, G as CONSEQUENTIAL_MODERATION_ACTIONS, J as REPORT_TARGET_TYPE_LABELS, K as MODERATION_ACTION_LABELS, L as Input, Q as VALID_REPORT_TARGET_TYPES, R as Textarea, V as Button, W as useToast, X as VALID_MODERATION_ACTION_TYPES, Z as VALID_REPORT_STATUSES, at as useAuth, et as REPORT_CATEGORY_LABELS, q as REPORT_STATUS_LABELS, t as EmptyState, tt as VALID_REPORT_CATEGORIES, z as Select } from "./index-1IvEd3t8.js";
import { t as Tabs } from "./Tabs-DvPZCZpo.js";
import { r as resolveApiUrl } from "./runtime-config-CkkcPJBG.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
// src/pages/ModerationPage.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function formatTimestamp(iso) {
	if (!iso) return "—";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleString(void 0, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function statusChipClasses(status) {
	switch (status) {
		case "open": return "bg-danger-tint text-danger";
		case "reviewing":
		case "needs_more_review": return "bg-warning-tint text-warning";
		case "resolved": return "bg-consent-tint text-consent";
		case "dismissed": return "bg-subtle text-muted";
	}
}
function accountStatusClasses(status) {
	switch (status) {
		case "active": return "bg-consent-tint text-consent";
		case "restricted": return "bg-warning-tint text-warning";
		case "suspended":
		case "disabled":
		case "deleted": return "bg-danger-tint text-danger";
	}
}
function ModerationPage() {
	const { firebaseUser, accountBundle, apiFetch } = useAuth();
	const { pushToast } = useToast();
	const actorRole = accountBundle?.account.role ?? "member";
	const isAdmin = actorRole === "admin";
	const [activeTab, setActiveTab] = (0, import_react.useState)("queue");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("all");
	const [targetTypeFilter, setTargetTypeFilter] = (0, import_react.useState)("all");
	const [queueItems, setQueueItems] = (0, import_react.useState)([]);
	const [countsByStatus, setCountsByStatus] = (0, import_react.useState)({
		open: 0,
		reviewing: 0,
		needs_more_review: 0,
		resolved: 0,
		dismissed: 0
	});
	const [queueLoading, setQueueLoading] = (0, import_react.useState)(true);
	const [queueError, setQueueError] = (0, import_react.useState)("");
	const [selectedReportId, setSelectedReportId] = (0, import_react.useState)(null);
	const [detail, setDetail] = (0, import_react.useState)(null);
	const [detailLoading, setDetailLoading] = (0, import_react.useState)(false);
	const [detailError, setDetailError] = (0, import_react.useState)("");
	const [mediaPreviewUrl, setMediaPreviewUrl] = (0, import_react.useState)(null);
	const [mediaPreviewLoading, setMediaPreviewLoading] = (0, import_react.useState)(false);
	const [mediaPreviewError, setMediaPreviewError] = (0, import_react.useState)("");
	const [actionType, setActionType] = (0, import_react.useState)("mark_reviewed");
	const [durationHours, setDurationHours] = (0, import_react.useState)("24");
	const [reason, setReason] = (0, import_react.useState)("");
	const [resolutionNotes, setResolutionNotes] = (0, import_react.useState)("");
	const [confirmModalOpen, setConfirmModalOpen] = (0, import_react.useState)(false);
	const [actionSubmitting, setActionSubmitting] = (0, import_react.useState)(false);
	const [actionError, setActionError] = (0, import_react.useState)("");
	const [auditEvents, setAuditEvents] = (0, import_react.useState)([]);
	const [auditEventTypeFilter, setAuditEventTypeFilter] = (0, import_react.useState)("all");
	const [auditLoading, setAuditLoading] = (0, import_react.useState)(false);
	const [auditError, setAuditError] = (0, import_react.useState)("");
	const availableActions = (0, import_react.useMemo)(() => {
		return VALID_MODERATION_ACTION_TYPES.filter((type) => {
			if (type === "disable_account" && !isAdmin) return false;
			if ((type === "restrict_media" || type === "restore_media") && !detail?.mediaEvidence) return false;
			if (type === "revoke_share" && !detail?.shareEvidence && !detail?.mediaEvidence) return false;
			if ((type === "restrict_post" || type === "restore_post") && !detail?.postEvidence) return false;
			if ((type === "restrict_comment" || type === "restore_comment") && !detail?.commentEvidence) return false;
			return true;
		});
	}, [
		isAdmin,
		detail?.mediaEvidence,
		detail?.shareEvidence,
		detail?.postEvidence,
		detail?.commentEvidence
	]);
	(0, import_react.useEffect)(() => {
		if (!availableActions.includes(actionType)) setActionType("mark_reviewed");
	}, [availableActions, actionType]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
		};
	}, [mediaPreviewUrl]);
	const loadQueue = (0, import_react.useCallback)(async () => {
		setQueueLoading(true);
		setQueueError("");
		try {
			const qs = new URLSearchParams();
			if (statusFilter !== "all") qs.set("status", statusFilter);
			if (categoryFilter !== "all") qs.set("category", categoryFilter);
			if (targetTypeFilter !== "all") qs.set("targetType", targetTypeFilter);
			const query = qs.toString() ? `?${qs.toString()}` : "";
			const res = await apiFetch(`/api/moderation/reports${query}`);
			setQueueItems(res.items);
			setCountsByStatus(res.countsByStatus);
			setSelectedReportId((prev) => {
				if (prev && res.items.some((item) => item.reportId === prev)) return prev;
				return res.items[0]?.reportId ?? null;
			});
		} catch (err) {
			setQueueError(err instanceof Error ? err.message : "Unable to load moderation queue.");
		} finally {
			setQueueLoading(false);
		}
	}, [
		apiFetch,
		statusFilter,
		categoryFilter,
		targetTypeFilter
	]);
	const loadDetail = (0, import_react.useCallback)(async (reportId) => {
		setDetailLoading(true);
		setDetailError("");
		setActionError("");
		setMediaPreviewError("");
		setMediaPreviewUrl((prev) => {
			if (prev) URL.revokeObjectURL(prev);
			return null;
		});
		try {
			const res = await apiFetch(`/api/moderation/reports/${encodeURIComponent(reportId)}`);
			setDetail(res.report);
		} catch (err) {
			setDetail(null);
			setDetailError(err instanceof Error ? err.message : "Unable to load report details.");
		} finally {
			setDetailLoading(false);
		}
	}, [apiFetch]);
	const loadAuditLog = (0, import_react.useCallback)(async () => {
		setAuditLoading(true);
		setAuditError("");
		try {
			const query = auditEventTypeFilter !== "all" ? `?eventType=${encodeURIComponent(auditEventTypeFilter)}&limit=60` : "?limit=60";
			const res = await apiFetch(`/api/moderation/audit-events${query}`);
			setAuditEvents(res.events);
		} catch (err) {
			setAuditError(err instanceof Error ? err.message : "Unable to load security audit events.");
		} finally {
			setAuditLoading(false);
		}
	}, [apiFetch, auditEventTypeFilter]);
	(0, import_react.useEffect)(() => {
		if (activeTab === "queue") loadQueue();
		else loadAuditLog();
	}, [
		activeTab,
		loadQueue,
		loadAuditLog
	]);
	(0, import_react.useEffect)(() => {
		if (activeTab === "queue" && selectedReportId) loadDetail(selectedReportId);
		else if (!selectedReportId) setDetail(null);
	}, [
		activeTab,
		selectedReportId,
		loadDetail
	]);
	const handleLoadReportedMedia = async () => {
		if (!detail?.mediaEvidence || !firebaseUser) return;
		setMediaPreviewLoading(true);
		setMediaPreviewError("");
		try {
			const token = await firebaseUser.getIdToken();
			const assetId = detail.mediaEvidence.primaryAssetId;
			const response = await fetch(resolveApiUrl(`/api/moderation/reports/${encodeURIComponent(detail.reportId)}/media/${encodeURIComponent(assetId)}`), {
				method: "GET",
				headers: { Authorization: `Bearer ${token}` },
				cache: "no-store"
			});
			if (!response.ok) {
				const errPayload = await response.json().catch(() => ({}));
				throw new Error(errPayload.error || "Unable to inspect reported media.");
			}
			const blob = await response.blob();
			const url = URL.createObjectURL(blob);
			setMediaPreviewUrl((prev) => {
				if (prev) URL.revokeObjectURL(prev);
				return url;
			});
		} catch (err) {
			setMediaPreviewError(err instanceof Error ? err.message : "Unable to load reported private media.");
		} finally {
			setMediaPreviewLoading(false);
		}
	};
	const executeAction = async () => {
		if (!detail) return;
		setActionError("");
		setActionSubmitting(true);
		try {
			const parsedDuration = actionType === "restrict_account" ? Number.parseInt(durationHours, 10) : void 0;
			const res = await apiFetch(`/api/moderation/reports/${encodeURIComponent(detail.reportId)}/actions`, {
				method: "POST",
				body: JSON.stringify({
					actionType,
					reason: reason.trim(),
					resolutionNotes: resolutionNotes.trim() || reason.trim(),
					...actionType === "restrict_account" ? { durationHours: parsedDuration } : {},
					...detail.mediaEvidence ? { targetPhotoId: detail.mediaEvidence.photoId } : {},
					...detail.shareEvidence ? { targetShareId: detail.shareEvidence.shareId } : {},
					...detail.postEvidence ? { targetPostId: detail.postEvidence.postId } : {},
					...detail.commentEvidence ? { targetCommentId: detail.commentEvidence.commentId } : {}
				})
			});
			setDetail(res.report);
			setReason("");
			setResolutionNotes("");
			setConfirmModalOpen(false);
			pushToast({
				tone: "success",
				title: `Action recorded: ${MODERATION_ACTION_LABELS[actionType]}`,
				description: "Enforcement and audit log updated immediately."
			});
			await loadQueue();
		} catch (err) {
			setActionError(err instanceof Error ? err.message : "Moderation action failed.");
			setConfirmModalOpen(false);
		} finally {
			setActionSubmitting(false);
		}
	};
	const handleActionFormSubmit = (event) => {
		event.preventDefault();
		setActionError("");
		if (!reason.trim()) {
			setActionError("A factual moderation reason is required for the audit trail.");
			return;
		}
		if (actionType === "restrict_account") {
			const hours = Number.parseInt(durationHours, 10);
			if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
				setActionError(`Restriction duration must be a whole number between 1 and 720 hours.`);
				return;
			}
		}
		if (CONSEQUENTIAL_MODERATION_ACTIONS.has(actionType)) {
			setConfirmModalOpen(true);
			return;
		}
		executeAction();
	};
	const totalOpenPending = countsByStatus.open + countsByStatus.reviewing + countsByStatus.needs_more_review;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				kicker: `Restricted Trust & Safety Workspace · Role: ${actorRole.toUpperCase()}`,
				title: "Moderation & Audit Console",
				description: "Review categorized safety reports, inspect report-scoped private evidence, enforce account or media restrictions, and monitor structured security audit events.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tabs, {
						ariaLabel: "Moderation workspace sections",
						activeId: activeTab,
						onChange: setActiveTab,
						items: [{
							id: "queue",
							label: `Report Queue (${totalOpenPending})`
						}, {
							id: "audit",
							label: "Security Audit Log"
						}]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
						onClick: () => {
							if (activeTab === "queue") loadQueue();
							else loadAuditLog();
						},
						children: "Refresh"
					})]
				})
			}),
			activeTab === "queue" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-5 gap-3",
					children: VALID_REPORT_STATUSES.map((status) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setStatusFilter((prev) => prev === status ? "all" : status),
						className: ["p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer", statusFilter === status ? "bg-subtle border-shutter" : "bg-surface border-hairline hover:border-hairline-strong"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: REPORT_STATUS_LABELS[status]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-semibold text-ink mt-1",
							children: countsByStatus[status]
						})]
					}, status))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "sm",
					className: "grid grid-cols-1 sm:grid-cols-3 gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Status",
							value: statusFilter,
							onChange: (e) => setStatusFilter(e.target.value),
							options: [{
								value: "all",
								label: "All statuses"
							}, ...VALID_REPORT_STATUSES.map((s) => ({
								value: s,
								label: REPORT_STATUS_LABELS[s]
							}))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Category",
							value: categoryFilter,
							onChange: (e) => setCategoryFilter(e.target.value),
							options: [{
								value: "all",
								label: "All categories"
							}, ...VALID_REPORT_CATEGORIES.map((c) => ({
								value: c,
								label: REPORT_CATEGORY_LABELS[c]
							}))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Target Type",
							value: targetTypeFilter,
							onChange: (e) => setTargetTypeFilter(e.target.value),
							options: [{
								value: "all",
								label: "All targets"
							}, ...VALID_REPORT_TARGET_TYPES.map((t) => ({
								value: t,
								label: REPORT_TARGET_TYPE_LABELS[t]
							}))]
						})
					]
				}),
				queueError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Queue Error",
					children: queueError
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "sm",
						className: "lg:col-span-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between px-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-base font-semibold text-ink",
								children: [
									"Incoming Reports (",
									queueItems.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-mono text-muted",
								children: "Newest first"
							})]
						}), queueLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-10 flex items-center justify-center gap-2 text-sm text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
								className: "w-4 h-4 animate-spin",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading moderation queue..." })]
						}) : queueItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							}),
							kicker: "Queue Clear",
							title: "No reports match current filters",
							description: "Adjust your status, category, or target filters above to review resolved or archived cases."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "space-y-2 max-h-[680px] overflow-y-auto pr-1",
							children: queueItems.map((item) => {
								const isSelected = item.reportId === selectedReportId;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setSelectedReportId(item.reportId),
									className: ["w-full text-left p-3.5 rounded-xl border transition-colors duration-150 cursor-pointer space-y-2", isSelected ? "bg-subtle border-shutter" : "bg-canvas border-hairline hover:border-hairline-strong"].join(" "),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm font-semibold text-ink truncate",
												children: REPORT_CATEGORY_LABELS[item.category]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 ${statusChipClasses(item.status)}`,
												children: REPORT_STATUS_LABELS[item.status]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Target:",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-ink",
													children: ["@", item.reportedUser.username]
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"By:",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono",
													children: ["@", item.reporter.username]
												})
											] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: REPORT_TARGET_TYPE_LABELS[item.targetType] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono",
												children: formatTimestamp(item.createdAt)
											})]
										})
									]
								}) }, item.reportId);
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "lg:col-span-7 space-y-5",
						children: detailLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
							padding: "lg",
							className: "flex items-center justify-center gap-2 text-sm text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
								className: "w-4 h-4 animate-spin",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading case dossier..." })]
						}) : detailError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Could not load case",
							children: detailError
						}) : !detail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Surface, {
							padding: "lg",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								}),
								kicker: "Case Inspector",
								title: "Select a report from the queue",
								description: "Choose any report on the left to inspect account standing, attached session or media evidence, and record a moderated action."
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
								padding: "md",
								className: "space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-start justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-mono text-muted",
												children: [
													"Case #",
													detail.reportId.slice(0, 8),
													" ·",
													" ",
													REPORT_TARGET_TYPE_LABELS[detail.targetType]
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-xl font-semibold text-ink",
												children: REPORT_CATEGORY_LABELS[detail.category]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2.5 py-1 rounded-lg text-xs font-medium ${statusChipClasses(detail.status)}`,
											children: REPORT_STATUS_LABELS[detail.status]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3.5 rounded-xl border border-hairline bg-canvas space-y-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-mono uppercase text-muted",
														children: "Reported Member"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `px-2 py-0.5 rounded-md text-[11px] font-medium ${accountStatusClasses(detail.reportedUser.accountStatus)}`,
														children: detail.reportedUser.accountStatus
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-sm font-semibold text-ink",
													children: [
														detail.reportedUser.displayName,
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono text-xs text-muted",
															children: ["@", detail.reportedUser.username]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-xs text-muted space-y-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
															"Age Check Status:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-ink",
																children: detail.reportedUser.ageVerificationStatus
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
															"Role:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-ink",
																children: detail.reportedUser.role
															}),
															" · Warnings:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-ink",
																children: detail.reportedUser.warningCount
															}),
															" ",
															"· Prior reports:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-ink",
																children: detail.priorReportCountAgainstUser
															})
														] }),
														detail.reportedUser.restrictionReason ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-danger",
															children: ["Restriction: ", detail.reportedUser.restrictionReason]
														}) : null
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3.5 rounded-xl border border-hairline bg-canvas space-y-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-mono uppercase text-muted",
													children: "Reporter"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-sm font-semibold text-ink",
													children: [
														detail.reporter.displayName,
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono text-xs text-muted",
															children: ["@", detail.reporter.username]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-xs text-muted space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Submitted: ", formatTimestamp(detail.createdAt)] }), detail.reviewedByUsername ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
														"Last reviewed by",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono text-ink",
															children: ["@", detail.reviewedByUsername]
														}),
														" ",
														"(",
														formatTimestamp(detail.reviewedAt),
														")"
													] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Not yet reviewed by staff" })]
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3.5 rounded-xl border border-hairline bg-canvas space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-mono uppercase text-muted",
											children: "Reporter Statement"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-ink whitespace-pre-wrap leading-relaxed",
											children: detail.details || "No additional narrative provided."
										})]
									}),
									detail.sessionEvidence ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3.5 rounded-xl border border-hairline bg-canvas flex flex-wrap items-center justify-between gap-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 text-ink font-medium",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, {
												className: "w-4 h-4 text-shutter",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Linked Session #", detail.sessionEvidence.sessionId.slice(0, 8)] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-muted",
											children: [
												"Status: ",
												detail.sessionEvidence.status,
												detail.sessionEvidence.endReason ? ` · ${detail.sessionEvidence.endReason}` : ""
											]
										})]
									}) : null,
									detail.shareEvidence ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3.5 rounded-xl border border-hairline bg-canvas flex flex-wrap items-center justify-between gap-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 text-ink font-medium",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
												className: "w-4 h-4 text-cobalt",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Linked Share #", detail.shareEvidence.shareId.slice(0, 8)] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-muted",
											children: [
												"Status: ",
												detail.shareEvidence.status,
												" · Dual consent:",
												" ",
												detail.shareEvidence.requiresDualConsent ? "required" : "owner"
											]
										})]
									}) : null,
									detail.postEvidence ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3.5 rounded-xl border border-hairline bg-canvas space-y-2 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 text-ink font-medium",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Newspaper, {
														className: "w-4 h-4 text-shutter",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Reported Feed Post #", detail.postEvidence.postId.slice(0, 8)] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: ["px-2 py-0.5 rounded-md text-xs font-medium", detail.postEvidence.moderationStatus === "restricted" ? "bg-danger-tint text-danger" : "bg-consent-tint text-consent"].join(" "),
													children: ["Post: ", detail.postEvidence.moderationStatus]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-muted",
												children: [
													"Audience: ",
													detail.postEvidence.audience,
													detail.postEvidence.deletedAt ? " · Deleted" : "",
													" · Created",
													" ",
													formatTimestamp(detail.postEvidence.createdAt)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm text-ink whitespace-pre-wrap leading-relaxed",
												children: detail.postEvidence.caption || "No caption on this post."
											})
										]
									}) : null,
									detail.commentEvidence ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3.5 rounded-xl border border-hairline bg-canvas space-y-2 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 text-ink font-medium",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, {
														className: "w-4 h-4 text-shutter",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Reported Comment #", detail.commentEvidence.commentId.slice(0, 8)] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: ["px-2 py-0.5 rounded-md text-xs font-medium", detail.commentEvidence.moderationStatus === "restricted" ? "bg-danger-tint text-danger" : "bg-consent-tint text-consent"].join(" "),
													children: ["Comment: ", detail.commentEvidence.moderationStatus]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-muted",
												children: [
													"Post #",
													detail.commentEvidence.postId.slice(0, 8),
													detail.commentEvidence.deletedAt ? " · Deleted" : "",
													" · Created",
													" ",
													formatTimestamp(detail.commentEvidence.createdAt)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm text-ink whitespace-pre-wrap leading-relaxed",
												children: detail.commentEvidence.bodyText
											})
										]
									}) : null,
									detail.mediaEvidence ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 rounded-xl border border-hairline bg-canvas space-y-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, {
														className: "w-4 h-4 text-shutter",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-sm font-semibold text-ink",
														children: ["Reported Private Media: ", detail.mediaEvidence.title || "Untitled"]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: ["px-2 py-0.5 rounded-md text-xs font-medium", detail.mediaEvidence.moderationStatus === "restricted" ? "bg-danger-tint text-danger" : "bg-consent-tint text-consent"].join(" "),
													children: ["Media: ", detail.mediaEvidence.moderationStatus]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-muted",
												children: [
													"Audited, report-scoped private access only. Loading this preview writes a",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono",
														children: "moderator_media_viewed"
													}),
													" record and never creates a public URL."
												]
											}),
											mediaPreviewError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
												tone: "danger",
												title: "Media inspection unavailable",
												children: mediaPreviewError
											}) : null,
											mediaPreviewUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: mediaPreviewUrl,
													alt: "Reported private photobooth evidence",
													className: "max-h-72 rounded-lg border border-hairline object-contain bg-subtle"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
													size: "sm",
													variant: "ghost",
													onClick: () => {
														URL.revokeObjectURL(mediaPreviewUrl);
														setMediaPreviewUrl(null);
													},
													children: "Hide Evidence Preview"
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												variant: "secondary",
												icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }),
												loading: mediaPreviewLoading,
												onClick: () => void handleLoadReportedMedia(),
												children: "Inspect Reported Media (Audited)"
											})
										]
									}) : null
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
								padding: "md",
								className: "space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, {
											className: "w-4 h-4 text-shutter",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-display text-base font-semibold text-ink",
											children: "Record Moderation Action"
										})]
									}),
									actionError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
										tone: "danger",
										title: "Action rejected",
										children: actionError
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
										onSubmit: handleActionFormSubmit,
										className: "space-y-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
													label: "Moderation Action",
													value: actionType,
													onChange: (e) => setActionType(e.target.value),
													options: availableActions.map((type) => ({
														value: type,
														label: MODERATION_ACTION_LABELS[type]
													}))
												}), actionType === "restrict_account" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
													label: "Restriction duration (hours)",
													type: "number",
													min: 1,
													max: 720,
													value: durationHours,
													onChange: (e) => setDurationHours(e.target.value),
													helperText: `Between 1 and 720 hours (up to 30 days).`
												}) : null]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
												label: "Required moderation reason (audit log)",
												placeholder: "State the concrete policy basis for this decision...",
												value: reason,
												onChange: (e) => setReason(e.target.value),
												required: true,
												maxLength: 1e3,
												rows: 3
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
												label: "Internal resolution notes (optional)",
												placeholder: "Staff-only handoff notes (never visible to ordinary members)...",
												value: resolutionNotes,
												onChange: (e) => setResolutionNotes(e.target.value),
												maxLength: 1e3,
												rows: 2
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "submit",
												variant: CONSEQUENTIAL_MODERATION_ACTIONS.has(actionType) ? "destructive" : "primary",
												loading: actionSubmitting,
												icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4" }),
												children: CONSEQUENTIAL_MODERATION_ACTIONS.has(actionType) ? `Review & Confirm: ${MODERATION_ACTION_LABELS[actionType]}` : MODERATION_ACTION_LABELS[actionType]
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
								padding: "md",
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
										className: "w-4 h-4 text-muted",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
										className: "font-display text-base font-semibold text-ink",
										children: [
											"Case Action History (",
											detail.actionsHistory.length,
											")"
										]
									})]
								}), detail.actionsHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: "No moderation actions have been recorded on this case yet."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "divide-y divide-hairline border border-hairline rounded-xl overflow-hidden",
									children: detail.actionsHistory.map((act) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "p-3.5 bg-canvas space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-medium text-ink",
													children: MODERATION_ACTION_LABELS[act.actionType] ?? act.actionType
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs font-mono text-muted",
													children: [
														"@",
														act.moderatorUsername,
														" · ",
														formatTimestamp(act.createdAt)
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-ink-secondary",
												children: act.reason
											}),
											act.expiresAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] font-mono text-muted",
												children: ["Expires: ", formatTimestamp(act.expiresAt)]
											}) : null
										]
									}, act.id))
								})]
							})
						] })
					})]
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-end justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-semibold text-ink",
								children: "Structured Security & Moderation Audit Log"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "Server-timestamped trail of critical safety events. Tokens, passwords, signed URLs, and sensitive PII are automatically stripped before persistence."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full sm:w-64",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
								label: "Filter event type",
								value: auditEventTypeFilter,
								onChange: (e) => setAuditEventTypeFilter(e.target.value),
								options: [
									{
										value: "all",
										label: "All safety events"
									},
									{
										value: "report_submitted",
										label: "Report Submitted"
									},
									{
										value: "block_created",
										label: "Block Created"
									},
									{
										value: "block_removed",
										label: "Block Removed"
									},
									{
										value: "underage_onboarding_blocked",
										label: "Age Restriction Blocked"
									},
									{
										value: "moderation_access_denied",
										label: "Moderation Access Denied"
									},
									{
										value: "protected_field_escalation_denied",
										label: "Role Escalation Denied"
									},
									{
										value: "moderator_media_viewed",
										label: "Moderator Media Viewed"
									},
									{
										value: "moderation_restrict_account",
										label: "Account Restricted"
									},
									{
										value: "moderation_suspend_account",
										label: "Account Suspended"
									},
									{
										value: "moderation_restrict_media",
										label: "Media Restricted"
									},
									{
										value: "account_deleted",
										label: "Account Deleted"
									}
								]
							})
						})]
					}),
					auditError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Audit log error",
						children: auditError
					}) : null,
					auditLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-10 flex items-center justify-center gap-2 text-sm text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
							className: "w-4 h-4 animate-spin",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading security audit events..." })]
					}) : auditEvents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
							className: "w-5 h-5",
							"aria-hidden": "true"
						}),
						kicker: "Audit Trail",
						title: "No matching audit events",
						description: "Security and moderation events will appear here with server-generated timestamps."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto border border-hairline rounded-xl",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs border-collapse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-subtle text-muted uppercase font-mono",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-medium",
										children: "Timestamp"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-medium",
										children: "Event"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-medium",
										children: "Outcome"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-medium",
										children: "Actor"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-medium",
										children: "Target"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-medium",
										children: "Details"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-hairline bg-canvas",
								children: auditEvents.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2.5 font-mono text-muted whitespace-nowrap",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
												className: "w-3 h-3",
												"aria-hidden": "true"
											}), formatTimestamp(ev.createdAt)]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2.5 font-mono text-ink whitespace-nowrap",
										children: ev.eventType
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2.5 whitespace-nowrap",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: ["px-2 py-0.5 rounded-md font-medium", ev.outcome === "denied" ? "bg-danger-tint text-danger" : ev.outcome === "allowed" ? "bg-consent-tint text-consent" : "bg-subtle text-ink"].join(" "),
											children: ev.outcome
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2.5 font-mono text-muted whitespace-nowrap",
										children: ev.actorUsername ? `@${ev.actorUsername}` : "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2.5 font-mono text-muted whitespace-nowrap",
										children: ev.targetUsername ? `@${ev.targetUsername}` : "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2.5 font-mono text-muted max-w-xs truncate",
										children: Object.keys(ev.metadata).length > 0 ? JSON.stringify(ev.metadata) : "—"
									})
								] }, ev.id))
							})]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: confirmModalOpen,
				onClose: () => !actionSubmitting && setConfirmModalOpen(false),
				title: `Confirm ${MODERATION_ACTION_LABELS[actionType]}`,
				description: "This enforcement action immediately updates backend authorization, sessions, or private media access and is permanently recorded in the audit trail.",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: () => setConfirmModalOpen(false),
						disabled: actionSubmitting,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "destructive",
						loading: actionSubmitting,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-4 h-4" }),
						onClick: () => void executeAction(),
						children: "Confirm Enforcement"
					})]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 text-sm text-ink-secondary",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2.5 p-3 rounded-xl bg-danger-tint text-danger",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
							className: "w-4 h-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-medium",
							children: ["Target account: @", detail?.reportedUser.username ?? "unknown"]
						}), actionType === "restrict_account" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs mt-0.5",
							children: [
								"Temporary restriction for ",
								durationHours,
								" hours. Active sessions will terminate immediately."
							]
						}) : actionType === "suspend_account" || actionType === "disable_account" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs mt-0.5",
							children: "Immediate authentication block, active session termination, WebSocket disconnect, and share revocation."
						}) : actionType === "restrict_media" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs mt-0.5",
							children: "Blocks all owner and recipient streaming/signed URL access to this media and revokes active shares."
						}) : null] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Audit reason:" }),
							" ",
							reason
						]
					})]
				})
			})
		]
	});
}
export { ModerationPage };

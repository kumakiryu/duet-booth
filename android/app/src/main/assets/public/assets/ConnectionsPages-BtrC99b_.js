import { B as Search, C as Star, G as RefreshCw, It as Flag, O as SlidersHorizontal, T as Sparkles, a as Video, l as UserMinus, nn as Check, o as Users, st as MessageCircle, t as X, u as UserPlus, un as Ban, yn as require_react } from "./vendor-icons-T4_T01LK.js";
import { t as PageHeader } from "./PageHeader-BdSibgz5.js";
import { B as Select, F as formatAvailabilityLabel, G as useToast, H as Button, I as Alert, M as ProfileAvatar, N as ReportUserModal, V as Modal, at as CONNECTION_INTENT_LABELS, ct as getCachedQuery, it as BOOTH_MODE_LABELS, j as BlockUserModal, lt as invalidateQueryPrefix, n as Skeleton, ot as useAuth, st as fetchCachedQuery, t as EmptyState, vt as useRouter } from "./index-6L4Qx6vk.js";
import { t as Surface } from "./Surface-BDpbkP95.js";
import { t as Tabs } from "./Tabs-DPjDQpPw.js";
import { i as VALID_CONNECTION_INTENTS, r as VALID_BOOTH_MODES } from "./validation-D48Hy6Wo.js";
import { t as SessionInviteModal } from "./SessionInviteModal-C_viN_bG.js";
import { n as buildUserProfilePath } from "./profile-view-Dk8kZ8Ad.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
// src/pages/ConnectionsPages.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function useConnectionsSubNav(active) {
	return [
		{
			label: "Connections",
			to: "/connections",
			active: active === "connections"
		},
		{
			label: "Connection Requests",
			to: "/connections/requests",
			active: active === "requests"
		},
		{
			label: "Session Lobby",
			to: "/session/preview",
			active: active === "session"
		}
	];
}
function formatShortDate(iso) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return date.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function ConnectionsPage() {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, apiFetch } = useAuth();
	const uid = firebaseUser?.uid ?? null;
	const subNav = useConnectionsSubNav("connections");
	const initialConns = getCachedQuery(uid, "/api/connections?");
	const initialReqs = getCachedQuery(uid, "/api/connection-requests");
	const [tab, setTab] = (0, import_react.useState)("all");
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedQuery, setDebouncedQuery] = (0, import_react.useState)("");
	const [boothMode, setBoothMode] = (0, import_react.useState)("");
	const [intent, setIntent] = (0, import_react.useState)("");
	const [showMoreFilters, setShowMoreFilters] = (0, import_react.useState)(false);
	const [connections, setConnections] = (0, import_react.useState)(() => initialConns?.connections ?? []);
	const [totalCount, setTotalCount] = (0, import_react.useState)(() => initialConns?.totalCount ?? 0);
	const [favoriteCount, setFavoriteCount] = (0, import_react.useState)(() => initialConns?.favoriteCount ?? 0);
	const [incomingPendingCount, setIncomingPendingCount] = (0, import_react.useState)(() => initialReqs?.counts?.incomingPending ?? 0);
	const [loading, setLoading] = (0, import_react.useState)(() => !initialConns);
	const [error, setError] = (0, import_react.useState)("");
	const [favoriteBusyId, setFavoriteBusyId] = (0, import_react.useState)(null);
	const [messageBusyUserId, setMessageBusyUserId] = (0, import_react.useState)(null);
	const requestSeqRef = (0, import_react.useRef)(0);
	const [removeTarget, setRemoveTarget] = (0, import_react.useState)(null);
	const [removing, setRemoving] = (0, import_react.useState)(false);
	const [blockTarget, setBlockTarget] = (0, import_react.useState)(null);
	const [reportTarget, setReportTarget] = (0, import_react.useState)(null);
	const [inviteSessionTarget, setInviteSessionTarget] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => {
			setDebouncedQuery(searchInput.trim());
		}, 250);
		return () => window.clearTimeout(timer);
	}, [searchInput]);
	const invalidateSocialCaches = (0, import_react.useCallback)(() => {
		invalidateQueryPrefix("/api/connections");
		invalidateQueryPrefix("/api/connection-requests");
		invalidateQueryPrefix("/api/discover");
		invalidateQueryPrefix("/api/profiles/");
	}, []);
	const prefetchProfile = (0, import_react.useCallback)((username) => {
		if (!uid) return;
		const handle = username.trim().toLowerCase();
		if (!handle) return;
		const key = `/api/profiles/${encodeURIComponent(handle)}`;
		if (getCachedQuery(uid, key) !== null) return;
		fetchCachedQuery(uid, key, () => apiFetch(key)).catch(() => {});
	}, [apiFetch, uid]);
	const loadData = (0, import_react.useCallback)(async (options) => {
		const qs = new URLSearchParams();
		if (debouncedQuery) qs.set("q", debouncedQuery);
		if (tab === "favorites") qs.set("favoriteOnly", "true");
		if (boothMode) qs.set("boothMode", boothMode);
		if (intent) qs.set("intent", intent);
		const connUrl = `/api/connections?${qs.toString()}`;
		const reqUrl = "/api/connection-requests";
		const seq = ++requestSeqRef.current;
		const cachedConns = options?.force ? null : getCachedQuery(uid, connUrl);
		const cachedReqs = options?.force ? null : getCachedQuery(uid, reqUrl);
		if (cachedConns) {
			setConnections(cachedConns.connections);
			setTotalCount(cachedConns.totalCount);
			setFavoriteCount(cachedConns.favoriteCount);
			if (cachedReqs?.counts) setIncomingPendingCount(cachedReqs.counts.incomingPending);
			setLoading(false);
		} else setLoading(true);
		setError("");
		try {
			const [connRes, reqRes] = await Promise.all([fetchCachedQuery(uid, connUrl, () => apiFetch(connUrl), { force: options?.force }), fetchCachedQuery(uid, reqUrl, () => apiFetch(reqUrl), { force: options?.force })]);
			if (seq !== requestSeqRef.current) return;
			setConnections(connRes.connections);
			setTotalCount(connRes.totalCount);
			setFavoriteCount(connRes.favoriteCount);
			setIncomingPendingCount(reqRes.counts.incomingPending);
		} catch (err) {
			if (seq !== requestSeqRef.current) return;
			if (!cachedConns) setError(err instanceof Error ? err.message : "Unable to load connections.");
		} finally {
			if (seq === requestSeqRef.current) setLoading(false);
		}
	}, [
		apiFetch,
		debouncedQuery,
		tab,
		boothMode,
		intent,
		uid
	]);
	(0, import_react.useEffect)(() => {
		loadData();
	}, [loadData]);
	const handleToggleFavorite = async (conn) => {
		setFavoriteBusyId(conn.connectionId);
		try {
			const nextFav = !conn.isFavorite;
			await apiFetch(`/api/connections/${encodeURIComponent(conn.connectionId)}/favorite`, {
				method: "PATCH",
				body: JSON.stringify({ favorite: nextFav })
			});
			invalidateSocialCaches();
			pushToast({
				tone: "success",
				title: nextFav ? `Pinned ${conn.profile.displayName} to Favorites` : `Removed ${conn.profile.displayName} from Favorites`
			});
			await loadData({ force: true });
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
	const handleOpenMessage = async (conn) => {
		setMessageBusyUserId(conn.otherUserId);
		try {
			const res = await apiFetch("/api/messages/conversations", {
				method: "POST",
				body: JSON.stringify({ targetUserId: conn.otherUserId })
			});
			navigate(`/messages/${res.conversation.id}`);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not open conversation",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setMessageBusyUserId(null);
		}
	};
	const handleConfirmRemove = async () => {
		if (!removeTarget) return;
		setRemoving(true);
		try {
			await apiFetch(`/api/connections/${encodeURIComponent(removeTarget.connectionId)}`, { method: "DELETE" });
			invalidateSocialCaches();
			pushToast({
				tone: "info",
				title: `Removed ${removeTarget.profile.displayName} from Connections`,
				description: "Removing a connection does not alter your block list."
			});
			setRemoveTarget(null);
			await loadData({ force: true });
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not remove connection",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setRemoving(false);
		}
	};
	const filterTabs = [{
		id: "all",
		label: `All (${totalCount})`
	}, {
		id: "favorites",
		label: `Favorites (${favoriteCount})`
	}];
	const advancedFilterCount = Number(Boolean(boothMode)) + Number(Boolean(intent));
	const hasFilters = Boolean(debouncedQuery || tab === "favorites" || boothMode || intent);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Connections",
				description: "Your accepted connections. Start a live photobooth session anytime.",
				subNav,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/discover"),
					children: "Discover People"
				})
			}),
			incomingPendingCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "info",
				title: `${incomingPendingCount} incoming ${incomingPendingCount === 1 ? "request" : "requests"}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Review pending connection requests." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "primary",
						onClick: () => navigate("/connections/requests"),
						children: "Review Requests"
					})]
				})
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row gap-3 items-stretch sm:items-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative flex-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "connections-search",
									className: "sr-only",
									children: "Search connections"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
									className: "w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "connections-search",
									type: "search",
									value: searchInput,
									onChange: (e) => setSearchInput(e.target.value),
									placeholder: "Search name, @handle, or interest...",
									className: "w-full min-h-11 pl-10 pr-3.5 py-2.5 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong hover:border-muted focus:border-cobalt transition-colors duration-150"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: showMoreFilters || advancedFilterCount > 0 ? "secondary" : "ghost",
								size: "sm",
								"aria-expanded": showMoreFilters,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4" }),
								onClick: () => setShowMoreFilters((v) => !v),
								children: ["Filters", advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ""]
							}), hasFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								onClick: () => {
									setSearchInput("");
									setDebouncedQuery("");
									setTab("all");
									setBoothMode("");
									setIntent("");
								},
								children: "Clear"
							}) : null]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tabs, {
						items: filterTabs,
						activeId: tab,
						onChange: setTab,
						ariaLabel: "Filter connections"
					}),
					showMoreFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Booth style",
							value: boothMode,
							onChange: (e) => setBoothMode(e.target.value),
							options: [{
								value: "",
								label: "Any layout"
							}, ...VALID_BOOTH_MODES.map((mode) => ({
								value: mode,
								label: BOOTH_MODE_LABELS[mode]
							}))]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Looking for",
							value: intent,
							onChange: (e) => setIntent(e.target.value),
							options: [{
								value: "",
								label: "Anything"
							}, ...VALID_CONNECTION_INTENTS.map((val) => ({
								value: val,
								label: CONNECTION_INTENT_LABELS[val]
							}))]
						})]
					}) : null
				]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Unable to load connections",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: error }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
						onClick: () => void loadData(),
						children: "Retry"
					})]
				})
			}) : null,
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-5",
				"aria-busy": "true",
				children: Array.from({ length: 4 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "w-12 h-12 rounded-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-4 w-36" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3 w-24" })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-8 w-full" })]
				}, idx))
			}) : connections.length === 0 && !error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
					className: "w-5 h-5",
					"aria-hidden": "true"
				}),
				title: hasFilters ? "No connections match your filters" : "No connections yet",
				description: hasFilters ? "Try clearing your search or switching back to All." : "People appear here once you both accept a connection request. Browse Discover to meet new people.",
				action: hasFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => {
						setSearchInput("");
						setDebouncedQuery("");
						setTab("all");
						setBoothMode("");
						setIntent("");
					},
					children: "Show All Connections"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/discover"),
					children: "Discover People"
				}),
				secondaryAction: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/connections/requests"),
					children: "View Requests"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-5",
				children: connections.map((conn) => {
					const availability = formatAvailabilityLabel(conn.profile.availabilityStatus);
					const sharedSet = new Set(conn.compatibility.sharedInterestIds);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "flex flex-col justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onMouseEnter: () => prefetchProfile(conn.profile.username),
										onFocus: () => prefetchProfile(conn.profile.username),
										onClick: () => navigate(buildUserProfilePath(conn.profile.username)),
										"aria-label": `Open ${conn.profile.displayName}'s profile`,
										className: "flex items-center gap-3 min-w-0 text-left group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
											displayName: conn.profile.displayName,
											avatarUrl: conn.profile.avatarUrl
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-base font-semibold text-ink truncate group-hover:underline",
												children: conn.profile.displayName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-mono text-muted truncate",
												children: [
													"@",
													conn.profile.username,
													availability ? ` · ${availability}` : ""
												]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: favoriteBusyId === conn.connectionId,
										"aria-pressed": conn.isFavorite,
										"aria-label": conn.isFavorite ? `Remove ${conn.profile.displayName} from favorites` : `Pin ${conn.profile.displayName} as favorite`,
										onClick: () => void handleToggleFavorite(conn),
										className: ["inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors duration-150 cursor-pointer shrink-0", conn.isFavorite ? "bg-subtle border-shutter text-shutter" : "bg-canvas border-hairline text-muted hover:text-ink hover:border-hairline-strong"].join(" "),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, {
											className: "w-4 h-4",
											fill: conn.isFavorite ? "currentColor" : "none",
											"aria-hidden": "true"
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted leading-relaxed line-clamp-2",
									children: conn.profile.bio || "No personal intro added yet."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
													className: "w-3.5 h-3.5 text-shutter",
													"aria-hidden": "true"
												}),
												conn.compatibility.score,
												"% match"
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-muted",
											children: ["Connected ", formatShortDate(conn.connectedAt)]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-1.5",
									children: [conn.profile.interests.slice(0, 3).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: ["px-2 py-0.5 rounded-md text-xs border", sharedSet.has(item.id) ? "bg-subtle border-shutter text-ink font-medium" : "bg-canvas border-hairline text-muted"].join(" "),
										children: item.label
									}, item.id)), conn.profile.interests.length > 3 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-mono text-muted self-center pl-1",
										children: ["+", conn.profile.interests.length - 3]
									}) : null]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "primary",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-3.5 h-3.5" }),
										loading: messageBusyUserId === conn.otherUserId,
										onClick: () => void handleOpenMessage(conn),
										children: "Message"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "secondary",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-3.5 h-3.5" }),
										onClick: () => setInviteSessionTarget({
											username: conn.profile.username,
											displayName: conn.profile.displayName
										}),
										children: "Start Session"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										"aria-label": `View profile of ${conn.profile.displayName}`,
										onMouseEnter: () => prefetchProfile(conn.profile.username),
										onFocus: () => prefetchProfile(conn.profile.username),
										onClick: () => navigate(buildUserProfilePath(conn.profile.username)),
										children: "View Profile"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-3.5 h-3.5" }),
										onClick: () => setRemoveTarget(conn),
										children: "Remove"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 text-xs text-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-label": `Report ${conn.profile.displayName}`,
									onClick: () => setReportTarget({
										username: conn.profile.username,
										displayName: conn.profile.displayName
									}),
									className: "hover:text-ink transition-colors cursor-pointer inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Report" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-label": `Block ${conn.profile.displayName}`,
									onClick: () => setBlockTarget({
										username: conn.profile.username,
										displayName: conn.profile.displayName
									}),
									className: "hover:text-danger transition-colors cursor-pointer inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, {
										className: "w-3 h-3",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Block" })]
								})]
							})]
						})]
					}, conn.connectionId);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(removeTarget),
				onClose: () => {
					if (!removing) setRemoveTarget(null);
				},
				title: `Remove ${removeTarget?.profile.displayName ?? "connection"}?`,
				description: "You will no longer appear in each other's Connections list.",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					disabled: removing,
					onClick: () => setRemoveTarget(null),
					children: "Cancel"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "destructive",
					loading: removing,
					onClick: handleConfirmRemove,
					children: "Remove Connection"
				})] }),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-ink-secondary",
					children: "Removing a connection does not block or unblock either account. If you want to prevent future requests or visibility, use Block instead."
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlockUserModal, {
				open: Boolean(blockTarget),
				targetUsername: blockTarget?.username ?? null,
				targetDisplayName: blockTarget?.displayName ?? "",
				onClose: () => setBlockTarget(null),
				onBlocked: () => {
					invalidateSocialCaches();
					loadData({ force: true });
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
				open: Boolean(reportTarget),
				targetUsername: reportTarget?.username ?? null,
				targetDisplayName: reportTarget?.displayName ?? "",
				onClose: () => setReportTarget(null),
				onSubmitted: (blocked) => {
					if (blocked) {
						invalidateSocialCaches();
						loadData({ force: true });
					}
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SessionInviteModal, {
				open: Boolean(inviteSessionTarget),
				targetUsername: inviteSessionTarget?.username ?? null,
				targetDisplayName: inviteSessionTarget?.displayName ?? "",
				onClose: () => setInviteSessionTarget(null)
			})
		]
	});
}
function ConnectionRequestsPage() {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, apiFetch } = useAuth();
	const uid = firebaseUser?.uid ?? null;
	const subNav = useConnectionsSubNav("requests");
	const initialCached = getCachedQuery(uid, "/api/connection-requests");
	const [tab, setTab] = (0, import_react.useState)("incoming");
	const [incoming, setIncoming] = (0, import_react.useState)(() => initialCached?.incoming ?? []);
	const [outgoing, setOutgoing] = (0, import_react.useState)(() => initialCached?.outgoing ?? []);
	const [loading, setLoading] = (0, import_react.useState)(() => !initialCached);
	const [error, setError] = (0, import_react.useState)("");
	const [busyKey, setBusyKey] = (0, import_react.useState)(null);
	const [blockTarget, setBlockTarget] = (0, import_react.useState)(null);
	const [reportTarget, setReportTarget] = (0, import_react.useState)(null);
	const invalidateSocialCaches = (0, import_react.useCallback)(() => {
		invalidateQueryPrefix("/api/connection-requests");
		invalidateQueryPrefix("/api/connections");
		invalidateQueryPrefix("/api/discover");
		invalidateQueryPrefix("/api/profiles/");
	}, []);
	const loadRequests = (0, import_react.useCallback)(async (options) => {
		const url = "/api/connection-requests";
		const cached = options?.force ? null : getCachedQuery(uid, url);
		if (cached) {
			setIncoming(cached.incoming);
			setOutgoing(cached.outgoing);
			setLoading(false);
		} else setLoading(true);
		setError("");
		try {
			const res = await fetchCachedQuery(uid, url, () => apiFetch(url), { force: options?.force });
			setIncoming(res.incoming);
			setOutgoing(res.outgoing);
		} catch (err) {
			if (!cached) setError(err instanceof Error ? err.message : "Unable to load connection requests.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch, uid]);
	(0, import_react.useEffect)(() => {
		loadRequests();
	}, [loadRequests]);
	const handleAction = async (req, action) => {
		const key = `${req.id}:${action}`;
		setBusyKey(key);
		try {
			await apiFetch(`/api/connection-requests/${encodeURIComponent(req.id)}/${action}`, { method: "POST" });
			invalidateSocialCaches();
			pushToast({
				tone: action === "accept" ? "success" : "info",
				title: action === "accept" ? `Connected with ${req.profile.displayName}` : action === "decline" ? `Declined request from ${req.profile.displayName}` : `Canceled request to ${req.profile.displayName}`,
				description: action === "accept" ? "You are now mutually connected and can view each other in Connections." : void 0
			});
			await loadRequests({ force: true });
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not process request",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setBusyKey(null);
		}
	};
	const queueTabs = [{
		id: "incoming",
		label: `Incoming (${incoming.length})`
	}, {
		id: "outgoing",
		label: `Outgoing (${outgoing.length})`
	}];
	const visibleList = tab === "incoming" ? incoming : outgoing;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Connection Requests",
				description: "Review incoming invites and track requests you've sent.",
				subNav,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/discover"),
					children: "Discover People"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tabs, {
					items: queueTabs,
					activeId: tab,
					onChange: setTab,
					ariaLabel: "Switch incoming and outgoing connection requests"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
					onClick: () => void loadRequests({ force: true }),
					children: "Refresh"
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load requests",
				children: error
			}) : null,
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4",
				"aria-busy": "true",
				children: Array.from({ length: 3 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-5 w-44" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-4 w-full" })]
				}, idx))
			}) : visibleList.length === 0 && !error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, {
					className: "w-5 h-5",
					"aria-hidden": "true"
				}),
				title: tab === "incoming" ? "No incoming requests" : "No sent requests",
				description: tab === "incoming" ? "When someone sends you a connection request, you can accept or decline it here." : "Requests you send from Discover will show up here until they respond.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/discover"),
					children: "Discover People"
				}),
				secondaryAction: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/connections"),
					children: "My Connections"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4",
				children: visibleList.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-start justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => navigate(buildUserProfilePath(req.profile.username)),
								"aria-label": `Open ${req.profile.displayName}'s profile`,
								className: "shrink-0 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
									displayName: req.profile.displayName,
									avatarUrl: req.profile.avatarUrl
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => navigate(buildUserProfilePath(req.profile.username)),
										className: "flex flex-wrap items-baseline gap-x-2 text-left group cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-display text-base font-semibold text-ink group-hover:underline",
											children: req.profile.displayName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-mono text-muted",
											children: ["@", req.profile.username]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-ink-secondary flex flex-wrap items-center gap-x-2 gap-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
													className: "w-3.5 h-3.5 text-shutter",
													"aria-hidden": "true"
												}),
												req.compatibility.score,
												"% match"
											]
										}), req.sharedInterests.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted",
											children: "·"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Shared: ", req.sharedInterests.slice(0, 3).map((i) => i.label).join(", ")] })] }) : null]
									}),
									req.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-ink bg-subtle border border-hairline rounded-lg px-3 py-2 mt-2",
										children: [
											"“",
											req.note,
											"”"
										]
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-mono text-muted pt-1",
										children: [
											"Sent ",
											formatShortDate(req.createdAt),
											" · Expires ",
											formatShortDate(req.expiresAt)
										]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 shrink-0",
							children: [tab === "incoming" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								loading: busyKey === `${req.id}:accept`,
								disabled: Boolean(busyKey),
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
								onClick: () => void handleAction(req, "accept"),
								children: "Accept"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "secondary",
								loading: busyKey === `${req.id}:decline`,
								disabled: Boolean(busyKey),
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
								onClick: () => void handleAction(req, "decline"),
								children: "Decline"
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "secondary",
								loading: busyKey === `${req.id}:cancel`,
								disabled: Boolean(busyKey),
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
								onClick: () => void handleAction(req, "cancel"),
								children: "Cancel Request"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								"aria-label": `View profile of ${req.profile.displayName}`,
								onClick: () => navigate(buildUserProfilePath(req.profile.username)),
								children: "View Profile"
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-2.5 border-t border-hairline flex items-center justify-end gap-4 text-xs text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setReportTarget({
								username: req.profile.username,
								displayName: req.profile.displayName
							}),
							className: "hover:text-ink cursor-pointer inline-flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
								className: "w-3 h-3",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Report" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setBlockTarget({
								username: req.profile.username,
								displayName: req.profile.displayName
							}),
							className: "hover:text-danger cursor-pointer inline-flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, {
								className: "w-3 h-3",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Block" })]
						})]
					})]
				}, req.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlockUserModal, {
				open: Boolean(blockTarget),
				targetUsername: blockTarget?.username ?? null,
				targetDisplayName: blockTarget?.displayName ?? "",
				onClose: () => setBlockTarget(null),
				onBlocked: () => {
					invalidateSocialCaches();
					loadRequests({ force: true });
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
				open: Boolean(reportTarget),
				targetUsername: reportTarget?.username ?? null,
				targetDisplayName: reportTarget?.displayName ?? "",
				onClose: () => setReportTarget(null),
				onSubmitted: (blocked) => {
					if (blocked) {
						invalidateSocialCaches();
						loadRequests({ force: true });
					}
				}
			})
		]
	});
}
export { ConnectionRequestsPage, ConnectionsPage };

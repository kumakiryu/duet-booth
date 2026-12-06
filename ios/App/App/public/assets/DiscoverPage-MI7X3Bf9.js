import { A as Shuffle, B as Search, Ft as Flag, G as RefreshCw, Jt as Clock, Kt as Compass, O as SlidersHorizontal, T as Sparkles, f as UserCheck, ln as Ban, tn as Check, u as UserPlus, vn as require_react } from "./vendor-icons-BkaLwKQl.js";
import { t as PageHeader } from "./PageHeader-DfzOc4B5.js";
import { t as Tabs } from "./Tabs-DvPZCZpo.js";
import { t as Surface } from "./Surface-CyGDDIwZ.js";
import { A as BlockUserModal, F as Alert, I as Switch, M as ReportUserModal, N as SendRequestModal, P as formatAvailabilityLabel, V as Button, W as useToast, _t as useRouter, at as useAuth, ct as invalidateQueryPrefix, it as CONNECTION_INTENT_LABELS, j as ProfileAvatar, n as Skeleton, ot as fetchCachedQuery, rt as BOOTH_MODE_LABELS, st as getCachedQuery, t as EmptyState, z as Select } from "./index-1IvEd3t8.js";
import { n as VALID_BOOTH_MODES, r as VALID_CONNECTION_INTENTS } from "./validation-C3iBt2mC.js";
import { n as buildUserProfilePath } from "./profile-view-Dk8kZ8Ad.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
// src/pages/DiscoverPage.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var CATEGORY_TABS = [
	{
		id: "all",
		label: "All Sparks"
	},
	{
		id: "Photography & Film",
		label: "Photography & Film"
	},
	{
		id: "Music",
		label: "Music"
	},
	{
		id: "Art & Design",
		label: "Art & Design"
	},
	{
		id: "Food & Lifestyle",
		label: "Food & Lifestyle"
	},
	{
		id: "Gaming",
		label: "Gaming"
	},
	{
		id: "Outdoors & Travel",
		label: "Outdoors & Travel"
	},
	{
		id: "Tech & Maker",
		label: "Tech & Maker"
	}
];
function DiscoverPage() {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, apiFetch } = useAuth();
	const uid = firebaseUser?.uid ?? null;
	const initialCached = getCachedQuery(uid, "/api/discover?limit=12");
	const [category, setCategory] = (0, import_react.useState)("all");
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedQuery, setDebouncedQuery] = (0, import_react.useState)("");
	const [boothMode, setBoothMode] = (0, import_react.useState)("");
	const [intent, setIntent] = (0, import_react.useState)("");
	const [onlyShared, setOnlyShared] = (0, import_react.useState)(false);
	const [showMoreFilters, setShowMoreFilters] = (0, import_react.useState)(false);
	const [items, setItems] = (0, import_react.useState)(() => initialCached?.items ?? []);
	const [totalMatching, setTotalMatching] = (0, import_react.useState)(() => initialCached?.totalMatching ?? 0);
	const [nextCursor, setNextCursor] = (0, import_react.useState)(() => initialCached?.nextCursor ?? null);
	const [loading, setLoading] = (0, import_react.useState)(() => !initialCached);
	const [loadingMore, setLoadingMore] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const requestSeqRef = (0, import_react.useRef)(0);
	const [connectTarget, setConnectTarget] = (0, import_react.useState)(null);
	const [blockTarget, setBlockTarget] = (0, import_react.useState)(null);
	const [reportTarget, setReportTarget] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => {
			setDebouncedQuery(searchInput.trim());
		}, 280);
		return () => window.clearTimeout(timer);
	}, [searchInput]);
	const buildQueryString = (0, import_react.useCallback)((cursor) => {
		const qs = new URLSearchParams();
		if (debouncedQuery) qs.set("q", debouncedQuery);
		if (category !== "all") qs.set("category", category);
		if (boothMode) qs.set("boothMode", boothMode);
		if (intent) qs.set("intent", intent);
		if (onlyShared) qs.set("onlyShared", "true");
		qs.set("limit", "12");
		if (cursor) qs.set("cursor", cursor);
		return qs.toString();
	}, [
		debouncedQuery,
		category,
		boothMode,
		intent,
		onlyShared
	]);
	const fetchDiscovery = (0, import_react.useCallback)(async (cursor, options) => {
		const isAppend = Boolean(cursor);
		const url = `/api/discover?${buildQueryString(cursor)}`;
		const seq = ++requestSeqRef.current;
		const cached = !isAppend && !options?.force ? getCachedQuery(uid, url) : null;
		if (isAppend) setLoadingMore(true);
		else if (cached) {
			setItems(cached.items);
			setNextCursor(cached.nextCursor);
			setTotalMatching(cached.totalMatching);
			setLoading(false);
		} else setLoading(true);
		setError("");
		try {
			const res = isAppend ? await apiFetch(url) : await fetchCachedQuery(uid, url, () => apiFetch(url), { force: options?.force });
			if (seq !== requestSeqRef.current) return;
			if (isAppend) setItems((prev) => {
				const seen = new Set(prev.map((item) => item.userId));
				const fresh = res.items.filter((item) => !seen.has(item.userId));
				return [...prev, ...fresh];
			});
			else setItems(res.items);
			setNextCursor(res.nextCursor);
			setTotalMatching(res.totalMatching);
		} catch (err) {
			if (seq !== requestSeqRef.current) return;
			if (!cached) setError(err instanceof Error ? err.message : "Unable to load discovery profiles.");
		} finally {
			if (seq === requestSeqRef.current) {
				setLoading(false);
				setLoadingMore(false);
			}
		}
	}, [
		apiFetch,
		buildQueryString,
		uid
	]);
	(0, import_react.useEffect)(() => {
		fetchDiscovery(null);
	}, [fetchDiscovery]);
	const invalidateDiscoveryCaches = (0, import_react.useCallback)(() => {
		invalidateQueryPrefix("/api/discover");
		invalidateQueryPrefix("/api/connections");
		invalidateQueryPrefix("/api/connection-requests");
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
	const handleQuickRequestAction = async (requestId, action, displayName) => {
		setBusyId(requestId);
		try {
			await apiFetch(`/api/connection-requests/${encodeURIComponent(requestId)}/${action}`, { method: "POST" });
			invalidateDiscoveryCaches();
			pushToast({
				tone: action === "accept" ? "success" : "info",
				title: action === "accept" ? `Connected with ${displayName}` : `Canceled request to ${displayName}`
			});
			await fetchDiscovery(null, { force: true });
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Action failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setBusyId(null);
		}
	};
	const advancedFilterCount = Number(Boolean(boothMode)) + Number(Boolean(intent)) + Number(onlyShared);
	const hasActiveFilters = Boolean(debouncedQuery || category !== "all" || boothMode || intent || onlyShared);
	const resetFilters = () => {
		setSearchInput("");
		setDebouncedQuery("");
		setCategory("all");
		setBoothMode("");
		setIntent("");
		setOnlyShared(false);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Discover",
				description: "Find people who share your interests and favorite photobooth styles.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
						onClick: () => navigate("/match"),
						children: "Random Match"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						onClick: () => navigate("/connections/requests"),
						children: "Requests"
					})]
				})
			}),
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
									htmlFor: "discover-search",
									className: "sr-only",
									children: "Search by name, @username, bio, or interest"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
									className: "w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "discover-search",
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
							}), hasActiveFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								size: "sm",
								onClick: resetFilters,
								children: "Clear"
							}) : null]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tabs, {
						items: CATEGORY_TABS,
						activeId: category,
						onChange: setCategory,
						ariaLabel: "Filter discovery by interest category"
					}),
					showMoreFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-3 border-t border-hairline",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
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
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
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
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-3 pb-1.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									label: "Shared interests only",
									checked: onlyShared,
									onChange: setOnlyShared
								})
							})
						]
					}) : null
				]
			}),
			!loading && !error && totalMatching > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted",
				children: [
					"Showing ",
					items.length,
					" of ",
					totalMatching,
					" ",
					totalMatching === 1 ? "person" : "people"
				]
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Unable to load discovery feed",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: error }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
						onClick: () => void fetchDiscovery(null),
						children: "Retry"
					})]
				})
			}) : null,
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
				"aria-busy": "true",
				children: Array.from({ length: 6 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "w-12 h-12 rounded-xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-4 w-32" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3 w-24" })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-10 w-full" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-8 w-full" })
					]
				}, idx))
			}) : items.length === 0 && !error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, {
					className: "w-5 h-5",
					"aria-hidden": "true"
				}),
				title: hasActiveFilters ? "No one matches those filters" : "No people to discover right now",
				description: hasActiveFilters ? "Try a different search, category, or clear your filters." : "Only people who choose to appear in Discover show up here. You can update your interests anytime.",
				action: hasActiveFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: resetFilters,
					children: "Clear Filters"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/profile"),
					children: "Edit My Interests"
				}),
				secondaryAction: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/settings/privacy"),
					children: "Privacy Settings"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
				children: items.map((card) => {
					const availability = formatAvailabilityLabel(card.profile.availabilityStatus);
					const sharedIds = new Set(card.compatibility.sharedInterestIds);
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
										onMouseEnter: () => prefetchProfile(card.profile.username),
										onFocus: () => prefetchProfile(card.profile.username),
										onClick: () => navigate(buildUserProfilePath(card.profile.username)),
										"aria-label": `Open ${card.profile.displayName}'s profile`,
										className: "flex items-center gap-3 min-w-0 text-left group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
											displayName: card.profile.displayName,
											avatarUrl: card.profile.avatarUrl
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-base font-semibold text-ink truncate group-hover:underline",
												children: card.profile.displayName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-mono text-muted truncate",
												children: [
													"@",
													card.profile.username,
													availability ? ` · ${availability}` : ""
												]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-xs font-semibold text-ink tabular-nums shrink-0",
										children: [card.compatibility.score, "%"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5 text-xs text-ink-secondary",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
										className: "w-3.5 h-3.5 text-shutter shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: card.compatibility.reasons.length > 0 ? card.compatibility.reasons.slice(0, 2).join(" · ") : CONNECTION_INTENT_LABELS[card.profile.connectionIntent] ?? "Member"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted leading-relaxed line-clamp-2 min-h-[2.5rem]",
									children: card.profile.bio || "No intro added yet."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-1.5",
									children: [card.profile.interests.slice(0, 3).map((interest) => {
										const isShared = sharedIds.has(interest.id);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: ["px-2 py-0.5 rounded-md text-xs border", isShared ? "bg-subtle border-shutter text-ink font-medium" : "bg-canvas border-hairline text-muted"].join(" "),
											children: interest.label
										}, interest.id);
									}), card.profile.interests.length > 3 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-mono text-muted self-center pl-1",
										children: ["+", card.profile.interests.length - 3]
									}) : null]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-hairline space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									card.relationship === "none" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "primary",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-3.5 h-3.5" }),
										onClick: () => setConnectTarget({
											username: card.profile.username,
											displayName: card.profile.displayName
										}),
										children: "Connect"
									}) : null,
									card.relationship === "pending_outgoing" && card.pendingRequestId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "secondary",
										loading: busyId === card.pendingRequestId,
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }),
										onClick: () => handleQuickRequestAction(card.pendingRequestId, "cancel", card.profile.displayName),
										children: "Cancel Request"
									}) : null,
									card.relationship === "pending_incoming" && card.pendingRequestId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "primary",
										loading: busyId === card.pendingRequestId,
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
										onClick: () => handleQuickRequestAction(card.pendingRequestId, "accept", card.profile.displayName),
										children: "Accept Request"
									}) : null,
									card.relationship === "connected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 text-xs font-medium text-consent pr-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										}), "Connected"]
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										"aria-label": `View profile of ${card.profile.displayName}`,
										onMouseEnter: () => prefetchProfile(card.profile.username),
										onFocus: () => prefetchProfile(card.profile.username),
										onClick: () => navigate(buildUserProfilePath(card.profile.username)),
										children: "View Profile"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs text-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: card.profile.preferredBoothModes.length > 0 ? BOOTH_MODE_LABELS[card.profile.preferredBoothModes[0]] ?? card.profile.preferredBoothModes[0] : "Studio member"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-label": `Report ${card.profile.displayName}`,
										onClick: () => setReportTarget({
											username: card.profile.username,
											displayName: card.profile.displayName
										}),
										className: "hover:text-ink transition-colors cursor-pointer inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
											className: "w-3 h-3",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Report" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-label": `Block ${card.profile.displayName}`,
										onClick: () => setBlockTarget({
											username: card.profile.username,
											displayName: card.profile.displayName
										}),
										className: "hover:text-danger transition-colors cursor-pointer inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, {
											className: "w-3 h-3",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Block" })]
									})]
								})]
							})]
						})]
					}, card.userId);
				})
			}), nextCursor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-center pt-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					loading: loadingMore,
					onClick: () => void fetchDiscovery(nextCursor),
					children: "Load More Profiles"
				})
			}) : null] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SendRequestModal, {
				open: Boolean(connectTarget),
				targetUsername: connectTarget?.username ?? null,
				targetDisplayName: connectTarget?.displayName ?? "",
				onClose: () => setConnectTarget(null),
				onCompleted: () => {
					invalidateDiscoveryCaches();
					fetchDiscovery(null, { force: true });
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlockUserModal, {
				open: Boolean(blockTarget),
				targetUsername: blockTarget?.username ?? null,
				targetDisplayName: blockTarget?.displayName ?? "",
				onClose: () => setBlockTarget(null),
				onBlocked: () => {
					invalidateDiscoveryCaches();
					fetchDiscovery(null, { force: true });
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
				open: Boolean(reportTarget),
				targetUsername: reportTarget?.username ?? null,
				targetDisplayName: reportTarget?.displayName ?? "",
				onClose: () => setReportTarget(null),
				onSubmitted: (blocked) => {
					if (blocked) {
						invalidateDiscoveryCaches();
						fetchDiscovery(null, { force: true });
					}
				}
			})
		]
	});
}
export { DiscoverPage };

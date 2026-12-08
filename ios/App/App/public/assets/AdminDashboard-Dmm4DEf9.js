import { $t as ChevronRight, B as Search, F as ShieldAlert, G as RefreshCw, Ht as EyeOff, Kt as Copy, M as ShieldOff, N as ShieldCheck, U as RotateCcw, Vt as Eye, _t as LayoutDashboard, ct as Menu, d as UserCog, en as ChevronLeft, ft as LogOut, hn as ArrowLeft, in as ChartColumn, j as Shield, jt as Gavel, lt as Mail, nt as Moon, o as Users, pn as ArrowUpRight, t as X, vn as Activity, x as Sun, yn as require_react, yt as KeyRound, zt as FileText } from "./vendor-icons-T4_T01LK.js";
import { G as useToast, H as Button, I as Alert, J as REPORT_STATUS_LABELS, R as Input, V as Modal, W as BrandWordmark, X as VALID_ACCOUNT_STATUSES, Y as REPORT_TARGET_TYPE_LABELS, _t as Link, ht as useTheme, n as Skeleton, ot as useAuth, t as EmptyState, tt as REPORT_CATEGORY_LABELS, vt as useRouter, z as Textarea } from "./index-BqIhJs7s.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
// src/lib/admin.ts
/**
* Pure deterministic domain logic for DuetBooth Phase 15:
* Admin Dashboard & Platform Management (v1.5.0)
*
* - Strict administrator-only RBAC evaluation (moderators are excluded)
* - Role change validation & last-active-admin protection
* - Account disable / restore eligibility validation (preserving 18+ enforcement)
* - Pagination, search, date-range, and reason validation
* - Safe email masking & secret-free system health report shaping
*/
var import_react = require_react();
var VALID_ADMIN_ANALYTICS_RANGES = [
	"7d",
	"30d",
	"90d"
];
var VALID_ADMIN_USER_STATUS_FILTERS = ["all", ...VALID_ACCOUNT_STATUSES];
var VALID_ADMIN_AUDIT_OUTCOMES = [
	"all",
	"allowed",
	"denied",
	"completed"
];
// src/pages/admin/AdminChart.tsx
var import_jsx_runtime = require_jsx_runtime();
var ACCENT_FILL = {
	shutter: "fill-shutter",
	cobalt: "fill-cobalt",
	consent: "fill-consent"
};
/**
* Clean, zero-dependency SVG bar chart that renders strictly from real PostgreSQL
* aggregate buckets. Never invents or extrapolates missing historical data.
*/
function AdminBarChart({ title, subtitle, data, accentColor = "shutter", emptyMessage = "No recorded database activity during this period." }) {
	const total = data.reduce((sum, item) => sum + item.count, 0);
	const maxVal = data.reduce((max, item) => Math.max(max, item.count), 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-hairline bg-surface p-5 flex flex-col gap-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start justify-between gap-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-base font-semibold text-ink tracking-tight",
					children: title
				}), subtitle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted mt-0.5",
					children: subtitle
				}) : null]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "text-right shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-xl font-semibold font-mono tabular-nums text-ink",
					children: total.toLocaleString()
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-xs text-muted",
					children: "Total"
				})]
			})]
		}), data.length === 0 || maxVal === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-40 rounded-xl bg-subtle/60 border border-hairline flex items-center justify-center px-4 text-center",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted max-w-xs",
				children: emptyMessage
			})
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-full overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					role: "img",
					"aria-label": `${title}: ${total} total across ${data.length} active days`,
					viewBox: `0 0 ${Math.max(360, data.length * 28)} 150`,
					className: "w-full h-40",
					preserveAspectRatio: "none",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
							x1: "0",
							y1: "20",
							x2: Math.max(360, data.length * 28),
							y2: "20",
							stroke: "currentColor",
							className: "text-hairline",
							strokeWidth: "1"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
							x1: "0",
							y1: "75",
							x2: Math.max(360, data.length * 28),
							y2: "75",
							stroke: "currentColor",
							className: "text-hairline",
							strokeWidth: "1",
							strokeDasharray: "3 3"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
							x1: "0",
							y1: "130",
							x2: Math.max(360, data.length * 28),
							y2: "130",
							stroke: "currentColor",
							className: "text-hairline-strong",
							strokeWidth: "1"
						}),
						data.map((point, idx) => {
							const slotWidth = Math.max(360, data.length * 28) / data.length;
							const barWidth = Math.max(8, Math.min(26, slotWidth * .62));
							const x = idx * slotWidth + (slotWidth - barWidth) / 2;
							const height = Math.max(4, point.count / maxVal * 108);
							const y = 130 - height;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
								x,
								y,
								width: barWidth,
								height,
								rx: "3",
								className: `${ACCENT_FILL[accentColor]} opacity-85 hover:opacity-100 transition-opacity`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [
									point.date,
									": ",
									point.count
								] })
							}) }, point.date);
						})
					]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between text-[11px] font-mono tabular-nums text-muted pt-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data[0]?.date }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Peak ",
						maxVal.toLocaleString(),
						" / day"
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data[data.length - 1]?.date })
				]
			})]
		})]
	});
}
// src/pages/admin/types.ts
function formatAdminDate(iso) {
	if (!iso) return "Never";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "Unknown";
	return d.toLocaleDateString(void 0, {
		year: "numeric",
		month: "short",
		day: "numeric"
	});
}
function formatAdminDateTime(iso) {
	if (!iso) return "Never";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "Unknown";
	return d.toLocaleString(void 0, {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function getStatusTextTone(status) {
	switch (status) {
		case "active":
		case "operational":
		case "completed":
		case "allowed":
		case "resolved": return "text-consent";
		case "restricted":
		case "degraded":
		case "reviewing":
		case "needs_more_review":
		case "not_configured": return "text-warning";
		case "suspended":
		case "disabled":
		case "deleted":
		case "unavailable":
		case "denied":
		case "open": return "text-danger";
		default: return "text-muted";
	}
}
function formatStatusLabel(status) {
	return status.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}
// src/pages/admin/AdminAnalyticsSection.tsx
function AdminAnalyticsSection() {
	const { apiFetch } = useAuth();
	const [range, setRange] = (0, import_react.useState)("30d");
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const loadAnalytics = (0, import_react.useCallback)(async (selectedRange) => {
		setLoading(true);
		setError(null);
		try {
			const res = await apiFetch(`/api/admin/analytics?range=${selectedRange}`);
			setData(res);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load platform analytics.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		loadAnalytics(range);
	}, [loadAnalytics, range]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl sm:text-3xl font-semibold tracking-tight text-ink",
					children: "Activity & Analytics"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted mt-1",
					children: [
						"Privacy-conscious platform aggregates directly from Cloud SQL. Private messages and media contents are never inspected.",
						" ",
						data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-xs",
							children: [
								data.periodLabel,
								" · Updated ",
								formatAdminDateTime(data.generatedAt)
							]
						}) : null
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "group",
						"aria-label": "Analytics timeframe",
						className: "inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline",
						children: VALID_ADMIN_ANALYTICS_RANGES.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setRange(opt),
							className: ["px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap", range === opt ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
							children: opt.toUpperCase()
						}, opt))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						loading,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
						onClick: () => void loadAnalytics(range),
						children: "Refresh"
					})]
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load analytics",
				children: error
			}) : null,
			loading && !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: Array.from({ length: 7 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-hairline bg-surface p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3.5 w-24" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-8 w-20" })]
				}, i))
			}) : data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Registrations"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.totals.registrations.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: data.periodLabel
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Active Accounts in Period"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.totals.activeUsersInPeriod.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: "Recorded last_active_at"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "New Connections"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.totals.connections.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: "Mutual connections formed"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Online Sessions"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.totals.sessions.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: "Dual booth & live sessions"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Photobooth Captures"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.totals.photoboothCaptures.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted mt-1 font-mono tabular-nums",
								children: [
									data.totals.soloCaptures,
									" solo · ",
									data.totals.dualCaptures,
									" dual"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Feed Posts"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.totals.feedPosts.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: "Non-deleted posts published"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5 sm:col-span-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Messaging Volume (Counts Only)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.totals.messagesSent.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: data.methodologyNotes.messages
							})
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Account Registration Trends",
						subtitle: data.periodLabel,
						data: data.series.registrations,
						accentColor: "shutter"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Daily Active Users (by last_active_at)",
						subtitle: data.methodologyNotes.dailyActiveUsers,
						data: data.series.dailyActiveUsers,
						accentColor: "consent"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Connections Formed",
						subtitle: data.periodLabel,
						data: data.series.connections,
						accentColor: "cobalt"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Online Sessions",
						subtitle: data.periodLabel,
						data: data.series.sessions,
						accentColor: "shutter"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Photobooth Captures",
						subtitle: `Active photos saved (${data.periodLabel})`,
						data: data.series.photoboothCaptures,
						accentColor: "cobalt"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Feed Posts & Messaging Volume",
						subtitle: `Messaging aggregate totals (${data.periodLabel})`,
						data: data.series.messages,
						accentColor: "consent"
					})
				]
			})] }) : null
		]
	});
}
// src/pages/admin/AdminAuditLogsSection.tsx
function AdminAuditLogsSection() {
	const { apiFetch } = useAuth();
	const [eventType, setEventType] = (0, import_react.useState)("all");
	const [outcome, setOutcome] = (0, import_react.useState)("all");
	const [actorInput, setActorInput] = (0, import_react.useState)("");
	const [appliedActor, setAppliedActor] = (0, import_react.useState)("");
	const [fromDate, setFromDate] = (0, import_react.useState)("");
	const [toDate, setToDate] = (0, import_react.useState)("");
	const [page, setPage] = (0, import_react.useState)(1);
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const loadLogs = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			const params = new URLSearchParams();
			params.set("page", String(page));
			params.set("pageSize", "25");
			if (eventType !== "all") params.set("eventType", eventType);
			if (outcome !== "all") params.set("outcome", outcome);
			if (appliedActor.trim()) params.set("actor", appliedActor.trim());
			if (fromDate) params.set("fromDate", fromDate);
			if (toDate) params.set("toDate", toDate);
			const res = await apiFetch(`/api/admin/audit-logs?${params.toString()}`);
			setData(res);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load audit logs.");
		} finally {
			setLoading(false);
		}
	}, [
		apiFetch,
		appliedActor,
		eventType,
		fromDate,
		outcome,
		page,
		toDate
	]);
	(0, import_react.useEffect)(() => {
		loadLogs();
	}, [loadLogs]);
	const handleActorSearch = (e) => {
		e.preventDefault();
		setPage(1);
		setAppliedActor(actorInput);
	};
	const handleReset = () => {
		setEventType("all");
		setOutcome("all");
		setActorInput("");
		setAppliedActor("");
		setFromDate("");
		setToDate("");
		setPage(1);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl sm:text-3xl font-semibold tracking-tight text-ink",
					children: "Audit Logs"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted mt-1",
					children: [
						"Read-only record of administrative, role, security, and moderation events stored in",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-xs",
							children: "safety_audit_events"
						}),
						". Audit logs cannot be edited or deleted."
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					size: "sm",
					loading,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
					onClick: () => void loadLogs(),
					children: "Refresh"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-hairline bg-surface p-4 sm:p-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleActorSearch,
					className: "flex flex-wrap items-end gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full sm:w-auto sm:flex-[1_1_180px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "audit-event-type",
								className: "block text-xs font-medium text-muted mb-1",
								children: "Event type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								id: "audit-event-type",
								value: eventType,
								onChange: (e) => {
									setEventType(e.target.value);
									setPage(1);
								},
								className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "All event types"
								}), (data?.availableEventTypes ?? []).map((type) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: type,
									children: formatStatusLabel(type)
								}, type))]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full sm:w-auto sm:flex-[1_1_140px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "audit-outcome",
								className: "block text-xs font-medium text-muted mb-1",
								children: "Outcome"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								id: "audit-outcome",
								value: outcome,
								onChange: (e) => {
									setOutcome(e.target.value);
									setPage(1);
								},
								className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt",
								children: VALID_ADMIN_AUDIT_OUTCOMES.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: opt,
									children: opt === "all" ? "All outcomes" : formatStatusLabel(opt)
								}, opt))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full sm:w-auto sm:flex-[2_1_220px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "audit-actor",
								className: "block text-xs font-medium text-muted mb-1",
								children: "Actor or target user"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "audit-actor",
									type: "search",
									value: actorInput,
									onChange: (e) => setActorInput(e.target.value),
									placeholder: "@username or UUID",
									className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong focus:border-cobalt"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									variant: "primary",
									size: "md",
									"aria-label": "Search audit actor",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4" }),
									children: "Go"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full sm:w-auto sm:flex-[1_1_155px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "audit-from",
								className: "block text-xs font-medium text-muted mb-1",
								children: "From date"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "audit-from",
								type: "date",
								value: fromDate,
								onChange: (e) => {
									setFromDate(e.target.value);
									setPage(1);
								},
								className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-full sm:w-auto sm:flex-[1_1_155px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "audit-to",
								className: "block text-xs font-medium text-muted mb-1",
								children: "To date"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "audit-to",
								type: "date",
								value: toDate,
								onChange: (e) => {
									setToDate(e.target.value);
									setPage(1);
								},
								className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "ghost",
								size: "md",
								onClick: handleReset,
								children: "Reset"
							})
						})
					]
				})
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load audit logs",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-hairline bg-surface overflow-hidden",
				children: loading && !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-5 space-y-3",
					children: Array.from({ length: 6 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-12 w-full" }, i))
				}) : data && data.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-5 h-5" }),
						title: "No matching audit events",
						description: "Adjust your filters to view recorded security, role, and moderation events.",
						action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: handleReset,
							children: "Clear Filters"
						})
					})
				}) : data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden md:block overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-hairline bg-subtle/50 text-xs font-medium text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Timestamp"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Event"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Outcome"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Actor"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Target"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Recorded Reason / Summary"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-hairline text-sm",
								children: data.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-subtle/40 transition-colors align-top",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs font-mono tabular-nums text-muted whitespace-nowrap",
											children: formatAdminDateTime(item.createdAt)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs font-medium text-ink whitespace-nowrap",
											children: formatStatusLabel(item.eventType)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 whitespace-nowrap",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-xs font-semibold ${getStatusTextTone(item.outcome)}`,
												children: formatStatusLabel(item.outcome)
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs font-mono text-ink-secondary whitespace-nowrap",
											children: item.actorUsername ? `@${item.actorUsername}` : item.actorUserId ? item.actorUserId.slice(0, 8) : "system"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs font-mono text-ink-secondary whitespace-nowrap",
											children: item.targetUsername ? `@${item.targetUsername}` : item.targetUserId ? item.targetUserId.slice(0, 8) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4 text-xs text-muted max-w-md",
											children: [
												item.reason ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-ink-secondary",
													children: item.reason
												}) : null,
												typeof item.metadata.previousRole === "string" && typeof item.metadata.nextRole === "string" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "font-mono text-[11px] mt-0.5",
													children: [
														"Role: ",
														item.metadata.previousRole,
														" → ",
														item.metadata.nextRole
													]
												}) : null,
												typeof item.metadata.previousStatus === "string" && typeof item.metadata.nextStatus === "string" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "font-mono text-[11px] mt-0.5",
													children: [
														"Standing: ",
														item.metadata.previousStatus,
														" → ",
														item.metadata.nextStatus
													]
												}) : null,
												!item.reason && !item.metadata.previousRole && !item.metadata.previousStatus && typeof item.metadata.path === "string" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "font-mono text-[11px]",
													children: ["Path: ", item.metadata.path]
												}) : null
											]
										})
									]
								}, item.id))
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "md:hidden divide-y divide-hairline",
						children: data.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 space-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold text-ink",
										children: formatStatusLabel(item.eventType)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-semibold ${getStatusTextTone(item.outcome)}`,
										children: formatStatusLabel(item.outcome)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-[11px] font-mono tabular-nums text-muted",
									children: [
										formatAdminDateTime(item.createdAt),
										" · Actor:",
										" ",
										item.actorUsername ? `@${item.actorUsername}` : "system",
										item.targetUsername ? ` · Target: @${item.targetUsername}` : ""
									]
								}),
								item.reason ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-ink-secondary",
									children: item.reason
								}) : null
							]
						}, item.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 border-t border-hairline bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono tabular-nums",
							children: [
								"Page ",
								data.pagination.page,
								" of ",
								data.pagination.totalPages,
								" ·",
								" ",
								data.pagination.totalCount.toLocaleString(),
								" event",
								data.pagination.totalCount === 1 ? "" : "s"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								disabled: page <= 1 || loading,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "w-3.5 h-3.5" }),
								onClick: () => setPage((p) => Math.max(1, p - 1)),
								children: "Previous"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								disabled: page >= data.pagination.totalPages || loading,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5" }),
								onClick: () => setPage((p) => p + 1),
								children: "Next"
							})]
						})]
					})
				] }) : null
			})
		]
	});
}
// src/pages/admin/AdminHealthSection.tsx
function AdminHealthSection() {
	const { apiFetch } = useAuth();
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const runHealthCheck = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			const res = await apiFetch("/api/admin/health");
			setData(res);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to complete system health check.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		runHealthCheck();
	}, [runHealthCheck]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl sm:text-3xl font-semibold tracking-tight text-ink",
					children: "System Health"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted mt-1",
					children: "Live server-side subsystem diagnostics. Credentials, keys, connection strings, and environment values are never exposed."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					size: "md",
					loading,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
					onClick: () => void runHealthCheck(),
					children: "Run Health Check"
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Health check failed",
				children: error
			}) : null,
			loading && !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-24 w-full" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 gap-4",
					children: Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-32 w-full" }, i))
				})]
			}) : data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-hairline bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-medium text-muted",
							children: "Overall Platform Status"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `text-2xl font-semibold ${getStatusTextTone(data.overallStatus)}`,
							children: formatStatusLabel(data.overallStatus)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs text-muted font-mono tabular-nums",
							children: [
								"App version v",
								data.appVersion,
								" · Readiness: ",
								formatStatusLabel(data.readinessStatus)
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sm:text-right text-xs text-muted space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: "Last completed health check" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "font-mono tabular-nums text-ink",
						children: formatAdminDateTime(data.checkedAt)
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-4",
				children: data.services.map((service) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-hairline bg-surface p-5 flex flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-ink",
								children: service.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-xs font-semibold shrink-0 ${getStatusTextTone(service.status)}`,
								children: formatStatusLabel(service.status)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-ink-secondary leading-relaxed",
							children: service.summary
						}),
						service.metrics && Object.keys(service.metrics).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-auto pt-2 border-t border-hairline flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-muted",
							children: Object.entries(service.metrics).map(([key, val]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								key,
								": ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-ink font-medium",
									children: String(val)
								})
							] }, key))
						}) : null
					]
				}, service.id))
			})] }) : null
		]
	});
}
// src/pages/admin/AdminModerationSection.tsx
function AdminModerationSection() {
	const { apiFetch } = useAuth();
	const { navigate } = useRouter();
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const loadSummary = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			const res = await apiFetch("/api/admin/moderation/summary");
			setData(res);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load moderation summary.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		loadSummary();
	}, [loadSummary]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl sm:text-3xl font-semibold tracking-tight text-ink",
					children: "Reports & Moderation"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted mt-1",
					children: [
						"High-level queue visibility connected directly to the dedicated Trust & Safety Moderation Console. Report-scoped evidence review remains exclusively inside",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-xs",
							children: "/moderation"
						}),
						"."
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						loading,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
						onClick: () => void loadSummary(),
						children: "Refresh"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						size: "md",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-4 h-4" }),
						onClick: () => navigate("/moderation"),
						children: "Open Moderation Console"
					})]
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load moderation summary",
				children: error
			}) : null,
			loading && !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-hairline bg-surface p-5 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3.5 w-24" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-8 w-16" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3 w-32" })
					]
				}, i))
			}) : data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Pending Reports"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `text-3xl font-semibold font-mono tabular-nums mt-1 ${data.pendingReportCount > 0 ? "text-danger" : "text-consent"}`,
								children: data.pendingReportCount.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted mt-1 font-mono tabular-nums",
								children: [
									data.countsByStatus.open,
									" open · ",
									data.countsByStatus.reviewing,
									" reviewing ·",
									" ",
									data.countsByStatus.needs_more_review,
									" escalated"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Resolved & Dismissed"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-3xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: (data.countsByStatus.resolved + data.countsByStatus.dismissed).toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted mt-1 font-mono tabular-nums",
								children: [
									data.countsByStatus.resolved,
									" resolved · ",
									data.countsByStatus.dismissed,
									" dismissed"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Restricted & Suspended"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-3xl font-semibold font-mono tabular-nums text-warning mt-1",
								children: (data.restrictedAccountsCount + data.suspendedAccountsCount).toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted mt-1 font-mono tabular-nums",
								children: [
									data.restrictedAccountsCount,
									" restricted · ",
									data.suspendedAccountsCount,
									" suspended"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Disabled Accounts"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-3xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.disabledAccountsCount.toLocaleString()
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: "Permanently blocked from sign-in"
							})
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-hairline bg-surface overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-4 border-b border-hairline flex items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold text-ink",
						children: "Recent Report Metadata"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted mt-0.5",
						children: "Summary metadata only. Open the Moderation Console to review report details or take scoped enforcement actions."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "sm",
						onClick: () => navigate("/moderation"),
						children: "Review Queue"
					})]
				}), data.recentReports.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-5 h-5" }),
						title: "No reports recorded",
						description: "Submitted safety reports will appear here with status summaries."
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden md:block overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left border-collapse",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-hairline bg-subtle/50 text-xs font-medium text-muted",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Status"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Category"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Target Type"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Reported Account"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Submitted"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-hairline text-sm",
							children: data.recentReports.map((report) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-subtle/40 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `text-xs font-semibold ${getStatusTextTone(report.status)}`,
											children: REPORT_STATUS_LABELS[report.status] ?? report.status
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs text-ink",
										children: REPORT_CATEGORY_LABELS[report.category] ?? report.category
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs text-muted",
										children: REPORT_TARGET_TYPE_LABELS[report.targetType] ?? report.targetType
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs font-mono text-ink",
										children: report.reportedUsername ? `@${report.reportedUsername}` : "unavailable"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs font-mono tabular-nums text-muted",
										children: formatAdminDateTime(report.createdAt)
									})
								]
							}, report.reportId))
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "md:hidden divide-y divide-hairline",
					children: data.recentReports.map((report) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-xs font-semibold ${getStatusTextTone(report.status)}`,
									children: REPORT_STATUS_LABELS[report.status] ?? report.status
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-mono tabular-nums text-muted",
									children: formatAdminDateTime(report.createdAt)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-sm font-medium text-ink",
								children: REPORT_CATEGORY_LABELS[report.category] ?? report.category
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted font-mono",
								children: [
									REPORT_TARGET_TYPE_LABELS[report.targetType] ?? report.targetType,
									" ·",
									" ",
									report.reportedUsername ? `@${report.reportedUsername}` : "unavailable"
								]
							})
						]
					}, report.reportId))
				})] })]
			})] }) : null
		]
	});
}
// src/pages/admin/AdminOverviewSection.tsx
function StatCard({ label, value, sublabel, tone = "default", to }) {
	const body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-hairline bg-surface p-5 h-full flex flex-col justify-between gap-3 hover:border-hairline-strong transition-colors",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-xs font-medium text-muted",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `text-3xl font-semibold font-mono tabular-nums tracking-tight ${tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : tone === "consent" ? "text-consent" : "text-ink"}`,
				children: value.toLocaleString()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-xs text-muted",
				children: sublabel
			})
		]
	});
	if (to) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to,
		className: "block focus-visible:outline-none",
		children: body
	});
	return body;
}
function AdminOverviewSection() {
	const { apiFetch } = useAuth();
	const [days, setDays] = (0, import_react.useState)(30);
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const loadOverview = (0, import_react.useCallback)(async (selectedDays) => {
		setLoading(true);
		setError(null);
		try {
			const res = await apiFetch(`/api/admin/overview?days=${selectedDays}`);
			setData(res);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load platform overview.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		loadOverview(days);
	}, [days, loadOverview]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl sm:text-3xl font-semibold tracking-tight text-ink",
					children: "Platform Overview"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted mt-1",
					children: [
						"Live aggregated metrics from Cloud SQL PostgreSQL.",
						" ",
						data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-xs",
							children: [
								data.periodLabel,
								" · Updated ",
								formatAdminDateTime(data.generatedAt)
							]
						}) : null
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "group",
						"aria-label": "Chart reporting period",
						className: "inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline",
						children: [7, 30].map((windowDays) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setDays(windowDays),
							className: ["px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap", days === windowDays ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
							children: [
								"Last ",
								windowDays,
								"d"
							]
						}, windowDays))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						loading,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
						onClick: () => void loadOverview(days),
						children: "Refresh"
					})]
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load overview metrics",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						onClick: () => void loadOverview(days),
						children: "Try Again"
					})]
				})
			}) : null,
			loading && !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: Array.from({ length: 8 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-hairline bg-surface p-5 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3.5 w-28" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-8 w-20" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-3 w-36" })
					]
				}, idx))
			}) : data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Key platform metrics",
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Total Registered Accounts",
						value: data.stats.totalRegisteredAccounts,
						sublabel: "All accounts in PostgreSQL",
						to: "/admin/users"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Active Accounts",
						value: data.stats.activeAccounts,
						sublabel: "Accounts in active standing",
						tone: "consent",
						to: "/admin/users"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Restricted & Suspended",
						value: data.stats.restrictedOrSuspendedAccounts,
						sublabel: `${data.stats.disabledAccounts.toLocaleString()} permanently disabled`,
						tone: data.stats.restrictedOrSuspendedAccounts > 0 ? "warning" : "default",
						to: "/admin/users"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: days === 7 ? "New Registrations (7d)" : "New Registrations (30d)",
						value: days === 7 ? data.stats.newRegistrations7d : data.stats.newRegistrations30d,
						sublabel: days === 7 ? `${data.stats.newRegistrations30d.toLocaleString()} in last 30 days` : `${data.stats.newRegistrations7d.toLocaleString()} in last 7 days`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Active Connections",
						value: data.stats.activeConnections,
						sublabel: "Confirmed mutual pairs"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Current Active Sessions",
						value: data.stats.currentActiveSessions,
						sublabel: "Pending, ready, or live rooms"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Published Feed Posts",
						value: data.stats.publishedFeedPosts,
						sublabel: "Active non-deleted posts"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Pending Reports",
						value: data.stats.pendingReports,
						sublabel: "Open, reviewing, or escalated",
						tone: data.stats.pendingReports > 0 ? "danger" : "consent",
						to: "/admin/moderation"
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Historical activity charts",
				className: "grid grid-cols-1 lg:grid-cols-3 gap-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Registrations by Day",
						subtitle: data.periodLabel,
						data: data.charts.registrationsByDay,
						accentColor: "shutter",
						emptyMessage: "No new account registrations recorded in this timeframe."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Photobooth Sessions by Day",
						subtitle: data.periodLabel,
						data: data.charts.sessionsByDay,
						accentColor: "cobalt",
						emptyMessage: "No online sessions recorded in this timeframe."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminBarChart, {
						title: "Feed Posts Published by Day",
						subtitle: data.periodLabel,
						data: data.charts.postsByDay,
						accentColor: "consent",
						emptyMessage: "No published feed posts recorded in this timeframe."
					})
				]
			})] }) : null
		]
	});
}
// src/pages/admin/AdminShell.tsx
var ADMIN_NAV_ITEMS = [
	{
		id: "overview",
		label: "Overview",
		path: "/admin",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutDashboard, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		})
	},
	{
		id: "users",
		label: "Users",
		path: "/admin/users",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		})
	},
	{
		id: "staff",
		label: "Staff & Roles",
		path: "/admin/staff",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCog, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		})
	},
	{
		id: "moderation",
		label: "Reports & Moderation",
		path: "/admin/moderation",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		})
	},
	{
		id: "analytics",
		label: "Analytics",
		path: "/admin/analytics",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		})
	},
	{
		id: "health",
		label: "System Health",
		path: "/admin/health",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		})
	},
	{
		id: "audit",
		label: "Audit Logs",
		path: "/admin/audit",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
			className: "w-4 h-4 shrink-0",
			"aria-hidden": "true"
		})
	}
];
var ADMIN_SECTION_TITLES = {
	overview: "Overview",
	users: "User Management",
	staff: "Staff & Roles",
	moderation: "Reports & Moderation",
	analytics: "Activity & Analytics",
	health: "System Health",
	audit: "Audit Logs"
};
function AdminShell({ section, children }) {
	const { route, navigate } = useRouter();
	const { isDarkroom, toggleTheme } = useTheme();
	const { accountBundle, logout } = useAuth();
	const { pushToast } = useToast();
	const [drawerOpen, setDrawerOpen] = (0, import_react.useState)(false);
	const closeBtnRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setDrawerOpen(false);
	}, [route.pathname]);
	(0, import_react.useEffect)(() => {
		if (!drawerOpen) return;
		closeBtnRef.current?.focus();
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const onKeyDown = (event) => {
			if (event.key === "Escape") setDrawerOpen(false);
		};
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			document.body.style.overflow = prevOverflow;
		};
	}, [drawerOpen]);
	const adminHandle = accountBundle?.profile?.username ? `@${accountBundle.profile.username}` : accountBundle?.account.email ?? "Administrator";
	const handleSignOut = async () => {
		await logout();
		setDrawerOpen(false);
		pushToast({
			tone: "info",
			title: "Signed out"
		});
		navigate("/");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-canvas text-ink flex flex-col lg:flex-row",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
				href: "#admin-main-content",
				className: "sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-shutter focus:text-shutter-ink text-sm font-medium",
				children: "Skip to admin content"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				"aria-label": "Administrator sidebar",
				className: "hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface border-r border-hairline",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-16 px-6 flex items-center justify-between border-b border-hairline",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, { to: "/admin" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						"aria-label": "Admin sections",
						className: "flex-1 px-3 py-5 space-y-1 overflow-y-auto",
						children: ADMIN_NAV_ITEMS.map((item) => {
							const isActive = section === item.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: item.path,
								"aria-current": isActive ? "page" : void 0,
								className: ["min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap", isActive ? "bg-subtle text-ink" : "text-muted hover:text-ink hover:bg-subtle/60"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: isActive ? "text-shutter" : "text-muted",
									children: item.icon
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: item.label
								})]
							}, item.id);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3 py-4 border-t border-hairline space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/moderation",
								className: "min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
									className: "w-4 h-4 shrink-0 text-cobalt",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: "Moderation Console"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/home",
								className: "min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
									className: "w-4 h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: "Return to DuetBooth"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: toggleTheme,
								"aria-label": isDarkroom ? "Switch to Warm Studio Light theme" : "Switch to Darkroom Capture Mode",
								className: "w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 cursor-pointer whitespace-nowrap",
								children: [isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
									className: "w-4 h-4 shrink-0 text-warning",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
									className: "w-4 h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDarkroom ? "Studio Light" : "Darkroom Mode" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleSignOut,
								className: "w-full min-h-10 px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 transition-colors duration-150 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
									className: "w-4 h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign Out" })]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-w-0 flex flex-col",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "sticky top-0 z-30 h-14 lg:h-16 bg-surface/95 backdrop-blur-sm border-b border-hairline px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setDrawerOpen(true),
								"aria-label": "Open admin navigation",
								"aria-expanded": drawerOpen,
								className: "lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-lg text-ink hover:bg-subtle transition-colors cursor-pointer shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
								"aria-label": "Breadcrumb",
								className: "flex items-center gap-2 text-sm min-w-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/admin",
										className: "text-muted hover:text-ink transition-colors whitespace-nowrap shrink-0",
										children: "Admin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted",
										"aria-hidden": "true",
										children: "/"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-ink truncate",
										children: ADMIN_SECTION_TITLES[section]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 text-xs text-muted shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline font-mono text-ink truncate max-w-[180px]",
									title: adminHandle,
									children: adminHandle
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline",
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-shutter whitespace-nowrap",
									children: "Administrator"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: toggleTheme,
									"aria-label": isDarkroom ? "Switch to Warm Studio Light theme" : "Switch to Darkroom Capture Mode",
									className: "lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
									children: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
										className: "w-4 h-4 text-warning",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
										className: "w-4 h-4",
										"aria-hidden": "true"
									})
								})
							]
						})]
					}),
					drawerOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "lg:hidden fixed inset-0 z-50 flex bg-black/45",
						role: "presentation",
						onMouseDown: (e) => {
							if (e.target === e.currentTarget) setDrawerOpen(false);
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "dialog",
							"aria-modal": "true",
							"aria-label": "Admin navigation menu",
							className: "w-72 max-w-[85vw] h-full bg-surface border-r border-hairline flex flex-col shadow-overlay",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "h-14 px-5 flex items-center justify-between border-b border-hairline",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, {
									to: "/admin",
									className: "text-lg"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									ref: closeBtnRef,
									type: "button",
									onClick: () => setDrawerOpen(false),
									"aria-label": "Close admin navigation",
									className: "inline-flex items-center justify-center w-10 h-10 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
										className: "w-5 h-5",
										"aria-hidden": "true"
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
								"aria-label": "Mobile admin sections",
								className: "flex-1 p-3 space-y-1 overflow-y-auto",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-3.5 py-2 mb-1 text-xs font-mono text-muted truncate border-b border-hairline",
										children: [adminHandle, " · Administrator"]
									}),
									ADMIN_NAV_ITEMS.map((item) => {
										const isActive = section === item.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: item.path,
											"aria-current": isActive ? "page" : void 0,
											className: ["min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors", isActive ? "bg-subtle text-ink" : "text-muted hover:text-ink hover:bg-subtle/60"].join(" "),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: isActive ? "text-shutter" : "text-muted",
												children: item.icon
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
										}, item.id);
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-3 mt-3 border-t border-hairline space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: "/moderation",
												className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
													className: "w-4 h-4 shrink-0 text-cobalt",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Moderation Console" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: "/home",
												className: "min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
													className: "w-4 h-4 shrink-0",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Return to DuetBooth" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: handleSignOut,
												className: "w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-muted hover:text-ink hover:bg-subtle/60 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
													className: "w-4 h-4 shrink-0",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign Out" })]
											})
										]
									})
								]
							})]
						})
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
						id: "admin-main-content",
						className: "flex-1 min-w-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8",
							children
						})
					})
				]
			})
		]
	});
}
// src/pages/admin/AdminStaffSection.tsx
function AdminStaffSection() {
	const { apiFetch, accountBundle } = useAuth();
	const { pushToast } = useToast();
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [lookupQuery, setLookupQuery] = (0, import_react.useState)("");
	const [lookupResults, setLookupResults] = (0, import_react.useState)([]);
	const [lookupLoading, setLookupLoading] = (0, import_react.useState)(false);
	const [roleModal, setRoleModal] = (0, import_react.useState)(null);
	const [nextRole, setNextRole] = (0, import_react.useState)("moderator");
	const [reason, setReason] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [modalError, setModalError] = (0, import_react.useState)(null);
	const currentAdminId = accountBundle?.account.id ?? "";
	const loadStaff = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			const res = await apiFetch("/api/admin/staff");
			setData(res);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load staff directory.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		loadStaff();
	}, [loadStaff]);
	const handleLookup = async (e) => {
		e.preventDefault();
		const q = lookupQuery.trim();
		if (!q) {
			setLookupResults([]);
			return;
		}
		setLookupLoading(true);
		try {
			const res = await apiFetch(`/api/admin/users?search=${encodeURIComponent(q)}&page=1&pageSize=8`);
			setLookupResults(res.items.filter((u) => u.accountStatus !== "deleted"));
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Search failed",
				description: err instanceof Error ? err.message : "Could not search accounts."
			});
		} finally {
			setLookupLoading(false);
		}
	};
	const openRoleModal = (user) => {
		setRoleModal(user);
		setNextRole(user.currentRole === "member" ? "moderator" : user.currentRole === "moderator" ? "admin" : "moderator");
		setReason("");
		setModalError(null);
	};
	const submitRoleChange = async () => {
		if (!roleModal) return;
		const trimmedReason = reason.trim();
		if (trimmedReason.length < 3) {
			setModalError("Provide a clear administrative reason (at least 3 characters).");
			return;
		}
		if (nextRole === roleModal.currentRole) {
			setModalError(`Select a role different from ${formatStatusLabel(roleModal.currentRole)}.`);
			return;
		}
		setSubmitting(true);
		setModalError(null);
		try {
			await apiFetch(`/api/admin/staff/${roleModal.userId}/role`, {
				method: "POST",
				body: JSON.stringify({
					role: nextRole,
					reason: trimmedReason
				})
			});
			pushToast({
				tone: "success",
				title: "Role updated",
				description: `${roleModal.label} is now ${formatStatusLabel(nextRole)}. Change logged to audit trail.`
			});
			setRoleModal(null);
			setLookupResults([]);
			setLookupQuery("");
			await loadStaff();
		} catch (err) {
			setModalError(err instanceof Error ? err.message : "Role update rejected.");
		} finally {
			setSubmitting(false);
		}
	};
	const isLastActiveAdmin = (member) => member.role === "admin" && member.accountStatus === "active" && (data?.summary.activeAdmins ?? 0) <= 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl sm:text-3xl font-semibold tracking-tight text-ink",
					children: "Staff & Roles"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted mt-1",
					children: "Manage platform Administrators and Moderators. Every privilege change requires confirmation, a recorded reason, and server-side RBAC enforcement."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					size: "sm",
					loading,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
					onClick: () => void loadStaff(),
					children: "Refresh"
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load staff",
				children: error
			}) : null,
			data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-3 gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Active Administrators"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.summary.activeAdmins
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-muted mt-1",
								children: [
									data.summary.totalAdmins,
									" total admin account",
									data.summary.totalAdmins === 1 ? "" : "s"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Moderators"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.summary.totalModerators
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: "Scoped strictly to /moderation"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-hairline bg-surface p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs font-medium text-muted",
								children: "Bootstrap Admin Entries"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-2xl font-semibold font-mono tabular-nums text-ink mt-1",
								children: data.summary.bootstrapConfiguredCount
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-muted mt-1",
								children: "Server-side verified-email ADMIN_BOOTSTRAP_EMAILS"
							})
						]
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-hairline bg-surface p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold text-ink",
						children: "Assign Staff Role to an Account"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted mt-0.5",
						children: "Search an existing verified 18+ account to promote to Moderator or Administrator. Self-promotion and removing the last active administrator are blocked on the server."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleLookup,
						className: "flex flex-col sm:flex-row gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "search",
							value: lookupQuery,
							onChange: (e) => setLookupQuery(e.target.value),
							placeholder: "Search by @username, display name, or email...",
							"aria-label": "Search account to assign staff role",
							className: "flex-1 min-h-10 px-3.5 py-2 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong focus:border-cobalt"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "primary",
							loading: lookupLoading,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4" }),
							children: "Find Account"
						})]
					}),
					lookupResults.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-hairline border border-hairline rounded-xl overflow-hidden",
						children: lookupResults.map((user) => {
							const isSelf = user.userId === currentAdminId;
							const label = user.username ? `@${user.username}` : user.emailMasked;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-medium text-ink truncate",
										children: user.displayName || label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs font-mono text-muted",
										children: [
											label,
											" · ",
											formatStatusLabel(user.role),
											" ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: getStatusTextTone(user.accountStatus),
												children: formatStatusLabel(user.accountStatus)
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "secondary",
									size: "sm",
									disabled: isSelf || user.ageVerificationStatus === "underage_blocked",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCog, { className: "w-3.5 h-3.5" }),
									onClick: () => openRoleModal({
										userId: user.userId,
										label,
										currentRole: user.role
									}),
									children: isSelf ? "Current Account" : "Change Role"
								})]
							}, user.userId);
						})
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-hairline bg-surface overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-4 border-b border-hairline flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold text-ink",
						children: "Current Administrators & Moderators"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-mono tabular-nums text-muted",
						children: data ? `${data.staff.length} staff` : ""
					})]
				}), loading && !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-5 space-y-3",
					children: Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-12 w-full" }, i))
				}) : data && data.staff.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-5 h-5" }),
						title: "No staff accounts found",
						description: "Administrators and moderators assigned in Cloud SQL will appear here."
					})
				}) : data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden md:block overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left border-collapse",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-hairline bg-subtle/50 text-xs font-medium text-muted",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Staff Member"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Role"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Standing"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Last Recorded Action"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4 text-right",
									children: "Manage"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-hairline text-sm",
							children: data.staff.map((member) => {
								const isSelf = member.userId === currentAdminId;
								const protectedLast = isLastActiveAdmin(member);
								const label = member.username ? `@${member.username}` : member.emailMasked;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-subtle/40 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "font-medium text-ink",
												children: [member.displayName || label, isSelf ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs text-muted font-normal ml-2",
													children: "(You)"
												}) : null]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-xs font-mono text-muted",
												children: [
													label,
													" · ",
													member.emailMasked
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-xs font-semibold ${member.role === "admin" ? "text-shutter" : "text-cobalt"}`,
												children: formatStatusLabel(member.role)
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-xs font-semibold ${getStatusTextTone(member.accountStatus)}`,
												children: formatStatusLabel(member.accountStatus)
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs text-muted",
											children: member.lastStaffAction ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-ink-secondary font-medium",
												children: formatStatusLabel(member.lastStaffAction.eventType)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-mono text-[11px] tabular-nums",
												children: formatAdminDateTime(member.lastStaffAction.createdAt)
											})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "No recorded staff actions yet" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-right",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												variant: "secondary",
												size: "sm",
												disabled: isSelf || protectedLast,
												title: isSelf ? "Administrators cannot modify their own role" : protectedLast ? "Last active administrator cannot be demoted" : void 0,
												onClick: () => openRoleModal({
													userId: member.userId,
													label,
													currentRole: member.role
												}),
												children: isSelf ? "Self Protected" : protectedLast ? "Last Admin Protected" : "Change Role"
											})
										})
									]
								}, member.userId);
							})
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "md:hidden divide-y divide-hairline",
					children: data.staff.map((member) => {
						const isSelf = member.userId === currentAdminId;
						const protectedLast = isLastActiveAdmin(member);
						const label = member.username ? `@${member.username}` : member.emailMasked;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-medium text-ink truncate",
											children: [member.displayName || label, isSelf ? " (You)" : ""]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-mono text-muted truncate",
											children: label
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-semibold shrink-0 ${member.role === "admin" ? "text-shutter" : "text-cobalt"}`,
										children: formatStatusLabel(member.role)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-muted",
									children: [
										"Standing:",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: getStatusTextTone(member.accountStatus),
											children: formatStatusLabel(member.accountStatus)
										}),
										member.lastStaffAction ? ` · Last action: ${formatStatusLabel(member.lastStaffAction.eventType)}` : ""
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "secondary",
									size: "sm",
									disabled: isSelf || protectedLast,
									onClick: () => openRoleModal({
										userId: member.userId,
										label,
										currentRole: member.role
									}),
									children: isSelf ? "Self Protected" : protectedLast ? "Last Admin Protected" : "Change Role"
								})
							]
						}, member.userId);
					})
				})] }) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(roleModal),
				onClose: () => !submitting && setRoleModal(null),
				title: "Confirm Role Assignment",
				description: "Role changes take effect immediately on the server and are recorded permanently in safety_audit_events.",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					disabled: submitting,
					onClick: () => setRoleModal(null),
					children: "Cancel"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					loading: submitting,
					onClick: () => void submitRoleChange(),
					children: "Confirm Role Update"
				})] }),
				children: roleModal ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs font-mono text-muted",
							children: [
								"Account: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-ink font-semibold",
									children: roleModal.label
								}),
								" · Current:",
								" ",
								formatStatusLabel(roleModal.currentRole)
							]
						}),
						modalError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Role change blocked",
							children: modalError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "admin-next-role",
								className: "block text-sm font-medium text-ink",
								children: "New role"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								id: "admin-next-role",
								value: nextRole,
								onChange: (e) => setNextRole(e.target.value),
								className: "w-full min-h-11 px-3.5 py-2 text-sm rounded-lg bg-surface text-ink border border-hairline-strong focus:border-cobalt",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "member",
										children: "Member (Standard user)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "moderator",
										children: "Moderator (Access to /moderation only)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "admin",
										children: "Administrator (Full /admin + /moderation access)"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							label: "Administrative reason (required)",
							placeholder: "Document authorization and rationale for this role change...",
							value: reason,
							onChange: (e) => setReason(e.target.value),
							maxLength: 1e3,
							required: true
						})
					]
				}) : null
			})
		]
	});
}
// src/pages/admin/AdminUsersSection.tsx
function AdminUsersSection() {
	const { apiFetch, accountBundle } = useAuth();
	const { pushToast } = useToast();
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [appliedSearch, setAppliedSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const [registeredFrom, setRegisteredFrom] = (0, import_react.useState)("");
	const [registeredTo, setRegisteredTo] = (0, import_react.useState)("");
	const [page, setPage] = (0, import_react.useState)(1);
	const [showFullEmails, setShowFullEmails] = (0, import_react.useState)(false);
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [detailOpen, setDetailOpen] = (0, import_react.useState)(false);
	const [detailLoading, setDetailLoading] = (0, import_react.useState)(false);
	const [detailError, setDetailError] = (0, import_react.useState)(null);
	const [detailData, setDetailData] = (0, import_react.useState)(null);
	const [revealedEmail, setRevealedEmail] = (0, import_react.useState)(null);
	const [revealingEmail, setRevealingEmail] = (0, import_react.useState)(false);
	const [actionModal, setActionModal] = (0, import_react.useState)(null);
	const [actionReason, setActionReason] = (0, import_react.useState)("");
	const [actionSubmitting, setActionSubmitting] = (0, import_react.useState)(false);
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const [passwordModalUser, setPasswordModalUser] = (0, import_react.useState)(null);
	const [passwordModalMode, setPasswordModalMode] = (0, import_react.useState)("reset_email");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [confirmNewPassword, setConfirmNewPassword] = (0, import_react.useState)("");
	const [showPasswordText, setShowPasswordText] = (0, import_react.useState)(false);
	const [passwordReason, setPasswordReason] = (0, import_react.useState)("");
	const [revokeSessions, setRevokeSessions] = (0, import_react.useState)(true);
	const [passwordSubmitting, setPasswordSubmitting] = (0, import_react.useState)(false);
	const [passwordError, setPasswordError] = (0, import_react.useState)(null);
	const currentAdminId = accountBundle?.account.id ?? "";
	const loadUsers = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			const params = new URLSearchParams();
			params.set("page", String(page));
			params.set("pageSize", "20");
			if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
			if (statusFilter !== "all") params.set("status", statusFilter);
			if (registeredFrom) params.set("registeredFrom", registeredFrom);
			if (registeredTo) params.set("registeredTo", registeredTo);
			if (showFullEmails) params.set("includeEmail", "true");
			const res = await apiFetch(`/api/admin/users?${params.toString()}`);
			setData(res);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load user directory.");
		} finally {
			setLoading(false);
		}
	}, [
		apiFetch,
		appliedSearch,
		page,
		registeredFrom,
		registeredTo,
		showFullEmails,
		statusFilter
	]);
	(0, import_react.useEffect)(() => {
		loadUsers();
	}, [loadUsers]);
	const openUserDetail = async (userId) => {
		setDetailOpen(true);
		setDetailLoading(true);
		setDetailError(null);
		setDetailData(null);
		setRevealedEmail(null);
		try {
			const detail = await apiFetch(`/api/admin/users/${userId}`);
			setDetailData(detail);
		} catch (err) {
			setDetailError(err instanceof Error ? err.message : "Unable to load account details.");
		} finally {
			setDetailLoading(false);
		}
	};
	const handleRevealDetailEmail = async (userId) => {
		if (revealedEmail) {
			setRevealedEmail(null);
			return;
		}
		setRevealingEmail(true);
		try {
			const res = await apiFetch(`/api/admin/users/${userId}/reveal-email`, { method: "POST" });
			setRevealedEmail(res.email);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not reveal email",
				description: err instanceof Error ? err.message : "Unable to fetch user email right now."
			});
		} finally {
			setRevealingEmail(false);
		}
	};
	const handleCopyEmail = async (email) => {
		try {
			await navigator.clipboard.writeText(email);
			pushToast({
				tone: "success",
				title: "Email copied"
			});
		} catch {
			pushToast({
				tone: "info",
				title: "Copy manually",
				description: email
			});
		}
	};
	const openPasswordModal = (user, initialMode = "reset_email") => {
		setPasswordModalUser(user);
		setPasswordModalMode(initialMode);
		setNewPassword("");
		setConfirmNewPassword("");
		setShowPasswordText(false);
		setPasswordReason("");
		setRevokeSessions(true);
		setPasswordError(null);
	};
	const closePasswordModal = () => {
		if (passwordSubmitting) return;
		setPasswordModalUser(null);
		setPasswordModalMode("reset_email");
		setNewPassword("");
		setConfirmNewPassword("");
		setPasswordReason("");
		setPasswordError(null);
	};
	const submitPasswordResetEmail = async () => {
		if (!passwordModalUser) return;
		const trimmedReason = passwordReason.trim();
		if (trimmedReason.length < 3) {
			setPasswordError("Provide a clear administrative reason (at least 3 characters).");
			return;
		}
		setPasswordSubmitting(true);
		setPasswordError(null);
		try {
			const res = await apiFetch(`/api/admin/users/${passwordModalUser.userId}/password-reset-email`, {
				method: "POST",
				body: JSON.stringify({ reason: trimmedReason })
			});
			pushToast({
				tone: "success",
				title: "Password reset email sent",
				description: `Sent a password reset link to ${res.emailMasked} and recorded it in the audit trail.`
			});
			setPasswordModalUser(null);
			setPasswordReason("");
			if (detailOpen && detailData?.user.userId === passwordModalUser.userId) openUserDetail(passwordModalUser.userId);
		} catch (err) {
			setPasswordError(err instanceof Error ? err.message : "Unable to send password reset email right now.");
		} finally {
			setPasswordSubmitting(false);
		}
	};
	const submitPasswordChange = async () => {
		if (!passwordModalUser) return;
		if (newPassword.length < 8) {
			setPasswordError(`New password must be at least 8 characters long.`);
			return;
		}
		if (!newPassword.trim()) {
			setPasswordError("New password cannot be blank whitespace.");
			return;
		}
		if (newPassword !== confirmNewPassword) {
			setPasswordError("Passwords do not match.");
			return;
		}
		const trimmedReason = passwordReason.trim();
		if (trimmedReason.length < 3) {
			setPasswordError("Provide a clear administrative reason (at least 3 characters).");
			return;
		}
		setPasswordSubmitting(true);
		setPasswordError(null);
		try {
			await apiFetch(`/api/admin/users/${passwordModalUser.userId}/password`, {
				method: "POST",
				body: JSON.stringify({
					newPassword,
					reason: trimmedReason,
					revokeSessions
				})
			});
			pushToast({
				tone: "success",
				title: "Password updated",
				description: `Password updated for ${passwordModalUser.username ? `@${passwordModalUser.username}` : passwordModalUser.emailMasked} and logged in the audit trail.`
			});
			setPasswordModalUser(null);
			setNewPassword("");
			setConfirmNewPassword("");
			setPasswordReason("");
			if (detailOpen && detailData?.user.userId === passwordModalUser.userId) openUserDetail(passwordModalUser.userId);
		} catch (err) {
			setPasswordError(err instanceof Error ? err.message : "Unable to update user password.");
		} finally {
			setPasswordSubmitting(false);
		}
	};
	const openActionModal = (mode, user) => {
		setActionModal({
			mode,
			user
		});
		setActionReason("");
		setActionError(null);
	};
	const submitAccountAction = async () => {
		if (!actionModal) return;
		const trimmedReason = actionReason.trim();
		if (trimmedReason.length < 3) {
			setActionError("Provide a clear administrative reason (at least 3 characters).");
			return;
		}
		setActionSubmitting(true);
		setActionError(null);
		try {
			const endpoint = actionModal.mode === "disable" ? `/api/admin/users/${actionModal.user.userId}/disable` : `/api/admin/users/${actionModal.user.userId}/restore`;
			await apiFetch(endpoint, {
				method: "POST",
				body: JSON.stringify({ reason: trimmedReason })
			});
			pushToast({
				tone: "success",
				title: actionModal.mode === "disable" ? "Account disabled" : "Account restored",
				description: `${actionModal.user.username ? `@${actionModal.user.username}` : actionModal.user.emailMasked} standing updated and logged.`
			});
			setActionModal(null);
			await loadUsers();
			if (detailOpen && detailData?.user.userId === actionModal.user.userId) openUserDetail(actionModal.user.userId);
		} catch (err) {
			setActionError(err instanceof Error ? err.message : "Administrative action failed.");
		} finally {
			setActionSubmitting(false);
		}
	};
	const handleSearchSubmit = (e) => {
		e.preventDefault();
		setPage(1);
		setAppliedSearch(searchInput);
	};
	const handleResetFilters = () => {
		setSearchInput("");
		setAppliedSearch("");
		setStatusFilter("all");
		setRegisteredFrom("");
		setRegisteredTo("");
		setPage(1);
	};
	const canRestoreUser = (user) => user.userId !== currentAdminId && user.accountStatus !== "active" && user.accountStatus !== "deleted" && user.ageVerificationStatus !== "underage_blocked";
	const canDisableUser = (user) => user.userId !== currentAdminId && user.accountStatus !== "disabled" && user.accountStatus !== "deleted";
	const canChangePassword = (user) => user.accountStatus !== "deleted" && (user.role !== "admin" || user.userId === currentAdminId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl sm:text-3xl font-semibold tracking-tight text-ink",
					children: "User Management"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted mt-1",
					children: "Inspect account standing, view member emails when needed, update user passwords, and enforce restrictions. Private galleries and direct messages are never exposed here."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					variant: showFullEmails ? "primary" : "secondary",
					size: "sm",
					icon: showFullEmails ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "w-3.5 h-3.5" }),
					onClick: () => setShowFullEmails((prev) => !prev),
					"aria-pressed": showFullEmails,
					children: showFullEmails ? "Hide Full Emails" : "Show Full Emails"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-hairline bg-surface p-4 sm:p-5 space-y-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSearchSubmit,
					className: "grid grid-cols-1 md:grid-cols-12 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "md:col-span-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "admin-user-search",
								className: "block text-xs font-medium text-muted mb-1",
								children: "Search user"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "admin-user-search",
									type: "search",
									value: searchInput,
									onChange: (e) => setSearchInput(e.target.value),
									placeholder: "Username, display name, email, or user ID",
									className: "w-full min-h-10 px-3.5 py-2 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong focus:border-cobalt"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									variant: "primary",
									size: "md",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4" }),
									children: "Search"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "md:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "admin-user-status",
								className: "block text-xs font-medium text-muted mb-1",
								children: "Account status"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								id: "admin-user-status",
								value: statusFilter,
								onChange: (e) => {
									setStatusFilter(e.target.value);
									setPage(1);
								},
								className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt",
								children: VALID_ADMIN_USER_STATUS_FILTERS.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: st,
									children: st === "all" ? "All statuses" : formatStatusLabel(st)
								}, st))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "md:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "admin-reg-from",
								className: "block text-xs font-medium text-muted mb-1",
								children: "Registered from"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "admin-reg-from",
								type: "date",
								value: registeredFrom,
								onChange: (e) => {
									setRegisteredFrom(e.target.value);
									setPage(1);
								},
								className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "md:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "admin-reg-to",
								className: "block text-xs font-medium text-muted mb-1",
								children: "Registered to"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "admin-reg-to",
								type: "date",
								value: registeredTo,
								onChange: (e) => {
									setRegisteredTo(e.target.value);
									setPage(1);
								},
								className: "w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "md:col-span-1 flex items-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "ghost",
								size: "md",
								className: "w-full",
								onClick: handleResetFilters,
								children: "Reset"
							})
						})
					]
				})
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load users",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						onClick: () => void loadUsers(),
						children: "Retry"
					})]
				})
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-hairline bg-surface overflow-hidden",
				children: loading && !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-5 space-y-3",
					children: Array.from({ length: 6 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-12 w-full" }, i))
				}) : data && data.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-5 h-5" }),
						title: "No matching accounts",
						description: "Adjust your search term, status filter, or registration dates to see results.",
						action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: handleResetFilters,
							children: "Clear Filters"
						})
					})
				}) : data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden md:block overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-hairline bg-subtle/50 text-xs font-medium text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Account"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Role"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Standing"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Moderation"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Created"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4 text-right",
										children: "Actions"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-hairline text-sm",
								children: data.items.map((user) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-subtle/40 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-medium text-ink",
												children: user.displayName || (user.username ? `@${user.username}` : "Incomplete profile")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-xs text-muted font-mono",
												children: [
													user.username ? `@${user.username}` : "no-username",
													" ·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: showFullEmails && user.email ? "text-ink" : void 0,
														children: showFullEmails && user.email ? user.email : user.emailMasked
													})
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs font-medium text-ink-secondary",
											children: formatStatusLabel(user.role)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `text-xs font-semibold ${getStatusTextTone(user.accountStatus)}`,
												children: formatStatusLabel(user.accountStatus)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] text-muted",
												children: user.ageVerificationStatus === "underage_blocked" ? "Ineligible (18+)" : user.onboardingCompleted ? "18+ verified" : "Onboarding pending"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4 text-xs font-mono tabular-nums text-muted",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												user.warningCount,
												" warning",
												user.warningCount === 1 ? "" : "s"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												user.openReportCount,
												" open / ",
												user.totalReportCount,
												" total reports"
											] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4 text-xs font-mono tabular-nums text-muted whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: formatAdminDate(user.createdAt) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px]",
												children: ["Active: ", formatAdminDate(user.lastActiveAt)]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-end gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "ghost",
														size: "sm",
														icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }),
														onClick: () => void openUserDetail(user.userId),
														children: "View"
													}),
													canChangePassword(user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "secondary",
														size: "sm",
														icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5" }),
														onClick: () => openPasswordModal(user),
														children: "Password"
													}) : null,
													canDisableUser(user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "secondary",
														size: "sm",
														icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldOff, { className: "w-3.5 h-3.5 text-danger" }),
														onClick: () => openActionModal("disable", user),
														children: "Disable"
													}) : null,
													canRestoreUser(user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "secondary",
														size: "sm",
														icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 text-consent" }),
														onClick: () => openActionModal("restore", user),
														children: "Restore"
													}) : null
												]
											})
										})
									]
								}, user.userId))
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "md:hidden divide-y divide-hairline",
						children: data.items.map((user) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-medium text-ink truncate",
											children: user.displayName || (user.username ? `@${user.username}` : "Incomplete profile")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-xs text-muted font-mono truncate",
											children: [
												user.username ? `@${user.username}` : "no-username",
												" ·",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: showFullEmails && user.email ? "text-ink" : void 0,
													children: showFullEmails && user.email ? user.email : user.emailMasked
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-semibold shrink-0 ${getStatusTextTone(user.accountStatus)}`,
										children: formatStatusLabel(user.accountStatus)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted font-mono tabular-nums",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatStatusLabel(user.role) }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [user.warningCount, " warnings"] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [user.openReportCount, " open reports"] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Joined ", formatAdminDate(user.createdAt)] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "ghost",
											size: "sm",
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }),
											onClick: () => void openUserDetail(user.userId),
											children: "Details"
										}),
										canChangePassword(user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "sm",
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5" }),
											onClick: () => openPasswordModal(user),
											children: "Password"
										}) : null,
										canDisableUser(user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "sm",
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldOff, { className: "w-3.5 h-3.5 text-danger" }),
											onClick: () => openActionModal("disable", user),
											children: "Disable"
										}) : null,
										canRestoreUser(user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "sm",
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 text-consent" }),
											onClick: () => openActionModal("restore", user),
											children: "Restore"
										}) : null
									]
								})
							]
						}, user.userId))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 border-t border-hairline bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono tabular-nums",
							children: [
								"Page ",
								data.pagination.page,
								" of ",
								data.pagination.totalPages,
								" ·",
								" ",
								data.pagination.totalCount.toLocaleString(),
								" total account",
								data.pagination.totalCount === 1 ? "" : "s"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								disabled: page <= 1 || loading,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "w-3.5 h-3.5" }),
								onClick: () => setPage((p) => Math.max(1, p - 1)),
								children: "Previous"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								disabled: page >= data.pagination.totalPages || loading,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5" }),
								onClick: () => setPage((p) => p + 1),
								children: "Next"
							})]
						})]
					})
				] }) : null
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: detailOpen,
				onClose: () => {
					setDetailOpen(false);
					setRevealedEmail(null);
				},
				title: "Account Details",
				description: "Basic profile standing and administrative audit summary. Private galleries and direct messages are not accessible here.",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-end gap-2",
					children: [
						detailData && canChangePassword(detailData.user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "w-3.5 h-3.5" }),
							onClick: () => {
								const target = detailData.user;
								setDetailOpen(false);
								setRevealedEmail(null);
								openPasswordModal(target, "reset_email");
							},
							children: "Send Reset Email"
						}) : null,
						detailData && canChangePassword(detailData.user) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5" }),
							onClick: () => {
								const target = detailData.user;
								setDetailOpen(false);
								setRevealedEmail(null);
								openPasswordModal(target, "direct");
							},
							children: "Set Password"
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => {
								setDetailOpen(false);
								setRevealedEmail(null);
							},
							children: "Close"
						})
					]
				}),
				children: detailLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-6 w-48" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-20 w-full" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-24 w-full" })
					]
				}) : detailError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Unable to load details",
					children: detailError
				}) : detailData ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted",
									children: "Display Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-medium text-ink mt-0.5",
									children: detailData.user.displayName || "Not set"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted",
									children: "Username"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono text-ink mt-0.5",
									children: detailData.user.username ? `@${detailData.user.username}` : "Not set"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-muted",
										children: "Account Email"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-1 flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-ink break-all",
												children: revealedEmail ?? detailData.user.emailMasked
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "ghost",
												size: "sm",
												loading: revealingEmail,
												icon: revealedEmail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }),
												onClick: () => void handleRevealDetailEmail(detailData.user.userId),
												children: revealedEmail ? "Hide Email" : "Show Email"
											}),
											revealedEmail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "ghost",
												size: "sm",
												icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }),
												onClick: () => void handleCopyEmail(revealedEmail),
												children: "Copy"
											}) : null
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted",
									children: "Role & Standing"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-0.5 font-medium",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-ink",
											children: formatStatusLabel(detailData.user.role)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted mx-1.5",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: getStatusTextTone(detailData.user.accountStatus),
											children: formatStatusLabel(detailData.user.accountStatus)
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted",
									children: "Created"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono tabular-nums text-ink mt-0.5",
									children: formatAdminDateTime(detailData.user.createdAt)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted",
									children: "Last Active"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono tabular-nums text-ink mt-0.5",
									children: formatAdminDateTime(detailData.user.lastActiveAt)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted",
									children: "Age Eligibility"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-ink mt-0.5",
									children: formatStatusLabel(detailData.user.ageVerificationStatus)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-muted",
									children: "Reports & Warnings"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-mono tabular-nums text-ink mt-0.5",
									children: [
										detailData.user.warningCount,
										" warnings · ",
										detailData.user.openReportCount,
										" open /",
										" ",
										detailData.user.totalReportCount,
										" reports"
									]
								})] })
							]
						}),
						detailData.user.restrictionReason ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "warning",
							title: "Recorded Standing Note",
							children: detailData.user.restrictionReason
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 border-t border-hairline pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-semibold text-ink",
								children: "Recent Moderation Actions"
							}), detailData.moderationHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: "No moderation actions recorded for this account."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "space-y-2",
								children: detailData.moderationHistory.slice(0, 6).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "text-xs border-b border-hairline pb-2 last:border-b-0 last:pb-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-ink",
											children: formatStatusLabel(item.actionType)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-[11px] text-muted",
											children: formatAdminDateTime(item.createdAt)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-muted mt-0.5",
										children: [item.reason, item.moderatorUsername ? ` — @${item.moderatorUsername}` : ""]
									})]
								}, item.id))
							})]
						})
					]
				}) : null
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(actionModal),
				onClose: () => !actionSubmitting && setActionModal(null),
				title: actionModal?.mode === "disable" ? "Disable Account" : "Restore Eligible Account",
				description: actionModal?.mode === "disable" ? "Disabling immediately blocks authentication, terminates active sessions, disconnects live WebSockets, and creates an immutable audit record." : "Restoring returns an eligible disabled, suspended, or restricted account to active standing and creates an immutable audit record.",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					disabled: actionSubmitting,
					onClick: () => setActionModal(null),
					children: "Cancel"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: actionModal?.mode === "disable" ? "destructive" : "primary",
					loading: actionSubmitting,
					onClick: () => void submitAccountAction(),
					children: actionModal?.mode === "disable" ? "Confirm Disable" : "Confirm Restore"
				})] }),
				children: actionModal ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs text-muted font-mono",
							children: [
								"Target:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-ink font-semibold",
									children: actionModal.user.username ? `@${actionModal.user.username}` : actionModal.user.emailMasked
								}),
								" ",
								"· Current status: ",
								formatStatusLabel(actionModal.user.accountStatus)
							]
						}),
						actionError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Action rejected",
							children: actionError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							label: "Administrative reason (required)",
							placeholder: "Document why this standing change is being taken...",
							value: actionReason,
							onChange: (e) => setActionReason(e.target.value),
							maxLength: 1e3,
							required: true
						})
					]
				}) : null
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(passwordModalUser),
				onClose: closePasswordModal,
				title: passwordModalMode === "reset_email" ? "Send Password Reset Email" : "Set User Password Directly",
				description: passwordModalMode === "reset_email" ? "Sends a Firebase password reset link straight to the user’s email address and records an immutable audit event. Works on all servers without extra credentials." : "Sets a new login password directly in Firebase Authentication and records an immutable audit event. Requires Firebase Admin credentials on external hosts.",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					disabled: passwordSubmitting,
					onClick: closePasswordModal,
					children: "Cancel"
				}), passwordModalMode === "reset_email" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					loading: passwordSubmitting,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "w-3.5 h-3.5" }),
					onClick: () => void submitPasswordResetEmail(),
					children: "Send Reset Email"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					loading: passwordSubmitting,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5" }),
					onClick: () => void submitPasswordChange(),
					children: "Update Password"
				})] }),
				children: passwordModalUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "tablist",
							"aria-label": "Password recovery method",
							className: "grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1 border border-hairline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": passwordModalMode === "reset_email",
								disabled: passwordSubmitting,
								onClick: () => {
									setPasswordModalMode("reset_email");
									setPasswordError(null);
								},
								className: ["px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5", passwordModalMode === "reset_email" ? "bg-surface text-ink shadow-xs border border-hairline" : "text-muted hover:text-ink"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "w-3.5 h-3.5" }), "Send Reset Email"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": passwordModalMode === "direct",
								disabled: passwordSubmitting,
								onClick: () => {
									setPasswordModalMode("direct");
									setPasswordError(null);
								},
								className: ["px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5", passwordModalMode === "direct" ? "bg-surface text-ink shadow-xs border border-hairline" : "text-muted hover:text-ink"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5" }), "Set Password Directly"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs text-muted font-mono",
							children: [
								"Target:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-ink font-semibold",
									children: passwordModalUser.username ? `@${passwordModalUser.username}` : passwordModalUser.emailMasked
								}),
								" ",
								"· ",
								showFullEmails && passwordModalUser.email ? passwordModalUser.email : passwordModalUser.emailMasked
							]
						}),
						passwordError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: passwordModalMode === "reset_email" ? "Reset email failed" : "Password update failed",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: passwordError }), passwordModalMode === "direct" && /FIREBASE_SERVICE_ACCOUNT_JSON|credentials/i.test(passwordError) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "secondary",
									size: "sm",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "w-3.5 h-3.5" }),
									onClick: () => {
										setPasswordModalMode("reset_email");
										setPasswordError(null);
									},
									children: "Switch to Send Reset Email Instead"
								}) : null]
							})
						}) : null,
						passwordModalMode === "reset_email" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-ink-secondary leading-relaxed",
								children: "The user will receive a secure Firebase password reset link at their registered email address so they can pick a new password immediately."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								label: "Administrative reason (required)",
								placeholder: "e.g. User requested password reset assistance via support...",
								value: passwordReason,
								onChange: (e) => setPasswordReason(e.target.value),
								maxLength: 1e3,
								required: true
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowPasswordText((prev) => !prev),
										className: "absolute right-0 top-0 inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer",
										children: showPasswordText ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }), "Hide"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), "Show"] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: "admin-new-password",
										label: "New password",
										type: showPasswordText ? "text" : "password",
										autoComplete: "new-password",
										placeholder: `Minimum 8 characters`,
										value: newPassword,
										onChange: (e) => setNewPassword(e.target.value),
										disabled: passwordSubmitting
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: "admin-confirm-new-password",
									label: "Confirm new password",
									type: showPasswordText ? "text" : "password",
									autoComplete: "new-password",
									placeholder: "Re-enter the new password",
									value: confirmNewPassword,
									onChange: (e) => setConfirmNewPassword(e.target.value),
									disabled: passwordSubmitting
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-start gap-2.5 text-xs text-ink-secondary cursor-pointer pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: revokeSessions,
										onChange: (e) => setRevokeSessions(e.target.checked),
										disabled: passwordSubmitting,
										className: "mt-0.5 h-4 w-4 rounded border-hairline-strong accent-shutter"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign this user out of existing sessions after changing their password" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
									label: "Administrative reason (required)",
									placeholder: "e.g. Account recovery verified with user via support request...",
									value: passwordReason,
									onChange: (e) => setPasswordReason(e.target.value),
									maxLength: 1e3,
									required: true
								})
							]
						})
					]
				}) : null
			})
		]
	});
}
// src/pages/admin/AdminDashboard.tsx
/**
* Lazy-loaded entry point for the DuetBooth Admin Dashboard (/admin/*).
* Mounted with a React key bound to accountBundle.account.id in App.tsx so
* switching accounts immediately discards all in-memory administrative state.
*/
function AdminDashboard({ section }) {
	const renderSection = () => {
		switch (section) {
			case "users": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminUsersSection, {});
			case "staff": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminStaffSection, {});
			case "moderation": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminModerationSection, {});
			case "analytics": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminAnalyticsSection, {});
			case "health": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminHealthSection, {});
			case "audit": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminAuditLogsSection, {});
			default: return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminOverviewSection, {});
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminShell, {
		section,
		children: renderSection()
	});
}
export { AdminDashboard };

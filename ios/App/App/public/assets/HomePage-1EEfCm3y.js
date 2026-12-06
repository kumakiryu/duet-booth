import { A as Shuffle, Kt as Compass, a as Video, et as Newspaper, in as Camera, j as Shield, o as Users, pn as ArrowRight, r as WandSparkles, xt as Images } from "./vendor-icons-BkaLwKQl.js";
import { t as PageHeader } from "./PageHeader-DfzOc4B5.js";
import { V as Button, _t as useRouter, at as useAuth, gt as Link } from "./index-1IvEd3t8.js";
import { t as Surface } from "./Surface-CyGDDIwZ.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
// src/pages/HomePage.tsx
var import_jsx_runtime = require_jsx_runtime();
var PRIMARY_ACTIONS = [
	{
		title: "Random Match",
		description: "Tap once to match with someone online and talk right away.",
		cta: "Start Random Match",
		to: "/match",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, {
			className: "w-5 h-5",
			"aria-hidden": "true"
		}),
		accent: true
	},
	{
		title: "Photobooth",
		description: "Snap photo strips solo or pose together in a live booth.",
		cta: "Open Photobooth",
		to: "/booth",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
			className: "w-5 h-5",
			"aria-hidden": "true"
		}),
		accent: false
	},
	{
		title: "Discover People",
		description: "Meet people who share your hobbies and favorite booth styles.",
		cta: "Browse Discover",
		to: "/discover",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, {
			className: "w-5 h-5",
			"aria-hidden": "true"
		}),
		accent: false
	},
	{
		title: "My Gallery",
		description: "View, edit, download, or privately share your saved strips.",
		cta: "Open Gallery",
		to: "/gallery",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {
			className: "w-5 h-5",
			"aria-hidden": "true"
		}),
		accent: false
	}
];
var QUICK_LINKS = [
	{
		title: "Connections",
		subtitle: "Manage friends & requests",
		to: "/connections",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
			className: "w-4 h-4",
			"aria-hidden": "true"
		})
	},
	{
		title: "Live Sessions",
		subtitle: "Invite a friend to a booth",
		to: "/session/preview",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, {
			className: "w-4 h-4",
			"aria-hidden": "true"
		})
	},
	{
		title: "Creative Studio",
		subtitle: "Filters, frames & stickers",
		to: "/studio/preview",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, {
			className: "w-4 h-4",
			"aria-hidden": "true"
		})
	},
	{
		title: "Privacy & Safety",
		subtitle: "Visibility, blocks & reports",
		to: "/settings/privacy",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
			className: "w-4 h-4",
			"aria-hidden": "true"
		})
	}
];
function HomePage() {
	const { navigate } = useRouter();
	const { accountBundle } = useAuth();
	const profile = accountBundle?.profile;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: profile ? `Hi, ${profile.displayName}` : "Welcome to DuetBooth",
				description: "Choose where you'd like to start.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
							onClick: () => navigate("/match"),
							children: "Random Match"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
							onClick: () => navigate("/booth"),
							children: "Take Photos"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "w-4 h-4" }),
							onClick: () => navigate("/studio/preview"),
							children: "Creative Studio"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Newspaper, { className: "w-4 h-4" }),
							onClick: () => navigate("/feed"),
							children: "Activity Feed"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				"aria-label": "Main actions",
				className: "grid grid-cols-1 sm:grid-cols-2 gap-5",
				children: PRIMARY_ACTIONS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: item.to,
					className: "group block rounded-2xl focus-visible:outline-none",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "h-full flex flex-col justify-between gap-6 group-hover:border-hairline-strong transition-colors duration-150",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: ["inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle transition-colors duration-150", item.accent ? "text-shutter" : "text-ink group-hover:text-shutter"].join(" "),
								children: item.icon
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-lg font-semibold text-ink",
									children: item.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted leading-relaxed",
									children: item.description
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center gap-1.5 text-sm font-medium text-ink group-hover:text-shutter transition-colors duration-150",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.cta }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})]
						})]
					})
				}, item.to))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				"aria-label": "Activity Feed",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/feed",
					className: "group block rounded-2xl focus-visible:outline-none",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 group-hover:border-hairline-strong transition-colors duration-150",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle text-shutter shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Newspaper, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base font-semibold text-ink",
									children: "Activity & Social Feed"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted leading-relaxed",
									children: "Share favorite strips from your private gallery, catch up with connections, and react or comment."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center gap-1.5 text-sm font-medium text-ink group-hover:text-shutter transition-colors duration-150 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Feed" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})]
						})]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-labelledby": "shortcuts-heading",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "shortcuts-heading",
					className: "text-sm font-medium text-muted",
					children: "More shortcuts"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
					children: QUICK_LINKS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: item.to,
						className: "group flex items-center gap-3 p-3.5 rounded-xl bg-surface border border-hairline hover:border-hairline-strong transition-colors duration-150",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-flex items-center justify-center w-9 h-9 rounded-lg bg-subtle text-muted group-hover:text-shutter transition-colors shrink-0",
							children: item.icon
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-ink truncate",
								children: item.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted truncate",
								children: item.subtitle
							})]
						})]
					}, item.to))
				})]
			})
		]
	});
}
export { HomePage };

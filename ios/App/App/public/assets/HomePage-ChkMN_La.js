import { A as Shuffle, St as Images, a as Video, an as Camera, et as Newspaper, j as Shield, mn as ArrowRight, o as Users, qt as Compass, r as WandSparkles } from "./vendor-icons-T4_T01LK.js";
import { t as PageHeader } from "./PageHeader-BdSibgz5.js";
import { H as Button, _t as Link, ot as useAuth, vt as useRouter } from "./index-6L4Qx6vk.js";
import { t as Surface } from "./Surface-BDpbkP95.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "lg:hidden space-y-5",
		"data-testid": "mobile-home-dashboard",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Quick studio launcher",
				className: "rounded-3xl bg-[#141416] dark:bg-[#16181D] text-white p-5 space-y-5 border border-white/10 shadow-[var(--shadow-card)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-mono text-[#9B9DA6]",
								children: profile ? `@${profile.username}` : "Pocket Studio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-2xl font-bold tracking-tight text-white truncate",
								children: profile ? `Hi, ${profile.displayName}` : "DuetBooth Studio"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => navigate("/gallery"),
							"aria-label": "Open My Gallery",
							className: "w-11 h-11 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/10 inline-flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#D4D4D8] leading-relaxed",
						children: "Jump into a live match or open the photobooth to shoot synced strips with one tap."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => navigate("/booth"),
							className: "h-12 px-3 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Booth" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => navigate("/match"),
							className: "h-12 px-3 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/12 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Random Match" })]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Quick destinations",
				className: "space-y-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between px-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-sm font-semibold text-ink",
						children: "Explore Studio"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/discover",
						className: "text-xs font-medium text-shutter inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "See everyone" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4",
					children: [
						{
							title: "Discover",
							subtitle: "Browse all members",
							to: "/discover",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, {
								className: "w-5 h-5 text-shutter",
								"aria-hidden": "true"
							})
						},
						{
							title: "Activity Feed",
							subtitle: "Strips & reactions",
							to: "/feed",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Newspaper, {
								className: "w-5 h-5 text-ink",
								"aria-hidden": "true"
							})
						},
						{
							title: "Creative Studio",
							subtitle: "Frames & filters",
							to: "/studio/preview",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, {
								className: "w-5 h-5 text-ink",
								"aria-hidden": "true"
							})
						},
						{
							title: "My Gallery",
							subtitle: "Private saved strips",
							to: "/gallery",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {
								className: "w-5 h-5 text-ink",
								"aria-hidden": "true"
							})
						}
					].map((tile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: tile.to,
						className: "w-[152px] shrink-0 rounded-2xl bg-surface border border-hairline p-4 flex flex-col justify-between gap-4 active:scale-[0.98] transition-transform",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-10 h-10 rounded-xl bg-subtle inline-flex items-center justify-center",
							children: tile.icon
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-sm font-semibold text-ink truncate",
								children: tile.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted truncate",
								children: tile.subtitle
							})]
						})]
					}, tile.to))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "More studio tools",
				className: "space-y-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-sm font-semibold text-ink px-0.5",
					children: "Quick Tools"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 gap-2.5",
					children: QUICK_LINKS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: item.to,
						className: "flex items-center gap-3 p-3.5 rounded-2xl bg-surface border border-hairline active:scale-[0.98] transition-transform",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-flex items-center justify-center w-9 h-9 rounded-xl bg-subtle text-muted shrink-0",
							children: item.icon
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-ink truncate",
								children: item.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-muted truncate",
								children: item.subtitle
							})]
						})]
					}, item.to))
				})]
			})
		]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hidden lg:block space-y-8",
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
	})] });
}
export { HomePage };

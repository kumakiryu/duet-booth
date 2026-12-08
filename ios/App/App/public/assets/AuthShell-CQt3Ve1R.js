import { an as Camera, hn as ArrowLeft, nt as Moon, x as Sun } from "./vendor-icons-T4_T01LK.js";
import { W as BrandWordmark, ht as useTheme, vt as useRouter } from "./index-6L4Qx6vk.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
// src/components/layout/AuthShell.tsx
var import_jsx_runtime = require_jsx_runtime();
function AuthShell({ title, subtitle, children }) {
	const { isDarkroom, toggleTheme } = useTheme();
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-[100dvh] bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "lg:col-span-6 flex flex-col justify-between px-5 sm:px-10 lg:px-14 pt-safe pb-safe py-5 sm:py-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "flex items-center justify-between gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden lg:block",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, { to: "/" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex lg:hidden items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => navigate("/"),
								"aria-label": "Back to welcome",
								className: "w-11 h-11 -ml-1.5 rounded-full inline-flex items-center justify-center text-ink hover:bg-subtle active:scale-95 transition-transform cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-7 h-7 rounded-lg bg-shutter/12 text-shutter inline-flex items-center justify-center",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-base font-bold tracking-tight text-ink",
									children: "DuetBooth"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: toggleTheme,
							"aria-label": isDarkroom ? "Switch to Warm Studio Light theme" : "Switch to Darkroom Capture Mode",
							className: "inline-flex items-center gap-2 min-h-11 px-3 rounded-xl text-xs font-medium text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer whitespace-nowrap",
							children: [isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
								className: "w-4 h-4 text-warning",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: isDarkroom ? "Studio Light" : "Darkroom"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
					className: "w-full max-w-md mx-auto py-7 sm:py-10 space-y-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-2xl sm:text-3xl font-bold tracking-tight text-ink",
							children: title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted leading-relaxed",
							children: subtitle
						})]
					}), children]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
					className: "text-xs text-muted flex flex-wrap items-center gap-2 pb-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Respectful community" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Explicit camera consent" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Private-by-default gallery" })
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "hidden lg:flex lg:col-span-6 flex-col justify-between bg-subtle border-l border-hairline p-12 xl:p-16",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-xs text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-ink",
						children: "DuetBooth Studio"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono tabular-nums",
						children: "Live Booth · Private Prints"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "my-auto py-8 flex items-center justify-center gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-[144px] rounded-xl bg-surface border border-hairline-strong p-3 pb-5 shadow-[var(--shadow-card)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-rows-4 gap-2 aspect-[1/2.3]",
							children: [
								1,
								2,
								3,
								4
							].map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-md bg-subtle border border-hairline grid grid-cols-2 gap-px p-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-canvas/70 rounded-[3px] flex items-center justify-center font-mono text-[9px] text-muted tabular-nums",
									children: [
										"0",
										slot,
										"A"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-surface rounded-[3px] flex items-center justify-center font-mono text-[9px] text-muted tabular-nums",
									children: [
										"0",
										slot,
										"B"
									]
								})]
							}, slot))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-center font-mono text-[9px] tracking-[0.14em] text-muted",
							children: "DUETBOOTH"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-[220px] rounded-xl bg-surface border border-hairline-strong p-4 pb-10 shadow-[var(--shadow-card)] space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2 aspect-[4/3]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-md bg-subtle border border-hairline flex items-center justify-center font-mono text-[10px] text-muted",
								children: "CAM A"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-md bg-subtle border border-hairline flex items-center justify-center font-mono text-[10px] text-muted",
								children: "CAM B"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-[11px] font-mono text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "2×1 DUET" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "SYNC 3-2-1" })]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4 max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-2xl font-semibold tracking-tight text-ink",
						children: "Meet through shared sparks. Capture the moment together."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-ink-secondary leading-relaxed",
						children: "Match through shared hobbies or jump into Random Match—with clear camera controls and a private gallery built in from the start."
					})]
				})
			]
		})]
	});
}
export { AuthShell as t };

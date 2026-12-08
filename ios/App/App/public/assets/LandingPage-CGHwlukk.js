import { N as ShieldCheck, T as Sparkles, an as Camera, ct as Menu, k as SlidersVertical, mn as ArrowRight, mt as Lock, nt as Moon, o as Users, t as X, x as Sun, yn as require_react } from "./vendor-icons-T4_T01LK.js";
import { A as PWAInstallButton, H as Button, W as BrandWordmark, _t as Link, ht as useTheme, ot as useAuth, r as isMobileAppExperience, vt as useRouter } from "./index-BqIhJs7s.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
import { t as Surface } from "./Surface-BDpbkP95.js";
// src/components/layout/LandingHeader.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var LANDING_LINKS = [
	{
		id: "experience",
		label: "Experience",
		to: "#experience"
	},
	{
		id: "layouts",
		label: "Layouts",
		to: "#layouts"
	},
	{
		id: "darkroom",
		label: "Darkroom",
		to: "#darkroom"
	},
	{
		id: "safety",
		label: "Safety",
		to: "#safety"
	}
];
/**
* Strict 3-zone Top Bar Contract:
* [Brand wordmark] — [4 single-line text links] — [1 primary CTA]
*/
function LandingHeader() {
	const { navigate } = useRouter();
	const [mobileMenuOpen, setMobileMenuOpen] = (0, import_react.useState)(false);
	const [activeSectionId, setActiveSectionId] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const updateActiveFromScroll = () => {
			const scrollMarker = window.scrollY + 96;
			let current = "";
			for (const link of LANDING_LINKS) {
				const el = document.getElementById(link.id);
				if (!el) continue;
				if (scrollMarker >= window.scrollY + el.getBoundingClientRect().top) current = link.id;
			}
			setActiveSectionId(current);
		};
		updateActiveFromScroll();
		window.addEventListener("scroll", updateActiveFromScroll, { passive: true });
		window.addEventListener("resize", updateActiveFromScroll, { passive: true });
		return () => {
			window.removeEventListener("scroll", updateActiveFromScroll);
			window.removeEventListener("resize", updateActiveFromScroll);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "sticky top-0 z-40 h-16 bg-canvas/95 backdrop-blur-sm border-b border-hairline",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, { to: "/" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					"aria-label": "Landing sections",
					className: "hidden md:flex items-center gap-7 text-sm font-medium text-muted",
					children: LANDING_LINKS.map((item) => {
						const isActive = activeSectionId === item.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: item.to,
							onClick: () => setActiveSectionId(item.id),
							"aria-current": isActive ? "location" : void 0,
							className: ["hover:text-ink transition-colors duration-150 whitespace-nowrap shrink-0 underline-offset-8", isActive ? "text-ink underline decoration-2 decoration-shutter" : "hover:underline"].join(" "),
							children: item.label
						}, item.to);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden sm:block",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, { variant: "header" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							size: "md",
							onClick: () => navigate("/home"),
							className: "hidden sm:inline-flex",
							children: "Enter Studio"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setMobileMenuOpen((prev) => !prev),
							"aria-label": mobileMenuOpen ? "Close navigation menu" : "Open navigation menu",
							"aria-expanded": mobileMenuOpen,
							className: "md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer",
							children: mobileMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						})
					]
				})
			]
		}), mobileMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "md:hidden bg-surface border-b border-hairline px-4 py-4 space-y-2 shadow-overlay",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				"aria-label": "Mobile landing navigation",
				className: "flex flex-col gap-1",
				children: LANDING_LINKS.map((item) => {
					const isActive = activeSectionId === item.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: item.to,
						onClick: () => {
							setActiveSectionId(item.id);
							setMobileMenuOpen(false);
						},
						"aria-current": isActive ? "location" : void 0,
						className: ["min-h-11 px-3 flex items-center text-sm font-medium rounded-lg transition-colors duration-150", isActive ? "bg-subtle text-ink" : "text-ink-secondary hover:text-ink hover:bg-subtle"].join(" "),
						children: item.label
					}, item.to);
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-2 border-t border-hairline space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, {
					variant: "drawer",
					onAction: () => setMobileMenuOpen(false)
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					size: "md",
					className: "w-full",
					onClick: () => {
						setMobileMenuOpen(false);
						navigate("/home");
					},
					children: "Enter Studio"
				})]
			})]
		}) : null]
	});
}
// src/components/mobile/MobileWelcomeScreen.tsx
var PREVIEW_PRESETS = [
	{
		id: "strip",
		label: "4-Strip",
		caption: "Synced 3-2-1 booth strip",
		slots: 4
	},
	{
		id: "duet",
		label: "2×1 Duet",
		caption: "Side-by-side live portrait",
		slots: 2
	},
	{
		id: "polaroid",
		label: "Instant",
		caption: "Archival caption print",
		slots: 1
	}
];
/**
* Native mobile welcome deck displayed on `/` when running as a Capacitor APK,
* standalone installed PWA, or `?mobileApp=1` preview—replacing the long scrolling
* desktop marketing website with a thumb-first pocket studio entry.
*/
function MobileWelcomeScreen() {
	const { navigate } = useRouter();
	const { isDarkroom, toggleTheme } = useTheme();
	const { firebaseUser, accountBundle, authLoading } = useAuth();
	const [preset, setPreset] = (0, import_react.useState)("strip");
	(0, import_react.useEffect)(() => {
		if (authLoading) return;
		if (firebaseUser && accountBundle?.account.onboardingCompleted) navigate("/home", { replace: true });
	}, [
		authLoading,
		firebaseUser,
		accountBundle,
		navigate
	]);
	const activePreset = PREVIEW_PRESETS.find((item) => item.id === preset) ?? PREVIEW_PRESETS[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": "mobile-welcome-screen",
		className: "min-h-[100dvh] bg-[#0E0F12] text-[#F4F4F5] flex flex-col justify-between pt-safe pb-safe px-5 py-5 selection:bg-[#F43F5E]/25",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-8 h-8 rounded-xl bg-[#16181D] border border-white/10 inline-flex items-center justify-center text-[#F43F5E]",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-display text-lg font-bold tracking-tight text-white",
						children: "DuetBooth"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: toggleTheme,
					"aria-label": isDarkroom ? "Switch to Warm Studio Light theme" : "Switch to Darkroom Capture Mode",
					className: "w-11 h-11 rounded-full bg-[#16181D] border border-white/10 inline-flex items-center justify-center text-[#D4D4D8] active:scale-95 transition-transform cursor-pointer",
					children: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
						className: "w-4 h-4 text-[#FBBF24]",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 flex flex-col justify-center py-6 gap-5 max-w-md w-full mx-auto",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-3xl bg-[#16181D] border border-white/10 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs text-[#9B9DA6]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-[#F4F4F5]",
								children: "Pocket Viewfinder"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono tabular-nums",
								children: activePreset.caption
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-[228px] rounded-2xl bg-[#0E0F12] border border-white/8 flex items-center justify-center p-4 overflow-hidden",
							children: preset === "strip" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "w-[116px] rounded-xl bg-[#F8F7F4] p-2 pb-3 shadow-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-rows-4 gap-1.5 h-[160px]",
									children: [
										1,
										2,
										3,
										4
									].map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-[4px] bg-[#E5E2DC] grid grid-cols-2 gap-px p-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-[2px] bg-[#D6D2C9] flex items-center justify-center font-mono text-[8px] text-[#44403C]",
											children: [
												"0",
												slot,
												"A"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-[2px] bg-[#F1EFEA] flex items-center justify-center font-mono text-[8px] text-[#44403C]",
											children: [
												"0",
												slot,
												"B"
											]
										})]
									}, slot))
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-center font-mono text-[8px] tracking-[0.14em] text-[#6B6660]",
									children: "DUETBOOTH"
								})]
							}) : preset === "duet" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "w-[228px] rounded-xl bg-[#F8F7F4] p-3 pb-4 shadow-lg space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2 aspect-[4/3]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg bg-[#E5E2DC] flex flex-col items-center justify-center gap-1 text-[#44403C]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-[10px]",
											children: "CAM A"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] text-[#6B6660]",
											children: "You"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg bg-[#EFECE6] flex flex-col items-center justify-center gap-1 text-[#44403C]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-[10px]",
											children: "CAM B"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] text-[#6B6660]",
											children: "Partner"
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between font-mono text-[9px] text-[#6B6660]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "2×1 DUET" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "SYNC 3-2-1" })]
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "w-[158px] rounded-xl bg-[#F8F7F4] p-3 pb-8 shadow-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "aspect-square rounded-lg bg-[#E5E2DC] grid grid-cols-2 gap-px p-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-md bg-[#D6D2C9] flex items-center justify-center font-mono text-[10px] text-[#44403C]",
										children: "YOU"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-md bg-[#F1EFEA] flex items-center justify-center font-mono text-[10px] text-[#44403C]",
										children: "DUET"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2.5 text-center font-mono text-[9px] tracking-[0.14em] text-[#6B6660]",
									children: "INSTANT PRINT"
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							role: "tablist",
							"aria-label": "Preview booth formats",
							className: "grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0E0F12] border border-white/8",
							children: PREVIEW_PRESETS.map((item) => {
								const active = item.id === preset;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									role: "tab",
									"aria-selected": active,
									onClick: () => setPreset(item.id),
									className: ["min-h-10 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap", active ? "bg-[#262932] text-white" : "text-[#9B9DA6] hover:text-white"].join(" "),
									children: item.label
								}, item.id);
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 px-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-3xl font-bold tracking-tight text-white leading-[1.12]",
							children: "Your pocket duet photobooth."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-[#A1A1AA] leading-relaxed",
							children: "Meet through shared interests, pose together in real time, and keep every strip private by default."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 text-xs text-[#9B9DA6] pt-0.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
										className: "w-3.5 h-3.5 text-[#F43F5E]",
										"aria-hidden": "true"
									}), "Interest match"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
										className: "w-3.5 h-3.5 text-[#34D399]",
										"aria-hidden": "true"
									}), "Mutual consent"]
								})
							]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "max-w-md w-full mx-auto space-y-3 pt-2",
				children: [firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => navigate("/home"),
					className: "w-full h-12 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Continue to Studio" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => navigate("/register"),
					className: "w-full h-12 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Create Account" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => navigate("/login"),
					className: "w-full h-12 rounded-2xl bg-[#16181D] hover:bg-[#1E2027] border border-white/12 text-white font-semibold text-sm flex items-center justify-center active:scale-[0.98] transition-transform cursor-pointer",
					children: "Sign In"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-4 pt-1 text-xs text-[#9B9DA6]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/privacy",
							className: "py-1 hover:text-white transition-colors",
							children: "Privacy"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/safety",
							className: "py-1 hover:text-white transition-colors",
							children: "Safety"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/support",
							className: "py-1 hover:text-white transition-colors",
							children: "Support"
						})
					]
				})]
			})
		]
	});
}
// src/pages/LandingPage.tsx
var LAYOUT_CATALOG = [
	{
		id: "four-strip",
		name: "Four-Frame Photostrip",
		aspect: "1:3 vertical",
		shots: "4 synchronized frames",
		summary: "Classic arcade photobooth strip with archival border and film date-stamp footer.",
		frameShellClass: "w-[162px] sm:w-[176px] p-3 pb-4",
		gridClass: "grid-cols-1 grid-rows-4 gap-2 aspect-[1/2.18]",
		slotCount: 4,
		footerLabel: "DUETBOOTH · 4-FRAME STRIP"
	},
	{
		id: "two-panel",
		name: "Classic Two-Panel",
		aspect: "4:3 horizontal",
		shots: "2 side-by-side portraits",
		summary: "Balanced dual-portrait composition designed for effortless two-person framing.",
		frameShellClass: "w-[300px] sm:w-[350px] p-4 pb-6",
		gridClass: "grid-cols-2 grid-rows-1 gap-3 aspect-[4/3]",
		slotCount: 2,
		footerLabel: "DUETBOOTH · CLASSIC DUET"
	},
	{
		id: "polaroid",
		name: "Polaroid Print",
		aspect: "4:5 instant print",
		shots: "1 hero frame + caption margin",
		summary: "Signature wide bottom paper margin reserved for captions, stickers, and timestamps.",
		frameShellClass: "w-[244px] sm:w-[268px] p-4 pb-12",
		gridClass: "grid-cols-1 grid-rows-1 aspect-square",
		slotCount: 1,
		footerLabel: "DUETBOOTH · INSTANT PRINT"
	},
	{
		id: "collage",
		name: "Editorial Collage",
		aspect: "4:5 mosaic",
		shots: "4 expressive frames",
		summary: "Balanced studio contact grid built for multi-pose sessions and creative frames.",
		frameShellClass: "w-[264px] sm:w-[292px] p-4 pb-5",
		gridClass: "grid-cols-2 grid-rows-2 gap-2.5 aspect-[4/4.25]",
		slotCount: 4,
		footerLabel: "DUETBOOTH · 2×2 CONTACT GRID"
	}
];
var JOURNEY_PILLARS = [
	{
		index: "01.",
		title: "Meet Through Shared Interests",
		copy: "Find compatible people through shared hobbies or jump straight into an instant Random Match.",
		detail: "Interest-matched profiles & live talk"
	},
	{
		index: "02.",
		title: "Always Consent First",
		copy: "Both people accept before joining, and cameras and microphones stay off until you turn them on.",
		detail: "Default-off camera & mic controls"
	},
	{
		index: "03.",
		title: "Synced Photo Strips",
		copy: "Count down together and capture clean photostrips, split frames, and Polaroid prints in sync.",
		detail: "3-2-1 shared shutter countdown"
	},
	{
		index: "04.",
		title: "Private by Default",
		copy: "Every saved strip stays private in your gallery, with mutual approval before sharing.",
		detail: "No public feed · Shared approval"
	}
];
function ViewfinderCorners() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		"aria-hidden": "true",
		viewBox: "0 0 100 100",
		preserveAspectRatio: "none",
		className: "pointer-events-none absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] text-hairline-strong",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 10 V0 H10",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.2",
				vectorEffect: "non-scaling-stroke"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M90 0 H100 V10",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.2",
				vectorEffect: "non-scaling-stroke"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 90 V100 H10",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.2",
				vectorEffect: "non-scaling-stroke"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M90 100 H100 V90",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.2",
				vectorEffect: "non-scaling-stroke"
			})
		]
	});
}
function LandingPage() {
	const { navigate } = useRouter();
	const { isDarkroom, setTheme } = useTheme();
	const [selectedLayoutId, setSelectedLayoutId] = (0, import_react.useState)(LAYOUT_CATALOG[0].id);
	if (isMobileAppExperience()) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileWelcomeScreen, {});
	const selectedLayout = LAYOUT_CATALOG.find((item) => item.id === selectedLayoutId) ?? LAYOUT_CATALOG[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-canvas text-ink flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LandingHeader, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "lg:col-span-6 flex flex-col justify-center space-y-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-xs font-medium text-muted",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Live social photobooth" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mutual consent first" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Private galleries" })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "font-display font-bold tracking-tight text-ink leading-[1.08]",
										style: { fontSize: "clamp(2.25rem, 4.2vw, 3.75rem)" },
										children: "Meet through shared sparks. Capture the moment together."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed",
										children: "Meet people who share your interests, step into a live digital photobooth together, and customize your favorite strips—all privately and on your terms."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-4 pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "primary",
											size: "lg",
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" }),
											onClick: () => navigate("/home"),
											children: "Open DuetBooth"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "lg",
											onClick: () => navigate("/register"),
											children: "Create Account"
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "lg:col-span-6",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									"aria-label": "DuetBooth live dual viewfinder studio preview",
									className: "h-full min-h-[340px] sm:min-h-[400px] rounded-2xl border border-hairline bg-surface p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-[var(--shadow-card)]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-3 text-xs text-muted border-b border-hairline pb-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium text-ink",
												children: "Dual Booth Viewfinder"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono tabular-nums",
												children: "3s Sync · 2×2 & Strip"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-12 gap-3 sm:gap-4 flex-1 items-stretch",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "col-span-9 grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "relative rounded-xl border border-hairline bg-subtle p-4 flex flex-col justify-between min-h-[190px]",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ViewfinderCorners, {}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between text-[11px] font-mono text-muted tabular-nums",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "CAM A" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "4:5" })]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "my-auto flex flex-col items-center justify-center py-4",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
																"aria-hidden": "true",
																viewBox: "0 0 64 64",
																className: "w-12 h-12 text-muted/60",
																fill: "none",
																stroke: "currentColor",
																strokeWidth: "1.5",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
																	cx: "32",
																	cy: "24",
																	r: "10"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
																	d: "M16 52c1.5-8.5 7.5-13 16-13s14.5 4.5 16 13",
																	strokeLinecap: "round"
																})]
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-muted text-center whitespace-nowrap",
															children: "You · Centered"
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "relative rounded-xl border border-hairline bg-subtle p-4 flex flex-col justify-between min-h-[190px]",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ViewfinderCorners, {}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between text-[11px] font-mono text-muted tabular-nums",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "CAM B" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "4:5" })]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "my-auto flex flex-col items-center justify-center py-4",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
																"aria-hidden": "true",
																viewBox: "0 0 64 64",
																className: "w-12 h-12 text-muted/60",
																fill: "none",
																stroke: "currentColor",
																strokeWidth: "1.5",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
																	cx: "32",
																	cy: "24",
																	r: "10"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
																	d: "M16 52c1.5-8.5 7.5-13 16-13s14.5 4.5 16 13",
																	strokeLinecap: "round"
																})]
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-muted text-center whitespace-nowrap",
															children: "Partner"
														})
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "col-span-3 rounded-xl border border-hairline-strong bg-canvas p-2.5 flex flex-col justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-rows-4 gap-1.5 flex-1",
													children: [
														1,
														2,
														3,
														4
													].map((frame) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "rounded-[4px] border border-hairline bg-subtle grid grid-cols-2 gap-px p-0.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bg-surface/80 rounded-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bg-surface/60 rounded-[2px]" })]
													}, frame))
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-2 text-center font-mono text-[9px] tracking-wider text-muted tabular-nums",
													children: "04 FRAMES"
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-hairline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 text-xs text-muted",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Camera starts off" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Private print output" })
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => navigate("/match"),
													className: "min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium bg-subtle text-ink hover:bg-surface-hover border border-hairline transition-colors cursor-pointer whitespace-nowrap",
													children: "Try Random Match"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => navigate("/booth/setup"),
													className: "min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium bg-shutter text-shutter-ink hover:bg-shutter-hover transition-colors cursor-pointer whitespace-nowrap",
													children: "Solo Booth"
												})]
											})]
										})
									]
								})
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						id: "experience",
						className: "scroll-mt-16 border-t border-hairline bg-surface",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-2xl space-y-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-muted",
										children: "The Experience"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink",
										children: "From first match to finished print in four calm steps."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm sm:text-base text-ink-secondary leading-relaxed",
										children: "Whether you connect through shared hobbies or tap Random Match to talk right away, every step keeps you in control."
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6",
								children: JOURNEY_PILLARS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
									tone: "subtle",
									padding: "md",
									className: "flex flex-col justify-between gap-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-xs text-muted tabular-nums",
												children: item.index
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-display text-lg font-semibold text-ink",
												children: item.title
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm text-ink-secondary leading-relaxed",
												children: item.copy
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-mono text-muted pt-3 border-t border-hairline",
										children: item.detail
									})]
								}, item.index))
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						id: "layouts",
						className: "scroll-mt-16 border-t border-hairline bg-canvas",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "lg:col-span-6 relative rounded-2xl border border-hairline bg-subtle h-[430px] sm:h-[470px] overflow-hidden",
									children: LAYOUT_CATALOG.map((layout) => {
										const isSelected = layout.id === selectedLayout.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											"aria-hidden": !isSelected,
											"aria-label": isSelected ? `${layout.name} live print preview` : void 0,
											className: [
												"absolute inset-0 flex items-center justify-center p-6 sm:p-8",
												"transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform]",
												isSelected ? "opacity-100 scale-100 translate-y-0 pointer-events-auto" : "opacity-0 scale-[0.96] translate-y-2 pointer-events-none"
											].join(" "),
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: ["rounded-xl bg-surface border border-hairline-strong shadow-[var(--shadow-card)]", layout.frameShellClass].join(" "),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: ["grid", layout.gridClass].join(" "),
													children: Array.from({ length: layout.slotCount }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "relative rounded-md bg-subtle border border-hairline flex flex-col items-center justify-center overflow-hidden",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "grid grid-cols-2 w-full h-full",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "border-r border-hairline/70 flex items-center justify-center",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[10px] text-muted tabular-nums",
																	children: [
																		"0",
																		idx + 1,
																		"A"
																	]
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "flex items-center justify-center bg-canvas/50",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[10px] text-muted tabular-nums",
																	children: [
																		"0",
																		idx + 1,
																		"B"
																	]
																})
															})]
														})
													}, idx))
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-3 text-center font-mono text-[10px] tracking-[0.14em] text-muted",
													children: layout.footerLabel
												})]
											})
										}, layout.id);
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-6 space-y-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-muted",
													children: "8 Photobooth Layouts · 10 Studio Filters · Non-Destructive Editor"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink",
													children: "Designed like a real photo print studio."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm sm:text-base text-ink-secondary leading-relaxed",
													children: "Choose your composition before the countdown or switch layouts afterward in the Photo Editor without re-shooting a single frame."
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											role: "tablist",
											"aria-label": "Preview photobooth layouts",
											className: "flex flex-wrap gap-2",
											children: LAYOUT_CATALOG.map((layout) => {
												const active = layout.id === selectedLayout.id;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													role: "tab",
													"aria-selected": active,
													onClick: () => setSelectedLayoutId(layout.id),
													className: ["min-h-10 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer border", active ? "bg-ink text-canvas border-ink" : "bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink"].join(" "),
													children: layout.name
												}, layout.id);
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
											tone: "default",
											padding: "md",
											className: "min-h-[164px] flex flex-col justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-baseline justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "font-display text-lg font-semibold text-ink",
														children: selectedLayout.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs font-mono text-muted tabular-nums",
														children: [
															selectedLayout.aspect,
															" · ",
															selectedLayout.shots
														]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-ink-secondary leading-relaxed",
													children: selectedLayout.summary
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: "/booth/setup",
												className: "inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-shutter transition-colors",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open this layout in Solo Booth" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
													className: "w-4 h-4",
													"aria-hidden": "true"
												})]
											}) })]
										})
									]
								})]
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						id: "darkroom",
						className: "scroll-mt-16 border-t border-hairline bg-surface",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-8",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col lg:flex-row lg:items-end justify-between gap-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5 max-w-2xl",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-muted",
											children: "Warm Studio Light · Darkroom Capture Mode"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink",
											children: "Two purposeful studio environments."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm sm:text-base text-ink-secondary leading-relaxed",
											children: "Browse connections in crisp Warm Studio Light, or switch to low-glare Darkroom Capture Mode when framing shots at night so your screen never washes out your camera exposure."
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "group",
									"aria-label": "Preview studio theme",
									className: "inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline self-start lg:self-auto",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": !isDarkroom,
										onClick: () => setTheme("light"),
										className: ["min-h-10 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer", !isDarkroom ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Studio Light" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": isDarkroom,
										onClick: () => setTheme("dark"),
										className: ["min-h-10 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer", isDarkroom ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Darkroom" })]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setTheme("light"),
									"aria-pressed": !isDarkroom,
									className: [
										"text-left rounded-2xl border p-6 sm:p-8 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-6",
										"bg-[#F8F7F4] text-[#141416]",
										!isDarkroom ? "border-[#141416] ring-1 ring-[#141416]/20" : "border-[#E5E2DC] hover:border-[#D6D2C9]"
									].join(" "),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex items-center gap-2 text-sm font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
													className: "w-4 h-4 text-[#B45309]",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Warm Studio Light" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-xs text-[#6B6660]",
												children: !isDarkroom ? "Active theme" : "Click to preview"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4 space-y-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "aspect-[4/3] rounded-lg bg-[#F1EFEA] border border-[#E5E2DC] flex items-center justify-center font-mono text-[11px] text-[#6B6660]",
													children: "FRAME 01"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "aspect-[4/3] rounded-lg bg-[#F1EFEA] border border-[#E5E2DC] flex items-center justify-center font-mono text-[11px] text-[#6B6660]",
													children: "FRAME 02"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between text-xs text-[#6B6660]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Daylight print review" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-[#E11D48] font-medium",
													children: "Capture"
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-[#44403C] leading-relaxed",
											children: "Archival paper tones and crisp contrast for browsing matches, organizing strips, and editing prints in natural light."
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setTheme("dark"),
									"aria-pressed": isDarkroom,
									className: [
										"text-left rounded-2xl border p-6 sm:p-8 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-6",
										"bg-[#0E0F12] text-[#F4F4F5]",
										isDarkroom ? "border-[#F4F4F5] ring-1 ring-[#F4F4F5]/20" : "border-[#272A33] hover:border-[#373B47]"
									].join(" "),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex items-center gap-2 text-sm font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
													className: "w-4 h-4 text-[#FBBF24]",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Darkroom Capture Mode" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-xs text-[#9B9DA6]",
												children: isDarkroom ? "Active theme" : "Click to preview"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-[#272A33] bg-[#16181D] p-4 space-y-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "aspect-[4/3] rounded-lg bg-[#1E2027] border border-[#272A33] flex items-center justify-center font-mono text-[11px] text-[#9B9DA6]",
													children: "FRAME 01"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "aspect-[4/3] rounded-lg bg-[#1E2027] border border-[#272A33] flex items-center justify-center font-mono text-[11px] text-[#9B9DA6]",
													children: "FRAME 02"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between text-xs text-[#9B9DA6]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Low-glare night booth" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-[#F43F5E] font-medium",
													children: "Capture"
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-[#D4D4D8] leading-relaxed",
											children: "Deep matte surfaces reduce screen bounce on your face during evening sessions so skin tones and colors stay true."
										})
									]
								})]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						id: "safety",
						className: "scroll-mt-16 border-t border-hairline bg-canvas",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "max-w-2xl space-y-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-muted",
											children: "Privacy & Safety"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink",
											children: "Built for trust before the shutter clicks."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm sm:text-base text-ink-secondary leading-relaxed",
											children: "Consent, privacy, and respectful spaces are built into every step."
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-2 gap-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
											padding: "md",
											className: "space-y-2.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
														className: "w-5 h-5",
														"aria-hidden": "true"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-display text-lg font-semibold text-ink",
													children: "Verified Accounts & Instant Matching"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-muted leading-relaxed",
													children: "Connect through shared interests or tap Random Match to talk live right away—with instant leave and block anytime."
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
											padding: "md",
											className: "space-y-2.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
														className: "w-5 h-5",
														"aria-hidden": "true"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-display text-lg font-semibold text-ink",
													children: "You Control Your Camera & Mic"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-muted leading-relaxed",
													children: "Cameras and mics always start off. Live video is never recorded, and leaving or blocking turns everything off right away."
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
											padding: "md",
											className: "space-y-2.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
														className: "w-5 h-5",
														"aria-hidden": "true"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-display text-lg font-semibold text-ink",
													children: "Private Gallery & Shared Approval"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-muted leading-relaxed",
													children: "Your saved strips stay private—never posted to a public feed. Sharing a two-person photo requires both people to say yes."
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
											padding: "md",
											className: "space-y-2.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, {
														className: "w-5 h-5",
														"aria-hidden": "true"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-display text-lg font-semibold text-ink",
													children: "Honest, Interest-Based Matching"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm text-muted leading-relaxed",
													children: "Suggestions come strictly from the hobbies and booth styles you pick—no facial recognition, and you can delete your account anytime."
												})
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-6 flex flex-wrap items-center justify-between gap-4 border-t border-hairline",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 text-sm text-ink-secondary",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
											className: "w-4 h-4 text-muted shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Create your account or sign in to enter the DuetBooth studio." })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "primary",
										size: "md",
										onClick: () => navigate("/register"),
										children: "Get Started"
									})]
								})
							]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "border-t border-hairline bg-surface",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, {
							to: "/",
							className: "text-base"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted",
							children: "· Digital Photobooth & Live Matching"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						"aria-label": "Footer links",
						className: "flex flex-wrap items-center gap-5 text-xs font-medium text-muted",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/privacy",
								className: "hover:text-ink transition-colors",
								children: "Privacy Policy"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/child-safety",
								className: "hover:text-ink transition-colors",
								children: "Child Safety"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/delete-account",
								className: "hover:text-ink transition-colors",
								children: "Delete Account"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/support",
								className: "hover:text-ink transition-colors",
								children: "Support"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/safety",
								className: "hover:text-ink transition-colors",
								children: "Safety Center"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/login",
								className: "hover:text-ink transition-colors",
								children: "Sign In"
							})
						]
					})]
				})
			})
		]
	});
}
export { LandingPage };

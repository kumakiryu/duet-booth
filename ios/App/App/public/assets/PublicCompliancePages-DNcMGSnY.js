import { F as ShieldAlert, N as ShieldCheck, Xt as CircleQuestionMark, Zt as CircleCheck, _ as Trash2, in as Camera, mn as ArrowLeft, pt as Lock } from "./vendor-icons-BkaLwKQl.js";
import { F as Alert, U as BrandWordmark, V as Button, _t as useRouter, at as useAuth, gt as Link } from "./index-1IvEd3t8.js";
import { t as Surface } from "./Surface-CyGDDIwZ.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
// src/pages/PublicCompliancePages.tsx
var import_jsx_runtime = require_jsx_runtime();
var COMPLIANCE_NAV = [
	{
		path: "/privacy",
		label: "Privacy Policy"
	},
	{
		path: "/delete-account",
		label: "Delete Account"
	},
	{
		path: "/child-safety",
		label: "Child Safety"
	},
	{
		path: "/support",
		label: "Support"
	}
];
function ComplianceShell({ kicker, title, subtitle, activePath, children }) {
	const { navigate } = useRouter();
	const { firebaseUser } = useAuth();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-canvas text-ink flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "sticky top-0 z-30 border-b border-hairline bg-surface/95 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandWordmark, {
							to: "/",
							className: "text-base"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline text-xs text-muted truncate",
							children: "· Trust, Privacy & Support"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-4 h-4" }),
							onClick: () => navigate(firebaseUser ? "/home" : "/"),
							children: firebaseUser ? "Back to App" : "Overview"
						}), !firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							size: "sm",
							onClick: () => navigate("/login"),
							children: "Sign In"
						}) : null]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						"aria-label": "Legal and support pages",
						className: "flex flex-wrap gap-2",
						children: COMPLIANCE_NAV.map((item) => {
							const active = item.path === activePath;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: item.path,
								className: ["min-h-9 px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center", active ? "bg-ink text-canvas border-ink" : "bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink"].join(" "),
								children: item.label
							}, item.path);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "space-y-2.5 border-b border-hairline pb-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-mono uppercase tracking-wider text-muted",
								children: kicker
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink",
								children: title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm sm:text-base text-ink-secondary leading-relaxed max-w-2xl",
								children: subtitle
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-6",
						children
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom,0px)]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "DuetBooth · Adults 18+ · Mutual-Consent Digital Photobooth" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-4",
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
							})
						]
					})]
				})
			})
		]
	});
}
function PublicPrivacyPolicyPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ComplianceShell, {
		kicker: "Privacy Policy",
		title: "How DuetBooth handles your data",
		subtitle: "DuetBooth is built around private-by-default photo strips, explicit camera and microphone consent, and zero third-party ad tracking.",
		activePath: "/privacy",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-lg font-semibold text-ink",
					children: "1. Information We Collect"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "Account & Authentication Data:"
						}), " Email address and authentication identifiers managed through Firebase Authentication so you can sign in securely across web and mobile."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "Age Eligibility Verification:"
						}), " Your date of birth is collected once during onboarding solely to verify that you are at least 18 years old. It is never shown on your public profile."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "Profile & Social Preferences:"
						}), " Display name, unique @username, optional bio, avatar/banner, selected interests, connection intent, and privacy preferences."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "Photobooth Media & Messages:"
						}), " Photo strips you explicitly choose to save to your private gallery, shared posts you publish, direct messages with connections, and safety reports you submit."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "Safety & Operational Records:"
						}), " Block relationships, report submissions, moderation decisions, and minimal server error logs needed to keep DuetBooth secure and reliable."] })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-lg font-semibold text-ink",
					children: "2. Camera, Microphone & Live Video"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Cameras and microphones always start ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "off"
							}),
							" when you enter a solo, Together Booth, or Random Match session."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Live peer-to-peer WebRTC audio and video streams are transmitted directly for real-time sessions (or relayed via encrypted TURN servers when required by your network) and are",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "never secretly recorded"
							}),
							"."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Photos are captured only when you explicitly trigger the shutter countdown, and shared two-person photos honor mutual save-approval settings." })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-lg font-semibold text-ink",
					children: "3. Private Storage, Security & No Tracking"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Saved gallery photos are stored in private cloud object storage and delivered only via authenticated, short-lived signed URLs." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "All network traffic between DuetBooth apps and backend services uses HTTPS and secure WebSockets (WSS)." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"DuetBooth does ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "not"
							}),
							" sell your personal data, does",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "not"
							}),
							" embed third-party advertising trackers, and does ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "not"
							}),
							" use facial recognition or biometric matching."
						] })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-ink",
						children: "4. Retention & Deletion Controls"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-ink-secondary leading-relaxed",
						children: [
							"Inside ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/settings/privacy",
								className: "text-ink underline underline-offset-4",
								children: "Privacy Settings"
							}),
							", you can configure automatic expiration for newly saved gallery photos (30, 90, or 365 days, or keep until deleted), hide your profile from discovery, and manage blocked accounts. You may permanently delete your account and associated data at any time."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/delete-account",
						className: "inline-flex items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-4 hover:text-shutter",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Read full Account & Data Deletion instructions" })]
					}) })
				]
			})
		]
	});
}
function PublicAccountDeletionPage() {
	const { navigate } = useRouter();
	const { firebaseUser } = useAuth();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ComplianceShell, {
		kicker: "Account & Data Deletion",
		title: "Delete your DuetBooth account",
		subtitle: "You can permanently delete your DuetBooth account and associated data directly inside the app on web, Android, or iOS.",
		activePath: "/delete-account",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
			padding: "md",
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 rounded-xl bg-danger-tint text-danger inline-flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
							className: "w-5 h-5",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-semibold text-ink",
							children: "How to Delete Your Account In-App"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "Account deletion is self-service and takes effect immediately upon confirmation."
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
					className: "list-decimal pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Sign in to your DuetBooth account on Android, iOS, or the web app." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Open ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "Settings"
							}),
							" from the main navigation."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Scroll to ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "Delete Account"
							}),
							" and tap",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "Delete Account"
							}),
							"."
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							"Type the exact confirmation phrase shown on screen (for example,",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
								className: "font-mono text-xs bg-subtle px-1.5 py-0.5 rounded",
								children: "DELETE @your_username"
							}),
							") and confirm ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "Permanently Delete"
							}),
							"."
						] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-2 flex flex-wrap gap-3",
					children: [firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "destructive",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" }),
						onClick: () => navigate("/settings"),
						children: "Go to Settings to Delete Account"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						onClick: () => navigate("/login"),
						children: "Sign In to Delete Your Account"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						onClick: () => navigate("/support"),
						children: "Need Help Accessing Your Account?"
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 md:grid-cols-2 gap-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-ink",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
						className: "w-4 h-4 text-consent shrink-0",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold",
						children: "Data Permanently Removed"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "list-disc pl-5 space-y-1.5 text-sm text-ink-secondary leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Authentication login identity (Firebase Auth) and active sessions." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Account record, private date of birth, profile, @username, bio, and interests." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "All private gallery photo metadata and stored image files in private cloud storage." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Connections, pending invitations, feed posts, and block list entries." })
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-ink",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
						className: "w-4 h-4 text-muted shrink-0",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold",
						children: "Minimal Safety Retention"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-ink-secondary leading-relaxed",
					children: "To prevent repeat abuse, enforce platform bans, and meet legal safety obligations, DuetBooth may retain minimal de-identified or security-scoped moderation audit records (such as enforcement timestamps and violation categories). Private gallery photos are never retained after deletion completes."
				})]
			})]
		})]
	});
}
function PublicChildSafetyPage() {
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ComplianceShell, {
		kicker: "Child Safety Standards & CSAM Policy",
		title: "Zero tolerance for child sexual abuse and exploitation",
		subtitle: "DuetBooth is strictly an adults-only (18+) platform. We prohibit Child Sexual Abuse and Exploitation (CSAE) and Child Sexual Abuse Material (CSAM) in every form.",
		activePath: "/child-safety",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Adults 18+ Only · Zero Tolerance Policy",
				children: "DuetBooth strictly prohibits minors under 18 from creating accounts or participating in discovery, live sessions, messaging, or photobooth capture. Any attempt to share, solicit, or facilitate CSAE or CSAM results in immediate permanent account termination and reporting to relevant law-enforcement authorities."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex items-center justify-center w-9 h-9 rounded-lg bg-subtle text-ink",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-ink",
							children: "Server-Enforced 18+ Age Gate"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-ink-secondary leading-relaxed",
							children: "Every account must complete server-validated date-of-birth verification before accessing social discovery, Random Match, Together Booth, messaging, or gallery uploads. Accounts failing the 18+ check are permanently restricted from social features."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex items-center justify-center w-9 h-9 rounded-lg bg-danger-tint text-danger",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-ink",
							children: "In-App Reporting & Instant Blocking"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-ink-secondary leading-relaxed",
							children: "Every profile, active photobooth session, Random Match room, conversation, and shared photo includes one-tap Report and Block controls. Blocking immediately disconnects active rooms, disables media tracks, revokes shared photos, and prevents further contact."
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-ink",
						children: "Moderation, Escalation & Law-Enforcement Cooperation"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Safety reports — including suspected underage users, non-consensual content, and severe abuse — are routed directly to DuetBooth's staff-only Trust & Safety Moderation Console with immutable audit logging." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Moderators and administrators can immediately suspend or disable offending accounts, terminate active live sessions, and revoke shared media access." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Confirmed CSAE/CSAM incidents are preserved solely for statutory reporting and reported to appropriate regional authorities and the National Center for Missing & Exploited Children (NCMEC) in accordance with applicable law." })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-2 flex flex-wrap gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "destructive",
							onClick: () => navigate("/safety"),
							children: "Open Report & Safety Center"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => navigate("/support"),
							children: "Child Safety Contact & Support"
						})]
					})
				]
			})
		]
	});
}
function PublicSupportPage() {
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ComplianceShell, {
		kicker: "Support & Help",
		title: "DuetBooth Support",
		subtitle: "Get help with camera permissions, account recovery, privacy controls, and safety reports across web, Android, and iOS.",
		activePath: "/support",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 md:grid-cols-2 gap-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-ink",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
						className: "w-4 h-4 text-shutter shrink-0",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold",
						children: "Camera & Microphone Access"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-ink-secondary leading-relaxed",
					children: [
						"If your camera or microphone was previously denied, open your device's system settings (",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "iOS Settings → DuetBooth"
						}),
						" or",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "Android Settings → Apps → DuetBooth → Permissions"
						}),
						") and allow Camera and Microphone access, then reopen the booth."
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-ink",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleQuestionMark, {
							className: "w-4 h-4 text-ink shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold",
							children: "Password Reset & Account Recovery"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-ink-secondary leading-relaxed",
						children: [
							"Use ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-ink",
								children: "Forgot password?"
							}),
							" on the Sign In screen to request a branded password reset email. Check your spam folder if the reset link does not arrive within a few minutes."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						onClick: () => navigate("/login"),
						children: "Go to Sign In"
					}) })
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
			padding: "md",
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-lg font-semibold text-ink",
					children: "Safety Escalations & Privacy Requests"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-ink-secondary leading-relaxed",
					children: [
						"To report an abusive user, suspected underage account, or inappropriate photo, submit a confidential report inside the app through the",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/safety",
							className: "text-ink underline underline-offset-4",
							children: "Report & Safety Center"
						}),
						" ",
						"or tap ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-ink",
							children: "Report / Block"
						}),
						" inside any live session, profile, or message thread."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-3 pt-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							onClick: () => navigate("/safety"),
							children: "Report & Safety Center"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => navigate("/delete-account"),
							children: "Account Deletion Guide"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => navigate("/privacy"),
							children: "Privacy Policy"
						})
					]
				})
			]
		})]
	});
}
export { PublicAccountDeletionPage, PublicChildSafetyPage, PublicPrivacyPolicyPage, PublicSupportPage };

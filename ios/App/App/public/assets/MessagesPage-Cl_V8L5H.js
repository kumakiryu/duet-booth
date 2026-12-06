import { Ct as ImageOff, Ht as Download, J as Pin, P as ShieldAlert, Pt as Flag, Q as Palette, R as Send, St as ImagePlus, T as SmilePlus, U as Reply, Vt as Ellipsis, X as Pencil, _n as require_react, bt as Images, cn as Ban, ct as MailPlus, en as Check, f as Upload, g as Trash2, hn as Archive, lt as MailOpen, mn as ArrowDown, n as WifiOff, on as Bell, ot as MessageCircle, pn as ArrowLeft, pt as LoaderCircle, qt as Clock, rn as Camera, sn as BellOff, t as X, tn as CheckCheck, yt as Inbox, z as Search } from "./vendor-icons-R3Xuohtn.js";
import { A as BlockUserModal, B as Modal, F as Alert, H as useSignaling, L as Input, M as ReportUserModal, R as Textarea, V as Button, W as useToast, _t as useRouter, at as useAuth, j as ProfileAvatar } from "./index-CS0LzYIn.js";
import { t as require_jsx_runtime } from "./vendor-react-D6YvSmbZ.js";
import { a as VALID_MESSAGE_REACTIONS, i as TYPING_INDICATOR_TTL_MS, n as CONVERSATION_THEME_LIST, o as evaluateMessageEditEligibility, r as MAX_MESSAGE_LENGTH, t as CONVERSATION_THEMES } from "./messaging-C_psRShQ.js";
import { t as AuthenticatedMediaImage } from "./AuthenticatedMediaImage-DDYs8wds.js";
import { a as formatPhotoBytes, c as uploadPhotoWithProgress, n as createThumbnailBlob, r as downloadAuthenticatedMedia, s as generateUploadIdempotencyKey } from "./gallery-client-CunSZEsZ.js";
// src/components/messaging/ConversationSidebar.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function formatShortTime(iso) {
	if (!iso) return "";
	const date = new Date(iso);
	const diffMs = Date.now() - date.getTime();
	const mins = Math.floor(diffMs / 6e4);
	if (mins < 1) return "now";
	if (mins < 60) return `${mins}m`;
	const hrs = Math.floor(mins / 60);
	if (hrs < 24) return `${hrs}h`;
	const days = Math.floor(hrs / 24);
	if (days < 7) return `${days}d`;
	return date.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric"
	});
}
function ConversationSidebar({ conversations, selectedConversationId, activeTab, searchQuery, loading, error, unreadCount, pendingRequestCount, archivedCount, onSelectTab, onSearchChange, onSelectConversation, onRetry, onStartNewChat }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		"aria-label": "Conversations list",
		className: "flex flex-col h-full bg-surface border-r border-hairline min-w-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-4 pt-4 pb-3 border-b border-hairline space-y-3 shrink-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-lg font-semibold text-ink tracking-tight",
						children: "Messages"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-muted",
						children: "Private 1:1 conversations"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onStartNewChat,
						"aria-label": "Start a new message or request",
						title: "New message",
						className: "inline-flex items-center justify-center w-9 h-9 rounded-xl bg-shutter text-shutter-ink hover:opacity-90 transition-opacity cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailPlus, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							className: "w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "search",
							value: searchQuery,
							onChange: (e) => onSearchChange(e.target.value),
							placeholder: "Search conversations...",
							"aria-label": "Search conversations by name or message",
							className: "w-full h-9 pl-9 pr-8 rounded-xl bg-canvas border border-hairline text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-shutter"
						}),
						searchQuery ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onSearchChange(""),
							"aria-label": "Clear search",
							className: "absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md text-muted hover:text-ink flex items-center justify-center cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							})
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1 overflow-x-auto no-scrollbar",
					role: "tablist",
					children: [
						{
							id: "all",
							label: "Inbox"
						},
						{
							id: "unread",
							label: "Unread",
							count: unreadCount
						},
						{
							id: "requests",
							label: "Requests",
							count: pendingRequestCount
						},
						{
							id: "archived",
							label: "Archived",
							count: archivedCount
						}
					].map((tab) => {
						const active = activeTab === tab.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							role: "tab",
							"aria-selected": active,
							onClick: () => onSelectTab(tab.id),
							className: ["px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer shrink-0", active ? "bg-subtle text-ink border border-hairline" : "text-muted hover:text-ink hover:bg-subtle/50 border border-transparent"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label }), tab.count && tab.count > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: ["inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-mono font-semibold tabular-nums", tab.id === "requests" || tab.id === "unread" ? "bg-shutter text-shutter-ink" : "bg-canvas text-muted border border-hairline"].join(" "),
								children: tab.count > 99 ? "99+" : tab.count
							}) : null]
						}, tab.id);
					})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex-1 overflow-y-auto divide-y divide-hairline/60",
			children: loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-3 space-y-2.5",
				children: [
					0,
					1,
					2,
					3,
					4
				].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 p-2.5 rounded-xl animate-pulse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-11 h-11 rounded-xl bg-subtle shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 space-y-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-2/3 rounded bg-subtle" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-5/6 rounded bg-subtle" })]
					})]
				}, idx))
			}) : error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 text-center space-y-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-ink",
						children: "Unable to load conversations"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: error
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onRetry,
						className: "px-3 py-1.5 rounded-lg text-xs font-medium bg-subtle text-ink hover:bg-subtle/80 border border-hairline cursor-pointer",
						children: "Try again"
					})
				]
			}) : conversations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-6 text-center space-y-2",
				children: [
					activeTab === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, {
						className: "w-5 h-5 mx-auto text-muted",
						"aria-hidden": "true"
					}) : activeTab === "requests" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inbox, {
						className: "w-5 h-5 mx-auto text-muted",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
						className: "w-5 h-5 mx-auto text-muted",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-ink",
						children: searchQuery ? "No matching conversations" : activeTab === "unread" ? "All caught up" : activeTab === "archived" ? "No archived conversations" : "No conversations yet"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted leading-relaxed",
						children: searchQuery ? "Try searching a different name or handle." : activeTab === "unread" ? "You have read all your messages." : activeTab === "archived" ? "Conversations you archive stay tucked away here." : "Start a conversation from your Connections or send a message request."
					})
				]
			}) : conversations.map((conv) => {
				const isSelected = conv.id === selectedConversationId && activeTab !== "requests";
				const isUnread = conv.unreadCount > 0 || conv.markedUnread;
				const isOnline = conv.peer.onlineStatus === "online" || conv.peer.onlineStatus === "in_booth";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onSelectConversation(conv.id),
					className: ["w-full px-3.5 py-3 text-left flex items-center gap-3 transition-colors cursor-pointer min-w-0", isSelected ? "bg-subtle border-l-2 border-l-shutter" : "hover:bg-subtle/50 border-l-2 border-l-transparent"].join(" "),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
							displayName: conv.peer.displayName,
							avatarUrl: conv.peer.avatarUrl,
							size: "md"
						}), isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							title: conv.peer.onlineStatus === "in_booth" ? "In Photobooth" : "Online",
							"aria-label": conv.peer.onlineStatus === "in_booth" ? "In Photobooth" : "Online",
							className: "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-consent ring-2 ring-surface"
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1 space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: ["text-sm truncate", isUnread ? "font-semibold text-ink" : "font-medium text-ink"].join(" "),
								children: conv.peer.displayName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-mono text-muted shrink-0 tabular-nums",
								children: formatShortTime(conv.lastMessageAt || conv.updatedAt)
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: ["text-xs truncate", isUnread ? "text-ink font-medium" : "text-muted"].join(" "),
								children: conv.isBlocked ? "Messaging unavailable" : conv.lastMessagePreview || "Say hello to start chatting"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1 shrink-0",
								children: [
									conv.isPinned ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pin, {
										className: "w-3 h-3 text-muted",
										"aria-label": "Pinned"
									}) : null,
									conv.isMuted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellOff, {
										className: "w-3 h-3 text-muted",
										"aria-label": "Muted"
									}) : null,
									conv.unreadCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-shutter text-shutter-ink text-[10px] font-mono font-semibold tabular-nums",
										children: conv.unreadCount > 99 ? "99+" : conv.unreadCount
									}) : conv.markedUnread ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-2.5 h-2.5 rounded-full bg-shutter",
										"aria-label": "Marked unread"
									}) : null
								]
							})]
						})]
					})]
				}, conv.id);
			})
		})]
	});
}
// src/components/messaging/ConversationThemePicker.tsx
function ConversationThemePicker({ activeTheme, busy, onSelect }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-3 rounded-2xl bg-surface border border-hairline shadow-overlay w-72 max-w-[calc(100vw-2rem)] space-y-2.5",
		role: "region",
		"aria-label": "Conversation themes",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between px-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 text-xs font-semibold text-ink",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, {
						className: "w-3.5 h-3.5 text-shutter",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Conversation Theme" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-mono text-muted",
					children: "6 styles"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-2",
				role: "radiogroup",
				"aria-label": "Select chat theme",
				children: CONVERSATION_THEME_LIST.map((theme) => {
					const isSelected = theme.id === activeTheme;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "radio",
						"aria-checked": isSelected,
						disabled: busy,
						onClick: () => onSelect(theme.id),
						className: ["group text-left p-2.5 rounded-xl border transition-all duration-150 cursor-pointer disabled:opacity-60", isSelected ? "border-shutter bg-subtle ring-1 ring-shutter/30" : "border-hairline bg-canvas hover:border-muted/50 hover:bg-subtle/60"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 mb-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1",
								"aria-hidden": "true",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-4 h-4 rounded-full border border-black/15",
									style: { backgroundColor: theme.swatchSurface }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-4 h-4 -ml-1.5 rounded-full border border-white/60 shadow-xs",
									style: { backgroundColor: theme.swatchBubble }
								})]
							}), isSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
								className: "w-3.5 h-3.5 text-shutter shrink-0",
								"aria-hidden": "true"
							}) : null]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-ink leading-tight truncate",
							children: theme.label
						})]
					}, theme.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "px-1 text-[11px] text-muted leading-snug",
				children: "Theme preference applies to your conversation view and syncs across your devices."
			})
		]
	});
}
// src/components/messaging/ConversationHeader.tsx
function formatPeerPresence(status) {
	if (status === "online") return "Online";
	if (status === "in_booth") return "In Photobooth";
	if (status === "away") return "Away";
	return null;
}
function ConversationHeader({ conversation, isPeerTyping, searchOpen, searchQuery, themeBusy, onBackMobile, onOpenProfile, onToggleSearch, onSearchQueryChange, onSelectTheme, onUpdatePrefs, onHideConversation, onInviteBooth, onReportPeer, onBlockPeer }) {
	const [themeOpen, setThemeOpen] = (0, import_react.useState)(false);
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const popoverRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setThemeOpen(false);
		setMenuOpen(false);
	}, [conversation.id]);
	(0, import_react.useEffect)(() => {
		if (!themeOpen && !menuOpen) return;
		const handlePointerDown = (ev) => {
			if (popoverRef.current && !popoverRef.current.contains(ev.target)) {
				setThemeOpen(false);
				setMenuOpen(false);
			}
		};
		const handleKey = (ev) => {
			if (ev.key === "Escape") {
				setThemeOpen(false);
				setMenuOpen(false);
			}
		};
		document.addEventListener("mousedown", handlePointerDown);
		document.addEventListener("keydown", handleKey);
		return () => {
			document.removeEventListener("mousedown", handlePointerDown);
			document.removeEventListener("keydown", handleKey);
		};
	}, [themeOpen, menuOpen]);
	const themeSpec = CONVERSATION_THEMES[conversation.theme] ?? CONVERSATION_THEMES.warm_studio;
	const presenceLabel = formatPeerPresence(conversation.peer.onlineStatus);
	const isOnline = conversation.peer.onlineStatus === "online" || conversation.peer.onlineStatus === "in_booth";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: ["shrink-0 bg-surface border-b px-3 sm:px-5 py-2.5 flex flex-col gap-2", themeSpec.headerAccentClass].join(" "),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-2 min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2.5 min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onBackMobile,
					"aria-label": "Back to conversations",
					className: "md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl text-ink hover:bg-subtle transition-colors cursor-pointer shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
						className: "w-5 h-5",
						"aria-hidden": "true"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onOpenProfile(conversation.peer.username),
					className: "flex items-center gap-2.5 min-w-0 text-left group cursor-pointer rounded-xl focus:outline-none focus:ring-2 focus:ring-shutter",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
							displayName: conversation.peer.displayName,
							avatarUrl: conversation.peer.avatarUrl,
							size: "sm"
						}), isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							className: "absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-consent ring-2 ring-surface"
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-ink group-hover:text-shutter transition-colors truncate",
							children: conversation.peer.displayName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-mono text-muted truncate",
							children: isPeerTyping ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-shutter font-medium",
								children: "Typing..."
							}) : presenceLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"@",
								conversation.peer.username,
								" · ",
								presenceLabel
							] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["@", conversation.peer.username] })
						})]
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: popoverRef,
				className: "relative flex items-center gap-1 shrink-0",
				children: [
					conversation.areMutuallyConnected && !conversation.isBlocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onInviteBooth,
						title: "Open Photobooth",
						"aria-label": "Open Photobooth with connection",
						className: "hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onToggleSearch,
						"aria-label": "Search messages in conversation",
						"aria-pressed": searchOpen,
						title: "Search in conversation",
						className: ["inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors cursor-pointer", searchOpen ? "bg-subtle text-shutter" : "text-muted hover:text-ink hover:bg-subtle"].join(" "),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setMenuOpen(false);
							setThemeOpen((prev) => !prev);
						},
						"aria-label": "Change conversation theme",
						"aria-expanded": themeOpen,
						title: "Conversation theme",
						className: ["inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors cursor-pointer", themeOpen ? "bg-subtle text-shutter" : "text-muted hover:text-ink hover:bg-subtle"].join(" "),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setThemeOpen(false);
							setMenuOpen((prev) => !prev);
						},
						"aria-label": "More conversation actions",
						"aria-expanded": menuOpen,
						title: "More actions",
						className: ["inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors cursor-pointer", menuOpen ? "bg-subtle text-ink" : "text-muted hover:text-ink hover:bg-subtle"].join(" "),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}),
					themeOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute right-0 top-11 z-30",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConversationThemePicker, {
							activeTheme: conversation.theme,
							busy: themeBusy,
							onSelect: (theme) => {
								onSelectTheme(theme);
								setThemeOpen(false);
							}
						})
					}) : null,
					menuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "menu",
						"aria-label": "Conversation options",
						className: "absolute right-0 top-11 z-30 w-56 rounded-2xl bg-surface border border-hairline shadow-overlay py-1.5 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onUpdatePrefs({ isPinned: !conversation.isPinned });
									setMenuOpen(false);
								},
								className: "w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pin, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: conversation.isPinned ? "Unpin conversation" : "Pin conversation" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onUpdatePrefs({ isMuted: !conversation.isMuted });
									setMenuOpen(false);
								},
								className: "w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer",
								children: [conversation.isMuted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellOff, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: conversation.isMuted ? "Unmute notifications" : "Mute notifications" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onUpdatePrefs({ markedUnread: !conversation.markedUnread });
									setMenuOpen(false);
								},
								className: "w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailOpen, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: conversation.markedUnread ? "Mark as read" : "Mark as unread" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onUpdatePrefs({ isArchived: !conversation.isArchived });
									setMenuOpen(false);
								},
								className: "w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: conversation.isArchived ? "Move to Inbox" : "Archive conversation" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onHideConversation();
									setMenuOpen(false);
								},
								className: "w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Clear & hide for me" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-1.5 border-t border-hairline" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onReportPeer();
									setMenuOpen(false);
								},
								className: "w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-ink hover:bg-subtle cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
									className: "w-4 h-4 text-muted",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Report conversation" })]
							}),
							!conversation.isBlockedByMe ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onBlockPeer();
									setMenuOpen(false);
								},
								className: "w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-danger hover:bg-subtle cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, {
									className: "w-4 h-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Block @", conversation.peer.username] })]
							}) : null
						]
					}) : null
				]
			})]
		}), searchOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 pt-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative flex-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
						className: "w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "search",
						value: searchQuery,
						onChange: (e) => onSearchQueryChange(e.target.value),
						placeholder: "Find messages in this chat...",
						"aria-label": "Find messages in this conversation",
						autoFocus: true,
						className: "w-full h-8 pl-8 pr-8 rounded-lg bg-canvas border border-hairline text-xs text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-shutter"
					}),
					searchQuery ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onSearchQueryChange(""),
						"aria-label": "Clear message search",
						className: "absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded text-muted hover:text-ink flex items-center justify-center cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						})
					}) : null
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => {
					onSearchQueryChange("");
					onToggleSearch();
				},
				className: "text-xs font-medium text-muted hover:text-ink px-2 py-1 cursor-pointer",
				children: "Done"
			})]
		}) : null]
	});
}
// src/components/messaging/MessageTimeline.tsx
function formatMessageTime(iso) {
	return new Date(iso).toLocaleTimeString(void 0, {
		hour: "numeric",
		minute: "2-digit"
	});
}
function formatDayDivider(iso) {
	const date = new Date(iso);
	const today = /* @__PURE__ */ new Date();
	const yesterday = /* @__PURE__ */ new Date();
	yesterday.setDate(today.getDate() - 1);
	if (date.toDateString() === today.toDateString()) return "Today";
	if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
	return date.toLocaleDateString(void 0, {
		weekday: "short",
		month: "short",
		day: "numeric"
	});
}
function MessageTimeline({ conversation, messages, currentUserId, loading, loadingOlder, hasMoreOlder, isPeerTyping, searchQuery, onLoadOlder, onReply, onStartEdit, onDeleteMessage, onToggleReaction, onReportMessage }) {
	const scrollRef = (0, import_react.useRef)(null);
	const bottomRef = (0, import_react.useRef)(null);
	const prevCountRef = (0, import_react.useRef)(0);
	const prevConvIdRef = (0, import_react.useRef)(null);
	const [showJumpBottom, setShowJumpBottom] = (0, import_react.useState)(false);
	const [reactionMenuMsgId, setReactionMenuMsgId] = (0, import_react.useState)(null);
	const [lightboxAttachment, setLightboxAttachment] = (0, import_react.useState)(null);
	const [downloading, setDownloading] = (0, import_react.useState)(false);
	const themeSpec = CONVERSATION_THEMES[conversation.theme] ?? CONVERSATION_THEMES.warm_studio;
	const isDarkThemeSurface = conversation.theme === "darkroom" || conversation.theme === "midnight";
	(0, import_react.useEffect)(() => {
		const container = scrollRef.current;
		if (!container) return;
		const convChanged = prevConvIdRef.current !== conversation.id;
		const grew = messages.length > prevCountRef.current;
		prevConvIdRef.current = conversation.id;
		prevCountRef.current = messages.length;
		if (convChanged) {
			bottomRef.current?.scrollIntoView({ behavior: "auto" });
			setShowJumpBottom(false);
			return;
		}
		if (grew) {
			if (container.scrollHeight - container.scrollTop - container.clientHeight < 220) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
			else setShowJumpBottom(true);
		}
	}, [conversation.id, messages.length]);
	(0, import_react.useEffect)(() => {
		if (!reactionMenuMsgId) return;
		const close = () => setReactionMenuMsgId(null);
		const handleKey = (e) => {
			if (e.key === "Escape") close();
		};
		document.addEventListener("keydown", handleKey);
		return () => document.removeEventListener("keydown", handleKey);
	}, [reactionMenuMsgId]);
	const handleScroll = () => {
		const container = scrollRef.current;
		if (!container) return;
		const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
		setShowJumpBottom(distanceFromBottom > 260);
	};
	const lastOwnMessageId = [...messages].reverse().find((m) => m.senderId === currentUserId && m.messageType !== "system")?.id;
	const peerSeenLastOwn = Boolean(conversation.canShowReadReceipts && lastOwnMessageId && conversation.peerLastReadMessageId && (conversation.peerLastReadMessageId === lastOwnMessageId || conversation.peerLastReadAt && new Date(conversation.peerLastReadAt).getTime() >= new Date(messages.find((m) => m.id === lastOwnMessageId)?.createdAt ?? 0).getTime()));
	const handleDownloadLightbox = async () => {
		if (!lightboxAttachment?.assetId) return;
		setDownloading(true);
		try {
			const safeTitle = (lightboxAttachment.title || "duetbooth-photo").replace(/[^a-z0-9_-]+/gi, "-");
			await downloadAuthenticatedMedia(lightboxAttachment.assetId, `${safeTitle}.png`);
		} finally {
			setDownloading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative flex-1 min-h-0 flex flex-col ${themeSpec.threadSurfaceClass}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: scrollRef,
				onScroll: handleScroll,
				className: "flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-3",
				"aria-live": "polite",
				"aria-label": "Conversation messages",
				children: [
					hasMoreOlder && !loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-center pb-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: loadingOlder,
							onClick: onLoadOlder,
							className: "px-3.5 py-1.5 rounded-full text-xs font-medium bg-surface/90 text-ink border border-hairline hover:bg-subtle transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60",
							children: [loadingOlder ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loadingOlder ? "Loading earlier messages..." : "Load earlier messages" })]
						})
					}) : null,
					loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3 py-4",
						children: [
							0,
							1,
							2,
							3
						].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `flex ${idx % 2 === 0 ? "justify-start" : "justify-end"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-12 w-56 max-w-[75%] rounded-2xl bg-subtle/80 animate-pulse" })
						}, idx))
					}) : messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4 space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: ["text-sm font-medium", isDarkThemeSurface ? "text-white/90" : "text-ink"].join(" "),
							children: searchQuery ? "No messages matched your search" : `Start chatting with ${conversation.peer.displayName}`
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: ["text-xs max-w-xs leading-relaxed", isDarkThemeSurface ? "text-white/60" : "text-muted"].join(" "),
							children: searchQuery ? "Try a different keyword or clear the search filter." : "Send a note or share a private photobooth strip to kick off the conversation."
						})]
					}) : messages.map((msg, index) => {
						const prevMsg = index > 0 ? messages[index - 1] : null;
						const showDayDivider = !prevMsg || new Date(prevMsg.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();
						const isOwn = msg.senderId === currentUserId;
						const isSystem = msg.messageType === "system";
						const editCheck = evaluateMessageEditEligibility({
							senderId: msg.senderId,
							actorUserId: currentUserId,
							messageType: msg.messageType,
							deletedForEveryoneAt: msg.deletedForEveryoneAt,
							createdAt: msg.createdAt
						});
						if (isSystem) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [showDayDivider ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center py-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-surface/85 text-muted border border-hairline",
									children: formatDayDivider(msg.createdAt)
								})
							}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center py-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-3 py-1 rounded-full text-xs text-muted bg-surface/80 border border-hairline text-center max-w-md",
									children: msg.body
								})
							})]
						}, msg.id);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [showDayDivider ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center py-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-surface/85 text-muted border border-hairline",
									children: formatDayDivider(msg.createdAt)
								})
							}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: ["group flex flex-col gap-1", isOwn ? "items-end" : "items-start"].join(" "),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: ["flex items-end gap-1.5 max-w-[85%] sm:max-w-[74%] min-w-0", isOwn ? "flex-row-reverse" : "flex-row"].join(" "),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: ["rounded-2xl px-3.5 py-2.5 shadow-xs min-w-0 max-w-full", msg.isDeletedForEveryone ? "bg-surface/85 text-muted border border-dashed border-hairline italic" : isOwn ? `${themeSpec.ownBubbleClass} rounded-br-md` : `${themeSpec.peerBubbleClass} rounded-bl-md`].join(" "),
											children: [
												msg.replyTo && !msg.isDeletedForEveryone ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: ["mb-2 px-2.5 py-1.5 rounded-lg border-l-2 text-xs leading-snug", isOwn ? themeSpec.ownQuoteClass : themeSpec.peerQuoteClass].join(" "),
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-[11px] truncate",
														children: msg.replyTo.senderDisplayName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "truncate opacity-90",
														children: msg.replyTo.isDeletedForEveryone ? "Message removed" : msg.replyTo.bodyPreview
													})]
												}) : null,
												!msg.isDeletedForEveryone && msg.attachments.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "space-y-2 mb-1.5",
													children: msg.attachments.map((att) => {
														const viewableAssetId = att.status === "active" ? att.thumbnailAssetId || att.assetId : null;
														if (!viewableAssetId) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "px-3 py-4 rounded-xl bg-black/15 border border-white/15 flex items-center gap-2 text-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageOff, {
																className: "w-4 h-4 shrink-0 opacity-80",
																"aria-hidden": "true"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: att.status === "deleted" ? "Photo was removed by its owner." : att.status === "restricted" ? "Photo unavailable due to safety review." : "Photo access revoked." })]
														}, att.id);
														return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setLightboxAttachment(att),
															"aria-label": `View photo ${att.title || "attachment"} full size`,
															className: "block rounded-xl overflow-hidden border border-black/10 bg-black/10 max-w-[260px] sm:max-w-[300px] cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/80",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
																assetId: viewableAssetId,
																alt: att.title || "Shared private photo",
																className: "w-full max-h-72 object-cover",
																containerClassName: "w-56 h-44"
															})
														}, att.id);
													})
												}) : null,
												msg.isDeletedForEveryone ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs",
													children: "This message was removed."
												}) : msg.body ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm leading-relaxed whitespace-pre-wrap break-words",
													children: msg.body
												}) : null,
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: ["mt-1 flex items-center justify-end gap-1.5 text-[10px] font-mono tabular-nums", msg.isDeletedForEveryone ? "text-muted" : isOwn ? "opacity-80" : "opacity-70"].join(" "),
													children: [
														msg.editedAt && !msg.isDeletedForEveryone ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "edited" }) : null,
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatMessageTime(msg.createdAt) }),
														isOwn && !msg.isDeletedForEveryone ? msg.localStatus === "sending" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															"aria-label": "Sending",
															children: "…"
														}) : msg.id === lastOwnMessageId && peerSeenLastOwn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, {
															className: "w-3.5 h-3.5",
															"aria-label": "Seen"
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
															className: "w-3 h-3",
															"aria-label": "Delivered"
														}) : null
													]
												})
											]
										}), !msg.isDeletedForEveryone && msg.localStatus !== "sending" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setReactionMenuMsgId((prev) => prev === msg.id ? null : msg.id),
													"aria-label": "React to message",
													title: "React",
													className: "w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SmilePlus, {
														className: "w-3.5 h-3.5",
														"aria-hidden": "true"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onReply(msg),
													"aria-label": "Reply to message",
													title: "Reply",
													className: "w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reply, {
														className: "w-3.5 h-3.5",
														"aria-hidden": "true"
													})
												}),
												editCheck.allowed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onStartEdit(msg),
													"aria-label": "Edit message",
													title: "Edit (within 15m)",
													className: "w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, {
														className: "w-3.5 h-3.5",
														"aria-hidden": "true"
													})
												}) : null,
												isOwn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onDeleteMessage(msg.id, "everyone"),
													"aria-label": "Delete message for everyone",
													title: "Delete for everyone",
													className: "w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-danger flex items-center justify-center cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
														className: "w-3.5 h-3.5",
														"aria-hidden": "true"
													})
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onDeleteMessage(msg.id, "me"),
													"aria-label": "Hide message for me",
													title: "Delete for me",
													className: "w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-ink flex items-center justify-center cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
														className: "w-3.5 h-3.5",
														"aria-hidden": "true"
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onReportMessage(msg.id),
													"aria-label": "Report message",
													title: "Report message",
													className: "w-7 h-7 rounded-lg bg-surface/90 border border-hairline text-muted hover:text-danger flex items-center justify-center cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
														className: "w-3.5 h-3.5",
														"aria-hidden": "true"
													})
												})] }),
												reactionMenuMsgId === msg.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													role: "toolbar",
													"aria-label": "Choose reaction",
													className: ["absolute bottom-9 z-20 flex items-center gap-0.5 p-1 rounded-full bg-surface border border-hairline shadow-overlay", isOwn ? "right-0" : "left-0"].join(" "),
													children: VALID_MESSAGE_REACTIONS.map((emoji) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => {
															onToggleReaction(msg.id, emoji);
															setReactionMenuMsgId(null);
														},
														"aria-label": `React with ${emoji}`,
														className: "w-8 h-8 rounded-full hover:bg-subtle flex items-center justify-center text-base transition-transform hover:scale-110 cursor-pointer",
														children: emoji
													}, emoji))
												}) : null
											]
										}) : null]
									}),
									msg.reactions.length > 0 && !msg.isDeletedForEveryone ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: ["flex flex-wrap items-center gap-1 px-1", isOwn ? "justify-end" : "justify-start"].join(" "),
										children: msg.reactions.map((reaction) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => onToggleReaction(msg.id, reaction.emoji),
											"aria-pressed": reaction.reactedByMe,
											className: ["px-2 py-0.5 rounded-full text-xs inline-flex items-center gap-1 border transition-colors cursor-pointer", reaction.reactedByMe ? "bg-shutter/15 border-shutter text-ink font-medium" : "bg-surface/95 border-hairline text-ink hover:bg-subtle"].join(" "),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reaction.emoji }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-mono tabular-nums",
												children: reaction.count
											})]
										}, reaction.emoji))
									}) : null,
									isOwn && msg.id === lastOwnMessageId && peerSeenLastOwn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: ["text-[11px] font-mono px-1", isDarkThemeSurface ? "text-white/60" : "text-muted"].join(" "),
										children: "Seen"
									}) : null
								]
							})]
						}, msg.id);
					}),
					isPeerTyping ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-start",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-3.5 py-2 rounded-2xl rounded-bl-md bg-surface/90 border border-hairline text-xs text-muted inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1",
								"aria-hidden": "true",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-shutter animate-bounce [animation-delay:0ms]" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-shutter animate-bounce [animation-delay:120ms]" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-shutter animate-bounce [animation-delay:240ms]" })
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [conversation.peer.displayName, " is typing..."] })]
						})
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: bottomRef })
				]
			}),
			showJumpBottom ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => bottomRef.current?.scrollIntoView({ behavior: "smooth" }),
				"aria-label": "Scroll to latest messages",
				className: "absolute right-4 bottom-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface text-ink border border-hairline shadow-overlay text-xs font-medium hover:bg-subtle cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, {
					className: "w-3.5 h-3.5 text-shutter",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Latest" })]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(lightboxAttachment),
				onClose: () => setLightboxAttachment(null),
				title: lightboxAttachment?.title || "Shared private photo",
				description: "Authenticated private photo from this conversation.",
				children: lightboxAttachment?.assetId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl overflow-hidden border border-hairline bg-subtle flex items-center justify-center max-h-[65vh]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
							assetId: lightboxAttachment.assetId,
							alt: lightboxAttachment.title || "Shared photo",
							className: "max-h-[65vh] w-auto object-contain",
							containerClassName: "w-full h-72",
							priority: true
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => setLightboxAttachment(null),
							children: "Close"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							loading: downloading,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }),
							onClick: () => void handleDownloadLightbox(),
							children: "Download"
						})]
					})]
				}) : null
			})
		]
	});
}
// src/components/messaging/MessageComposer.tsx
function MessageComposer({ disabled, disabledReason, wsDisconnected, sending, replyTarget, editingMessage, selectedAttachment, onOpenAttachmentPicker, onClearAttachment, onClearReply, onCancelEdit, onTypingActivity, onSend, onSubmitEdit }) {
	const [text, setText] = (0, import_react.useState)("");
	const textareaRef = (0, import_react.useRef)(null);
	const idleTimerRef = (0, import_react.useRef)(null);
	const lastTypingEmitRef = (0, import_react.useRef)(0);
	(0, import_react.useEffect)(() => {
		if (editingMessage) {
			setText(editingMessage.body);
			textareaRef.current?.focus();
		}
	}, [editingMessage]);
	(0, import_react.useEffect)(() => {
		if (replyTarget) textareaRef.current?.focus();
	}, [replyTarget]);
	(0, import_react.useEffect)(() => {
		const el = textareaRef.current;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${Math.min(140, Math.max(40, el.scrollHeight))}px`;
	}, [text]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
		};
	}, []);
	const stopTypingSoon = () => {
		if (idleTimerRef.current !== null) {
			window.clearTimeout(idleTimerRef.current);
			idleTimerRef.current = null;
		}
		onTypingActivity(false);
	};
	const handleChange = (nextValue) => {
		setText(nextValue);
		if (editingMessage || disabled) return;
		if (!(nextValue.trim().length > 0)) {
			stopTypingSoon();
			return;
		}
		const now = Date.now();
		if (now - lastTypingEmitRef.current > 2400) {
			lastTypingEmitRef.current = now;
			onTypingActivity(true);
		}
		if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
		idleTimerRef.current = window.setTimeout(() => {
			onTypingActivity(false);
			idleTimerRef.current = null;
		}, 2800);
	};
	const trimmed = text.trim();
	const canSubmit = Boolean(!disabled && !sending && (editingMessage ? trimmed.length > 0 && trimmed !== editingMessage.body.trim() : trimmed.length > 0 || selectedAttachment !== null) && trimmed.length <= 2e3);
	const handleSubmit = async () => {
		if (!canSubmit) return;
		stopTypingSoon();
		if (editingMessage) {
			await onSubmitEdit(editingMessage.id, trimmed);
			setText("");
			return;
		}
		const payload = trimmed;
		setText("");
		await onSend(payload);
	};
	const handleKeyDown = (e) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSubmit();
		} else if (e.key === "Escape") {
			if (editingMessage) {
				setText("");
				onCancelEdit();
			} else if (replyTarget) onClearReply();
		}
	};
	if (disabled) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "shrink-0 px-4 py-3.5 bg-surface border-t border-hairline text-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted",
			children: disabledReason || "You can no longer send messages in this conversation."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "shrink-0 bg-surface border-t border-hairline px-3 sm:px-4 py-2.5 space-y-2",
		children: [
			wsDisconnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1.5 text-[11px] font-mono text-warning px-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, {
					className: "w-3.5 h-3.5 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reconnecting live channel — messages still send securely via HTTPS." })]
			}) : null,
			editingMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-subtle border border-hairline text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, {
						className: "w-3.5 h-3.5 text-shutter shrink-0",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium text-ink",
							children: "Editing message"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-muted truncate",
							children: editingMessage.body
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => {
						setText("");
						onCancelEdit();
					},
					"aria-label": "Cancel editing",
					className: "w-6 h-6 rounded-md text-muted hover:text-ink flex items-center justify-center cursor-pointer shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "w-3.5 h-3.5",
						"aria-hidden": "true"
					})
				})]
			}) : replyTarget ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-subtle border border-hairline text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reply, {
						className: "w-3.5 h-3.5 text-shutter shrink-0",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium text-ink",
							children: "Replying to message"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-muted truncate",
							children: replyTarget.body || (replyTarget.messageType === "photo" ? "Photo" : "Message")
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClearReply,
					"aria-label": "Cancel reply",
					className: "w-6 h-6 rounded-md text-muted hover:text-ink flex items-center justify-center cursor-pointer shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "w-3.5 h-3.5",
						"aria-hidden": "true"
					})
				})]
			}) : null,
			selectedAttachment && !editingMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-subtle border border-hairline",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-11 h-11 rounded-lg overflow-hidden border border-hairline shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
							assetId: selectedAttachment.thumbnailAssetId || selectedAttachment.assetId,
							alt: selectedAttachment.title,
							className: "w-full h-full object-cover",
							priority: true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-ink truncate",
							children: selectedAttachment.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-muted",
							children: "Private photo attached · Add a caption or send"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClearAttachment,
						"aria-label": "Remove attached photo",
						className: "w-7 h-7 rounded-lg text-muted hover:text-ink hover:bg-canvas flex items-center justify-center cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-end gap-2",
				children: [
					!editingMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onOpenAttachmentPicker,
						"aria-label": "Attach private photo",
						title: "Attach photo from gallery or upload",
						className: "inline-flex items-center justify-center w-10 h-10 rounded-xl border border-hairline bg-canvas text-muted hover:text-ink hover:border-shutter/60 transition-colors cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 min-w-0 relative",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							ref: textareaRef,
							rows: 1,
							value: text,
							onChange: (e) => handleChange(e.target.value),
							onKeyDown: handleKeyDown,
							maxLength: MAX_MESSAGE_LENGTH + 50,
							placeholder: editingMessage ? "Edit your message..." : selectedAttachment ? "Add an optional caption..." : "Write a message...",
							"aria-label": editingMessage ? "Edit message text" : "Message text",
							className: "w-full min-h-10 max-h-36 px-3.5 py-2.5 rounded-xl bg-canvas border border-hairline text-sm text-ink placeholder:text-muted resize-none focus:outline-none focus:ring-2 focus:ring-shutter leading-snug"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: !canSubmit,
						onClick: () => void handleSubmit(),
						"aria-label": editingMessage ? "Save edited message" : "Send message",
						className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-shutter text-shutter-ink hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					})
				]
			}),
			text.length > 1750 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-end px-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: ["text-[11px] font-mono tabular-nums", trimmed.length > 2e3 ? "text-danger font-semibold" : "text-muted"].join(" "),
					children: [
						trimmed.length,
						" / ",
						MAX_MESSAGE_LENGTH
					]
				})
			}) : null
		]
	});
}
// src/components/messaging/MessageRequestPanel.tsx
function formatRelativeDate(iso) {
	const diffMs = Date.now() - new Date(iso).getTime();
	const mins = Math.max(1, Math.floor(diffMs / 6e4));
	if (mins < 60) return `${mins}m ago`;
	const hrs = Math.floor(mins / 60);
	if (hrs < 24) return `${hrs}h ago`;
	return `${Math.floor(hrs / 24)}d ago`;
}
function MessageRequestPanel({ incoming, outgoing, loading, busyId, onAccept, onDecline, onCancel, onSendNewRequest, onOpenProfile }) {
	const [newOpen, setNewOpen] = (0, import_react.useState)(false);
	const [targetUsername, setTargetUsername] = (0, import_react.useState)("");
	const [introText, setIntroText] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [formError, setFormError] = (0, import_react.useState)("");
	const handleSubmit = async (e) => {
		e.preventDefault();
		const cleanedHandle = targetUsername.trim().replace(/^@+/, "");
		if (!cleanedHandle) {
			setFormError("Enter a member @username.");
			return;
		}
		if (!introText.trim()) {
			setFormError("Write a brief introductory message.");
			return;
		}
		setFormError("");
		setSubmitting(true);
		try {
			await onSendNewRequest(cleanedHandle, introText.trim());
			setTargetUsername("");
			setIntroText("");
			setNewOpen(false);
		} catch (err) {
			setFormError(err instanceof Error ? err.message : "Unable to send message request.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-canvas",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-ink",
						children: "Message Requests"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted max-w-lg leading-relaxed",
						children: "People who are not yet mutual connections land here first. Accepting opens a private conversation; declining keeps your inbox private."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					size: "sm",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailPlus, { className: "w-4 h-4" }),
					onClick: () => {
						setFormError("");
						setNewOpen(true);
					},
					children: "New Request"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Incoming message requests",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center justify-between",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
						className: "text-xs font-mono uppercase tracking-wider text-muted",
						children: [
							"Incoming (",
							incoming.length,
							")"
						]
					})
				}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2.5",
					children: [0, 1].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 rounded-2xl bg-subtle border border-hairline animate-pulse" }, n))
				}) : incoming.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-6 rounded-2xl border border-hairline bg-surface text-center space-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inbox, {
							className: "w-5 h-5 mx-auto text-muted",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium text-ink",
							children: "No incoming requests"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "When someone outside your connections sends a request, it will appear here."
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-3",
					children: incoming.map((req) => {
						const isBusy = busyId === req.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "p-4 rounded-2xl bg-surface border border-hairline space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onOpenProfile(req.peer.username),
									className: "shrink-0 cursor-pointer rounded-xl focus:outline-none focus:ring-2 focus:ring-shutter",
									"aria-label": `View ${req.peer.displayName}'s profile`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
										displayName: req.peer.displayName,
										avatarUrl: req.peer.avatarUrl,
										size: "md"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => onOpenProfile(req.peer.username),
												className: "text-sm font-semibold text-ink hover:text-shutter transition-colors truncate cursor-pointer",
												children: req.peer.displayName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-mono text-muted",
												children: formatRelativeDate(req.createdAt)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs font-mono text-muted",
											children: [
												"@",
												req.peer.username,
												req.sharedInterestCount > 0 ? ` · ${req.sharedInterestCount} shared ${req.sharedInterestCount === 1 ? "spark" : "sparks"}` : ""
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-ink-secondary leading-relaxed pt-1 whitespace-pre-wrap break-words",
											children: req.initialMessage
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-hairline/70",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									size: "sm",
									disabled: isBusy,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
									onClick: () => void onDecline(req.id),
									children: "Decline"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "primary",
									size: "sm",
									loading: isBusy,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
									onClick: () => void onAccept(req.id),
									children: "Accept & Chat"
								})]
							})]
						}, req.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Outgoing message requests",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
					className: "text-xs font-mono uppercase tracking-wider text-muted",
					children: [
						"Sent (",
						outgoing.length,
						")"
					]
				}), outgoing.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted",
					children: "No pending outgoing requests."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-2.5",
					children: outgoing.map((req) => {
						const isBusy = busyId === req.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "p-3.5 rounded-2xl bg-surface border border-hairline flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
									displayName: req.peer.displayName,
									avatarUrl: req.peer.avatarUrl,
									size: "sm"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-medium text-ink truncate",
											children: [
												req.peer.displayName,
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs font-mono text-muted",
													children: ["@", req.peer.username]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-ink-secondary line-clamp-2 break-words",
											children: req.initialMessage
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] font-mono text-muted inline-flex items-center gap-1 pt-0.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
													className: "w-3 h-3",
													"aria-hidden": "true"
												}),
												"Pending · sent ",
												formatRelativeDate(req.createdAt)
											]
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								loading: isBusy,
								onClick: () => void onCancel(req.id),
								children: "Cancel"
							})]
						}, req.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: newOpen,
				onClose: () => {
					if (!submitting) setNewOpen(false);
				},
				title: "Send a message request",
				description: "Reach out to a DuetBooth member by @username. If you are already mutually connected, this opens your chat directly.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Member @username",
							placeholder: "e.g. maya_studio",
							value: targetUsername,
							onChange: (e) => setTargetUsername(e.target.value),
							disabled: submitting,
							autoComplete: "off"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							label: "Introductory message",
							placeholder: "Say hello or mention a shared interest...",
							maxLength: 500,
							value: introText,
							onChange: (e) => setIntroText(e.target.value),
							disabled: submitting,
							helperText: `${introText.trim().length} / 500 characters · Expires after 14 days if unanswered.`
						}),
						formError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Unable to send request",
							children: formError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								disabled: submitting,
								onClick: () => setNewOpen(false),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								variant: "primary",
								loading: submitting,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }),
								children: "Send Request"
							})]
						})
					]
				})
			})
		]
	});
}
// src/components/messaging/AttachmentPickerModal.tsx
var ALLOWED_UPLOAD_TYPES = /* @__PURE__ */ new Set([
	"image/jpeg",
	"image/png",
	"image/webp"
]);
var MAX_UPLOAD_BYTES = 0xa00000;
function AttachmentPickerModal({ open, peerDisplayName, peerUserId, onClose, onSelectPhoto }) {
	const { apiFetch } = useAuth();
	const [tab, setTab] = (0, import_react.useState)("gallery");
	const [photos, setPhotos] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const fileInputRef = (0, import_react.useRef)(null);
	const [pickedFile, setPickedFile] = (0, import_react.useState)(null);
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)(null);
	const [uploadTitle, setUploadTitle] = (0, import_react.useState)("");
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [uploadProgress, setUploadProgress] = (0, import_react.useState)(0);
	const [uploadError, setUploadError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setError("");
		setUploadError("");
		let active = true;
		setLoading(true);
		apiFetch("/api/photos?filter=all&limit=36").then((res) => {
			if (active) setPhotos(res.items ?? []);
		}).catch((err) => {
			if (active) setError(err instanceof Error ? err.message : "Unable to load your private gallery.");
		}).finally(() => {
			if (active) setLoading(false);
		});
		return () => {
			active = false;
		};
	}, [open, apiFetch]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (previewUrl) URL.revokeObjectURL(previewUrl);
		};
	}, [previewUrl]);
	const resetUpload = () => {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		setPickedFile(null);
		setPreviewUrl(null);
		setUploadTitle("");
		setUploadProgress(0);
		setUploadError("");
	};
	const handleClose = () => {
		if (uploading) return;
		resetUpload();
		onClose();
	};
	const handleFileChange = (e) => {
		setUploadError("");
		const file = e.target.files?.[0];
		if (!file) return;
		if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
			setUploadError("Only JPEG, PNG, and WebP images are allowed.");
			return;
		}
		if (file.size > MAX_UPLOAD_BYTES) {
			setUploadError("Photo must be 10 MB or smaller.");
			return;
		}
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		setPickedFile(file);
		setPreviewUrl(URL.createObjectURL(file));
		const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 60);
		setUploadTitle(baseName || "Shared moment");
	};
	const handleUploadAndAttach = async () => {
		if (!pickedFile) return;
		setUploadError("");
		setUploading(true);
		setUploadProgress(5);
		try {
			const thumbBlob = await createThumbnailBlob(pickedFile, 440);
			const idempotencyKey = generateUploadIdempotencyKey();
			const saved = (await uploadPhotoWithProgress({
				primaryBlob: pickedFile,
				thumbnailBlob: thumbBlob,
				idempotencyKey,
				metadata: {
					title: uploadTitle.trim() || "Shared photo",
					caption: "",
					collectionName: "Messages",
					layoutId: "single-frame",
					captureMode: "upload",
					mediaCategory: "exported_image",
					confirmSaveConsent: true
				},
				onProgress: setUploadProgress
			})).photo;
			onSelectPhoto({
				photoId: saved.id,
				assetId: saved.primaryAsset.id,
				thumbnailAssetId: saved.thumbnailAssetId,
				title: saved.title,
				captureMode: saved.captureMode
			});
			resetUpload();
			onClose();
		} catch (err) {
			setUploadError(err instanceof Error ? err.message : "Unable to upload photo.");
		} finally {
			setUploading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: handleClose,
		title: "Attach a private photo",
		description: `Share a photo with ${peerDisplayName}. Only participants in this conversation can view it, and deleting the photo from your gallery revokes access immediately.`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-1 p-1 rounded-xl bg-subtle border border-hairline",
				role: "tablist",
				"aria-label": "Photo attachment source",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "tab",
					"aria-selected": tab === "gallery",
					onClick: () => setTab("gallery"),
					className: ["min-h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer", tab === "gallery" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {
						className: "w-3.5 h-3.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "My Private Gallery" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "tab",
					"aria-selected": tab === "upload",
					onClick: () => setTab("upload"),
					className: ["min-h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer", tab === "upload" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, {
						className: "w-3.5 h-3.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Upload Photo" })]
				})]
			}), tab === "gallery" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-12 flex items-center justify-center gap-2 text-sm text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
						className: "w-4 h-4 animate-spin",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading your gallery..." })]
				}) : error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Could not load gallery",
					children: error
				}) : photos.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-10 px-4 text-center rounded-xl border border-dashed border-hairline bg-canvas space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
							className: "w-6 h-6 mx-auto text-muted",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium text-ink",
							children: "No photos in your gallery yet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted max-w-xs mx-auto",
							children: "Capture a strip in the Photobooth or switch to Upload Photo to send an image now."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								onClick: () => setTab("upload"),
								children: "Upload a photo"
							})
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1",
					children: photos.map((photo) => {
						const isRestricted = photo.moderationStatus === "restricted";
						const isThirdPartyDual = photo.captureMode === "dual" && photo.coParticipant !== null && photo.coParticipant.userId !== peerUserId;
						const disabled = isRestricted || isThirdPartyDual;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled,
							onClick: () => {
								onSelectPhoto({
									photoId: photo.id,
									assetId: photo.primaryAsset.id,
									thumbnailAssetId: photo.thumbnailAssetId,
									title: photo.title,
									captureMode: photo.captureMode
								});
								onClose();
							},
							title: isRestricted ? "Restricted by moderation" : isThirdPartyDual ? "Dual-capture photos with another member require co-participant consent before sharing" : photo.title,
							className: ["group relative aspect-square rounded-xl overflow-hidden border border-hairline bg-subtle text-left transition-all", disabled ? "opacity-50 cursor-not-allowed" : "hover:border-shutter focus:outline-none focus:ring-2 focus:ring-shutter cursor-pointer"].join(" "),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
									assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
									alt: photo.title,
									className: "w-full h-full object-cover"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-white truncate",
										children: photo.title
									})
								}),
								isThirdPartyDual ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
										className: "w-3 h-3 text-warning",
										"aria-hidden": "true"
									}), "Consent"]
								}) : null,
								!disabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-shutter text-shutter-ink opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									})
								}) : null
							]
						}, photo.id);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] text-muted leading-snug",
					children: "Dual-capture photos taken with someone else are protected by co-participant consent and cannot be forwarded to third parties here."
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						ref: fileInputRef,
						type: "file",
						accept: "image/jpeg,image/png,image/webp",
						onChange: handleFileChange,
						className: "sr-only",
						"aria-label": "Choose image file to upload"
					}),
					!pickedFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => fileInputRef.current?.click(),
						className: "w-full py-10 px-4 rounded-xl border-2 border-dashed border-hairline hover:border-shutter bg-canvas transition-colors flex flex-col items-center justify-center gap-2 text-center cursor-pointer",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, {
								className: "w-6 h-6 text-shutter",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-medium text-ink",
								children: "Choose a photo from your device"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted",
								children: "JPEG, PNG, or WebP · Max 10 MB · Saved privately"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative rounded-xl overflow-hidden border border-hairline bg-subtle max-h-56 flex items-center justify-center",
								children: previewUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: previewUrl,
									alt: "Selected photo preview",
									className: "max-h-56 w-auto object-contain"
								}) : null
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs text-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: pickedFile.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono shrink-0",
									children: formatPhotoBytes(pickedFile.size)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "msg-upload-title",
									className: "block text-xs font-medium text-ink-secondary",
									children: "Photo title (saved to your private Messages collection)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "msg-upload-title",
									type: "text",
									maxLength: 80,
									value: uploadTitle,
									onChange: (e) => setUploadTitle(e.target.value),
									disabled: uploading,
									placeholder: "Add a title...",
									className: "w-full h-10 px-3 rounded-lg bg-canvas border border-hairline text-sm text-ink focus:outline-none focus:ring-2 focus:ring-shutter"
								})]
							}),
							uploading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-1.5 rounded-full bg-subtle overflow-hidden",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-shutter transition-all duration-150",
										style: { width: `${uploadProgress}%` }
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-mono text-muted",
									children: [
										"Uploading privately · ",
										uploadProgress,
										"%"
									]
								})]
							}) : null
						]
					}),
					uploadError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Upload error",
						children: uploadError
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 pt-1",
						children: [pickedFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							disabled: uploading,
							onClick: resetUpload,
							children: "Choose another"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								disabled: uploading,
								onClick: handleClose,
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								disabled: !pickedFile || uploading,
								loading: uploading,
								onClick: handleUploadAndAttach,
								children: "Upload & Attach"
							})]
						})]
					})
				]
			})]
		})
	});
}
// src/pages/MessagesPage.tsx
function createIdempotencyKey() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `msg_${crypto.randomUUID()}`;
	return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
function mergeMessages(existing, incoming) {
	const byId = /* @__PURE__ */ new Map();
	for (const item of existing) byId.set(item.id, item);
	for (const item of incoming) {
		if (item.idempotencyKey) {
			for (const [k, existingItem] of byId.entries()) if (existingItem.localStatus === "sending" && existingItem.idempotencyKey === item.idempotencyKey) byId.delete(k);
		}
		byId.set(item.id, {
			...item,
			localStatus: "sent"
		});
	}
	return [...byId.values()].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}
function MessagesPage({ initialConversationId }) {
	const { accountBundle, apiFetch } = useAuth();
	const { navigate } = useRouter();
	const { status: wsStatus, send: wsSend, subscribe } = useSignaling();
	const { pushToast } = useToast();
	const currentUserId = accountBundle?.account.id ?? "";
	const [sidebarTab, setSidebarTab] = (0, import_react.useState)("all");
	const [sidebarSearch, setSidebarSearch] = (0, import_react.useState)("");
	const [conversations, setConversations] = (0, import_react.useState)([]);
	const [archivedConversations, setArchivedConversations] = (0, import_react.useState)([]);
	const [loadingConversations, setLoadingConversations] = (0, import_react.useState)(true);
	const [conversationsError, setConversationsError] = (0, import_react.useState)("");
	const [incomingRequests, setIncomingRequests] = (0, import_react.useState)([]);
	const [outgoingRequests, setOutgoingRequests] = (0, import_react.useState)([]);
	const [loadingRequests, setLoadingRequests] = (0, import_react.useState)(false);
	const [requestBusyId, setRequestBusyId] = (0, import_react.useState)(null);
	const [selectedId, setSelectedId] = (0, import_react.useState)(initialConversationId ?? null);
	const [activeConversation, setActiveConversation] = (0, import_react.useState)(null);
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [loadingThread, setLoadingThread] = (0, import_react.useState)(false);
	const [loadingOlder, setLoadingOlder] = (0, import_react.useState)(false);
	const [nextCursor, setNextCursor] = (0, import_react.useState)(null);
	const [hasMoreOlder, setHasMoreOlder] = (0, import_react.useState)(false);
	const [threadSearchOpen, setThreadSearchOpen] = (0, import_react.useState)(false);
	const [threadSearchQuery, setThreadSearchQuery] = (0, import_react.useState)("");
	const [replyTarget, setReplyTarget] = (0, import_react.useState)(null);
	const [editingMessage, setEditingMessage] = (0, import_react.useState)(null);
	const [selectedAttachment, setSelectedAttachment] = (0, import_react.useState)(null);
	const [attachmentModalOpen, setAttachmentModalOpen] = (0, import_react.useState)(false);
	const [sending, setSending] = (0, import_react.useState)(false);
	const [themeBusy, setThemeBusy] = (0, import_react.useState)(false);
	const [typingByConversation, setTypingByConversation] = (0, import_react.useState)({});
	const typingTimersRef = (0, import_react.useRef)({});
	const [blockModalOpen, setBlockModalOpen] = (0, import_react.useState)(false);
	const [reportTarget, setReportTarget] = (0, import_react.useState)(null);
	const selectedIdRef = (0, import_react.useRef)(selectedId);
	selectedIdRef.current = selectedId;
	const messagesRef = (0, import_react.useRef)(messages);
	messagesRef.current = messages;
	const prevWsStatusRef = (0, import_react.useRef)(wsStatus);
	(0, import_react.useEffect)(() => {
		if (initialConversationId && initialConversationId !== selectedId) {
			setSelectedId(initialConversationId);
			if (sidebarTab === "requests") setSidebarTab("all");
		}
	}, [initialConversationId]);
	const loadConversations = (0, import_react.useCallback)(async () => {
		setConversationsError("");
		try {
			const [inboxRes, archivedRes] = await Promise.all([apiFetch("/api/messages/conversations"), apiFetch("/api/messages/conversations?archived=true")]);
			setConversations(inboxRes.items ?? []);
			setArchivedConversations(archivedRes.items ?? []);
		} catch (err) {
			setConversationsError(err instanceof Error ? err.message : "Could not fetch conversations.");
		} finally {
			setLoadingConversations(false);
		}
	}, [apiFetch]);
	const loadRequests = (0, import_react.useCallback)(async () => {
		setLoadingRequests(true);
		try {
			const res = await apiFetch("/api/messages/requests");
			setIncomingRequests(res.incoming ?? []);
			setOutgoingRequests(res.outgoing ?? []);
		} catch {} finally {
			setLoadingRequests(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		loadConversations();
		loadRequests();
	}, [loadConversations, loadRequests]);
	const markRead = (0, import_react.useCallback)(async (conversationId, lastReadMessageId) => {
		if (wsStatus === "connected") wsSend({
			type: "message:read",
			conversationId,
			...lastReadMessageId ? { lastReadMessageId } : {}
		});
		try {
			await apiFetch(`/api/messages/conversations/${encodeURIComponent(conversationId)}/read`, {
				method: "POST",
				body: JSON.stringify(lastReadMessageId ? { lastReadMessageId } : {})
			});
			setConversations((prev) => prev.map((c) => c.id === conversationId ? {
				...c,
				unreadCount: 0,
				markedUnread: false
			} : c));
		} catch {}
	}, [
		apiFetch,
		wsSend,
		wsStatus
	]);
	(0, import_react.useEffect)(() => {
		if (!selectedId) {
			setActiveConversation(null);
			setMessages([]);
			setNextCursor(null);
			setHasMoreOlder(false);
			return;
		}
		let active = true;
		setLoadingThread(true);
		setReplyTarget(null);
		setEditingMessage(null);
		setSelectedAttachment(null);
		const searchParam = threadSearchQuery.trim() ? `&search=${encodeURIComponent(threadSearchQuery.trim())}` : "";
		Promise.all([apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}`), apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/messages?limit=40${searchParam}`)]).then(([detailRes, msgRes]) => {
			if (!active) return;
			setActiveConversation(detailRes.conversation);
			setMessages(msgRes.messages ?? []);
			setNextCursor(msgRes.nextCursor ?? null);
			setHasMoreOlder(Boolean(msgRes.hasMore));
			const latestMsg = msgRes.messages?.[msgRes.messages.length - 1];
			if (!threadSearchQuery.trim() && (detailRes.conversation.unreadCount > 0 || latestMsg)) markRead(selectedId, latestMsg?.id);
		}).catch((err) => {
			if (!active) return;
			pushToast({
				tone: "error",
				title: "Could not open conversation",
				description: err instanceof Error ? err.message : "Please try again."
			});
			setSelectedId(null);
		}).finally(() => {
			if (active) setLoadingThread(false);
		});
		return () => {
			active = false;
		};
	}, [
		selectedId,
		threadSearchQuery,
		apiFetch
	]);
	(0, import_react.useEffect)(() => {
		const prev = prevWsStatusRef.current;
		prevWsStatusRef.current = wsStatus;
		if (wsStatus === "connected" && prev !== "connected") {
			loadConversations();
			loadRequests();
			const activeId = selectedIdRef.current;
			if (activeId) {
				const latest = messagesRef.current[messagesRef.current.length - 1];
				const afterParam = latest ? `&after=${encodeURIComponent(latest.createdAt)}` : "";
				apiFetch(`/api/messages/conversations/${encodeURIComponent(activeId)}/messages?limit=50${afterParam}`).then((res) => {
					if (res.messages?.length) setMessages((curr) => mergeMessages(curr, res.messages));
				}).catch(() => {});
			}
		}
	}, [
		wsStatus,
		apiFetch,
		loadConversations,
		loadRequests
	]);
	(0, import_react.useEffect)(() => {
		return subscribe((event) => {
			if (event.type === "message:created") {
				const msg = event.message;
				if (msg.conversationId === selectedIdRef.current) {
					setMessages((prev) => mergeMessages(prev, [msg]));
					if (msg.senderId && msg.senderId !== currentUserId) markRead(msg.conversationId, msg.id);
					setTypingByConversation((prev) => ({
						...prev,
						[msg.conversationId]: false
					}));
				}
				loadConversations();
			} else if (event.type === "message:acknowledged") {
				if (event.message.conversationId === selectedIdRef.current) setMessages((prev) => mergeMessages(prev, [event.message]));
			} else if (event.type === "message:updated") {
				if (event.conversationId === selectedIdRef.current) setMessages((prev) => prev.map((m) => m.id === event.message.id ? {
					...event.message,
					localStatus: "sent"
				} : m));
				loadConversations();
			} else if (event.type === "message:deleted") {
				if (event.conversationId === selectedIdRef.current) {
					if (event.scope === "me") setMessages((prev) => prev.filter((m) => m.id !== event.messageId));
					else setMessages((prev) => prev.map((m) => m.id === event.messageId ? {
						...m,
						body: "",
						isDeletedForEveryone: true,
						deletedForEveryoneAt: (/* @__PURE__ */ new Date()).toISOString(),
						attachments: [],
						reactions: []
					} : m));
				}
				loadConversations();
			} else if (event.type === "message:reaction_updated") {
				if (event.conversationId === selectedIdRef.current) setMessages((prev) => prev.map((m) => m.id === event.messageId ? {
					...m,
					reactions: event.reactions.map((r) => ({
						...r,
						reactedByMe: r.userIds.includes(currentUserId)
					}))
				} : m));
			} else if (event.type === "message:read") {
				if (event.conversationId === selectedIdRef.current && event.readerUserId !== currentUserId) setActiveConversation((prev) => prev && prev.id === event.conversationId ? {
					...prev,
					peerLastReadMessageId: event.lastReadMessageId,
					peerLastReadAt: event.lastReadAt
				} : prev);
			} else if (event.type === "message:typing") {
				if (event.fromUserId !== currentUserId) {
					const cid = event.conversationId;
					setTypingByConversation((prev) => ({
						...prev,
						[cid]: true
					}));
					if (typingTimersRef.current[cid]) window.clearTimeout(typingTimersRef.current[cid]);
					typingTimersRef.current[cid] = window.setTimeout(() => {
						setTypingByConversation((prev) => ({
							...prev,
							[cid]: false
						}));
						delete typingTimersRef.current[cid];
					}, TYPING_INDICATOR_TTL_MS + 500);
				}
			} else if (event.type === "message:typing_stopped") {
				if (event.fromUserId !== currentUserId) {
					const cid = event.conversationId;
					setTypingByConversation((prev) => ({
						...prev,
						[cid]: false
					}));
					if (typingTimersRef.current[cid]) {
						window.clearTimeout(typingTimersRef.current[cid]);
						delete typingTimersRef.current[cid];
					}
				}
			} else if (event.type === "conversation:updated") loadConversations();
			else if (event.type === "message_request:updated") {
				loadRequests();
				loadConversations();
			}
		});
	}, [
		subscribe,
		currentUserId,
		markRead,
		loadConversations,
		loadRequests
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			for (const timer of Object.values(typingTimersRef.current)) window.clearTimeout(timer);
		};
	}, []);
	const handleSelectConversation = (conversationId) => {
		setSelectedId(conversationId);
		setThreadSearchOpen(false);
		setThreadSearchQuery("");
		if (sidebarTab === "requests") setSidebarTab("all");
		navigate(`/messages/${conversationId}`);
	};
	const handleLoadOlder = async () => {
		if (!selectedId || !nextCursor || loadingOlder) return;
		setLoadingOlder(true);
		try {
			const res = await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/messages?limit=40&cursor=${encodeURIComponent(nextCursor)}`);
			setMessages((prev) => mergeMessages(res.messages ?? [], prev));
			setNextCursor(res.nextCursor ?? null);
			setHasMoreOlder(Boolean(res.hasMore));
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not load earlier messages",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setLoadingOlder(false);
		}
	};
	const handleSendMessage = async (text) => {
		if (!selectedId || !activeConversation) return;
		const idempotencyKey = createIdempotencyKey();
		const attachmentToSend = selectedAttachment;
		const replyToSend = replyTarget;
		const tempId = `local_${idempotencyKey}`;
		const optimistic = {
			id: tempId,
			conversationId: selectedId,
			senderId: currentUserId,
			messageType: attachmentToSend ? "photo" : "text",
			body: text,
			replyToMessageId: replyToSend?.id ?? null,
			replyTo: replyToSend ? {
				id: replyToSend.id,
				senderId: replyToSend.senderId,
				senderDisplayName: replyToSend.senderId === currentUserId ? "You" : activeConversation.peer.displayName,
				messageType: replyToSend.messageType,
				bodyPreview: replyToSend.body || "Photo",
				isDeletedForEveryone: replyToSend.isDeletedForEveryone
			} : null,
			idempotencyKey,
			editedAt: null,
			isDeletedForEveryone: false,
			deletedForEveryoneAt: null,
			attachments: attachmentToSend ? [{
				id: `local_att_${idempotencyKey}`,
				photoId: attachmentToSend.photoId,
				assetId: attachmentToSend.assetId,
				thumbnailAssetId: attachmentToSend.thumbnailAssetId,
				status: "active",
				title: attachmentToSend.title,
				width: null,
				height: null,
				mimeType: null
			}] : [],
			reactions: [],
			createdAt: (/* @__PURE__ */ new Date()).toISOString(),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			localStatus: "sending"
		};
		setMessages((prev) => [...prev, optimistic]);
		setSelectedAttachment(null);
		setReplyTarget(null);
		setSending(true);
		try {
			const wsPayload = {
				type: "message:send",
				conversationId: selectedId,
				body: text,
				idempotencyKey,
				...replyToSend ? { replyToMessageId: replyToSend.id } : {},
				...attachmentToSend ? { photoId: attachmentToSend.photoId } : {}
			};
			if (!(wsStatus === "connected" && wsSend(wsPayload))) {
				const res = await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/messages`, {
					method: "POST",
					body: JSON.stringify({
						body: text,
						idempotencyKey,
						replyToMessageId: replyToSend?.id ?? void 0,
						photoId: attachmentToSend?.photoId ?? void 0
					})
				});
				setMessages((prev) => mergeMessages(prev, [res.message]));
				loadConversations();
			}
		} catch (err) {
			setMessages((prev) => prev.filter((m) => m.id !== tempId));
			pushToast({
				tone: "error",
				title: "Message failed to send",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setSending(false);
		}
	};
	const handleSubmitEdit = async (messageId, nextText) => {
		if (!selectedId) return;
		setSending(true);
		try {
			const res = await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/messages/${encodeURIComponent(messageId)}`, {
				method: "PATCH",
				body: JSON.stringify({ body: nextText })
			});
			setMessages((prev) => prev.map((m) => m.id === messageId ? {
				...res.message,
				localStatus: "sent"
			} : m));
			setEditingMessage(null);
			loadConversations();
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not edit message",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setSending(false);
		}
	};
	const handleDeleteMessage = async (messageId, scope) => {
		if (!selectedId) return;
		try {
			await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/messages/${encodeURIComponent(messageId)}?scope=${scope}`, { method: "DELETE" });
			if (scope === "me") setMessages((prev) => prev.filter((m) => m.id !== messageId));
			else setMessages((prev) => prev.map((m) => m.id === messageId ? {
				...m,
				body: "",
				isDeletedForEveryone: true,
				deletedForEveryoneAt: (/* @__PURE__ */ new Date()).toISOString(),
				attachments: [],
				reactions: []
			} : m));
			loadConversations();
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not delete message",
				description: err instanceof Error ? err.message : "Please try again."
			});
		}
	};
	const handleToggleReaction = async (messageId, emoji) => {
		if (!selectedId) return;
		try {
			const res = await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}/messages/${encodeURIComponent(messageId)}/reaction`, {
				method: "POST",
				body: JSON.stringify({ emoji })
			});
			setMessages((prev) => prev.map((m) => m.id === messageId ? {
				...m,
				reactions: res.reactions
			} : m));
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Reaction failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		}
	};
	const handleTypingActivity = (isTyping) => {
		if (!selectedId || wsStatus !== "connected") return;
		wsSend({
			type: isTyping ? "message:typing" : "message:typing_stopped",
			conversationId: selectedId
		});
	};
	const handleSelectTheme = async (theme) => {
		if (!selectedId) return;
		setThemeBusy(true);
		try {
			await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}`, {
				method: "PATCH",
				body: JSON.stringify({ theme })
			});
			setActiveConversation((prev) => prev ? {
				...prev,
				theme
			} : prev);
			setConversations((prev) => prev.map((c) => c.id === selectedId ? {
				...c,
				theme
			} : c));
			pushToast({
				tone: "success",
				title: "Conversation theme updated"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not update theme",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setThemeBusy(false);
		}
	};
	const handleUpdatePrefs = async (patch) => {
		if (!selectedId) return;
		try {
			await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}`, {
				method: "PATCH",
				body: JSON.stringify(patch)
			});
			setActiveConversation((prev) => prev ? {
				...prev,
				...patch
			} : prev);
			await loadConversations();
			if (patch.isArchived !== void 0) pushToast({
				tone: "info",
				title: patch.isArchived ? "Conversation archived" : "Moved back to Inbox"
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Update failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		}
	};
	const handleHideConversation = async () => {
		if (!selectedId) return;
		try {
			await apiFetch(`/api/messages/conversations/${encodeURIComponent(selectedId)}`, { method: "DELETE" });
			pushToast({
				tone: "info",
				title: "Conversation cleared for you",
				description: "Previous messages are hidden from your view."
			});
			setSelectedId(null);
			setActiveConversation(null);
			navigate("/messages");
			await loadConversations();
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not clear conversation",
				description: err instanceof Error ? err.message : "Please try again."
			});
		}
	};
	const handleRequestAction = async (requestId, action) => {
		setRequestBusyId(requestId);
		try {
			const res = await apiFetch(`/api/messages/requests/${encodeURIComponent(requestId)}/${action}`, { method: "POST" });
			pushToast({
				tone: action === "accept" ? "success" : "info",
				title: action === "accept" ? "Message request accepted" : action === "decline" ? "Message request declined" : "Message request canceled"
			});
			await Promise.all([loadRequests(), loadConversations()]);
			if (action === "accept" && res.conversationId) {
				setSidebarTab("all");
				handleSelectConversation(res.conversationId);
			}
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Action failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setRequestBusyId(null);
		}
	};
	const handleSendNewRequest = async (targetUsername, message) => {
		const res = await apiFetch("/api/messages/requests", {
			method: "POST",
			body: JSON.stringify({
				targetUsername,
				message
			})
		});
		await Promise.all([loadRequests(), loadConversations()]);
		if (res.conversationId) {
			pushToast({
				tone: "success",
				title: "Conversation ready",
				description: res.outcome === "direct_conversation" ? "You are already connected — opened your conversation." : "Mutual request matched — your conversation is now open."
			});
			setSidebarTab("all");
			handleSelectConversation(res.conversationId);
		} else pushToast({
			tone: "success",
			title: `Message request sent to @${targetUsername}`
		});
	};
	const filteredSidebarConversations = (0, import_react.useMemo)(() => {
		const base = sidebarTab === "archived" ? archivedConversations : conversations;
		const tabFiltered = sidebarTab === "unread" ? base.filter((c) => c.unreadCount > 0 || c.markedUnread) : base;
		const q = sidebarSearch.trim().toLowerCase();
		if (!q) return tabFiltered;
		return tabFiltered.filter((c) => c.peer.displayName.toLowerCase().includes(q) || c.peer.username.toLowerCase().includes(q) || c.lastMessagePreview.toLowerCase().includes(q));
	}, [
		sidebarTab,
		conversations,
		archivedConversations,
		sidebarSearch
	]);
	const unreadConversationCount = (0, import_react.useMemo)(() => conversations.filter((c) => c.unreadCount > 0 || c.markedUnread).length, [conversations]);
	const showDetailOnMobile = Boolean(selectedId || sidebarTab === "requests");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Messaging workspace",
		className: "h-[calc(100dvh-7rem)] sm:h-[calc(100dvh-8.5rem)] lg:h-[calc(100dvh-2.5rem)] min-h-[480px] bg-surface sm:rounded-2xl sm:border sm:border-hairline overflow-hidden grid grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: ["min-w-0 h-full overflow-hidden", showDetailOnMobile ? "hidden md:block" : "block"].join(" "),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConversationSidebar, {
					conversations: filteredSidebarConversations,
					selectedConversationId: selectedId,
					activeTab: sidebarTab,
					searchQuery: sidebarSearch,
					loading: loadingConversations,
					error: conversationsError,
					unreadCount: unreadConversationCount,
					pendingRequestCount: incomingRequests.length,
					archivedCount: archivedConversations.length,
					onSelectTab: (tab) => {
						setSidebarTab(tab);
						if (tab === "requests") {
							setSelectedId(null);
							navigate("/messages");
						}
					},
					onSearchChange: setSidebarSearch,
					onSelectConversation: handleSelectConversation,
					onRetry: () => void loadConversations(),
					onStartNewChat: () => {
						setSidebarTab("requests");
						setSelectedId(null);
						navigate("/messages");
					}
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: ["min-w-0 h-full flex flex-col overflow-hidden bg-canvas", showDetailOnMobile ? "flex" : "hidden md:flex"].join(" "),
				children: sidebarTab === "requests" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "md:hidden shrink-0 h-12 px-3 bg-surface border-b border-hairline flex items-center gap-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setSidebarTab("all"),
						className: "text-xs font-medium text-shutter px-2 py-1 rounded-lg hover:bg-subtle cursor-pointer",
						children: "← Back to Inbox"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageRequestPanel, {
					incoming: incomingRequests,
					outgoing: outgoingRequests,
					loading: loadingRequests,
					busyId: requestBusyId,
					onAccept: (id) => handleRequestAction(id, "accept"),
					onDecline: (id) => handleRequestAction(id, "decline"),
					onCancel: (id) => handleRequestAction(id, "cancel"),
					onSendNewRequest: handleSendNewRequest,
					onOpenProfile: (username) => navigate(`/u/${encodeURIComponent(username)}`)
				})] }) : activeConversation ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConversationHeader, {
						conversation: activeConversation,
						isPeerTyping: Boolean(typingByConversation[activeConversation.id]),
						searchOpen: threadSearchOpen,
						searchQuery: threadSearchQuery,
						themeBusy,
						onBackMobile: () => {
							setSelectedId(null);
							navigate("/messages");
						},
						onOpenProfile: (username) => navigate(`/u/${encodeURIComponent(username)}`),
						onToggleSearch: () => setThreadSearchOpen((prev) => !prev),
						onSearchQueryChange: setThreadSearchQuery,
						onSelectTheme: (theme) => void handleSelectTheme(theme),
						onUpdatePrefs: (patch) => void handleUpdatePrefs(patch),
						onHideConversation: () => void handleHideConversation(),
						onInviteBooth: () => navigate("/booth"),
						onReportPeer: () => setReportTarget({
							conversationId: activeConversation.id,
							messageId: null
						}),
						onBlockPeer: () => setBlockModalOpen(true)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageTimeline, {
						conversation: activeConversation,
						messages,
						currentUserId,
						loading: loadingThread,
						loadingOlder,
						hasMoreOlder,
						isPeerTyping: Boolean(typingByConversation[activeConversation.id]),
						searchQuery: threadSearchQuery,
						onLoadOlder: () => void handleLoadOlder(),
						onReply: (msg) => {
							setEditingMessage(null);
							setReplyTarget(msg);
						},
						onStartEdit: (msg) => {
							setReplyTarget(null);
							setSelectedAttachment(null);
							setEditingMessage(msg);
						},
						onDeleteMessage: (id, scope) => void handleDeleteMessage(id, scope),
						onToggleReaction: (id, emoji) => void handleToggleReaction(id, emoji),
						onReportMessage: (messageId) => setReportTarget({
							conversationId: activeConversation.id,
							messageId
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageComposer, {
						disabled: !activeConversation.canSendMessages,
						disabledReason: activeConversation.isBlocked ? "You cannot message this account while a block is active." : !activeConversation.peer.accountActive ? "This account is currently unavailable." : null,
						wsDisconnected: wsStatus !== "connected",
						sending,
						replyTarget,
						editingMessage,
						selectedAttachment,
						onOpenAttachmentPicker: () => setAttachmentModalOpen(true),
						onClearAttachment: () => setSelectedAttachment(null),
						onClearReply: () => setReplyTarget(null),
						onCancelEdit: () => setEditingMessage(null),
						onTypingActivity: handleTypingActivity,
						onSend: handleSendMessage,
						onSubmitEdit: handleSubmitEdit
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-14 h-14 rounded-2xl bg-subtle border border-hairline flex items-center justify-center text-shutter",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
								className: "w-6 h-6",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 max-w-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-xl font-semibold text-ink",
								children: "Your DuetBooth Inbox"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted leading-relaxed",
								children: "Select a conversation on the left to continue chatting, share private photobooth strips, or review incoming message requests."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-center gap-2.5 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "primary",
								size: "sm",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailPlus, { className: "w-4 h-4" }),
								onClick: () => setSidebarTab("requests"),
								children: ["Message Requests", incomingRequests.length > 0 ? ` (${incomingRequests.length})` : ""]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								onClick: () => navigate("/connections"),
								children: "Browse Connections"
							})]
						})
					]
				})
			}),
			activeConversation ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AttachmentPickerModal, {
				open: attachmentModalOpen,
				peerDisplayName: activeConversation.peer.displayName,
				peerUserId: activeConversation.peer.userId,
				onClose: () => setAttachmentModalOpen(false),
				onSelectPhoto: (photo) => setSelectedAttachment(photo)
			}) : null,
			activeConversation ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlockUserModal, {
				open: blockModalOpen,
				targetUsername: activeConversation.peer.username,
				targetDisplayName: activeConversation.peer.displayName,
				onClose: () => setBlockModalOpen(false),
				onBlocked: () => {
					setActiveConversation((prev) => prev ? {
						...prev,
						isBlocked: true,
						isBlockedByMe: true,
						canSendMessages: false
					} : prev);
					loadConversations();
				}
			}) : null,
			activeConversation && reportTarget ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
				open: Boolean(reportTarget),
				targetUsername: activeConversation.peer.username,
				targetDisplayName: activeConversation.peer.displayName,
				targetType: "message",
				conversationId: reportTarget.conversationId,
				messageId: reportTarget.messageId,
				onClose: () => setReportTarget(null),
				onSubmitted: (blocked) => {
					if (blocked) {
						setActiveConversation((prev) => prev ? {
							...prev,
							isBlocked: true,
							isBlockedByMe: true,
							canSendMessages: false
						} : prev);
						loadConversations();
					}
				}
			}) : null
		]
	});
}
export { MessagesPage };

import { $ as Palette, F as ShieldAlert, G as RefreshCw, It as Flag, Qt as CircleCheck, Rt as FileWarning, V as Save, Yt as Clock, _ as Trash2, c as UserX, ft as LogOut, ht as LoaderCircle, j as Shield, jt as Gavel, nt as Moon, x as Sun, yn as require_react } from "./vendor-icons-T4_T01LK.js";
import { t as PageHeader } from "./PageHeader-DCIahOCo.js";
import { t as Surface } from "./Surface-BDpbkP95.js";
import { B as Select, H as Button, I as Alert, K as useToast, L as Switch, R as Input, V as Modal, X as REPORT_TARGET_TYPE_LABELS, Y as REPORT_STATUS_LABELS, _t as getThemeLabel, et as VALID_REPORT_TARGET_TYPES, gt as useTheme, nt as REPORT_CATEGORY_LABELS, rt as VALID_REPORT_CATEGORIES, st as useAuth, t as EmptyState, tt as isStaffRole, yt as useRouter, z as Textarea } from "./index-CUElPbPb.js";
import { o as resolveDefaultProfileVisibility } from "./validation-D48Hy6Wo.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
// src/pages/SettingsPages.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function useSettingsSubNav(active) {
	return [
		{
			label: "General",
			to: "/settings",
			active: active === "settings"
		},
		{
			label: "Privacy",
			to: "/settings/privacy",
			active: active === "privacy"
		},
		{
			label: "Safety",
			to: "/safety",
			active: active === "safety"
		}
	];
}
function SettingsPage() {
	const { theme, isDarkroom, setTheme } = useTheme();
	const { pushToast } = useToast();
	const { navigate } = useRouter();
	const { firebaseUser, accountBundle, apiFetch, setAccountBundle, logout } = useAuth();
	const subNav = useSettingsSubNav("settings");
	const [preferredResolution, setPreferredResolution] = (0, import_react.useState)(accountBundle?.privacy.defaultCameraResolution ?? "720p");
	const [micMutedDefault, setMicMutedDefault] = (0, import_react.useState)(accountBundle?.privacy.defaultMicMuted ?? true);
	const [requireSaveApproval, setRequireSaveApproval] = (0, import_react.useState)(accountBundle?.privacy.requireSaveApproval ?? true);
	const [prefsSaving, setPrefsSaving] = (0, import_react.useState)(false);
	const [prefsError, setPrefsError] = (0, import_react.useState)("");
	const [deleteModalOpen, setDeleteModalOpen] = (0, import_react.useState)(false);
	const [deleteConfirmText, setDeleteConfirmText] = (0, import_react.useState)("");
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [deleteError, setDeleteError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!accountBundle?.privacy) return;
		setPreferredResolution(accountBundle.privacy.defaultCameraResolution);
		setMicMutedDefault(accountBundle.privacy.defaultMicMuted);
		setRequireSaveApproval(accountBundle.privacy.requireSaveApproval);
	}, [accountBundle]);
	const expectedDeletePhrase = accountBundle?.profile ? `DELETE @${accountBundle.profile.username}` : "DELETE";
	const handleThemeChange = (next) => {
		setTheme(next);
		pushToast({
			tone: "success",
			title: `Switched to ${getThemeLabel(next)}`,
			description: "Theme preference saved locally for your studio session."
		});
	};
	const handleSaveCapturePrefs = async (e) => {
		e.preventDefault();
		if (!firebaseUser) return;
		setPrefsError("");
		setPrefsSaving(true);
		try {
			const updated = await apiFetch("/api/me/privacy", {
				method: "PATCH",
				body: JSON.stringify({
					defaultCameraResolution: preferredResolution,
					defaultMicMuted: micMutedDefault,
					requireSaveApproval
				})
			});
			setAccountBundle(updated);
			pushToast({
				tone: "success",
				title: "Capture preferences saved",
				description: "Your default camera and mic settings have been updated."
			});
		} catch (err) {
			setPrefsError(err instanceof Error ? err.message : "Unable to save preferences.");
		} finally {
			setPrefsSaving(false);
		}
	};
	const handleConfirmDelete = async (e) => {
		e.preventDefault();
		setDeleteError("");
		if (deleteConfirmText.trim() !== expectedDeletePhrase) {
			setDeleteError(`Type "${expectedDeletePhrase}" exactly to confirm permanent deletion.`);
			return;
		}
		setDeleting(true);
		try {
			const result = await apiFetch("/api/me", {
				method: "DELETE",
				body: JSON.stringify({ confirmation: deleteConfirmText.trim() })
			});
			await logout();
			setDeleteModalOpen(false);
			if (result.partialFailure) pushToast({
				tone: "error",
				title: "Account deleted with follow-up cleanup queued",
				description: result.warnings?.[0] ?? "Your DuetBooth data was removed, but some background cleanup is still pending."
			});
			else pushToast({
				tone: "info",
				title: "Account permanently deleted",
				description: "Your account, profile, private gallery media, interests, and privacy data have been removed."
			});
			navigate("/");
		} catch (err) {
			setDeleteError(err instanceof Error ? err.message : "Unable to delete account right now.");
		} finally {
			setDeleting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Settings",
				description: "Choose your theme, camera defaults, and account preferences.",
				subNav
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, {
							className: "w-4 h-4 text-shutter",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-semibold text-ink",
							children: "Profile Customization Studio"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted max-w-xl",
						children: "Style your profile with curated themes, layout templates, private banners, featured albums, widgets, stickers, and verified achievement badges."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, { className: "w-4 h-4" }),
					onClick: () => navigate("/settings/profile/customize"),
					className: "shrink-0",
					children: "Customize Profile"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-semibold text-ink",
							children: "Theme"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "Switch between Warm Studio Light and Darkroom Mode for lower glare while taking photos."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": !isDarkroom,
							onClick: () => handleThemeChange("light"),
							className: ["text-left p-5 rounded-xl border transition-colors duration-150 cursor-pointer space-y-2", !isDarkroom ? "bg-subtle border-shutter ring-1 ring-shutter/30" : "bg-canvas border-hairline hover:border-hairline-strong"].join(" "),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
										className: "w-5 h-5 text-ink",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-mono text-muted",
										children: !isDarkroom ? "Active" : "Default"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-display text-base font-semibold text-ink",
									children: "Warm Studio Light"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted leading-relaxed",
									children: "Bright, paper-warm look for browsing and editing during the day."
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": isDarkroom,
							onClick: () => handleThemeChange("dark"),
							className: ["text-left p-5 rounded-xl border transition-colors duration-150 cursor-pointer space-y-2", isDarkroom ? "bg-subtle border-shutter ring-1 ring-shutter/30" : "bg-canvas border-hairline hover:border-hairline-strong"].join(" "),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
										className: "w-5 h-5 text-ink",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-mono text-muted",
										children: isDarkroom ? "Active" : "Low Glare"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-display text-base font-semibold text-ink",
									children: "Darkroom Mode"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted leading-relaxed",
									children: "Deep dark surfaces to reduce screen glare while using your webcam."
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: ["Active theme: ", getThemeLabel(theme)]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-ink",
						children: "Camera & Booth Defaults"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: firebaseUser ? "Applied automatically whenever you open a photobooth session." : "Sign in to save your camera and photobooth defaults."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveCapturePrefs,
					className: "max-w-md space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Preferred camera resolution",
							value: preferredResolution,
							disabled: !firebaseUser || prefsSaving,
							onChange: (e) => setPreferredResolution(e.target.value),
							helperText: "720p HD balances crisp portraits with reliable 30fps performance on ordinary laptops and phones.",
							options: [
								{
									value: "480p",
									label: "480p SD — Bandwidth Saver"
								},
								{
									value: "720p",
									label: "720p HD — Recommended Default"
								},
								{
									value: "1080p",
									label: "1080p Full HD — High Detail"
								}
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
							label: "Start sessions with microphone muted",
							description: "Recommended default so you choose when audio opens in every photobooth session.",
							checked: micMutedDefault,
							disabled: !firebaseUser || prefsSaving,
							onChange: setMicMutedDefault
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
							label: "Require mutual approval before saving dual photos",
							description: "Ensures both depicted participants approve before shared captures are archived.",
							checked: requireSaveApproval,
							disabled: !firebaseUser || prefsSaving,
							onChange: setRequireSaveApproval
						}),
						prefsError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Could not save preferences",
							children: prefsError
						}) : null,
						firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "primary",
							loading: prefsSaving,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-4 h-4" }),
							children: "Save Capture Preferences"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => navigate("/login"),
							children: "Sign In to Save Preferences"
						})
					]
				})]
			}),
			firebaseUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-ink",
							children: "Active Session"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							children: [
								"Signed in as",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-ink font-medium",
									children: accountBundle?.account.email ?? firebaseUser.email
								}),
								accountBundle?.profile ? ` (@${accountBundle.profile.username})` : "",
								"."
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-4 h-4" }),
						onClick: async () => {
							await logout();
							pushToast({
								tone: "info",
								title: "Signed out of DuetBooth"
							});
							navigate("/");
						},
						children: "Sign Out"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-ink",
							children: "Delete Account"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "Permanently delete your account, profile, saved gallery photos, and settings."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4 text-danger" }),
						onClick: () => {
							setDeleteConfirmText("");
							setDeleteError("");
							setDeleteModalOpen(true);
						},
						children: "Delete Account"
					})]
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-semibold text-ink",
						children: "Privacy, Safety & Support"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "Review DuetBooth policies, child-safety standards, account deletion details, or help resources anytime."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							onClick: () => navigate("/privacy"),
							children: "Privacy Policy"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							onClick: () => navigate("/child-safety"),
							children: "Child Safety Standards"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							onClick: () => navigate("/delete-account"),
							children: "Account Deletion Info"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							onClick: () => navigate("/support"),
							children: "Support"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: deleteModalOpen,
				onClose: () => {
					if (!deleting) setDeleteModalOpen(false);
				},
				title: "Permanently delete your account?",
				description: "This immediately erases your account and cannot be undone.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmDelete,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "list-disc pl-5 space-y-1.5 text-sm text-ink-secondary",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Deletes your profile, saved photos, interests, privacy settings, and block list." }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Signs you out and permanently closes your login." }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Releases your @username once deletion finishes." })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: `Type "${expectedDeletePhrase}" to confirm`,
							type: "text",
							value: deleteConfirmText,
							onChange: (e) => setDeleteConfirmText(e.target.value),
							placeholder: expectedDeletePhrase,
							disabled: deleting
						}),
						deleteError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Confirmation required",
							children: deleteError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								disabled: deleting,
								onClick: () => setDeleteModalOpen(false),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								variant: "destructive",
								loading: deleting,
								children: "Permanently Delete"
							})]
						})
					]
				})
			})
		]
	});
}
function PrivacyCenterPage() {
	const subNav = useSettingsSubNav("privacy");
	const { pushToast } = useToast();
	const { accountBundle, apiFetch, setAccountBundle } = useAuth();
	const [profileVisibility, setProfileVisibility] = (0, import_react.useState)(resolveDefaultProfileVisibility(accountBundle?.privacy.profileVisibility));
	const [showOnlineStatus, setShowOnlineStatus] = (0, import_react.useState)(accountBundle?.privacy.showOnlineStatus ?? "connections_only");
	const [allowSessionInvitesFrom, setAllowSessionInvitesFrom] = (0, import_react.useState)(accountBundle?.privacy.allowSessionInvitesFrom ?? "connections_only");
	const [photoRetentionValue, setPhotoRetentionValue] = (0, import_react.useState)(accountBundle?.privacy.photoRetentionDays ? String(accountBundle.privacy.photoRetentionDays) : "indefinite");
	const [allowMessageRequests, setAllowMessageRequests] = (0, import_react.useState)(accountBundle?.privacy.allowMessageRequests ?? "everyone_eligible");
	const [showReadReceipts, setShowReadReceipts] = (0, import_react.useState)(accountBundle?.privacy.showReadReceipts ?? true);
	const [showTypingIndicators, setShowTypingIndicators] = (0, import_react.useState)(accountBundle?.privacy.showTypingIndicators ?? true);
	const [messageNotificationsEnabled, setMessageNotificationsEnabled] = (0, import_react.useState)(accountBundle?.privacy.messageNotificationsEnabled ?? true);
	const [hideMessagePreviews, setHideMessagePreviews] = (0, import_react.useState)(accountBundle?.privacy.hideMessagePreviews ?? false);
	const [showActivityInFeed, setShowActivityInFeed] = (0, import_react.useState)(accountBundle?.privacy.showActivityInFeed ?? true);
	const [activityNotificationsEnabled, setActivityNotificationsEnabled] = (0, import_react.useState)(accountBundle?.privacy.activityNotificationsEnabled ?? true);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [saveError, setSaveError] = (0, import_react.useState)("");
	const [blocks, setBlocks] = (0, import_react.useState)([]);
	const [blocksLoading, setBlocksLoading] = (0, import_react.useState)(true);
	const [unblockingId, setUnblockingId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!accountBundle?.privacy) return;
		setProfileVisibility(resolveDefaultProfileVisibility(accountBundle.privacy.profileVisibility));
		setShowOnlineStatus(accountBundle.privacy.showOnlineStatus);
		setAllowSessionInvitesFrom(accountBundle.privacy.allowSessionInvitesFrom);
		setPhotoRetentionValue(accountBundle.privacy.photoRetentionDays ? String(accountBundle.privacy.photoRetentionDays) : "indefinite");
		setAllowMessageRequests(accountBundle.privacy.allowMessageRequests ?? "everyone_eligible");
		setShowReadReceipts(accountBundle.privacy.showReadReceipts ?? true);
		setShowTypingIndicators(accountBundle.privacy.showTypingIndicators ?? true);
		setMessageNotificationsEnabled(accountBundle.privacy.messageNotificationsEnabled ?? true);
		setHideMessagePreviews(accountBundle.privacy.hideMessagePreviews ?? false);
		setShowActivityInFeed(accountBundle.privacy.showActivityInFeed ?? true);
		setActivityNotificationsEnabled(accountBundle.privacy.activityNotificationsEnabled ?? true);
	}, [accountBundle]);
	(0, import_react.useEffect)(() => {
		let active = true;
		setBlocksLoading(true);
		apiFetch("/api/me/blocks").then((res) => {
			if (active) setBlocks(res.blocks ?? []);
		}).catch(() => {
			if (active) setBlocks([]);
		}).finally(() => {
			if (active) setBlocksLoading(false);
		});
		return () => {
			active = false;
		};
	}, [apiFetch]);
	const handleSavePrivacy = async (e) => {
		e.preventDefault();
		setSaveError("");
		setSaving(true);
		try {
			const retentionDays = photoRetentionValue === "indefinite" ? null : Number(photoRetentionValue);
			const updated = await apiFetch("/api/me/privacy", {
				method: "PATCH",
				body: JSON.stringify({
					profileVisibility,
					showOnlineStatus,
					allowSessionInvitesFrom,
					photoRetentionDays: retentionDays,
					allowMessageRequests,
					showReadReceipts,
					showTypingIndicators,
					messageNotificationsEnabled,
					hideMessagePreviews,
					showActivityInFeed,
					activityNotificationsEnabled
				})
			});
			setAccountBundle(updated);
			pushToast({
				tone: "success",
				title: "Privacy controls updated",
				description: "Visibility, feed, messaging, and retention rules are now active across DuetBooth."
			});
		} catch (err) {
			setSaveError(err instanceof Error ? err.message : "Unable to update privacy settings.");
		} finally {
			setSaving(false);
		}
	};
	const handleUnblock = async (blockedUserId, username) => {
		setUnblockingId(blockedUserId);
		try {
			await apiFetch(`/api/me/blocks/${encodeURIComponent(blockedUserId)}`, { method: "DELETE" });
			setBlocks((prev) => prev.filter((item) => item.blockedUserId !== blockedUserId));
			pushToast({
				tone: "info",
				title: `Unblocked @${username}`,
				description: "You can always re-block an account from their profile or a session."
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not unblock user",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setUnblockingId(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Privacy",
				description: "Control who can find you, invite you to a photobooth, and how long your photos stay saved.",
				subNav
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-ink",
						children: "Visibility & Invitations"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "Changes apply immediately across DuetBooth."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSavePrivacy,
					className: "max-w-lg space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Profile visibility",
							value: profileVisibility,
							disabled: saving,
							onChange: (e) => setProfileVisibility(e.target.value),
							helperText: "New accounts default to Everyone in Discover. Hidden profiles cannot be discovered or viewed by other members.",
							options: [
								{
									value: "eligible_discovery",
									label: "Everyone in Discover (Default)"
								},
								{
									value: "connections_only",
									label: "Mutual Connections Only"
								},
								{
									value: "hidden",
									label: "Hidden from Discovery"
								}
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Online status visibility",
							value: showOnlineStatus,
							disabled: saving,
							onChange: (e) => setShowOnlineStatus(e.target.value),
							options: [
								{
									value: "connections_only",
									label: "Mutual Connections Only (Default)"
								},
								{
									value: "everyone_eligible",
									label: "All Members"
								},
								{
									value: "nobody",
									label: "Hide Online Status from Everyone"
								}
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Photobooth session invitations",
							value: allowSessionInvitesFrom,
							disabled: saving,
							onChange: (e) => setAllowSessionInvitesFrom(e.target.value),
							options: [{
								value: "connections_only",
								label: "Mutual Connections Only (Default)"
							}, {
								value: "compatible_matches",
								label: "Compatible Matches"
							}]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Automatic gallery photo retention",
							value: photoRetentionValue,
							disabled: saving,
							onChange: (e) => setPhotoRetentionValue(e.target.value),
							helperText: "Controls automatic expiration for newly saved private gallery photos.",
							options: [
								{
									value: "indefinite",
									label: "Keep until I delete them"
								},
								{
									value: "30",
									label: "Auto-delete after 30 days"
								},
								{
									value: "90",
									label: "Auto-delete after 90 days"
								},
								{
									value: "365",
									label: "Auto-delete after 365 days"
								}
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-4 border-t border-hairline space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-base font-semibold text-ink",
										children: "Messaging Privacy"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted",
										children: "Control who can send message requests, whether read receipts and typing activity are shared, and how previews appear in your inbox."
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
									label: "Who can send you message requests",
									value: allowMessageRequests,
									disabled: saving,
									onChange: (e) => setAllowMessageRequests(e.target.value),
									helperText: "Established mutual connections can always message you directly.",
									options: [{
										value: "everyone_eligible",
										label: "Eligible Members via Message Request (Default)"
									}, {
										value: "connections_only",
										label: "Mutual Connections Only (Block New Requests)"
									}]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									label: "Show read receipts",
									description: "When turned off, others will not see when you read messages, and you will not see theirs.",
									checked: showReadReceipts,
									disabled: saving,
									onChange: setShowReadReceipts
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									label: "Show typing indicators",
									description: "Share real-time typing activity inside active conversations.",
									checked: showTypingIndicators,
									disabled: saving,
									onChange: setShowTypingIndicators
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									label: "Messaging notifications",
									description: "Receive unread message and incoming request alerts across DuetBooth.",
									checked: messageNotificationsEnabled,
									disabled: saving,
									onChange: setMessageNotificationsEnabled
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									label: "Hide message previews",
									description: "Replace message snippets in conversation lists with a generic label for extra privacy.",
									checked: hideMessagePreviews,
									disabled: saving,
									onChange: setHideMessagePreviews
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-4 border-t border-hairline space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-base font-semibold text-ink",
										children: "Activity & Feed Privacy"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted",
										children: "Decide whether lightweight profile updates appear to connections and whether likes and comments trigger activity notifications."
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									label: "Share connection activity updates",
									description: "Allow lightweight updates (such as new posts or profile refreshes) to appear in your mutual connections' feed sidebar.",
									checked: showActivityInFeed,
									disabled: saving,
									onChange: setShowActivityInFeed
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									label: "Activity notifications",
									description: "Receive notifications when members like or comment on your photobooth posts.",
									checked: activityNotificationsEnabled,
									disabled: saving,
									onChange: setActivityNotificationsEnabled
								})
							]
						}),
						saveError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Could not update privacy settings",
							children: saveError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "primary",
							loading: saving,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-4 h-4" }),
							children: "Save Privacy Settings"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold text-ink",
						children: "Blocked Accounts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "Blocked people cannot see your profile, invite you to a session, or appear in Discover."
					})]
				}), blocksLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-6 flex items-center gap-2 text-sm text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
						className: "w-4 h-4 animate-spin",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading blocked accounts..." })]
				}) : blocks.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, {
						className: "w-5 h-5",
						"aria-hidden": "true"
					}),
					kicker: "Block List Clear",
					title: "You have not blocked any accounts",
					description: "When you block someone during discovery or a photobooth session, they will appear here so you can manage or remove blocks anytime."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "divide-y divide-hairline border border-hairline rounded-xl overflow-hidden",
					children: blocks.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "px-4 py-3.5 bg-canvas flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-medium text-ink",
							children: [
								item.displayName,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs text-muted",
									children: ["@", item.username]
								})
							]
						}), item.reason ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted mt-0.5",
							children: ["Reason: ", item.reason]
						}) : null] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							loading: unblockingId === item.blockedUserId,
							onClick: () => handleUnblock(item.blockedUserId, item.username),
							children: "Unblock"
						})]
					}, item.blockedUserId))
				})]
			})
		]
	});
}
function formatDateTimeShort(iso) {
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
function SafetyCenterPage() {
	const subNav = useSettingsSubNav("safety");
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, accountBundle, apiFetch, refreshAccount } = useAuth();
	const [guideOpen, setGuideOpen] = (0, import_react.useState)(false);
	const [targetUsername, setTargetUsername] = (0, import_react.useState)("");
	const [targetType, setTargetType] = (0, import_react.useState)("profile");
	const [category, setCategory] = (0, import_react.useState)("harassment");
	const [details, setDetails] = (0, import_react.useState)("");
	const [alsoBlock, setAlsoBlock] = (0, import_react.useState)(true);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [submitError, setSubmitError] = (0, import_react.useState)("");
	const [myReports, setMyReports] = (0, import_react.useState)([]);
	const [reportsLoading, setReportsLoading] = (0, import_react.useState)(false);
	const [reportsError, setReportsError] = (0, import_react.useState)("");
	const isOnboardedAdult = Boolean(firebaseUser && accountBundle?.account.ageVerified18Plus && accountBundle?.account.onboardingCompleted);
	const isStaff = Boolean(accountBundle && isStaffRole(accountBundle.account.role));
	const accountStatus = accountBundle?.account.accountStatus ?? "active";
	const warningCount = accountBundle?.account.warningCount ?? 0;
	const loadMyReports = (0, import_react.useCallback)(async () => {
		if (!firebaseUser || !accountBundle?.account.ageVerified18Plus) return;
		setReportsLoading(true);
		setReportsError("");
		try {
			const data = await apiFetch("/api/reports/mine");
			setMyReports(data.reports);
		} catch (err) {
			setReportsError(err instanceof Error ? err.message : "Unable to load your submitted reports.");
		} finally {
			setReportsLoading(false);
		}
	}, [
		apiFetch,
		firebaseUser,
		accountBundle?.account.ageVerified18Plus
	]);
	(0, import_react.useEffect)(() => {
		loadMyReports();
	}, [loadMyReports]);
	const handleSubmitReport = async (event) => {
		event.preventDefault();
		setSubmitError("");
		const cleanedUsername = targetUsername.trim().replace(/^@+/, "").toLowerCase();
		if (!cleanedUsername) {
			setSubmitError("Enter the @username of the member you are reporting.");
			return;
		}
		setSubmitting(true);
		try {
			await apiFetch("/api/reports", {
				method: "POST",
				body: JSON.stringify({
					targetUsername: cleanedUsername,
					targetType,
					category,
					details: details.trim(),
					alsoBlock
				})
			});
			pushToast({
				tone: "success",
				title: alsoBlock ? "Report submitted & member blocked" : "Confidential report submitted",
				description: "Our Trust & Safety team has logged your report. Active sessions and shared access are updated immediately if blocked."
			});
			setTargetUsername("");
			setDetails("");
			await Promise.all([loadMyReports(), refreshAccount()]);
		} catch (err) {
			setSubmitError(err instanceof Error ? err.message : "Failed to submit safety report.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Report & Safety",
				description: "Submit a confidential report, review your account standing, or manage blocked people.",
				subNav,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [isStaff ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gavel, { className: "w-4 h-4" }),
						onClick: () => navigate("/moderation"),
						children: "Moderation"
					}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4" }),
						onClick: () => setGuideOpen(true),
						children: "Safety Commitments"
					})]
				})
			}),
			accountBundle ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-start justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-mono uppercase tracking-wider text-muted",
								children: "Account Standing"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-lg font-semibold text-ink flex items-center gap-2",
								children: [accountStatus === "active" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
									className: "w-5 h-5 text-consent",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
									className: "w-5 h-5 text-danger",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: accountStatus === "active" ? "Good Standing · Verified" : accountStatus === "restricted" ? "Temporarily Restricted" : `Status: ${accountStatus}` })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm text-muted",
								children: [
									accountBundle.account.ageVerified18Plus ? "Your account eligibility is verified." : "Complete account setup before using social or photobooth features.",
									" ",
									"Blocked accounts: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-ink",
										children: accountBundle.blockedCount
									}),
									warningCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										" ",
										"· Formal warnings: ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-danger",
											children: warningCount
										})
									] }) : null
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "w-4 h-4" }),
							onClick: () => navigate("/settings/privacy"),
							children: "Manage Blocked Accounts"
						})
					})]
				}), accountStatus === "restricted" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
					tone: "danger",
					title: "Temporary Account Restriction Active",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Social discovery, connection requests, live sessions, media uploads, and photo sharing are temporarily paused on your account." }),
						accountBundle.account.restrictionReason ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Reason:" }),
								" ",
								accountBundle.account.restrictionReason
							]
						}) : null,
						accountBundle.account.restrictionExpiresAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 font-mono text-xs",
							children: ["Scheduled lift: ", formatDateTimeShort(accountBundle.account.restrictionExpiresAt)]
						}) : null
					]
				}) : null]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "info",
				title: "Sign in to submit reports or review your account standing",
				children: "You can review DuetBooth's safety protections anytime. Sign in with your verified account to submit confidential reports or manage your block list."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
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
							children: "Confidential Reporting"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted leading-relaxed",
							children: "Report any profile, live session, or shared photo. Reports stay private and are reviewed only by our safety team."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex items-center justify-center w-9 h-9 rounded-lg bg-consent-tint text-consent",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-ink",
							children: "Instant Block & Leave"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted leading-relaxed",
							children: "Blocking someone during a session turns off your camera and mic immediately, ends the room, revokes shared photos, and hides you from each other."
						})
					]
				})]
			}),
			isOnboardedAdult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "lg:col-span-6 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
									className: "w-4 h-4 text-danger",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-lg font-semibold text-ink",
									children: "Submit a Confidential Safety Report"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "You can also report directly from any profile, active photobooth session, or shared photo to attach session or media context automatically."
							})]
						}),
						submitError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Could not submit report",
							children: submitError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSubmitReport,
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									label: "Member @username",
									placeholder: "e.g. alex_studio",
									value: targetUsername,
									onChange: (e) => setTargetUsername(e.target.value),
									required: true,
									helperText: "Enter the exact @username of the account you are reporting."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
										label: "What are you reporting?",
										value: targetType,
										onChange: (e) => setTargetType(e.target.value),
										options: VALID_REPORT_TARGET_TYPES.map((t) => ({
											value: t,
											label: REPORT_TARGET_TYPE_LABELS[t]
										}))
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
										label: "Safety category",
										value: category,
										onChange: (e) => setCategory(e.target.value),
										options: VALID_REPORT_CATEGORIES.map((c) => ({
											value: c,
											label: REPORT_CATEGORY_LABELS[c]
										}))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
									label: "Incident details",
									placeholder: "Share helpful factual context (what happened and when). Max 1,000 characters.",
									value: details,
									onChange: (e) => setDetails(e.target.value),
									maxLength: 1e3,
									rows: 4
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl border border-hairline bg-canvas p-3.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
										checked: alsoBlock,
										onChange: setAlsoBlock,
										label: "Also block this member immediately",
										description: "Severs connections, terminates active sessions, revokes shared photo access, and hides both profiles."
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									variant: "destructive",
									loading: submitting,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-4 h-4" }),
									children: "Submit Confidential Report"
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "lg:col-span-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-lg font-semibold text-ink",
									children: "My Submitted Reports"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted",
									children: "Only reports you submitted appear here. Internal moderation notes remain private."
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
								onClick: () => void loadMyReports(),
								loading: reportsLoading,
								children: "Refresh"
							})]
						}),
						reportsError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Failed to load reports",
							children: reportsError
						}) : null,
						reportsLoading && myReports.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-8 flex items-center justify-center gap-2 text-sm text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
								className: "w-4 h-4 animate-spin",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading your reports..." })]
						}) : myReports.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileWarning, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							}),
							kicker: "No Reports Submitted",
							title: "You have not filed any safety reports",
							description: "If someone violates DuetBooth's community standards, submit a confidential report here or directly inside any session or shared photo."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "divide-y divide-hairline border border-hairline rounded-xl overflow-hidden",
							children: myReports.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "p-4 bg-canvas space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm font-semibold text-ink",
												children: REPORT_CATEGORY_LABELS[item.category] ?? item.category
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-mono text-muted",
												children: ["@", item.reportedUsername]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: ["px-2 py-0.5 rounded-md text-xs font-medium", item.status === "resolved" ? "bg-consent-tint text-consent" : item.status === "dismissed" ? "bg-subtle text-muted" : "bg-warning-tint text-warning"].join(" "),
											children: REPORT_STATUS_LABELS[item.status] ?? item.status
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-3 text-xs text-muted",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Target: ", REPORT_TARGET_TYPE_LABELS[item.targetType] ?? item.targetType] }),
											item.hasSessionRef ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "· Session attached" }) : null,
											item.hasMediaRef ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "· Media attached" }) : null,
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 font-mono",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
													className: "w-3 h-3",
													"aria-hidden": "true"
												}), formatDateTimeShort(item.createdAt)]
											})
										]
									}),
									item.detailsPreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-ink-secondary leading-relaxed",
										children: item.detailsPreview
									}) : null
								]
							}, item.reportId))
						})
					]
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: guideOpen,
				onClose: () => setGuideOpen(false),
				title: "Safety Commitments",
				description: "Core protections built into every part of DuetBooth.",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => setGuideOpen(false),
					children: "Close"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "list-disc pl-5 space-y-2 text-ink-secondary",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Verified accounts and respectful community standards." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Cameras and microphones stay off until you choose to turn them on, including in Random Match." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "No silent recording, face scanning, or biometric tracking." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Both people must approve before a dual photo is shared." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "All gallery photos stay private unless you choose to share them." })
					]
				})
			})
		]
	});
}
export { PrivacyCenterPage, SafetyCenterPage, SettingsPage };

import { F as ShieldAlert, Qt as CircleCheck, ft as LogOut, ht as LoaderCircle, nn as Check, yn as require_react } from "./vendor-icons-T4_T01LK.js";
import { t as AuthShell } from "./AuthShell-Ds9UW1cV.js";
import { B as Select, G as useToast, H as Button, I as Alert, L as Switch, R as Input, V as Modal, _t as Link, at as CONNECTION_INTENT_LABELS, it as BOOTH_MODE_LABELS, mt as isNativeApp, ot as useAuth, rt as ApiRequestError, vt as useRouter, z as Textarea } from "./index-BqIhJs7s.js";
import { t as Surface } from "./Surface-BDpbkP95.js";
import { c as resolveApiUrl } from "./firebase-2V-RHTpa.js";
import { a as evaluateAgeEligibility, c as validateBio, i as VALID_CONNECTION_INTENTS, l as validateDisplayName, r as VALID_BOOTH_MODES, t as DEFAULT_PROFILE_VISIBILITY, u as validateUsername } from "./validation-D48Hy6Wo.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
// src/pages/AuthPages.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function destinationForBundle(bundle) {
	if (bundle.account.ageVerificationStatus === "underage_blocked") return "/onboarding";
	return bundle.account.onboardingCompleted ? "/home" : "/onboarding";
}
function LoginPage() {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, accountBundle, syncError, signInWithGoogle, signInWithEmail, sendPasswordReset, logout } = useAuth();
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [emailError, setEmailError] = (0, import_react.useState)("");
	const [passwordError, setPasswordError] = (0, import_react.useState)("");
	const [formError, setFormError] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [googleLoading, setGoogleLoading] = (0, import_react.useState)(false);
	const [resetOpen, setResetOpen] = (0, import_react.useState)(false);
	const [resetEmail, setResetEmail] = (0, import_react.useState)("");
	const [resetLoading, setResetLoading] = (0, import_react.useState)(false);
	const [resetMessage, setResetMessage] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (syncError && !formError) setFormError(syncError);
	}, [syncError, formError]);
	(0, import_react.useEffect)(() => {
		if (!firebaseUser || !accountBundle) return;
		let pending = false;
		try {
			pending = window.sessionStorage.getItem("duetbooth_google_redirect_pending") === "1";
			if (pending) window.sessionStorage.removeItem("duetbooth_google_redirect_pending");
		} catch {
			pending = false;
		}
		if (pending) navigate(destinationForBundle(accountBundle));
	}, [
		firebaseUser,
		accountBundle,
		navigate
	]);
	const handleGoogleSignIn = async () => {
		setFormError("");
		setGoogleLoading(true);
		try {
			const bundle = await signInWithGoogle();
			if (!bundle) return;
			pushToast({
				tone: "success",
				title: "Signed in with Google",
				description: bundle.profile ? `Welcome back, ${bundle.profile.displayName}.` : "Finish setting up your profile to enter the studio."
			});
			navigate(destinationForBundle(bundle));
		} catch (err) {
			setFormError(err instanceof Error ? err.message : "Unable to sign in with Google.");
		} finally {
			setGoogleLoading(false);
		}
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		setFormError("");
		let valid = true;
		if (!email.trim() || !email.includes("@")) {
			setEmailError("Enter a valid email address.");
			valid = false;
		} else setEmailError("");
		if (password.length < 6) {
			setPasswordError("Enter your password (at least 6 characters).");
			valid = false;
		} else setPasswordError("");
		if (!valid) return;
		setSubmitting(true);
		try {
			const bundle = await signInWithEmail(email, password);
			pushToast({
				tone: "success",
				title: "Signed in",
				description: bundle.profile ? `Welcome back, ${bundle.profile.displayName}.` : "Complete your profile setup to activate your account."
			});
			navigate(destinationForBundle(bundle));
		} catch (err) {
			setFormError(err instanceof Error ? err.message : "Unable to sign in right now.");
		} finally {
			setSubmitting(false);
		}
	};
	const handlePasswordReset = async (e) => {
		e.preventDefault();
		setResetMessage(null);
		const targetEmail = resetEmail.trim();
		if (!targetEmail || !targetEmail.includes("@")) {
			setResetMessage({
				tone: "danger",
				text: "Enter the email address linked to your account."
			});
			return;
		}
		setResetLoading(true);
		try {
			await sendPasswordReset(targetEmail);
			setResetMessage({
				tone: "success",
				text: "If an email/password account exists for that address, a password reset link has been sent."
			});
		} catch (err) {
			setResetMessage({
				tone: "danger",
				text: err instanceof Error ? err.message : "Unable to send reset email right now."
			});
		} finally {
			setResetLoading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AuthShell, {
		title: "Sign in to DuetBooth",
		subtitle: "Access your studio profile, privacy controls, and live photobooth workspace.",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				firebaseUser && accountBundle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "info",
					title: "You are already signed in",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Signed in as",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-ink",
								children: accountBundle.profile ? `${accountBundle.profile.displayName} (@${accountBundle.profile.username})` : accountBundle.account.email
							}),
							"."
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								onClick: () => navigate(destinationForBundle(accountBundle)),
								children: accountBundle.account.onboardingCompleted ? "Open Studio Workspace" : "Continue Onboarding"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								onClick: async () => {
									await logout();
									pushToast({
										tone: "info",
										title: "Signed out"
									});
								},
								children: "Sign Out"
							})]
						})]
					})
				}) : null,
				!isNativeApp() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					size: "lg",
					className: "w-full",
					loading: googleLoading,
					disabled: submitting,
					onClick: handleGoogleSignIn,
					children: "Continue with Google"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex items-center py-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 border-t border-hairline" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "px-3 text-xs text-muted",
							children: "or sign in with email"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 border-t border-hairline" })
					]
				})] }) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					noValidate: true,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Email address",
							type: "email",
							autoComplete: "email",
							placeholder: "you@example.com",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							error: emailError,
							disabled: submitting || googleLoading
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								label: "Password",
								type: "password",
								autoComplete: "current-password",
								placeholder: "Enter your password",
								value: password,
								onChange: (e) => setPassword(e.target.value),
								error: passwordError,
								disabled: submitting || googleLoading
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setResetEmail(email);
										setResetMessage(null);
										setResetOpen(true);
									},
									className: "text-xs font-medium text-muted hover:text-ink underline underline-offset-4 cursor-pointer",
									children: "Forgot password?"
								})
							})]
						}),
						formError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Sign-in failed",
							children: formError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "primary",
							size: "lg",
							className: "w-full",
							loading: submitting,
							disabled: googleLoading,
							children: "Sign In"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"New to DuetBooth?",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/register",
							className: "font-medium text-ink underline underline-offset-4",
							children: "Create an account"
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "font-medium text-muted hover:text-ink",
						children: "Back to overview"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-hairline flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted",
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
							to: "/support",
							className: "hover:text-ink transition-colors",
							children: "Support"
						})
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
			open: resetOpen,
			onClose: () => setResetOpen(false),
			title: "Reset your DuetBooth password",
			description: "Enter your account email and we'll send a DuetBooth password reset link.",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handlePasswordReset,
				noValidate: true,
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						label: "Account email address",
						type: "email",
						autoComplete: "email",
						placeholder: "you@example.com",
						value: resetEmail,
						onChange: (e) => setResetEmail(e.target.value),
						disabled: resetLoading
					}),
					resetMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: resetMessage.tone,
						title: resetMessage.tone === "success" ? "Recovery link requested" : "Check your email",
						children: resetMessage.text
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => setResetOpen(false),
							children: "Close"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "primary",
							loading: resetLoading,
							children: "Send Reset Email"
						})]
					})
				]
			})
		})]
	});
}
function RegisterPage() {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, accountBundle, syncError, signInWithGoogle, registerWithEmail, refreshAccount, logout } = useAuth();
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [confirmAdult, setConfirmAdult] = (0, import_react.useState)(false);
	const [errors, setErrors] = (0, import_react.useState)({});
	const [formError, setFormError] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [retryingSync, setRetryingSync] = (0, import_react.useState)(false);
	const [googleLoading, setGoogleLoading] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (syncError && !formError) setFormError(syncError);
	}, [syncError, formError]);
	(0, import_react.useEffect)(() => {
		if (!firebaseUser || !accountBundle) return;
		let pending = false;
		try {
			pending = window.sessionStorage.getItem("duetbooth_google_redirect_pending") === "1";
			if (pending) window.sessionStorage.removeItem("duetbooth_google_redirect_pending");
		} catch {
			pending = false;
		}
		if (pending) navigate(destinationForBundle(accountBundle));
	}, [
		firebaseUser,
		accountBundle,
		navigate
	]);
	const handleGoogleSignUp = async () => {
		setFormError("");
		setGoogleLoading(true);
		try {
			const bundle = await signInWithGoogle();
			if (!bundle) return;
			pushToast({
				tone: "success",
				title: "Google account connected",
				description: bundle.account.onboardingCompleted ? "Welcome back to DuetBooth." : "Complete your profile setup next."
			});
			navigate(destinationForBundle(bundle));
		} catch (err) {
			setFormError(err instanceof Error ? err.message : "Unable to connect Google account.");
		} finally {
			setGoogleLoading(false);
		}
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		setFormError("");
		const nextErrors = {};
		if (!email.trim() || !email.includes("@")) nextErrors.email = "Enter a valid email address.";
		if (password.length < 8) nextErrors.password = "Use at least 8 characters for account security.";
		if (password !== confirmPassword) nextErrors.confirmPassword = "Passwords do not match.";
		if (!confirmAdult) nextErrors.adult = "Please agree to DuetBooth community and privacy standards to continue.";
		setErrors(nextErrors);
		if (Object.keys(nextErrors).length > 0) return;
		setSubmitting(true);
		try {
			const bundle = await registerWithEmail(email, password);
			if (!bundle?.account) {
				setFormError("Your login was created, but the server could not sync your profile yet. Tap Finish Account Setup below.");
				return;
			}
			pushToast({
				tone: "success",
				title: "Account created",
				description: "Complete your studio profile to begin."
			});
			navigate(destinationForBundle(bundle));
		} catch (err) {
			setFormError(err instanceof Error ? err.message : "Unable to create your account right now.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthShell, {
		title: "Create your DuetBooth account",
		subtitle: isNativeApp() ? "Create your account with Email and Password, then personalize your profile and interests." : "Start with Google Sign-In or Email and Password, then personalize your profile and interests.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				firebaseUser && accountBundle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "info",
					title: "You are already signed in",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Signed in as",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-ink",
								children: accountBundle.profile ? `${accountBundle.profile.displayName} (@${accountBundle.profile.username})` : accountBundle.account.email
							}),
							"."
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								onClick: () => navigate(destinationForBundle(accountBundle)),
								children: accountBundle.account.onboardingCompleted ? "Open Studio Workspace" : "Continue Onboarding"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								onClick: async () => {
									await logout();
									setFormError("");
									pushToast({
										tone: "info",
										title: "Signed out"
									});
								},
								children: "Sign Out"
							})]
						})]
					})
				}) : firebaseUser && !accountBundle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "warning",
					title: "Account created — finish server sync",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Your login for ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-ink",
								children: firebaseUser.email
							}),
							" ",
							"is signed in, but syncing with the DuetBooth server did not finish yet."
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								loading: retryingSync,
								onClick: async () => {
									setRetryingSync(true);
									setFormError("");
									try {
										const synced = await refreshAccount();
										if (synced?.account) navigate(destinationForBundle(synced));
									} finally {
										setRetryingSync(false);
									}
								},
								children: "Finish Account Setup"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								disabled: retryingSync,
								onClick: async () => {
									await logout();
									setFormError("");
								},
								children: "Sign Out"
							})]
						})]
					})
				}) : null,
				!isNativeApp() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					size: "lg",
					className: "w-full",
					loading: googleLoading,
					disabled: submitting,
					onClick: handleGoogleSignUp,
					children: "Sign up with Google"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex items-center py-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 border-t border-hairline" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "px-3 text-xs text-muted",
							children: "or register with email"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "flex-1 border-t border-hairline" })
					]
				})] }) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					noValidate: true,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Email address",
							type: "email",
							autoComplete: "email",
							placeholder: "you@example.com",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							error: errors.email,
							disabled: submitting || googleLoading
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Password",
							type: "password",
							autoComplete: "new-password",
							placeholder: "Minimum 8 characters",
							value: password,
							onChange: (e) => setPassword(e.target.value),
							error: errors.password,
							disabled: submitting || googleLoading
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Confirm password",
							type: "password",
							autoComplete: "new-password",
							placeholder: "Re-enter your password",
							value: confirmPassword,
							onChange: (e) => setConfirmPassword(e.target.value),
							error: errors.confirmPassword,
							disabled: submitting || googleLoading
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-2.5 text-sm text-ink-secondary cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: confirmAdult,
									onChange: (e) => setConfirmAdult(e.target.checked),
									disabled: submitting || googleLoading,
									className: "mt-1 h-4 w-4 rounded border-hairline-strong accent-shutter"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "I agree to DuetBooth's community guidelines, mutual-consent rules, and privacy standards." })]
							}), errors.adult ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								role: "alert",
								className: "text-xs text-danger pl-6",
								children: errors.adult
							}) : null]
						}),
						formError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Registration failed",
							children: formError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "primary",
							size: "lg",
							className: "w-full",
							loading: submitting,
							disabled: googleLoading,
							children: "Create Account & Continue"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Already have an account?",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login",
							className: "font-medium text-ink underline underline-offset-4",
							children: "Sign in"
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "font-medium text-muted hover:text-ink",
						children: "Back to overview"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-hairline flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/privacy",
							className: "hover:text-ink transition-colors",
							children: "Privacy Policy"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/child-safety",
							className: "hover:text-ink transition-colors",
							children: "Child Safety (18+)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/support",
							className: "hover:text-ink transition-colors",
							children: "Support"
						})
					]
				})
			]
		})
	});
}
var STEP_LABELS = [
	"01 Birthday",
	"02 Profile",
	"03 Interests",
	"04 Privacy"
];
function OnboardingPage() {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser, accountBundle, authLoading, apiFetch, setAccountBundle, refreshAccount, logout } = useAuth();
	const [step, setStep] = (0, import_react.useState)(1);
	const [dob, setDob] = (0, import_react.useState)("");
	const [dobError, setDobError] = (0, import_react.useState)("");
	const [displayName, setDisplayName] = (0, import_react.useState)("");
	const [username, setUsername] = (0, import_react.useState)("");
	const [bio, setBio] = (0, import_react.useState)("");
	const [connectionIntent, setConnectionIntent] = (0, import_react.useState)("creative_hangout");
	const [preferredBoothModes, setPreferredBoothModes] = (0, import_react.useState)(["classic_two_panel", "four_frame_strip"]);
	const [usernameStatus, setUsernameStatus] = (0, import_react.useState)({ state: "idle" });
	const [step2Error, setStep2Error] = (0, import_react.useState)("");
	const [catalog, setCatalog] = (0, import_react.useState)([]);
	const [catalogLoading, setCatalogLoading] = (0, import_react.useState)(false);
	const [catalogError, setCatalogError] = (0, import_react.useState)("");
	const [selectedInterestIds, setSelectedInterestIds] = (0, import_react.useState)([]);
	const [profileVisibility, setProfileVisibility] = (0, import_react.useState)(DEFAULT_PROFILE_VISIBILITY);
	const [showOnlineStatus, setShowOnlineStatus] = (0, import_react.useState)("connections_only");
	const [allowSessionInvitesFrom, setAllowSessionInvitesFrom] = (0, import_react.useState)("connections_only");
	const [defaultMicMuted, setDefaultMicMuted] = (0, import_react.useState)(true);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [submitError, setSubmitError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (firebaseUser?.displayName && !displayName) setDisplayName(firebaseUser.displayName.slice(0, 50));
	}, [firebaseUser, displayName]);
	(0, import_react.useEffect)(() => {
		let active = true;
		setCatalogLoading(true);
		fetch(resolveApiUrl("/api/interests")).then(async (res) => {
			if (!res.ok) throw new Error("Unable to load interests catalog.");
			const data = await res.json();
			if (active) {
				setCatalog(data.interests ?? []);
				setCatalogError("");
			}
		}).catch((err) => {
			if (active) setCatalogError(err instanceof Error ? err.message : "Unable to load interests.");
		}).finally(() => {
			if (active) setCatalogLoading(false);
		});
		return () => {
			active = false;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!firebaseUser) return;
		const trimmed = username.trim();
		if (!trimmed) {
			setUsernameStatus({ state: "idle" });
			return;
		}
		const localCheck = validateUsername(trimmed);
		if (!localCheck.valid) {
			setUsernameStatus({
				state: "unavailable",
				message: localCheck.error
			});
			return;
		}
		let cancelled = false;
		setUsernameStatus({
			state: "checking",
			message: "Checking handle availability..."
		});
		const timer = window.setTimeout(async () => {
			try {
				const res = await apiFetch(`/api/usernames/check?username=${encodeURIComponent(localCheck.normalized)}`);
				if (cancelled) return;
				if (res.available) setUsernameStatus({
					state: "available",
					message: `@${res.normalized} is available.`
				});
				else setUsernameStatus({
					state: "unavailable",
					message: res.reason ?? "This username is already taken."
				});
			} catch {
				if (!cancelled) setUsernameStatus({ state: "idle" });
			}
		}, 320);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [
		username,
		firebaseUser,
		apiFetch
	]);
	const groupedInterests = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const item of catalog) {
			const list = map.get(item.category) ?? [];
			list.push(item);
			map.set(item.category, list);
		}
		return Array.from(map.entries());
	}, [catalog]);
	if (authLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthShell, {
		title: "Account onboarding",
		subtitle: "Loading your authentication status...",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "py-10 flex items-center justify-center gap-2 text-sm text-muted",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
				className: "w-4 h-4 animate-spin",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Syncing with DuetBooth servers..." })]
		})
	});
	if (!firebaseUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthShell, {
		title: "Sign in to begin setup",
		subtitle: "Create or sign in to set up your studio profile, interests, and privacy settings.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "info",
				title: "Sign in required",
				children: "Sign in first so we can save your profile, interests, and privacy settings."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/register"),
					children: "Create Account"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/login"),
					children: "Sign In"
				})]
			})]
		})
	});
	if (accountBundle?.account.ageVerificationStatus === "underage_blocked") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthShell, {
		title: "Access Restricted",
		subtitle: "This account does not meet the eligibility requirement for DuetBooth.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Account restricted",
				children: "This account does not meet our age eligibility requirement. Access to discovery, connections, and photobooth rooms is unavailable."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-4 h-4" }),
					onClick: async () => {
						await logout();
						navigate("/");
					},
					children: "Sign Out"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					onClick: () => navigate("/settings"),
					children: "Delete Account in Settings"
				})]
			})]
		})
	});
	if (accountBundle?.account.onboardingCompleted) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthShell, {
		title: "Your studio profile is active",
		subtitle: `Signed in as ${accountBundle.profile?.displayName ?? "Member"} (@${accountBundle.profile?.username ?? ""}).`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "success",
				title: "Setup complete",
				children: "Your handle, interests, and privacy preferences are saved. You can update them anytime."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/home"),
					children: "Open Studio Workspace"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/profile"),
					children: "Edit Profile"
				})]
			})]
		})
	});
	const toggleBoothMode = (mode) => {
		setPreferredBoothModes((prev) => {
			if (prev.includes(mode)) return prev.filter((m) => m !== mode);
			if (prev.length >= 4) return prev;
			return [...prev, mode];
		});
	};
	const toggleInterest = (id) => {
		setSelectedInterestIds((prev) => {
			if (prev.includes(id)) return prev.filter((item) => item !== id);
			if (prev.length >= 15) return prev;
			return [...prev, id];
		});
	};
	const handleStep1Next = async () => {
		setDobError("");
		const check = evaluateAgeEligibility(dob);
		if (!check.valid) {
			setDobError(check.error ?? "Enter a valid date of birth.");
			return;
		}
		if (!check.eligible18Plus) {
			setSubmitting(true);
			try {
				await apiFetch("/api/onboarding", {
					method: "POST",
					body: JSON.stringify({ dateOfBirth: check.normalizedDob })
				});
			} catch (err) {
				if (err instanceof ApiRequestError && err.code === "UNDERAGE_BLOCKED") {
					await refreshAccount();
					return;
				}
				setDobError(err instanceof Error ? err.message : "Unable to verify your birthday.");
			} finally {
				setSubmitting(false);
			}
			return;
		}
		setStep(2);
	};
	const handleStep2Next = () => {
		setStep2Error("");
		const nameCheck = validateDisplayName(displayName);
		if (!nameCheck.valid) {
			setStep2Error(nameCheck.error ?? "Enter a valid display name.");
			return;
		}
		const userCheck = validateUsername(username);
		if (!userCheck.valid) {
			setStep2Error(userCheck.error ?? "Enter a valid username.");
			return;
		}
		if (usernameStatus.state === "unavailable") {
			setStep2Error(usernameStatus.message ?? "Choose an available username.");
			return;
		}
		const bioCheck = validateBio(bio);
		if (!bioCheck.valid) {
			setStep2Error(bioCheck.error ?? "Bio must be 280 characters or fewer.");
			return;
		}
		setStep(3);
	};
	const handleStep3Next = () => {
		if (selectedInterestIds.length < 3 || selectedInterestIds.length > 15) return;
		setStep(4);
	};
	const handleFinalSubmit = async (e) => {
		e.preventDefault();
		setSubmitError("");
		setSubmitting(true);
		try {
			const bundle = await apiFetch("/api/onboarding", {
				method: "POST",
				body: JSON.stringify({
					dateOfBirth: dob,
					username,
					displayName,
					bio,
					connectionIntent,
					preferredBoothModes,
					interestIds: selectedInterestIds,
					privacy: {
						profileVisibility,
						showOnlineStatus,
						allowSessionInvitesFrom,
						defaultMicMuted
					}
				})
			});
			setAccountBundle(bundle);
			pushToast({
				tone: "success",
				title: "Welcome to DuetBooth",
				description: `You're all set as @${bundle.profile?.username ?? ""}.`
			});
			navigate("/home");
		} catch (err) {
			if (err instanceof ApiRequestError && err.code === "UNDERAGE_BLOCKED") {
				await refreshAccount();
				return;
			}
			setSubmitError(err instanceof Error ? err.message : "Unable to save onboarding details right now.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthShell, {
		title: "Complete your setup",
		subtitle: "Enter your birthday, reserve your @username, pick your interests, and choose your privacy settings.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
					className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono border-b border-hairline pb-3",
					children: STEP_LABELS.map((label, idx) => {
						const stepNum = idx + 1;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: step === stepNum ? "text-ink font-semibold" : step > stepNum ? "text-consent" : "text-muted",
							children: label
						}, label);
					})
				}),
				step === 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Date of birth (strictly private)",
							type: "date",
							value: dob,
							onChange: (e) => {
								setDob(e.target.value);
								setDobError("");
							},
							error: dobError,
							helperText: "Used only to verify account eligibility. Never shown to other members."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
							tone: "subtle",
							padding: "sm",
							className: "flex items-start gap-2.5 text-xs text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
								className: "w-4 h-4 text-ink shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Your birthday stays completely private and is never displayed on your profile." })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								size: "sm",
								onClick: async () => {
									await logout();
									navigate("/");
								},
								children: "Sign Out"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								loading: submitting,
								onClick: handleStep1Next,
								children: "Continue"
							})]
						})
					]
				}) : null,
				step === 2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Display name",
							type: "text",
							placeholder: "Alex Rivera",
							maxLength: 50,
							value: displayName,
							onChange: (e) => setDisplayName(e.target.value)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									label: "Unique @username",
									type: "text",
									placeholder: "alex_film",
									maxLength: 24,
									value: username,
									onChange: (e) => setUsername(e.target.value.toLowerCase().replace(/^@+/, "")),
									helperText: "3–24 lowercase letters, numbers, or underscores."
								}),
								usernameStatus.state === "checking" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
										className: "w-3.5 h-3.5 animate-spin",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: usernameStatus.message })]
								}) : null,
								usernameStatus.state === "available" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-consent flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: usernameStatus.message })]
								}) : null,
								usernameStatus.state === "unavailable" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									role: "alert",
									className: "text-xs text-danger",
									children: usernameStatus.message
								}) : null
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
							label: "Personal introduction (optional)",
							placeholder: "Analog 35mm portraits, late-night coffee, and studio photostrips...",
							maxLength: 280,
							value: bio,
							onChange: (e) => setBio(e.target.value),
							helperText: `${bio.trim().length} / 280 characters`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Connection intent",
							value: connectionIntent,
							onChange: (e) => setConnectionIntent(e.target.value),
							options: VALID_CONNECTION_INTENTS.map((intent) => ({
								value: intent,
								label: CONNECTION_INTENT_LABELS[intent]
							}))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm font-medium text-ink",
								children: [
									"Preferred photobooth layouts",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-normal text-muted",
										children: [
											"(",
											preferredBoothModes.length,
											"/4)"
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2",
								children: VALID_BOOTH_MODES.map((mode) => {
									const selected = preferredBoothModes.includes(mode);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": selected,
										onClick: () => toggleBoothMode(mode),
										className: ["px-3 py-2 rounded-lg text-left text-xs font-medium border transition-colors duration-150 cursor-pointer flex items-center justify-between gap-2", selected ? "bg-subtle border-shutter text-ink" : "bg-surface border-hairline text-muted hover:text-ink hover:border-hairline-strong"].join(" "),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: BOOTH_MODE_LABELS[mode]
										}), selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-shutter shrink-0" }) : null]
									}, mode);
								})
							})]
						}),
						step2Error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Check your profile details",
							children: step2Error
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: () => setStep(1),
								children: "Back"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								onClick: handleStep2Next,
								children: "Continue to Interests"
							})]
						})
					]
				}) : null,
				step === 3 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium text-ink",
								children: "Pick your shared sparks"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-mono text-muted",
								children: [
									selectedInterestIds.length,
									" / ",
									15,
									" (min ",
									3,
									")"
								]
							})]
						}),
						catalogLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-6 flex items-center gap-2 text-sm text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
								className: "w-4 h-4 animate-spin",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading interests..." })]
						}) : catalogError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Could not load interests",
							children: catalogError
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "max-h-72 overflow-y-auto pr-1 space-y-4",
							children: groupedInterests.map(([category, items]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-mono uppercase tracking-wide text-muted",
									children: category
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2",
									children: items.map((item) => {
										const selected = selectedInterestIds.includes(item.id);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"aria-pressed": selected,
											onClick: () => toggleInterest(item.id),
											className: ["px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5", selected ? "bg-shutter text-shutter-ink border-transparent" : "bg-surface text-ink-secondary border-hairline-strong hover:border-ink"].join(" "),
											children: [selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3 shrink-0" }) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
										}, item.id);
									})
								})]
							}, category))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: () => setStep(2),
								children: "Back"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								disabled: selectedInterestIds.length < 3,
								onClick: handleStep3Next,
								children: "Continue to Privacy"
							})]
						})
					]
				}) : null,
				step === 4 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleFinalSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Profile visibility",
							value: profileVisibility,
							onChange: (e) => setProfileVisibility(e.target.value),
							helperText: "Your profile appears in Discover by default so other members can find and connect with you.",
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
							label: "Online presence indicator",
							value: showOnlineStatus,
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
									label: "Hidden from Everyone"
								}
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Who can send photobooth invitations",
							value: allowSessionInvitesFrom,
							onChange: (e) => setAllowSessionInvitesFrom(e.target.value),
							options: [{
								value: "connections_only",
								label: "Mutual Connections Only (Default)"
							}, {
								value: "compatible_matches",
								label: "Compatible Matches"
							}]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
							label: "Start photobooth sessions with microphone muted",
							description: "You explicitly choose when to unmute in every session.",
							checked: defaultMicMuted,
							onChange: setDefaultMicMuted
						}),
						submitError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Could not finish onboarding",
							children: submitError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								disabled: submitting,
								onClick: () => setStep(3),
								children: "Back"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								variant: "primary",
								loading: submitting,
								children: "Activate Studio Account"
							})]
						})
					]
				}) : null
			]
		})
	});
}
export { LoginPage, OnboardingPage, RegisterPage };

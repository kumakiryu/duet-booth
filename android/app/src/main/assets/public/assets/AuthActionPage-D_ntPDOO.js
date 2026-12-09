import { Ht as EyeOff, Qt as CircleCheck, Vt as Eye, ht as LoaderCircle, yn as require_react, yt as KeyRound } from "./vendor-icons-T4_T01LK.js";
import { t as AuthShell } from "./AuthShell-DDikqR-b.js";
import { H as Button, I as Alert, R as Input, vt as Link, yt as useRouter } from "./index-CUElPbPb.js";
import { a as confirmPasswordReset, v as verifyPasswordResetCode } from "./vendor-firebase-DizeW23y.js";
import { n as formatFirebaseAuthError, t as auth } from "./firebase-f0o1UZft.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
// src/pages/AuthActionPage.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function AuthActionPage() {
	const { route, navigate } = useRouter();
	const mode = route.searchParams.get("mode") || "resetPassword";
	const oobCode = route.searchParams.get("oobCode")?.trim() || "";
	const [phase, setPhase] = (0, import_react.useState)("verifying");
	const [errorMessage, setErrorMessage] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		let active = true;
		if (mode !== "resetPassword" || !oobCode) {
			setPhase("invalid");
			setErrorMessage("This password reset link is incomplete or unsupported. Request a fresh reset link from the sign-in screen.");
			return;
		}
		setPhase("verifying");
		setErrorMessage("");
		verifyPasswordResetCode(auth, oobCode).then(() => {
			if (!active) return;
			setPhase("ready");
		}).catch((error) => {
			if (!active) return;
			setPhase("invalid");
			setErrorMessage(formatFirebaseAuthError(error));
		});
		return () => {
			active = false;
		};
	}, [mode, oobCode]);
	const handleSubmit = async (e) => {
		e.preventDefault();
		setErrorMessage("");
		if (newPassword.length < 8) {
			setErrorMessage("Choose a password with at least 8 characters.");
			return;
		}
		if (!/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
			setErrorMessage("Include at least one letter and one number in your new password.");
			return;
		}
		if (newPassword !== confirmPassword) {
			setErrorMessage("Passwords do not match. Re-enter both fields.");
			return;
		}
		setSubmitting(true);
		try {
			await confirmPasswordReset(auth, oobCode, newPassword);
			setPhase("completed");
		} catch (error) {
			setErrorMessage(formatFirebaseAuthError(error));
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AuthShell, {
		title: "Reset your duet-booth password",
		subtitle: "Choose a new password for your account. Your email address stays hidden on this screen.",
		children: [
			phase === "verifying" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "py-8 flex flex-col items-center text-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
					className: "w-6 h-6 animate-spin text-accent",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "Verifying your duet-booth reset link…"
				})]
			}) : null,
			phase === "invalid" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Reset link unavailable",
					children: errorMessage
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						onClick: () => navigate("/login"),
						children: "Back to Sign In"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "text-sm font-medium text-muted hover:text-ink",
						children: "Return home"
					})]
				})]
			}) : null,
			phase === "ready" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				noValidate: true,
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								label: "New password",
								type: showPassword ? "text" : "password",
								autoComplete: "new-password",
								placeholder: "At least 8 characters (letters + numbers)",
								value: newPassword,
								onChange: (e) => setNewPassword(e.target.value),
								disabled: submitting
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setShowPassword((prev) => !prev),
								className: "absolute right-3 top-[34px] text-muted hover:text-ink p-1 cursor-pointer",
								"aria-label": showPassword ? "Hide password" : "Show password",
								children: showPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" })
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Confirm new password",
							type: showPassword ? "text" : "password",
							autoComplete: "new-password",
							placeholder: "Re-enter your new password",
							value: confirmPassword,
							onChange: (e) => setConfirmPassword(e.target.value),
							disabled: submitting
						})]
					}),
					errorMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Could not update password",
						children: errorMessage
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "primary",
						size: "lg",
						className: "w-full",
						loading: submitting,
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-4 h-4" }),
						children: "Save New Password"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-1 text-center text-sm text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login",
							className: "font-medium text-ink underline underline-offset-4",
							children: "Back to Sign In"
						})
					})
				]
			}) : null,
			phase === "completed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "success",
					title: "Password updated",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
							className: "w-4 h-4 mt-0.5 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Your duet-booth password has been changed. You can now sign in with your new password." })]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					size: "lg",
					className: "w-full",
					onClick: () => navigate("/login"),
					children: "Sign In to duet-booth"
				})]
			}) : null
		]
	});
}
export { AuthActionPage };

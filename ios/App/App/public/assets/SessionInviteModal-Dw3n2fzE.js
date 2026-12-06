import { M as ShieldCheck, _n as require_react, i as Video, qt as Clock } from "./vendor-icons-R3Xuohtn.js";
import { B as Modal, F as Alert, V as Button, W as useToast, _t as useRouter, at as useAuth } from "./index-CS0LzYIn.js";
import { t as require_jsx_runtime } from "./vendor-react-D6YvSmbZ.js";
// src/components/session/SessionInviteModal.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function SessionInviteModal({ open, targetUsername, targetDisplayName, onClose }) {
	const { apiFetch } = useAuth();
	const { pushToast } = useToast();
	const { navigate } = useRouter();
	const [note, setNote] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const handleClose = () => {
		if (submitting) return;
		setError("");
		setNote("");
		onClose();
	};
	const handleSendInvite = async () => {
		if (!targetUsername) return;
		setSubmitting(true);
		setError("");
		try {
			const res = await apiFetch("/api/sessions/invitations", {
				method: "POST",
				body: JSON.stringify({
					targetUsername,
					note: note.trim()
				})
			});
			pushToast({
				tone: "success",
				title: `Session invitation sent to ${targetDisplayName}`,
				description: "Invitation expires in 60 seconds unless accepted."
			});
			setNote("");
			onClose();
			navigate(`/session/${res.session.sessionId}`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to send session invitation.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: handleClose,
		title: `Invite ${targetDisplayName} to the Photobooth`,
		description: targetUsername ? `Start a private 1-on-1 live photobooth session with @${targetUsername}.` : void 0,
		footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "ghost",
			disabled: submitting,
			onClick: handleClose,
			children: "Cancel"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: "primary",
			loading: submitting,
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-4 h-4" }),
			onClick: () => void handleSendInvite(),
			children: "Send Session Invite"
		})] }),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Could not send invitation",
					children: error
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "session-invite-note",
							className: "text-sm font-medium text-ink block",
							children: "Optional note (up to 160 characters)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							id: "session-invite-note",
							value: note,
							onChange: (e) => setNote(e.target.value.slice(0, 160)),
							rows: 2,
							maxLength: 160,
							placeholder: "Want to hop into a quick live session?",
							className: "w-full px-3.5 py-2.5 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong hover:border-muted focus:border-cobalt transition-colors duration-150 resize-none"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-mono text-muted text-right",
							children: [note.length, "/160"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl bg-subtle border border-hairline p-3.5 space-y-2 text-xs text-ink-secondary",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
							className: "w-4 h-4 text-shutter shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Invitations automatically expire after ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "60 seconds" }),
							" if unanswered."
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
							className: "w-4 h-4 text-success shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Camera and microphone stay ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "off by default" }),
							". Both participants must grant explicit consent before peer-to-peer media connects."
						] })]
					})]
				})
			]
		})
	});
}
export { SessionInviteModal as t };

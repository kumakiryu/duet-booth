import { M as ShieldCheck, _n as require_react, fn as ArrowRight, in as CameraOff, it as MicOff, k as Shuffle, ot as MessageCircle, pt as LoaderCircle, t as X } from "./vendor-icons-R3Xuohtn.js";
import { t as PageHeader } from "./PageHeader-CclVwhOh.js";
import { t as Surface } from "./Surface-DY083Fis.js";
import { F as Alert, H as useSignaling, V as Button, _t as useRouter, j as ProfileAvatar } from "./index-CS0LzYIn.js";
import { t as require_jsx_runtime } from "./vendor-react-D6YvSmbZ.js";
// src/pages/RandomMatchPage.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function formatElapsed(seconds) {
	return `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;
}
function RandomMatchPage() {
	const { route, navigate } = useRouter();
	const { status: wsStatus, send, subscribe, reconnect } = useSignaling();
	const [matchStatus, setMatchStatus] = (0, import_react.useState)("idle");
	const [elapsedSeconds, setElapsedSeconds] = (0, import_react.useState)(0);
	const [errorMessage, setErrorMessage] = (0, import_react.useState)("");
	const [activeSessionConflictId, setActiveSessionConflictId] = (0, import_react.useState)(null);
	const [matchedPeer, setMatchedPeer] = (0, import_react.useState)(null);
	const inQueueRef = (0, import_react.useRef)(false);
	const autoStartTriggeredRef = (0, import_react.useRef)(false);
	const redirectTimerRef = (0, import_react.useRef)(null);
	const shouldAutostart = route.searchParams.get("autostart") === "1";
	const startSearching = (0, import_react.useCallback)(() => {
		setErrorMessage("");
		setActiveSessionConflictId(null);
		if (wsStatus !== "connected") {
			reconnect();
			setErrorMessage("Connecting to live matching right now — try tapping Random Match again in a moment.");
			return;
		}
		if (!send({ type: "random_match:join" })) {
			setErrorMessage("Unable to join the matching queue right now. Please try again.");
			return;
		}
		inQueueRef.current = true;
		setElapsedSeconds(0);
		setMatchStatus("searching");
	}, [
		wsStatus,
		send,
		reconnect
	]);
	const cancelSearching = (0, import_react.useCallback)(() => {
		if (inQueueRef.current) {
			send({ type: "random_match:leave" });
			inQueueRef.current = false;
		}
		setMatchStatus("idle");
		setElapsedSeconds(0);
	}, [send]);
	(0, import_react.useEffect)(() => {
		if (shouldAutostart && wsStatus === "connected" && !autoStartTriggeredRef.current) {
			autoStartTriggeredRef.current = true;
			startSearching();
		}
	}, [
		shouldAutostart,
		wsStatus,
		startSearching
	]);
	(0, import_react.useEffect)(() => {
		if (matchStatus !== "searching") return;
		const timer = window.setInterval(() => {
			setElapsedSeconds((prev) => prev + 1);
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [matchStatus]);
	(0, import_react.useEffect)(() => {
		return subscribe((event) => {
			if (event.type === "random_match:queued") {
				inQueueRef.current = true;
				setMatchStatus("searching");
				setErrorMessage("");
				return;
			}
			if (event.type === "random_match:left") {
				inQueueRef.current = false;
				setMatchStatus((prev) => prev === "matched" ? prev : "idle");
				return;
			}
			if (event.type === "random_match:matched") {
				inQueueRef.current = false;
				setMatchedPeer(event.peerProfile);
				setMatchStatus("matched");
				setErrorMessage("");
				redirectTimerRef.current = window.setTimeout(() => {
					navigate(`/session/${encodeURIComponent(event.sessionId)}?randomMatch=1`);
				}, 450);
				return;
			}
			if (event.type === "error") {
				if (event.code === "ALREADY_IN_SESSION") {
					inQueueRef.current = false;
					setMatchStatus("idle");
					setActiveSessionConflictId(event.sessionId ?? null);
					setErrorMessage(event.error);
				} else if (event.code === "RANDOM_MATCH_FAILED" || event.code === "PARTICIPANT_IN_ACTIVE_SESSION" || event.code === "INTERACTION_BLOCKED" || event.code === "ACCOUNT_INELIGIBLE") {
					inQueueRef.current = false;
					setMatchStatus("idle");
					setErrorMessage(event.error);
				}
			}
		});
	}, [subscribe, navigate]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (redirectTimerRef.current !== null) window.clearTimeout(redirectTimerRef.current);
			if (inQueueRef.current) {
				send({ type: "random_match:leave" });
				inQueueRef.current = false;
			}
		};
	}, [send]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Random Match",
			description: "Match with someone online and start talking right away.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				size: "sm",
				onClick: () => navigate("/discover"),
				children: "Browse Discover"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-xl mx-auto space-y-5",
			children: [
				wsStatus !== "connected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "warning",
					title: "Connecting to live matching...",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reconnecting to the live matching server." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							onClick: reconnect,
							children: "Retry"
						})]
					})
				}) : null,
				errorMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
					tone: "danger",
					title: "Could not start match",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: errorMessage }), activeSessionConflictId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "primary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" }),
							onClick: () => navigate(`/session/${encodeURIComponent(activeSessionConflictId)}`),
							children: "Open Active Session"
						}) : null]
					})
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "lg",
					className: "text-center space-y-6",
					children: [
						matchStatus === "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-subtle border border-hairline text-shutter mx-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, {
									className: "w-7 h-7",
									"aria-hidden": "true"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 max-w-md mx-auto",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-2xl font-semibold text-ink",
									children: "Meet someone live right now"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted leading-relaxed",
									children: "Tap below to pair with another member online. You'll enter a private room where you can chat, talk by voice, turn on camera, or snap photostrips together."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-col sm:flex-row items-center justify-center gap-3 pt-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "primary",
									size: "lg",
									"data-testid": "random-match-start-btn",
									disabled: wsStatus !== "connected",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
									onClick: startSearching,
									children: "Random Match"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-4 border-t border-hairline grid grid-cols-1 sm:grid-cols-3 gap-3 text-left",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5 text-xs text-muted",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
											className: "w-4 h-4 text-ink shrink-0 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Instant live text chat & 1-tap voice" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5 text-xs text-muted",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraOff, {
											className: "w-4 h-4 text-ink shrink-0 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Camera & mic stay off until you choose" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5 text-xs text-muted",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
											className: "w-4 h-4 text-success shrink-0 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Skip, leave, or block in one tap" })]
									})
								]
							})
						] }) : null,
						matchStatus === "searching" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative inline-flex items-center justify-center w-20 h-20 mx-auto",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									className: "absolute inset-0 rounded-full bg-shutter/15 animate-ping"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-subtle border border-shutter/40 text-shutter",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
										className: "w-7 h-7 animate-spin",
										"aria-hidden": "true"
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 max-w-md mx-auto",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-2xl font-semibold text-ink",
										children: "Finding someone online..."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted leading-relaxed",
										children: "You'll be connected automatically as soon as another person taps Random Match."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono text-xs text-muted tabular-nums",
										children: ["Waiting · ", formatElapsed(elapsedSeconds)]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center pt-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "secondary",
									size: "md",
									"data-testid": "random-match-cancel-btn",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
									onClick: cancelSearching,
									children: "Cancel"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted flex items-center justify-center gap-1.5 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Your mic and camera stay off until you enable them inside the room." })]
							})
						] }) : null,
						matchStatus === "matched" && matchedPeer ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
									displayName: matchedPeer.displayName,
									avatarUrl: matchedPeer.avatarUrl
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-success",
										children: "Match found"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-2xl font-semibold text-ink",
										children: matchedPeer.displayName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-mono text-muted",
										children: ["@", matchedPeer.username]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "Opening your live room..."
							})
						] }) : null
					]
				})
			]
		})]
	});
}
export { RandomMatchPage };

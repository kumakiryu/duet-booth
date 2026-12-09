import { A as Shuffle, G as RefreshCw, It as Flag, N as ShieldCheck, Qt as CircleCheck, X as PhoneOff, Yt as Clock, a as Video, an as Camera, at as MicOff, g as TriangleAlert, i as Volume2, it as Mic, nn as Check, nt as Moon, o as Users, on as CameraOff, q as Radio, st as MessageCircle, t as X, un as Ban, vn as Activity, x as Sun, yn as require_react, z as Send } from "./vendor-icons-T4_T01LK.js";
import { t as PageHeader } from "./PageHeader-DCIahOCo.js";
import { c as resolveApiUrl, t as auth } from "./firebase-f0o1UZft.js";
import { t as Surface } from "./Surface-BDpbkP95.js";
import { C as getBoothFilter, H as Button, I as Alert, K as useToast, M as ProfileAvatar, N as ReportUserModal, U as useSignaling, a as countUnreadChatMessages, g as getCameraEffect, gt as useTheme, j as BlockUserModal, n as Skeleton, p as DEFAULT_CAMERA_EFFECT_ID, st as useAuth, t as EmptyState, x as buildBoothFilterCss, y as DEFAULT_BOOTH_FILTER_ID, yt as useRouter } from "./index-CUElPbPb.js";
import { t as SessionInviteModal } from "./SessionInviteModal-BKcbmvgX.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
import { a as CameraFramingGuide, c as SyncCaptureCoordinator, d as CameraDeviceManager, f as LocalMediaController, i as LiveCameraEffectCanvas, l as PhotoCaptureService, n as UnifiedCameraControlDock, o as PhotoboothCapturePanel, r as UnifiedCameraTopBar, t as UnifiedCameraWorkspace, u as PhotoResourceRegistry } from "./UnifiedCameraWorkspace-BGO1fjUC.js";
import { G as PhotoCompositionService, o as saveStudioHandoffSession, t as buildStudioPayloadFromCapture } from "./handoff-store-C-7Q4D3Q.js";
// src/components/session/types.ts
var import_react = require_react();
function isTerminalSessionStatus(status) {
	return status === "ended" || status === "failed" || status === "expired";
}
/**
* Validates and trims a real-time session chat message.
* Strips null bytes and enforces strict 1..500 character bounds.
*/
function validateSessionChatMessage(raw) {
	if (typeof raw !== "string") return {
		valid: false,
		value: "",
		error: "Message text must be a string."
	};
	const cleaned = raw.replace(/\0/g, "").replace(/\r\n?/g, "\n").trim();
	if (cleaned.length === 0) return {
		valid: false,
		value: "",
		error: "Message cannot be empty."
	};
	if (cleaned.length > 500) return {
		valid: false,
		value: cleaned.slice(0, 500),
		error: `Message must be 500 characters or fewer.`
	};
	return {
		valid: true,
		value: cleaned
	};
}
// src/components/session/SessionChatPanel.tsx
var import_jsx_runtime = require_jsx_runtime();
var QUICK_STARTERS = [
	"Hey! Nice to match with you 👋",
	"Want to talk on mic or snap a photostrip?",
	"What kind of music or movies are you into?"
];
function formatMessageTime(iso) {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	return d.toLocaleTimeString(void 0, {
		hour: "numeric",
		minute: "2-digit"
	});
}
function SessionChatPanel({ myUserId, peerDisplayName, messages, onSendMessage, micEnabled, micBusy, onToggleMic, isRandomMatch, connected, embedded = false }) {
	const [draft, setDraft] = (0, import_react.useState)("");
	const listRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const el = listRef.current;
		if (el) el.scrollTop = el.scrollHeight;
	}, [messages.length]);
	const handleSubmit = (event) => {
		event.preventDefault();
		const trimmed = draft.trim();
		if (!trimmed) return;
		onSendMessage(trimmed);
		setDraft("");
	};
	const threadAndComposer = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: listRef,
		role: "log",
		"aria-live": "polite",
		"aria-label": `Chat messages with ${peerDisplayName}`,
		className: ["overflow-y-auto rounded-xl bg-canvas border border-hairline p-3 space-y-2.5", embedded ? "flex-1 min-h-[160px]" : "h-60"].join(" "),
		children: messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "h-full flex flex-col items-center justify-center text-center gap-3 px-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs sm:text-sm text-muted",
				children: [
					"Say hi to ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-ink",
						children: peerDisplayName
					}),
					"!"
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center justify-center gap-1.5",
				children: QUICK_STARTERS.map((starter) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: !connected,
					onClick: () => onSendMessage(starter),
					className: "px-2.5 py-1.5 rounded-lg text-xs font-medium bg-subtle border border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong transition-colors cursor-pointer disabled:opacity-50",
					children: starter
				}, starter))
			})]
		}) : messages.map((msg) => {
			const isMine = msg.fromUserId === myUserId;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `flex flex-col ${isMine ? "items-end" : "items-start"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: ["max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap", isMine ? "bg-ink text-canvas rounded-br-sm" : "bg-subtle text-ink border border-hairline rounded-bl-sm"].join(" "),
					children: msg.text
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[11px] text-muted mt-1 px-1",
					children: [isMine ? "You" : peerDisplayName, msg.createdAt ? ` · ${formatMessageTime(msg.createdAt)}` : ""]
				})]
			}, msg.messageId);
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit: handleSubmit,
		className: "flex items-center gap-2 shrink-0",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				htmlFor: embedded ? "session-chat-input-drawer" : "session-chat-input",
				className: "sr-only",
				children: ["Write a message to ", peerDisplayName]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				id: embedded ? "session-chat-input-drawer" : "session-chat-input",
				type: "text",
				value: draft,
				maxLength: 500,
				disabled: !connected,
				onChange: (e) => setDraft(e.target.value),
				placeholder: connected ? `Message ${peerDisplayName}...` : "Reconnecting...",
				className: "flex-1 min-h-10 px-3 py-2 text-sm rounded-xl bg-canvas text-ink placeholder:text-muted border border-hairline-strong hover:border-muted focus:border-cobalt transition-colors duration-150"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "submit",
				variant: "primary",
				size: "sm",
				disabled: !connected || draft.trim().length === 0,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }),
				children: "Send"
			})
		]
	})] });
	if (embedded) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex-1 min-h-0 flex flex-col gap-2.5 p-3",
		children: threadAndComposer
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
		padding: "md",
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "inline-flex items-center justify-center w-8 h-8 rounded-lg bg-subtle text-shutter",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "font-display text-base font-semibold text-ink",
					children: ["Live Chat with ", peerDisplayName]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted",
					children: isRandomMatch ? "Matched live — say hello by text or tap mic to talk right away." : "Messages stay only in this live session and are not saved afterward."
				})] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: micEnabled ? "secondary" : "primary",
				loading: micBusy,
				icon: micEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-4 h-4" }),
				onClick: onToggleMic,
				children: micEnabled ? "Mute Mic" : "Talk on Mic"
			})]
		}), threadAndComposer]
	});
}
// src/lib/webrtc-manager.ts
function createInitialDiagnostics(iceConfig) {
	return {
		peerConnectionState: "idle",
		iceConnectionState: "idle",
		iceGatheringState: "idle",
		signalingState: "idle",
		dataChannelState: "idle",
		localCandidateType: null,
		remoteCandidateType: null,
		transportProtocol: null,
		currentRttMs: null,
		packetsLost: null,
		remoteVideoResolution: null,
		turnConfigured: iceConfig?.turnConfigured ?? false,
		turnCredentialMode: iceConfig?.credentialMode ?? "none",
		usingRelay: false,
		lastUpdatedAt: null
	};
}
/**
* Production WebRTC PeerConnection Manager using Perfect Negotiation.
* - Establishes a real peer-to-peer ICE + DTLS + SCTP connection even when cameras/mics remain OFF by default.
* - Dynamically adds/removes camera video and microphone audio tracks only after explicit user opt-in.
* - Performs automatic ICE restart on transient disconnects.
* - Polls live RTCPeerConnection.getStats() for real RTT, candidate pair, relay/TURN, and packet loss diagnostics.
*/
var WebRTCPeerManager = class {
	constructor(options) {
		this.pc = null;
		this.remoteStream = null;
		this.controlChannel = null;
		this.videoSender = null;
		this.audioSender = null;
		this.makingOffer = false;
		this.ignoreOffer = false;
		this.isSettingRemoteAnswerPending = false;
		this.pendingIceCandidates = [];
		this.closed = false;
		this.statsTimer = null;
		this.disconnectRestartTimer = null;
		this.failedRecoveryTimer = null;
		this.failedRetryTimer = null;
		this.sessionId = options.sessionId;
		this.polite = options.localUserId < options.remoteUserId;
		this.iceConfig = options.iceConfig;
		this.callbacks = options.callbacks;
		this.diagnostics = createInitialDiagnostics(options.iceConfig);
	}
	start() {
		if (this.closed || this.pc) return;
		this.remoteStream = new MediaStream();
		this.callbacks.onRemoteStream(this.remoteStream);
		const pc = new RTCPeerConnection({
			iceServers: this.iceConfig.iceServers,
			iceTransportPolicy: this.iceConfig.iceTransportPolicy,
			iceCandidatePoolSize: 4
		});
		this.pc = pc;
		pc.onnegotiationneeded = () => {
			this.negotiate();
		};
		pc.onicecandidate = (event) => {
			if (this.closed) return;
			if (event.candidate) {
				const json = event.candidate.toJSON();
				if (json.candidate) this.callbacks.sendSignal({
					type: "webrtc:ice_candidate",
					sessionId: this.sessionId,
					candidate: {
						candidate: json.candidate,
						sdpMid: json.sdpMid ?? null,
						sdpMLineIndex: json.sdpMLineIndex ?? null,
						usernameFragment: json.usernameFragment ?? null
					}
				});
			}
		};
		const emitRemoteStreamSnapshot = () => {
			if (this.closed || !this.remoteStream) return;
			const liveTracks = this.remoteStream.getTracks().filter((t) => t.readyState !== "ended");
			this.callbacks.onRemoteStream(new MediaStream(liveTracks));
		};
		pc.ontrack = (event) => {
			if (this.closed || !this.remoteStream) return;
			const track = event.track;
			if (!this.remoteStream.getTracks().find((t) => t.id === track.id)) this.remoteStream.addTrack(track);
			track.onmute = () => {
				emitRemoteStreamSnapshot();
			};
			track.onunmute = () => {
				emitRemoteStreamSnapshot();
			};
			track.onended = () => {
				if (this.remoteStream) {
					this.remoteStream.removeTrack(track);
					emitRemoteStreamSnapshot();
				}
			};
			emitRemoteStreamSnapshot();
		};
		pc.ondatachannel = (event) => {
			this.attachDataChannel(event.channel);
		};
		pc.onicegatheringstatechange = () => {
			this.emitDiagnostics();
		};
		pc.onsignalingstatechange = () => {
			this.emitDiagnostics();
		};
		pc.oniceconnectionstatechange = () => {
			if (this.closed) return;
			this.emitDiagnostics();
			if (pc.iceConnectionState === "disconnected") {
				this.callbacks.onConnectionStateReport?.("disconnected");
				if (this.disconnectRestartTimer === null) this.disconnectRestartTimer = window.setTimeout(() => {
					this.disconnectRestartTimer = null;
					if (!this.closed && this.pc && this.pc.iceConnectionState === "disconnected") this.triggerIceRestart();
				}, 3e3);
			} else if (pc.iceConnectionState === "failed") this.triggerIceRestart();
			else if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
				this.clearDisconnectTimer();
				this.clearFailedRecoveryTimers();
				this.pollStats();
			}
		};
		pc.onconnectionstatechange = () => {
			if (this.closed) return;
			this.emitDiagnostics();
			const state = pc.connectionState;
			if (state === "connecting") this.callbacks.onConnectionStateReport?.("connecting");
			else if (state === "connected") {
				this.clearDisconnectTimer();
				this.clearFailedRecoveryTimers();
				this.callbacks.onConnectionStateReport?.("connected");
				this.pollStats();
			} else if (state === "disconnected") this.callbacks.onConnectionStateReport?.("disconnected");
			else if (state === "failed") {
				this.callbacks.onConnectionStateReport?.("disconnected");
				this.triggerIceRestart();
				if (this.failedRetryTimer === null) this.failedRetryTimer = window.setTimeout(() => {
					this.failedRetryTimer = null;
					if (!this.closed && this.pc && this.pc.connectionState === "failed") this.triggerIceRestart();
				}, 5e3);
				if (this.failedRecoveryTimer === null) this.failedRecoveryTimer = window.setTimeout(() => {
					this.failedRecoveryTimer = null;
					if (!this.closed && this.pc && this.pc.connectionState === "failed") this.callbacks.onConnectionStateReport?.("failed");
				}, 15e3);
			}
		};
		if (!this.polite) {
			const dc = pc.createDataChannel("duetbooth-control", { ordered: true });
			this.attachDataChannel(dc);
		}
		this.statsTimer = window.setInterval(() => {
			this.pollStats();
		}, 2e3);
		this.emitDiagnostics();
	}
	attachDataChannel(channel) {
		this.controlChannel = channel;
		channel.onopen = () => {
			this.callbacks.onDataChannelStateChange?.("open");
			this.emitDiagnostics();
		};
		channel.onclose = () => {
			this.callbacks.onDataChannelStateChange?.("closed");
			this.emitDiagnostics();
		};
		channel.onerror = () => {
			this.callbacks.onDataChannelStateChange?.(channel.readyState);
			this.emitDiagnostics();
		};
		channel.onmessage = (evt) => {
			if (typeof evt.data === "string") this.callbacks.onDataChannelMessage?.(evt.data);
		};
	}
	getDataChannelState() {
		return this.controlChannel?.readyState ?? "idle";
	}
	sendDataChannelMessage(payload) {
		if (this.controlChannel && this.controlChannel.readyState === "open") try {
			this.controlChannel.send(payload);
			return true;
		} catch {
			return false;
		}
		return false;
	}
	sendControlPing(payload) {
		return this.sendDataChannelMessage(payload);
	}
	async negotiate(iceRestart = false) {
		if (this.closed || !this.pc || this.makingOffer) return;
		try {
			this.makingOffer = true;
			const offer = await this.pc.createOffer(iceRestart ? { iceRestart: true } : void 0);
			if (this.closed || !this.pc) return;
			await this.pc.setLocalDescription(offer);
			if (this.pc.localDescription?.sdp) this.callbacks.sendSignal({
				type: "webrtc:offer",
				sessionId: this.sessionId,
				sdp: {
					type: "offer",
					sdp: this.pc.localDescription.sdp
				}
			});
		} catch (err) {
			console.error("WebRTC negotiation error:", err);
		} finally {
			this.makingOffer = false;
			this.emitDiagnostics();
		}
	}
	async handleRemoteDescription(description) {
		if (this.closed || !this.pc) return;
		try {
			if (description.type === "answer" && this.pc.signalingState !== "have-local-offer") return;
			const readyForOffer = !this.makingOffer && (this.pc.signalingState === "stable" || this.isSettingRemoteAnswerPending);
			const offerCollision = description.type === "offer" && !readyForOffer;
			this.ignoreOffer = !this.polite && offerCollision;
			if (this.ignoreOffer) return;
			this.isSettingRemoteAnswerPending = description.type === "answer";
			await this.pc.setRemoteDescription(description);
			this.isSettingRemoteAnswerPending = false;
			while (this.pendingIceCandidates.length > 0 && !this.closed && this.pc) {
				const candidate = this.pendingIceCandidates.shift();
				if (candidate) try {
					await this.pc.addIceCandidate(candidate);
				} catch {}
			}
			if (description.type === "offer") {
				const answer = await this.pc.createAnswer();
				if (this.closed || !this.pc) return;
				await this.pc.setLocalDescription(answer);
				if (this.pc.localDescription?.sdp) this.callbacks.sendSignal({
					type: "webrtc:answer",
					sessionId: this.sessionId,
					sdp: {
						type: "answer",
						sdp: this.pc.localDescription.sdp
					}
				});
			}
		} catch (err) {
			console.error("Failed to apply remote SDP description:", err);
		} finally {
			this.isSettingRemoteAnswerPending = false;
			this.emitDiagnostics();
		}
	}
	async handleRemoteIceCandidate(candidate) {
		if (this.closed || !this.pc) return;
		if (!this.pc.remoteDescription) {
			this.pendingIceCandidates.push(candidate);
			return;
		}
		try {
			await this.pc.addIceCandidate(candidate);
		} catch (err) {
			if (!this.ignoreOffer) console.error("Failed to add remote ICE candidate:", err);
		}
	}
	triggerIceRestart() {
		if (this.closed || !this.pc) return;
		if (!this.polite) this.negotiate(true);
		else this.callbacks.sendSignal({
			type: "webrtc:ice_restart",
			sessionId: this.sessionId
		});
	}
	handlePeerIceRestartRequest() {
		if (!this.polite && !this.closed && this.pc) this.negotiate(true);
	}
	ensureTransceiverSendRecv(sender) {
		if (!this.pc || typeof this.pc.getTransceivers !== "function") return;
		try {
			const transceiver = this.pc.getTransceivers().find((t) => t.sender === sender);
			if (transceiver && (transceiver.direction === "recvonly" || transceiver.direction === "inactive")) transceiver.direction = "sendrecv";
		} catch {}
	}
	/**
	* Attaches, replaces, or mutes (via replaceTrack(null)) an explicit local camera video track.
	* Keeping the sender alive avoids SDP renegotiation collisions and ensures the remote peer
	* immediately receives frames again when the user turns their camera off and back on.
	*/
	async setVideoTrack(track, stream) {
		if (this.closed || !this.pc) return;
		if (track && stream) {
			if (this.videoSender) {
				this.ensureTransceiverSendRecv(this.videoSender);
				await this.videoSender.replaceTrack(track);
			} else this.videoSender = this.pc.addTrack(track, stream);
		} else if (this.videoSender) try {
			await this.videoSender.replaceTrack(null);
		} catch {
			try {
				this.pc.removeTrack(this.videoSender);
			} catch {}
			this.videoSender = null;
		}
	}
	/**
	* Attaches, replaces, or mutes (via replaceTrack(null)) an explicit local microphone audio track.
	*/
	async setAudioTrack(track, stream) {
		if (this.closed || !this.pc) return;
		if (track && stream) {
			if (this.audioSender) {
				this.ensureTransceiverSendRecv(this.audioSender);
				await this.audioSender.replaceTrack(track);
			} else this.audioSender = this.pc.addTrack(track, stream);
		} else if (this.audioSender) try {
			await this.audioSender.replaceTrack(null);
		} catch {
			try {
				this.pc.removeTrack(this.audioSender);
			} catch {}
			this.audioSender = null;
		}
	}
	async pollStats() {
		if (this.closed || !this.pc) return;
		try {
			const stats = await this.pc.getStats();
			let selectedPair = null;
			const localCandidates = /* @__PURE__ */ new Map();
			const remoteCandidates = /* @__PURE__ */ new Map();
			let packetsLost = null;
			let remoteVideoRes = null;
			stats.forEach((report) => {
				const r = report;
				if (r.type === "local-candidate" && typeof r.id === "string") localCandidates.set(r.id, r);
				else if (r.type === "remote-candidate" && typeof r.id === "string") remoteCandidates.set(r.id, r);
				else if (r.type === "candidate-pair" && (r.selected === true || r.state === "succeeded")) {
					if (!selectedPair || r.selected === true) selectedPair = r;
				} else if (r.type === "inbound-rtp") {
					if (typeof r.packetsLost === "number") packetsLost = (packetsLost ?? 0) + r.packetsLost;
					if (r.kind === "video" && typeof r.frameWidth === "number" && typeof r.frameHeight === "number" && r.frameWidth > 0) remoteVideoRes = `${r.frameWidth}×${r.frameHeight}`;
				}
			});
			const pair = selectedPair;
			const localCand = pair && typeof pair.localCandidateId === "string" ? localCandidates.get(pair.localCandidateId) : void 0;
			const remoteCand = pair && typeof pair.remoteCandidateId === "string" ? remoteCandidates.get(pair.remoteCandidateId) : void 0;
			const localType = typeof localCand?.candidateType === "string" ? localCand.candidateType : null;
			const remoteType = typeof remoteCand?.candidateType === "string" ? remoteCand.candidateType : null;
			const protocol = typeof localCand?.protocol === "string" ? localCand.protocol : null;
			const rttSec = pair && typeof pair.currentRoundTripTime === "number" ? pair.currentRoundTripTime : null;
			this.diagnostics = {
				...this.diagnostics,
				peerConnectionState: this.pc.connectionState,
				iceConnectionState: this.pc.iceConnectionState,
				iceGatheringState: this.pc.iceGatheringState,
				signalingState: this.pc.signalingState,
				dataChannelState: this.controlChannel?.readyState ?? "idle",
				localCandidateType: localType,
				remoteCandidateType: remoteType,
				transportProtocol: protocol,
				currentRttMs: rttSec !== null ? Math.round(rttSec * 1e3) : null,
				packetsLost,
				remoteVideoResolution: remoteVideoRes,
				usingRelay: localType === "relay" || remoteType === "relay",
				lastUpdatedAt: Date.now()
			};
			this.callbacks.onDiagnosticsChange(this.diagnostics);
		} catch {}
	}
	emitDiagnostics() {
		if (!this.pc) return;
		this.diagnostics = {
			...this.diagnostics,
			peerConnectionState: this.pc.connectionState,
			iceConnectionState: this.pc.iceConnectionState,
			iceGatheringState: this.pc.iceGatheringState,
			signalingState: this.pc.signalingState,
			dataChannelState: this.controlChannel?.readyState ?? "idle",
			lastUpdatedAt: Date.now()
		};
		this.callbacks.onDiagnosticsChange(this.diagnostics);
	}
	clearDisconnectTimer() {
		if (this.disconnectRestartTimer !== null) {
			window.clearTimeout(this.disconnectRestartTimer);
			this.disconnectRestartTimer = null;
		}
	}
	clearFailedRecoveryTimers() {
		if (this.failedRetryTimer !== null) {
			window.clearTimeout(this.failedRetryTimer);
			this.failedRetryTimer = null;
		}
		if (this.failedRecoveryTimer !== null) {
			window.clearTimeout(this.failedRecoveryTimer);
			this.failedRecoveryTimer = null;
		}
	}
	close() {
		this.closed = true;
		this.clearDisconnectTimer();
		this.clearFailedRecoveryTimers();
		if (this.statsTimer !== null) {
			window.clearInterval(this.statsTimer);
			this.statsTimer = null;
		}
		this.pendingIceCandidates = [];
		if (this.controlChannel) {
			try {
				this.controlChannel.close();
			} catch {}
			this.controlChannel = null;
		}
		if (this.pc) {
			try {
				this.pc.close();
			} catch {}
			this.pc = null;
		}
		if (this.remoteStream) {
			for (const t of this.remoteStream.getTracks()) try {
				t.stop();
			} catch {}
			this.remoteStream = null;
		}
		this.videoSender = null;
		this.audioSender = null;
	}
};
// src/pages/SessionPage.tsx
var UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function useSessionSubNav() {
	return [
		{
			label: "Connections",
			to: "/connections",
			active: false
		},
		{
			label: "Connection Requests",
			to: "/connections/requests",
			active: false
		},
		{
			label: "Session Lobby",
			to: "/session/preview",
			active: true
		}
	];
}
function formatSessionStatusLabel(status) {
	switch (status) {
		case "invitation_pending": return "Invite Pending";
		case "invitation_accepted": return "Getting Ready";
		case "ready": return "Getting Ready";
		case "connecting": return "Connecting...";
		case "connected": return "Connected";
		case "reconnecting": return "Reconnecting...";
		case "ended": return "Session Ended";
		case "failed": return "Connection Lost";
		case "expired": return "Invite Expired";
	}
}
function formatEndReason(reason) {
	switch (reason) {
		case "participant_left": return "Someone left the session.";
		case "invitation_declined": return "The invite was declined.";
		case "invitation_canceled": return "The invite was canceled.";
		case "invitation_expired": return "The invite expired before anyone joined.";
		case "session_timeout": return "This session reached its time limit and closed.";
		case "reconnect_timeout": return "Connection was lost and could not reconnect in time.";
		case "blocked": return "Session ended right away.";
		case "account_deleted": return "Session ended because an account is no longer active.";
		case "connection_failed": return "Could not establish a video connection.";
		default: return "Session closed cleanly.";
	}
}
function formatMediaPermissionLabel(kind, state, enabled) {
	if (state === "requesting") return {
		label: `Turning on...`,
		tone: "warning"
	};
	if (state === "denied") return {
		label: "Blocked",
		tone: "danger"
	};
	if (state === "unavailable") return {
		label: "Not found",
		tone: "danger"
	};
	if (enabled) return {
		label: kind === "Camera" ? "On" : "On",
		tone: "success"
	};
	return {
		label: kind === "Camera" ? "Off" : "Muted",
		tone: "neutral"
	};
}
function formatTransportStatus(sessionStatus, bothConsented, diag) {
	if (isTerminalSessionStatus(sessionStatus)) return {
		label: "Ended",
		tone: "neutral"
	};
	if (!bothConsented) return {
		label: "Waiting to join",
		tone: "neutral"
	};
	if (diag.peerConnectionState === "connected") return {
		label: "Live",
		tone: "success"
	};
	if (diag.peerConnectionState === "failed" || diag.iceConnectionState === "failed") return {
		label: "Connection failed",
		tone: "danger"
	};
	if (sessionStatus === "reconnecting" || diag.peerConnectionState === "disconnected" || diag.iceConnectionState === "disconnected") return {
		label: "Reconnecting...",
		tone: "warning"
	};
	if (diag.peerConnectionState === "connecting" || diag.peerConnectionState === "new") return {
		label: "Connecting...",
		tone: "warning"
	};
	return {
		label: "Ready",
		tone: "neutral"
	};
}
function toneTextClass(tone) {
	switch (tone) {
		case "success": return "text-success";
		case "warning": return "text-warning";
		case "danger": return "text-danger";
		default: return "text-ink";
	}
}
function computeSecondsLeft(expiresAt, nowMs) {
	const ts = new Date(expiresAt).getTime();
	if (Number.isNaN(ts)) return 0;
	return Math.max(0, Math.ceil((ts - nowMs) / 1e3));
}
function formatShortTimestamp(iso) {
	if (!iso) return "—";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleString(void 0, {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit"
	});
}
function SessionHubView() {
	const { apiFetch } = useAuth();
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { status: wsStatus, rttMs: wsRttMs, subscribe } = useSignaling();
	const subNav = useSessionSubNav();
	const [overview, setOverview] = (0, import_react.useState)(null);
	const [connections, setConnections] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)("");
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const [inviteTarget, setInviteTarget] = (0, import_react.useState)(null);
	const loadHub = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError("");
		try {
			const [sessRes, connRes] = await Promise.all([apiFetch("/api/sessions"), apiFetch("/api/connections")]);
			setOverview(sessRes);
			setConnections(connRes.connections);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to load real-time sessions.");
		} finally {
			setLoading(false);
		}
	}, [apiFetch]);
	(0, import_react.useEffect)(() => {
		loadHub();
	}, [loadHub]);
	(0, import_react.useEffect)(() => {
		return subscribe((event) => {
			if (event.type === "invitation:received" || event.type === "invitation:accepted" || event.type === "session:terminated") loadHub();
		});
	}, [subscribe, loadHub]);
	const hasTimedInvites = Boolean((overview?.incomingInvitations.length ?? 0) > 0 || (overview?.outgoingInvitations.length ?? 0) > 0);
	(0, import_react.useEffect)(() => {
		if (!hasTimedInvites) return;
		const timer = window.setInterval(() => setNowMs(Date.now()), 1e3);
		return () => window.clearInterval(timer);
	}, [hasTimedInvites]);
	const handleInviteAction = async (sessionId, action) => {
		setBusyId(`${sessionId}:${action}`);
		try {
			await apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/${action}`, { method: "POST" });
			if (action === "accept") {
				navigate(`/session/${sessionId}`);
				return;
			}
			pushToast({
				tone: "info",
				title: action === "reject" ? "Session invitation declined" : "Session invitation canceled"
			});
			await loadHub();
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Action failed",
				description: err instanceof Error ? err.message : "Please try again."
			});
			await loadHub();
		} finally {
			setBusyId(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-7",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Live Sessions",
				description: "Invite a connection into a private 1-on-1 room, or tap Random Match to talk live right away.",
				subNav,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						size: "sm",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
						onClick: () => navigate("/match"),
						children: "Random Match"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
						onClick: () => void loadHub(),
						children: "Refresh"
					})]
				})
			}),
			wsStatus !== "connected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "warning",
				title: "Connecting to live updates...",
				children: "Live invite notifications are currently reconnecting."
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not load sessions",
				children: error
			}) : null,
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-5",
				"aria-busy": "true",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-5 w-44" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-14 w-full" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-5 w-44" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-14 w-full" })]
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				overview?.activeSession ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Surface, {
					padding: "md",
					className: "border-2 border-shutter space-y-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
								displayName: overview.activeSession.peer.profile.displayName,
								avatarUrl: overview.activeSession.peer.profile.avatarUrl
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-mono text-shutter uppercase tracking-wide",
									children: ["Active Session · ", formatSessionStatusLabel(overview.activeSession.status)]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-display text-lg font-semibold text-ink truncate",
									children: [
										overview.activeSession.peer.profile.displayName,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-xs font-normal text-muted",
											children: ["@", overview.activeSession.peer.profile.username]
										})
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-4 h-4" }),
								onClick: () => navigate(`/session/${overview.activeSession.sessionId}`),
								children: "Open Session"
							})
						})]
					})
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-between gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-base font-semibold text-ink",
								children: [
									"Incoming Invitations (",
									overview?.incomingInvitations.length ?? 0,
									")"
								]
							})
						}), overview && overview.incomingInvitations.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: overview.incomingInvitations.map((inv) => {
								const secLeft = computeSecondsLeft(inv.expiresAt, nowMs);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-subtle border border-hairline p-3.5 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex items-start justify-between gap-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
													displayName: inv.otherProfile.displayName,
													avatarUrl: inv.otherProfile.avatarUrl
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-medium text-sm text-ink truncate",
														children: inv.otherProfile.displayName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs font-mono text-muted",
														children: [
															"@",
															inv.otherProfile.username,
															" · ",
															secLeft,
															"s left"
														]
													})]
												})]
											})
										}),
										inv.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm text-ink-secondary",
											children: [
												"“",
												inv.note,
												"”"
											]
										}) : null,
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												variant: "primary",
												loading: busyId === `${inv.sessionId}:accept`,
												disabled: Boolean(busyId) || secLeft === 0,
												icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
												onClick: () => void handleInviteAction(inv.sessionId, "accept"),
												children: "Accept"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												variant: "secondary",
												loading: busyId === `${inv.sessionId}:reject`,
												disabled: Boolean(busyId),
												icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
												onClick: () => void handleInviteAction(inv.sessionId, "reject"),
												children: "Decline"
											})]
										})
									]
								}, inv.invitationId);
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "No incoming real-time session invitations right now."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-between gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-base font-semibold text-ink",
								children: [
									"Outgoing Invitations (",
									overview?.outgoingInvitations.length ?? 0,
									")"
								]
							})
						}), overview && overview.outgoingInvitations.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: overview.outgoingInvitations.map((inv) => {
								const secLeft = computeSecondsLeft(inv.expiresAt, nowMs);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl bg-subtle border border-hairline p-3.5 space-y-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
												displayName: inv.otherProfile.displayName,
												avatarUrl: inv.otherProfile.avatarUrl
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-medium text-sm text-ink truncate",
													children: inv.otherProfile.displayName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs font-mono text-muted",
													children: [
														"@",
														inv.otherProfile.username,
														" · ",
														secLeft,
														"s remaining"
													]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												variant: "secondary",
												onClick: () => navigate(`/session/${inv.sessionId}`),
												children: "Open"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												size: "sm",
												variant: "ghost",
												loading: busyId === `${inv.sessionId}:cancel`,
												disabled: Boolean(busyId),
												onClick: () => void handleInviteAction(inv.sessionId, "cancel"),
												children: "Cancel"
											})]
										})]
									})
								}, inv.invitationId);
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "No outgoing session invitations waiting for response."
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-4",
					"aria-labelledby": "start-session-heading",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "start-session-heading",
							className: "font-display text-lg font-semibold text-ink",
							children: "Start a Real-Time Session"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted",
							children: "Mutual connections only"
						})]
					}), connections.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
							className: "w-5 h-5",
							"aria-hidden": "true"
						}),
						title: "Connect with someone or try Random Match",
						description: "Invite any mutual connection to a live photobooth room, or tap Random Match to meet and talk with someone online right away.",
						action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
							onClick: () => navigate("/match"),
							children: "Random Match"
						}),
						secondaryAction: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => navigate("/discover"),
							children: "Explore Discover"
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-4",
						children: connections.map((conn) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
							padding: "md",
							className: "flex items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
									displayName: conn.profile.displayName,
									avatarUrl: conn.profile.avatarUrl
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-display text-sm font-semibold text-ink truncate",
										children: conn.profile.displayName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-mono text-muted truncate",
										children: ["@", conn.profile.username]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-3.5 h-3.5" }),
								onClick: () => setInviteTarget({
									username: conn.profile.username,
									displayName: conn.profile.displayName
								}),
								children: "Invite"
							})]
						}, conn.connectionId))
					})]
				}),
				overview && overview.recentHistory.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					"aria-labelledby": "history-heading",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "history-heading",
						className: "font-display text-base font-semibold text-ink",
						children: "Recent Session History"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Surface, {
						padding: "md",
						className: "divide-y divide-hairline",
						children: overview.recentHistory.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-medium text-ink",
									children: [
										item.otherProfile.displayName,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-xs text-muted",
											children: ["@", item.otherProfile.username]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted",
									children: [
										formatSessionStatusLabel(item.status),
										" · ",
										formatEndReason(item.endReason)
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-mono text-muted",
								children: formatShortTimestamp(item.endedAt ?? item.createdAt)
							})]
						}, item.sessionId))
					})]
				}) : null
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SessionInviteModal, {
				open: Boolean(inviteTarget),
				targetUsername: inviteTarget?.username ?? null,
				targetDisplayName: inviteTarget?.displayName ?? "",
				onClose: () => setInviteTarget(null)
			})
		]
	});
}
function ActiveSessionRoomView({ sessionId }) {
	const { apiFetch, accountBundle } = useAuth();
	const { route, navigate } = useRouter();
	const { pushToast } = useToast();
	const { isDarkroom, toggleTheme } = useTheme();
	const { status: wsStatus, rttMs: wsRttMs, send: sendSignal, setActiveSession, subscribe, reconnect: reconnectWs } = useSignaling();
	const subNav = useSessionSubNav();
	const [session, setSession] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [loadError, setLoadError] = (0, import_react.useState)("");
	const [actionBusy, setActionBusy] = (0, import_react.useState)(null);
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const [peerReconnectingNotice, setPeerReconnectingNotice] = (0, import_react.useState)(null);
	const [mirrorLocalPreview, setMirrorLocalPreview] = (0, import_react.useState)(true);
	const [showFramingGuide, setShowFramingGuide] = (0, import_react.useState)(true);
	const [dualSplit, setDualSplit] = (0, import_react.useState)("auto");
	const [shutterFlash, setShutterFlash] = (0, import_react.useState)(false);
	const [selectedFilterId, setSelectedFilterId] = (0, import_react.useState)(DEFAULT_BOOTH_FILTER_ID);
	const [filterIntensity, setFilterIntensity] = (0, import_react.useState)(85);
	const [selectedEffectId, setSelectedEffectId] = (0, import_react.useState)(DEFAULT_CAMERA_EFFECT_ID);
	const [chatOpen, setChatOpen] = (0, import_react.useState)(false);
	const [lastSeenChatCount, setLastSeenChatCount] = (0, import_react.useState)(0);
	const [reviewDismissed, setReviewDismissed] = (0, import_react.useState)(false);
	const [captureNotice, setCaptureNotice] = (0, import_react.useState)(null);
	const filterSelectionRef = (0, import_react.useRef)({
		id: selectedFilterId,
		intensity: filterIntensity
	});
	filterSelectionRef.current = {
		id: selectedFilterId,
		intensity: filterIntensity
	};
	const selectedEffectIdRef = (0, import_react.useRef)(selectedEffectId);
	selectedEffectIdRef.current = selectedEffectId;
	const mediaControllerRef = (0, import_react.useRef)(null);
	if (!mediaControllerRef.current) mediaControllerRef.current = new LocalMediaController();
	const cameraManagerRef = (0, import_react.useRef)(null);
	if (!cameraManagerRef.current) cameraManagerRef.current = new CameraDeviceManager(mediaControllerRef.current);
	const [mediaSnap, setMediaSnap] = (0, import_react.useState)(() => mediaControllerRef.current.getSnapshot());
	const [cameraSnap, setCameraSnap] = (0, import_react.useState)(() => cameraManagerRef.current.getSnapshot());
	const photoRegistryRef = (0, import_react.useRef)(null);
	if (!photoRegistryRef.current) photoRegistryRef.current = new PhotoResourceRegistry();
	const photoCaptureRef = (0, import_react.useRef)(null);
	if (!photoCaptureRef.current) photoCaptureRef.current = new PhotoCaptureService(photoRegistryRef.current);
	const photoCompositionRef = (0, import_react.useRef)(null);
	if (!photoCompositionRef.current) photoCompositionRef.current = new PhotoCompositionService(photoRegistryRef.current);
	const webrtcRef = (0, import_react.useRef)(null);
	const webrtcInitCountRef = (0, import_react.useRef)(0);
	const pendingSignalsRef = (0, import_react.useRef)([]);
	const [iceConfig, setIceConfig] = (0, import_react.useState)(null);
	const iceConfigRef = (0, import_react.useRef)(null);
	iceConfigRef.current = iceConfig;
	const [diagnostics, setDiagnostics] = (0, import_react.useState)(() => createInitialDiagnostics(null));
	const diagnosticsRef = (0, import_react.useRef)(diagnostics);
	diagnosticsRef.current = diagnostics;
	const peerNeedsRenegotiationRef = (0, import_react.useRef)(false);
	const [showDiagnostics, setShowDiagnostics] = (0, import_react.useState)(false);
	const [remoteStream, setRemoteStream] = (0, import_react.useState)(null);
	const [remoteVideoReady, setRemoteVideoReady] = (0, import_react.useState)(false);
	const [remoteAudioBlocked, setRemoteAudioBlocked] = (0, import_react.useState)(false);
	const [peerCameraHint, setPeerCameraHint] = (0, import_react.useState)(null);
	const localVideoRef = (0, import_react.useRef)(null);
	const remoteVideoRef = (0, import_react.useRef)(null);
	const remoteAudioRef = (0, import_react.useRef)(null);
	const mirrorLocalRef = (0, import_react.useRef)(mirrorLocalPreview);
	mirrorLocalRef.current = mirrorLocalPreview;
	const captureCoordinatorRef = (0, import_react.useRef)(null);
	const captureCoordinatorSessionIdRef = (0, import_react.useRef)(null);
	const [captureSnap, setCaptureSnap] = (0, import_react.useState)(null);
	const [blockModalOpen, setBlockModalOpen] = (0, import_react.useState)(false);
	const [reportModalOpen, setReportModalOpen] = (0, import_react.useState)(false);
	const [chatMessages, setChatMessages] = (0, import_react.useState)([]);
	const sessionRef = (0, import_react.useRef)(null);
	sessionRef.current = session;
	const cleanupHardwareAndTransport = (0, import_react.useCallback)(() => {
		captureCoordinatorRef.current?.handleSessionTerminated();
		photoRegistryRef.current?.revokeAll();
		const snap = mediaControllerRef.current?.stopAllTracks();
		if (snap) setMediaSnap(snap);
		if (cameraManagerRef.current) setCameraSnap(cameraManagerRef.current.getSnapshot());
		pendingSignalsRef.current = [];
		if (webrtcRef.current) {
			webrtcRef.current.close();
			webrtcRef.current = null;
		}
		setRemoteStream(null);
		setRemoteVideoReady(false);
		setPeerCameraHint(null);
		setDiagnostics((prev) => ({
			...prev,
			peerConnectionState: "closed",
			iceConnectionState: "closed",
			dataChannelState: "closed"
		}));
	}, []);
	const loadSession = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setLoadError("");
		try {
			const res = await apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}`);
			setSession(res.session);
			setPeerCameraHint(null);
			if (isTerminalSessionStatus(res.session.status)) cleanupHardwareAndTransport();
			else if (!iceConfigRef.current) apiFetch(`/api/sessions/${encodeURIComponent(res.session.sessionId)}/ice-config`).then((cfg) => {
				iceConfigRef.current = cfg;
				setIceConfig(cfg);
			}).catch(() => {});
		} catch (err) {
			setLoadError(err instanceof Error ? err.message : "Unable to load session.");
		} finally {
			setLoading(false);
		}
	}, [
		apiFetch,
		sessionId,
		cleanupHardwareAndTransport
	]);
	(0, import_react.useEffect)(() => {
		setChatMessages([]);
		setLastSeenChatCount(0);
		setChatOpen(false);
		setReviewDismissed(false);
		loadSession();
	}, [loadSession]);
	(0, import_react.useEffect)(() => {
		if (chatOpen) setLastSeenChatCount(chatMessages.length);
	}, [chatOpen, chatMessages.length]);
	(0, import_react.useEffect)(() => {
		if (captureSnap?.state === "reviewing") setReviewDismissed(false);
	}, [captureSnap?.state, captureSnap?.sequenceId]);
	const activeRoomSessionId = session && !isTerminalSessionStatus(session.status) ? session.sessionId : null;
	(0, import_react.useEffect)(() => {
		if (!activeRoomSessionId) {
			setActiveSession(null);
			return;
		}
		setActiveSession(activeRoomSessionId);
		return () => {
			setActiveSession(null);
		};
	}, [activeRoomSessionId, setActiveSession]);
	(0, import_react.useEffect)(() => {
		const handlePageHide = () => {
			const current = sessionRef.current;
			cleanupHardwareAndTransport();
			if (current && !isTerminalSessionStatus(current.status)) {
				const user = auth.currentUser;
				if (user) user.getIdToken().then((token) => {
					try {
						fetch(resolveApiUrl(`/api/sessions/${encodeURIComponent(current.sessionId)}/terminate`), {
							method: "POST",
							keepalive: true,
							headers: {
								"Content-Type": "application/json",
								Authorization: `Bearer ${token}`
							},
							body: JSON.stringify({ reason: "participant_left" })
						});
					} catch {}
				});
			}
		};
		window.addEventListener("pagehide", handlePageHide);
		return () => {
			window.removeEventListener("pagehide", handlePageHide);
			cleanupHardwareAndTransport();
			cameraManagerRef.current?.stopDeviceMonitoring();
		};
	}, [cleanupHardwareAndTransport]);
	(0, import_react.useEffect)(() => {
		const mgr = cameraManagerRef.current;
		if (!mgr) return;
		mgr.startDeviceMonitoring();
		const unsub = mgr.subscribe((snap) => {
			setCameraSnap(snap);
			setMediaSnap(snap.media);
		});
		mgr.setOnActiveCameraRemoved(() => {
			webrtcRef.current?.setVideoTrack(null, null);
			captureCoordinatorRef.current?.handleLocalCameraLost();
			if (sessionRef.current?.me.mediaConsentGranted) apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/media-consent`, {
				method: "PATCH",
				body: JSON.stringify({ cameraEnabled: false })
			}).catch(() => {});
		});
		return () => {
			unsub();
			mgr.setOnActiveCameraRemoved(null);
		};
	}, [apiFetch, sessionId]);
	const coordinatorSessionId = session?.sessionId ?? null;
	const coordinatorLocalUserId = session?.me.userId ?? null;
	(0, import_react.useEffect)(() => {
		if (!coordinatorSessionId || !coordinatorLocalUserId) return;
		let coordinator = captureCoordinatorRef.current;
		if (!coordinator || captureCoordinatorSessionIdRef.current !== coordinatorSessionId) {
			coordinator = new SyncCaptureCoordinator({
				mode: "dual",
				sessionId: coordinatorSessionId,
				localUserId: coordinatorLocalUserId,
				sendChannelMessage: (raw) => webrtcRef.current?.sendDataChannelMessage(raw) ?? false,
				captureShot: async () => {
					const captureSvc = photoCaptureRef.current;
					const controller = mediaControllerRef.current;
					if (!captureSvc || !controller) return {
						ok: false,
						localFrame: null,
						error: "Capture service unavailable."
					};
					const localRes = await captureSvc.captureFromVideo({
						video: localVideoRef.current,
						source: "local",
						mirrored: mirrorLocalRef.current,
						permissionGranted: controller.getSnapshot().cameraPermission === "granted",
						boothFilter: filterSelectionRef.current,
						cameraEffectId: selectedEffectIdRef.current
					});
					if (!localRes.ok) return {
						ok: false,
						localFrame: null,
						error: localRes.error
					};
					let remotePreviewFrame = null;
					if (remoteVideoRef.current && remoteVideoRef.current.readyState >= 2) {
						const remoteRes = await captureSvc.captureFromVideo({
							video: remoteVideoRef.current,
							source: "remote_stream",
							mirrored: false,
							boothFilter: filterSelectionRef.current,
							cameraEffectId: selectedEffectIdRef.current
						});
						if (remoteRes.ok) remotePreviewFrame = remoteRes.frame;
					}
					return {
						ok: true,
						localFrame: localRes.frame,
						remotePreviewFrame
					};
				},
				onRevokeFrame: (frame) => {
					photoRegistryRef.current?.revoke(frame.objectUrl);
				},
				onShutterFlash: () => {
					setShutterFlash(true);
					window.setTimeout(() => setShutterFlash(false), 180);
				}
			});
			captureCoordinatorRef.current = coordinator;
			captureCoordinatorSessionIdRef.current = coordinatorSessionId;
		}
		coordinator.setLocalCameraAvailable(mediaControllerRef.current?.getSnapshot().cameraEnabled ?? false);
		if (webrtcRef.current?.getDataChannelState() === "open") coordinator.setDataChannelOpen(true);
		setCaptureSnap(coordinator.getSnapshot());
		const unsub = coordinator.subscribe((snap) => {
			setCaptureSnap(snap);
		});
		return () => {
			unsub();
		};
	}, [coordinatorSessionId, coordinatorLocalUserId]);
	(0, import_react.useEffect)(() => {
		if (session?.status !== "invitation_pending") return;
		const timer = window.setInterval(() => {
			setNowMs(Date.now());
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [session?.status]);
	(0, import_react.useEffect)(() => {
		return subscribe((event) => {
			if (event.type === "session:state" && event.session.sessionId === sessionId) {
				setSession(event.session);
				setPeerCameraHint(null);
				if (event.session.status === "connected" || event.session.status === "connecting") setPeerReconnectingNotice(null);
				if (event.session.peer.joinStatus !== "joined") peerNeedsRenegotiationRef.current = true;
				else if (peerNeedsRenegotiationRef.current && !isTerminalSessionStatus(event.session.status) && event.session.bothConsented && webrtcRef.current && diagnosticsRef.current.peerConnectionState === "new") {
					peerNeedsRenegotiationRef.current = false;
					webrtcRef.current.triggerIceRestart();
				}
				if (isTerminalSessionStatus(event.session.status)) {
					peerNeedsRenegotiationRef.current = false;
					cleanupHardwareAndTransport();
				}
			} else if (event.type === "peer:offline" && event.sessionId === sessionId) peerNeedsRenegotiationRef.current = true;
			else if (event.type === "session:terminated" && event.sessionId === sessionId) {
				cleanupHardwareAndTransport();
				setPeerReconnectingNotice(null);
				setSession((prev) => prev ? {
					...prev,
					status: event.status,
					endReason: event.reason,
					endedAt: (/* @__PURE__ */ new Date()).toISOString()
				} : prev);
				pushToast({
					tone: event.reason === "blocked" ? "error" : "info",
					title: event.reason === "blocked" ? "Session terminated" : `Session ${event.status}`,
					description: formatEndReason(event.reason)
				});
			} else if (event.type === "peer:reconnecting" && event.sessionId === sessionId) {
				captureCoordinatorRef.current?.handlePeerDisconnect("Your partner lost signaling connectivity. Active capture sequences were safely aborted.");
				setPeerReconnectingNotice(`Your peer lost signaling connectivity. Waiting up to ${Math.round(event.graceMs / 1e3)} seconds for reconnection...`);
			} else if (event.type === "webrtc:offer" && event.sessionId === sessionId) {
				if (webrtcRef.current) webrtcRef.current.handleRemoteDescription(event.sdp);
				else pendingSignalsRef.current.push({
					type: "webrtc:offer",
					sdp: event.sdp
				});
			} else if (event.type === "webrtc:answer" && event.sessionId === sessionId) {
				if (webrtcRef.current) webrtcRef.current.handleRemoteDescription(event.sdp);
				else pendingSignalsRef.current.push({
					type: "webrtc:answer",
					sdp: event.sdp
				});
			} else if (event.type === "webrtc:ice_candidate" && event.sessionId === sessionId) {
				if (webrtcRef.current) webrtcRef.current.handleRemoteIceCandidate(event.candidate);
				else pendingSignalsRef.current.push({
					type: "webrtc:ice_candidate",
					candidate: event.candidate
				});
			} else if (event.type === "webrtc:ice_restart" && event.sessionId === sessionId) {
				if (webrtcRef.current) webrtcRef.current.handlePeerIceRestartRequest();
				else pendingSignalsRef.current.push({ type: "webrtc:ice_restart" });
			} else if (event.type === "session:chat" && event.sessionId === sessionId) setChatMessages((prev) => {
				if (prev.some((m) => m.messageId === event.messageId || event.clientMessageId && m.clientMessageId === event.clientMessageId)) return prev;
				return [...prev, {
					messageId: event.messageId,
					clientMessageId: event.clientMessageId,
					fromUserId: event.fromUserId,
					text: event.text,
					createdAt: event.createdAt
				}];
			});
			else if (event.type === "error" && (!event.sessionId || event.sessionId === sessionId)) pushToast({
				tone: "error",
				title: "Signaling notice",
				description: event.error
			});
		});
	}, [
		subscribe,
		sessionId,
		cleanupHardwareAndTransport,
		pushToast
	]);
	const hasReviewableShots = Boolean(captureSnap && captureSnap.shots.length > 0 && (captureSnap.state === "reviewing" || captureSnap.state === "completed"));
	const showReviewView = hasReviewableShots && !reviewDismissed;
	(0, import_react.useEffect)(() => {
		if (showReviewView) return;
		const el = localVideoRef.current;
		if (!el) return;
		const stream = mediaSnap.cameraEnabled ? mediaControllerRef.current?.getVideoStream() : null;
		if (el.srcObject !== stream) el.srcObject = stream;
		if (stream) el.play().catch(() => {});
	}, [
		showReviewView,
		mediaSnap.cameraEnabled,
		mediaSnap.activeVideoTrackCount,
		mediaSnap.activeVideoDeviceId,
		session?.status
	]);
	const liveRemoteVideoTracks = remoteStream ? remoteStream.getVideoTracks().filter((t) => t.readyState === "live") : [];
	const remoteVideoTrackCount = liveRemoteVideoTracks.length;
	const hasUnmutedRemoteVideo = liveRemoteVideoTracks.some((t) => !t.muted);
	const remoteAudioTrackCount = remoteStream ? remoteStream.getAudioTracks().filter((t) => t.readyState === "live").length : 0;
	const peerCameraOn = peerCameraHint !== null ? peerCameraHint : Boolean(session?.peer.cameraEnabled) || hasUnmutedRemoteVideo;
	const remoteVideoActive = peerCameraOn && remoteVideoTrackCount > 0;
	(0, import_react.useEffect)(() => {
		captureCoordinatorRef.current?.setLocalCameraAvailable(mediaSnap.cameraEnabled);
	}, [mediaSnap.cameraEnabled]);
	(0, import_react.useEffect)(() => {
		captureCoordinatorRef.current?.setRemoteCameraAvailable(remoteVideoActive);
	}, [remoteVideoActive]);
	(0, import_react.useEffect)(() => {
		if (!remoteVideoActive) setRemoteVideoReady(false);
		if (!showReviewView) {
			const videoEl = remoteVideoRef.current;
			if (videoEl) {
				if (remoteVideoActive && remoteStream) {
					if (videoEl.srcObject !== remoteStream) videoEl.srcObject = remoteStream;
					if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) setRemoteVideoReady(true);
					videoEl.play().then(() => {
						if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) setRemoteVideoReady(true);
					}).catch(() => {
						setRemoteAudioBlocked(true);
					});
				} else videoEl.srcObject = null;
			}
		}
		const audioEl = remoteAudioRef.current;
		if (audioEl) {
			if (remoteAudioTrackCount > 0 && remoteStream) {
				if (audioEl.srcObject !== remoteStream) audioEl.srcObject = remoteStream;
				audioEl.play().catch(() => {
					setRemoteAudioBlocked(true);
				});
			} else audioEl.srcObject = null;
		}
	}, [
		showReviewView,
		remoteStream,
		remoteVideoActive,
		hasUnmutedRemoteVideo,
		remoteAudioTrackCount
	]);
	const canNegotiateTransport = Boolean(session && !isTerminalSessionStatus(session.status) && session.bothConsented && session.bothReadyForTransport && (session.status === "ready" || session.status === "connecting" || session.status === "connected" || session.status === "reconnecting"));
	(0, import_react.useEffect)(() => {
		if (!canNegotiateTransport || !session) return;
		if (webrtcRef.current) return;
		let cancelled = false;
		const startPeerConnection = async () => {
			try {
				const fetchedIce = iceConfigRef.current ?? await apiFetch(`/api/sessions/${encodeURIComponent(session.sessionId)}/ice-config`);
				if (cancelled) return;
				iceConfigRef.current = fetchedIce;
				setIceConfig(fetchedIce);
				webrtcInitCountRef.current += 1;
				const manager = new WebRTCPeerManager({
					sessionId: session.sessionId,
					localUserId: session.me.userId,
					remoteUserId: session.peer.userId,
					iceConfig: fetchedIce,
					callbacks: {
						sendSignal: (payload) => {
							sendSignal(payload);
						},
						onRemoteStream: (stream) => {
							setRemoteStream(stream);
						},
						onDiagnosticsChange: (nextDiag) => {
							setDiagnostics(nextDiag);
						},
						onConnectionStateReport: (state) => {
							sendSignal({
								type: "webrtc:connection_state",
								sessionId: session.sessionId,
								state
							});
						},
						onDataChannelMessage: (raw) => {
							try {
								const parsed = JSON.parse(raw);
								if (parsed?.type === "duet:media_state") {
									if (typeof parsed.cameraEnabled === "boolean") {
										setPeerCameraHint(parsed.cameraEnabled);
										if (!parsed.cameraEnabled) setRemoteVideoReady(false);
									}
									return;
								}
							} catch {}
							captureCoordinatorRef.current?.handleInboundMessage(raw);
						},
						onDataChannelStateChange: (dcState) => {
							captureCoordinatorRef.current?.setDataChannelOpen(dcState === "open");
							if (dcState === "open") {
								const snap = mediaControllerRef.current?.getSnapshot();
								if (snap) webrtcRef.current?.sendDataChannelMessage(JSON.stringify({
									type: "duet:media_state",
									cameraEnabled: snap.cameraEnabled,
									micEnabled: snap.micEnabled
								}));
							}
						}
					}
				});
				webrtcRef.current = manager;
				manager.start();
				const queued = pendingSignalsRef.current.splice(0);
				for (const sig of queued) if (sig.type === "webrtc:offer" || sig.type === "webrtc:answer") await manager.handleRemoteDescription(sig.sdp);
				else if (sig.type === "webrtc:ice_candidate") await manager.handleRemoteIceCandidate(sig.candidate);
				else if (sig.type === "webrtc:ice_restart") manager.handlePeerIceRestartRequest();
				const videoTrack = mediaControllerRef.current?.getVideoTrack();
				const videoStream = mediaControllerRef.current?.getVideoStream();
				if (videoTrack && videoStream) await manager.setVideoTrack(videoTrack, videoStream);
				const audioTrack = mediaControllerRef.current?.getAudioTrack();
				const audioStream = mediaControllerRef.current?.getAudioStream();
				if (audioTrack && audioStream) await manager.setAudioTrack(audioTrack, audioStream);
			} catch (err) {
				if (!cancelled) pushToast({
					tone: "error",
					title: "Connection setup failed",
					description: err instanceof Error ? err.message : "Unable to start the live connection right now."
				});
			}
		};
		startPeerConnection();
		return () => {
			cancelled = true;
		};
	}, [
		canNegotiateTransport,
		session?.sessionId,
		session?.me.userId,
		session?.peer.userId,
		apiFetch,
		sendSignal,
		pushToast
	]);
	const preferredResolution = (0, import_react.useMemo)(() => {
		const val = accountBundle?.privacy.defaultCameraResolution;
		if (val === "480p" || val === "1080p") return val;
		return "720p";
	}, [accountBundle?.privacy.defaultCameraResolution]);
	const syncConsentWithServer = async (patch) => {
		if (!session || isTerminalSessionStatus(session.status)) return;
		const res = await apiFetch(`/api/sessions/${encodeURIComponent(session.sessionId)}/media-consent`, {
			method: "PATCH",
			body: JSON.stringify(patch)
		});
		setSession(res.session);
	};
	const handleToggleCamera = async () => {
		if (!cameraManagerRef.current || !session) return;
		setActionBusy("camera");
		try {
			if (mediaSnap.cameraEnabled) {
				const nextCamSnap = cameraManagerRef.current.disableCamera();
				setCameraSnap(nextCamSnap);
				setMediaSnap(nextCamSnap.media);
				await webrtcRef.current?.setVideoTrack(null, null);
				webrtcRef.current?.sendDataChannelMessage(JSON.stringify({
					type: "duet:media_state",
					cameraEnabled: false,
					micEnabled: nextCamSnap.media.micEnabled
				}));
				if (session.me.mediaConsentGranted) syncConsentWithServer({ cameraEnabled: false }).catch(() => {});
			} else {
				const result = await cameraManagerRef.current.enableCamera(preferredResolution);
				setCameraSnap(result.snapshot);
				setMediaSnap(result.snapshot.media);
				if (result.ok && result.track) {
					const stream = result.stream;
					await webrtcRef.current?.setVideoTrack(result.track, stream);
					webrtcRef.current?.sendDataChannelMessage(JSON.stringify({
						type: "duet:media_state",
						cameraEnabled: true,
						micEnabled: result.snapshot.media.micEnabled
					}));
					if (session.me.mediaConsentGranted) syncConsentWithServer({ cameraEnabled: true }).catch(() => {});
				}
			}
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Camera update failed",
				description: err instanceof Error ? err.message : "Unable to update camera state."
			});
		} finally {
			setActionBusy(null);
		}
	};
	const handleSwitchCamera = async (nextDeviceId) => {
		if (!cameraManagerRef.current || !session) return;
		setActionBusy("camera");
		try {
			const result = await cameraManagerRef.current.switchCamera(nextDeviceId, preferredResolution);
			setCameraSnap(result.snapshot);
			setMediaSnap(result.snapshot.media);
			if (result.ok && result.track) {
				const stream = result.stream;
				await webrtcRef.current?.setVideoTrack(result.track, stream);
			}
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Camera switch failed",
				description: err instanceof Error ? err.message : "Unable to switch camera device."
			});
		} finally {
			setActionBusy(null);
		}
	};
	const handleToggleMic = async () => {
		if (!mediaControllerRef.current || !session) return;
		setActionBusy("mic");
		try {
			if (mediaSnap.micEnabled) {
				const nextSnap = mediaControllerRef.current.disableMicrophone();
				setMediaSnap(nextSnap);
				await webrtcRef.current?.setAudioTrack(null, null);
				webrtcRef.current?.sendDataChannelMessage(JSON.stringify({
					type: "duet:media_state",
					cameraEnabled: nextSnap.cameraEnabled,
					micEnabled: false
				}));
				if (session.me.mediaConsentGranted) syncConsentWithServer({ micEnabled: false }).catch(() => {});
			} else {
				const result = await mediaControllerRef.current.enableMicrophone();
				setMediaSnap(result.snapshot);
				if (result.ok && result.track) {
					const stream = mediaControllerRef.current.getAudioStream();
					await webrtcRef.current?.setAudioTrack(result.track, stream);
					webrtcRef.current?.sendDataChannelMessage(JSON.stringify({
						type: "duet:media_state",
						cameraEnabled: result.snapshot.cameraEnabled,
						micEnabled: true
					}));
					if (session.me.mediaConsentGranted) syncConsentWithServer({ micEnabled: true }).catch(() => {});
				}
			}
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Microphone update failed",
				description: err instanceof Error ? err.message : "Unable to update microphone state."
			});
		} finally {
			setActionBusy(null);
		}
	};
	const handleGrantConsentAndConnect = async () => {
		if (!session) return;
		setActionBusy("consent");
		try {
			await syncConsentWithServer({
				mediaConsentGranted: true,
				readyForTransport: true,
				cameraEnabled: mediaSnap.cameraEnabled,
				micEnabled: mediaSnap.micEnabled
			});
			pushToast({
				tone: "success",
				title: "Joined photobooth",
				description: session.peer.mediaConsentGranted ? "Both ready — connecting your live room now." : `Waiting for ${session.peer.profile.displayName} to join.`
			});
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not grant consent",
				description: err instanceof Error ? err.message : "Please try again."
			});
		} finally {
			setActionBusy(null);
		}
	};
	const handleAcceptInvite = async () => {
		if (!session) return;
		setActionBusy("accept");
		try {
			const res = await apiFetch(`/api/sessions/${encodeURIComponent(session.sessionId)}/accept`, { method: "POST" });
			setSession(res.session);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not accept invitation",
				description: err instanceof Error ? err.message : "Invitation may have expired."
			});
			await loadSession();
		} finally {
			setActionBusy(null);
		}
	};
	const handleDeclineOrCancel = async (action) => {
		if (!session) return;
		setActionBusy(action);
		cleanupHardwareAndTransport();
		try {
			const res = await apiFetch(`/api/sessions/${encodeURIComponent(session.sessionId)}/${action}`, { method: "POST" });
			setSession(res.session);
		} catch (err) {
			pushToast({
				tone: "error",
				title: "Could not update invitation",
				description: err instanceof Error ? err.message : "Please try again."
			});
			await loadSession();
		} finally {
			setActionBusy(null);
		}
	};
	const handleLeaveSession = async () => {
		if (!session) return;
		setActionBusy("leave");
		cleanupHardwareAndTransport();
		sendSignal({
			type: "session:leave",
			sessionId: session.sessionId
		});
		try {
			const res = await apiFetch(`/api/sessions/${encodeURIComponent(session.sessionId)}/terminate`, {
				method: "POST",
				body: JSON.stringify({ reason: "participant_left" })
			});
			setSession(res.session);
			pushToast({
				tone: "info",
				title: "Left session",
				description: "Camera and microphone tracks were stopped immediately."
			});
		} catch {
			await loadSession();
		} finally {
			setActionBusy(null);
		}
	};
	const handleSendChatMessage = (0, import_react.useCallback)((rawText) => {
		if (!session || isTerminalSessionStatus(session.status)) return;
		const checked = validateSessionChatMessage(rawText);
		if (!checked.valid) {
			pushToast({
				tone: "error",
				title: "Message not sent",
				description: checked.error ?? "Enter a valid message."
			});
			return;
		}
		const clientMessageId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		if (!sendSignal({
			type: "session:chat",
			sessionId: session.sessionId,
			text: checked.value,
			clientMessageId
		})) pushToast({
			tone: "error",
			title: "Chat reconnecting",
			description: "Wait a moment for live chat to reconnect and try again."
		});
	}, [
		session,
		sendSignal,
		pushToast
	]);
	const handleNextMatch = async () => {
		if (!session) {
			navigate("/match?autostart=1");
			return;
		}
		setActionBusy("next");
		cleanupHardwareAndTransport();
		if (!isTerminalSessionStatus(session.status)) {
			sendSignal({
				type: "session:leave",
				sessionId: session.sessionId
			});
			try {
				await apiFetch(`/api/sessions/${encodeURIComponent(session.sessionId)}/terminate`, {
					method: "POST",
					body: JSON.stringify({ reason: "participant_left" })
				});
			} catch {}
		}
		setActionBusy(null);
		navigate("/match?autostart=1");
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		"aria-busy": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-12 w-72" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-4 gap-3",
				children: Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-20 w-full rounded-xl" }, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, { className: "h-80 w-full rounded-2xl" })
		]
	});
	if (loadError || !session) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				kicker: "Real-Time Session",
				title: "Session Unavailable",
				description: "This session could not be loaded or you do not have access to it.",
				subNav
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Unable to open session",
				children: loadError || "Session not found."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "primary",
					onClick: () => navigate("/session/preview"),
					children: "Return to Session Lobby"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => navigate("/connections"),
					children: "My Connections"
				})]
			})
		]
	});
	const cameraStatus = formatMediaPermissionLabel("Camera", mediaSnap.cameraPermission, mediaSnap.cameraEnabled);
	const micStatus = formatMediaPermissionLabel("Microphone", mediaSnap.micPermission, mediaSnap.micEnabled);
	const transportStatus = formatTransportStatus(session.status, session.bothConsented, diagnostics);
	const sessionTone = session.status === "connected" ? "success" : session.status === "reconnecting" || session.status === "connecting" ? "warning" : session.status === "failed" ? "danger" : "neutral";
	const isTerminal = isTerminalSessionStatus(session.status);
	const isRandomMatch = route.searchParams.get("randomMatch") === "1" || session.invitationNote === "Random Match";
	const inviteSecondsLeft = computeSecondsLeft(session.invitationExpiresAt, nowMs);
	const isLiveBoothStage = !isTerminal && (session.status === "connecting" || session.status === "connected" || session.status === "reconnecting" || session.status === "ready" && session.bothConsented);
	const unreadChatCount = chatOpen ? 0 : countUnreadChatMessages(chatMessages, session.me.userId, lastSeenChatCount);
	if (isLiveBoothStage) {
		const liveFilterCss = buildBoothFilterCss(selectedFilterId, filterIntensity);
		const activeFilter = getBoothFilter(selectedFilterId);
		const activeEffect = getCameraEffect(selectedEffectId);
		const isCapturingNow = captureSnap?.state === "countdown" || captureSnap?.state === "capturing" || captureSnap?.state === "retaking";
		const dataChannelOpen = diagnostics.dataChannelState === "open";
		const workspaceStatusText = (() => {
			if (peerReconnectingNotice) return "Reconnecting...";
			if (isCapturingNow && captureSnap && captureSnap.activeShotIndex !== null) return `Photo ${captureSnap.activeShotIndex + 1} of ${captureSnap.shotCount}`;
			if (showReviewView) return "Your photo is ready!";
			if (diagnostics.peerConnectionState === "connected" && dataChannelOpen) return "Connected";
			return transportStatus.label;
		})();
		const handleDualTakePhoto = () => {
			const coord = captureCoordinatorRef.current;
			if (!coord || !captureSnap) return;
			setCaptureNotice(null);
			setReviewDismissed(false);
			const res = coord.prepareSequence({
				layoutId: captureSnap.layoutId,
				countdownSeconds: captureSnap.countdownSeconds
			});
			if (!res.ok) setCaptureNotice(res.error ?? "Could not start capture.");
		};
		const handleDualToggleReady = () => {
			const coord = captureCoordinatorRef.current;
			if (!coord || !captureSnap) return;
			setCaptureNotice(null);
			const res = coord.setLocalReady(!captureSnap.localReady);
			if (!res.ok) setCaptureNotice(res.error ?? "Could not update ready status.");
		};
		const topBar = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnifiedCameraTopBar, {
			mode: "dual",
			title: session.peer.profile.displayName,
			statusText: workspaceStatusText,
			statusTone: diagnostics.peerConnectionState === "connected" && dataChannelOpen ? "success" : sessionTone,
			isRandomMatch,
			onBackOrLeave: () => void handleLeaveSession(),
			backOrLeaveLabel: "Leave Booth",
			leaveBusy: actionBusy === "leave",
			mirrored: mirrorLocalPreview,
			onToggleMirror: () => setMirrorLocalPreview((v) => !v),
			showGuide: showFramingGuide,
			onToggleGuide: () => setShowFramingGuide((v) => !v),
			isDarkroom,
			onToggleTheme: toggleTheme,
			devices: cameraSnap.devices,
			selectedDeviceId: cameraSnap.selectedDeviceId,
			onSelectDevice: (id) => void handleSwitchCamera(id),
			deviceSwitchDisabled: actionBusy === "camera" || isCapturingNow,
			chatOpen,
			unreadChatCount,
			onToggleChat: () => setChatOpen((v) => !v),
			onNextMatch: isRandomMatch ? () => void handleNextMatch() : void 0,
			nextMatchBusy: actionBusy === "next",
			onReport: () => setReportModalOpen(true),
			onBlock: () => setBlockModalOpen(true),
			onOpenConnectionInfo: () => setShowDiagnostics(true)
		});
		const dualStage = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"data-testid": "dual-camera-stage",
			"data-webrtc-init-count": webrtcInitCountRef.current,
			className: "flex-1 min-h-0 grid grid-rows-2 sm:grid-rows-1 sm:grid-cols-2 gap-1.5 sm:gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "dual-local-tile",
				className: "relative min-h-0 rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
						ref: localVideoRef,
						muted: true,
						playsInline: true,
						autoPlay: true,
						style: { filter: liveFilterCss },
						"data-testid": "dual-local-video",
						className: mediaSnap.cameraEnabled ? `w-full h-full object-cover ${mirrorLocalPreview ? "-scale-x-100" : ""}` : "hidden"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCameraEffectCanvas, {
						videoRef: localVideoRef,
						effectId: selectedEffectId,
						active: mediaSnap.cameraEnabled,
						mirrored: mirrorLocalPreview,
						cssFilter: liveFilterCss,
						maxPreviewWidth: 960,
						targetFps: 24
					}),
					mediaSnap.cameraEnabled && showFramingGuide && captureSnap ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraFramingGuide, {
						layoutId: captureSnap.layoutId,
						mode: "dual",
						dualSplit,
						slotIndex: captureSnap.activeShotIndex ?? 0
					}) : null,
					shutterFlash ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute inset-0 z-20 bg-white/85 pointer-events-none"
					}) : null,
					captureSnap?.state === "countdown" && captureSnap.countdownDisplaySecond !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "status",
						"aria-live": "assertive",
						className: "absolute inset-0 z-20 bg-black/35 flex flex-col items-center justify-center pointer-events-none",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-6xl sm:text-7xl font-bold text-white drop-shadow",
							children: captureSnap.countdownDisplaySecond === 0 ? "Smile!" : captureSnap.countdownDisplaySecond
						}), captureSnap.activeShotIndex !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs font-mono text-white/90 mt-1",
							children: [
								"Photo ",
								captureSnap.activeShotIndex + 1,
								" of ",
								captureSnap.shotCount
							]
						}) : null]
					}) : null,
					!mediaSnap.cameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-15 text-center px-3 py-2.5 rounded-2xl bg-surface/90 backdrop-blur-xs border border-hairline space-y-1.5 max-w-[210px]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
									displayName: session.me.profile.displayName,
									avatarUrl: session.me.profile.avatarUrl
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-ink",
								children: "Camera is off"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								loading: actionBusy === "camera",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" }),
								onClick: () => void handleToggleCamera(),
								"data-testid": "dual-enable-camera-btn",
								children: "Turn On Camera"
							})
						]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "absolute bottom-2 left-2 z-15 flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium pointer-events-none",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "You" }), mediaSnap.cameraEnabled && (selectedFilterId !== "original" || selectedEffectId !== "none") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-white/80",
							children: [
								"·",
								" ",
								[selectedFilterId !== "original" ? activeFilter.shortName : null, selectedEffectId !== "none" ? activeEffect.shortName : null].filter(Boolean).join(" · ")
							]
						}) : null]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "dual-remote-tile",
				className: "relative min-h-0 rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
						ref: remoteVideoRef,
						playsInline: true,
						autoPlay: true,
						onLoadedData: () => {
							if (remoteVideoActive) setRemoteVideoReady(true);
						},
						onCanPlay: () => {
							if (remoteVideoActive) setRemoteVideoReady(true);
						},
						onPlaying: () => {
							if (remoteVideoActive) setRemoteVideoReady(true);
						},
						onResize: () => {
							const el = remoteVideoRef.current;
							if (remoteVideoActive && el && el.videoWidth > 0) setRemoteVideoReady(true);
						},
						onEmptied: () => setRemoteVideoReady(false),
						style: { filter: liveFilterCss },
						"data-testid": "dual-remote-video",
						className: remoteVideoActive && remoteVideoReady ? "w-full h-full object-cover" : remoteVideoActive ? "absolute inset-0 w-full h-full object-cover opacity-0 pointer-events-none" : "hidden"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCameraEffectCanvas, {
						videoRef: remoteVideoRef,
						effectId: selectedEffectId,
						active: remoteVideoActive && remoteVideoReady,
						mirrored: false,
						cssFilter: liveFilterCss,
						maxPreviewWidth: 960,
						targetFps: 24
					}),
					shutterFlash ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute inset-0 z-20 bg-white/85 pointer-events-none"
					}) : null,
					captureSnap?.state === "countdown" && captureSnap.countdownDisplaySecond !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute inset-0 z-20 bg-black/35 flex flex-col items-center justify-center pointer-events-none",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-6xl sm:text-7xl font-bold text-white drop-shadow",
							children: captureSnap.countdownDisplaySecond === 0 ? "Smile!" : captureSnap.countdownDisplaySecond
						})
					}) : null,
					!remoteVideoActive || !remoteVideoReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-15 text-center px-3 py-2.5 rounded-2xl bg-surface/90 backdrop-blur-xs border border-hairline space-y-1.5 max-w-[220px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
								displayName: session.peer.profile.displayName,
								avatarUrl: session.peer.profile.avatarUrl
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-ink truncate",
							children: diagnostics.peerConnectionState === "connected" ? peerCameraOn ? `Starting ${session.peer.profile.displayName}'s video...` : `${session.peer.profile.displayName}'s camera is off` : `Connecting to ${session.peer.profile.displayName}...`
						})]
					}) : null,
					remoteAudioBlocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute top-2.5 right-2.5 z-20",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "primary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "w-3.5 h-3.5" }),
							onClick: () => {
								setRemoteAudioBlocked(false);
								remoteVideoRef.current?.play().catch(() => {});
								remoteAudioRef.current?.play().catch(() => {});
							},
							children: "Enable Audio"
						})
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute bottom-2 left-2 z-15 px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-xs text-white text-[11px] font-medium pointer-events-none max-w-[85%] truncate",
						children: session.peer.profile.displayName
					})
				]
			})]
		});
		const dualDock = captureSnap ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnifiedCameraControlDock, {
			mode: "dual",
			snapshot: captureSnap,
			peerDisplayName: session.peer.profile.displayName,
			dataChannelOpen,
			localCameraEnabled: mediaSnap.cameraEnabled,
			cameraBusy: actionBusy === "camera",
			onToggleCamera: () => void handleToggleCamera(),
			localMicEnabled: mediaSnap.micEnabled,
			micBusy: actionBusy === "mic",
			onToggleMic: () => void handleToggleMic(),
			selectedEffectId,
			onSelectEffect: setSelectedEffectId,
			selectedFilterId,
			filterIntensity,
			onSelectFilter: setSelectedFilterId,
			onFilterIntensityChange: setFilterIntensity,
			onSelectLayout: (id) => captureCoordinatorRef.current?.setLayout(id),
			onSelectCountdown: (sec) => captureCoordinatorRef.current?.setCountdownSeconds(sec),
			dualSplit,
			onDualSplitChange: setDualSplit,
			onTakePhoto: handleDualTakePhoto,
			onToggleReady: handleDualToggleReady,
			onCancelCapture: () => captureCoordinatorRef.current?.cancelSequence("Canceled."),
			onKeepPhoto: () => captureCoordinatorRef.current?.confirmCompleted(),
			onRespondPrepare: (accept) => captureCoordinatorRef.current?.respondToPrepare(accept, accept ? void 0 : "Not ready right now."),
			onRespondRetake: (accept) => captureCoordinatorRef.current?.respondToRetake(accept, accept ? void 0 : "Let us keep this photo."),
			hasReviewShots: hasReviewableShots,
			onOpenReview: () => setReviewDismissed(false),
			noticeText: captureNotice || mediaSnap.cameraError || mediaSnap.micError || captureSnap.error || cameraSnap.deviceChangeNotice || peerReconnectingNotice
		}) : null;
		const dualReview = captureCoordinatorRef.current && captureSnap && photoCompositionRef.current ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoboothCapturePanel, {
			reviewOnly: true,
			mode: "dual",
			coordinator: captureCoordinatorRef.current,
			snapshot: captureSnap,
			compositionService: photoCompositionRef.current,
			sessionId: session.sessionId,
			coParticipantUserId: session.peer.userId,
			peerDisplayName: session.peer.profile.displayName,
			dataChannelOpen,
			localCameraEnabled: mediaSnap.cameraEnabled,
			remoteCameraLive: remoteVideoTrackCount > 0,
			isDarkroom,
			dualSplit,
			onDualSplitChange: setDualSplit,
			boothFrameId: "none",
			boothFilterId: selectedFilterId,
			onBackToCamera: () => setReviewDismissed(true),
			onEnableCameraClick: () => void handleToggleCamera(),
			onOpenInStudio: () => {
				const payload = buildStudioPayloadFromCapture({
					sequenceId: captureSnap.sequenceId,
					mode: "dual",
					layoutId: captureSnap.layoutId,
					shots: captureSnap.shots,
					peerDisplayName: session.peer.profile.displayName,
					sessionId: session.sessionId,
					coParticipantUserId: session.peer.userId,
					darkroomDefault: isDarkroom,
					boothFilterId: selectedFilterId,
					boothFrameId: "none"
				});
				if (payload) {
					const id = saveStudioHandoffSession(payload);
					navigate(`/studio/${encodeURIComponent(id)}`);
				}
			}
		}) : null;
		const chatDrawerContent = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SessionChatPanel, {
			embedded: true,
			myUserId: session.me.userId,
			peerDisplayName: session.peer.profile.displayName,
			messages: chatMessages,
			onSendMessage: handleSendChatMessage,
			micEnabled: mediaSnap.micEnabled,
			micBusy: actionBusy === "mic",
			onToggleMic: () => void handleToggleMic(),
			isRandomMatch,
			connected: wsStatus === "connected"
		});
		const workspaceModals = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("audio", {
				ref: remoteAudioRef,
				autoPlay: true,
				playsInline: true,
				className: "hidden"
			}),
			showDiagnostics ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Connection details",
				onClick: (e) => {
					if (e.target === e.currentTarget) setShowDiagnostics(false);
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "w-full max-w-lg space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-semibold text-ink",
								children: "Connection details"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Close connection details",
								onClick: () => setShowDiagnostics(false),
								className: "inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "w-4 h-4",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-subtle border border-hairline p-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-muted",
										children: "Connection"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-ink mt-0.5 capitalize",
										children: diagnostics.peerConnectionState
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-subtle border border-hairline p-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-muted",
										children: "Link"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-ink mt-0.5 capitalize",
										children: diagnostics.iceConnectionState
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-subtle border border-hairline p-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-muted",
										children: "Latency"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-ink mt-0.5",
										children: diagnostics.currentRttMs !== null ? `${diagnostics.currentRttMs} ms` : "—"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-subtle border border-hairline p-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-muted",
										children: "Signaling"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-ink mt-0.5 capitalize",
										children: [wsStatus, wsRttMs !== null ? ` (${wsRttMs}ms)` : ""]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-subtle border border-hairline p-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-muted",
										children: "Sync Channel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-ink mt-0.5 capitalize",
										children: diagnostics.dataChannelState
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-subtle border border-hairline p-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-muted",
										children: "Route"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-ink mt-0.5",
										children: diagnostics.usingRelay ? "Relay" : "Direct"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-hairline",
							children: [captureCoordinatorRef.current ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								disabled: !dataChannelOpen,
								onClick: () => captureCoordinatorRef.current?.startClockSync(),
								children: "Re-Sync Timer"
							}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "secondary",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
								onClick: () => webrtcRef.current?.triggerIceRestart(),
								children: "Reconnect Video"
							})]
						})
					]
				})
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlockUserModal, {
				open: blockModalOpen,
				targetUsername: session.peer.profile.username,
				targetDisplayName: session.peer.profile.displayName,
				onClose: () => setBlockModalOpen(false),
				onBlocked: () => {
					cleanupHardwareAndTransport();
					setBlockModalOpen(false);
					navigate("/connections");
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
				open: reportModalOpen,
				targetUsername: session.peer.profile.username,
				targetDisplayName: session.peer.profile.displayName,
				targetType: "session",
				sessionId: session.sessionId,
				onClose: () => setReportModalOpen(false),
				onSubmitted: (blocked) => {
					setReportModalOpen(false);
					if (blocked) {
						cleanupHardwareAndTransport();
						navigate("/connections");
					}
				}
			})
		] });
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnifiedCameraWorkspace, {
			testId: isRandomMatch ? "random-match-workspace" : "together-booth-workspace",
			topBar,
			stage: dualStage,
			dock: dualDock,
			showReview: showReviewView,
			reviewContent: dualReview,
			chatOpen,
			onCloseChat: () => setChatOpen(false),
			chatContent: chatDrawerContent,
			modals: workspaceModals
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: `With ${session.peer.profile.displayName}`,
				description: isRandomMatch ? `Random Match · @${session.peer.profile.username}` : `@${session.peer.profile.username}`,
				action: !isTerminal ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						isRandomMatch ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							size: "sm",
							loading: actionBusy === "next",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
							onClick: () => void handleNextMatch(),
							children: "Next Match"
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							icon: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-4 h-4" }),
							onClick: toggleTheme,
							children: isDarkroom ? "Light" : "Darkroom"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-4 h-4" }),
							onClick: () => setReportModalOpen(true),
							children: "Report"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-4 h-4 text-danger" }),
							onClick: () => setBlockModalOpen(true),
							children: "Block"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "destructive",
							size: "sm",
							loading: actionBusy === "leave",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneOff, { className: "w-4 h-4" }),
							onClick: () => void handleLeaveSession(),
							children: "Leave"
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "primary",
						size: "sm",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
						onClick: () => navigate("/match?autostart=1"),
						children: "Next Match"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						size: "sm",
						onClick: () => navigate("/session/preview"),
						children: "Session Lobby"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "region",
				"aria-label": "Session status",
				className: "flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-surface border border-hairline text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-x-4 gap-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 font-medium",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, {
								className: `w-3.5 h-3.5 ${toneTextClass(sessionTone)}`,
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: toneTextClass(sessionTone),
								children: session.bothConsented ? transportStatus.label : formatSessionStatusLabel(session.status)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted",
							children: [
								"Camera:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: toneTextClass(cameraStatus.tone),
									children: cameraStatus.label
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted",
							children: ["Mic: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: toneTextClass(micStatus.tone),
								children: micStatus.label
							})]
						})
					]
				}), !isTerminal && session.bothConsented ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setShowDiagnostics((v) => !v),
					className: "inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, {
						className: "w-3.5 h-3.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showDiagnostics ? "Hide details" : "Connection details" })]
				}) : null]
			}),
			!isTerminal && wsStatus !== "connected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "warning",
				title: "Reconnecting...",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lost connection briefly. Trying to reconnect automatically." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						onClick: reconnectWs,
						children: "Retry Now"
					})]
				})
			}) : null,
			!isTerminal && (session.status === "reconnecting" || peerReconnectingNotice) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "warning",
				title: "Partner reconnecting...",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: peerReconnectingNotice || "Temporary connection drop detected. Waiting for your partner to reconnect." }), webrtcRef.current ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }),
						onClick: () => webrtcRef.current?.triggerIceRestart(),
						children: "Reconnect Video"
					}) : null]
				})
			}) : null,
			session.status === "invitation_pending" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "lg",
				className: "max-w-xl space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAvatar, {
							displayName: session.peer.profile.displayName,
							avatarUrl: session.peer.profile.avatarUrl
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-shutter",
							children: session.myRole === "initiator" ? "Waiting for a response" : "Incoming session invite"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-xl font-semibold text-ink",
							children: [
								session.peer.profile.displayName,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-sm font-normal text-muted",
									children: ["@", session.peer.profile.username]
								})
							]
						})] })]
					}),
					session.invitationNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-subtle border border-hairline px-4 py-3 text-sm text-ink",
						children: [
							"“",
							session.invitationNote,
							"”"
						]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-sm text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
							className: "w-4 h-4 text-shutter shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inviteSecondsLeft > 0 ? `Expires in ${inviteSecondsLeft}s · Cameras stay off until you both join.` : "Invite expired — checking status..." })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: session.myRole === "invitee" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							loading: actionBusy === "accept",
							disabled: inviteSecondsLeft === 0,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }),
							onClick: () => void handleAcceptInvite(),
							children: "Accept Invite"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							loading: actionBusy === "reject",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
							onClick: () => void handleDeclineOrCancel("reject"),
							children: "Decline"
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							loading: actionBusy === "cancel",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
							onClick: () => void handleDeclineOrCancel("cancel"),
							children: "Cancel Invite"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
							onClick: () => void loadSession(),
							children: "Refresh"
						})] })
					})
				]
			}) : null,
			session.status === "invitation_accepted" || session.status === "ready" && !session.bothConsented ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "lg:col-span-7 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-semibold text-ink",
								children: "Check your camera & mic"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "Both start off. Turn them on now or join first and enable them anytime."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative aspect-video rounded-xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
								ref: localVideoRef,
								muted: true,
								playsInline: true,
								autoPlay: true,
								className: mediaSnap.cameraEnabled ? `w-full h-full object-cover ${mirrorLocalPreview ? "-scale-x-100" : ""}` : "hidden"
							}), !mediaSnap.cameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center px-6 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-surface border border-hairline text-muted mx-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraOff, {
										className: "w-5 h-5",
										"aria-hidden": "true"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium text-ink",
									children: "Camera is off"
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/70 text-white text-xs",
								children: "Preview"
							})]
						}),
						mediaSnap.cameraError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Camera issue",
							children: mediaSnap.cameraError
						}) : null,
						mediaSnap.micError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
							tone: "danger",
							title: "Microphone issue",
							children: mediaSnap.micError
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: mediaSnap.cameraEnabled ? "secondary" : "primary",
								loading: actionBusy === "camera",
								icon: mediaSnap.cameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraOff, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
								onClick: () => void handleToggleCamera(),
								children: mediaSnap.cameraEnabled ? "Turn Off Camera" : "Turn On Camera"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: mediaSnap.micEnabled ? "secondary" : "ghost",
								loading: actionBusy === "mic",
								icon: mediaSnap.micEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-4 h-4" }),
								onClick: () => void handleToggleMic(),
								children: mediaSnap.micEnabled ? "Mute Mic" : "Turn On Mic"
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "lg:col-span-5 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-semibold text-ink",
								children: "Ready to join?"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "The booth opens as soon as both of you click Join."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-subtle border border-hairline px-3.5 py-3 flex items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-medium text-ink",
									children: "You"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-xs font-medium ${session.me.mediaConsentGranted ? "text-success" : "text-muted"}`,
									children: session.me.mediaConsentGranted ? "Ready" : "Not joined yet"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-subtle border border-hairline px-3.5 py-3 flex items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-medium text-ink truncate",
									children: session.peer.profile.displayName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-xs font-medium shrink-0 ${session.peer.mediaConsentGranted ? "text-success" : "text-muted"}`,
									children: session.peer.mediaConsentGranted ? "Ready" : "Waiting..."
								})]
							})]
						}),
						session.me.mediaConsentGranted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
							tone: "success",
							title: "You're ready",
							children: [
								"Waiting for ",
								session.peer.profile.displayName,
								" to join."
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							className: "w-full",
							loading: actionBusy === "consent",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }),
							onClick: () => void handleGrantConsentAndConnect(),
							children: "Join Photobooth"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "w-4 h-4 text-success shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Private encrypted call. Never recorded. Leave anytime to cut camera & mic instantly." })]
						})
					]
				})]
			}) : null,
			isTerminal ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "lg",
				className: "max-w-xl space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `inline-flex items-center justify-center w-11 h-11 rounded-xl shrink-0 ${session.status === "failed" ? "bg-danger/10 text-danger" : "bg-subtle text-ink"}`,
							children: session.status === "failed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneOff, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-xl font-semibold text-ink",
								children: formatSessionStatusLabel(session.status)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: formatEndReason(session.endReason)
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Your camera and microphone are off. Start a new invite anytime from Connections."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, { className: "w-4 h-4" }),
								onClick: () => navigate("/match?autostart=1"),
								children: "Find Next Match"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								onClick: () => navigate("/session/preview"),
								children: "Back to Sessions"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: () => navigate("/connections"),
								children: "Connections"
							})
						]
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlockUserModal, {
				open: blockModalOpen,
				targetUsername: session.peer.profile.username,
				targetDisplayName: session.peer.profile.displayName,
				onClose: () => setBlockModalOpen(false),
				onBlocked: () => {
					cleanupHardwareAndTransport();
					setBlockModalOpen(false);
					navigate("/connections");
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportUserModal, {
				open: reportModalOpen,
				targetUsername: session.peer.profile.username,
				targetDisplayName: session.peer.profile.displayName,
				targetType: "session",
				sessionId: session.sessionId,
				onClose: () => setReportModalOpen(false),
				onSubmitted: (blocked) => {
					setReportModalOpen(false);
					if (blocked) {
						cleanupHardwareAndTransport();
						navigate("/connections");
					}
				}
			})
		]
	});
}
function SessionPage({ sessionId }) {
	if (!UUID_REGEX.test(sessionId)) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SessionHubView, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActiveSessionRoomView, { sessionId });
}
export { SessionPage };

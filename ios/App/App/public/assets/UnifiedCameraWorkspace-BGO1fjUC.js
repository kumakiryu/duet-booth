import { C as getBoothFilter, H as Button, I as Alert, S as clampBoothFilterIntensity, _ as isGpuFastPathEffect, b as applyBoothFilterToRgba, d as isValidPhotoboothLayoutId, f as CAMERA_EFFECTS, g as getCameraEffect, h as computeCrispPreviewDimensions, i as CAMERA_DOCK_TABS, l as PHOTOBOOTH_LAYOUTS, m as applyCameraEffectToCanvas, o as derivePrimaryCaptureCta, s as getDockActiveValueLabel, u as getPhotoboothLayout, v as BOOTH_FILTERS, x as buildBoothFilterCss } from "./index-CUElPbPb.js";
import { $ as Palette, A as Shuffle, Ct as Image, Ft as FlipHorizontal2, It as Flag, Jt as CloudUpload, O as SlidersHorizontal, Ot as Grid3x3, P as ShieldBan, Qt as CircleCheck, T as Sparkles, U as RotateCcw, Ut as Ellipsis, Yt as Clock, an as Camera, at as MicOff, bt as Info, ft as LogOut, g as TriangleAlert, gt as LayoutGrid, hn as ArrowLeft, it as Mic, k as SlidersVertical, kt as Grid2x2, nn as Check, nt as Moon, on as CameraOff, st as MessageCircle, t as X, vt as Layers, x as Sun, yn as require_react } from "./vendor-icons-T4_T01LK.js";
import { t as require_jsx_runtime } from "./vendor-react-Sl1V0Y62.js";
import { t as Surface } from "./Surface-BDpbkP95.js";
import { $ as renderBoothFrameOnCanvas, J as buildVirtualStudioFingerprint, K as computePreviewCropGuide, Q as getBoothFrame, U as SaveToGalleryModal, W as LayoutPreviewGraphic, Y as renderVirtualStudioFrame, h as createInitialRecipe } from "./handoff-store-C-7Q4D3Q.js";
// src/lib/media-permissions.ts
function describeMediaError(kind, error) {
	const errName = error?.name ?? "";
	const deviceLabel = kind === "camera" ? "camera" : "microphone";
	if (errName === "NotAllowedError" || errName === "PermissionDeniedError") return {
		state: "denied",
		message: `Browser ${deviceLabel} permission was denied. Allow ${deviceLabel} access in your browser site settings, then click Retry.`
	};
	if (errName === "NotFoundError" || errName === "DevicesNotFoundError") return {
		state: "unavailable",
		message: `No ${deviceLabel} device was detected on this system.`
	};
	if (errName === "OverconstrainedError" || errName === "ConstraintNotSatisfiedError") return {
		state: "unavailable",
		message: `The selected ${deviceLabel} is no longer available or does not support the requested format. Try selecting another camera.`
	};
	if (errName === "NotReadableError" || errName === "TrackStartError") return {
		state: "unavailable",
		message: `Your ${deviceLabel} appears to be in use by another application. Close the other app and try again.`
	};
	if (errName === "SecurityError") return {
		state: "denied",
		message: `Browser security settings blocked ${deviceLabel} access (HTTPS or localhost is required).`
	};
	return {
		state: "unavailable",
		message: `Could not access your ${deviceLabel}. Please verify device permissions and retry.`
	};
}
var LocalMediaController = class {
	constructor(devices) {
		this.videoStream = null;
		this.audioStream = null;
		this.cameraPermission = "not_requested";
		this.micPermission = "not_requested";
		this.cameraError = null;
		this.micError = null;
		this.activeVideoDeviceId = null;
		this.onVideoTrackEndedCallback = null;
		if (devices !== void 0) this.devices = devices;
		else if (typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function") this.devices = navigator.mediaDevices;
		else this.devices = null;
	}
	setOnVideoTrackEnded(callback) {
		this.onVideoTrackEndedCallback = callback;
	}
	getDevicesApi() {
		return this.devices;
	}
	getActiveVideoDeviceId() {
		const track = this.getVideoTrack();
		if (!track) return null;
		return track.getSettings?.()?.deviceId || this.activeVideoDeviceId;
	}
	getSnapshot() {
		const videoTracks = this.videoStream?.getVideoTracks().filter((t) => t.readyState !== "ended") ?? [];
		const audioTracks = this.audioStream?.getAudioTracks().filter((t) => t.readyState !== "ended") ?? [];
		return {
			cameraPermission: this.cameraPermission,
			micPermission: this.micPermission,
			cameraEnabled: videoTracks.length > 0 && videoTracks.some((t) => t.enabled),
			micEnabled: audioTracks.length > 0 && audioTracks.some((t) => t.enabled),
			cameraError: this.cameraError,
			micError: this.micError,
			activeVideoTrackCount: videoTracks.length,
			activeAudioTrackCount: audioTracks.length,
			activeVideoDeviceId: videoTracks.length > 0 ? this.getActiveVideoDeviceId() : null
		};
	}
	getVideoStream() {
		return this.videoStream;
	}
	getAudioStream() {
		return this.audioStream;
	}
	getVideoTrack() {
		return this.videoStream?.getVideoTracks().find((t) => t.readyState !== "ended") ?? null;
	}
	getAudioTrack() {
		return this.audioStream?.getAudioTracks().find((t) => t.readyState !== "ended") ?? null;
	}
	/**
	* Explicitly requests camera permission and starts a video track only when triggered by user action.
	* Supports selecting a specific camera deviceId without touching microphone state.
	*/
	async enableCamera(resolution = "720p", deviceId) {
		this.cameraError = null;
		if (!this.devices) {
			this.cameraPermission = "unavailable";
			this.cameraError = "Camera access is not available in this browser environment.";
			return {
				ok: false,
				track: null,
				snapshot: this.getSnapshot()
			};
		}
		this.disableCamera();
		this.cameraPermission = "requesting";
		const dims = resolution === "1080p" ? {
			width: { ideal: 1920 },
			height: { ideal: 1080 }
		} : resolution === "480p" ? {
			width: { ideal: 854 },
			height: { ideal: 480 }
		} : {
			width: { ideal: 1280 },
			height: { ideal: 720 }
		};
		const videoConstraints = deviceId ? {
			...dims,
			deviceId: { exact: deviceId }
		} : {
			...dims,
			facingMode: "user"
		};
		try {
			const stream = await this.devices.getUserMedia({
				video: videoConstraints,
				audio: false
			});
			this.videoStream = stream;
			this.cameraPermission = "granted";
			const track = this.getVideoTrack();
			this.activeVideoDeviceId = track?.getSettings?.()?.deviceId ?? deviceId ?? null;
			if (track) track.onended = () => {
				if (this.videoStream === stream) {
					this.videoStream = null;
					this.activeVideoDeviceId = null;
					this.cameraError = "Your active camera disconnected or became unavailable. Select another camera or re-enable camera access.";
					this.onVideoTrackEndedCallback?.();
				}
			};
			return {
				ok: true,
				track,
				snapshot: this.getSnapshot()
			};
		} catch (error) {
			const described = describeMediaError("camera", error);
			this.cameraPermission = described.state;
			this.cameraError = described.message;
			this.activeVideoDeviceId = null;
			return {
				ok: false,
				track: null,
				snapshot: this.getSnapshot()
			};
		}
	}
	/**
	* Explicitly requests microphone permission and starts an audio track only when triggered by user action.
	*/
	async enableMicrophone() {
		this.micError = null;
		if (!this.devices) {
			this.micPermission = "unavailable";
			this.micError = "Microphone access is not available in this browser environment.";
			return {
				ok: false,
				track: null,
				snapshot: this.getSnapshot()
			};
		}
		this.disableMicrophone();
		this.micPermission = "requesting";
		try {
			const stream = await this.devices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
					autoGainControl: true
				},
				video: false
			});
			this.audioStream = stream;
			this.micPermission = "granted";
			return {
				ok: true,
				track: this.getAudioTrack(),
				snapshot: this.getSnapshot()
			};
		} catch (error) {
			const described = describeMediaError("microphone", error);
			this.micPermission = described.state;
			this.micError = described.message;
			return {
				ok: false,
				track: null,
				snapshot: this.getSnapshot()
			};
		}
	}
	disableCamera() {
		if (this.videoStream) {
			for (const track of this.videoStream.getTracks()) try {
				track.enabled = false;
				track.stop();
			} catch {}
			this.videoStream = null;
		}
		this.activeVideoDeviceId = null;
		return this.getSnapshot();
	}
	disableMicrophone() {
		if (this.audioStream) {
			for (const track of this.audioStream.getTracks()) try {
				track.enabled = false;
				track.stop();
			} catch {}
			this.audioStream = null;
		}
		return this.getSnapshot();
	}
	/**
	* Immediately terminates all local camera & microphone hardware tracks.
	* Called on Leave Session, Report & Block, server termination, page unload, and unmount.
	*/
	stopAllTracks() {
		this.disableCamera();
		this.disableMicrophone();
		return this.getSnapshot();
	}
};
// src/lib/photobooth/camera-manager.ts
/**
* CameraDeviceManager builds directly on top of Phase 4's LocalMediaController
* (single source of truth for permissions and tracks — zero duplicate permission systems).
*
* Responsibilities:
* - Enumerate available video input devices
* - Select & switch cameras cleanly without leaving obsolete tracks running
* - Listen for `devicechange` hot-plug events and active track removal (`onended`)
* - Preserve independent microphone control and explicit camera-off behavior
*/
var CameraDeviceManager = class {
	constructor(controller) {
		this.listeners = /* @__PURE__ */ new Set();
		this.devices = [];
		this.selectedDeviceId = null;
		this.deviceChangeNotice = null;
		this.boundDeviceChange = null;
		this.onTrackRemovedCallback = null;
		this.disposed = false;
		this.controller = controller;
		this.controller.setOnVideoTrackEnded(() => {
			if (this.disposed) return;
			this.deviceChangeNotice = "Your active camera was disconnected or stopped by the system. Select another camera or re-enable camera access.";
			this.refreshDevices();
			this.onTrackRemovedCallback?.();
			this.emit();
		});
	}
	setOnActiveCameraRemoved(callback) {
		this.onTrackRemovedCallback = callback;
	}
	subscribe(listener) {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}
	emit() {
		if (this.disposed) return;
		const snap = this.getSnapshot();
		for (const listener of this.listeners) try {
			listener(snap);
		} catch {}
	}
	getSnapshot() {
		const media = this.controller.getSnapshot();
		const activeId = media.activeVideoDeviceId;
		return {
			media,
			devices: this.devices.map((d) => ({
				...d,
				isActive: Boolean(activeId && d.deviceId === activeId)
			})),
			selectedDeviceId: this.selectedDeviceId ?? activeId,
			deviceChangeNotice: this.deviceChangeNotice
		};
	}
	getVideoStream() {
		return this.controller.getVideoStream();
	}
	getVideoTrack() {
		return this.controller.getVideoTrack();
	}
	clearDeviceNotice() {
		if (this.deviceChangeNotice !== null) {
			this.deviceChangeNotice = null;
			this.emit();
		}
	}
	/**
	* Starts listening for hot-plug `devicechange` events (never triggers getUserMedia).
	*/
	startDeviceMonitoring() {
		if (this.disposed || this.boundDeviceChange) return;
		const api = this.controller.getDevicesApi();
		if (api && typeof api.addEventListener === "function") {
			this.boundDeviceChange = () => {
				this.handleDeviceChange();
			};
			api.addEventListener("devicechange", this.boundDeviceChange);
		}
		this.refreshDevices();
	}
	async refreshDevices() {
		const api = this.controller.getDevicesApi();
		if (!api || typeof api.enumerateDevices !== "function") {
			this.devices = [];
			this.emit();
			return this.devices;
		}
		try {
			const videoInputs = (await api.enumerateDevices()).filter((d) => d.kind === "videoinput");
			const activeId = this.controller.getActiveVideoDeviceId();
			this.devices = videoInputs.map((d, idx) => ({
				deviceId: d.deviceId,
				label: d.label?.trim() ? d.label.trim() : `Camera ${idx + 1}`,
				isActive: Boolean(activeId && d.deviceId === activeId)
			}));
			if (this.selectedDeviceId && !this.devices.some((d) => d.deviceId === this.selectedDeviceId)) this.selectedDeviceId = this.devices[0]?.deviceId ?? null;
			else if (!this.selectedDeviceId && this.devices.length > 0) this.selectedDeviceId = activeId ?? this.devices[0].deviceId;
		} catch {}
		this.emit();
		return this.devices;
	}
	async handleDeviceChange() {
		if (this.disposed) return;
		const activeIdBefore = this.controller.getActiveVideoDeviceId();
		const wasEnabled = this.controller.getSnapshot().cameraEnabled;
		await this.refreshDevices();
		if (wasEnabled && activeIdBefore) {
			if (!this.devices.some((d) => d.deviceId === activeIdBefore)) {
				this.controller.disableCamera();
				this.deviceChangeNotice = this.devices.length > 0 ? "Your active camera was unplugged. Choose another available camera and click Enable Camera." : "Your active camera was unplugged and no other video cameras are currently detected.";
				this.onTrackRemovedCallback?.();
				this.emit();
				return;
			}
		}
		if (this.devices.length === 0 && wasEnabled) {
			this.controller.disableCamera();
			this.deviceChangeNotice = "No camera devices are currently available.";
			this.onTrackRemovedCallback?.();
			this.emit();
		}
	}
	/**
	* Selects a preferred deviceId. If camera is currently OFF, this ONLY stores the choice
	* without calling getUserMedia (preserving explicit camera-off behavior).
	*/
	selectCameraDeviceId(deviceId) {
		this.selectedDeviceId = deviceId;
		this.deviceChangeNotice = null;
		this.emit();
	}
	/**
	* Explicitly enables the camera (using selectedDeviceId when provided).
	* Must only be called from a direct user gesture.
	*/
	async enableCamera(resolution = "720p", deviceId) {
		this.deviceChangeNotice = null;
		const targetDeviceId = deviceId ?? this.selectedDeviceId ?? void 0;
		const res = await this.controller.enableCamera(resolution, targetDeviceId);
		if (res.ok) {
			this.selectedDeviceId = res.snapshot.activeVideoDeviceId ?? targetDeviceId ?? null;
			await this.refreshDevices();
		} else this.emit();
		return {
			ok: res.ok,
			track: res.track,
			stream: res.ok ? this.controller.getVideoStream() : null,
			snapshot: this.getSnapshot()
		};
	}
	/**
	* Switches to a different camera deviceId cleanly.
	* - Stops the obsolete camera track before/during switch so zero orphan tracks remain running.
	* - Preserves microphone state independently.
	* - Returns the new track & stream so WebRTCPeerManager.setVideoTrack() replaces the sender track seamlessly.
	*/
	async switchCamera(nextDeviceId, resolution = "720p") {
		this.selectedDeviceId = nextDeviceId;
		this.deviceChangeNotice = null;
		if (!this.controller.getSnapshot().cameraEnabled) {
			this.emit();
			return {
				ok: true,
				track: null,
				stream: null,
				snapshot: this.getSnapshot()
			};
		}
		const res = await this.controller.enableCamera(resolution, nextDeviceId);
		if (res.ok) {
			this.selectedDeviceId = res.snapshot.activeVideoDeviceId ?? nextDeviceId;
			await this.refreshDevices();
		} else this.emit();
		return {
			ok: res.ok,
			track: res.track,
			stream: res.ok ? this.controller.getVideoStream() : null,
			snapshot: this.getSnapshot()
		};
	}
	disableCamera() {
		this.controller.disableCamera();
		this.emit();
		return this.getSnapshot();
	}
	stopDeviceMonitoring() {
		const api = this.controller.getDevicesApi();
		if (api && this.boundDeviceChange && typeof api.removeEventListener === "function") api.removeEventListener("devicechange", this.boundDeviceChange);
		this.boundDeviceChange = null;
		this.controller.setOnVideoTrackEnded(null);
	}
	dispose() {
		this.disposed = true;
		this.stopDeviceMonitoring();
		this.listeners.clear();
	}
};
// src/lib/photobooth/types.ts
var SUPPORTED_COUNTDOWNS = [
	0,
	3,
	5,
	10
];
var ID_REGEX = /^[a-zA-Z0-9_-]{4,80}$/;
function isValidId(value) {
	return typeof value === "string" && ID_REGEX.test(value);
}
function isFiniteNumber(value) {
	return typeof value === "number" && Number.isFinite(value);
}
function isValidCountdownDuration(value) {
	return typeof value === "number" && SUPPORTED_COUNTDOWNS.includes(value);
}
function byteLengthUtf8(str) {
	if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str).byteLength;
	return str.length * 2;
}
function createUniqueId(prefix) {
	return `${prefix}_${typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID().replace(/-/g, "").slice(0, 14) : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`}`;
}
function serializeCaptureMessage(message) {
	const encoded = JSON.stringify(message);
	if (byteLengthUtf8(encoded) > 16384) throw new Error("Capture coordination message exceeds maximum allowed DataChannel size.");
	return encoded;
}
function parseCaptureMessage(raw, expectedSessionId) {
	if (typeof raw !== "string" || raw.length === 0) return {
		ok: false,
		code: "EMPTY_PAYLOAD",
		error: "Capture message payload is empty."
	};
	if (byteLengthUtf8(raw) > 16384) return {
		ok: false,
		code: "PAYLOAD_TOO_LARGE",
		error: "Capture message exceeds 16 KB DataChannel metadata limit."
	};
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return {
			ok: false,
			code: "INVALID_JSON",
			error: "Malformed JSON in capture channel message."
		};
	}
	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {
		ok: false,
		code: "INVALID_ENVELOPE",
		error: "Capture message must be a JSON object."
	};
	const obj = parsed;
	if (obj.v !== 1) return {
		ok: false,
		code: "UNSUPPORTED_VERSION",
		error: "Unsupported capture protocol version."
	};
	if (!isValidId(obj.msgId)) return {
		ok: false,
		code: "INVALID_MSG_ID",
		error: "Missing or invalid msgId."
	};
	if (typeof obj.sessionId !== "string" || obj.sessionId.length < 4 || obj.sessionId.length > 80) return {
		ok: false,
		code: "INVALID_SESSION_ID",
		error: "Missing or invalid sessionId."
	};
	if (expectedSessionId && obj.sessionId !== expectedSessionId) return {
		ok: false,
		code: "SESSION_MISMATCH",
		error: "Capture message sessionId does not match the active session."
	};
	if (!isFiniteNumber(obj.sentAtMs)) return {
		ok: false,
		code: "INVALID_TIMESTAMP",
		error: "Missing or invalid sentAtMs."
	};
	const base = {
		v: 1,
		msgId: obj.msgId,
		sessionId: obj.sessionId,
		sentAtMs: obj.sentAtMs
	};
	switch (obj.type) {
		case "capture:clock_ping":
			if (!isValidId(obj.pingId) || !isFiniteNumber(obj.t0LocalMs)) return {
				ok: false,
				code: "INVALID_CLOCK_PING",
				error: "Invalid clock ping fields."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:clock_ping",
					pingId: obj.pingId,
					t0LocalMs: obj.t0LocalMs
				}
			};
		case "capture:clock_pong":
			if (!isValidId(obj.pingId) || !isFiniteNumber(obj.t0LocalMs) || !isFiniteNumber(obj.t1RemoteMs) || !isFiniteNumber(obj.t2RemoteMs)) return {
				ok: false,
				code: "INVALID_CLOCK_PONG",
				error: "Invalid clock pong fields."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:clock_pong",
					pingId: obj.pingId,
					t0LocalMs: obj.t0LocalMs,
					t1RemoteMs: obj.t1RemoteMs,
					t2RemoteMs: obj.t2RemoteMs
				}
			};
		case "capture:prepare_request":
			if (!isValidId(obj.sequenceId) || typeof obj.initiatorUserId !== "string" || obj.initiatorUserId.length === 0 || !isValidPhotoboothLayoutId(obj.layoutId) || !isValidCountdownDuration(obj.countdownSeconds) || typeof obj.shotCount !== "number" || !Number.isInteger(obj.shotCount) || obj.shotCount < 1 || obj.shotCount > 6 || !isFiniteNumber(obj.interShotDelayMs) || obj.interShotDelayMs < 0 || obj.interShotDelayMs > 15e3 || !Array.isArray(obj.shotIds) || obj.shotIds.length !== obj.shotCount || !obj.shotIds.every((id) => isValidId(id))) return {
				ok: false,
				code: "INVALID_PREPARE_REQUEST",
				error: "Invalid capture prepare_request payload."
			};
			if (new Set(obj.shotIds).size !== obj.shotCount) return {
				ok: false,
				code: "DUPLICATE_SHOT_IDS",
				error: "Shot identifiers in a sequence must be unique."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:prepare_request",
					sequenceId: obj.sequenceId,
					initiatorUserId: obj.initiatorUserId,
					layoutId: obj.layoutId,
					shotCount: obj.shotCount,
					countdownSeconds: obj.countdownSeconds,
					interShotDelayMs: obj.interShotDelayMs,
					shotIds: obj.shotIds
				}
			};
		case "capture:prepare_response":
			if (!isValidId(obj.sequenceId) || typeof obj.accepted !== "boolean") return {
				ok: false,
				code: "INVALID_PREPARE_RESPONSE",
				error: "Invalid capture prepare_response payload."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:prepare_response",
					sequenceId: obj.sequenceId,
					accepted: obj.accepted,
					reason: typeof obj.reason === "string" ? obj.reason.slice(0, 200) : void 0
				}
			};
		case "capture:readiness":
			if (!isValidId(obj.sequenceId) || typeof obj.ready !== "boolean" || typeof obj.cameraAvailable !== "boolean") return {
				ok: false,
				code: "INVALID_READINESS",
				error: "Invalid readiness payload."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:readiness",
					sequenceId: obj.sequenceId,
					ready: obj.ready,
					cameraAvailable: obj.cameraAvailable,
					reason: typeof obj.reason === "string" ? obj.reason.slice(0, 200) : void 0
				}
			};
		case "capture:schedule_shot":
			if (!isValidId(obj.sequenceId) || !isValidId(obj.shotId) || typeof obj.shotIndex !== "number" || !Number.isInteger(obj.shotIndex) || obj.shotIndex < 0 || obj.shotIndex >= 6 || typeof obj.attempt !== "number" || !Number.isInteger(obj.attempt) || obj.attempt < 1 || obj.attempt > 20 || !isValidCountdownDuration(obj.countdownSeconds) || !isFiniteNumber(obj.scheduledAtCoordinatorMs) || !isFiniteNumber(obj.clockRttMs) || obj.clockRttMs < 0) return {
				ok: false,
				code: "INVALID_SCHEDULE_SHOT",
				error: "Invalid schedule_shot payload."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:schedule_shot",
					sequenceId: obj.sequenceId,
					shotId: obj.shotId,
					shotIndex: obj.shotIndex,
					attempt: obj.attempt,
					countdownSeconds: obj.countdownSeconds,
					scheduledAtCoordinatorMs: obj.scheduledAtCoordinatorMs,
					clockRttMs: obj.clockRttMs
				}
			};
		case "capture:shot_ack": {
			if (!isValidId(obj.sequenceId) || !isValidId(obj.shotId) || typeof obj.shotIndex !== "number" || !Number.isInteger(obj.shotIndex) || obj.shotIndex < 0 || obj.shotIndex >= 6 || typeof obj.attempt !== "number" || !Number.isInteger(obj.attempt) || obj.attempt < 1 || obj.status !== "captured" && obj.status !== "failed") return {
				ok: false,
				code: "INVALID_SHOT_ACK",
				error: "Invalid shot_ack payload."
			};
			const actualMs = obj.actualCapturedAtCoordinatorMs === null ? null : isFiniteNumber(obj.actualCapturedAtCoordinatorMs) ? obj.actualCapturedAtCoordinatorMs : null;
			const devMs = obj.deviationMs === null ? null : isFiniteNumber(obj.deviationMs) ? obj.deviationMs : null;
			return {
				ok: true,
				message: {
					...base,
					type: "capture:shot_ack",
					sequenceId: obj.sequenceId,
					shotId: obj.shotId,
					shotIndex: obj.shotIndex,
					attempt: obj.attempt,
					status: obj.status,
					actualCapturedAtCoordinatorMs: actualMs,
					deviationMs: devMs,
					width: isFiniteNumber(obj.width) ? Math.round(obj.width) : void 0,
					height: isFiniteNumber(obj.height) ? Math.round(obj.height) : void 0,
					error: typeof obj.error === "string" ? obj.error.slice(0, 200) : void 0
				}
			};
		}
		case "capture:retake_request":
			if (!isValidId(obj.sequenceId) || !isValidId(obj.shotId) || typeof obj.shotIndex !== "number" || !Number.isInteger(obj.shotIndex) || obj.shotIndex < 0 || obj.shotIndex >= 6 || typeof obj.newAttempt !== "number" || !Number.isInteger(obj.newAttempt) || obj.newAttempt < 2 || obj.newAttempt > 20 || !isValidCountdownDuration(obj.countdownSeconds) || typeof obj.requestedByUserId !== "string" || obj.requestedByUserId.length === 0) return {
				ok: false,
				code: "INVALID_RETAKE_REQUEST",
				error: "Invalid retake_request payload."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:retake_request",
					sequenceId: obj.sequenceId,
					shotId: obj.shotId,
					shotIndex: obj.shotIndex,
					newAttempt: obj.newAttempt,
					countdownSeconds: obj.countdownSeconds,
					requestedByUserId: obj.requestedByUserId
				}
			};
		case "capture:retake_response":
			if (!isValidId(obj.sequenceId) || !isValidId(obj.shotId) || typeof obj.shotIndex !== "number" || !Number.isInteger(obj.shotIndex) || typeof obj.newAttempt !== "number" || !Number.isInteger(obj.newAttempt) || typeof obj.accepted !== "boolean") return {
				ok: false,
				code: "INVALID_RETAKE_RESPONSE",
				error: "Invalid retake_response payload."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:retake_response",
					sequenceId: obj.sequenceId,
					shotId: obj.shotId,
					shotIndex: obj.shotIndex,
					newAttempt: obj.newAttempt,
					accepted: obj.accepted,
					reason: typeof obj.reason === "string" ? obj.reason.slice(0, 200) : void 0
				}
			};
		case "capture:cancel":
			if (!isValidId(obj.sequenceId) || typeof obj.reason !== "string" || obj.reason.length === 0) return {
				ok: false,
				code: "INVALID_CANCEL",
				error: "Invalid cancel payload."
			};
			return {
				ok: true,
				message: {
					...base,
					type: "capture:cancel",
					sequenceId: obj.sequenceId,
					reason: obj.reason.slice(0, 200)
				}
			};
		default: return {
			ok: false,
			code: "UNKNOWN_CAPTURE_MESSAGE",
			error: `Unsupported capture message type: ${String(obj.type)}`
		};
	}
}
// src/lib/photobooth/photo-capture.ts
/**
* Tracks all temporary Object URLs created during an in-session photobooth workflow
* so retakes, sequence restarts, and session teardown release browser memory cleanly.
*/
var PhotoResourceRegistry = class {
	constructor(revokeFn = (url) => {
		if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
	}) {
		this.urls = /* @__PURE__ */ new Set();
		this.revokeFn = revokeFn;
	}
	register(url) {
		this.urls.add(url);
		return url;
	}
	revoke(url) {
		if (!url) return;
		if (this.urls.has(url)) {
			this.urls.delete(url);
			try {
				this.revokeFn(url);
			} catch {}
		}
	}
	revokeAll() {
		for (const url of this.urls) try {
			this.revokeFn(url);
		} catch {}
		this.urls.clear();
	}
	getActiveCount() {
		return this.urls.size;
	}
};
function validateVideoReadiness(options) {
	if (options.source === "local" && options.permissionGranted === false) return {
		ok: false,
		code: "CAMERA_PERMISSION_REQUIRED",
		error: "Camera permission has not been granted. Enable your camera before capturing."
	};
	const video = options.video;
	if (!video) return {
		ok: false,
		code: "VIDEO_ELEMENT_MISSING",
		error: options.source === "local" ? "Local camera preview is unavailable." : "Remote participant video stream is not active."
	};
	const stream = video.srcObject;
	if (!stream || typeof stream.getVideoTracks !== "function") return {
		ok: false,
		code: "NO_ACTIVE_STREAM",
		error: options.source === "local" ? "Your camera stream is not active. Turn on your camera before capturing." : "Remote participant has no active video stream."
	};
	if (!stream.getVideoTracks().find((t) => t.readyState === "live" && t.enabled !== false)) return {
		ok: false,
		code: "NO_LIVE_VIDEO_TRACK",
		error: options.source === "local" ? "Camera video track has ended or is disabled." : "Remote video track is not live."
	};
	if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) return {
		ok: false,
		code: "VIDEO_FRAME_NOT_READY",
		error: "Camera frame is still initializing. Wait a moment and retry."
	};
	return {
		ok: true,
		width: video.videoWidth,
		height: video.videoHeight
	};
}
function encodeCanvasToBlob(canvas, preferredMime, quality) {
	const candidates = [
		preferredMime,
		"image/jpeg",
		"image/png"
	].filter((v, i, arr) => arr.indexOf(v) === i);
	return new Promise((resolve, reject) => {
		const attempt = (idx) => {
			if (idx >= candidates.length) {
				reject(/* @__PURE__ */ new Error("Browser could not encode the captured photo frame."));
				return;
			}
			const mime = candidates[idx];
			canvas.toBlob((blob) => {
				if (blob && blob.size > 0) resolve({
					blob,
					mimeType: blob.type || mime
				});
				else attempt(idx + 1);
			}, mime, mime === "image/png" ? void 0 : quality);
		};
		attempt(0);
	});
}
/**
* PhotoCaptureService captures real frames from a live HTMLVideoElement using an offscreen
* HTML5 Canvas, preserves aspect ratio, enforces video readiness & permissions, and releases
* canvas memory immediately after encoding.
*/
var PhotoCaptureService = class {
	constructor(registry) {
		this.registry = registry;
	}
	async captureFromVideo(options) {
		const check = validateVideoReadiness({
			video: options.video,
			source: options.source,
			permissionGranted: options.permissionGranted
		});
		if (!check.ok) return check;
		if (typeof document === "undefined") return {
			ok: false,
			code: "DOM_UNAVAILABLE",
			error: "Canvas photo capture requires a browser environment."
		};
		const maxDim = options.maxDimension ?? 1920;
		const scale = Math.min(1, maxDim / Math.max(check.width, check.height));
		const targetW = Math.max(1, Math.round(check.width * scale));
		const targetH = Math.max(1, Math.round(check.height * scale));
		const canvas = document.createElement("canvas");
		canvas.width = targetW;
		canvas.height = targetH;
		try {
			const ctx = canvas.getContext("2d");
			if (!ctx) return {
				ok: false,
				code: "CANVAS_CONTEXT_FAILED",
				error: "Could not initialize 2D graphics context for photo capture."
			};
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			renderVirtualStudioFrame({
				ctx,
				source: options.video,
				width: targetW,
				height: targetH,
				mirrored: Boolean(options.mirrored),
				config: options.virtualStudio ?? null
			});
			const activeEffect = getCameraEffect(options.cameraEffectId);
			if (activeEffect.id !== "none") applyCameraEffectToCanvas(ctx, targetW, targetH, activeEffect.id);
			if (options.boothFilter && options.boothFilter.id !== "original" && options.boothFilter.intensity > 0) {
				const imageData = ctx.getImageData(0, 0, targetW, targetH);
				applyBoothFilterToRgba(imageData.data, targetW, targetH, options.boothFilter.id, options.boothFilter.intensity);
				ctx.putImageData(imageData, 0, 0);
			}
			const activeFrame = getBoothFrame(options.boothFrameId);
			const hasFrame = activeFrame.id !== "none";
			const preferredMime = options.preferredMimeType ?? "image/webp";
			const quality = options.quality ?? .94;
			let unframedBlob;
			if (hasFrame) {
				unframedBlob = (await encodeCanvasToBlob(canvas, preferredMime, quality)).blob;
				await renderBoothFrameOnCanvas(ctx, activeFrame.id, 0, 0, targetW, targetH, options.frameAssetCache);
			}
			const { blob, mimeType } = await encodeCanvasToBlob(canvas, preferredMime, quality);
			const objectUrl = this.registry.register(URL.createObjectURL(blob));
			return {
				ok: true,
				frame: {
					id: createUniqueId("frm"),
					source: options.source,
					blob,
					objectUrl,
					mimeType,
					width: targetW,
					height: targetH,
					capturedAtLocalMs: Date.now(),
					mirrored: Boolean(options.mirrored),
					unframedBlob,
					boothFrameId: activeFrame.id,
					cameraEffectId: activeEffect.id
				}
			};
		} catch (err) {
			return {
				ok: false,
				code: "CAPTURE_FAILED",
				error: err instanceof Error ? err.message : "Failed to capture video frame."
			};
		} finally {
			canvas.width = 0;
			canvas.height = 0;
		}
	}
};
function computeMedian(values) {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	if (sorted.length % 2 === 1) return sorted[mid];
	return (sorted[mid - 1] + sorted[mid]) / 2;
}
/**
* Computes a single NTP-style 4-timestamp sample:
*   t0: local send time
*   t1: remote receive time
*   t2: remote send time
*   t3: local receive time
*
* RTT    = (t3 - t0) - (t2 - t1)
* Offset = ((t1 - t0) + (t2 - t3)) / 2
* Relationship: remoteClockMs ≈ localClockMs + offsetMs
*/
function computeClockSample(params) {
	const { pingId, t0LocalMs, t1RemoteMs, t2RemoteMs, t3LocalMs } = params;
	if (t3LocalMs < t0LocalMs) return null;
	const remoteProcessing = Math.max(0, t2RemoteMs - t1RemoteMs);
	const rawRtt = t3LocalMs - t0LocalMs - remoteProcessing;
	const rttMs = Math.max(0, rawRtt);
	if (rttMs > 1e4) return null;
	return {
		pingId,
		t0LocalMs,
		t1RemoteMs,
		t2RemoteMs,
		t3LocalMs,
		rttMs,
		offsetMs: (t1RemoteMs - t0LocalMs + (t2RemoteMs - t3LocalMs)) / 2
	};
}
/**
* Robust Clock Offset Estimator.
* Retains up to 9 recent ping/pong samples, discards the highest-RTT outlier samples
* (which typically suffer asymmetric queuing delay), and computes the median offset
* over the lowest-RTT core samples along with an explicit uncertainty bound.
*/
var ClockOffsetEstimator = class {
	constructor() {
		this.samples = [];
		this.lastSyncedAtMs = null;
	}
	reset() {
		this.samples.length = 0;
		this.lastSyncedAtMs = null;
	}
	addSample(sample) {
		this.samples.push(sample);
		if (this.samples.length > 9) this.samples.shift();
		this.lastSyncedAtMs = sample.t3LocalMs;
		return this.getEstimate();
	}
	getSamples() {
		return this.samples;
	}
	getEstimate() {
		if (this.samples.length === 0) return {
			sampleCount: 0,
			usedSampleCount: 0,
			offsetMs: 0,
			medianRttMs: 0,
			maxUncertaintyMs: Number.POSITIVE_INFINITY,
			synchronized: false,
			withinTolerance: false,
			lastSyncedAtMs: null
		};
		const byRtt = [...this.samples].sort((a, b) => a.rttMs - b.rttMs);
		const keepCount = byRtt.length <= 3 ? byRtt.length : Math.max(3, Math.ceil(byRtt.length * .6));
		const filtered = byRtt.slice(0, keepCount);
		const offsets = filtered.map((s) => s.offsetMs);
		const rtts = filtered.map((s) => s.rttMs);
		const medianOffset = Math.round(computeMedian(offsets));
		const medianRtt = Math.round(computeMedian(rtts));
		const minOffset = Math.min(...offsets);
		const spreadHalf = (Math.max(...offsets) - minOffset) / 2;
		const maxUncertaintyMs = Math.round(medianRtt / 2 + spreadHalf);
		const synchronized = this.samples.length >= 3;
		const withinTolerance = synchronized && maxUncertaintyMs <= 250;
		return {
			sampleCount: this.samples.length,
			usedSampleCount: filtered.length,
			offsetMs: medianOffset,
			medianRttMs: medianRtt,
			maxUncertaintyMs,
			synchronized,
			withinTolerance,
			lastSyncedAtMs: this.lastSyncedAtMs
		};
	}
	/**
	* Converts a timestamp in the coordinator's clock domain into this browser's local Date.now() domain.
	* When this browser IS the coordinator, offset is 0.
	*/
	coordinatorToLocalMs(coordinatorMs, isCoordinator) {
		if (isCoordinator) return coordinatorMs;
		const estimate = this.getEstimate();
		return Math.round(coordinatorMs - estimate.offsetMs);
	}
	/**
	* Converts a local Date.now() timestamp into the coordinator's clock domain.
	*/
	localToCoordinatorMs(localMs, isCoordinator) {
		if (isCoordinator) return localMs;
		const estimate = this.getEstimate();
		return Math.round(localMs + estimate.offsetMs);
	}
};
function evaluateSyncDeviation(params) {
	const limit = params.maxAcceptableMs ?? 250;
	const localDeviationMs = Math.round(params.localActualCoordinatorMs - params.scheduledAtCoordinatorMs);
	const interPeerSkewMs = typeof params.remoteActualCoordinatorMs === "number" ? Math.round(Math.abs(params.localActualCoordinatorMs - params.remoteActualCoordinatorMs)) : null;
	return {
		localDeviationMs,
		interPeerSkewMs,
		withinTolerance: Math.abs(localDeviationMs) <= limit && (interPeerSkewMs === null || interPeerSkewMs <= limit)
	};
}
/**
* Computes the shared future capture timestamp (in coordinator clock ms) for any countdown duration.
* - 0s still reserves ZERO_SECOND_LEAD_MS + half RTT so both peers fire together.
* - 3s/5s/10s adds COUNTDOWN_DELIVERY_BUFFER_MS + half RTT.
*/
function computeScheduledCaptureTimestampMs(params) {
	const halfRtt = Math.min(800, Math.max(0, Math.ceil(params.medianRttMs / 2)));
	if (params.countdownSeconds === 0) return Math.round(params.nowCoordinatorMs + 450 + halfRtt);
	return Math.round(params.nowCoordinatorMs + params.countdownSeconds * 1e3 + 350 + halfRtt);
}
/**
* Computes the countdown integer shown to the user (e.g. 3, 2, 1, 0) from remaining milliseconds.
*/
function computeCountdownDisplaySecond(remainingMs, countdownSeconds) {
	if (countdownSeconds === 0) return 0;
	if (remainingMs <= 0) return 0;
	return Math.min(countdownSeconds, Math.ceil(remainingMs / 1e3));
}
/**
* Synchronized Capture Scheduler.
* - Never fires before `targetLocalMs`.
* - Deduplicates by `${sequenceId}:${shotId}:${attempt}` to prevent double captures.
* - Tracks background-tab visibility throttling honestly.
* - Cleans up all timers immediately on cancel/dispose.
*/
var CaptureScheduler = class CaptureScheduler {
	constructor(callbacks, nowFn = () => Date.now()) {
		this.firedKeys = /* @__PURE__ */ new Set();
		this.activeTarget = null;
		this.tickTimer = null;
		this.fireTimer = null;
		this.tabWasHiddenDuringSchedule = false;
		this.visibilityListener = null;
		this.callbacks = callbacks;
		this.nowFn = nowFn;
	}
	static makeKey(target) {
		return `${target.sequenceId}:${target.shotId}:${target.attempt}`;
	}
	hasFired(sequenceId, shotId, attempt) {
		return this.firedKeys.has(`${sequenceId}:${shotId}:${attempt}`);
	}
	getActiveTarget() {
		return this.activeTarget;
	}
	schedule(target) {
		const key = CaptureScheduler.makeKey(target);
		if (this.firedKeys.has(key)) return {
			scheduled: false,
			reason: "DUPLICATE_SHOT"
		};
		if (this.nowFn() - target.targetLocalMs > 3e3) return {
			scheduled: false,
			reason: "STALE_TARGET"
		};
		this.cancelActive();
		this.activeTarget = target;
		this.tabWasHiddenDuringSchedule = typeof document !== "undefined" && document.visibilityState === "hidden";
		if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
			this.visibilityListener = () => {
				if (document.visibilityState === "hidden") this.tabWasHiddenDuringSchedule = true;
			};
			document.addEventListener("visibilitychange", this.visibilityListener);
		}
		const emitTick = () => {
			if (!this.activeTarget) return;
			const rem = Math.max(0, this.activeTarget.targetLocalMs - this.nowFn());
			this.callbacks.onTick(rem, computeCountdownDisplaySecond(rem, this.activeTarget.countdownSeconds));
		};
		emitTick();
		this.tickTimer = setInterval(emitTick, 80);
		this.armFireTimer(target);
		return { scheduled: true };
	}
	armFireTimer(target) {
		const remaining = target.targetLocalMs - this.nowFn();
		if (remaining <= 0) {
			this.fireNow(target);
			return;
		}
		const stepDelay = remaining > 60 ? remaining - 25 : remaining;
		this.fireTimer = setTimeout(() => {
			this.fireTimer = null;
			if (!this.activeTarget || CaptureScheduler.makeKey(this.activeTarget) !== CaptureScheduler.makeKey(target)) return;
			if (target.targetLocalMs - this.nowFn() > 0) this.armFireTimer(target);
			else this.fireNow(target);
		}, Math.max(1, stepDelay));
	}
	fireNow(target) {
		const key = CaptureScheduler.makeKey(target);
		if (this.firedKeys.has(key)) return;
		this.firedKeys.add(key);
		const actualLocalMs = this.nowFn();
		const deviationLocalMs = Math.round(actualLocalMs - target.targetLocalMs);
		const tabWasHidden = this.tabWasHiddenDuringSchedule;
		const withinTolerance = Math.abs(deviationLocalMs) <= 250;
		this.cancelActive();
		this.callbacks.onTick(0, 0);
		this.callbacks.onFire({
			target,
			actualLocalMs,
			deviationLocalMs,
			withinTolerance,
			tabWasHidden
		});
	}
	cancelActive() {
		this.activeTarget = null;
		if (this.tickTimer !== null) {
			clearInterval(this.tickTimer);
			this.tickTimer = null;
		}
		if (this.fireTimer !== null) {
			clearTimeout(this.fireTimer);
			this.fireTimer = null;
		}
		if (this.visibilityListener && typeof document !== "undefined" && typeof document.removeEventListener === "function") {
			document.removeEventListener("visibilitychange", this.visibilityListener);
			this.visibilityListener = null;
		}
	}
	resetHistory() {
		this.cancelActive();
		this.firedKeys.clear();
	}
	dispose() {
		this.resetHistory();
	}
};
// src/lib/photobooth/state-machine.ts
/**
* Authoritative Capture State Machine covering all 12 required Phase 5 states.
* Rejects illegal state jumps and guarantees safe cancellation / recovery paths.
*/
var ALLOWED_CAPTURE_TRANSITIONS = {
	idle: [
		"preparing",
		"waiting_for_participant",
		"ready",
		"participant_disconnected"
	],
	preparing: [
		"waiting_for_participant",
		"ready",
		"cancelled",
		"failed",
		"participant_disconnected",
		"idle"
	],
	waiting_for_participant: [
		"preparing",
		"ready",
		"cancelled",
		"failed",
		"participant_disconnected",
		"idle"
	],
	ready: [
		"countdown",
		"preparing",
		"waiting_for_participant",
		"cancelled",
		"failed",
		"participant_disconnected",
		"idle"
	],
	countdown: [
		"capturing",
		"cancelled",
		"failed",
		"participant_disconnected"
	],
	capturing: [
		"countdown",
		"reviewing",
		"completed",
		"cancelled",
		"failed",
		"participant_disconnected"
	],
	reviewing: [
		"retaking",
		"completed",
		"preparing",
		"cancelled",
		"failed",
		"participant_disconnected",
		"idle"
	],
	retaking: [
		"countdown",
		"reviewing",
		"cancelled",
		"failed",
		"participant_disconnected"
	],
	completed: [
		"reviewing",
		"retaking",
		"preparing",
		"waiting_for_participant",
		"idle",
		"cancelled",
		"participant_disconnected"
	],
	cancelled: [
		"idle",
		"preparing",
		"waiting_for_participant",
		"participant_disconnected"
	],
	failed: [
		"idle",
		"preparing",
		"waiting_for_participant",
		"reviewing",
		"participant_disconnected"
	],
	participant_disconnected: ["idle"]
};
function evaluateCaptureTransition(from, to) {
	if (from === to) return {
		allowed: true,
		from,
		to
	};
	if (ALLOWED_CAPTURE_TRANSITIONS[from].includes(to)) return {
		allowed: true,
		from,
		to
	};
	return {
		allowed: false,
		from,
		to,
		code: "INVALID_CAPTURE_TRANSITION",
		reason: `Cannot transition capture state directly from "${from}" to "${to}".`
	};
}
function isCaptureSequenceInProgress(state) {
	return state === "countdown" || state === "capturing" || state === "retaking";
}
// src/lib/photobooth/sync-coordinator.ts
var MAX_SEEN_MSG_IDS = 512;
function createInitialShots(shotIds) {
	return shotIds.map((shotId, shotIndex) => ({
		shotId,
		shotIndex,
		attempt: 1,
		status: "pending",
		scheduledAtCoordinatorMs: null,
		localCapturedAtCoordinatorMs: null,
		localDeviationMs: null,
		remoteCapturedAtCoordinatorMs: null,
		remoteDeviationMs: null,
		remoteAckStatus: "pending",
		syncWithinTolerance: null,
		localFrame: null,
		remotePreviewFrame: null,
		error: null
	}));
}
var SyncCaptureCoordinator = class {
	constructor(options) {
		this.clockEstimator = new ClockOffsetEstimator();
		this.listeners = /* @__PURE__ */ new Set();
		this.seenMsgIds = [];
		this.seenMsgIdSet = /* @__PURE__ */ new Set();
		this.pendingClockPings = /* @__PURE__ */ new Map();
		this.state = "idle";
		this.sequenceId = null;
		this.coordinatorUserId = null;
		this.isCoordinator = false;
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.retakeModeActive = false;
		this.localParticipantStatus = "not_ready";
		this.remoteParticipantStatus = "not_ready";
		this.localReady = false;
		this.remoteReady = false;
		this.localCameraAvailable = false;
		this.remoteCameraAvailable = false;
		this.dataChannelOpen = false;
		this.pendingPrepareInvite = null;
		this.pendingRetakeInvite = null;
		this.shots = [];
		this.syncWarning = null;
		this.error = null;
		this.lastCancelReason = null;
		this.interShotTimer = null;
		this.ackTimer = null;
		this.clockProbeTimers = [];
		this.disposed = false;
		this.mode = options.mode;
		this.sessionId = options.sessionId;
		this.localUserId = options.localUserId;
		this.layoutId = options.initialLayoutId ?? "four_photo_vertical_strip";
		this.countdownSeconds = options.initialCountdownSeconds ?? 3;
		this.defaultInterShotDelayMs = options.defaultInterShotDelayMs ?? 1200;
		this.interShotDelayMs = this.defaultInterShotDelayMs;
		this.ackTimeoutMs = options.ackTimeoutMs ?? 4500;
		this.clockProbeIntervalMs = options.clockProbeIntervalMs ?? 90;
		this.clockProbeCount = options.clockProbeCount ?? 5;
		this.nowFn = options.nowFn ?? (() => Date.now());
		this.sendChannelMessage = options.sendChannelMessage ?? (() => false);
		this.captureShotFn = options.captureShot;
		this.onRevokeFrame = options.onRevokeFrame;
		this.onShutterFlash = options.onShutterFlash;
		if (this.mode === "solo") {
			this.remoteReady = true;
			this.remoteCameraAvailable = true;
			this.remoteParticipantStatus = "ready";
			this.dataChannelOpen = true;
		}
		this.scheduler = new CaptureScheduler({
			onTick: (remainingMs, displaySecond) => {
				this.countdownRemainingMs = remainingMs;
				this.countdownDisplaySecond = displaySecond;
				this.emit();
			},
			onFire: (event) => {
				this.handleSchedulerFire(event);
			}
		}, this.nowFn);
	}
	subscribe(listener) {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}
	emit() {
		if (this.disposed) return;
		const snap = this.getSnapshot();
		for (const listener of this.listeners) try {
			listener(snap);
		} catch {}
	}
	getSnapshot() {
		const layout = getPhotoboothLayout(this.layoutId);
		return {
			state: this.state,
			mode: this.mode,
			sequenceId: this.sequenceId,
			coordinatorUserId: this.coordinatorUserId,
			isCoordinator: this.isCoordinator,
			layoutId: this.layoutId,
			shotCount: this.shots.length > 0 ? this.shots.length : layout.shotCount,
			countdownSeconds: this.countdownSeconds,
			interShotDelayMs: this.interShotDelayMs,
			activeShotIndex: this.activeShotIndex,
			activeShotId: this.activeShotId,
			activeScheduledAtLocalMs: this.activeScheduledAtLocalMs,
			countdownRemainingMs: this.countdownRemainingMs,
			countdownDisplaySecond: this.countdownDisplaySecond,
			localParticipantStatus: this.localParticipantStatus,
			remoteParticipantStatus: this.remoteParticipantStatus,
			localReady: this.localReady,
			remoteReady: this.remoteReady,
			localCameraAvailable: this.localCameraAvailable,
			remoteCameraAvailable: this.remoteCameraAvailable,
			clockSync: this.clockEstimator.getEstimate(),
			pendingPrepareInvite: this.pendingPrepareInvite,
			pendingRetakeInvite: this.pendingRetakeInvite,
			shots: this.shots.map((s) => ({ ...s })),
			syncWarning: this.syncWarning,
			error: this.error,
			lastCancelReason: this.lastCancelReason
		};
	}
	transitionTo(next) {
		if (!evaluateCaptureTransition(this.state, next).allowed) return false;
		this.state = next;
		return true;
	}
	sendMessage(payload) {
		if (this.mode === "solo") return true;
		const full = {
			...payload,
			v: 1,
			msgId: createUniqueId("msg"),
			sessionId: this.sessionId,
			sentAtMs: this.nowFn()
		};
		try {
			const serialized = serializeCaptureMessage(full);
			return this.sendChannelMessage(serialized);
		} catch {
			return false;
		}
	}
	clearSequenceTimers() {
		this.scheduler.cancelActive();
		if (this.interShotTimer !== null) {
			clearTimeout(this.interShotTimer);
			this.interShotTimer = null;
		}
		if (this.ackTimer !== null) {
			clearTimeout(this.ackTimer);
			this.ackTimer = null;
		}
	}
	clearClockProbeTimers() {
		for (const t of this.clockProbeTimers) clearTimeout(t);
		this.clockProbeTimers = [];
	}
	revokeAllShotFrames() {
		if (!this.onRevokeFrame) return;
		for (const shot of this.shots) {
			if (shot.localFrame) this.onRevokeFrame(shot.localFrame);
			if (shot.remotePreviewFrame) this.onRevokeFrame(shot.remotePreviewFrame);
		}
	}
	recordSeenMsgId(msgId) {
		if (this.seenMsgIdSet.has(msgId)) return false;
		this.seenMsgIdSet.add(msgId);
		this.seenMsgIds.push(msgId);
		if (this.seenMsgIds.length > MAX_SEEN_MSG_IDS) {
			const oldest = this.seenMsgIds.shift();
			if (oldest) this.seenMsgIdSet.delete(oldest);
		}
		return true;
	}
	setDataChannelOpen(open) {
		if (this.mode === "solo") return;
		const wasOpen = this.dataChannelOpen;
		this.dataChannelOpen = open;
		if (open && !wasOpen) {
			if (this.state === "participant_disconnected") {
				this.transitionTo("idle");
				this.remoteParticipantStatus = "not_ready";
				this.error = null;
			}
			this.startClockSync();
			this.emit();
		} else if (!open && wasOpen) this.handleDataChannelClosed();
	}
	setLocalCameraAvailable(available) {
		const prev = this.localCameraAvailable;
		this.localCameraAvailable = available;
		if (!available && prev) {
			this.handleLocalCameraLost();
			return;
		}
		if (available && this.localParticipantStatus === "unable_to_capture") {
			this.localParticipantStatus = this.state === "preparing" ? "preparing" : "not_ready";
			this.error = null;
		}
		this.emit();
	}
	setRemoteCameraAvailable(available) {
		this.remoteCameraAvailable = available;
		this.emit();
	}
	setLayout(layoutId) {
		if (!isValidPhotoboothLayoutId(layoutId)) return false;
		if (this.state !== "idle" && this.state !== "completed" && this.state !== "cancelled" && this.state !== "failed") return false;
		this.layoutId = layoutId;
		this.error = null;
		this.emit();
		return true;
	}
	setCountdownSeconds(seconds) {
		if (this.state !== "idle" && this.state !== "completed" && this.state !== "cancelled" && this.state !== "failed" && this.state !== "reviewing") return false;
		this.countdownSeconds = seconds;
		this.error = null;
		this.emit();
		return true;
	}
	startClockSync(probeCount = this.clockProbeCount) {
		if (this.mode === "solo" || !this.dataChannelOpen || this.disposed) return;
		this.clearClockProbeTimers();
		const sendProbe = () => {
			if (this.disposed || !this.dataChannelOpen) return;
			const pingId = createUniqueId("clk");
			const t0LocalMs = this.nowFn();
			this.pendingClockPings.set(pingId, t0LocalMs);
			if (this.pendingClockPings.size > 24) {
				const firstKey = this.pendingClockPings.keys().next().value;
				if (firstKey) this.pendingClockPings.delete(firstKey);
			}
			this.sendMessage({
				type: "capture:clock_ping",
				pingId,
				t0LocalMs
			});
		};
		for (let i = 0; i < probeCount; i++) if (i === 0) sendProbe();
		else {
			const timer = setTimeout(sendProbe, i * this.clockProbeIntervalMs);
			this.clockProbeTimers.push(timer);
		}
	}
	prepareSequence(options) {
		if (isCaptureSequenceInProgress(this.state)) return {
			ok: false,
			error: "A capture sequence is already in progress."
		};
		if (this.state === "participant_disconnected") return {
			ok: false,
			error: "Wait for your session partner to reconnect before capturing."
		};
		if (this.mode === "dual" && !this.dataChannelOpen) return {
			ok: false,
			error: "Real-time capture control channel is not open yet. Wait for the peer connection to stabilize."
		};
		const chosenLayoutId = options?.layoutId ?? this.layoutId;
		if (!isValidPhotoboothLayoutId(chosenLayoutId)) return {
			ok: false,
			error: "Selected photobooth layout is invalid."
		};
		const chosenCountdown = options?.countdownSeconds ?? this.countdownSeconds;
		const chosenDelay = options?.interShotDelayMs ?? this.defaultInterShotDelayMs;
		const layout = getPhotoboothLayout(chosenLayoutId);
		const sequenceId = createUniqueId("seq");
		const shotIds = Array.from({ length: layout.shotCount }, (_, idx) => createUniqueId(`shot${idx + 1}`));
		this.clearSequenceTimers();
		this.scheduler.resetHistory();
		this.revokeAllShotFrames();
		this.layoutId = chosenLayoutId;
		this.countdownSeconds = chosenCountdown;
		this.interShotDelayMs = chosenDelay;
		this.sequenceId = sequenceId;
		this.coordinatorUserId = this.localUserId;
		this.isCoordinator = true;
		this.shots = createInitialShots(shotIds);
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.retakeModeActive = false;
		this.pendingPrepareInvite = null;
		this.pendingRetakeInvite = null;
		this.syncWarning = null;
		this.error = null;
		this.lastCancelReason = null;
		this.localReady = false;
		if (this.mode === "solo") {
			this.remoteReady = true;
			this.remoteParticipantStatus = "ready";
			this.localParticipantStatus = "preparing";
			this.transitionTo("preparing");
			this.emit();
			return {
				ok: true,
				sequenceId
			};
		}
		this.remoteReady = false;
		this.localParticipantStatus = "preparing";
		this.remoteParticipantStatus = "not_ready";
		this.transitionTo("waiting_for_participant");
		if (!this.sendMessage({
			type: "capture:prepare_request",
			sequenceId,
			initiatorUserId: this.localUserId,
			layoutId: chosenLayoutId,
			shotCount: layout.shotCount,
			countdownSeconds: chosenCountdown,
			interShotDelayMs: chosenDelay,
			shotIds
		})) {
			this.transitionTo("failed");
			this.error = "Could not send capture invitation over the peer control channel.";
			this.emit();
			return {
				ok: false,
				error: this.error
			};
		}
		if (this.clockEstimator.getEstimate().sampleCount < 3) this.startClockSync();
		this.emit();
		return {
			ok: true,
			sequenceId
		};
	}
	respondToPrepare(accepted, reason) {
		const invite = this.pendingPrepareInvite;
		if (!invite) return {
			ok: false,
			error: "There is no pending capture invitation to respond to."
		};
		this.pendingPrepareInvite = null;
		if (!accepted) {
			this.sendMessage({
				type: "capture:prepare_response",
				sequenceId: invite.sequenceId,
				accepted: false,
				reason: reason ?? "Declined capture invitation."
			});
			this.lastCancelReason = reason ?? "You declined the capture invitation.";
			this.transitionTo("idle");
			this.localParticipantStatus = "not_ready";
			this.emit();
			return { ok: true };
		}
		this.clearSequenceTimers();
		this.scheduler.resetHistory();
		this.revokeAllShotFrames();
		this.sequenceId = invite.sequenceId;
		this.coordinatorUserId = invite.initiatorUserId;
		this.isCoordinator = false;
		this.layoutId = invite.layoutId;
		this.countdownSeconds = invite.countdownSeconds;
		this.interShotDelayMs = invite.interShotDelayMs;
		this.shots = createInitialShots(invite.shotIds);
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.retakeModeActive = false;
		this.localReady = false;
		this.remoteReady = false;
		this.syncWarning = null;
		this.error = null;
		this.lastCancelReason = null;
		this.localParticipantStatus = "preparing";
		this.remoteParticipantStatus = "preparing";
		this.transitionTo("preparing");
		this.sendMessage({
			type: "capture:prepare_response",
			sequenceId: invite.sequenceId,
			accepted: true
		});
		if (this.clockEstimator.getEstimate().sampleCount < 3) this.startClockSync();
		this.emit();
		return { ok: true };
	}
	/**
	* Explicit participant readiness confirmation — strictly separate from session join
	* and camera permission consent.
	*/
	setLocalReady(ready) {
		if (!this.sequenceId || this.state !== "preparing" && this.state !== "ready") return {
			ok: false,
			error: "Cannot change capture readiness unless a sequence is in preparation."
		};
		if (ready && !this.localCameraAvailable) {
			this.localParticipantStatus = "unable_to_capture";
			this.error = "Enable your camera before confirming capture readiness.";
			this.emit();
			return {
				ok: false,
				error: this.error
			};
		}
		this.error = null;
		this.localReady = ready;
		this.localParticipantStatus = ready ? "ready" : "preparing";
		if (this.mode === "dual") {
			if (!this.sendMessage({
				type: "capture:readiness",
				sequenceId: this.sequenceId,
				ready,
				cameraAvailable: this.localCameraAvailable
			})) {
				this.localReady = false;
				this.error = "Unable to send readiness status because the control channel is closed.";
				this.emit();
				return {
					ok: false,
					error: this.error
				};
			}
		}
		this.emit();
		this.checkMutualReadinessAndStart();
		return { ok: true };
	}
	checkMutualReadinessAndStart() {
		if (!this.sequenceId) return;
		if (this.state !== "preparing" && this.state !== "ready") return;
		if (!this.localReady || !this.remoteReady || !this.localCameraAvailable) return;
		this.transitionTo("ready");
		this.emit();
		if (this.isCoordinator) this.scheduleShotIndex(0, 1, this.countdownSeconds);
	}
	scheduleShotIndex(shotIndex, attempt, countdownSeconds) {
		if (!this.sequenceId) return;
		const shot = this.shots[shotIndex];
		if (!shot) return;
		const estimate = this.clockEstimator.getEstimate();
		const scheduledAtCoordinatorMs = computeScheduledCaptureTimestampMs({
			nowCoordinatorMs: this.nowFn(),
			countdownSeconds,
			medianRttMs: this.mode === "solo" ? 0 : estimate.medianRttMs
		});
		if (this.mode === "dual") {
			if (!this.sendMessage({
				type: "capture:schedule_shot",
				sequenceId: this.sequenceId,
				shotId: shot.shotId,
				shotIndex,
				attempt,
				countdownSeconds,
				scheduledAtCoordinatorMs,
				clockRttMs: estimate.medianRttMs
			})) {
				this.transitionTo("failed");
				this.error = "Failed to deliver synchronized shot schedule to your partner.";
				this.emit();
				return;
			}
		}
		this.armShotCountdown({
			sequenceId: this.sequenceId,
			shotId: shot.shotId,
			shotIndex,
			attempt,
			countdownSeconds,
			scheduledAtCoordinatorMs,
			targetLocalMs: scheduledAtCoordinatorMs
		});
	}
	armShotCountdown(params) {
		const existing = this.shots[params.shotIndex];
		if (!existing || existing.shotId !== params.shotId) return;
		if (!this.transitionTo("countdown")) return;
		this.activeShotIndex = params.shotIndex;
		this.activeShotId = params.shotId;
		this.activeScheduledAtLocalMs = params.targetLocalMs;
		this.localParticipantStatus = "counting_down";
		if (this.mode === "dual") this.remoteParticipantStatus = "counting_down";
		this.shots[params.shotIndex] = {
			...existing,
			attempt: params.attempt,
			status: "countdown",
			scheduledAtCoordinatorMs: params.scheduledAtCoordinatorMs,
			localCapturedAtCoordinatorMs: null,
			localDeviationMs: null,
			remoteCapturedAtCoordinatorMs: null,
			remoteDeviationMs: null,
			remoteAckStatus: this.mode === "solo" ? "captured" : "pending",
			syncWithinTolerance: null,
			error: null
		};
		const result = this.scheduler.schedule({
			sequenceId: params.sequenceId,
			shotId: params.shotId,
			shotIndex: params.shotIndex,
			attempt: params.attempt,
			countdownSeconds: params.countdownSeconds,
			targetLocalMs: params.targetLocalMs,
			scheduledAtCoordinatorMs: params.scheduledAtCoordinatorMs
		});
		if (!result.scheduled) {
			if (result.reason === "STALE_TARGET") {
				this.syncWarning = "A scheduled shot arrived after its target timestamp due to network delay. Retake this shot to resynchronize.";
				this.shots[params.shotIndex] = {
					...this.shots[params.shotIndex],
					status: "failed",
					error: "Scheduled capture timestamp expired in transit."
				};
				this.transitionTo("reviewing");
			}
			this.emit();
			return;
		}
		this.emit();
	}
	async handleSchedulerFire(fireEvent) {
		const { target } = fireEvent;
		if (this.disposed || this.sequenceId !== target.sequenceId) return;
		if (this.state !== "countdown") return;
		this.transitionTo("capturing");
		this.localParticipantStatus = "capturing";
		this.onShutterFlash?.(target.shotIndex);
		const existing = this.shots[target.shotIndex];
		if (existing) this.shots[target.shotIndex] = {
			...existing,
			status: "capturing"
		};
		this.emit();
		const actualCoordinatorMs = this.clockEstimator.localToCoordinatorMs(fireEvent.actualLocalMs, this.isCoordinator);
		let captureResult;
		try {
			captureResult = await this.captureShotFn({
				sequenceId: target.sequenceId,
				shotId: target.shotId,
				shotIndex: target.shotIndex,
				attempt: target.attempt,
				fireEvent
			});
		} catch (err) {
			captureResult = {
				ok: false,
				localFrame: null,
				error: err instanceof Error ? err.message : "Unexpected capture failure."
			};
		}
		if (this.disposed || this.sequenceId !== target.sequenceId) {
			if (captureResult.localFrame) this.onRevokeFrame?.(captureResult.localFrame);
			if (captureResult.remotePreviewFrame) this.onRevokeFrame?.(captureResult.remotePreviewFrame);
			return;
		}
		const postCaptureState = this.state;
		if (postCaptureState === "cancelled" || postCaptureState === "participant_disconnected" || postCaptureState === "failed") {
			if (captureResult.localFrame) this.onRevokeFrame?.(captureResult.localFrame);
			if (captureResult.remotePreviewFrame) this.onRevokeFrame?.(captureResult.remotePreviewFrame);
			return;
		}
		const currentSlot = this.shots[target.shotIndex];
		if (!currentSlot || currentSlot.shotId !== target.shotId || currentSlot.attempt !== target.attempt) {
			if (captureResult.localFrame) this.onRevokeFrame?.(captureResult.localFrame);
			if (captureResult.remotePreviewFrame) this.onRevokeFrame?.(captureResult.remotePreviewFrame);
			return;
		}
		if (currentSlot.localFrame) this.onRevokeFrame?.(currentSlot.localFrame);
		if (currentSlot.remotePreviewFrame) this.onRevokeFrame?.(currentSlot.remotePreviewFrame);
		const syncEval = evaluateSyncDeviation({
			scheduledAtCoordinatorMs: target.scheduledAtCoordinatorMs,
			localActualCoordinatorMs: actualCoordinatorMs,
			remoteActualCoordinatorMs: currentSlot.remoteCapturedAtCoordinatorMs
		});
		if (!syncEval.withinTolerance) {
			const reasonDetail = fireEvent.tabWasHidden ? "Browser tab was backgrounded during countdown, throttling capture timers." : `Capture timing deviated by ${Math.abs(syncEval.localDeviationMs)}ms (threshold 250ms).`;
			this.syncWarning = `${reasonDetail} You can retake Shot ${target.shotIndex + 1} anytime.`;
		}
		this.shots[target.shotIndex] = {
			...currentSlot,
			status: captureResult.ok && captureResult.localFrame ? "captured" : "failed",
			localCapturedAtCoordinatorMs: actualCoordinatorMs,
			localDeviationMs: syncEval.localDeviationMs,
			syncWithinTolerance: syncEval.withinTolerance,
			localFrame: captureResult.ok ? captureResult.localFrame : null,
			remotePreviewFrame: captureResult.ok ? captureResult.remotePreviewFrame ?? null : null,
			error: captureResult.ok ? null : captureResult.error ?? "Failed to capture local frame."
		};
		if (this.mode === "dual") this.sendMessage({
			type: "capture:shot_ack",
			sequenceId: target.sequenceId,
			shotId: target.shotId,
			shotIndex: target.shotIndex,
			attempt: target.attempt,
			status: captureResult.ok && captureResult.localFrame ? "captured" : "failed",
			actualCapturedAtCoordinatorMs: actualCoordinatorMs,
			deviationMs: syncEval.localDeviationMs,
			width: captureResult.localFrame?.width,
			height: captureResult.localFrame?.height,
			error: captureResult.ok ? void 0 : captureResult.error
		});
		this.emit();
		this.maybeAdvanceAfterShot(target.shotIndex, target.attempt);
	}
	maybeAdvanceAfterShot(shotIndex, attempt) {
		if (this.state !== "capturing") return;
		const slot = this.shots[shotIndex];
		if (!slot || slot.attempt !== attempt) return;
		const localDone = slot.status === "captured" || slot.status === "failed";
		const remoteDone = this.mode === "solo" || slot.remoteAckStatus !== "pending";
		if (!localDone) return;
		if (!remoteDone) {
			if (this.ackTimer === null) this.ackTimer = setTimeout(() => {
				this.ackTimer = null;
				if (this.disposed || this.state !== "capturing") return;
				const s = this.shots[shotIndex];
				if (s && s.attempt === attempt && s.remoteAckStatus === "pending") {
					this.shots[shotIndex] = {
						...s,
						remoteAckStatus: "failed",
						syncWithinTolerance: false
					};
					this.syncWarning = `Did not receive capture confirmation for Shot ${shotIndex + 1} from your partner in time. You can retake this shot.`;
					this.emit();
					this.finalizeShotStep(shotIndex);
				}
			}, this.ackTimeoutMs);
			return;
		}
		if (this.ackTimer !== null) {
			clearTimeout(this.ackTimer);
			this.ackTimer = null;
		}
		this.finalizeShotStep(shotIndex);
	}
	finalizeShotStep(shotIndex) {
		if (this.state !== "capturing") return;
		if (this.retakeModeActive) {
			this.retakeModeActive = false;
			this.activeShotIndex = null;
			this.activeShotId = null;
			this.activeScheduledAtLocalMs = null;
			this.countdownRemainingMs = null;
			this.countdownDisplaySecond = null;
			this.localParticipantStatus = "reviewing";
			if (this.mode === "dual") this.remoteParticipantStatus = "reviewing";
			this.transitionTo("reviewing");
			this.emit();
			return;
		}
		const nextIndex = shotIndex + 1;
		if (nextIndex < this.shots.length) {
			if (this.isCoordinator) {
				const delay = Math.max(0, this.interShotDelayMs);
				this.interShotTimer = setTimeout(() => {
					this.interShotTimer = null;
					if (this.disposed || this.state !== "capturing") return;
					this.scheduleShotIndex(nextIndex, 1, this.countdownSeconds);
				}, delay);
			}
			return;
		}
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.localParticipantStatus = "reviewing";
		if (this.mode === "dual") this.remoteParticipantStatus = "reviewing";
		this.transitionTo("reviewing");
		this.emit();
	}
	requestRetake(shotIndex, countdownSeconds) {
		if (!this.sequenceId || this.state !== "reviewing" && this.state !== "completed") return {
			ok: false,
			error: "Individual shot retake is only available during shot review."
		};
		const slot = this.shots[shotIndex];
		if (!slot) return {
			ok: false,
			error: "Invalid shot index for retake."
		};
		if (!this.localCameraAvailable) return {
			ok: false,
			error: "Enable your camera before retaking a shot."
		};
		const chosenCountdown = countdownSeconds ?? this.countdownSeconds;
		const newAttempt = slot.attempt + 1;
		this.retakeModeActive = true;
		this.error = null;
		this.syncWarning = null;
		this.transitionTo("retaking");
		this.localParticipantStatus = "retaking";
		if (this.mode === "solo") {
			this.emit();
			this.scheduleShotIndex(shotIndex, newAttempt, chosenCountdown);
			return { ok: true };
		}
		if (!this.dataChannelOpen) {
			this.retakeModeActive = false;
			this.transitionTo("reviewing");
			return {
				ok: false,
				error: "Cannot request retake because the peer control channel is closed."
			};
		}
		if (!this.sendMessage({
			type: "capture:retake_request",
			sequenceId: this.sequenceId,
			shotId: slot.shotId,
			shotIndex,
			newAttempt,
			countdownSeconds: chosenCountdown,
			requestedByUserId: this.localUserId
		})) {
			this.retakeModeActive = false;
			this.transitionTo("reviewing");
			return {
				ok: false,
				error: "Failed to send retake request to your partner."
			};
		}
		this.emit();
		return { ok: true };
	}
	respondToRetake(accepted, reason) {
		const invite = this.pendingRetakeInvite;
		if (!invite || invite.sequenceId !== this.sequenceId) return {
			ok: false,
			error: "No pending retake request to respond to."
		};
		this.pendingRetakeInvite = null;
		if (!accepted) {
			this.sendMessage({
				type: "capture:retake_response",
				sequenceId: invite.sequenceId,
				shotId: invite.shotId,
				shotIndex: invite.shotIndex,
				newAttempt: invite.newAttempt,
				accepted: false,
				reason: reason ?? "Retake declined."
			});
			this.retakeModeActive = false;
			this.transitionTo("reviewing");
			this.localParticipantStatus = "reviewing";
			this.emit();
			return { ok: true };
		}
		if (!this.localCameraAvailable) {
			this.sendMessage({
				type: "capture:retake_response",
				sequenceId: invite.sequenceId,
				shotId: invite.shotId,
				shotIndex: invite.shotIndex,
				newAttempt: invite.newAttempt,
				accepted: false,
				reason: "Camera is currently unavailable."
			});
			this.error = "Enable your camera before accepting a retake.";
			this.transitionTo("reviewing");
			this.emit();
			return {
				ok: false,
				error: this.error
			};
		}
		this.retakeModeActive = true;
		this.error = null;
		this.syncWarning = null;
		this.transitionTo("retaking");
		this.localParticipantStatus = "retaking";
		this.remoteParticipantStatus = "retaking";
		this.sendMessage({
			type: "capture:retake_response",
			sequenceId: invite.sequenceId,
			shotId: invite.shotId,
			shotIndex: invite.shotIndex,
			newAttempt: invite.newAttempt,
			accepted: true
		});
		this.emit();
		if (this.isCoordinator) this.scheduleShotIndex(invite.shotIndex, invite.newAttempt, invite.countdownSeconds);
		return { ok: true };
	}
	confirmCompleted() {
		if (this.state !== "reviewing") return false;
		this.transitionTo("completed");
		this.localParticipantStatus = "finished";
		if (this.mode === "solo") this.remoteParticipantStatus = "finished";
		this.emit();
		return true;
	}
	cancelSequence(reason = "Capture sequence cancelled by participant.") {
		this.clearSequenceTimers();
		const seqId = this.sequenceId;
		if (seqId && this.mode === "dual" && this.dataChannelOpen && this.state !== "idle" && this.state !== "cancelled" && this.state !== "participant_disconnected") this.sendMessage({
			type: "capture:cancel",
			sequenceId: seqId,
			reason
		});
		this.pendingPrepareInvite = null;
		this.pendingRetakeInvite = null;
		this.retakeModeActive = false;
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.localReady = false;
		this.remoteReady = this.mode === "solo";
		this.lastCancelReason = reason;
		this.localParticipantStatus = "not_ready";
		if (this.state !== "idle" && this.state !== "participant_disconnected") this.transitionTo("cancelled");
		this.emit();
	}
	restartSequence() {
		this.clearSequenceTimers();
		this.scheduler.resetHistory();
		const seqId = this.sequenceId;
		if (seqId && this.mode === "dual" && this.dataChannelOpen && this.state !== "idle" && this.state !== "cancelled" && this.state !== "completed" && this.state !== "participant_disconnected") this.sendMessage({
			type: "capture:cancel",
			sequenceId: seqId,
			reason: "Sequence restarted to prepare a fresh set."
		});
		this.revokeAllShotFrames();
		this.shots = [];
		this.sequenceId = null;
		this.coordinatorUserId = null;
		this.isCoordinator = false;
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.retakeModeActive = false;
		this.pendingPrepareInvite = null;
		this.pendingRetakeInvite = null;
		this.localReady = false;
		this.remoteReady = this.mode === "solo";
		this.syncWarning = null;
		this.error = null;
		this.lastCancelReason = null;
		this.localParticipantStatus = "not_ready";
		this.remoteParticipantStatus = this.mode === "solo" ? "ready" : "not_ready";
		this.state = "idle";
		this.emit();
	}
	handleInboundMessage(raw) {
		if (this.disposed || this.mode === "solo") return {
			handled: false,
			rejectedCode: "IGNORED_IN_SOLO"
		};
		try {
			const peek = JSON.parse(raw);
			if (typeof peek?.type === "string" && !peek.type.startsWith("capture:")) return { handled: false };
		} catch {
			return {
				handled: false,
				rejectedCode: "INVALID_JSON"
			};
		}
		const parsed = parseCaptureMessage(raw, this.sessionId);
		if (!parsed.ok) return {
			handled: false,
			rejectedCode: parsed.code
		};
		const msg = parsed.message;
		if (!this.recordSeenMsgId(msg.msgId)) return {
			handled: false,
			rejectedCode: "DUPLICATE_MSG_ID"
		};
		switch (msg.type) {
			case "capture:clock_ping": {
				const t1RemoteMs = this.nowFn();
				this.sendMessage({
					type: "capture:clock_pong",
					pingId: msg.pingId,
					t0LocalMs: msg.t0LocalMs,
					t1RemoteMs,
					t2RemoteMs: this.nowFn()
				});
				return { handled: true };
			}
			case "capture:clock_pong": {
				const sentAt = this.pendingClockPings.get(msg.pingId);
				if (sentAt === void 0) return {
					handled: false,
					rejectedCode: "UNKNOWN_CLOCK_PING"
				};
				this.pendingClockPings.delete(msg.pingId);
				const t3LocalMs = this.nowFn();
				const sample = computeClockSample({
					pingId: msg.pingId,
					t0LocalMs: sentAt,
					t1RemoteMs: msg.t1RemoteMs,
					t2RemoteMs: msg.t2RemoteMs,
					t3LocalMs
				});
				if (sample) {
					this.clockEstimator.addSample(sample);
					this.emit();
				}
				return { handled: true };
			}
			case "capture:prepare_request":
				if (isCaptureSequenceInProgress(this.state)) {
					this.sendMessage({
						type: "capture:prepare_response",
						sequenceId: msg.sequenceId,
						accepted: false,
						reason: "Partner already has a capture sequence in progress."
					});
					return { handled: true };
				}
				if (this.state === "waiting_for_participant" && this.sequenceId) {
					if (this.localUserId < msg.initiatorUserId) {
						this.sendMessage({
							type: "capture:prepare_response",
							sequenceId: msg.sequenceId,
							accepted: false,
							reason: "Simultaneous capture invitation tie-break."
						});
						return { handled: true };
					}
					this.sequenceId = null;
					this.transitionTo("idle");
				}
				this.pendingPrepareInvite = {
					sequenceId: msg.sequenceId,
					initiatorUserId: msg.initiatorUserId,
					layoutId: msg.layoutId,
					shotCount: msg.shotCount,
					countdownSeconds: msg.countdownSeconds,
					interShotDelayMs: msg.interShotDelayMs,
					shotIds: msg.shotIds,
					receivedAtMs: this.nowFn()
				};
				this.remoteParticipantStatus = "preparing";
				this.error = null;
				this.emit();
				return { handled: true };
			case "capture:prepare_response":
				if (!this.sequenceId || msg.sequenceId !== this.sequenceId) return {
					handled: false,
					rejectedCode: "STALE_SEQUENCE_ID"
				};
				if (this.state !== "waiting_for_participant") return {
					handled: false,
					rejectedCode: "OUT_OF_ORDER_STATE"
				};
				if (!msg.accepted) {
					this.lastCancelReason = msg.reason ?? "Partner declined the capture invitation.";
					this.remoteParticipantStatus = "not_ready";
					this.localParticipantStatus = "not_ready";
					this.localReady = false;
					this.remoteReady = false;
					this.transitionTo("cancelled");
					this.emit();
					return { handled: true };
				}
				this.remoteParticipantStatus = "preparing";
				this.transitionTo("preparing");
				this.emit();
				return { handled: true };
			case "capture:readiness":
				if (!this.sequenceId || msg.sequenceId !== this.sequenceId) return {
					handled: false,
					rejectedCode: "STALE_SEQUENCE_ID"
				};
				if (this.state !== "preparing" && this.state !== "ready") return {
					handled: false,
					rejectedCode: "OUT_OF_ORDER_STATE"
				};
				this.remoteCameraAvailable = msg.cameraAvailable;
				this.remoteReady = msg.ready && msg.cameraAvailable;
				this.remoteParticipantStatus = !msg.cameraAvailable ? "unable_to_capture" : msg.ready ? "ready" : "preparing";
				this.emit();
				this.checkMutualReadinessAndStart();
				return { handled: true };
			case "capture:schedule_shot": {
				if (!this.sequenceId || msg.sequenceId !== this.sequenceId) return {
					handled: false,
					rejectedCode: "STALE_SEQUENCE_ID"
				};
				if (this.isCoordinator) return {
					handled: false,
					rejectedCode: "UNEXPECTED_COORDINATOR_SCHEDULE"
				};
				const slot = this.shots[msg.shotIndex];
				if (!slot || slot.shotId !== msg.shotId) return {
					handled: false,
					rejectedCode: "INVALID_SHOT_ID"
				};
				if (msg.attempt < slot.attempt) return {
					handled: false,
					rejectedCode: "STALE_SHOT_ATTEMPT"
				};
				const targetLocalMs = this.clockEstimator.coordinatorToLocalMs(msg.scheduledAtCoordinatorMs, false);
				this.armShotCountdown({
					sequenceId: msg.sequenceId,
					shotId: msg.shotId,
					shotIndex: msg.shotIndex,
					attempt: msg.attempt,
					countdownSeconds: msg.countdownSeconds,
					scheduledAtCoordinatorMs: msg.scheduledAtCoordinatorMs,
					targetLocalMs
				});
				return { handled: true };
			}
			case "capture:shot_ack": {
				if (!this.sequenceId || msg.sequenceId !== this.sequenceId) return {
					handled: false,
					rejectedCode: "STALE_SEQUENCE_ID"
				};
				const slot = this.shots[msg.shotIndex];
				if (!slot || slot.shotId !== msg.shotId || slot.attempt !== msg.attempt) return {
					handled: false,
					rejectedCode: "STALE_SHOT_ACK"
				};
				let syncWithinTolerance = slot.syncWithinTolerance;
				if (slot.scheduledAtCoordinatorMs !== null && slot.localCapturedAtCoordinatorMs !== null) {
					const syncEval = evaluateSyncDeviation({
						scheduledAtCoordinatorMs: slot.scheduledAtCoordinatorMs,
						localActualCoordinatorMs: slot.localCapturedAtCoordinatorMs,
						remoteActualCoordinatorMs: msg.actualCapturedAtCoordinatorMs
					});
					syncWithinTolerance = syncEval.withinTolerance;
					if (!syncEval.withinTolerance && syncEval.interPeerSkewMs !== null) this.syncWarning = `Shot ${msg.shotIndex + 1} inter-peer capture timing skew was ${syncEval.interPeerSkewMs}ms (limit 250ms). Retake available.`;
				}
				this.shots[msg.shotIndex] = {
					...slot,
					remoteCapturedAtCoordinatorMs: msg.actualCapturedAtCoordinatorMs,
					remoteDeviationMs: msg.deviationMs,
					remoteAckStatus: msg.status,
					syncWithinTolerance
				};
				this.emit();
				this.maybeAdvanceAfterShot(msg.shotIndex, msg.attempt);
				return { handled: true };
			}
			case "capture:retake_request": {
				if (!this.sequenceId || msg.sequenceId !== this.sequenceId) return {
					handled: false,
					rejectedCode: "STALE_SEQUENCE_ID"
				};
				if (this.state !== "reviewing" && this.state !== "completed") {
					this.sendMessage({
						type: "capture:retake_response",
						sequenceId: msg.sequenceId,
						shotId: msg.shotId,
						shotIndex: msg.shotIndex,
						newAttempt: msg.newAttempt,
						accepted: false,
						reason: "Partner is not currently in shot review."
					});
					return { handled: true };
				}
				const slot = this.shots[msg.shotIndex];
				if (!slot || slot.shotId !== msg.shotId || msg.newAttempt !== slot.attempt + 1) return {
					handled: false,
					rejectedCode: "INVALID_RETAKE_TARGET"
				};
				this.pendingRetakeInvite = {
					sequenceId: msg.sequenceId,
					shotId: msg.shotId,
					shotIndex: msg.shotIndex,
					newAttempt: msg.newAttempt,
					countdownSeconds: msg.countdownSeconds,
					requestedByUserId: msg.requestedByUserId
				};
				this.emit();
				return { handled: true };
			}
			case "capture:retake_response":
				if (!this.sequenceId || msg.sequenceId !== this.sequenceId) return {
					handled: false,
					rejectedCode: "STALE_SEQUENCE_ID"
				};
				if (this.state !== "retaking") return {
					handled: false,
					rejectedCode: "OUT_OF_ORDER_STATE"
				};
				if (!msg.accepted) {
					this.retakeModeActive = false;
					this.transitionTo("reviewing");
					this.localParticipantStatus = "reviewing";
					this.remoteParticipantStatus = "reviewing";
					this.lastCancelReason = msg.reason ?? "Partner declined the retake request.";
					this.emit();
					return { handled: true };
				}
				this.remoteParticipantStatus = "retaking";
				this.emit();
				if (this.isCoordinator) {
					const slot = this.shots[msg.shotIndex];
					if (slot && slot.shotId === msg.shotId) this.scheduleShotIndex(msg.shotIndex, msg.newAttempt, this.countdownSeconds);
				}
				return { handled: true };
			case "capture:cancel":
				if (this.pendingPrepareInvite?.sequenceId === msg.sequenceId) {
					this.pendingPrepareInvite = null;
					this.lastCancelReason = msg.reason;
					this.emit();
					return { handled: true };
				}
				if (!this.sequenceId || msg.sequenceId !== this.sequenceId) return {
					handled: false,
					rejectedCode: "STALE_SEQUENCE_ID"
				};
				this.clearSequenceTimers();
				this.pendingRetakeInvite = null;
				this.retakeModeActive = false;
				this.activeShotIndex = null;
				this.activeShotId = null;
				this.activeScheduledAtLocalMs = null;
				this.countdownRemainingMs = null;
				this.countdownDisplaySecond = null;
				this.localReady = false;
				this.remoteReady = false;
				this.lastCancelReason = msg.reason;
				this.localParticipantStatus = "not_ready";
				this.remoteParticipantStatus = "not_ready";
				this.transitionTo("cancelled");
				this.emit();
				return { handled: true };
		}
	}
	handlePeerDisconnect(reason = "Your session partner disconnected during the photobooth session.") {
		this.clearSequenceTimers();
		this.clearClockProbeTimers();
		this.dataChannelOpen = false;
		this.pendingPrepareInvite = null;
		this.pendingRetakeInvite = null;
		this.retakeModeActive = false;
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.remoteReady = false;
		this.remoteParticipantStatus = "disconnected";
		this.error = reason;
		this.transitionTo("participant_disconnected");
		this.emit();
	}
	handleDataChannelClosed() {
		if (this.mode === "solo") return;
		this.dataChannelOpen = false;
		this.clearClockProbeTimers();
		if (this.state === "waiting_for_participant" || this.state === "preparing" || this.state === "ready" || this.state === "countdown" || this.state === "capturing" || this.state === "retaking") this.handlePeerDisconnect("The peer control channel closed unexpectedly. Active countdowns were aborted safely.");
		else this.emit();
	}
	handleSessionTerminated(reason = "Session ended. Photobooth capture has been stopped and cleaned up.") {
		this.clearSequenceTimers();
		this.clearClockProbeTimers();
		this.revokeAllShotFrames();
		this.shots = [];
		this.sequenceId = null;
		this.pendingPrepareInvite = null;
		this.pendingRetakeInvite = null;
		this.retakeModeActive = false;
		this.activeShotIndex = null;
		this.activeShotId = null;
		this.activeScheduledAtLocalMs = null;
		this.countdownRemainingMs = null;
		this.countdownDisplaySecond = null;
		this.localReady = false;
		this.remoteReady = false;
		this.lastCancelReason = reason;
		this.localParticipantStatus = "not_ready";
		this.remoteParticipantStatus = "disconnected";
		if (this.state !== "idle") this.transitionTo("cancelled");
		this.emit();
	}
	handleLocalCameraLost() {
		this.localCameraAvailable = false;
		this.localReady = false;
		this.localParticipantStatus = "unable_to_capture";
		if (this.state === "preparing" || this.state === "ready") {
			if (this.sequenceId && this.mode === "dual" && this.dataChannelOpen) this.sendMessage({
				type: "capture:readiness",
				sequenceId: this.sequenceId,
				ready: false,
				cameraAvailable: false,
				reason: "Local camera turned off or disconnected."
			});
			this.error = "Your camera turned off or was disconnected. Re-enable your camera to continue.";
			this.transitionTo("preparing");
			this.emit();
			return;
		}
		if (isCaptureSequenceInProgress(this.state)) {
			this.clearSequenceTimers();
			this.error = "Your camera disconnected during capture. The sequence was aborted safely so no blank shots are recorded.";
			if (this.sequenceId && this.mode === "dual" && this.dataChannelOpen) this.sendMessage({
				type: "capture:cancel",
				sequenceId: this.sequenceId,
				reason: "Partner camera disconnected during capture."
			});
			this.retakeModeActive = false;
			this.activeShotIndex = null;
			this.activeShotId = null;
			this.activeScheduledAtLocalMs = null;
			this.countdownRemainingMs = null;
			this.countdownDisplaySecond = null;
			this.transitionTo("failed");
			this.emit();
			return;
		}
		this.emit();
	}
	dispose() {
		this.disposed = true;
		this.clearSequenceTimers();
		this.clearClockProbeTimers();
		this.scheduler.dispose();
		this.revokeAllShotFrames();
		this.shots = [];
		this.listeners.clear();
	}
};
// src/components/photobooth/BoothLayoutPicker.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var SHORT_LAYOUT_NAMES = {
	single_portrait: "1 Portrait",
	classic_vertical_strip: "2 Strip",
	two_photo_horizontal: "2 Side",
	three_photo_vertical: "3 Strip",
	three_photo_horizontal: "3 Cinema",
	four_photo_grid: "2×2 Grid",
	four_photo_vertical_strip: "4 Strip",
	four_photo_wide_strip: "4 Wide",
	asymmetric_editorial: "3 Editorial",
	two_column_collage: "4 Collage",
	five_photo_bento: "5 Bento",
	six_photo_grid: "2×3 Grid",
	premium_six_story: "6 Story",
	nine_photo_contact_sheet: "3×3 Sheet"
};
function getShortLayoutName(layoutId) {
	return SHORT_LAYOUT_NAMES[layoutId] ?? getPhotoboothLayout(layoutId).name;
}
/**
* Compact visual layout picker for all 14 photobooth layouts.
* Zero long descriptions: miniature frame geometry + crisp short name + selected ring.
*/
function BoothLayoutPicker({ selectedLayoutId, onSelectLayout, disabled = false, variant = "strip", columnsClassName = "grid-cols-2 sm:grid-cols-4" }) {
	const [sheetOpen, setSheetOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!sheetOpen) return;
		const onKey = (e) => {
			if (e.key === "Escape") setSheetOpen(false);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [sheetOpen]);
	if (variant === "grid") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "group",
		"aria-label": "Photo layouts",
		"data-testid": "booth-layout-picker",
		className: `grid ${columnsClassName} gap-2`,
		children: PHOTOBOOTH_LAYOUTS.map((layout) => {
			const selected = layout.id === selectedLayoutId;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled,
				"aria-pressed": selected,
				"data-testid": `booth-layout-${layout.id}`,
				onClick: () => onSelectLayout(layout.id),
				className: [
					"rounded-xl border px-2 py-2 transition-colors duration-150 flex flex-col items-center justify-between gap-1.5 focus-visible:outline-none",
					selected ? "bg-subtle border-shutter ring-1 ring-shutter/35" : "bg-surface border-hairline hover:border-hairline-strong",
					disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
				].join(" "),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutPreviewGraphic, {
					layout,
					selected,
					className: "h-9 w-auto"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: ["text-[11px] leading-tight text-center truncate w-full", selected ? "font-semibold text-shutter" : "font-medium text-ink"].join(" "),
					children: getShortLayoutName(layout.id)
				})]
			}, layout.id);
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center gap-1.5 min-w-0",
		"data-testid": "booth-layout-picker",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "group",
				"aria-label": "Photo layouts",
				className: "flex-1 flex items-center gap-1.5 overflow-x-auto py-0.5 px-0.5 snap-x",
				children: PHOTOBOOTH_LAYOUTS.map((layout) => {
					const selected = layout.id === selectedLayoutId;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled,
						"aria-pressed": selected,
						"data-testid": `booth-layout-${layout.id}`,
						onClick: () => onSelectLayout(layout.id),
						className: [
							"shrink-0 snap-start inline-flex items-center gap-1.5 min-h-[40px] px-2.5 py-1.5 rounded-xl border transition-colors duration-150 focus-visible:outline-none",
							selected ? "bg-subtle border-shutter ring-1 ring-shutter/35 text-ink" : "bg-surface border-hairline hover:border-hairline-strong text-muted hover:text-ink",
							disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
						].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutPreviewGraphic, {
							layout,
							selected,
							className: "h-6 w-auto shrink-0"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: ["text-xs whitespace-nowrap", selected ? "font-semibold text-shutter" : "font-medium"].join(" "),
							children: getShortLayoutName(layout.id)
						})]
					}, layout.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				disabled,
				"aria-label": "All layouts",
				title: "All layouts",
				"data-testid": "booth-layout-sheet-trigger",
				onClick: () => setSheetOpen(true),
				className: "shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-muted hover:text-ink hover:border-hairline-strong transition-colors cursor-pointer",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, {
					className: "w-4 h-4",
					"aria-hidden": "true"
				})
			}),
			sheetOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4",
				role: "presentation",
				onMouseDown: (e) => {
					if (e.target === e.currentTarget) setSheetOpen(false);
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "dialog",
					"aria-modal": "true",
					"aria-label": "Choose a layout",
					className: "w-full sm:max-w-lg max-h-[82dvh] overflow-y-auto bg-surface border-t sm:border border-hairline rounded-t-3xl sm:rounded-2xl p-4 pb-6 space-y-3 shadow-overlay",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-1 rounded-full bg-hairline-strong mx-auto sm:hidden",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-base font-semibold text-ink",
								children: [
									"Choose a layout (",
									PHOTOBOOTH_LAYOUTS.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Close layouts",
								onClick: () => setSheetOpen(false),
								className: "inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "w-4 h-4",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
							children: PHOTOBOOTH_LAYOUTS.map((layout) => {
								const selected = layout.id === selectedLayoutId;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": selected,
									onClick: () => {
										onSelectLayout(layout.id);
										setSheetOpen(false);
									},
									className: ["rounded-xl border p-2.5 flex flex-col items-center justify-between gap-2 transition-colors cursor-pointer", selected ? "bg-subtle border-shutter ring-1 ring-shutter/35" : "bg-canvas border-hairline hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutPreviewGraphic, {
										layout,
										selected,
										className: "h-11 w-auto"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-center",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-ink leading-tight",
											children: getShortLayoutName(layout.id)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-muted",
											children: layout.aspectRatioLabel
										})]
									})]
								}, layout.id);
							})
						})
					]
				})
			}) : null
		]
	});
}
// src/components/photobooth/PhotoboothCapturePanel.tsx
function captureStateToneClass(state) {
	if (state === "ready" || state === "completed" || state === "reviewing") return "text-success";
	if (state === "countdown" || state === "capturing" || state === "retaking") return "text-shutter";
	if (state === "preparing" || state === "waiting_for_participant") return "text-warning";
	if (state === "failed" || state === "participant_disconnected") return "text-danger";
	return "text-ink";
}
function PhotoboothCapturePanel({ mode, coordinator, snapshot, compositionService, sessionId, coParticipantUserId, peerDisplayName = "your friend", dataChannelOpen, localCameraEnabled, isDarkroom, dualSplit, onDualSplitChange, onEnableCameraClick, onOpenInStudio, reviewOnly = false, boothFrameId = "none", boothFilterId = "original", frameAssetCache, onBackToCamera, virtualStudio = null }) {
	const [composition, setComposition] = (0, import_react.useState)(null);
	const [composing, setComposing] = (0, import_react.useState)(false);
	const [composeError, setComposeError] = (0, import_react.useState)(null);
	const [localNotice, setLocalNotice] = (0, import_react.useState)(null);
	const [savePayload, setSavePayload] = (0, import_react.useState)(null);
	const [internalDualSplit, setInternalDualSplit] = (0, import_react.useState)("auto");
	const activeDualSplit = dualSplit ?? internalDualSplit;
	const handleSelectDualSplit = (next) => {
		setInternalDualSplit(next);
		onDualSplitChange?.(next);
	};
	const activeLayout = (0, import_react.useMemo)(() => getPhotoboothLayout(snapshot.layoutId), [snapshot.layoutId]);
	const canEditLayout = snapshot.state === "idle" || snapshot.state === "completed" || snapshot.state === "cancelled" || snapshot.state === "failed";
	const canEditCountdown = canEditLayout || snapshot.state === "reviewing";
	const capturedShotsFingerprint = (0, import_react.useMemo)(() => snapshot.shots.map((s) => `${s.shotId}:${s.attempt}:${s.status}:${s.localFrame?.id ?? "none"}:${s.remotePreviewFrame?.id ?? "none"}`).join("|"), [snapshot.shots]);
	const hasAnyCapturedFrame = (0, import_react.useMemo)(() => snapshot.shots.some((s) => Boolean(s.localFrame || s.remotePreviewFrame)), [snapshot.shots]);
	const studioFingerprint = (0, import_react.useMemo)(() => buildVirtualStudioFingerprint(virtualStudio), [virtualStudio]);
	const runComposition = (0, import_react.useCallback)(async () => {
		if (!hasAnyCapturedFrame) {
			setComposition(null);
			return;
		}
		setComposing(true);
		setComposeError(null);
		try {
			const result = await compositionService.compose({
				layoutId: snapshot.layoutId,
				shots: snapshot.shots,
				darkroomStyle: isDarkroom,
				dualSplit: activeDualSplit,
				boothFrameId,
				frameAssetCache,
				virtualStudio
			});
			setComposition(result);
		} catch (err) {
			setComposeError(err instanceof Error ? err.message : "Could not build your photo right now.");
		} finally {
			setComposing(false);
		}
	}, [
		hasAnyCapturedFrame,
		compositionService,
		snapshot.layoutId,
		snapshot.shots,
		isDarkroom,
		activeDualSplit,
		boothFrameId,
		frameAssetCache,
		virtualStudio
	]);
	(0, import_react.useEffect)(() => {
		if ((snapshot.state === "reviewing" || snapshot.state === "completed") && hasAnyCapturedFrame) runComposition();
		else if (snapshot.shots.length === 0) {
			setComposition(null);
			setComposeError(null);
		}
	}, [
		snapshot.state,
		capturedShotsFingerprint,
		studioFingerprint,
		boothFrameId,
		hasAnyCapturedFrame,
		isDarkroom,
		runComposition,
		snapshot.shots.length
	]);
	const handleSelectLayout = (layoutId) => {
		setLocalNotice(null);
		coordinator.setLayout(layoutId);
	};
	const handleSelectCountdown = (seconds) => {
		setLocalNotice(null);
		coordinator.setCountdownSeconds(seconds);
	};
	const handlePrepareOrStart = () => {
		setLocalNotice(null);
		if (mode === "solo") {
			if (!localCameraEnabled) {
				setLocalNotice("Turn on your camera first.");
				return;
			}
			const prep = coordinator.prepareSequence({
				layoutId: snapshot.layoutId,
				countdownSeconds: snapshot.countdownSeconds
			});
			if (!prep.ok) {
				setLocalNotice(prep.error ?? "Could not start photo capture.");
				return;
			}
			const readyRes = coordinator.setLocalReady(true);
			if (!readyRes.ok) setLocalNotice(readyRes.error ?? "Could not start countdown.");
			return;
		}
		const res = coordinator.prepareSequence({
			layoutId: snapshot.layoutId,
			countdownSeconds: snapshot.countdownSeconds
		});
		if (!res.ok) setLocalNotice(res.error ?? "Could not start capture.");
	};
	const handleToggleReady = () => {
		setLocalNotice(null);
		const res = coordinator.setLocalReady(!snapshot.localReady);
		if (!res.ok) setLocalNotice(res.error ?? "Could not update ready status.");
	};
	const handleRequestRetake = (shotIndex) => {
		setLocalNotice(null);
		const res = coordinator.requestRetake(shotIndex, snapshot.countdownSeconds);
		if (!res.ok) setLocalNotice(res.error ?? "Could not retake this photo.");
	};
	const statusLine = (() => {
		if (snapshot.state === "waiting_for_participant") return `Waiting for ${peerDisplayName}...`;
		if (snapshot.state === "preparing") {
			if (snapshot.localReady && !snapshot.remoteReady) return `Waiting for ${peerDisplayName}...`;
			if (!snapshot.localReady && snapshot.remoteReady) return `${peerDisplayName} is ready. Tap Ready to start.`;
			return "Tap Ready when you are set.";
		}
		if (snapshot.state === "ready") return "Starting countdown...";
		if (snapshot.state === "reviewing" || snapshot.state === "completed") return "Your photo is ready!";
		if (mode === "dual" && !dataChannelOpen) return `Connecting with ${peerDisplayName}...`;
		return "Choose a layout.";
	})();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-labelledby": reviewOnly ? "photobooth-review-heading" : "photobooth-engine-heading",
		className: "space-y-4",
		"data-testid": "photobooth-capture-panel",
		children: [
			!reviewOnly ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
				padding: "md",
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-baseline justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "photobooth-engine-heading",
							className: "font-display text-base font-semibold text-ink",
							children: mode === "dual" ? "Take Photos Together" : "Take Photos"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-xs font-medium ${captureStateToneClass(snapshot.state)}`,
							children: statusLine
						})]
					}),
					mode === "dual" && snapshot.pendingPrepareInvite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "info",
						title: `${peerDisplayName} wants to take a photo`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								getShortLayoutName(snapshot.pendingPrepareInvite.layoutId),
								" ·",
								" ",
								snapshot.pendingPrepareInvite.countdownSeconds === 0 ? "No timer" : `${snapshot.pendingPrepareInvite.countdownSeconds}s timer`
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "primary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }),
									onClick: () => coordinator.respondToPrepare(true),
									children: "Ready"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
									onClick: () => coordinator.respondToPrepare(false, "Not ready right now."),
									children: "Not Now"
								})]
							})]
						})
					}) : null,
					mode === "dual" && snapshot.pendingRetakeInvite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "warning",
						title: `Retake Photo ${snapshot.pendingRetakeInvite.shotIndex + 1}?`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [peerDisplayName, " asked to retake this shot."] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "primary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }),
									onClick: () => coordinator.respondToRetake(true),
									children: "Retake"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
									onClick: () => coordinator.respondToRetake(false, "Let us keep this photo."),
									children: "Keep Photo"
								})]
							})]
						})
					}) : null,
					snapshot.error || localNotice ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Camera needed",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: snapshot.error || localNotice }), !localCameraEnabled && onEnableCameraClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "secondary",
								onClick: onEnableCameraClick,
								children: "Turn On Camera"
							}) : null]
						})
					}) : null,
					snapshot.syncWarning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "warning",
						title: "Timing notice",
						children: snapshot.syncWarning
					}) : null,
					snapshot.lastCancelReason && (snapshot.state === "cancelled" || snapshot.state === "idle") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "info",
						title: "Canceled",
						children: snapshot.lastCancelReason
					}) : null,
					(snapshot.state === "countdown" || snapshot.state === "capturing") && snapshot.activeShotIndex !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "status",
						"aria-live": "assertive",
						className: "rounded-2xl border-2 border-shutter bg-subtle p-3.5 flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-12 h-12 rounded-xl bg-shutter text-shutter-ink flex items-center justify-center font-display text-2xl font-bold shrink-0",
								children: snapshot.state === "capturing" ? "●" : snapshot.countdownDisplaySecond === 0 ? "GO" : snapshot.countdownDisplaySecond ?? snapshot.countdownSeconds
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-medium text-shutter",
									children: [
										"Photo ",
										snapshot.activeShotIndex + 1,
										" of ",
										snapshot.shotCount
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-display text-sm font-semibold text-ink",
									children: snapshot.state === "capturing" ? "Taking photo..." : snapshot.countdownDisplaySecond === 0 ? "Smile!" : `Get ready — ${snapshot.countdownDisplaySecond}s`
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "destructive",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
							onClick: () => coordinator.cancelSequence("Canceled."),
							children: "Cancel"
						})]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-muted",
									children: "Layout"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-ink",
									children: getShortLayoutName(snapshot.layoutId)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothLayoutPicker, {
									variant: "strip",
									selectedLayoutId: snapshot.layoutId,
									onSelectLayout: handleSelectLayout,
									disabled: !canEditLayout
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden sm:block",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothLayoutPicker, {
									variant: "grid",
									columnsClassName: "grid-cols-4 lg:grid-cols-8",
									selectedLayoutId: snapshot.layoutId,
									onSelectLayout: handleSelectLayout,
									disabled: !canEditLayout
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-3 border-t border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-end gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1 text-xs font-medium text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Timer" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center gap-1.5",
									role: "group",
									"aria-label": "Countdown timer",
									children: SUPPORTED_COUNTDOWNS.map((sec) => {
										const active = snapshot.countdownSeconds === sec;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: !canEditCountdown,
											"aria-pressed": active,
											onClick: () => handleSelectCountdown(sec),
											className: [
												"min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap",
												active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong",
												!canEditCountdown ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
											].join(" "),
											children: sec === 0 ? "Off" : `${sec}s`
										}, sec);
									})
								})]
							}), mode === "dual" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1 text-xs font-medium text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Frame" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center gap-1.5",
									role: "group",
									"aria-label": "Dual photo framing",
									children: [
										{
											id: "auto",
											label: "Auto"
										},
										{
											id: "stacked",
											label: "Stacked"
										},
										{
											id: "side_by_side",
											label: "Side"
										}
									].map((opt) => {
										const active = activeDualSplit === opt.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-pressed": active,
											onClick: () => handleSelectDualSplit(opt.id),
											className: ["min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
											children: opt.label
										}, opt.id);
									})
								})]
							}) : null]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								(snapshot.state === "idle" || snapshot.state === "cancelled" || snapshot.state === "failed" || snapshot.state === "completed") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "primary",
									disabled: mode === "dual" ? !dataChannelOpen : !localCameraEnabled,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
									onClick: handlePrepareOrStart,
									children: "Take Photo"
								}),
								snapshot.state === "waiting_for_participant" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
									onClick: () => coordinator.cancelSequence("Canceled."),
									children: "Cancel"
								}),
								(snapshot.state === "preparing" || snapshot.state === "ready") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: snapshot.localReady ? "secondary" : "primary",
									icon: snapshot.localReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-success" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }),
									onClick: handleToggleReady,
									children: snapshot.localReady ? "Ready" : "Ready"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" }),
									onClick: () => coordinator.cancelSequence("Canceled."),
									children: "Cancel"
								})] }),
								snapshot.state === "reviewing" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "primary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }),
									onClick: () => coordinator.confirmCompleted(),
									children: "Keep Photo"
								}),
								(snapshot.state === "reviewing" || snapshot.state === "completed" || snapshot.state === "cancelled" || snapshot.state === "failed") && snapshot.shots.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-4 h-4" }),
									onClick: () => coordinator.restartSequence(),
									children: "Try Again"
								})
							]
						})]
					})
				]
			}) : null,
			snapshot.shots.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [reviewOnly ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [mode === "dual" && snapshot.pendingRetakeInvite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "warning",
						title: `Retake Photo ${snapshot.pendingRetakeInvite.shotIndex + 1}?`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [peerDisplayName, " asked to retake this shot."] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "primary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }),
									onClick: () => coordinator.respondToRetake(true),
									children: "Retake"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
									onClick: () => coordinator.respondToRetake(false, "Let us keep this photo."),
									children: "Keep Photo"
								})]
							})]
						})
					}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "photobooth-review-heading",
							className: "font-display text-lg font-semibold text-ink",
							children: "Your photo is ready!"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Keep it, retake any shot, or open it in Studio."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								onBackToCamera ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
									onClick: onBackToCamera,
									children: "Camera"
								}) : null,
								snapshot.state === "reviewing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "primary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }),
									onClick: () => coordinator.confirmCompleted(),
									children: "Keep Photo"
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-4 h-4" }),
									onClick: () => coordinator.restartSequence(),
									children: "Try Again"
								})
							]
						})]
					})]
				}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "lg:col-span-5 lg:order-2 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-display text-base font-semibold text-ink",
									children: activeLayout.name
								}), hasAnyCapturedFrame ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									loading: composing,
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5" }),
									onClick: () => void runComposition(),
									children: "Refresh"
								}) : null]
							}),
							composeError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
								tone: "danger",
								title: "Preview error",
								children: composeError
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl bg-subtle border border-hairline p-4 flex items-center justify-center min-h-[240px]",
								children: composition ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: composition.objectUrl,
									alt: `Composed ${activeLayout.name} photo`,
									className: "max-h-[420px] w-auto rounded-lg shadow-sm border border-hairline",
									"data-testid": "composed-layout-preview"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-center space-y-2 max-w-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutPreviewGraphic, {
										layout: activeLayout,
										selected: true,
										className: "h-16 w-auto mx-auto opacity-75"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted",
										children: composing ? "Preparing your photo..." : "Your photo will appear here."
									})]
								})
							}),
							composition ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "primary",
										className: "w-full",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, { className: "w-4 h-4" }),
										onClick: () => {
											const sourceBlobs = snapshot.shots.map((s) => s.localFrame?.blob ?? s.remotePreviewFrame?.blob ?? null).filter((b) => Boolean(b));
											const captureRecipe = boothFrameId !== "none" || boothFilterId !== "original" ? {
												...createInitialRecipe(snapshot.layoutId, isDarkroom),
												frameId: boothFrameId !== "none" ? "none" : isDarkroom ? "darkroom_obsidian" : "classic_matte",
												boothFrameId,
												boothFilterId
											} : null;
											setSavePayload({
												getPrimaryBlob: async () => composition.blob,
												sourceBlobs,
												layoutId: snapshot.layoutId,
												captureMode: mode,
												mediaCategory: "photobooth_composition",
												sessionId: mode === "dual" ? sessionId ?? null : null,
												coParticipantUserId: mode === "dual" ? coParticipantUserId ?? null : null,
												peerDisplayName: mode === "dual" ? peerDisplayName : void 0,
												editRecipe: captureRecipe
											});
										},
										"data-testid": "booth-save-to-gallery-btn",
										children: "Save to Gallery"
									}), onOpenInStudio ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "secondary",
										className: "w-full",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-4 h-4" }),
										onClick: onOpenInStudio,
										"data-testid": "open-in-studio-btn",
										children: "Edit in Studio"
									}) : null]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted",
									children: "Saved privately to your gallery until you choose to share."
								})]
							}) : null
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "md",
						className: "lg:col-span-7 lg:order-1 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "font-display text-base font-semibold text-ink",
								children: [
									"Shots (",
									snapshot.shots.filter((s) => s.status === "captured").length,
									"/",
									snapshot.shots.length,
									")"
								]
							}), localNotice && reviewOnly ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-danger",
								children: localNotice
							}) : null]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: snapshot.shots.map((shot) => {
								const canRetake = (snapshot.state === "reviewing" || snapshot.state === "completed") && localCameraEnabled && (mode === "solo" || dataChannelOpen);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-hairline bg-subtle p-2.5 space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-ink",
												children: ["Photo ", shot.shotIndex + 1]
											}), canRetake ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleRequestRetake(shot.shotIndex),
												className: "inline-flex items-center gap-1 text-shutter hover:underline font-medium cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
													className: "w-3 h-3",
													"aria-hidden": "true"
												}), "Retake"]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-muted capitalize",
												children: shot.status
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: mode === "dual" ? "grid grid-cols-2 gap-1.5" : "",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative aspect-[4/3] rounded-lg overflow-hidden bg-surface border border-hairline flex items-center justify-center",
												children: [shot.localFrame ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: shot.localFrame.objectUrl,
													alt: `Photo ${shot.shotIndex + 1}`,
													className: "w-full h-full object-cover"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs text-muted px-2 text-center",
													children: shot.status === "countdown" ? "Ready..." : shot.status === "capturing" ? "Taking..." : shot.error ? "Try again" : "Waiting"
												}), mode === "dual" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-white",
													children: "You"
												}) : null]
											}), mode === "dual" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative aspect-[4/3] rounded-lg overflow-hidden bg-surface border border-hairline flex items-center justify-center",
												children: [shot.remotePreviewFrame ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: shot.remotePreviewFrame.objectUrl,
													alt: `Photo ${shot.shotIndex + 1} ${peerDisplayName}`,
													className: "w-full h-full object-cover"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs text-muted px-2 text-center",
													children: shot.status === "captured" ? "Camera off" : "Waiting"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-white truncate max-w-[90%]",
													children: peerDisplayName
												})]
											}) : null]
										}),
										shot.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-danger flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
												className: "w-3.5 h-3.5 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: shot.error })]
										}) : null
									]
								}, shot.shotId);
							})
						})]
					})]
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SaveToGalleryModal, {
				open: Boolean(savePayload),
				payload: savePayload,
				onClose: () => setSavePayload(null)
			})
		]
	});
}
// src/components/photobooth/CameraFramingGuide.tsx
/**
* Non-interactive live studio viewfinder overlay that dims areas outside the
* active photobooth layout's center crop so subjects stay naturally centered
* before the shutter fires.
*/
function CameraFramingGuide({ layoutId, mode, dualSplit = "auto", previewAspect = 16 / 9, slotIndex = 0 }) {
	const guide = (0, import_react.useMemo)(() => {
		const layout = getPhotoboothLayout(layoutId);
		const idx = typeof slotIndex === "number" && slotIndex >= 0 && slotIndex < layout.slots.length ? slotIndex : 0;
		const slotSpec = layout.slots[idx] ?? layout.slots[0];
		const slotW = slotSpec.w * layout.canvasWidth;
		const slotH = slotSpec.h * layout.canvasHeight;
		return computePreviewCropGuide({
			previewAspect,
			slotWidth: slotW,
			slotHeight: slotH,
			mode,
			dualSplit
		});
	}, [
		layoutId,
		mode,
		dualSplit,
		previewAspect,
		slotIndex
	]);
	const rightPct = Math.max(0, 100 - guide.leftPct - guide.widthPct);
	const bottomPct = Math.max(0, 100 - guide.topPct - guide.heightPct);
	const hasVisibleCrop = guide.widthPct < 98.5 || guide.heightPct < 98.5;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"aria-hidden": "true",
		className: "absolute inset-0 z-15 pointer-events-none select-none overflow-hidden",
		children: [
			guide.topPct > .5 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-x-0 top-0 bg-black/45 transition-all duration-200",
				style: { height: `${guide.topPct}%` }
			}) : null,
			bottomPct > .5 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-x-0 bottom-0 bg-black/45 transition-all duration-200",
				style: { height: `${bottomPct}%` }
			}) : null,
			guide.leftPct > .5 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute left-0 bg-black/45 transition-all duration-200",
				style: {
					top: `${guide.topPct}%`,
					height: `${guide.heightPct}%`,
					width: `${guide.leftPct}%`
				}
			}) : null,
			rightPct > .5 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute right-0 bg-black/45 transition-all duration-200",
				style: {
					top: `${guide.topPct}%`,
					height: `${guide.heightPct}%`,
					width: `${rightPct}%`
				}
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute border border-white/60 transition-all duration-200",
				style: {
					left: `${guide.leftPct}%`,
					top: `${guide.topPct}%`,
					width: `${guide.widthPct}%`,
					height: `${guide.heightPct}%`
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 border-white" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 border-white" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 border-white" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 border-white" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-white/75 bg-white/25" }),
					hasVisibleCrop ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-black/65 text-[10px] font-mono text-white/95 whitespace-nowrap",
						children: "Keep centered in frame"
					}) : null
				]
			})
		]
	});
}
// src/components/photobooth/LiveCameraEffectCanvas.tsx
/**
* Real-time WebcamToy-style live preview canvas layered seamlessly over the live `<video>` stream.
* - Zero CPU overhead when `effectId === 'none'` or `active === false`.
* - Separates hardware-accelerated GPU canvas (`quadcam`, mirrors, kaleidoscope, 9-cam, flip)
*   from `willReadFrequently` pixel-pipeline canvas so GPU effects stay razor-sharp at native HD.
* - Uses DPR-aware resolution + gentle adaptive pacing so effects stay crisp without starving WebRTC.
*/
function LiveCameraEffectCanvas({ videoRef, effectId, active, mirrored = false, cssFilter = "none", maxPreviewWidth = 1280, targetFps = 30 }) {
	const canvasRef = (0, import_react.useRef)(null);
	const scratchRef = (0, import_react.useRef)({
		scratchCanvas: null,
		srcBuffer: null,
		lumBuffer: null
	});
	const gpuFastPath = isGpuFastPathEffect(effectId);
	(0, import_react.useEffect)(() => {
		if (!active || effectId === "none") {
			const scratch = scratchRef.current;
			if (scratch.scratchCanvas) {
				scratch.scratchCanvas.width = 0;
				scratch.scratchCanvas.height = 0;
				scratch.scratchCanvas = null;
			}
			scratch.srcBuffer = null;
			scratch.lumBuffer = null;
			return;
		}
		let rafId = 0;
		let lastRenderMs = 0;
		let cancelled = false;
		const baseIntervalMs = Math.max(16, Math.round(1e3 / Math.max(10, targetFps)));
		let dynamicIntervalMs = baseIntervalMs;
		let adaptiveScale = 1;
		let slowFrameStreak = 0;
		let fastFrameStreak = 0;
		const renderFrame = (now) => {
			if (cancelled) return;
			rafId = window.requestAnimationFrame(renderFrame);
			if (typeof document !== "undefined" && document.hidden) return;
			if (now - lastRenderMs < dynamicIntervalMs) return;
			const video = videoRef.current;
			const canvas = canvasRef.current;
			if (!video || !canvas || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) return;
			lastRenderMs = now;
			const frameStart = performance.now();
			const { width: w, height: h } = computeCrispPreviewDimensions({
				videoWidth: video.videoWidth,
				videoHeight: video.videoHeight,
				effectId,
				maxPreviewWidth,
				displayWidth: canvas.clientWidth,
				displayHeight: canvas.clientHeight,
				devicePixelRatio: typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
				adaptiveScale
			});
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
			const ctx = gpuFastPath ? canvas.getContext("2d", { alpha: false }) : canvas.getContext("2d", {
				willReadFrequently: true,
				alpha: false
			});
			if (!ctx) return;
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			ctx.save();
			if (mirrored) {
				ctx.translate(w, 0);
				ctx.scale(-1, 1);
			}
			ctx.drawImage(video, 0, 0, w, h);
			ctx.restore();
			applyCameraEffectToCanvas(ctx, w, h, effectId, scratchRef.current);
			const elapsed = performance.now() - frameStart;
			if (elapsed > 22) {
				slowFrameStreak += 1;
				fastFrameStreak = 0;
				dynamicIntervalMs = Math.min(90, Math.round(elapsed * 2.4));
				if (!gpuFastPath && slowFrameStreak >= 4 && adaptiveScale > .65) {
					adaptiveScale = Math.max(.65, Number((adaptiveScale - .1).toFixed(2)));
					slowFrameStreak = 0;
				}
			} else {
				slowFrameStreak = 0;
				dynamicIntervalMs = baseIntervalMs;
				if (elapsed < 10 && adaptiveScale < 1) {
					fastFrameStreak += 1;
					if (fastFrameStreak >= 20) {
						adaptiveScale = Math.min(1, Number((adaptiveScale + .1).toFixed(2)));
						fastFrameStreak = 0;
					}
				}
			}
		};
		rafId = window.requestAnimationFrame(renderFrame);
		return () => {
			cancelled = true;
			if (rafId) window.cancelAnimationFrame(rafId);
		};
	}, [
		active,
		effectId,
		gpuFastPath,
		mirrored,
		videoRef,
		maxPreviewWidth,
		targetFps
	]);
	(0, import_react.useEffect)(() => {
		const scratch = scratchRef.current;
		return () => {
			if (scratch.scratchCanvas) {
				scratch.scratchCanvas.width = 0;
				scratch.scratchCanvas.height = 0;
				scratch.scratchCanvas = null;
			}
			scratch.srcBuffer = null;
			scratch.lumBuffer = null;
		};
	}, []);
	if (!active || effectId === "none") return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
		ref: canvasRef,
		"aria-hidden": "true",
		"data-testid": "booth-effect-canvas",
		style: { filter: cssFilter },
		className: "absolute inset-0 w-full h-full object-cover bg-black pointer-events-none select-none z-10"
	}, gpuFastPath ? "gpu-effect-canvas" : "cpu-effect-canvas");
}
// src/components/photobooth/UnifiedCameraTopBar.tsx
var TONE_DOT = {
	neutral: "bg-muted",
	success: "bg-emerald-500",
	warning: "bg-warning",
	danger: "bg-danger"
};
/**
* Compact, single-row top bar shared across Solo Photobooth, Together Booth, and Random Match.
* Keeps navigation, session status, chat toggle, and safety actions immediately accessible
* without consuming vertical camera space.
*/
function UnifiedCameraTopBar({ mode, title, statusText, statusTone = "neutral", isRandomMatch = false, onBackOrLeave, backOrLeaveLabel, leaveBusy = false, mirrored, onToggleMirror, showGuide, onToggleGuide, isDarkroom, onToggleTheme, devices = [], selectedDeviceId, onSelectDevice, deviceSwitchDisabled = false, chatOpen = false, unreadChatCount = 0, onToggleChat, onNextMatch, nextMatchBusy = false, onReport, onBlock, onOpenConnectionInfo }) {
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const menuRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!menuOpen) return;
		const handleOutside = (e) => {
			if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
		};
		const handleKey = (e) => {
			if (e.key === "Escape") setMenuOpen(false);
		};
		window.addEventListener("mousedown", handleOutside);
		window.addEventListener("keydown", handleKey);
		return () => {
			window.removeEventListener("mousedown", handleOutside);
			window.removeEventListener("keydown", handleKey);
		};
	}, [menuOpen]);
	const leaveText = backOrLeaveLabel ?? (mode === "dual" ? "Leave Booth" : "Back");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "shrink-0 h-11 flex items-center justify-between gap-2 px-1",
		"data-testid": "unified-camera-topbar",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2 min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled: leaveBusy,
				onClick: onBackOrLeave,
				"aria-label": leaveText,
				"data-testid": "workspace-leave-btn",
				className: "inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink hover:border-hairline-strong transition-colors cursor-pointer shrink-0 disabled:opacity-50",
				children: [mode === "dual" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
					className: "w-3.5 h-3.5 text-danger",
					"aria-hidden": "true"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
					className: "w-3.5 h-3.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden sm:inline",
					children: leaveText
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 leading-tight",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-sm sm:text-base font-semibold text-ink truncate",
						children: title
					}), isRandomMatch ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "hidden xs:inline-block text-[10px] font-medium text-shutter shrink-0",
						children: "· Match"
					}) : null]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `w-1.5 h-1.5 rounded-full shrink-0 ${TONE_DOT[statusTone]}`,
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-muted truncate",
						"data-testid": "workspace-status-text",
						children: statusText
					})]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1.5 shrink-0",
			children: [
				mode === "dual" && isRandomMatch && onNextMatch ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: nextMatchBusy,
					onClick: onNextMatch,
					"data-testid": "workspace-next-match-btn",
					className: "inline-flex items-center gap-1 h-9 px-2.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink hover:border-hairline-strong transition-colors cursor-pointer disabled:opacity-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shuffle, {
						className: "w-3.5 h-3.5 text-shutter",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Next" })]
				}) : null,
				mode === "dual" && onToggleChat ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-pressed": chatOpen,
					"aria-label": chatOpen ? "Close chat" : "Open chat",
					"data-testid": "workspace-chat-toggle-btn",
					onClick: onToggleChat,
					className: ["relative inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer", chatOpen ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline",
							children: "Chat"
						}),
						!chatOpen && unreadChatCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-shutter text-shutter-ink text-[10px] font-bold flex items-center justify-center",
							"data-testid": "workspace-chat-unread-badge",
							children: unreadChatCount > 9 ? "9+" : unreadChatCount
						}) : null
					]
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": mirrored,
					"aria-label": "Mirror camera",
					title: "Mirror camera",
					onClick: onToggleMirror,
					className: ["hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer", mirrored ? "bg-subtle text-ink border-hairline-strong" : "bg-surface text-muted border-hairline hover:text-ink"].join(" "),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal2, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": showGuide,
					"aria-label": "Toggle framing guide",
					title: "Framing guide",
					onClick: onToggleGuide,
					className: ["hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer", showGuide ? "bg-subtle text-ink border-hairline-strong" : "bg-surface text-muted border-hairline hover:text-ink"].join(" "),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Grid2x2, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					ref: menuRef,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-expanded": menuOpen,
						"aria-haspopup": "menu",
						"aria-label": "Booth and safety menu",
						"data-testid": "workspace-menu-btn",
						onClick: () => setMenuOpen((v) => !v),
						className: "inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-ink hover:border-hairline-strong transition-colors cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}), menuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "menu",
						"data-testid": "workspace-menu-popover",
						className: "absolute right-0 mt-1.5 w-60 rounded-2xl bg-surface border border-hairline shadow-xl p-1.5 z-50 space-y-1",
						children: [
							devices.length > 1 && onSelectDevice ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-2 py-1.5 border-b border-hairline",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									htmlFor: "workspace-camera-select",
									className: "flex items-center gap-1.5 text-[11px] font-medium text-muted mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Camera" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									id: "workspace-camera-select",
									value: selectedDeviceId ?? "",
									disabled: deviceSwitchDisabled,
									onChange: (e) => {
										onSelectDevice(e.target.value);
										setMenuOpen(false);
									},
									className: "w-full h-8 rounded-lg bg-canvas border border-hairline px-2 text-xs text-ink",
									children: devices.map((dev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: dev.deviceId,
										children: dev.label
									}, dev.deviceId))
								})]
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onToggleMirror();
									setMenuOpen(false);
								},
								className: "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal2, {
										className: "w-3.5 h-3.5 text-muted",
										"aria-hidden": "true"
									}), "Mirror camera"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-muted",
									children: mirrored ? "On" : "Off"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onToggleGuide();
									setMenuOpen(false);
								},
								className: "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Grid2x2, {
										className: "w-3.5 h-3.5 text-muted",
										"aria-hidden": "true"
									}), "Framing guide"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-muted",
									children: showGuide ? "On" : "Off"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onToggleTheme();
									setMenuOpen(false);
								},
								className: "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-center gap-2",
									children: [isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
										className: "w-3.5 h-3.5 text-muted",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
										className: "w-3.5 h-3.5 text-muted",
										"aria-hidden": "true"
									}), isDarkroom ? "Light studio" : "Darkroom mode"]
								})
							}),
							mode === "dual" && onOpenConnectionInfo ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "menuitem",
								onClick: () => {
									onOpenConnectionInfo();
									setMenuOpen(false);
								},
								className: "w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
									className: "w-3.5 h-3.5 text-muted",
									"aria-hidden": "true"
								}), "Connection status"]
							}) : null,
							mode === "dual" && (onReport || onBlock) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-1 mt-1 border-t border-hairline space-y-0.5",
								children: [onReport ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "menuitem",
									"data-testid": "workspace-menu-report-btn",
									onClick: () => {
										setMenuOpen(false);
										onReport();
									},
									className: "w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {
										className: "w-3.5 h-3.5 text-warning",
										"aria-hidden": "true"
									}), "Report user"]
								}) : null, onBlock ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "menuitem",
									"data-testid": "workspace-menu-block-btn",
									onClick: () => {
										setMenuOpen(false);
										onBlock();
									},
									className: "w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-danger hover:bg-subtle transition-colors cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldBan, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), "Block user"]
								}) : null]
							}) : null,
							mode === "dual" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "pt-1 mt-1 border-t border-hairline",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "menuitem",
									onClick: () => {
										setMenuOpen(false);
										onBackOrLeave();
									},
									className: "w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-danger hover:bg-subtle transition-colors cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), "Leave Booth"]
								})
							}) : null
						]
					}) : null]
				})
			]
		})]
	});
}
// src/components/photobooth/BoothEffectStrip.tsx
function EffectThumbnailIcon({ effect }) {
	const c = effect.accentHex;
	switch (effect.id) {
		case "none": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "6",
				y: "6",
				width: "36",
				height: "24",
				rx: "5",
				fill: "none",
				stroke: "#fff",
				strokeWidth: "2.2",
				opacity: "0.85"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "24",
				cy: "18",
				r: "3.5",
				fill: "#fff",
				opacity: "0.9"
			})]
		});
		case "fisheye": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "13",
					fill: "none",
					stroke: "#fff",
					strokeWidth: "2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "24",
					cy: "18",
					rx: "6.5",
					ry: "13",
					fill: "none",
					stroke: c,
					strokeWidth: "1.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "24",
					cy: "18",
					rx: "13",
					ry: "6.5",
					fill: "none",
					stroke: c,
					strokeWidth: "1.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "3",
					fill: "#fff"
				})
			]
		});
		case "quadcam": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "7",
					y: "5",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#fff",
					opacity: "0.92"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "26",
					y: "5",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#fff",
					opacity: "0.72"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "7",
					y: "20",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#fff",
					opacity: "0.72"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "26",
					y: "20",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#fff",
					opacity: "0.92"
				})
			]
		});
		case "grid_3x3": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				0,
				1,
				2
			].map((r) => [
				0,
				1,
				2
			].map((col) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: 8 + col * 11.5,
				y: 5 + r * 9.2,
				width: "9",
				height: "7",
				rx: "1.5",
				fill: (r + col) % 2 === 0 ? "#fff" : c,
				opacity: (r + col) % 2 === 0 ? .92 : .85
			}, `${r}-${col}`)))
		});
		case "pop_art": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "7",
					y: "5",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#FF70B2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "26",
					y: "5",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#4CECE0"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "7",
					y: "20",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#FFE048"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "26",
					y: "20",
					width: "15",
					height: "11",
					rx: "2.5",
					fill: "#B2FC6E"
				})
			]
		});
		case "mirror_h": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "10,18 20,9 20,27",
					fill: "#fff",
					opacity: "0.92"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "38,18 28,9 28,27",
					fill: c,
					opacity: "0.95"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "24",
					y1: "5",
					x2: "24",
					y2: "31",
					stroke: "#fff",
					strokeWidth: "1.8",
					strokeDasharray: "3 2"
				})
			]
		});
		case "mirror_v": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "24,6 12,15 36,15",
					fill: "#fff",
					opacity: "0.92"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "24,30 12,21 36,21",
					fill: c,
					opacity: "0.95"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "8",
					y1: "18",
					x2: "40",
					y2: "18",
					stroke: "#fff",
					strokeWidth: "1.8",
					strokeDasharray: "3 2"
				})
			]
		});
		case "quad_mirror": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "10,7 21,7 10,16",
					fill: "#fff",
					opacity: "0.92"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "38,7 27,7 38,16",
					fill: c,
					opacity: "0.95"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "10,29 21,29 10,20",
					fill: c,
					opacity: "0.95"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "38,29 27,29 38,20",
					fill: "#fff",
					opacity: "0.92"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "24",
					y1: "5",
					x2: "24",
					y2: "31",
					stroke: "#fff",
					strokeWidth: "1.3",
					opacity: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "8",
					y1: "18",
					x2: "40",
					y2: "18",
					stroke: "#fff",
					strokeWidth: "1.3",
					opacity: "0.6"
				})
			]
		});
		case "kaleidoscope": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
				points: "24,5 31,14 40,18 31,22 24,31 17,22 8,18 17,14",
				fill: c,
				opacity: "0.88",
				stroke: "#fff",
				strokeWidth: "1.5"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "24",
				cy: "18",
				r: "4",
				fill: "#fff"
			})]
		});
		case "bulge": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "24",
				cy: "18",
				r: "11",
				fill: c,
				opacity: "0.35",
				stroke: "#fff",
				strokeWidth: "2.2"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "24",
				cy: "18",
				r: "6",
				fill: "none",
				stroke: "#fff",
				strokeWidth: "1.5",
				strokeDasharray: "2 2"
			})]
		});
		case "pinch": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M9 7 Q24 17 39 7 M9 29 Q24 19 39 29",
					fill: "none",
					stroke: "#fff",
					strokeWidth: "2.2",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M12 6 Q22 18 12 30 M36 6 Q26 18 36 30",
					fill: "none",
					stroke: c,
					strokeWidth: "1.8",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "2.2",
					fill: "#fff"
				})
			]
		});
		case "stretch": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "10",
					width: "36",
					height: "16",
					rx: "8",
					fill: "none",
					stroke: "#fff",
					strokeWidth: "2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M14 18 L10 15 M14 18 L10 21 M34 18 L38 15 M34 18 L38 21",
					stroke: c,
					strokeWidth: "2",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "12",
					y1: "18",
					x2: "36",
					y2: "18",
					stroke: c,
					strokeWidth: "2"
				})
			]
		});
		case "swirl": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M24 18 C24 14, 29 14, 29 18 C29 24, 18 24, 18 18 C18 10, 34 10, 34 18 C34 28, 13 28, 13 18",
				fill: "none",
				stroke: "#fff",
				strokeWidth: "2.2",
				strokeLinecap: "round"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: "24",
				cy: "18",
				r: "2.4",
				fill: c
			})]
		});
		case "tunnel": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "13",
					fill: "none",
					stroke: c,
					strokeWidth: "1.8",
					opacity: "0.65"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "8.5",
					fill: "none",
					stroke: "#fff",
					strokeWidth: "2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "4",
					fill: c,
					opacity: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "7",
					y1: "6",
					x2: "17",
					y2: "13",
					stroke: "#fff",
					strokeWidth: "1.4",
					opacity: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "41",
					y1: "6",
					x2: "31",
					y2: "13",
					stroke: "#fff",
					strokeWidth: "1.4",
					opacity: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "7",
					y1: "30",
					x2: "17",
					y2: "23",
					stroke: "#fff",
					strokeWidth: "1.4",
					opacity: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "41",
					y1: "30",
					x2: "31",
					y2: "23",
					stroke: "#fff",
					strokeWidth: "1.4",
					opacity: "0.6"
				})
			]
		});
		case "dent": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M7 11 Q15 6 24 11 T41 11",
					fill: "none",
					stroke: "#fff",
					strokeWidth: "2.2",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M7 18 Q15 13 24 18 T41 18",
					fill: "none",
					stroke: c,
					strokeWidth: "2.2",
					strokeLinecap: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M7 25 Q15 20 24 25 T41 25",
					fill: "none",
					stroke: "#fff",
					strokeWidth: "2.2",
					strokeLinecap: "round"
				})
			]
		});
		case "thermal": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("radialGradient", {
				id: "thermalThumb",
				cx: "50%",
				cy: "50%",
				r: "60%",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "0%",
						stopColor: "#FEF08A"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "45%",
						stopColor: "#F97316"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "78%",
						stopColor: "#A855F7"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "100%",
						stopColor: "#1E1B4B"
					})
				]
			}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "4",
				y: "4",
				width: "40",
				height: "28",
				rx: "6",
				fill: "url(#thermalThumb)"
			})]
		});
		case "xray": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "5",
					y: "5",
					width: "38",
					height: "26",
					rx: "5",
					fill: "#0B2239",
					stroke: "#38BDF8",
					strokeWidth: "1.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "14",
					r: "5",
					fill: "none",
					stroke: "#BAE6FD",
					strokeWidth: "2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M15 27 C17 21 31 21 33 27",
					fill: "none",
					stroke: "#7DD3FC",
					strokeWidth: "2",
					strokeLinecap: "round"
				})
			]
		});
		case "night_vision": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "5",
					y: "5",
					width: "38",
					height: "26",
					rx: "5",
					fill: "#052E16",
					stroke: "#22C55E",
					strokeWidth: "1.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "7",
					fill: "none",
					stroke: "#4ADE80",
					strokeWidth: "1.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "24",
					y1: "8",
					x2: "24",
					y2: "28",
					stroke: "#4ADE80",
					strokeWidth: "1.2",
					opacity: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "14",
					y1: "18",
					x2: "34",
					y2: "18",
					stroke: "#4ADE80",
					strokeWidth: "1.2",
					opacity: "0.7"
				})
			]
		});
		case "comic_sketch": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "6",
					width: "36",
					height: "24",
					rx: "4",
					fill: "#F8F5EE",
					stroke: "#1E293B",
					strokeWidth: "2.2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M12 24 L20 12 L27 20 L33 14 L38 24",
					fill: "none",
					stroke: "#1E293B",
					strokeWidth: "2",
					strokeLinejoin: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "11",
					y1: "10",
					x2: "17",
					y2: "10",
					stroke: "#1E293B",
					strokeWidth: "1.6"
				})
			]
		});
		case "halftone": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "5",
				y: "5",
				width: "38",
				height: "26",
				rx: "5",
				fill: "#FAF4E8"
			}), [
				12,
				20,
				28,
				36
			].map((cx, i) => [
				11,
				18,
				25
			].map((cy, j) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx,
				cy,
				r: (i + j) % 2 === 0 ? 2.6 : 1.7,
				fill: c
			}, `${i}-${j}`)))]
		});
		case "pixelate": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "8",
					y: "6",
					width: "8",
					height: "8",
					fill: "#FACC15"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "16",
					y: "6",
					width: "8",
					height: "8",
					fill: "#FB923C"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "24",
					y: "6",
					width: "8",
					height: "8",
					fill: "#F43F5E"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "32",
					y: "6",
					width: "8",
					height: "8",
					fill: "#A855F7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "8",
					y: "14",
					width: "8",
					height: "8",
					fill: "#4ADE80"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "16",
					y: "14",
					width: "8",
					height: "8",
					fill: "#38BDF8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "24",
					y: "14",
					width: "8",
					height: "8",
					fill: "#FACC15"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "32",
					y: "14",
					width: "8",
					height: "8",
					fill: "#FB7185"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "8",
					y: "22",
					width: "8",
					height: "8",
					fill: "#6366F1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "16",
					y: "22",
					width: "8",
					height: "8",
					fill: "#2DD4BF"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "24",
					y: "22",
					width: "8",
					height: "8",
					fill: "#A855F7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "32",
					y: "22",
					width: "8",
					height: "8",
					fill: "#FDE047"
				})
			]
		});
		case "rainbow_prism": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
					id: "prismThumb",
					x1: "0%",
					y1: "0%",
					x2: "100%",
					y2: "100%",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "0%",
							stopColor: "#F43F5E"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "33%",
							stopColor: "#FACC15"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "66%",
							stopColor: "#22D3EE"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "100%",
							stopColor: "#A855F7"
						})
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "5",
					y: "5",
					width: "38",
					height: "26",
					rx: "5",
					fill: "url(#prismThumb)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "24,10 32,25 16,25",
					fill: "none",
					stroke: "#fff",
					strokeWidth: "2",
					strokeLinejoin: "round"
				})
			]
		});
		case "retro_crt": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "21",
					cy: "18",
					r: "8",
					fill: "none",
					stroke: "#EF4444",
					strokeWidth: "2.4"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "24",
					cy: "18",
					r: "8",
					fill: "none",
					stroke: "#22C55E",
					strokeWidth: "2.4"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "27",
					cy: "18",
					r: "8",
					fill: "none",
					stroke: "#06B6D4",
					strokeWidth: "2.4"
				})
			]
		});
		case "upside_down": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 48 36",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M16 10 L16 26 M11 21 L16 26 L21 21",
				fill: "none",
				stroke: "#fff",
				strokeWidth: "2.2",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M32 26 L32 10 M27 15 L32 10 L37 15",
				fill: "none",
				stroke: c,
				strokeWidth: "2.2",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			})]
		});
	}
}
/**
* Compact horizontal carousel of 24 WebcamToy-style live camera effects (Fisheye, QuadCam, 9-Cam,
* Pinch, Stretch, Tunnel, Wobble, X-Ray, NightCam, 8-Bit, Pop Dots, Prism, Mirror, etc.).
*/
function BoothEffectStrip({ selectedEffectId, onSelectEffect, disabled = false, compact = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-1.5",
		"data-testid": "booth-effect-strip",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "radiogroup",
			"aria-label": "Camera effects",
			className: "flex items-stretch gap-1.5 overflow-x-auto pb-0.5 pt-0.5 px-0.5 snap-x",
			children: CAMERA_EFFECTS.map((effect) => {
				const selected = effect.id === selectedEffectId;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "radio",
					"aria-checked": selected,
					disabled,
					"data-testid": `booth-effect-${effect.id}`,
					onClick: () => onSelectEffect(effect.id),
					className: [
						"group shrink-0 snap-start flex flex-col items-center gap-1 rounded-xl border transition-all duration-150 focus-visible:outline-none",
						compact ? "w-[68px] p-1" : "w-[76px] p-1.5",
						selected ? "bg-subtle border-shutter ring-1 ring-shutter/35" : "bg-surface border-hairline hover:border-hairline-strong",
						disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
					].join(" "),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: ["w-full rounded-lg overflow-hidden bg-[#18181D] border border-white/10 flex items-center justify-center", compact ? "h-8" : "h-9"].join(" "),
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EffectThumbnailIcon, { effect })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: [
							"w-full text-center leading-tight truncate",
							compact ? "text-[10px]" : "text-[11px]",
							selected ? "font-semibold text-shutter" : "font-medium text-ink-secondary"
						].join(" "),
						children: effect.shortName
					})]
				}, effect.id);
			})
		})
	});
}
// src/components/photobooth/BoothFilterStrip.tsx
/**
* Clean, horizontally browsable 8-filter carousel for the filter-first Photobooth.
* Shows a small visual tone preview, short filter name, clear selected ring, and an
* optional unobtrusive intensity slider when a non-Original filter is active.
*/
function BoothFilterStrip({ selectedFilterId, intensity, onSelectFilter, onIntensityChange, compact = false, disabled = false }) {
	const [showIntensity, setShowIntensity] = (0, import_react.useState)(false);
	const activeFilter = getBoothFilter(selectedFilterId);
	const canAdjustIntensity = Boolean(onIntensityChange) && selectedFilterId !== "original";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2 min-w-0",
		"data-testid": "booth-filter-strip",
		children: [canAdjustIntensity && showIntensity ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3 px-3 py-1.5 rounded-xl bg-subtle border border-hairline",
			"data-testid": "booth-filter-intensity-bar",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-medium text-muted whitespace-nowrap",
					children: activeFilter.shortName
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "range",
					min: 0,
					max: 100,
					step: 5,
					value: clampBoothFilterIntensity(intensity),
					disabled,
					"aria-label": `${activeFilter.name} filter strength`,
					onChange: (e) => onIntensityChange?.(clampBoothFilterIntensity(Number(e.target.value))),
					className: "flex-1 h-1.5 accent-shutter cursor-pointer"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[11px] font-mono tabular-nums text-ink w-8 text-right",
					children: [clampBoothFilterIntensity(intensity), "%"]
				})
			]
		}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1.5 min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "group",
				"aria-label": "Photo filters",
				className: "flex-1 flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 px-0.5 snap-x",
				children: BOOTH_FILTERS.map((preset) => {
					const selected = preset.id === selectedFilterId;
					const previewCss = buildBoothFilterCss(preset.id, 90);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled,
						"aria-pressed": selected,
						"aria-label": `${preset.name} filter`,
						"data-testid": `booth-filter-${preset.id}`,
						onClick: () => {
							onSelectFilter(preset.id);
							if (preset.id === "original") setShowIntensity(false);
						},
						className: [
							"group shrink-0 snap-start flex flex-col items-center gap-1 rounded-xl p-1 transition-all duration-150 focus-visible:outline-none",
							compact ? "min-w-[56px]" : "min-w-[64px]",
							selected ? "bg-subtle/90 text-ink" : "text-muted hover:text-ink hover:bg-subtle/40",
							disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
						].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							className: [
								"relative block overflow-hidden rounded-lg border transition-all duration-150",
								compact ? "w-11 h-11" : "w-12 h-12",
								selected ? "border-shutter ring-2 ring-shutter/40 scale-[1.03]" : "border-hairline group-hover:border-hairline-strong"
							].join(" "),
							style: { background: preset.swatchGradient },
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "absolute inset-0 block",
								style: {
									filter: previewCss === "none" ? void 0 : previewCss,
									background: "radial-gradient(circle at 32% 28%, rgba(255,248,238,0.85) 0%, rgba(255,248,238,0) 52%), linear-gradient(150deg, #E8C7AC 0%, #B8795B 58%, #415572 100%)"
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-3.5 rounded-t-full bg-black/35" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute bottom-3 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-black/30" })]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: ["text-[11px] leading-tight whitespace-nowrap", selected ? "font-semibold text-shutter" : "font-medium text-muted group-hover:text-ink"].join(" "),
							children: preset.shortName
						})]
					}, preset.id);
				})
			}), canAdjustIntensity ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				disabled,
				"aria-pressed": showIntensity,
				"aria-label": "Adjust filter strength",
				title: "Adjust filter strength",
				"data-testid": "booth-filter-tune-btn",
				onClick: () => setShowIntensity((v) => !v),
				className: ["shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-colors cursor-pointer self-start mt-1", showIntensity ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-muted hover:text-ink border-hairline hover:border-hairline-strong"].join(" "),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, {
					className: "w-4 h-4",
					"aria-hidden": "true"
				})
			}) : null]
		})]
	});
}
// src/components/photobooth/UnifiedCameraControlDock.tsx
var TAB_ICONS = {
	effects: Sparkles,
	filters: Palette,
	layout: Grid3x3,
	timer: Clock
};
/**
* Single unified camera control dock shared by Solo Photobooth, Together Booth, and Random Match.
* Houses Effects (24), Filters (8), Layout (14 + bottom sheet), and Timer in one compact tabbed
* panel directly above the always-reachable Take Photo bar.
*/
function UnifiedCameraControlDock({ mode, snapshot, peerDisplayName = "your friend", dataChannelOpen, localCameraEnabled, cameraBusy = false, onToggleCamera, localMicEnabled = false, micBusy = false, onToggleMic, selectedEffectId, onSelectEffect, selectedFilterId, filterIntensity, onSelectFilter, onFilterIntensityChange, onSelectLayout, onSelectCountdown, dualSplit = "auto", onDualSplitChange, onTakePhoto, onToggleReady, onCancelCapture, onKeepPhoto, onRespondPrepare, onRespondRetake, hasReviewShots = false, onOpenReview, noticeText }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)("effects");
	const isCapturingNow = snapshot.state === "countdown" || snapshot.state === "capturing";
	const canEditLayout = snapshot.state === "idle" || snapshot.state === "completed" || snapshot.state === "cancelled" || snapshot.state === "failed";
	const canEditCountdown = canEditLayout || snapshot.state === "reviewing";
	const cta = derivePrimaryCaptureCta({
		mode,
		snapshot,
		localCameraEnabled,
		dataChannelOpen,
		peerDisplayName
	});
	const activeValueLabel = getDockActiveValueLabel(activeTab, {
		effectId: selectedEffectId,
		filterId: selectedFilterId,
		layoutId: snapshot.layoutId,
		countdownSeconds: snapshot.countdownSeconds
	});
	const handlePrimaryClick = () => {
		switch (cta.kind) {
			case "enable_camera":
				onToggleCamera();
				break;
			case "take_photo":
				onTakePhoto();
				break;
			case "mark_ready":
			case "unmark_ready":
				onToggleReady?.();
				break;
			case "cancel":
				onCancelCapture();
				break;
			case "keep_photo": onKeepPhoto?.();
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Camera controls",
		"data-testid": "unified-camera-dock",
		className: "shrink-0 rounded-2xl bg-surface border border-hairline p-2 sm:p-2.5 space-y-2",
		children: [
			mode === "dual" && snapshot.pendingPrepareInvite && onRespondPrepare ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				"data-testid": "dock-prepare-invite",
				className: "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-subtle border border-shutter/40",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs font-medium text-ink truncate",
					children: [peerDisplayName, " wants to take a photo"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onRespondPrepare(true),
						"data-testid": "dock-prepare-accept-btn",
						className: "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-shutter text-shutter-ink text-xs font-semibold cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), "Ready"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onRespondPrepare(false),
						className: "inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface border border-hairline text-muted hover:text-ink cursor-pointer",
						"aria-label": "Not now",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						})
					})]
				})]
			}) : null,
			mode === "dual" && snapshot.pendingRetakeInvite && onRespondRetake ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				"data-testid": "dock-retake-invite",
				className: "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-subtle border border-warning/50",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs font-medium text-ink truncate",
					children: [
						"Retake Photo ",
						snapshot.pendingRetakeInvite.shotIndex + 1,
						"?"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onRespondRetake(true),
						className: "inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-shutter text-shutter-ink text-xs font-semibold cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), "Retake"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onRespondRetake(false),
						className: "inline-flex items-center h-8 px-2.5 rounded-lg bg-surface border border-hairline text-xs font-medium text-ink cursor-pointer",
						children: "Keep Photo"
					})]
				})]
			}) : null,
			noticeText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-2.5 py-1 rounded-lg bg-danger/10 border border-danger/30 text-[11px] font-medium text-danger truncate",
				children: noticeText
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "tablist",
					"aria-label": "Camera options",
					className: "grid grid-cols-4 gap-1 p-0.5 rounded-xl bg-subtle border border-hairline flex-1 max-w-md",
					children: CAMERA_DOCK_TABS.map((tab) => {
						const Icon = TAB_ICONS[tab.id];
						const selected = activeTab === tab.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							role: "tab",
							"aria-selected": selected,
							"data-testid": `dock-tab-${tab.id}`,
							onClick: () => setActiveTab(tab.id),
							className: ["inline-flex items-center justify-center gap-1 h-8 px-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap", selected ? "bg-surface text-ink shadow-xs border border-hairline" : "text-muted hover:text-ink border border-transparent"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								className: `w-3.5 h-3.5 shrink-0 ${selected ? "text-shutter" : ""}`,
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label })]
						}, tab.id);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden sm:inline-block text-xs font-medium text-muted truncate max-w-[140px]",
					"data-testid": "dock-active-value",
					children: activeValueLabel
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "tabpanel",
				"aria-label": `${activeTab} options`,
				"data-testid": `dock-panel-${activeTab}`,
				className: "min-h-[62px] flex flex-col justify-center",
				children: [
					activeTab === "effects" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothEffectStrip, {
						compact: true,
						selectedEffectId,
						onSelectEffect,
						disabled: isCapturingNow
					}) : null,
					activeTab === "filters" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothFilterStrip, {
						compact: true,
						selectedFilterId,
						intensity: filterIntensity,
						onSelectFilter,
						onIntensityChange: onFilterIntensityChange,
						disabled: isCapturingNow
					}) : null,
					activeTab === "layout" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothLayoutPicker, {
						variant: "strip",
						selectedLayoutId: snapshot.layoutId,
						onSelectLayout,
						disabled: !canEditLayout
					}) : null,
					activeTab === "timer" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 overflow-x-auto py-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-1.5 shrink-0",
							role: "group",
							"aria-label": "Countdown timer",
							children: SUPPORTED_COUNTDOWNS.map((sec) => {
								const active = snapshot.countdownSeconds === sec;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: !canEditCountdown,
									"aria-pressed": active,
									"data-testid": `dock-timer-${sec}`,
									onClick: () => onSelectCountdown(sec),
									className: [
										"h-10 min-w-[52px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap",
										active ? "bg-shutter text-shutter-ink border-shutter" : "bg-canvas text-ink border-hairline hover:border-hairline-strong",
										!canEditCountdown ? "opacity-50 cursor-not-allowed" : ""
									].join(" "),
									children: sec === 0 ? "Off" : `${sec}s`
								}, sec);
							})
						}), mode === "dual" && onDualSplitChange ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-1 pl-2 ml-auto border-l border-hairline shrink-0",
							role: "group",
							"aria-label": "Dual framing",
							children: [
								{
									id: "auto",
									label: "Auto"
								},
								{
									id: "stacked",
									label: "Stack"
								},
								{
									id: "side_by_side",
									label: "Side"
								}
							].map((opt) => {
								const active = dualSplit === opt.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => onDualSplitChange(opt.id),
									className: ["h-10 px-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap", active ? "bg-subtle text-ink border-shutter" : "bg-canvas text-muted border-hairline hover:text-ink"].join(" "),
									children: opt.label
								}, opt.id);
							})
						}) : null]
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 pt-1.5 border-t border-hairline",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: cameraBusy || isCapturingNow,
							"aria-pressed": localCameraEnabled,
							"aria-label": localCameraEnabled ? "Turn camera off" : "Turn camera on",
							"data-testid": "dock-camera-toggle-btn",
							onClick: onToggleCamera,
							className: ["inline-flex items-center justify-center w-11 h-11 rounded-xl border transition-colors cursor-pointer disabled:opacity-50", localCameraEnabled ? "bg-subtle text-ink border-hairline-strong hover:border-shutter" : "bg-canvas text-muted border-hairline hover:text-ink"].join(" "),
							children: localCameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraOff, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}), mode === "dual" && onToggleMic ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: micBusy,
							"aria-pressed": localMicEnabled,
							"aria-label": localMicEnabled ? "Mute microphone" : "Unmute microphone",
							"data-testid": "dock-mic-toggle-btn",
							onClick: onToggleMic,
							className: ["inline-flex items-center justify-center w-11 h-11 rounded-xl border transition-colors cursor-pointer disabled:opacity-50", localMicEnabled ? "bg-subtle text-shutter border-shutter/50" : "bg-canvas text-muted border-hairline hover:text-ink"].join(" "),
							children: localMicEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}) : null]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 flex flex-col items-center min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: cta.disabled || cameraBusy,
							onClick: handlePrimaryClick,
							"data-testid": "dock-primary-capture-btn",
							className: ["w-full max-w-xs h-11 px-4 rounded-xl font-display text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed", cta.tone === "shutter" ? "bg-shutter text-shutter-ink shadow-sm hover:opacity-95 active:scale-[0.98]" : cta.tone === "destructive" ? "bg-danger text-white shadow-sm hover:opacity-95" : "bg-subtle text-ink border border-hairline-strong hover:border-shutter"].join(" "),
							children: [cta.kind === "cancel" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}) : cta.kind === "unmark_ready" || cta.kind === "keep_photo" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "w-4 h-4 shrink-0 text-success",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: cta.label
							})]
						}), cta.helperText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-medium text-muted mt-0.5 truncate max-w-full",
							"data-testid": "dock-capture-helper",
							children: cta.helperText
						}) : null]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1.5 shrink-0 min-w-[44px] justify-end",
						children: snapshot.state === "preparing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Cancel photo",
							"data-testid": "dock-cancel-preparing-btn",
							onClick: onCancelCapture,
							className: "inline-flex items-center justify-center w-11 h-11 rounded-xl bg-canvas border border-hairline text-muted hover:text-ink cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}) : hasReviewShots && onOpenReview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Review photos",
							"data-testid": "dock-open-review-btn",
							onClick: onOpenReview,
							className: "inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle border border-hairline-strong text-ink hover:border-shutter cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}) : null
					})
				]
			})
		]
	});
}
// src/components/photobooth/UnifiedCameraWorkspace.tsx
/**
* Shared viewport-filling camera workspace frame for Solo Photobooth, Together Booth,
* and Random Match. Fits Top Bar + Live Camera Stage + Unified Control Dock cleanly within
* mobile (360x740, 390x844) and desktop (1440x900) viewports without vertical page scrolling.
*/
function UnifiedCameraWorkspace({ topBar, stage, dock, showReview = false, reviewContent, chatOpen = false, onCloseChat, chatContent, modals, testId = "unified-camera-workspace" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": testId,
		className: ["flex flex-col gap-1.5 sm:gap-2 min-h-0", showReview ? "min-h-[calc(100dvh-4.5rem-env(safe-area-inset-bottom))] lg:min-h-[calc(100dvh-2rem)] pb-4" : "h-[calc(100dvh-4.25rem-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-1.5rem)] overflow-hidden"].join(" "),
		children: [
			topBar,
			showReview && reviewContent ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex-1 min-h-0 overflow-y-auto px-0.5 space-y-4",
				children: reviewContent
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-h-0 flex gap-2.5 relative",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 min-h-0 flex flex-col",
						children: stage
					}), dock]
				}), chatOpen && chatContent ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					"aria-label": "Session chat",
					"data-testid": "workspace-chat-drawer-desktop",
					className: "hidden lg:flex w-80 xl:w-96 shrink-0 min-h-0 flex-col rounded-2xl bg-surface border border-hairline overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "shrink-0 flex items-center justify-between px-3 py-2 border-b border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-sm font-semibold text-ink",
							children: "Chat"
						}), onCloseChat ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Close chat",
							onClick: onCloseChat,
							className: "inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 min-h-0 overflow-hidden flex flex-col",
						children: chatContent
					})]
				}) : null]
			}),
			chatOpen && chatContent ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "lg:hidden fixed inset-0 z-40 flex flex-col justify-end bg-black/50 backdrop-blur-[1px]",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Session chat",
				"data-testid": "workspace-chat-sheet-mobile",
				onClick: (e) => {
					if (e.target === e.currentTarget) onCloseChat?.();
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-h-[72dvh] rounded-t-2xl bg-surface border-t border-hairline flex flex-col overflow-hidden pb-[calc(3.5rem+env(safe-area-inset-bottom))]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "shrink-0 flex items-center justify-between px-3.5 py-2.5 border-b border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-sm font-semibold text-ink",
							children: "Chat"
						}), onCloseChat ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Close chat",
							onClick: onCloseChat,
							className: "inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 min-h-0 overflow-hidden flex flex-col",
						children: chatContent
					})]
				})
			}) : null,
			modals
		]
	});
}
export { CameraFramingGuide as a, SyncCaptureCoordinator as c, CameraDeviceManager as d, LocalMediaController as f, LiveCameraEffectCanvas as i, PhotoCaptureService as l, UnifiedCameraControlDock as n, PhotoboothCapturePanel as o, UnifiedCameraTopBar as r, getShortLayoutName as s, UnifiedCameraWorkspace as t, PhotoResourceRegistry as u };

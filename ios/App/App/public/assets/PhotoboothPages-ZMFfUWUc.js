import { $ as Moon, At as FlipHorizontal2, H as RefreshCw, Wt as Clock, Xt as Camera, Zt as CameraOff, a as Users, an as ArrowLeft, b as Sun, i as Video, j as ShieldCheck, ln as require_react, ot as Maximize2, t as X, y as SwitchCamera } from "./vendor-icons-BEWcrFZh.js";
import { t as PageHeader } from "./PageHeader-dn89srtG.js";
import { t as Surface } from "./Surface-CryCBXlG.js";
import { B as useTheme, M as useAuth, U as useRouter, h as Button, l as Alert, v as useToast } from "./index-ClV2PDR6.js";
import { _ as CameraDeviceManager, a as PhotoboothCapturePanel, c as SyncCaptureCoordinator, d as DEFAULT_CAMERA_EFFECT_ID, f as getCameraEffect, g as SUPPORTED_COUNTDOWNS, h as getBoothFilter, i as CameraFramingGuide, l as PhotoCaptureService, m as buildBoothFilterCss, n as BoothEffectStrip, o as BoothLayoutPicker, p as DEFAULT_BOOTH_FILTER_ID, r as BoothFilterStrip, s as getShortLayoutName, t as LiveCameraEffectCanvas, u as PhotoResourceRegistry, v as LocalMediaController } from "./LiveCameraEffectCanvas-BbTjBiC8.js";
import { n as PHOTOBOOTH_LAYOUTS, r as getPhotoboothLayout, t as DEFAULT_PHOTOBOOTH_LAYOUT_ID } from "./layouts-Ckv7kf4E.js";
import { G as PhotoCompositionService, W as LayoutPreviewGraphic, o as saveStudioHandoffSession, t as buildStudioPayloadFromCapture } from "./handoff-store-CSMx15Gi.js";
import { t as require_jsx_runtime } from "./vendor-react-B-rKNXdk.js";
// src/pages/PhotoboothPages.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function useBoothSubNav(active) {
	return [
		{
			label: "Photobooth",
			to: "/booth",
			active: active === "hub"
		},
		{
			label: "Live Booth",
			to: "/booth/live",
			active: active === "live"
		},
		{
			label: "Camera Setup",
			to: "/booth/setup",
			active: active === "setup"
		}
	];
}
function readInitialLayoutFromUrl() {
	if (typeof window === "undefined") return DEFAULT_PHOTOBOOTH_LAYOUT_ID;
	const param = new URLSearchParams(window.location.search).get("layout");
	if (param && PHOTOBOOTH_LAYOUTS.some((l) => l.id === param)) return param;
	return DEFAULT_PHOTOBOOTH_LAYOUT_ID;
}
function PhotoboothHubPage() {
	const { navigate } = useRouter();
	const { isDarkroom, toggleTheme } = useTheme();
	const [selectedLayout, setSelectedLayout] = (0, import_react.useState)(DEFAULT_PHOTOBOOTH_LAYOUT_ID);
	const subNav = useBoothSubNav("hub");
	const current = getPhotoboothLayout(selectedLayout);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-7",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Photobooth",
				description: "Choose a layout, pick a filter, and take photos solo or with a friend.",
				subNav,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					size: "sm",
					icon: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-4 h-4" }),
					onClick: toggleTheme,
					children: isDarkroom ? "Light" : "Darkroom"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "flex flex-col justify-between gap-5 border-hairline-strong",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-shutter",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-semibold text-ink",
								children: "Solo Photobooth"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted leading-relaxed",
								children: "Open the camera, pick a filter and layout, and snap your photo strip in seconds."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "primary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
							onClick: () => navigate(`/booth/live?layout=${encodeURIComponent(selectedLayout)}`),
							children: "Open Photobooth"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => navigate("/booth/setup"),
							children: "Camera Setup"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "flex flex-col justify-between gap-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-shutter",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-semibold text-ink",
								children: "Booth with a Friend"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted leading-relaxed",
								children: "Invite a friend into a private live room and take synchronized photos together."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-4 h-4" }),
						onClick: () => navigate("/session/preview"),
						children: "Start Live Session"
					}) })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-labelledby": "layouts-grid-heading",
				className: "space-y-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "layouts-grid-heading",
						className: "font-display text-base font-semibold text-ink",
						children: "Choose a layout"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-muted",
						children: [
							current.name,
							" · ",
							current.shotCount,
							" ",
							current.shotCount === 1 ? "shot" : "shots"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
					children: PHOTOBOOTH_LAYOUTS.map((layout) => {
						const active = layout.id === selectedLayout;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": active,
							onClick: () => setSelectedLayout(layout.id),
							className: ["text-left p-3 rounded-2xl border transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-2.5", active ? "bg-subtle border-shutter ring-1 ring-shutter/30" : "bg-surface border-hairline hover:border-hairline-strong"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-center py-2 bg-canvas rounded-xl border border-hairline",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutPreviewGraphic, {
									layout,
									selected: active,
									className: "h-14 w-auto"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-display text-sm font-semibold text-ink",
									children: getShortLayoutName(layout.id)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted",
									children: layout.aspectRatioLabel
								})]
							})]
						}, layout.id);
					})
				})]
			})
		]
	});
}
function CameraSetupPage() {
	const { navigate } = useRouter();
	const { isDarkroom, toggleTheme } = useTheme();
	const subNav = useBoothSubNav("setup");
	const controllerRef = (0, import_react.useRef)(null);
	if (!controllerRef.current) controllerRef.current = new LocalMediaController();
	const cameraManagerRef = (0, import_react.useRef)(null);
	if (!cameraManagerRef.current) cameraManagerRef.current = new CameraDeviceManager(controllerRef.current);
	const [cameraSnap, setCameraSnap] = (0, import_react.useState)(() => cameraManagerRef.current.getSnapshot());
	const [resolution, setResolution] = (0, import_react.useState)("720p");
	const [mirrored, setMirrored] = (0, import_react.useState)(true);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const videoRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const mgr = cameraManagerRef.current;
		const ctrl = controllerRef.current;
		if (!mgr || !ctrl) return;
		mgr.startDeviceMonitoring();
		const unsub = mgr.subscribe((snap) => setCameraSnap(snap));
		const handleUnload = () => {
			ctrl.stopAllTracks();
		};
		window.addEventListener("pagehide", handleUnload);
		return () => {
			window.removeEventListener("pagehide", handleUnload);
			unsub();
			mgr.stopDeviceMonitoring();
			ctrl.stopAllTracks();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const el = videoRef.current;
		if (!el) return;
		const stream = cameraSnap.media.cameraEnabled ? cameraManagerRef.current?.getVideoStream() : null;
		if (el.srcObject !== stream) el.srcObject = stream;
		if (stream) el.play().catch(() => {});
	}, [
		cameraSnap.media.cameraEnabled,
		cameraSnap.media.activeVideoTrackCount,
		cameraSnap.media.activeVideoDeviceId
	]);
	const handleToggleCamera = async () => {
		if (!cameraManagerRef.current) return;
		setBusy(true);
		try {
			if (cameraSnap.media.cameraEnabled) setCameraSnap(cameraManagerRef.current.disableCamera());
			else {
				const res = await cameraManagerRef.current.enableCamera(resolution);
				setCameraSnap(res.snapshot);
			}
		} finally {
			setBusy(false);
		}
	};
	const handleDeviceSelect = async (deviceId) => {
		if (!cameraManagerRef.current) return;
		setBusy(true);
		try {
			const res = await cameraManagerRef.current.switchCamera(deviceId, resolution);
			setCameraSnap(res.snapshot);
		} finally {
			setBusy(false);
		}
	};
	const handleResolutionChange = async (nextRes) => {
		setResolution(nextRes);
		if (cameraSnap.media.cameraEnabled && cameraManagerRef.current) {
			setBusy(true);
			try {
				const res = await cameraManagerRef.current.enableCamera(nextRes, cameraSnap.selectedDeviceId ?? void 0);
				setCameraSnap(res.snapshot);
			} finally {
				setBusy(false);
			}
		}
	};
	const media = cameraSnap.media;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-7",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Camera Setup",
				description: "Check your camera and pick video quality.",
				subNav,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					size: "sm",
					icon: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-4 h-4" }),
					onClick: toggleTheme,
					children: isDarkroom ? "Light" : "Darkroom"
				})
			}),
			cameraSnap.deviceChangeNotice ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "warning",
				title: "Camera changed",
				children: cameraSnap.deviceChangeNotice
			}) : null,
			media.cameraError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Camera access needed",
				children: media.cameraError
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "lg:col-span-7 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-semibold text-ink",
								children: "Preview"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal2, { className: "w-4 h-4" }),
								onClick: () => setMirrored((v) => !v),
								children: mirrored ? "Mirrored" : "Normal"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative aspect-video rounded-xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
								ref: videoRef,
								muted: true,
								playsInline: true,
								autoPlay: true,
								className: media.cameraEnabled ? `w-full h-full object-cover ${mirrored ? "-scale-x-100" : ""}` : "hidden"
							}), !media.cameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-center px-6 space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-surface border border-hairline text-muted mx-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraOff, {
											className: "w-5 h-5",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium text-ink",
										children: "Camera is off"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted max-w-xs",
										children: "Turn on your camera to test your framing."
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/70 text-white text-xs",
								children: ["Live · ", resolution]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: media.cameraEnabled ? "secondary" : "primary",
								loading: busy,
								icon: media.cameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraOff, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
								onClick: () => void handleToggleCamera(),
								children: media.cameraEnabled ? "Turn Off Camera" : "Turn On Camera"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								size: "sm",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }),
								onClick: () => void cameraManagerRef.current?.refreshDevices(),
								children: "Refresh Devices"
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
					padding: "md",
					className: "lg:col-span-5 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base font-semibold text-ink",
							children: "Settings"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "setup-camera-select",
								className: "block text-sm font-medium text-ink",
								children: "Camera"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								id: "setup-camera-select",
								value: cameraSnap.selectedDeviceId ?? "",
								disabled: busy || cameraSnap.devices.length === 0,
								onChange: (e) => void handleDeviceSelect(e.target.value),
								className: "w-full h-11 rounded-xl bg-surface border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter",
								children: cameraSnap.devices.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Turn on camera to choose a device"
								}) : cameraSnap.devices.map((dev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: dev.deviceId,
									children: dev.label
								}, dev.deviceId))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium text-ink",
								children: "Quality"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-2",
								children: [
									"480p",
									"720p",
									"1080p"
								].map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: busy,
									"aria-pressed": resolution === preset,
									onClick: () => void handleResolutionChange(preset),
									className: ["min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer", resolution === preset ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
									children: preset
								}, preset))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "w-4 h-4 text-success shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Your camera stays private and turns off automatically when you leave." })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								onClick: () => navigate("/booth/live"),
								children: "Open Photobooth"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								onClick: () => navigate("/session/preview"),
								children: "Booth with a Friend"
							})]
						})
					]
				})]
			})
		]
	});
}
/**
* Filter-First, Camera-Centric Photobooth (v1.3.1).
* Designed so Camera preview, Filter carousel, Layout selector, and Take Photo button
* are all immediately accessible in the first screen on both mobile (390x844) and desktop (1440x900).
*/
function PhotoboothLivePage({ sessionId }) {
	const { navigate } = useRouter();
	const { isDarkroom, toggleTheme } = useTheme();
	const { accountBundle } = useAuth();
	const { pushToast } = useToast();
	(0, import_react.useEffect)(() => {
		if (sessionId && UUID_REGEX.test(sessionId)) navigate(`/session/${sessionId}`, { replace: true });
	}, [sessionId, navigate]);
	const controllerRef = (0, import_react.useRef)(null);
	if (!controllerRef.current) controllerRef.current = new LocalMediaController();
	const cameraManagerRef = (0, import_react.useRef)(null);
	if (!cameraManagerRef.current) cameraManagerRef.current = new CameraDeviceManager(controllerRef.current);
	const photoRegistryRef = (0, import_react.useRef)(null);
	if (!photoRegistryRef.current) photoRegistryRef.current = new PhotoResourceRegistry();
	const photoCaptureRef = (0, import_react.useRef)(null);
	if (!photoCaptureRef.current) photoCaptureRef.current = new PhotoCaptureService(photoRegistryRef.current);
	const photoCompositionRef = (0, import_react.useRef)(null);
	if (!photoCompositionRef.current) photoCompositionRef.current = new PhotoCompositionService(photoRegistryRef.current);
	const [cameraSnap, setCameraSnap] = (0, import_react.useState)(() => cameraManagerRef.current.getSnapshot());
	const [selectedFilterId, setSelectedFilterId] = (0, import_react.useState)(DEFAULT_BOOTH_FILTER_ID);
	const [filterIntensity, setFilterIntensity] = (0, import_react.useState)(85);
	const [selectedEffectId, setSelectedEffectId] = (0, import_react.useState)(DEFAULT_CAMERA_EFFECT_ID);
	const [deckMode, setDeckMode] = (0, import_react.useState)("filters");
	const [mirrored, setMirrored] = (0, import_react.useState)(true);
	const [showFramingGuide, setShowFramingGuide] = (0, import_react.useState)(false);
	const [busyCamera, setBusyCamera] = (0, import_react.useState)(false);
	const [shutterFlash, setShutterFlash] = (0, import_react.useState)(false);
	const videoRef = (0, import_react.useRef)(null);
	const mirroredRef = (0, import_react.useRef)(mirrored);
	mirroredRef.current = mirrored;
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
	const coordinatorRef = (0, import_react.useRef)(null);
	if (!coordinatorRef.current) coordinatorRef.current = new SyncCaptureCoordinator({
		mode: "solo",
		sessionId: "solo-local-booth",
		localUserId: accountBundle?.account.id ?? "solo-local-user",
		initialLayoutId: readInitialLayoutFromUrl(),
		captureShot: async () => {
			const svc = photoCaptureRef.current;
			const ctrl = controllerRef.current;
			if (!svc || !ctrl) return {
				ok: false,
				localFrame: null,
				error: "Camera capture is unavailable."
			};
			const res = await svc.captureFromVideo({
				video: videoRef.current,
				source: "local",
				mirrored: mirroredRef.current,
				permissionGranted: ctrl.getSnapshot().cameraPermission === "granted",
				boothFilter: filterSelectionRef.current,
				cameraEffectId: selectedEffectIdRef.current
			});
			if (!res.ok) return {
				ok: false,
				localFrame: null,
				error: res.error
			};
			return {
				ok: true,
				localFrame: res.frame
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
	const [captureSnap, setCaptureSnap] = (0, import_react.useState)(() => coordinatorRef.current.getSnapshot());
	(0, import_react.useEffect)(() => {
		const mgr = cameraManagerRef.current;
		const ctrl = controllerRef.current;
		const coord = coordinatorRef.current;
		const registry = photoRegistryRef.current;
		if (!mgr || !ctrl || !coord || !registry) return;
		mgr.startDeviceMonitoring();
		const unsubCam = mgr.subscribe((snap) => {
			setCameraSnap(snap);
			coord.setLocalCameraAvailable(snap.media.cameraEnabled);
		});
		mgr.setOnActiveCameraRemoved(() => {
			coord.handleLocalCameraLost();
		});
		const unsubCoord = coord.subscribe((snap) => setCaptureSnap(snap));
		const handleUnload = () => {
			coord.handleSessionTerminated();
			registry.revokeAll();
			ctrl.stopAllTracks();
		};
		window.addEventListener("pagehide", handleUnload);
		return () => {
			window.removeEventListener("pagehide", handleUnload);
			unsubCam();
			unsubCoord();
			mgr.setOnActiveCameraRemoved(null);
			mgr.stopDeviceMonitoring();
			coord.restartSequence();
			registry.revokeAll();
			ctrl.stopAllTracks();
		};
	}, []);
	const isReviewViewOpen = captureSnap.shots.length > 0 && (captureSnap.state === "reviewing" || captureSnap.state === "completed");
	(0, import_react.useEffect)(() => {
		if (isReviewViewOpen) return;
		const el = videoRef.current;
		if (!el) return;
		const stream = cameraSnap.media.cameraEnabled ? cameraManagerRef.current?.getVideoStream() : null;
		if (el.srcObject !== stream) el.srcObject = stream;
		if (stream) el.play().catch(() => {});
	}, [
		isReviewViewOpen,
		cameraSnap.media.cameraEnabled,
		cameraSnap.media.activeVideoTrackCount,
		cameraSnap.media.activeVideoDeviceId
	]);
	const preferredResolution = accountBundle?.privacy.defaultCameraResolution === "480p" || accountBundle?.privacy.defaultCameraResolution === "1080p" ? accountBundle.privacy.defaultCameraResolution : "720p";
	const handleToggleCamera = (0, import_react.useCallback)(async () => {
		if (!cameraManagerRef.current) return;
		setBusyCamera(true);
		try {
			if (cameraSnap.media.cameraEnabled) setCameraSnap(cameraManagerRef.current.disableCamera());
			else {
				const res = await cameraManagerRef.current.enableCamera(preferredResolution);
				setCameraSnap(res.snapshot);
			}
		} finally {
			setBusyCamera(false);
		}
	}, [cameraSnap.media.cameraEnabled, preferredResolution]);
	const handleSwitchCamera = (0, import_react.useCallback)(async (nextDeviceId) => {
		if (!cameraManagerRef.current) return;
		setBusyCamera(true);
		try {
			const res = await cameraManagerRef.current.switchCamera(nextDeviceId, preferredResolution);
			setCameraSnap(res.snapshot);
		} finally {
			setBusyCamera(false);
		}
	}, [preferredResolution]);
	const handleCycleCamera = () => {
		if (cameraSnap.devices.length < 2) return;
		const idx = cameraSnap.devices.findIndex((d) => d.deviceId === cameraSnap.selectedDeviceId);
		const next = cameraSnap.devices[(idx + 1) % cameraSnap.devices.length];
		if (next) handleSwitchCamera(next.deviceId);
	};
	const handleCycleCountdown = () => {
		const coord = coordinatorRef.current;
		if (!coord) return;
		const idx = SUPPORTED_COUNTDOWNS.indexOf(captureSnap.countdownSeconds);
		const nextSec = SUPPORTED_COUNTDOWNS[(idx + 1) % SUPPORTED_COUNTDOWNS.length];
		coord.setCountdownSeconds(nextSec);
	};
	const isCapturingNow = captureSnap.state === "countdown" || captureSnap.state === "capturing" || captureSnap.state === "retaking";
	const showReviewView = captureSnap.shots.length > 0 && (captureSnap.state === "reviewing" || captureSnap.state === "completed");
	const canEditLayout = captureSnap.state === "idle" || captureSnap.state === "completed" || captureSnap.state === "cancelled" || captureSnap.state === "failed";
	const handleTakePhotoClick = async () => {
		const coord = coordinatorRef.current;
		if (!coord) return;
		if (isCapturingNow) {
			coord.cancelSequence("Canceled.");
			return;
		}
		if (!cameraSnap.media.cameraEnabled) {
			await handleToggleCamera();
			return;
		}
		const prep = coord.prepareSequence({
			layoutId: captureSnap.layoutId,
			countdownSeconds: captureSnap.countdownSeconds
		});
		if (!prep.ok) {
			pushToast({
				tone: "error",
				title: "Could not start capture",
				description: prep.error ?? "Try turning your camera off and on again."
			});
			return;
		}
		const readyRes = coord.setLocalReady(true);
		if (!readyRes.ok) pushToast({
			tone: "error",
			title: "Could not start countdown",
			description: readyRes.error ?? "Please try again."
		});
	};
	const activeFilter = getBoothFilter(selectedFilterId);
	const activeEffect = getCameraEffect(selectedEffectId);
	const liveFilterCss = buildBoothFilterCss(selectedFilterId, filterIntensity);
	const activeLayout = getPhotoboothLayout(captureSnap.layoutId);
	const headerStatusText = (() => {
		if (isCapturingNow && captureSnap.activeShotIndex !== null) return `Photo ${captureSnap.activeShotIndex + 1} of ${captureSnap.shotCount}`;
		if (showReviewView) return "Your photo is ready!";
		const parts = [getShortLayoutName(captureSnap.layoutId)];
		if (selectedFilterId !== "original") parts.push(activeFilter.shortName);
		if (selectedEffectId !== "none") parts.push(activeEffect.shortName);
		return parts.join(" · ");
	})();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-2.5 min-w-0 max-w-full overflow-x-hidden",
		"data-testid": "filter-first-booth",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between gap-2 h-10 shrink-0",
				"data-testid": "booth-top-bar",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => navigate("/booth"),
						"aria-label": "Back to Photobooth",
						className: "inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-ink hover:border-hairline-strong transition-colors cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-sm sm:text-base font-semibold text-ink leading-tight truncate",
							children: "Photobooth"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-muted leading-tight truncate",
							children: headerStatusText
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setMirrored((v) => !v),
							"aria-pressed": mirrored,
							"aria-label": mirrored ? "Turn off mirror preview" : "Mirror camera preview",
							title: mirrored ? "Mirrored" : "Normal",
							className: ["inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer", mirrored ? "bg-subtle border-hairline-strong text-ink" : "bg-surface border-hairline text-muted hover:text-ink"].join(" "),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal2, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setShowFramingGuide((v) => !v),
							"aria-pressed": showFramingGuide,
							"aria-label": showFramingGuide ? "Hide framing guide" : "Show framing guide",
							title: showFramingGuide ? "Hide guide" : "Show guide",
							className: ["inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer", showFramingGuide ? "bg-subtle border-shutter text-shutter" : "bg-surface border-hairline text-muted hover:text-ink"].join(" "),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}),
						cameraSnap.devices.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handleCycleCamera,
							disabled: busyCamera,
							"aria-label": "Switch camera",
							title: "Switch camera",
							className: "inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-muted hover:text-ink transition-colors cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SwitchCamera, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: toggleTheme,
							"aria-label": isDarkroom ? "Switch to light mode" : "Switch to darkroom mode",
							title: isDarkroom ? "Light" : "Darkroom",
							className: "hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-muted hover:text-ink transition-colors cursor-pointer",
							children: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
								className: "w-4 h-4 text-warning",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden sm:block",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								size: "sm",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }),
								onClick: () => navigate("/session/preview"),
								children: "With a Friend"
							})
						})
					]
				})]
			}),
			cameraSnap.deviceChangeNotice ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "warning",
				title: "Camera changed",
				children: cameraSnap.deviceChangeNotice
			}) : null,
			cameraSnap.media.cameraError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Camera needed",
				children: cameraSnap.media.cameraError
			}) : null,
			captureSnap.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not take photo",
				children: captureSnap.error
			}) : null,
			!showReviewView ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_320px] gap-2.5 lg:gap-4 h-[calc(100dvh-11.5rem)] min-h-[470px] lg:h-[calc(100vh-6.25rem)] lg:max-h-[820px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col flex-1 min-h-0 min-w-0 gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "booth-camera-preview",
						className: "relative flex-1 min-h-[190px] w-full rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
								ref: videoRef,
								muted: true,
								playsInline: true,
								autoPlay: true,
								style: { filter: liveFilterCss },
								"data-testid": "booth-live-video",
								className: cameraSnap.media.cameraEnabled ? `w-full h-full object-cover ${mirrored ? "-scale-x-100" : ""}` : "hidden"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCameraEffectCanvas, {
								videoRef,
								effectId: selectedEffectId,
								active: cameraSnap.media.cameraEnabled,
								mirrored,
								cssFilter: liveFilterCss
							}),
							cameraSnap.media.cameraEnabled && showFramingGuide ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraFramingGuide, {
								layoutId: captureSnap.layoutId,
								mode: "solo",
								slotIndex: captureSnap.activeShotIndex ?? 0
							}) : null,
							cameraSnap.media.cameraEnabled && (selectedFilterId !== "original" || selectedEffectId !== "none") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute top-3 left-3 z-15 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-xs text-white text-xs font-medium pointer-events-none whitespace-nowrap",
								"data-testid": "booth-active-filter-indicator",
								children: [selectedFilterId !== "original" ? activeFilter.name : null, selectedEffectId !== "none" ? activeEffect.name : null].filter(Boolean).join(" · ")
							}) : null,
							shutterFlash ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								"aria-hidden": "true",
								className: "absolute inset-0 bg-white/85 pointer-events-none z-20"
							}) : null,
							captureSnap.state === "countdown" && captureSnap.countdownDisplaySecond !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "status",
								"aria-live": "assertive",
								className: "absolute inset-0 bg-black/35 flex flex-col items-center justify-center pointer-events-none z-20",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-7xl sm:text-8xl font-bold text-white drop-shadow",
									children: captureSnap.countdownDisplaySecond === 0 ? "Smile!" : captureSnap.countdownDisplaySecond
								}), captureSnap.activeShotIndex !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono text-white/90 mt-1.5",
									children: [
										"Photo ",
										captureSnap.activeShotIndex + 1,
										" of ",
										captureSnap.shotCount
									]
								}) : null]
							}) : null,
							!cameraSnap.media.cameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative z-15 text-center px-5 py-4 rounded-2xl bg-surface/92 backdrop-blur-xs border border-hairline max-w-[260px] space-y-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle border border-hairline text-shutter mx-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
											className: "w-5 h-5",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-semibold text-ink",
											children: "Camera is off"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-muted",
											children: selectedFilterId === "original" && selectedEffectId === "none" ? "Pick a filter or lens effect, then turn on your camera." : `${[selectedFilterId !== "original" ? activeFilter.name : null, selectedEffectId !== "none" ? activeEffect.name : null].filter(Boolean).join(" · ")} ready — turn on your camera.`
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "primary",
										loading: busyCamera,
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
										onClick: () => void handleToggleCamera(),
										"data-testid": "booth-enable-camera-btn",
										children: "Turn On Camera"
									})
								]
							}) : null
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "shrink-0 bg-surface border border-hairline rounded-2xl p-2 sm:p-2.5 space-y-1.5",
						"data-testid": "booth-capture-deck",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 px-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "tablist",
									"aria-label": "Booth styling options",
									className: "inline-flex items-center gap-1 p-0.5 rounded-lg bg-subtle border border-hairline",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "tab",
										"aria-selected": deckMode === "filters",
										"data-testid": "booth-tab-filters",
										onClick: () => setDeckMode("filters"),
										className: ["px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap", deckMode === "filters" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
										children: ["Filters", selectedFilterId !== "original" ? ` · ${activeFilter.shortName}` : ""]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "tab",
										"aria-selected": deckMode === "effects",
										"data-testid": "booth-tab-effects",
										onClick: () => setDeckMode("effects"),
										className: ["px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap", deckMode === "effects" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
										children: ["Effects", selectedEffectId !== "none" ? ` · ${activeEffect.shortName}` : ""]
									})]
								}), deckMode === "effects" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-muted truncate",
									children: "Live lens FX · Add frames in Studio"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-muted truncate hidden sm:inline",
									children: "Add Sanrio frames & stickers in Studio"
								})]
							}),
							deckMode === "filters" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothFilterStrip, {
								compact: true,
								selectedFilterId,
								intensity: filterIntensity,
								onSelectFilter: setSelectedFilterId,
								onIntensityChange: setFilterIntensity,
								disabled: isCapturingNow
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothEffectStrip, {
								compact: true,
								selectedEffectId,
								onSelectEffect: setSelectedEffectId,
								disabled: isCapturingNow
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "lg:hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothLayoutPicker, {
									variant: "strip",
									selectedLayoutId: captureSnap.layoutId,
									onSelectLayout: (id) => coordinatorRef.current?.setLayout(id),
									disabled: !canEditLayout
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 pt-0.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isCapturingNow,
										onClick: handleCycleCountdown,
										"aria-label": `Timer: ${captureSnap.countdownSeconds === 0 ? "Off" : `${captureSnap.countdownSeconds} seconds`}. Tap to change.`,
										"data-testid": "booth-timer-cycle-btn",
										className: "inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[68px] px-3 rounded-xl bg-subtle border border-hairline text-xs font-semibold text-ink hover:border-hairline-strong transition-colors cursor-pointer disabled:opacity-55",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
											className: "w-4 h-4 text-muted",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: captureSnap.countdownSeconds === 0 ? "Off" : `${captureSnap.countdownSeconds}s` })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: busyCamera,
										onClick: () => void handleTakePhotoClick(),
										"data-testid": "booth-take-photo-btn",
										className: ["flex-1 max-w-[230px] min-h-[48px] px-5 rounded-full font-display text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-all duration-150 cursor-pointer disabled:opacity-60", isCapturingNow ? "bg-danger text-white hover:opacity-90" : "bg-shutter text-shutter-ink hover:bg-shutter-hover active:scale-[0.98]"].join(" "),
										children: isCapturingNow ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cancel" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Take Photo" })] })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: busyCamera || isCapturingNow,
										onClick: () => void handleToggleCamera(),
										"aria-label": cameraSnap.media.cameraEnabled ? "Turn off camera" : "Turn on camera",
										title: cameraSnap.media.cameraEnabled ? "Turn off camera" : "Turn on camera",
										"data-testid": "booth-camera-toggle-btn",
										className: ["inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-55", cameraSnap.media.cameraEnabled ? "bg-subtle border-hairline-strong text-ink hover:border-shutter" : "bg-surface border-hairline text-muted hover:text-ink"].join(" "),
										children: cameraSnap.media.cameraEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraOff, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										})
									})
								]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					"aria-label": "Layout and timer",
					className: "hidden lg:flex lg:flex-col justify-between gap-3 min-h-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 overflow-y-auto min-h-0 pr-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
							padding: "sm",
							className: "space-y-2.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 px-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-sm font-semibold text-ink",
									children: "Choose a layout"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-muted",
									children: [
										activeLayout.shotCount,
										" ",
										activeLayout.shotCount === 1 ? "shot" : "shots"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothLayoutPicker, {
								variant: "grid",
								columnsClassName: "grid-cols-2",
								selectedLayoutId: captureSnap.layoutId,
								onSelectLayout: (id) => coordinatorRef.current?.setLayout(id),
								disabled: !canEditLayout
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
							padding: "sm",
							className: "space-y-3 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold text-ink",
										children: "Timer"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs text-muted",
										children: captureSnap.countdownSeconds === 0 ? "Off" : `${captureSnap.countdownSeconds}s`
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-4 gap-1.5",
									role: "group",
									"aria-label": "Countdown timer",
									children: SUPPORTED_COUNTDOWNS.map((sec) => {
										const active = captureSnap.countdownSeconds === sec;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: isCapturingNow,
											"aria-pressed": active,
											onClick: () => coordinatorRef.current?.setCountdownSeconds(sec),
											className: ["min-h-[36px] rounded-lg text-xs font-medium border transition-colors cursor-pointer", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-canvas text-ink border-hairline hover:border-hairline-strong"].join(" "),
											children: sec === 0 ? "Off" : `${sec}s`
										}, sec);
									})
								})]
							}), cameraSnap.devices.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "live-camera-select",
									className: "block text-xs font-semibold text-ink",
									children: "Camera"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									id: "live-camera-select",
									value: cameraSnap.selectedDeviceId ?? "",
									disabled: busyCamera || isCapturingNow,
									onChange: (e) => void handleSwitchCamera(e.target.value),
									className: "w-full h-9 rounded-xl bg-canvas border border-hairline px-2.5 text-xs font-medium text-ink focus:outline-none focus:border-shutter",
									children: cameraSnap.devices.map((dev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: dev.deviceId,
										children: dev.label
									}, dev.deviceId))
								})]
							}) : null]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "sm",
						className: "shrink-0 flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-ink",
								children: "Booth with a Friend"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-muted truncate",
								children: "Take synced photos together"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }),
							onClick: () => navigate("/session/preview"),
							children: "Invite"
						})]
					})]
				})]
			}) : null,
			showReviewView && coordinatorRef.current && photoCompositionRef.current ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoboothCapturePanel, {
				reviewOnly: true,
				mode: "solo",
				coordinator: coordinatorRef.current,
				snapshot: captureSnap,
				compositionService: photoCompositionRef.current,
				dataChannelOpen: true,
				localCameraEnabled: cameraSnap.media.cameraEnabled,
				remoteCameraLive: false,
				isDarkroom,
				boothFrameId: "none",
				boothFilterId: selectedFilterId,
				onEnableCameraClick: () => void handleToggleCamera(),
				onOpenInStudio: () => {
					const payload = buildStudioPayloadFromCapture({
						sequenceId: captureSnap.sequenceId,
						mode: "solo",
						layoutId: captureSnap.layoutId,
						shots: captureSnap.shots,
						darkroomDefault: isDarkroom,
						boothFilterId: selectedFilterId,
						boothFrameId: "none"
					});
					if (payload) {
						const id = saveStudioHandoffSession(payload);
						navigate(`/studio/${encodeURIComponent(id)}`);
					}
				}
			}) : null
		]
	});
}
export { CameraSetupPage, PhotoboothHubPage, PhotoboothLivePage };

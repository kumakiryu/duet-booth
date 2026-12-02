import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Clock,
  FlipHorizontal2,
  Maximize2,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  SwitchCamera,
  Users,
  Video,
  X,
} from 'lucide-react';
import { PageHeader, type SubNavLink } from '../components/layout/PageHeader';
import { Surface } from '../components/ui/Surface';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { useRouter } from '../router/RouterProvider';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthProvider';
import { LocalMediaController, type MediaPermissionSnapshot } from '../lib/media-permissions';
import {
  CameraDeviceManager,
  type CameraDeviceSnapshot,
} from '../lib/photobooth/camera-manager';
import {
  DEFAULT_PHOTOBOOTH_LAYOUT_ID,
  PHOTOBOOTH_LAYOUTS,
  getPhotoboothLayout,
} from '../lib/photobooth/layouts';
import {
  PhotoCaptureService,
  PhotoResourceRegistry,
} from '../lib/photobooth/photo-capture';
import { PhotoCompositionService } from '../lib/photobooth/composition';
import { SyncCaptureCoordinator } from '../lib/photobooth/sync-coordinator';
import {
  SUPPORTED_COUNTDOWNS,
  type CaptureSequenceSnapshot,
  type CountdownDuration,
  type PhotoboothLayoutId,
} from '../lib/photobooth/types';
import {
  DEFAULT_BOOTH_FILTER_ID,
  DEFAULT_BOOTH_FILTER_INTENSITY,
  buildBoothFilterCss,
  getBoothFilter,
  type BoothFilterId,
} from '../lib/photobooth/booth-filters';
import {
  DEFAULT_BOOTH_FRAME_ID,
  FrameAssetCache,
  getBoothFrame,
  type BoothFrameId,
} from '../lib/photobooth/booth-frames';
import { LayoutPreviewGraphic } from '../components/photobooth/LayoutPreviewGraphic';
import { PhotoboothCapturePanel } from '../components/photobooth/PhotoboothCapturePanel';
import { CameraFramingGuide } from '../components/photobooth/CameraFramingGuide';
import { BoothFilterStrip } from '../components/photobooth/BoothFilterStrip';
import { BoothFrameStrip } from '../components/photobooth/BoothFrameStrip';
import { BoothFrameOverlay } from '../components/photobooth/BoothFrameOverlay';
import {
  BoothLayoutPicker,
  getShortLayoutName,
} from '../components/photobooth/BoothLayoutPicker';
import {
  buildStudioPayloadFromCapture,
  saveStudioHandoffSession,
} from '../lib/studio/handoff-store';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function useBoothSubNav(active: 'hub' | 'setup' | 'live'): readonly SubNavLink[] {
  return [
    { label: 'Photobooth', to: '/booth', active: active === 'hub' },
    { label: 'Live Booth', to: '/booth/live', active: active === 'live' },
    { label: 'Camera Setup', to: '/booth/setup', active: active === 'setup' },
  ];
}

function readInitialLayoutFromUrl(): PhotoboothLayoutId {
  if (typeof window === 'undefined') return DEFAULT_PHOTOBOOTH_LAYOUT_ID;
  const param = new URLSearchParams(window.location.search).get('layout');
  if (param && PHOTOBOOTH_LAYOUTS.some((l) => l.id === param)) {
    return param as PhotoboothLayoutId;
  }
  return DEFAULT_PHOTOBOOTH_LAYOUT_ID;
}

export function PhotoboothHubPage() {
  const { navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const [selectedLayout, setSelectedLayout] = useState<PhotoboothLayoutId>(
    DEFAULT_PHOTOBOOTH_LAYOUT_ID
  );
  const subNav = useBoothSubNav('hub');
  const current = getPhotoboothLayout(selectedLayout);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Photobooth"
        description="Choose a layout, pick a filter, and take photos solo or with a friend."
        subNav={subNav}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            onClick={toggleTheme}
          >
            {isDarkroom ? 'Light' : 'Darkroom'}
          </Button>
        }
      />

      {/* Two Clear Photobooth Modes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Surface padding="md" className="flex flex-col justify-between gap-5 border-hairline-strong">
          <div className="space-y-2.5">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-shutter">
              <Camera className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Solo Photobooth
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Open the camera, pick a filter and layout, and snap your photo strip in seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Camera className="w-4 h-4" />}
              onClick={() => navigate(`/booth/live?layout=${encodeURIComponent(selectedLayout)}`)}
            >
              Open Photobooth
            </Button>
            <Button variant="ghost" onClick={() => navigate('/booth/setup')}>
              Camera Setup
            </Button>
          </div>
        </Surface>

        <Surface padding="md" className="flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-shutter">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Booth with a Friend
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Invite a friend into a private live room and take synchronized photos together.
            </p>
          </div>
          <div>
            <Button
              variant="secondary"
              icon={<Video className="w-4 h-4" />}
              onClick={() => navigate('/session/preview')}
            >
              Start Live Session
            </Button>
          </div>
        </Surface>
      </div>

      {/* Quick Visual Layout Selector */}
      <section aria-labelledby="layouts-grid-heading" className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="layouts-grid-heading" className="font-display text-base font-semibold text-ink">
            Choose a layout
          </h2>
          <span className="text-xs text-muted">
            {current.name} · {current.shotCount} {current.shotCount === 1 ? 'shot' : 'shots'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {PHOTOBOOTH_LAYOUTS.map((layout) => {
            const active = layout.id === selectedLayout;
            return (
              <button
                key={layout.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedLayout(layout.id)}
                className={[
                  'text-left p-3 rounded-2xl border transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-2.5',
                  active
                    ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                    : 'bg-surface border-hairline hover:border-hairline-strong',
                ].join(' ')}
              >
                <div className="flex items-center justify-center py-2 bg-canvas rounded-xl border border-hairline">
                  <LayoutPreviewGraphic layout={layout} selected={active} className="h-14 w-auto" />
                </div>
                <div className="space-y-0.5">
                  <p className="font-display text-sm font-semibold text-ink">
                    {getShortLayoutName(layout.id)}
                  </p>
                  <p className="text-xs text-muted">{layout.aspectRatioLabel}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function CameraSetupPage() {
  const { navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const subNav = useBoothSubNav('setup');

  const controllerRef = useRef<LocalMediaController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new LocalMediaController();
  }
  const cameraManagerRef = useRef<CameraDeviceManager | null>(null);
  if (!cameraManagerRef.current) {
    cameraManagerRef.current = new CameraDeviceManager(controllerRef.current);
  }

  const [cameraSnap, setCameraSnap] = useState<CameraDeviceSnapshot>(() =>
    cameraManagerRef.current!.getSnapshot()
  );
  const [resolution, setResolution] = useState<'480p' | '720p' | '1080p'>('720p');
  const [mirrored, setMirrored] = useState(true);
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const mgr = cameraManagerRef.current;
    const ctrl = controllerRef.current;
    if (!mgr || !ctrl) return;

    mgr.startDeviceMonitoring();
    const unsub = mgr.subscribe((snap) => setCameraSnap(snap));
    const handleUnload = () => {
      ctrl.stopAllTracks();
    };
    window.addEventListener('pagehide', handleUnload);

    return () => {
      window.removeEventListener('pagehide', handleUnload);
      unsub();
      mgr.stopDeviceMonitoring();
      ctrl.stopAllTracks();
    };
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const stream = cameraSnap.media.cameraEnabled
      ? (cameraManagerRef.current?.getVideoStream() as MediaStream | null)
      : null;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    if (stream) {
      void el.play().catch(() => {});
    }
  }, [
    cameraSnap.media.cameraEnabled,
    cameraSnap.media.activeVideoTrackCount,
    cameraSnap.media.activeVideoDeviceId,
  ]);

  const handleToggleCamera = async () => {
    if (!cameraManagerRef.current) return;
    setBusy(true);
    try {
      if (cameraSnap.media.cameraEnabled) {
        setCameraSnap(cameraManagerRef.current.disableCamera());
      } else {
        const res = await cameraManagerRef.current.enableCamera(resolution);
        setCameraSnap(res.snapshot);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeviceSelect = async (deviceId: string) => {
    if (!cameraManagerRef.current) return;
    setBusy(true);
    try {
      const res = await cameraManagerRef.current.switchCamera(deviceId, resolution);
      setCameraSnap(res.snapshot);
    } finally {
      setBusy(false);
    }
  };

  const handleResolutionChange = async (nextRes: '480p' | '720p' | '1080p') => {
    setResolution(nextRes);
    if (cameraSnap.media.cameraEnabled && cameraManagerRef.current) {
      setBusy(true);
      try {
        const res = await cameraManagerRef.current.enableCamera(
          nextRes,
          cameraSnap.selectedDeviceId ?? undefined
        );
        setCameraSnap(res.snapshot);
      } finally {
        setBusy(false);
      }
    }
  };

  const media: MediaPermissionSnapshot = cameraSnap.media;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Camera Setup"
        description="Check your camera and pick video quality."
        subNav={subNav}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            onClick={toggleTheme}
          >
            {isDarkroom ? 'Light' : 'Darkroom'}
          </Button>
        }
      />

      {cameraSnap.deviceChangeNotice ? (
        <Alert tone="warning" title="Camera changed">
          {cameraSnap.deviceChangeNotice}
        </Alert>
      ) : null}

      {media.cameraError ? (
        <Alert tone="danger" title="Camera access needed">
          {media.cameraError}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Surface padding="md" className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-ink">Preview</h2>
            <Button
              size="sm"
              variant="ghost"
              icon={<FlipHorizontal2 className="w-4 h-4" />}
              onClick={() => setMirrored((v) => !v)}
            >
              {mirrored ? 'Mirrored' : 'Normal'}
            </Button>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center">
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              className={
                media.cameraEnabled
                  ? `w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''}`
                  : 'hidden'
              }
            />
            {!media.cameraEnabled ? (
              <div className="text-center px-6 space-y-2">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-surface border border-hairline text-muted mx-auto">
                  <CameraOff className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-ink">Camera is off</p>
                <p className="text-xs text-muted max-w-xs">
                  Turn on your camera to test your framing.
                </p>
              </div>
            ) : (
              <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/70 text-white text-xs">
                Live · {resolution}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={media.cameraEnabled ? 'secondary' : 'primary'}
              loading={busy}
              icon={media.cameraEnabled ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              onClick={() => void handleToggleCamera()}
            >
              {media.cameraEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => void cameraManagerRef.current?.refreshDevices()}
            >
              Refresh Devices
            </Button>
          </div>
        </Surface>

        <Surface padding="md" className="lg:col-span-5 space-y-5">
          <h2 className="font-display text-base font-semibold text-ink">Settings</h2>

          <div className="space-y-1.5">
            <label htmlFor="setup-camera-select" className="block text-sm font-medium text-ink">
              Camera
            </label>
            <select
              id="setup-camera-select"
              value={cameraSnap.selectedDeviceId ?? ''}
              disabled={busy || cameraSnap.devices.length === 0}
              onChange={(e) => void handleDeviceSelect(e.target.value)}
              className="w-full h-11 rounded-xl bg-surface border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter"
            >
              {cameraSnap.devices.length === 0 ? (
                <option value="">Turn on camera to choose a device</option>
              ) : (
                cameraSnap.devices.map((dev) => (
                  <option key={dev.deviceId} value={dev.deviceId}>
                    {dev.label}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">Quality</p>
            <div className="flex flex-wrap gap-2">
              {(['480p', '720p', '1080p'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={busy}
                  aria-pressed={resolution === preset}
                  onClick={() => void handleResolutionChange(preset)}
                  className={[
                    'min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
                    resolution === preset
                      ? 'bg-shutter text-shutter-ink border-shutter'
                      : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
                  ].join(' ')}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
            <span>Your camera stays private and turns off automatically when you leave.</span>
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Button variant="primary" onClick={() => navigate('/booth/live')}>
              Open Photobooth
            </Button>
            <Button variant="secondary" onClick={() => navigate('/session/preview')}>
              Booth with a Friend
            </Button>
          </div>
        </Surface>
      </div>
    </div>
  );
}

/**
 * Filter-First, Camera-Centric Photobooth (v1.3.1).
 * Designed so Camera preview, Filter carousel, Layout selector, and Take Photo button
 * are all immediately accessible in the first screen on both mobile (390x844) and desktop (1440x900).
 */
export function PhotoboothLivePage({ sessionId }: { sessionId?: string }) {
  const { navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const { accountBundle } = useAuth();
  const { pushToast } = useToast();

  // If navigated with a real dual session UUID, open the unified live WebRTC Session room
  useEffect(() => {
    if (sessionId && UUID_REGEX.test(sessionId)) {
      navigate(`/session/${sessionId}`, { replace: true });
    }
  }, [sessionId, navigate]);

  const controllerRef = useRef<LocalMediaController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new LocalMediaController();
  }
  const cameraManagerRef = useRef<CameraDeviceManager | null>(null);
  if (!cameraManagerRef.current) {
    cameraManagerRef.current = new CameraDeviceManager(controllerRef.current);
  }
  const photoRegistryRef = useRef<PhotoResourceRegistry | null>(null);
  if (!photoRegistryRef.current) {
    photoRegistryRef.current = new PhotoResourceRegistry();
  }
  const photoCaptureRef = useRef<PhotoCaptureService | null>(null);
  if (!photoCaptureRef.current) {
    photoCaptureRef.current = new PhotoCaptureService(photoRegistryRef.current);
  }
  const photoCompositionRef = useRef<PhotoCompositionService | null>(null);
  if (!photoCompositionRef.current) {
    photoCompositionRef.current = new PhotoCompositionService(photoRegistryRef.current);
  }

  const frameAssetCacheRef = useRef<FrameAssetCache | null>(null);
  if (!frameAssetCacheRef.current) {
    frameAssetCacheRef.current = new FrameAssetCache(8);
  }

  const [cameraSnap, setCameraSnap] = useState<CameraDeviceSnapshot>(() =>
    cameraManagerRef.current!.getSnapshot()
  );
  const [selectedFilterId, setSelectedFilterId] = useState<BoothFilterId>(DEFAULT_BOOTH_FILTER_ID);
  const [filterIntensity, setFilterIntensity] = useState<number>(DEFAULT_BOOTH_FILTER_INTENSITY);
  const [selectedFrameId, setSelectedFrameId] = useState<BoothFrameId>(DEFAULT_BOOTH_FRAME_ID);
  const [deckMode, setDeckMode] = useState<'filters' | 'frames'>('filters');
  const [mirrored, setMirrored] = useState(true);
  const [showFramingGuide, setShowFramingGuide] = useState(false);
  const [busyCamera, setBusyCamera] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mirroredRef = useRef(mirrored);
  mirroredRef.current = mirrored;

  const filterSelectionRef = useRef({ id: selectedFilterId, intensity: filterIntensity });
  filterSelectionRef.current = { id: selectedFilterId, intensity: filterIntensity };

  const selectedFrameIdRef = useRef<BoothFrameId>(selectedFrameId);
  selectedFrameIdRef.current = selectedFrameId;

  const coordinatorRef = useRef<SyncCaptureCoordinator | null>(null);
  if (!coordinatorRef.current) {
    coordinatorRef.current = new SyncCaptureCoordinator({
      mode: 'solo',
      sessionId: 'solo-local-booth',
      localUserId: accountBundle?.account.id ?? 'solo-local-user',
      initialLayoutId: readInitialLayoutFromUrl(),
      captureShot: async () => {
        const svc = photoCaptureRef.current;
        const ctrl = controllerRef.current;
        if (!svc || !ctrl) {
          return { ok: false, localFrame: null, error: 'Camera capture is unavailable.' };
        }
        const res = await svc.captureFromVideo({
          video: videoRef.current,
          source: 'local',
          mirrored: mirroredRef.current,
          permissionGranted: ctrl.getSnapshot().cameraPermission === 'granted',
          boothFilter: filterSelectionRef.current,
          boothFrameId: selectedFrameIdRef.current,
          frameAssetCache: frameAssetCacheRef.current ?? undefined,
        });
        if (!res.ok) {
          return { ok: false, localFrame: null, error: res.error };
        }
        return { ok: true, localFrame: res.frame };
      },
      onRevokeFrame: (frame) => {
        photoRegistryRef.current?.revoke(frame.objectUrl);
      },
      onShutterFlash: () => {
        setShutterFlash(true);
        window.setTimeout(() => setShutterFlash(false), 180);
      },
    });
  }

  const [captureSnap, setCaptureSnap] = useState<CaptureSequenceSnapshot>(() =>
    coordinatorRef.current!.getSnapshot()
  );

  useEffect(() => {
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
    window.addEventListener('pagehide', handleUnload);

    return () => {
      window.removeEventListener('pagehide', handleUnload);
      unsubCam();
      unsubCoord();
      mgr.setOnActiveCameraRemoved(null);
      mgr.stopDeviceMonitoring();
      coord.restartSequence();
      registry.revokeAll();
      frameAssetCacheRef.current?.dispose();
      ctrl.stopAllTracks();
    };
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const stream = cameraSnap.media.cameraEnabled
      ? (cameraManagerRef.current?.getVideoStream() as MediaStream | null)
      : null;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    if (stream) {
      void el.play().catch(() => {});
    }
  }, [
    cameraSnap.media.cameraEnabled,
    cameraSnap.media.activeVideoTrackCount,
    cameraSnap.media.activeVideoDeviceId,
  ]);

  const preferredResolution =
    accountBundle?.privacy.defaultCameraResolution === '480p' ||
    accountBundle?.privacy.defaultCameraResolution === '1080p'
      ? accountBundle.privacy.defaultCameraResolution
      : '720p';

  const handleToggleCamera = useCallback(async () => {
    if (!cameraManagerRef.current) return;
    setBusyCamera(true);
    try {
      if (cameraSnap.media.cameraEnabled) {
        setCameraSnap(cameraManagerRef.current.disableCamera());
      } else {
        const res = await cameraManagerRef.current.enableCamera(preferredResolution);
        setCameraSnap(res.snapshot);
      }
    } finally {
      setBusyCamera(false);
    }
  }, [cameraSnap.media.cameraEnabled, preferredResolution]);

  const handleSwitchCamera = useCallback(
    async (nextDeviceId: string) => {
      if (!cameraManagerRef.current) return;
      setBusyCamera(true);
      try {
        const res = await cameraManagerRef.current.switchCamera(nextDeviceId, preferredResolution);
        setCameraSnap(res.snapshot);
      } finally {
        setBusyCamera(false);
      }
    },
    [preferredResolution]
  );

  const handleCycleCamera = () => {
    if (cameraSnap.devices.length < 2) return;
    const idx = cameraSnap.devices.findIndex((d) => d.deviceId === cameraSnap.selectedDeviceId);
    const next = cameraSnap.devices[(idx + 1) % cameraSnap.devices.length];
    if (next) {
      void handleSwitchCamera(next.deviceId);
    }
  };

  const handleCycleCountdown = () => {
    const coord = coordinatorRef.current;
    if (!coord) return;
    const idx = SUPPORTED_COUNTDOWNS.indexOf(captureSnap.countdownSeconds);
    const nextSec = SUPPORTED_COUNTDOWNS[(idx + 1) % SUPPORTED_COUNTDOWNS.length] as CountdownDuration;
    coord.setCountdownSeconds(nextSec);
  };

  const isCapturingNow =
    captureSnap.state === 'countdown' ||
    captureSnap.state === 'capturing' ||
    captureSnap.state === 'retaking';
  const showReviewView =
    captureSnap.shots.length > 0 &&
    (captureSnap.state === 'reviewing' || captureSnap.state === 'completed');

  const canEditLayout =
    captureSnap.state === 'idle' ||
    captureSnap.state === 'completed' ||
    captureSnap.state === 'cancelled' ||
    captureSnap.state === 'failed';

  const handleTakePhotoClick = async () => {
    const coord = coordinatorRef.current;
    if (!coord) return;

    if (isCapturingNow) {
      coord.cancelSequence('Canceled.');
      return;
    }

    if (!cameraSnap.media.cameraEnabled) {
      await handleToggleCamera();
      return;
    }

    const prep = coord.prepareSequence({
      layoutId: captureSnap.layoutId,
      countdownSeconds: captureSnap.countdownSeconds,
    });
    if (!prep.ok) {
      pushToast({
        tone: 'error',
        title: 'Could not start capture',
        description: prep.error ?? 'Try turning your camera off and on again.',
      });
      return;
    }
    const readyRes = coord.setLocalReady(true);
    if (!readyRes.ok) {
      pushToast({
        tone: 'error',
        title: 'Could not start countdown',
        description: readyRes.error ?? 'Please try again.',
      });
    }
  };

  const activeFilter = getBoothFilter(selectedFilterId);
  const activeFrame = getBoothFrame(selectedFrameId);
  const liveFilterCss = buildBoothFilterCss(selectedFilterId, filterIntensity);
  const activeLayout = getPhotoboothLayout(captureSnap.layoutId);

  const headerStatusText = (() => {
    if (isCapturingNow && captureSnap.activeShotIndex !== null) {
      return `Photo ${captureSnap.activeShotIndex + 1} of ${captureSnap.shotCount}`;
    }
    if (showReviewView) {
      return 'Your photo is ready!';
    }
    const parts = [getShortLayoutName(captureSnap.layoutId)];
    if (selectedFilterId !== 'original') parts.push(activeFilter.shortName);
    if (selectedFrameId !== 'none') parts.push(activeFrame.shortName);
    return parts.join(' · ');
  })();

  return (
    <div
      className="flex flex-col gap-2.5 min-w-0 max-w-full overflow-x-hidden"
      data-testid="filter-first-booth"
    >
      {/* Compact Top Bar */}
      <header
        className="flex items-center justify-between gap-2 h-10 shrink-0"
        data-testid="booth-top-bar"
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/booth')}
            aria-label="Back to Photobooth"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-ink hover:border-hairline-strong transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold text-ink leading-tight truncate">
              Photobooth
            </h1>
            <p className="text-[11px] text-muted leading-tight truncate">{headerStatusText}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMirrored((v) => !v)}
            aria-pressed={mirrored}
            aria-label={mirrored ? 'Turn off mirror preview' : 'Mirror camera preview'}
            title={mirrored ? 'Mirrored' : 'Normal'}
            className={[
              'inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer',
              mirrored
                ? 'bg-subtle border-hairline-strong text-ink'
                : 'bg-surface border-hairline text-muted hover:text-ink',
            ].join(' ')}
          >
            <FlipHorizontal2 className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setShowFramingGuide((v) => !v)}
            aria-pressed={showFramingGuide}
            aria-label={showFramingGuide ? 'Hide framing guide' : 'Show framing guide'}
            title={showFramingGuide ? 'Hide guide' : 'Show guide'}
            className={[
              'inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer',
              showFramingGuide
                ? 'bg-subtle border-shutter text-shutter'
                : 'bg-surface border-hairline text-muted hover:text-ink',
            ].join(' ')}
          >
            <Maximize2 className="w-4 h-4" aria-hidden="true" />
          </button>

          {cameraSnap.devices.length > 1 ? (
            <button
              type="button"
              onClick={handleCycleCamera}
              disabled={busyCamera}
              aria-label="Switch camera"
              title="Switch camera"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-muted hover:text-ink transition-colors cursor-pointer"
            >
              <SwitchCamera className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDarkroom ? 'Switch to light mode' : 'Switch to darkroom mode'}
            title={isDarkroom ? 'Light' : 'Darkroom'}
            className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-muted hover:text-ink transition-colors cursor-pointer"
          >
            {isDarkroom ? (
              <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <div className="hidden sm:block">
            <Button
              variant="secondary"
              size="sm"
              icon={<Users className="w-3.5 h-3.5" />}
              onClick={() => navigate('/session/preview')}
            >
              With a Friend
            </Button>
          </div>
        </div>
      </header>

      {/* Camera Alerts (Only when relevant) */}
      {cameraSnap.deviceChangeNotice ? (
        <Alert tone="warning" title="Camera changed">
          {cameraSnap.deviceChangeNotice}
        </Alert>
      ) : null}

      {cameraSnap.media.cameraError ? (
        <Alert tone="danger" title="Camera needed">
          {cameraSnap.media.cameraError}
        </Alert>
      ) : null}

      {captureSnap.error ? (
        <Alert tone="danger" title="Could not take photo">
          {captureSnap.error}
        </Alert>
      ) : null}

      {/* Main Camera-First Stage (Fits First Screen on Mobile 390x844, 360x740 & Desktop 1440x900) */}
      {!showReviewView ? (
        <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_320px] gap-2.5 lg:gap-4 h-[calc(100dvh-11.5rem)] min-h-[470px] lg:h-[calc(100vh-6.25rem)] lg:max-h-[820px]">
          {/* Primary Camera Column */}
          <div className="flex flex-col flex-1 min-h-0 min-w-0 gap-2">
            {/* Dominant Live Camera Preview */}
            <div
              data-testid="booth-camera-preview"
              className="relative flex-1 min-h-[190px] w-full rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center"
            >
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                style={{ filter: liveFilterCss }}
                data-testid="booth-live-video"
                className={
                  cameraSnap.media.cameraEnabled
                    ? `w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''}`
                    : 'hidden'
                }
              />

              {/* Live Cute Photo Frame Overlay (Matches Final Export 1:1) */}
              <BoothFrameOverlay
                frameId={selectedFrameId}
                assetCache={frameAssetCacheRef.current ?? undefined}
              />

              {cameraSnap.media.cameraEnabled && showFramingGuide ? (
                <CameraFramingGuide
                  layoutId={captureSnap.layoutId}
                  mode="solo"
                  slotIndex={captureSnap.activeShotIndex ?? 0}
                />
              ) : null}

              {/* Subtle active filter/frame readout on live video (centered inside frame when framed so corner ornaments stay unobstructed) */}
              {cameraSnap.media.cameraEnabled &&
              (selectedFilterId !== 'original' || selectedFrameId !== 'none') ? (
                <div
                  className={[
                    'absolute z-15 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-xs text-white text-xs font-medium pointer-events-none whitespace-nowrap',
                    selectedFrameId !== 'none'
                      ? 'top-[8%] left-1/2 -translate-x-1/2'
                      : 'top-3 left-3',
                  ].join(' ')}
                  data-testid="booth-active-filter-indicator"
                >
                  {[
                    selectedFilterId !== 'original' ? activeFilter.name : null,
                    selectedFrameId !== 'none' ? activeFrame.name : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              ) : null}

              {/* Shutter Flash */}
              {shutterFlash ? (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-white/85 pointer-events-none z-20"
                />
              ) : null}

              {/* Crisp Countdown Overlay */}
              {captureSnap.state === 'countdown' && captureSnap.countdownDisplaySecond !== null ? (
                <div
                  role="status"
                  aria-live="assertive"
                  className="absolute inset-0 bg-black/35 flex flex-col items-center justify-center pointer-events-none z-20"
                >
                  <span className="font-display text-7xl sm:text-8xl font-bold text-white drop-shadow">
                    {captureSnap.countdownDisplaySecond === 0
                      ? 'Smile!'
                      : captureSnap.countdownDisplaySecond}
                  </span>
                  {captureSnap.activeShotIndex !== null ? (
                    <span className="text-xs font-mono text-white/90 mt-1.5">
                      Photo {captureSnap.activeShotIndex + 1} of {captureSnap.shotCount}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {/* Clean Camera-Off Prompt (Unfiltered so UI contrast stays crisp) */}
              {!cameraSnap.media.cameraEnabled ? (
                <div className="relative z-15 text-center px-5 py-4 rounded-2xl bg-surface/92 backdrop-blur-xs border border-hairline max-w-[260px] space-y-2.5">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle border border-hairline text-shutter mx-auto">
                    <Camera className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-ink">Camera is off</p>
                    <p className="text-xs text-muted">
                      {selectedFilterId === 'original' && selectedFrameId === 'none'
                        ? 'Pick a filter or frame, then turn on your camera.'
                        : `${[
                            selectedFilterId !== 'original' ? activeFilter.name : null,
                            selectedFrameId !== 'none' ? activeFrame.name : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')} ready — turn on your camera.`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={busyCamera}
                    icon={<Camera className="w-4 h-4" />}
                    onClick={() => void handleToggleCamera()}
                    data-testid="booth-enable-camera-btn"
                  >
                    Turn On Camera
                  </Button>
                </div>
              ) : null}
            </div>

            {/* Bottom Docked Capture Deck (Always visible without scrolling) */}
            <div
              className="shrink-0 bg-surface border border-hairline rounded-2xl p-2 sm:p-2.5 space-y-1.5"
              data-testid="booth-capture-deck"
            >
              {/* Compact Filters / Frames Switcher Row */}
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div
                  role="tablist"
                  aria-label="Booth styling options"
                  className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-subtle border border-hairline"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={deckMode === 'filters'}
                    data-testid="booth-tab-filters"
                    onClick={() => setDeckMode('filters')}
                    className={[
                      'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      deckMode === 'filters'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-muted hover:text-ink',
                    ].join(' ')}
                  >
                    Filters{selectedFilterId !== 'original' ? ` · ${activeFilter.shortName}` : ''}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={deckMode === 'frames'}
                    data-testid="booth-tab-frames"
                    onClick={() => setDeckMode('frames')}
                    className={[
                      'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      deckMode === 'frames'
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-muted hover:text-ink',
                    ].join(' ')}
                  >
                    Frames{selectedFrameId !== 'none' ? ` · ${activeFrame.shortName}` : ''}
                  </button>
                </div>

                {deckMode === 'frames' ? (
                  <span className="text-[11px] text-muted truncate">
                    Optional · Sanrio frames
                  </span>
                ) : null}
              </div>

              {/* 1. Active Horizontal Carousel (Filters OR Frames) */}
              {deckMode === 'filters' ? (
                <BoothFilterStrip
                  compact
                  selectedFilterId={selectedFilterId}
                  intensity={filterIntensity}
                  onSelectFilter={setSelectedFilterId}
                  onIntensityChange={setFilterIntensity}
                  disabled={isCapturingNow}
                />
              ) : (
                <BoothFrameStrip
                  compact
                  selectedFrameId={selectedFrameId}
                  onSelectFrame={setSelectedFrameId}
                  disabled={isCapturingNow}
                />
              )}

              {/* 2. Mobile Compact Horizontal Layout Strip (Desktop uses right rail) */}
              <div className="lg:hidden">
                <BoothLayoutPicker
                  variant="strip"
                  selectedLayoutId={captureSnap.layoutId}
                  onSelectLayout={(id) => coordinatorRef.current?.setLayout(id)}
                  disabled={!canEditLayout}
                />
              </div>

              {/* 3. Primary Shutter Row: Timer + Large Take Photo Button + Camera Toggle */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                {/* Timer Quick Selector */}
                <button
                  type="button"
                  disabled={isCapturingNow}
                  onClick={handleCycleCountdown}
                  aria-label={`Timer: ${captureSnap.countdownSeconds === 0 ? 'Off' : `${captureSnap.countdownSeconds} seconds`}. Tap to change.`}
                  data-testid="booth-timer-cycle-btn"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[68px] px-3 rounded-xl bg-subtle border border-hairline text-xs font-semibold text-ink hover:border-hairline-strong transition-colors cursor-pointer disabled:opacity-55"
                >
                  <Clock className="w-4 h-4 text-muted" aria-hidden="true" />
                  <span>{captureSnap.countdownSeconds === 0 ? 'Off' : `${captureSnap.countdownSeconds}s`}</span>
                </button>

                {/* Primary Take Photo Button */}
                <button
                  type="button"
                  disabled={busyCamera}
                  onClick={() => void handleTakePhotoClick()}
                  data-testid="booth-take-photo-btn"
                  className={[
                    'flex-1 max-w-[230px] min-h-[48px] px-5 rounded-full font-display text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-all duration-150 cursor-pointer disabled:opacity-60',
                    isCapturingNow
                      ? 'bg-danger text-white hover:opacity-90'
                      : 'bg-shutter text-shutter-ink hover:bg-shutter-hover active:scale-[0.98]',
                  ].join(' ')}
                >
                  {isCapturingNow ? (
                    <>
                      <X className="w-4 h-4" aria-hidden="true" />
                      <span>Cancel</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      <span>Take Photo</span>
                    </>
                  )}
                </button>

                {/* Camera Power Toggle */}
                <button
                  type="button"
                  disabled={busyCamera || isCapturingNow}
                  onClick={() => void handleToggleCamera()}
                  aria-label={cameraSnap.media.cameraEnabled ? 'Turn off camera' : 'Turn on camera'}
                  title={cameraSnap.media.cameraEnabled ? 'Turn off camera' : 'Turn on camera'}
                  data-testid="booth-camera-toggle-btn"
                  className={[
                    'inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-55',
                    cameraSnap.media.cameraEnabled
                      ? 'bg-subtle border-hairline-strong text-ink hover:border-shutter'
                      : 'bg-surface border-hairline text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {cameraSnap.media.cameraEnabled ? (
                    <CameraOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Camera className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Compact Right Rail (Layouts + Timer + Camera Device) */}
          <aside
            aria-label="Layout and timer"
            className="hidden lg:flex lg:flex-col justify-between gap-3 min-h-0"
          >
            <div className="space-y-3 overflow-y-auto min-h-0 pr-0.5">
              <Surface padding="sm" className="space-y-2.5 shrink-0">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <h2 className="font-display text-sm font-semibold text-ink">Choose a layout</h2>
                  <span className="text-xs text-muted">
                    {activeLayout.shotCount} {activeLayout.shotCount === 1 ? 'shot' : 'shots'}
                  </span>
                </div>
                <BoothLayoutPicker
                  variant="grid"
                  columnsClassName="grid-cols-2"
                  selectedLayoutId={captureSnap.layoutId}
                  onSelectLayout={(id) => coordinatorRef.current?.setLayout(id)}
                  disabled={!canEditLayout}
                />
              </Surface>

              <Surface padding="sm" className="space-y-3 shrink-0">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">Timer</span>
                    <span className="text-xs text-muted">
                      {captureSnap.countdownSeconds === 0 ? 'Off' : `${captureSnap.countdownSeconds}s`}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Countdown timer">
                    {SUPPORTED_COUNTDOWNS.map((sec) => {
                      const active = captureSnap.countdownSeconds === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          disabled={isCapturingNow}
                          aria-pressed={active}
                          onClick={() => coordinatorRef.current?.setCountdownSeconds(sec)}
                          className={[
                            'min-h-[36px] rounded-lg text-xs font-medium border transition-colors cursor-pointer',
                            active
                              ? 'bg-shutter text-shutter-ink border-shutter'
                              : 'bg-canvas text-ink border-hairline hover:border-hairline-strong',
                          ].join(' ')}
                        >
                          {sec === 0 ? 'Off' : `${sec}s`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {cameraSnap.devices.length > 0 ? (
                  <div className="space-y-1.5">
                    <label htmlFor="live-camera-select" className="block text-xs font-semibold text-ink">
                      Camera
                    </label>
                    <select
                      id="live-camera-select"
                      value={cameraSnap.selectedDeviceId ?? ''}
                      disabled={busyCamera || isCapturingNow}
                      onChange={(e) => void handleSwitchCamera(e.target.value)}
                      className="w-full h-9 rounded-xl bg-canvas border border-hairline px-2.5 text-xs font-medium text-ink focus:outline-none focus:border-shutter"
                    >
                      {cameraSnap.devices.map((dev) => (
                        <option key={dev.deviceId} value={dev.deviceId}>
                          {dev.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </Surface>
            </div>

            <Surface padding="sm" className="shrink-0 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">Booth with a Friend</p>
                <p className="text-[11px] text-muted truncate">Take synced photos together</p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                icon={<Users className="w-3.5 h-3.5" />}
                onClick={() => navigate('/session/preview')}
              >
                Invite
              </Button>
            </Surface>
          </aside>
        </div>
      ) : null}

      {/* Post-Capture Review Screen (Retake, Keep Photo, Save to Gallery, Edit in Studio) */}
      {showReviewView && coordinatorRef.current && photoCompositionRef.current ? (
        <PhotoboothCapturePanel
          reviewOnly
          mode="solo"
          coordinator={coordinatorRef.current}
          snapshot={captureSnap}
          compositionService={photoCompositionRef.current}
          dataChannelOpen
          localCameraEnabled={cameraSnap.media.cameraEnabled}
          remoteCameraLive={false}
          isDarkroom={isDarkroom}
          boothFrameId={selectedFrameId}
          boothFilterId={selectedFilterId}
          frameAssetCache={frameAssetCacheRef.current ?? undefined}
          onEnableCameraClick={() => void handleToggleCamera()}
          onOpenInStudio={() => {
            const payload = buildStudioPayloadFromCapture({
              sequenceId: captureSnap.sequenceId,
              mode: 'solo',
              layoutId: captureSnap.layoutId,
              shots: captureSnap.shots,
              darkroomDefault: isDarkroom,
              boothFilterId: selectedFilterId,
              boothFrameId: selectedFrameId,
            });
            if (payload) {
              const id = saveStudioHandoffSession(payload);
              navigate(`/studio/${encodeURIComponent(id)}`);
            }
          }}
        />
      ) : null}
    </div>
  );
}

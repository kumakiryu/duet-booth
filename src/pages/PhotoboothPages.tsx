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
  Wand2,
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
  DEFAULT_CAMERA_EFFECT_ID,
  getCameraEffect,
  type CameraEffectId,
} from '../lib/photobooth/camera-effects';
import { LayoutPreviewGraphic } from '../components/photobooth/LayoutPreviewGraphic';
import { PhotoboothCapturePanel } from '../components/photobooth/PhotoboothCapturePanel';
import { CameraFramingGuide } from '../components/photobooth/CameraFramingGuide';
import { LiveCameraEffectCanvas } from '../components/photobooth/LiveCameraEffectCanvas';
import { getShortLayoutName } from '../components/photobooth/BoothLayoutPicker';
import { UnifiedCameraTopBar } from '../components/photobooth/UnifiedCameraTopBar';
import { UnifiedCameraControlDock } from '../components/photobooth/UnifiedCameraControlDock';
import { UnifiedCameraWorkspace } from '../components/photobooth/UnifiedCameraWorkspace';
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
    { label: 'Creative Studio', to: '/studio/preview', active: false },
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

      {/* Three Clear Photobooth & Creative Studio Modes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
        <Surface padding="md" className="flex flex-col justify-between gap-4 border-hairline-strong">
          <div className="space-y-2">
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
              size="sm"
              icon={<Camera className="w-4 h-4" />}
              onClick={() => navigate(`/booth/live?layout=${encodeURIComponent(selectedLayout)}`)}
            >
              Open Photobooth
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate('/booth/setup')}>
              Camera Setup
            </Button>
          </div>
        </Surface>

        <Surface padding="md" className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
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
              size="sm"
              icon={<Video className="w-4 h-4" />}
              onClick={() => navigate('/session/preview')}
            >
              Start Live Session
            </Button>
          </div>
        </Surface>

        <Surface padding="md" className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-shutter">
              <Wand2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Creative Studio
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Style strips or upload photos with filters, Sanrio frames, stickers, and layouts.
            </p>
          </div>
          <div>
            <Button
              variant="secondary"
              size="sm"
              icon={<Wand2 className="w-4 h-4" />}
              onClick={() => navigate('/studio/preview')}
              data-testid="hub-open-studio-btn"
            >
              Open Creative Studio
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

  const [cameraSnap, setCameraSnap] = useState<CameraDeviceSnapshot>(() =>
    cameraManagerRef.current!.getSnapshot()
  );
  const [selectedFilterId, setSelectedFilterId] = useState<BoothFilterId>(DEFAULT_BOOTH_FILTER_ID);
  const [filterIntensity, setFilterIntensity] = useState<number>(DEFAULT_BOOTH_FILTER_INTENSITY);
  const [selectedEffectId, setSelectedEffectId] = useState<CameraEffectId>(DEFAULT_CAMERA_EFFECT_ID);
  const [mirrored, setMirrored] = useState(true);
  const [showFramingGuide, setShowFramingGuide] = useState(false);
  const [busyCamera, setBusyCamera] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [reviewDismissed, setReviewDismissed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mirroredRef = useRef(mirrored);
  mirroredRef.current = mirrored;

  const filterSelectionRef = useRef({ id: selectedFilterId, intensity: filterIntensity });
  filterSelectionRef.current = { id: selectedFilterId, intensity: filterIntensity };

  const selectedEffectIdRef = useRef<CameraEffectId>(selectedEffectId);
  selectedEffectIdRef.current = selectedEffectId;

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
          cameraEffectId: selectedEffectIdRef.current,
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
      ctrl.stopAllTracks();
    };
  }, []);

  const hasReviewableShots =
    captureSnap.shots.length > 0 &&
    (captureSnap.state === 'reviewing' || captureSnap.state === 'completed');
  const isReviewViewOpen = hasReviewableShots && !reviewDismissed;

  useEffect(() => {
    if (captureSnap.state === 'reviewing') {
      setReviewDismissed(false);
    }
  }, [captureSnap.state, captureSnap.sequenceId]);

  useEffect(() => {
    if (isReviewViewOpen) return;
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
    isReviewViewOpen,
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

  const isCapturingNow =
    captureSnap.state === 'countdown' ||
    captureSnap.state === 'capturing' ||
    captureSnap.state === 'retaking';
  const showReviewView = isReviewViewOpen;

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

    setReviewDismissed(false);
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
  const activeEffect = getCameraEffect(selectedEffectId);
  const liveFilterCss = buildBoothFilterCss(selectedFilterId, filterIntensity);

  const headerStatusText = (() => {
    if (isCapturingNow && captureSnap.activeShotIndex !== null) {
      return `Photo ${captureSnap.activeShotIndex + 1} of ${captureSnap.shotCount}`;
    }
    if (showReviewView) {
      return 'Your photo is ready!';
    }
    const parts = [getShortLayoutName(captureSnap.layoutId)];
    if (selectedFilterId !== 'original') parts.push(activeFilter.shortName);
    if (selectedEffectId !== 'none') parts.push(activeEffect.shortName);
    return parts.join(' · ');
  })();

  const topBar = (
    <UnifiedCameraTopBar
      mode="solo"
      title="Photobooth"
      statusText={headerStatusText}
      statusTone={cameraSnap.media.cameraEnabled ? 'success' : 'neutral'}
      onBackOrLeave={() => navigate('/booth')}
      backOrLeaveLabel="Back"
      mirrored={mirrored}
      onToggleMirror={() => setMirrored((v) => !v)}
      showGuide={showFramingGuide}
      onToggleGuide={() => setShowFramingGuide((v) => !v)}
      isDarkroom={isDarkroom}
      onToggleTheme={toggleTheme}
      devices={cameraSnap.devices}
      selectedDeviceId={cameraSnap.selectedDeviceId}
      onSelectDevice={(id) => void handleSwitchCamera(id)}
      deviceSwitchDisabled={busyCamera || isCapturingNow}
    />
  );

  const stage = (
    <div
      data-testid="booth-camera-preview"
      className="relative flex-1 min-h-0 w-full rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center"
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

      {/* Real-Time WebcamToy-Style Live Camera Effect Renderer */}
      <LiveCameraEffectCanvas
        videoRef={videoRef}
        effectId={selectedEffectId}
        active={cameraSnap.media.cameraEnabled}
        mirrored={mirrored}
        cssFilter={liveFilterCss}
      />

      {cameraSnap.media.cameraEnabled && showFramingGuide ? (
        <CameraFramingGuide
          layoutId={captureSnap.layoutId}
          mode="solo"
          slotIndex={captureSnap.activeShotIndex ?? 0}
        />
      ) : null}

      {/* Minimal active style indicator */}
      {cameraSnap.media.cameraEnabled &&
      (selectedFilterId !== 'original' || selectedEffectId !== 'none') ? (
        <div
          className="absolute top-2.5 left-2.5 z-15 px-2 py-0.5 rounded-lg bg-black/55 backdrop-blur-xs text-white text-[11px] font-medium pointer-events-none whitespace-nowrap"
          data-testid="booth-active-filter-indicator"
        >
          {[
            selectedFilterId !== 'original' ? activeFilter.shortName : null,
            selectedEffectId !== 'none' ? activeEffect.shortName : null,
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

      {/* Clear Camera-Off State */}
      {!cameraSnap.media.cameraEnabled ? (
        <div className="relative z-15 text-center px-5 py-4 rounded-2xl bg-surface/92 backdrop-blur-xs border border-hairline max-w-[250px] space-y-2.5">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle border border-hairline text-shutter mx-auto">
            <Camera className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-ink">Camera is off</p>
            <p className="text-xs text-muted">Turn on your camera to preview and take photos.</p>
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
  );

  const dock = (
    <UnifiedCameraControlDock
      mode="solo"
      snapshot={captureSnap}
      dataChannelOpen
      localCameraEnabled={cameraSnap.media.cameraEnabled}
      cameraBusy={busyCamera}
      onToggleCamera={() => void handleToggleCamera()}
      selectedEffectId={selectedEffectId}
      onSelectEffect={setSelectedEffectId}
      selectedFilterId={selectedFilterId}
      filterIntensity={filterIntensity}
      onSelectFilter={setSelectedFilterId}
      onFilterIntensityChange={setFilterIntensity}
      onSelectLayout={(id) => coordinatorRef.current?.setLayout(id)}
      onSelectCountdown={(sec) => coordinatorRef.current?.setCountdownSeconds(sec)}
      onTakePhoto={() => void handleTakePhotoClick()}
      onCancelCapture={() => coordinatorRef.current?.cancelSequence('Canceled.')}
      onKeepPhoto={() => coordinatorRef.current?.confirmCompleted()}
      hasReviewShots={hasReviewableShots}
      onOpenReview={() => setReviewDismissed(false)}
      noticeText={cameraSnap.media.cameraError || captureSnap.error || cameraSnap.deviceChangeNotice}
    />
  );

  const reviewContent =
    coordinatorRef.current && photoCompositionRef.current ? (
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
        boothFrameId="none"
        boothFilterId={selectedFilterId}
        onBackToCamera={() => setReviewDismissed(true)}
        onEnableCameraClick={() => void handleToggleCamera()}
        onOpenInStudio={() => {
          const payload = buildStudioPayloadFromCapture({
            sequenceId: captureSnap.sequenceId,
            mode: 'solo',
            layoutId: captureSnap.layoutId,
            shots: captureSnap.shots,
            darkroomDefault: isDarkroom,
            boothFilterId: selectedFilterId,
            boothFrameId: 'none',
          });
          if (payload) {
            const id = saveStudioHandoffSession(payload);
            navigate(`/studio/${encodeURIComponent(id)}`);
          }
        }}
      />
    ) : null;

  return (
    <UnifiedCameraWorkspace
      testId="filter-first-booth"
      topBar={topBar}
      stage={stage}
      dock={dock}
      showReview={showReviewView}
      reviewContent={reviewContent}
    />
  );
}

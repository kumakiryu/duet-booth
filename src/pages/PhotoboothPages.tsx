import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  FlipHorizontal2,
  Maximize2,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Users,
  Video,
} from 'lucide-react';
import { PageHeader, type SubNavLink } from '../components/layout/PageHeader';
import { Surface } from '../components/ui/Surface';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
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
import type { CaptureSequenceSnapshot, PhotoboothLayoutId } from '../lib/photobooth/types';
import { LayoutPreviewGraphic } from '../components/photobooth/LayoutPreviewGraphic';
import { PhotoboothCapturePanel } from '../components/photobooth/PhotoboothCapturePanel';
import { CameraFramingGuide } from '../components/photobooth/CameraFramingGuide';
import {
  buildStudioPayloadFromCapture,
  saveStudioHandoffSession,
} from '../lib/studio/handoff-store';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function useBoothSubNav(active: 'hub' | 'setup' | 'live'): readonly SubNavLink[] {
  return [
    { label: 'Photobooth Hub', to: '/booth', active: active === 'hub' },
    { label: 'Camera Setup', to: '/booth/setup', active: active === 'setup' },
    { label: 'Live Booth', to: '/booth/live', active: active === 'live' },
  ];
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
        description="Snap photo strips together in a live room or solo."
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

      {/* Two Clear Modes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Surface padding="md" className="flex flex-col justify-between gap-5 border-hairline-strong">
          <div className="space-y-2.5">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-shutter">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Booth with a Friend
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Invite a connection into a private room to pose together with a shared countdown.
            </p>
          </div>
          <div>
            <Button
              variant="primary"
              icon={<Video className="w-4 h-4" />}
              onClick={() => navigate('/session/preview')}
            >
              Start Live Session
            </Button>
          </div>
        </Surface>

        <Surface padding="md" className="flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
              <Camera className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Solo Photobooth
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Test your lighting and take solo photo strips right in your browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Camera className="w-4 h-4" />}
              onClick={() => navigate('/booth/live')}
            >
              Open Solo Booth
            </Button>
            <Button variant="secondary" onClick={() => navigate('/booth/setup')}>
              Camera Setup
            </Button>
          </div>
        </Surface>
      </div>

      {/* Layout Preview */}
      <section aria-labelledby="layouts-grid-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="layouts-grid-heading" className="font-display text-base font-semibold text-ink">
            Available Layouts
          </h2>
          <span className="text-xs text-muted">
            Selected: {current.name} ({current.shotCount}{' '}
            {current.shotCount === 1 ? 'shot' : 'shots'})
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {PHOTOBOOTH_LAYOUTS.map((layout) => {
            const active = layout.id === selectedLayout;
            return (
              <button
                key={layout.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedLayout(layout.id)}
                className={[
                  'text-left p-3.5 rounded-2xl border transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-3',
                  active
                    ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                    : 'bg-surface border-hairline hover:border-hairline-strong',
                ].join(' ')}
              >
                <div className="flex items-center justify-center py-2 bg-canvas rounded-xl border border-hairline">
                  <LayoutPreviewGraphic layout={layout} selected={active} className="h-16 w-auto" />
                </div>
                <div className="space-y-0.5">
                  <p className="font-display text-sm font-semibold text-ink">{layout.name}</p>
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
        description="Test your camera, pick a device, and adjust video quality."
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
        <Alert tone="danger" title="Camera access issue">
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
                  Turn on your camera to preview framing. It turns off automatically when you leave.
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
          <h2 className="font-display text-base font-semibold text-ink">Camera Settings</h2>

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
                <option value="">Turn on camera to list devices</option>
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
            <p className="text-sm font-medium text-ink">Video quality</p>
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
            <span>Your camera stays strictly private and turns off as soon as you leave this page.</span>
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Button variant="primary" onClick={() => navigate('/booth/live')}>
              Open Solo Booth
            </Button>
            <Button variant="secondary" onClick={() => navigate('/session/preview')}>
              Live Sessions
            </Button>
          </div>
        </Surface>
      </div>
    </div>
  );
}

export function PhotoboothLivePage({ sessionId }: { sessionId?: string }) {
  const { navigate } = useRouter();
  const { isDarkroom, toggleTheme } = useTheme();
  const { accountBundle } = useAuth();
  const subNav = useBoothSubNav('live');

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
  const [mirrored, setMirrored] = useState(true);
  const [showFramingGuide, setShowFramingGuide] = useState(true);
  const [busyCamera, setBusyCamera] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mirroredRef = useRef(mirrored);
  mirroredRef.current = mirrored;

  const coordinatorRef = useRef<SyncCaptureCoordinator | null>(null);
  if (!coordinatorRef.current) {
    coordinatorRef.current = new SyncCaptureCoordinator({
      mode: 'solo',
      sessionId: 'solo-local-booth',
      localUserId: accountBundle?.account.id ?? 'solo-local-user',
      captureShot: async () => {
        const svc = photoCaptureRef.current;
        const ctrl = controllerRef.current;
        if (!svc || !ctrl) {
          return { ok: false, localFrame: null, error: 'Capture service unavailable.' };
        }
        const res = await svc.captureFromVideo({
          video: videoRef.current,
          source: 'local',
          mirrored: mirroredRef.current,
          permissionGranted: ctrl.getSnapshot().cameraPermission === 'granted',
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

  const handleSwitchCamera = async (nextDeviceId: string) => {
    if (!cameraManagerRef.current) return;
    setBusyCamera(true);
    try {
      const res = await cameraManagerRef.current.switchCamera(nextDeviceId, preferredResolution);
      setCameraSnap(res.snapshot);
    } finally {
      setBusyCamera(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Solo Photobooth"
        description="Turn on your camera, pick a layout, and take a photo strip."
        subNav={subNav}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={isDarkroom ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              onClick={toggleTheme}
            >
              {isDarkroom ? 'Light' : 'Darkroom'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Users className="w-4 h-4" />}
              onClick={() => navigate('/session/preview')}
            >
              Booth with a Friend
            </Button>
          </div>
        }
      />

      {cameraSnap.deviceChangeNotice ? (
        <Alert tone="warning" title="Camera changed">
          {cameraSnap.deviceChangeNotice}
        </Alert>
      ) : null}

      {cameraSnap.media.cameraError ? (
        <Alert tone="danger" title="Camera issue">
          {cameraSnap.media.cameraError}
        </Alert>
      ) : null}

      {/* Solo Local Viewfinder Stage */}
      <Surface padding="md" className="space-y-4">
        <div className="relative aspect-video max-w-3xl mx-auto rounded-2xl overflow-hidden bg-subtle border border-hairline flex items-center justify-center">
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            className={
              cameraSnap.media.cameraEnabled
                ? `w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''}`
                : 'hidden'
            }
          />
          {cameraSnap.media.cameraEnabled && showFramingGuide ? (
            <CameraFramingGuide
              layoutId={captureSnap.layoutId}
              mode="solo"
              slotIndex={captureSnap.activeShotIndex ?? 0}
            />
          ) : null}
          {shutterFlash ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-white/85 pointer-events-none"
            />
          ) : null}
          {captureSnap.state === 'countdown' && captureSnap.countdownDisplaySecond !== null ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-black/35 flex flex-col items-center justify-center pointer-events-none"
            >
              <span className="font-display text-7xl font-bold text-white drop-shadow">
                {captureSnap.countdownDisplaySecond === 0
                  ? 'HOLD'
                  : captureSnap.countdownDisplaySecond}
              </span>
              {captureSnap.activeShotIndex !== null ? (
                <span className="text-xs font-mono text-white/90 mt-1">
                  Shot {captureSnap.activeShotIndex + 1} of {captureSnap.shotCount}
                </span>
              ) : null}
            </div>
          ) : null}
          {!cameraSnap.media.cameraEnabled ? (
            <div className="text-center px-6 space-y-2.5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-surface border border-hairline text-muted mx-auto">
                <CameraOff className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-ink">Camera is off</p>
              <p className="text-xs text-muted max-w-sm">
                Click Enable Camera below to activate your webcam for solo photobooth capture.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            size="sm"
            variant={cameraSnap.media.cameraEnabled ? 'secondary' : 'primary'}
            loading={busyCamera}
            icon={
              cameraSnap.media.cameraEnabled ? (
                <CameraOff className="w-4 h-4" />
              ) : (
                <Camera className="w-4 h-4" />
              )
            }
            onClick={() => void handleToggleCamera()}
          >
            {cameraSnap.media.cameraEnabled ? 'Turn Off Camera' : 'Enable Camera'}
          </Button>

          {cameraSnap.devices.length > 0 ? (
            <select
              aria-label="Select camera device"
              value={cameraSnap.selectedDeviceId ?? ''}
              disabled={busyCamera}
              onChange={(e) => void handleSwitchCamera(e.target.value)}
              className="h-9 rounded-xl bg-surface border border-hairline px-3 text-xs font-medium text-ink focus:outline-none focus:border-shutter"
            >
              {cameraSnap.devices.map((dev) => (
                <option key={dev.deviceId} value={dev.deviceId}>
                  {dev.label}
                </option>
              ))}
            </select>
          ) : null}

          <Button
            size="sm"
            variant="ghost"
            icon={<FlipHorizontal2 className="w-4 h-4" />}
            onClick={() => setMirrored((v) => !v)}
          >
            {mirrored ? 'Mirrored' : 'Unmirrored'}
          </Button>

          <Button
            size="sm"
            variant={showFramingGuide ? 'secondary' : 'ghost'}
            icon={<Maximize2 className="w-4 h-4" />}
            onClick={() => setShowFramingGuide((v) => !v)}
          >
            {showFramingGuide ? 'Frame Guide On' : 'Frame Guide Off'}
          </Button>
        </div>
      </Surface>

      {/* Reusable Phase 5 Capture Panel in Solo Local Mode */}
      {coordinatorRef.current && photoCompositionRef.current ? (
        <PhotoboothCapturePanel
          mode="solo"
          coordinator={coordinatorRef.current}
          snapshot={captureSnap}
          compositionService={photoCompositionRef.current}
          dataChannelOpen
          localCameraEnabled={cameraSnap.media.cameraEnabled}
          remoteCameraLive={false}
          isDarkroom={isDarkroom}
          onEnableCameraClick={() => void handleToggleCamera()}
          onOpenInStudio={() => {
            const payload = buildStudioPayloadFromCapture({
              sequenceId: captureSnap.sequenceId,
              mode: 'solo',
              layoutId: captureSnap.layoutId,
              shots: captureSnap.shots,
              darkroomDefault: isDarkroom,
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

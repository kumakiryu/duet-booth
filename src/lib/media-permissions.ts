/**
 * Explicit Camera & Microphone Permission & Track Lifecycle Controller.
 * Strict Consent Guarantees:
 * - Camera and microphone are ALWAYS disabled by default.
 * - Zero automatic getUserMedia() activation on page load or session accept.
 * - Separate camera and microphone permission requests.
 * - Clear denial/error explanations for user recovery.
 * - Immediate synchronous track.stop() termination on disable, leave, block, or unmount.
 */

export type MediaPermissionState =
  | 'not_requested'
  | 'requesting'
  | 'granted'
  | 'denied'
  | 'unavailable';

export interface MediaDeviceInfoLike {
  readonly deviceId: string;
  readonly kind: string;
  readonly label: string;
  readonly groupId?: string;
}

export interface MediaTrackLike {
  readonly id?: string;
  readonly kind: string;
  readonly label?: string;
  enabled: boolean;
  readyState: string;
  onended?: ((this: unknown, ev: unknown) => unknown) | null;
  getSettings?: () => { deviceId?: string; width?: number; height?: number };
  stop(): void;
}

export interface MediaStreamLike {
  getTracks(): MediaTrackLike[];
  getVideoTracks(): MediaTrackLike[];
  getAudioTracks(): MediaTrackLike[];
}

export interface MediaDevicesLike {
  getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStreamLike>;
  enumerateDevices?: () => Promise<MediaDeviceInfoLike[]>;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export interface MediaPermissionSnapshot {
  cameraPermission: MediaPermissionState;
  micPermission: MediaPermissionState;
  cameraEnabled: boolean;
  micEnabled: boolean;
  cameraError: string | null;
  micError: string | null;
  activeVideoTrackCount: number;
  activeAudioTrackCount: number;
  activeVideoDeviceId: string | null;
}

export function describeMediaError(kind: 'camera' | 'microphone', error: unknown): {
  state: MediaPermissionState;
  message: string;
} {
  const errName = (error as { name?: string } | null)?.name ?? '';
  const deviceLabel = kind === 'camera' ? 'camera' : 'microphone';

  if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
    return {
      state: 'denied',
      message: `Browser ${deviceLabel} permission was denied. Allow ${deviceLabel} access in your browser site settings, then click Retry.`,
    };
  }
  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
    return {
      state: 'unavailable',
      message: `No ${deviceLabel} device was detected on this system.`,
    };
  }
  if (errName === 'OverconstrainedError' || errName === 'ConstraintNotSatisfiedError') {
    return {
      state: 'unavailable',
      message: `The selected ${deviceLabel} is no longer available or does not support the requested format. Try selecting another camera.`,
    };
  }
  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    return {
      state: 'unavailable',
      message: `Your ${deviceLabel} appears to be in use by another application. Close the other app and try again.`,
    };
  }
  if (errName === 'SecurityError') {
    return {
      state: 'denied',
      message: `Browser security settings blocked ${deviceLabel} access (HTTPS or localhost is required).`,
    };
  }
  return {
    state: 'unavailable',
    message: `Could not access your ${deviceLabel}. Please verify device permissions and retry.`,
  };
}

export class LocalMediaController {
  protected readonly devices: MediaDevicesLike | null;
  private videoStream: MediaStreamLike | null = null;
  private audioStream: MediaStreamLike | null = null;
  private cameraPermission: MediaPermissionState = 'not_requested';
  private micPermission: MediaPermissionState = 'not_requested';
  private cameraError: string | null = null;
  private micError: string | null = null;
  private activeVideoDeviceId: string | null = null;
  private onVideoTrackEndedCallback: (() => void) | null = null;

  constructor(devices?: MediaDevicesLike | null) {
    if (devices !== undefined) {
      this.devices = devices;
    } else if (
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices?.getUserMedia === 'function'
    ) {
      this.devices = navigator.mediaDevices as unknown as MediaDevicesLike;
    } else {
      this.devices = null;
    }
  }

  setOnVideoTrackEnded(callback: (() => void) | null) {
    this.onVideoTrackEndedCallback = callback;
  }

  getDevicesApi(): MediaDevicesLike | null {
    return this.devices;
  }

  getActiveVideoDeviceId(): string | null {
    const track = this.getVideoTrack();
    if (!track) return null;
    const settingsId = track.getSettings?.()?.deviceId;
    return settingsId || this.activeVideoDeviceId;
  }

  getSnapshot(): MediaPermissionSnapshot {
    const videoTracks = this.videoStream?.getVideoTracks().filter((t) => t.readyState !== 'ended') ?? [];
    const audioTracks = this.audioStream?.getAudioTracks().filter((t) => t.readyState !== 'ended') ?? [];

    return {
      cameraPermission: this.cameraPermission,
      micPermission: this.micPermission,
      cameraEnabled: videoTracks.length > 0 && videoTracks.some((t) => t.enabled),
      micEnabled: audioTracks.length > 0 && audioTracks.some((t) => t.enabled),
      cameraError: this.cameraError,
      micError: this.micError,
      activeVideoTrackCount: videoTracks.length,
      activeAudioTrackCount: audioTracks.length,
      activeVideoDeviceId: videoTracks.length > 0 ? this.getActiveVideoDeviceId() : null,
    };
  }

  getVideoStream(): MediaStreamLike | null {
    return this.videoStream;
  }

  getAudioStream(): MediaStreamLike | null {
    return this.audioStream;
  }

  getVideoTrack(): MediaTrackLike | null {
    return this.videoStream?.getVideoTracks().find((t) => t.readyState !== 'ended') ?? null;
  }

  getAudioTrack(): MediaTrackLike | null {
    return this.audioStream?.getAudioTracks().find((t) => t.readyState !== 'ended') ?? null;
  }

  /**
   * Explicitly requests camera permission and starts a video track only when triggered by user action.
   * Supports selecting a specific camera deviceId without touching microphone state.
   */
  async enableCamera(
    resolution: '480p' | '720p' | '1080p' = '720p',
    deviceId?: string
  ): Promise<{
    ok: boolean;
    track: MediaTrackLike | null;
    snapshot: MediaPermissionSnapshot;
  }> {
    this.cameraError = null;
    if (!this.devices) {
      this.cameraPermission = 'unavailable';
      this.cameraError = 'Camera access is not available in this browser environment.';
      return { ok: false, track: null, snapshot: this.getSnapshot() };
    }

    // Stop any stale video stream before acquiring a fresh track so hardware locks are cleanly released
    this.disableCamera();
    this.cameraPermission = 'requesting';

    const dims =
      resolution === '1080p'
        ? { width: { ideal: 1920 }, height: { ideal: 1080 } }
        : resolution === '480p'
          ? { width: { ideal: 854 }, height: { ideal: 480 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } };

    const videoConstraints: MediaTrackConstraints = deviceId
      ? { ...dims, deviceId: { exact: deviceId } }
      : { ...dims, facingMode: 'user' };

    try {
      const stream = await this.devices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });
      this.videoStream = stream;
      this.cameraPermission = 'granted';
      const track = this.getVideoTrack();
      this.activeVideoDeviceId = track?.getSettings?.()?.deviceId ?? deviceId ?? null;
      if (track) {
        track.onended = () => {
          if (this.videoStream === stream) {
            this.videoStream = null;
            this.activeVideoDeviceId = null;
            this.cameraError =
              'Your active camera disconnected or became unavailable. Select another camera or re-enable camera access.';
            this.onVideoTrackEndedCallback?.();
          }
        };
      }
      return {
        ok: true,
        track,
        snapshot: this.getSnapshot(),
      };
    } catch (error) {
      const described = describeMediaError('camera', error);
      this.cameraPermission = described.state;
      this.cameraError = described.message;
      this.activeVideoDeviceId = null;
      return { ok: false, track: null, snapshot: this.getSnapshot() };
    }
  }

  /**
   * Explicitly requests microphone permission and starts an audio track only when triggered by user action.
   */
  async enableMicrophone(): Promise<{
    ok: boolean;
    track: MediaTrackLike | null;
    snapshot: MediaPermissionSnapshot;
  }> {
    this.micError = null;
    if (!this.devices) {
      this.micPermission = 'unavailable';
      this.micError = 'Microphone access is not available in this browser environment.';
      return { ok: false, track: null, snapshot: this.getSnapshot() };
    }

    this.disableMicrophone();
    this.micPermission = 'requesting';

    try {
      const stream = await this.devices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.audioStream = stream;
      this.micPermission = 'granted';
      return {
        ok: true,
        track: this.getAudioTrack(),
        snapshot: this.getSnapshot(),
      };
    } catch (error) {
      const described = describeMediaError('microphone', error);
      this.micPermission = described.state;
      this.micError = described.message;
      return { ok: false, track: null, snapshot: this.getSnapshot() };
    }
  }

  disableCamera(): MediaPermissionSnapshot {
    if (this.videoStream) {
      for (const track of this.videoStream.getTracks()) {
        try {
          track.enabled = false;
          track.stop();
        } catch {
          // Best-effort immediate hardware release
        }
      }
      this.videoStream = null;
    }
    this.activeVideoDeviceId = null;
    return this.getSnapshot();
  }

  disableMicrophone(): MediaPermissionSnapshot {
    if (this.audioStream) {
      for (const track of this.audioStream.getTracks()) {
        try {
          track.enabled = false;
          track.stop();
        } catch {
          // Best-effort immediate hardware release
        }
      }
      this.audioStream = null;
    }
    return this.getSnapshot();
  }

  /**
   * Immediately terminates all local camera & microphone hardware tracks.
   * Called on Leave Session, Report & Block, server termination, page unload, and unmount.
   */
  stopAllTracks(): MediaPermissionSnapshot {
    this.disableCamera();
    this.disableMicrophone();
    return this.getSnapshot();
  }
}

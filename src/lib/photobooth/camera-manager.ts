import {
  LocalMediaController,
  type MediaPermissionSnapshot,
  type MediaStreamLike,
  type MediaTrackLike,
} from '../media-permissions';

export interface CameraDeviceInfo {
  readonly deviceId: string;
  readonly label: string;
  readonly isActive: boolean;
}

export interface CameraDeviceSnapshot {
  readonly media: MediaPermissionSnapshot;
  readonly devices: readonly CameraDeviceInfo[];
  readonly selectedDeviceId: string | null;
  readonly deviceChangeNotice: string | null;
}

export type CameraDeviceListener = (snapshot: CameraDeviceSnapshot) => void;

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
export class CameraDeviceManager {
  private readonly controller: LocalMediaController;
  private readonly listeners = new Set<CameraDeviceListener>();

  private devices: CameraDeviceInfo[] = [];
  private selectedDeviceId: string | null = null;
  private deviceChangeNotice: string | null = null;
  private boundDeviceChange: (() => void) | null = null;
  private onTrackRemovedCallback: (() => void) | null = null;
  private disposed = false;

  constructor(controller: LocalMediaController) {
    this.controller = controller;
    this.controller.setOnVideoTrackEnded(() => {
      if (this.disposed) return;
      this.deviceChangeNotice =
        'Your active camera was disconnected or stopped by the system. Select another camera or re-enable camera access.';
      void this.refreshDevices();
      this.onTrackRemovedCallback?.();
      this.emit();
    });
  }

  public setOnActiveCameraRemoved(callback: (() => void) | null) {
    this.onTrackRemovedCallback = callback;
  }

  public subscribe(listener: CameraDeviceListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    if (this.disposed) return;
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  public getSnapshot(): CameraDeviceSnapshot {
    const media = this.controller.getSnapshot();
    const activeId = media.activeVideoDeviceId;
    return {
      media,
      devices: this.devices.map((d) => ({
        ...d,
        isActive: Boolean(activeId && d.deviceId === activeId),
      })),
      selectedDeviceId: this.selectedDeviceId ?? activeId,
      deviceChangeNotice: this.deviceChangeNotice,
    };
  }

  public getVideoStream(): MediaStreamLike | null {
    return this.controller.getVideoStream();
  }

  public getVideoTrack(): MediaTrackLike | null {
    return this.controller.getVideoTrack();
  }

  public clearDeviceNotice() {
    if (this.deviceChangeNotice !== null) {
      this.deviceChangeNotice = null;
      this.emit();
    }
  }

  /**
   * Starts listening for hot-plug `devicechange` events (never triggers getUserMedia).
   */
  public startDeviceMonitoring() {
    if (this.disposed || this.boundDeviceChange) return;
    const api = this.controller.getDevicesApi();
    if (api && typeof api.addEventListener === 'function') {
      this.boundDeviceChange = () => {
        void this.handleDeviceChange();
      };
      api.addEventListener('devicechange', this.boundDeviceChange);
    }
    void this.refreshDevices();
  }

  public async refreshDevices(): Promise<readonly CameraDeviceInfo[]> {
    const api = this.controller.getDevicesApi();
    if (!api || typeof api.enumerateDevices !== 'function') {
      this.devices = [];
      this.emit();
      return this.devices;
    }

    try {
      const all = await api.enumerateDevices();
      const videoInputs = all.filter((d) => d.kind === 'videoinput');
      const activeId = this.controller.getActiveVideoDeviceId();

      this.devices = videoInputs.map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label?.trim() ? d.label.trim() : `Camera ${idx + 1}`,
        isActive: Boolean(activeId && d.deviceId === activeId),
      }));

      // If the previously selected device vanished, update selection safely
      if (
        this.selectedDeviceId &&
        !this.devices.some((d) => d.deviceId === this.selectedDeviceId)
      ) {
        this.selectedDeviceId = this.devices[0]?.deviceId ?? null;
      } else if (!this.selectedDeviceId && this.devices.length > 0) {
        this.selectedDeviceId = activeId ?? this.devices[0].deviceId;
      }
    } catch {
      // Ignore transient enumerateDevices failures
    }

    this.emit();
    return this.devices;
  }

  private async handleDeviceChange() {
    if (this.disposed) return;
    const activeIdBefore = this.controller.getActiveVideoDeviceId();
    const wasEnabled = this.controller.getSnapshot().cameraEnabled;

    await this.refreshDevices();

    if (wasEnabled && activeIdBefore) {
      const stillPresent = this.devices.some((d) => d.deviceId === activeIdBefore);
      if (!stillPresent) {
        // Active camera unplugged — stop stale track cleanly and notify caller
        this.controller.disableCamera();
        this.deviceChangeNotice =
          this.devices.length > 0
            ? 'Your active camera was unplugged. Choose another available camera and click Enable Camera.'
            : 'Your active camera was unplugged and no other video cameras are currently detected.';
        this.onTrackRemovedCallback?.();
        this.emit();
        return;
      }
    }

    if (this.devices.length === 0 && wasEnabled) {
      this.controller.disableCamera();
      this.deviceChangeNotice = 'No camera devices are currently available.';
      this.onTrackRemovedCallback?.();
      this.emit();
    }
  }

  /**
   * Selects a preferred deviceId. If camera is currently OFF, this ONLY stores the choice
   * without calling getUserMedia (preserving explicit camera-off behavior).
   */
  public selectCameraDeviceId(deviceId: string | null) {
    this.selectedDeviceId = deviceId;
    this.deviceChangeNotice = null;
    this.emit();
  }

  /**
   * Explicitly enables the camera (using selectedDeviceId when provided).
   * Must only be called from a direct user gesture.
   */
  public async enableCamera(
    resolution: '480p' | '720p' | '1080p' = '720p',
    deviceId?: string
  ): Promise<{
    ok: boolean;
    track: MediaTrackLike | null;
    stream: MediaStreamLike | null;
    snapshot: CameraDeviceSnapshot;
  }> {
    this.deviceChangeNotice = null;
    const targetDeviceId = deviceId ?? this.selectedDeviceId ?? undefined;
    const res = await this.controller.enableCamera(resolution, targetDeviceId);
    if (res.ok) {
      this.selectedDeviceId = res.snapshot.activeVideoDeviceId ?? targetDeviceId ?? null;
      await this.refreshDevices();
    } else {
      this.emit();
    }
    return {
      ok: res.ok,
      track: res.track,
      stream: res.ok ? this.controller.getVideoStream() : null,
      snapshot: this.getSnapshot(),
    };
  }

  /**
   * Switches to a different camera deviceId cleanly.
   * - Stops the obsolete camera track before/during switch so zero orphan tracks remain running.
   * - Preserves microphone state independently.
   * - Returns the new track & stream so WebRTCPeerManager.setVideoTrack() replaces the sender track seamlessly.
   */
  public async switchCamera(
    nextDeviceId: string,
    resolution: '480p' | '720p' | '1080p' = '720p'
  ): Promise<{
    ok: boolean;
    track: MediaTrackLike | null;
    stream: MediaStreamLike | null;
    snapshot: CameraDeviceSnapshot;
  }> {
    this.selectedDeviceId = nextDeviceId;
    this.deviceChangeNotice = null;

    // If camera is currently OFF, only update the preference — never auto-activate camera!
    if (!this.controller.getSnapshot().cameraEnabled) {
      this.emit();
      return {
        ok: true,
        track: null,
        stream: null,
        snapshot: this.getSnapshot(),
      };
    }

    const res = await this.controller.enableCamera(resolution, nextDeviceId);
    if (res.ok) {
      this.selectedDeviceId = res.snapshot.activeVideoDeviceId ?? nextDeviceId;
      await this.refreshDevices();
    } else {
      this.emit();
    }
    return {
      ok: res.ok,
      track: res.track,
      stream: res.ok ? this.controller.getVideoStream() : null,
      snapshot: this.getSnapshot(),
    };
  }

  public disableCamera(): CameraDeviceSnapshot {
    this.controller.disableCamera();
    this.emit();
    return this.getSnapshot();
  }

  public stopDeviceMonitoring() {
    const api = this.controller.getDevicesApi();
    if (api && this.boundDeviceChange && typeof api.removeEventListener === 'function') {
      api.removeEventListener('devicechange', this.boundDeviceChange);
    }
    this.boundDeviceChange = null;
    this.controller.setOnVideoTrackEnded(null);
  }

  public dispose() {
    this.disposed = true;
    this.stopDeviceMonitoring();
    this.listeners.clear();
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { WebRTCPeerManager } from './webrtc-manager';
import { LocalMediaController, type MediaDevicesLike, type MediaStreamLike, type MediaTrackLike } from './media-permissions';
import { PhotoResourceRegistry } from './photobooth/photo-capture';
import { SyncCaptureCoordinator } from './photobooth/sync-coordinator';

class FakeTrack {
  public id: string;
  public kind: 'video' | 'audio';
  public readyState: 'live' | 'ended' = 'live';
  public enabled = true;
  public muted = false;
  public label: string;
  public stopped = false;
  public onended: (() => void) | null = null;
  public onmute: (() => void) | null = null;
  public onunmute: (() => void) | null = null;
  constructor(id: string, kind: 'video' | 'audio') {
    this.id = id;
    this.kind = kind;
    this.label = `Synthetic ${kind} ${id}`;
  }
  stop() {
    this.stopped = true;
    this.readyState = 'ended';
  }
  getSettings() {
    return { deviceId: `dev-${this.id}` };
  }
}

class FakeMediaStream {
  private tracks: FakeTrack[];
  constructor(tracks: FakeTrack[] = []) {
    this.tracks = [...tracks];
  }
  getTracks() {
    return [...this.tracks];
  }
  getVideoTracks() {
    return this.tracks.filter((t) => t.kind === 'video');
  }
  getAudioTracks() {
    return this.tracks.filter((t) => t.kind === 'audio');
  }
  addTrack(track: FakeTrack) {
    this.tracks.push(track);
  }
  removeTrack(track: FakeTrack) {
    this.tracks = this.tracks.filter((t) => t !== track);
  }
}

class FakeRTCPeerConnection {
  public static instances: FakeRTCPeerConnection[] = [];
  public connectionState: RTCPeerConnectionState = 'new';
  public iceConnectionState: RTCIceConnectionState = 'new';
  public iceGatheringState: RTCIceGatheringState = 'new';
  public signalingState: RTCSignalingState = 'stable';
  public localDescription: RTCSessionDescriptionInit | null = null;
  public remoteDescription: RTCSessionDescriptionInit | null = null;

  public onnegotiationneeded: (() => void) | null = null;
  public onicecandidate: ((e: { candidate: null }) => void) | null = null;
  public ontrack: ((e: { track: FakeTrack }) => void) | null = null;
  public ondatachannel: ((e: { channel: FakeDataChannel }) => void) | null = null;
  public onicegatheringstatechange: (() => void) | null = null;
  public onsignalingstatechange: (() => void) | null = null;
  public oniceconnectionstatechange: (() => void) | null = null;
  public onconnectionstatechange: (() => void) | null = null;

  public offerCalls: Array<{ iceRestart?: boolean }> = [];
  public senders: Array<{ track: FakeTrack | null; replaceTrack: (t: FakeTrack | null) => Promise<void> }> = [];
  public removeTrackCalls = 0;
  public closed = false;

  constructor(_config: RTCConfiguration) {
    FakeRTCPeerConnection.instances.push(this);
  }

  createDataChannel(_label: string) {
    return new FakeDataChannel();
  }

  async createOffer(options?: { iceRestart?: boolean }): Promise<RTCSessionDescriptionInit> {
    this.offerCalls.push(options ?? {});
    return { type: 'offer', sdp: `v=0\r\no=- ${this.offerCalls.length} 2 IN IP4 127.0.0.1\r\n` };
  }

  async createAnswer(): Promise<RTCSessionDescriptionInit> {
    return { type: 'answer', sdp: 'v=0\r\no=- 99 2 IN IP4 127.0.0.1\r\n' };
  }

  async setLocalDescription(desc: RTCSessionDescriptionInit) {
    this.localDescription = desc;
  }

  async setRemoteDescription(desc: RTCSessionDescriptionInit) {
    this.remoteDescription = desc;
  }

  async addIceCandidate(_c: RTCIceCandidateInit) {}

  addTrack(track: FakeTrack) {
    const sender: {
      track: FakeTrack | null;
      replaceTrack: (next: FakeTrack | null) => Promise<void>;
    } = {
      track,
      replaceTrack: async (next: FakeTrack | null) => {
        sender.track = next;
      },
    };
    this.senders.push(sender);
    return sender;
  }

  removeTrack(sender: { track: FakeTrack | null }) {
    this.removeTrackCalls += 1;
    sender.track = null;
  }

  async getStats() {
    return new Map();
  }

  close() {
    this.closed = true;
    this.connectionState = 'closed';
  }
}

class FakeDataChannel {
  public readyState: RTCDataChannelState = 'open';
  public onopen: (() => void) | null = null;
  public onclose: (() => void) | null = null;
  public onerror: (() => void) | null = null;
  public onmessage: ((e: { data: string }) => void) | null = null;
  public sent: string[] = [];
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.readyState = 'closed';
  }
}

function installBrowserStubs() {
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevPC = (globalThis as Record<string, unknown>).RTCPeerConnection;
  const prevMS = (globalThis as Record<string, unknown>).MediaStream;

  const timers: Array<{ id: number; fn: () => void; ms: number; cleared: boolean }> = [];
  let nextId = 1;

  (globalThis as Record<string, unknown>).window = {
    setTimeout: (fn: () => void, ms: number) => {
      const entry = { id: nextId++, fn, ms, cleared: false };
      timers.push(entry);
      return entry.id;
    },
    clearTimeout: (id: number) => {
      const t = timers.find((x) => x.id === id);
      if (t) t.cleared = true;
    },
    setInterval: (_fn: () => void, _ms: number) => nextId++,
    clearInterval: (_id: number) => {},
  };
  (globalThis as Record<string, unknown>).RTCPeerConnection = FakeRTCPeerConnection;
  (globalThis as Record<string, unknown>).MediaStream = FakeMediaStream;

  return {
    timers,
    restore() {
      (globalThis as Record<string, unknown>).window = prevWindow;
      (globalThis as Record<string, unknown>).RTCPeerConnection = prevPC;
      (globalThis as Record<string, unknown>).MediaStream = prevMS;
    },
  };
}

test('WebRTCPeerManager preserves single peer connection across dual tracks, recovers from transient failed state via ICE restart, and cleans up remote tracks on close', async () => {
  FakeRTCPeerConnection.instances = [];
  const stubs = installBrowserStubs();
  const signals: Array<Record<string, unknown>> = [];
  const reports: string[] = [];
  const remoteStreams: MediaStream[] = [];

  try {
    // localUserId > remoteUserId => impolite peer (creates offer directly on ICE restart)
    const manager = new WebRTCPeerManager({
      sessionId: 'sess-regression-1',
      localUserId: 'user-b',
      remoteUserId: 'user-a',
      iceConfig: {
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
        iceTransportPolicy: 'all',
        stunConfigured: true,
        turnConfigured: false,
        credentialMode: 'none',
        ttlSeconds: 300,
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
      },
      callbacks: {
        sendSignal: (payload) => signals.push(payload),
        onRemoteStream: (stream) => remoteStreams.push(stream),
        onDiagnosticsChange: () => {},
        onConnectionStateReport: (st) => reports.push(st),
      },
    });

    manager.start();
    assert.equal(FakeRTCPeerConnection.instances.length, 1);
    const pc = FakeRTCPeerConnection.instances[0];

    // Attach local camera track and replace it (camera switch) without recreating PeerConnection
    const localTrack1 = new FakeTrack('cam-1', 'video');
    const localStream1 = new FakeMediaStream([localTrack1]);
    await manager.setVideoTrack(
      localTrack1 as unknown as MediaStreamTrack,
      localStream1 as unknown as MediaStream
    );
    assert.equal(pc.senders.length, 1);
    assert.equal(pc.senders[0].track, localTrack1);

    const localTrack2 = new FakeTrack('cam-2', 'video');
    const localStream2 = new FakeMediaStream([localTrack2]);
    await manager.setVideoTrack(
      localTrack2 as unknown as MediaStreamTrack,
      localStream2 as unknown as MediaStream
    );
    assert.equal(pc.senders.length, 1, 'Camera switch must replaceTrack rather than duplicate sender');
    assert.equal(pc.senders[0].track, localTrack2);
    assert.equal(FakeRTCPeerConnection.instances.length, 1);

    // Simulate Camera OFF -> Camera ON toggle: must call replaceTrack(null) then replaceTrack(newTrack)
    // WITHOUT calling pc.removeTrack() so remote peer resumes immediately with zero SDP renegotiation stalls
    await manager.setVideoTrack(null, null);
    assert.equal(pc.removeTrackCalls, 0, 'Disabling camera must NOT call removeTrack');
    assert.equal(pc.senders.length, 1);
    assert.equal(pc.senders[0].track, null);

    const localTrack3 = new FakeTrack('cam-3', 'video');
    const localStream3 = new FakeMediaStream([localTrack3]);
    await manager.setVideoTrack(
      localTrack3 as unknown as MediaStreamTrack,
      localStream3 as unknown as MediaStream
    );
    assert.equal(pc.removeTrackCalls, 0);
    assert.equal(pc.senders.length, 1, 'Re-enabling camera must reuse existing sender');
    assert.equal(pc.senders[0].track, localTrack3);

    // Receive remote camera track (dual-camera stream) and verify mute -> unmute emits fresh snapshots
    const remoteVideoTrack = new FakeTrack('remote-cam-1', 'video');
    pc.ontrack?.({ track: remoteVideoTrack });
    assert.ok(remoteStreams.length >= 2);
    const latestRemote = remoteStreams[remoteStreams.length - 1] as unknown as FakeMediaStream;
    assert.equal(latestRemote.getVideoTracks().length, 1);

    const beforeMuteCount = remoteStreams.length;
    remoteVideoTrack.muted = true;
    remoteVideoTrack.onmute?.();
    assert.equal(remoteStreams.length, beforeMuteCount + 1, 'Remote track mute must emit stream snapshot');

    remoteVideoTrack.muted = false;
    remoteVideoTrack.onunmute?.();
    assert.equal(remoteStreams.length, beforeMuteCount + 2, 'Remote track unmute must emit stream snapshot');

    // Connect initially
    pc.connectionState = 'connected';
    pc.onconnectionstatechange?.();
    assert.deepEqual(reports, ['connected']);

    // Simulate transient WebRTC failure during active dual session:
    // Must report recoverable 'disconnected' (NOT immediate terminal 'failed') and initiate ICE restart
    pc.connectionState = 'failed';
    pc.onconnectionstatechange?.();
    await new Promise((r) => setTimeout(r, 10));
    assert.deepEqual(reports, ['connected', 'disconnected']);
    assert.ok(
      pc.offerCalls.some((o) => o.iceRestart === true),
      'ICE restart offer must be triggered immediately on transient failure'
    );

    // Simulate recovery before 15s grace timer expires
    pc.connectionState = 'connected';
    pc.onconnectionstatechange?.();
    assert.deepEqual(reports, ['connected', 'disconnected', 'connected']);

    // Verify recovery timers were cleared on reconnect
    for (const t of stubs.timers) {
      assert.equal(t.cleared, true, 'All failure recovery timers must be cleared upon reconnection');
    }

    // Close manager and verify remote track is stopped & PC closed
    manager.close();
    assert.equal(pc.closed, true);
    assert.equal(remoteVideoTrack.stopped, true);
  } finally {
    stubs.restore();
  }
});

test('LocalMediaController & PhotoResourceRegistry stop all hardware tracks and revoke all blob URLs cleanly on teardown', async () => {
  const createdTracks: FakeTrack[] = [];
  const fakeDevices: MediaDevicesLike = {
    getUserMedia: async (constraints) => {
      const tracks: FakeTrack[] = [];
      if (constraints.video) {
        const vt = new FakeTrack(`v-${createdTracks.length + 1}`, 'video');
        createdTracks.push(vt);
        tracks.push(vt);
      }
      if (constraints.audio) {
        const at = new FakeTrack(`a-${createdTracks.length + 1}`, 'audio');
        createdTracks.push(at);
        tracks.push(at);
      }
      return new FakeMediaStream(tracks) as unknown as MediaStreamLike;
    },
    enumerateDevices: async () => [],
  };

  const controller = new LocalMediaController(fakeDevices);
  const camRes = await controller.enableCamera('720p');
  assert.equal(camRes.ok, true);
  assert.equal(controller.getSnapshot().cameraEnabled, true);

  const micRes = await controller.enableMicrophone();
  assert.equal(micRes.ok, true);
  assert.equal(controller.getSnapshot().micEnabled, true);

  const revoked: string[] = [];
  const registry = new PhotoResourceRegistry((url) => revoked.push(url));
  registry.register('blob:frame-1');
  registry.register('blob:frame-2');
  assert.equal(registry.getActiveCount(), 2);

  // Teardown cleanup
  registry.revokeAll();
  const afterSnap = controller.stopAllTracks();
  assert.equal(afterSnap.cameraEnabled, false);
  assert.equal(afterSnap.micEnabled, false);
  assert.equal(afterSnap.activeVideoTrackCount, 0);
  assert.equal(afterSnap.activeAudioTrackCount, 0);
  assert.equal(registry.getActiveCount(), 0);
  assert.deepEqual(revoked.sort(), ['blob:frame-1', 'blob:frame-2']);
  for (const t of createdTracks) {
    assert.equal(t.stopped, true, `Track ${t.id} must be stopped during camera cleanup`);
  }

  // Ensure SyncCaptureCoordinator handles capture with active cameraEffectId reflected in CapturedFrame
  let activeEffect = 'fisheye';
  const coord = new SyncCaptureCoordinator({
    mode: 'solo',
    sessionId: 'solo-fx-test',
    localUserId: 'u1',
    captureShot: async () => ({
      ok: true,
      localFrame: {
        id: `f-${activeEffect}`,
        source: 'local',
        blob: new Blob(['ok'], { type: 'image/png' }),
        objectUrl: `blob:${activeEffect}`,
        mimeType: 'image/png',
        width: 640,
        height: 480,
        capturedAtLocalMs: Date.now(),
        mirrored: true,
        cameraEffectId: activeEffect as 'fisheye',
      },
    }),
  });
  coord.setLocalCameraAvailable(true);
  const prep = coord.prepareSequence({ layoutId: 'single_portrait', countdownSeconds: 0 });
  assert.equal(prep.ok, true);
  activeEffect = 'rainbow_prism';
  const ready = coord.setLocalReady(true);
  assert.equal(ready.ok, true);
  // ZERO_SECOND_LEAD_MS in scheduler is 450ms, so poll until captured or timeout
  const deadline = Date.now() + 2000;
  while (coord.getSnapshot().shots[0]?.status !== 'captured' && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 40));
  }
  const snap = coord.getSnapshot();
  assert.equal(snap.shots.length, 1);
  assert.equal(snap.shots[0].status, 'captured');
  assert.equal(snap.shots[0].localFrame?.cameraEffectId, 'rainbow_prism');
  coord.dispose();
  // Type reference guard
  const _checkTrack: MediaTrackLike | null = null;
  assert.equal(_checkTrack, null);
});

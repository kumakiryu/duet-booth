import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LocalMediaController,
  type MediaDevicesLike,
  type MediaStreamLike,
  type MediaTrackLike,
} from './media-permissions.ts';

function createFakeTrack(kind: 'video' | 'audio'): MediaTrackLike & { stopCount: number } {
  const track = {
    id: `${kind}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    enabled: true,
    readyState: 'live',
    stopCount: 0,
    stop() {
      this.stopCount += 1;
      this.readyState = 'ended';
      this.enabled = false;
    },
  };
  return track;
}

function createFakeStream(tracks: MediaTrackLike[]): MediaStreamLike {
  return {
    getTracks: () => tracks,
    getVideoTracks: () => tracks.filter((t) => t.kind === 'video'),
    getAudioTracks: () => tracks.filter((t) => t.kind === 'audio'),
  };
}

test('LocalMediaController keeps camera and microphone strictly disabled by default with zero auto-activation', () => {
  let getUserMediaCalls = 0;
  const fakeDevices: MediaDevicesLike = {
    async getUserMedia() {
      getUserMediaCalls += 1;
      return createFakeStream([]);
    },
  };

  const controller = new LocalMediaController(fakeDevices);
  const snap = controller.getSnapshot();

  assert.equal(getUserMediaCalls, 0, 'Constructing media controller must never call getUserMedia');
  assert.equal(snap.cameraPermission, 'not_requested');
  assert.equal(snap.micPermission, 'not_requested');
  assert.equal(snap.cameraEnabled, false);
  assert.equal(snap.micEnabled, false);
  assert.equal(snap.activeVideoTrackCount, 0);
  assert.equal(snap.activeAudioTrackCount, 0);
});

test('LocalMediaController handles separate explicit camera/mic grants, toggles, and immediate track.stop() cleanup', async () => {
  const createdTracks: Array<MediaTrackLike & { stopCount: number }> = [];
  const requestedConstraints: MediaStreamConstraints[] = [];

  const fakeDevices: MediaDevicesLike = {
    async getUserMedia(constraints) {
      requestedConstraints.push(constraints);
      if (constraints.video) {
        const vt = createFakeTrack('video');
        createdTracks.push(vt);
        return createFakeStream([vt]);
      }
      const at = createFakeTrack('audio');
      createdTracks.push(at);
      return createFakeStream([at]);
    },
  };

  const controller = new LocalMediaController(fakeDevices);

  // Explicit camera enable requests ONLY video (audio: false)
  const camRes = await controller.enableCamera('720p');
  assert.equal(camRes.ok, true);
  assert.equal(camRes.snapshot.cameraPermission, 'granted');
  assert.equal(camRes.snapshot.cameraEnabled, true);
  assert.equal(camRes.snapshot.micPermission, 'not_requested');
  assert.equal(camRes.snapshot.micEnabled, false);
  assert.equal(requestedConstraints[0].audio, false);

  // Explicit microphone enable requests ONLY audio (video: false)
  const micRes = await controller.enableMicrophone();
  assert.equal(micRes.ok, true);
  assert.equal(micRes.snapshot.micPermission, 'granted');
  assert.equal(micRes.snapshot.micEnabled, true);
  assert.equal(requestedConstraints[1].video, false);

  // Immediate track termination on leave/block stops every active track synchronously
  const afterStop = controller.stopAllTracks();
  assert.equal(afterStop.cameraEnabled, false);
  assert.equal(afterStop.micEnabled, false);
  assert.equal(afterStop.activeVideoTrackCount, 0);
  assert.equal(afterStop.activeAudioTrackCount, 0);
  for (const t of createdTracks) {
    assert.equal(t.readyState, 'ended');
    assert.equal(t.stopCount, 1);
  }
});

test('LocalMediaController reports clear guidance on permission denial and missing devices', async () => {
  const deniedDevices: MediaDevicesLike = {
    async getUserMedia(constraints) {
      if (constraints.video) {
        const err = new Error('Permission denied');
        err.name = 'NotAllowedError';
        throw err;
      }
      const err = new Error('No microphone');
      err.name = 'NotFoundError';
      throw err;
    },
  };

  const controller = new LocalMediaController(deniedDevices);

  const cam = await controller.enableCamera();
  assert.equal(cam.ok, false);
  assert.equal(cam.snapshot.cameraPermission, 'denied');
  assert.equal(cam.snapshot.cameraEnabled, false);
  assert.ok(cam.snapshot.cameraError?.toLowerCase().includes('denied'));

  const mic = await controller.enableMicrophone();
  assert.equal(mic.ok, false);
  assert.equal(mic.snapshot.micPermission, 'unavailable');
  assert.equal(mic.snapshot.micEnabled, false);
  assert.ok(mic.snapshot.micError?.toLowerCase().includes('no microphone'));
});

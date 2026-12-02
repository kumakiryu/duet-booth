import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  LocalMediaController,
  type MediaDevicesLike,
  type MediaStreamLike,
  type MediaTrackLike,
} from '../media-permissions';
import {
  ClockOffsetEstimator,
  MAX_ACCEPTABLE_SYNC_DEVIATION_MS,
  computeClockSample,
  evaluateSyncDeviation,
} from './clock-sync';
import { CameraDeviceManager } from './camera-manager';
import {
  buildCompositionPlan,
  computeCoverCropRect,
  computePreviewCropGuide,
  resolveDualSlotSplit,
} from './composition';
import { PHOTOBOOTH_LAYOUTS, getPhotoboothLayout, validateLayoutRegistry } from './layouts';
import { PhotoResourceRegistry, validateVideoReadiness } from './photo-capture';
import {
  CAPTURE_PROTOCOL_VERSION,
  MAX_CAPTURE_DC_BYTES,
  createUniqueId,
  parseCaptureMessage,
  serializeCaptureMessage,
} from './protocol';
import {
  CaptureScheduler,
  ZERO_SECOND_LEAD_MS,
  computeCountdownDisplaySecond,
  computeScheduledCaptureTimestampMs,
} from './scheduler';
import { evaluateCaptureTransition, isCaptureSequenceInProgress } from './state-machine';
import { SyncCaptureCoordinator } from './sync-coordinator';
import { CAPTURE_STATES, type CapturedFrame } from './types';

function createMockFrame(id: string, source: 'local' | 'remote_stream' = 'local'): CapturedFrame {
  return {
    id,
    source,
    blob: new Blob(['mock-image-bytes'], { type: 'image/webp' }),
    objectUrl: `blob:duetbooth/${id}`,
    mimeType: 'image/webp',
    width: 1280,
    height: 720,
    capturedAtLocalMs: Date.now(),
    mirrored: source === 'local',
  };
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================================
// 1. Capture State Machine Tests
// ============================================================================
describe('Capture State Machine', () => {
  it('defines all 12 required Phase 5 capture states', () => {
    assert.equal(CAPTURE_STATES.length, 12);
    for (const expected of [
      'idle',
      'preparing',
      'waiting_for_participant',
      'ready',
      'countdown',
      'capturing',
      'reviewing',
      'retaking',
      'completed',
      'cancelled',
      'failed',
      'participant_disconnected',
    ] as const) {
      assert.ok(CAPTURE_STATES.includes(expected));
    }
  });

  it('permits valid lifecycle transitions and rejects illegal state jumps', () => {
    assert.equal(evaluateCaptureTransition('idle', 'waiting_for_participant').allowed, true);
    assert.equal(evaluateCaptureTransition('waiting_for_participant', 'ready').allowed, true);
    assert.equal(evaluateCaptureTransition('ready', 'countdown').allowed, true);
    assert.equal(evaluateCaptureTransition('countdown', 'capturing').allowed, true);
    assert.equal(evaluateCaptureTransition('capturing', 'reviewing').allowed, true);
    assert.equal(evaluateCaptureTransition('reviewing', 'retaking').allowed, true);
    assert.equal(evaluateCaptureTransition('retaking', 'countdown').allowed, true);
    assert.equal(evaluateCaptureTransition('reviewing', 'completed').allowed, true);
    assert.equal(evaluateCaptureTransition('countdown', 'participant_disconnected').allowed, true);

    // Illegal jumps
    const illegal1 = evaluateCaptureTransition('idle', 'capturing');
    assert.equal(illegal1.allowed, false);
    assert.equal(illegal1.code, 'INVALID_CAPTURE_TRANSITION');

    const illegal2 = evaluateCaptureTransition('idle', 'countdown');
    assert.equal(illegal2.allowed, false);

    const illegal3 = evaluateCaptureTransition('participant_disconnected', 'countdown');
    assert.equal(illegal3.allowed, false);

    assert.equal(isCaptureSequenceInProgress('countdown'), true);
    assert.equal(isCaptureSequenceInProgress('capturing'), true);
    assert.equal(isCaptureSequenceInProgress('retaking'), true);
    assert.equal(isCaptureSequenceInProgress('reviewing'), false);
  });
});

// ============================================================================
// 2. Layout Registry & Composition Math Tests
// ============================================================================
describe('Photobooth Layout Registry & Composition Planning', () => {
  it('validates all 14 layouts with exact slot counts, bounds, and explicit ordering', () => {
    assert.equal(PHOTOBOOTH_LAYOUTS.length, 14);
    const validation = validateLayoutRegistry();
    assert.equal(validation.valid, true);
    assert.deepEqual(validation.errors, []);

    const expectedCounts: Record<string, number> = {
      single_portrait: 1,
      classic_vertical_strip: 2,
      two_photo_horizontal: 2,
      three_photo_vertical: 3,
      three_photo_horizontal: 3,
      four_photo_grid: 4,
      four_photo_vertical_strip: 4,
      four_photo_wide_strip: 4,
      asymmetric_editorial: 3,
      two_column_collage: 4,
      five_photo_bento: 5,
      six_photo_grid: 6,
      premium_six_story: 6,
      nine_photo_contact_sheet: 9,
    };

    for (const [id, count] of Object.entries(expectedCounts)) {
      const def = getPhotoboothLayout(id as keyof typeof expectedCounts & never);
      assert.equal(def.shotCount, count);
      assert.equal(def.slots.length, count);
      def.slots.forEach((slot, idx) => {
        assert.equal(slot.index, idx);
      });
    }
  });

  it('computes aspect-preserving cover crop rects without stretching', () => {
    // 16:9 webcam (1280x720) into 1:1 square slot (500x500) -> crops left/right
    const squareCrop = computeCoverCropRect(1280, 720, 500, 500);
    assert.equal(squareCrop.sh, 720);
    assert.equal(squareCrop.sw, 720);
    assert.equal(squareCrop.sx, 280);
    assert.equal(squareCrop.sy, 0);

    // 16:9 landscape webcams in a 1:1 2x2 grid slot automatically stack to preserve horizontal width
    assert.equal(resolveDualSlotSplit(536, 536, 16 / 9, 16 / 9, 'auto'), 'stacked');
    // 9:16 mobile portrait cameras in a 1:1 slot automatically split side-by-side
    assert.equal(resolveDualSlotSplit(536, 536, 9 / 16, 9 / 16, 'auto'), 'side_by_side');
    // Wide panoramic slot keeps side-by-side even for 16:9 webcams
    assert.equal(resolveDualSlotSplit(1164, 420, 16 / 9, 16 / 9, 'auto'), 'side_by_side');
    // Explicit override is always respected
    assert.equal(resolveDualSlotSplit(536, 536, 16 / 9, 16 / 9, 'side_by_side'), 'side_by_side');

    // Preview crop guide reflects narrow horizontal crop when side_by_side is forced on 16:9 preview
    const sideGuide = computePreviewCropGuide({
      previewAspect: 16 / 9,
      slotWidth: 536,
      slotHeight: 536,
      mode: 'dual',
      dualSplit: 'side_by_side',
    });
    assert.equal(sideGuide.resolvedSplit, 'side_by_side');
    assert.ok(sideGuide.widthPct < 35 && sideGuide.leftPct > 30);

    const autoGuide = computePreviewCropGuide({
      previewAspect: 16 / 9,
      slotWidth: 536,
      slotHeight: 536,
      mode: 'dual',
      dualSplit: 'auto',
    });
    assert.equal(autoGuide.resolvedSplit, 'stacked');
    assert.equal(autoGuide.widthPct, 100);
    assert.ok(autoGuide.heightPct > 85);

    // 4:3 webcam (800x600) into 16:9 wide slot (1600x900) -> crops top/bottom
    const wideCrop = computeCoverCropRect(800, 600, 1600, 900);
    assert.equal(wideCrop.sw, 800);
    assert.equal(wideCrop.sh, 450);
    assert.equal(wideCrop.sx, 0);
    assert.equal(wideCrop.sy, 75);

    // Matching aspect ratio -> zero crop
    const exactCrop = computeCoverCropRect(1280, 720, 640, 360);
    assert.deepEqual(exactCrop, { sx: 0, sy: 0, sw: 1280, sh: 720 });
  });

  it('builds deterministic composition plans distinguishing dual, local-only, and missing slots', () => {
    const plan = buildCompositionPlan('three_photo_vertical', [
      {
        shotId: 'shot1_a',
        shotIndex: 0,
        attempt: 1,
        status: 'captured',
        scheduledAtCoordinatorMs: 1000,
        localCapturedAtCoordinatorMs: 1005,
        localDeviationMs: 5,
        remoteCapturedAtCoordinatorMs: 1010,
        remoteDeviationMs: 10,
        remoteAckStatus: 'captured',
        syncWithinTolerance: true,
        localFrame: createMockFrame('l1', 'local'),
        remotePreviewFrame: createMockFrame('r1', 'remote_stream'),
        error: null,
      },
      {
        shotId: 'shot2_b',
        shotIndex: 1,
        attempt: 1,
        status: 'captured',
        scheduledAtCoordinatorMs: 2000,
        localCapturedAtCoordinatorMs: 2002,
        localDeviationMs: 2,
        remoteCapturedAtCoordinatorMs: null,
        remoteDeviationMs: null,
        remoteAckStatus: 'failed',
        syncWithinTolerance: true,
        localFrame: createMockFrame('l2', 'local'),
        remotePreviewFrame: null,
        error: null,
      },
      {
        shotId: 'shot3_c',
        shotIndex: 2,
        attempt: 1,
        status: 'failed',
        scheduledAtCoordinatorMs: 3000,
        localCapturedAtCoordinatorMs: null,
        localDeviationMs: null,
        remoteCapturedAtCoordinatorMs: null,
        remoteDeviationMs: null,
        remoteAckStatus: 'pending',
        syncWithinTolerance: false,
        localFrame: null,
        remotePreviewFrame: null,
        error: 'Camera frame unavailable',
      },
    ]);

    assert.equal(plan.populatedSlotCount, 2);
    assert.deepEqual(plan.missingSlotIndices, [2]);
    assert.equal(plan.includesRemoteFrames, true);
    assert.equal(plan.plans[0].status, 'dual');
    assert.equal(plan.plans[1].status, 'local_only');
    assert.equal(plan.plans[2].status, 'missing');
  });
});

// ============================================================================
// 3. Clock Offset Estimation & Sync Deviation Tests
// ============================================================================
describe('Clock Offset Estimator & Sync Tolerance', () => {
  it('computes accurate clock offset while rejecting high-RTT asymmetric outliers', () => {
    const estimator = new ClockOffsetEstimator();
    // True offset: remoteClock = localClock + 350ms
    const trueOffset = 350;
    const goodSamples = [
      { t0: 1000, oneWay: 20, proc: 2 },
      { t0: 1100, oneWay: 18, proc: 1 },
      { t0: 1200, oneWay: 22, proc: 2 },
      { t0: 1300, oneWay: 19, proc: 1 },
    ];
    for (let i = 0; i < goodSamples.length; i++) {
      const s = goodSamples[i];
      const sample = computeClockSample({
        pingId: `clk_good_${i}`,
        t0LocalMs: s.t0,
        t1RemoteMs: s.t0 + s.oneWay + trueOffset,
        t2RemoteMs: s.t0 + s.oneWay + s.proc + trueOffset,
        t3LocalMs: s.t0 + s.oneWay * 2 + s.proc,
      });
      assert.ok(sample);
      estimator.addSample(sample);
    }

    // Add 2 badly skewed high-RTT outliers (e.g., 600ms outbound stall)
    const outlier = computeClockSample({
      pingId: 'clk_bad_1',
      t0LocalMs: 2000,
      t1RemoteMs: 2000 + 600 + trueOffset,
      t2RemoteMs: 2000 + 602 + trueOffset,
      t3LocalMs: 2000 + 622,
    });
    assert.ok(outlier);
    estimator.addSample(outlier);

    const est = estimator.getEstimate();
    assert.equal(est.synchronized, true);
    assert.equal(est.withinTolerance, true);
    assert.ok(Math.abs(est.offsetMs - trueOffset) <= 5, `Expected ~350ms offset, got ${est.offsetMs}`);

    // Convert coordinator timestamp back to local clock
    const coordTarget = 10_350;
    assert.equal(estimator.coordinatorToLocalMs(coordTarget, false), 10_000);
    assert.equal(estimator.localToCoordinatorMs(10_000, false), 10_350);
    assert.equal(estimator.coordinatorToLocalMs(coordTarget, true), coordTarget);
  });

  it('honestly flags sync deviations exceeding 250ms threshold', () => {
    const ok = evaluateSyncDeviation({
      scheduledAtCoordinatorMs: 5000,
      localActualCoordinatorMs: 5045,
      remoteActualCoordinatorMs: 5080,
    });
    assert.equal(ok.withinTolerance, true);
    assert.equal(ok.localDeviationMs, 45);
    assert.equal(ok.interPeerSkewMs, 35);

    const badSkew = evaluateSyncDeviation({
      scheduledAtCoordinatorMs: 5000,
      localActualCoordinatorMs: 5020,
      remoteActualCoordinatorMs: 5020 + MAX_ACCEPTABLE_SYNC_DEVIATION_MS + 40,
    });
    assert.equal(badSkew.withinTolerance, false);
    assert.equal(badSkew.interPeerSkewMs, MAX_ACCEPTABLE_SYNC_DEVIATION_MS + 40);
  });
});

// ============================================================================
// 4. Countdown Scheduler Tests
// ============================================================================
describe('CaptureScheduler & Countdown Timing', () => {
  it('reserves a coordinated future lead window even when countdown is 0 seconds', () => {
    const now = 100_000;
    const zeroTarget = computeScheduledCaptureTimestampMs({
      nowCoordinatorMs: now,
      countdownSeconds: 0,
      medianRttMs: 60,
    });
    assert.equal(zeroTarget, now + ZERO_SECOND_LEAD_MS + 30);
    assert.equal(computeCountdownDisplaySecond(300, 0), 0);
    assert.equal(computeCountdownDisplaySecond(2500, 3), 3);
    assert.equal(computeCountdownDisplaySecond(1100, 3), 2);
    assert.equal(computeCountdownDisplaySecond(50, 3), 1);
  });

  it('never fires early, prevents duplicate shots, and rejects stale commands', async () => {
    const fired: number[] = [];
    const scheduler = new CaptureScheduler({
      onTick: () => {},
      onFire: (ev) => {
        fired.push(ev.actualLocalMs);
      },
    });

    const targetMs = Date.now() + 80;
    const first = scheduler.schedule({
      sequenceId: 'seq_test1',
      shotId: 'shot1_test',
      shotIndex: 0,
      attempt: 1,
      countdownSeconds: 0,
      targetLocalMs: targetMs,
      scheduledAtCoordinatorMs: targetMs,
    });
    assert.equal(first.scheduled, true);

    await waitMs(130);
    assert.equal(fired.length, 1);
    assert.ok(fired[0] >= targetMs, `Fired early: ${fired[0]} < ${targetMs}`);

    // Duplicate of already fired shot must be rejected
    const dup = scheduler.schedule({
      sequenceId: 'seq_test1',
      shotId: 'shot1_test',
      shotIndex: 0,
      attempt: 1,
      countdownSeconds: 0,
      targetLocalMs: Date.now() + 50,
      scheduledAtCoordinatorMs: Date.now() + 50,
    });
    assert.equal(dup.scheduled, false);
    assert.equal(dup.reason, 'DUPLICATE_SHOT');

    // Stale command (>3s in past) must be rejected
    const stale = scheduler.schedule({
      sequenceId: 'seq_test1',
      shotId: 'shot2_test',
      shotIndex: 1,
      attempt: 1,
      countdownSeconds: 3,
      targetLocalMs: Date.now() - 4500,
      scheduledAtCoordinatorMs: Date.now() - 4500,
    });
    assert.equal(stale.scheduled, false);
    assert.equal(stale.reason, 'STALE_TARGET');

    scheduler.dispose();
  });
});

// ============================================================================
// 5. Capture Protocol Validation Tests
// ============================================================================
describe('Capture Protocol Validation & Security Boundaries', () => {
  it('validates clean coordination messages and rejects oversized, malformed, or cross-session payloads', () => {
    const valid = serializeCaptureMessage({
      v: CAPTURE_PROTOCOL_VERSION,
      msgId: createUniqueId('msg'),
      sessionId: 'sess-alpha-1234',
      sentAtMs: Date.now(),
      type: 'capture:prepare_request',
      sequenceId: 'seq_123456',
      initiatorUserId: 'user-a',
      layoutId: 'four_photo_grid',
      shotCount: 4,
      countdownSeconds: 3,
      interShotDelayMs: 1200,
      shotIds: ['shot1_aaaa', 'shot2_bbbb', 'shot3_cccc', 'shot4_dddd'],
    });
    const okRes = parseCaptureMessage(valid, 'sess-alpha-1234');
    assert.equal(okRes.ok, true);

    // Wrong session rejected
    const wrongSession = parseCaptureMessage(valid, 'sess-other-9999');
    assert.equal(wrongSession.ok, false);
    if (!wrongSession.ok) assert.equal(wrongSession.code, 'SESSION_MISMATCH');

    // Oversized DataChannel payload (>16 KB) rejected
    const oversized = JSON.stringify({
      v: 1,
      msgId: 'msg_big123',
      sessionId: 'sess-alpha-1234',
      sentAtMs: Date.now(),
      type: 'capture:cancel',
      sequenceId: 'seq_123456',
      reason: 'X'.repeat(MAX_CAPTURE_DC_BYTES + 100),
    });
    const bigRes = parseCaptureMessage(oversized, 'sess-alpha-1234');
    assert.equal(bigRes.ok, false);
    if (!bigRes.ok) assert.equal(bigRes.code, 'PAYLOAD_TOO_LARGE');

    // Duplicate shotIds rejected
    const dupShots = JSON.stringify({
      v: 1,
      msgId: 'msg_dup123',
      sessionId: 'sess-alpha-1234',
      sentAtMs: Date.now(),
      type: 'capture:prepare_request',
      sequenceId: 'seq_123456',
      initiatorUserId: 'user-a',
      layoutId: 'classic_vertical_strip',
      shotCount: 2,
      countdownSeconds: 3,
      interShotDelayMs: 1000,
      shotIds: ['shot_same', 'shot_same'],
    });
    const dupRes = parseCaptureMessage(dupShots, 'sess-alpha-1234');
    assert.equal(dupRes.ok, false);
    if (!dupRes.ok) assert.equal(dupRes.code, 'DUPLICATE_SHOT_IDS');
  });
});

// ============================================================================
// 6. CameraDeviceManager & Photo Resource Tests
// ============================================================================
describe('CameraDeviceManager & PhotoCapture Readiness', () => {
  it('switches cameras cleanly without leaving orphan tracks or disturbing mic, and handles unplug', async () => {
    const stoppedIds: string[] = [];
    let deviceChangeCb: (() => void) | null = null;
    let currentDevices = [
      { deviceId: 'cam-front', kind: 'videoinput', label: 'Built-in FaceTime HD' },
      { deviceId: 'cam-usb', kind: 'videoinput', label: 'Studio USB Webcam' },
      { deviceId: 'mic-1', kind: 'audioinput', label: 'Studio Mic' },
    ];
    let getUserMediaCalls = 0;

    const makeTrack = (kind: 'video' | 'audio', deviceId: string): MediaTrackLike => {
      const track: MediaTrackLike = {
        id: `${kind}_${deviceId}_${Math.random().toString(36).slice(2, 6)}`,
        kind,
        label: deviceId,
        enabled: true,
        readyState: 'live',
        onended: null,
        getSettings: () => ({ deviceId }),
        stop() {
          this.readyState = 'ended';
          stoppedIds.push(deviceId);
        },
      };
      return track;
    };

    const fakeDevicesApi: MediaDevicesLike = {
      async getUserMedia(constraints) {
        getUserMediaCalls += 1;
        if (constraints.video) {
          const v = constraints.video as { deviceId?: { exact?: string } };
          const requestedId = v.deviceId?.exact ?? 'cam-front';
          const track = makeTrack('video', requestedId);
          return {
            getTracks: () => [track],
            getVideoTracks: () => [track],
            getAudioTracks: () => [],
          } as MediaStreamLike;
        }
        const audioTrack = makeTrack('audio', 'mic-1');
        return {
          getTracks: () => [audioTrack],
          getVideoTracks: () => [],
          getAudioTracks: () => [audioTrack],
        } as MediaStreamLike;
      },
      async enumerateDevices() {
        return currentDevices;
      },
      addEventListener(_type, listener) {
        deviceChangeCb = listener;
      },
      removeEventListener() {
        deviceChangeCb = null;
      },
    };

    const controller = new LocalMediaController(fakeDevicesApi);
    const camMgr = new CameraDeviceManager(controller);
    let unplugEvents = 0;
    camMgr.setOnActiveCameraRemoved(() => {
      unplugEvents += 1;
    });

    camMgr.startDeviceMonitoring();
    await camMgr.refreshDevices();
    assert.equal(camMgr.getSnapshot().devices.length, 2);

    // Selecting camera while OFF must NOT call getUserMedia
    const offSwitch = await camMgr.switchCamera('cam-usb');
    assert.equal(offSwitch.ok, true);
    assert.equal(getUserMediaCalls, 0);
    assert.equal(camMgr.getSnapshot().selectedDeviceId, 'cam-usb');

    // Enable mic independently
    const micRes = await controller.enableMicrophone();
    assert.equal(micRes.ok, true);

    // Enable camera -> activates cam-usb
    const enableRes = await camMgr.enableCamera('720p');
    assert.equal(enableRes.ok, true);
    assert.equal(camMgr.getSnapshot().media.activeVideoDeviceId, 'cam-usb');

    // Switch camera -> stops cam-usb track and opens cam-front, keeping mic live
    const switchRes = await camMgr.switchCamera('cam-front', '720p');
    assert.equal(switchRes.ok, true);
    assert.equal(camMgr.getSnapshot().media.activeVideoDeviceId, 'cam-front');
    assert.ok(stoppedIds.includes('cam-usb'), 'Previous camera track must be stopped');
    assert.equal(controller.getSnapshot().micEnabled, true, 'Mic must stay active during camera switch');

    // Simulate unplugging cam-front via devicechange
    currentDevices = [{ deviceId: 'cam-usb', kind: 'videoinput', label: 'Studio USB Webcam' }];
    const triggerDeviceChange = deviceChangeCb as (() => void) | null;
    assert.ok(triggerDeviceChange);
    triggerDeviceChange();
    await waitMs(25);
    assert.equal(unplugEvents, 1);
    assert.equal(camMgr.getSnapshot().media.cameraEnabled, false);
    assert.ok(camMgr.getSnapshot().deviceChangeNotice?.includes('unplugged'));

    camMgr.dispose();
    controller.stopAllTracks();
  });

  it('enforces real video readiness & revokes all tracked Object URLs on cleanup', () => {
    const noPerm = validateVideoReadiness({
      video: null,
      source: 'local',
      permissionGranted: false,
    });
    assert.equal(noPerm.ok, false);
    if (!noPerm.ok) assert.equal(noPerm.code, 'CAMERA_PERMISSION_REQUIRED');

    const notReady = validateVideoReadiness({
      video: {
        readyState: 1,
        videoWidth: 0,
        videoHeight: 0,
        srcObject: { getVideoTracks: () => [{ readyState: 'live', enabled: true }] },
      },
      source: 'local',
      permissionGranted: true,
    });
    assert.equal(notReady.ok, false);
    if (!notReady.ok) assert.equal(notReady.code, 'VIDEO_FRAME_NOT_READY');

    const ready = validateVideoReadiness({
      video: {
        readyState: 4,
        videoWidth: 1280,
        videoHeight: 720,
        srcObject: { getVideoTracks: () => [{ readyState: 'live', enabled: true }] },
      },
      source: 'local',
      permissionGranted: true,
    });
    assert.equal(ready.ok, true);

    const revoked: string[] = [];
    const registry = new PhotoResourceRegistry((u) => revoked.push(u));
    registry.register('blob:1');
    registry.register('blob:2');
    assert.equal(registry.getActiveCount(), 2);
    registry.revoke('blob:1');
    assert.equal(registry.getActiveCount(), 1);
    registry.revokeAll();
    assert.equal(registry.getActiveCount(), 0);
    assert.deepEqual(revoked, ['blob:1', 'blob:2']);
  });
});

// ============================================================================
// 7. Two-Peer SyncCaptureCoordinator Integration Tests (Paired DataChannel)
// ============================================================================
describe('Two-Peer SyncCaptureCoordinator Integration', () => {
  function createPeerPair(options?: { peerBClockSkewMs?: number; oneWayDelayMs?: number }) {
    const skew = options?.peerBClockSkewMs ?? 420;
    const oneWay = options?.oneWayDelayMs ?? 12;
    const revokedA: string[] = [];
    const revokedB: string[] = [];
    const sentMessages: Array<{ from: 'A' | 'B'; raw: string }> = [];

    let peerA!: SyncCaptureCoordinator;
    let peerB!: SyncCaptureCoordinator;

    peerA = new SyncCaptureCoordinator({
      mode: 'dual',
      sessionId: 'sess-sync-0001',
      localUserId: 'user-alice',
      defaultInterShotDelayMs: 60,
      clockProbeIntervalMs: 20,
      clockProbeCount: 4,
      nowFn: () => Date.now(),
      sendChannelMessage: (raw) => {
        sentMessages.push({ from: 'A', raw });
        setTimeout(() => peerB.handleInboundMessage(raw), oneWay);
        return true;
      },
      captureShot: async (ctx) => ({
        ok: true,
        localFrame: createMockFrame(`alice_${ctx.shotIndex}_a${ctx.attempt}`, 'local'),
        remotePreviewFrame: createMockFrame(`alice_rem_${ctx.shotIndex}_a${ctx.attempt}`, 'remote_stream'),
      }),
      onRevokeFrame: (f) => revokedA.push(f.objectUrl),
    });

    peerB = new SyncCaptureCoordinator({
      mode: 'dual',
      sessionId: 'sess-sync-0001',
      localUserId: 'user-bob',
      defaultInterShotDelayMs: 60,
      clockProbeIntervalMs: 20,
      clockProbeCount: 4,
      nowFn: () => Date.now() + skew,
      sendChannelMessage: (raw) => {
        sentMessages.push({ from: 'B', raw });
        setTimeout(() => peerA.handleInboundMessage(raw), oneWay);
        return true;
      },
      captureShot: async (ctx) => ({
        ok: true,
        localFrame: createMockFrame(`bob_${ctx.shotIndex}_a${ctx.attempt}`, 'local'),
        remotePreviewFrame: createMockFrame(`bob_rem_${ctx.shotIndex}_a${ctx.attempt}`, 'remote_stream'),
      }),
      onRevokeFrame: (f) => revokedB.push(f.objectUrl),
    });

    return { peerA, peerB, revokedA, revokedB, sentMessages };
  }

  it('completes clock sync, prepare/accept, explicit mutual readiness, 2-shot capture, and synchronized retake', async () => {
    const { peerA, peerB, revokedA, revokedB } = createPeerPair({
      peerBClockSkewMs: 380,
      oneWayDelayMs: 10,
    });

    peerA.setLocalCameraAvailable(true);
    peerB.setLocalCameraAvailable(false); // Test camera gate first!
    peerA.setDataChannelOpen(true);
    peerB.setDataChannelOpen(true);

    // Wait for clock sync probes to converge across 380ms clock skew
    await waitMs(180);
    const clockB = peerB.getSnapshot().clockSync;
    assert.equal(clockB.synchronized, true);
    assert.ok(
      Math.abs(clockB.offsetMs - -380) <= 35,
      `Expected Peer B offset ~ -380ms, got ${clockB.offsetMs}ms`
    );

    // Alice prepares a 2-shot classic strip with 0s countdown (still uses 450ms coordinated lead)
    const prep = peerA.prepareSequence({
      layoutId: 'classic_vertical_strip',
      countdownSeconds: 0,
      interShotDelayMs: 60,
    });
    assert.equal(prep.ok, true);
    assert.equal(peerA.getSnapshot().state, 'waiting_for_participant');

    await waitMs(40);
    assert.ok(peerB.getSnapshot().pendingPrepareInvite);
    assert.equal(peerB.getSnapshot().pendingPrepareInvite?.sequenceId, prep.sequenceId);

    // Bob accepts prepare -> enters preparing (NOT ready yet!)
    assert.equal(peerB.respondToPrepare(true).ok, true);
    await waitMs(40);
    assert.equal(peerA.getSnapshot().state, 'preparing');
    assert.equal(peerB.getSnapshot().state, 'preparing');

    // Bob cannot confirm ready without an active camera
    const deniedReady = peerB.setLocalReady(true);
    assert.equal(deniedReady.ok, false);
    assert.equal(peerB.getSnapshot().localParticipantStatus, 'unable_to_capture');

    // Alice marks ready first -> still preparing until Bob confirms
    assert.equal(peerA.setLocalReady(true).ok, true);
    await waitMs(35);
    assert.equal(peerA.getSnapshot().state, 'preparing');

    // Bob enables camera and explicitly confirms readiness -> synchronized burst begins!
    peerB.setLocalCameraAvailable(true);
    assert.equal(peerB.setLocalReady(true).ok, true);

    // Wait for both 0s-lead shots (~450ms + ~60ms + ~450ms + transit)
    await waitMs(1350);

    const snapA = peerA.getSnapshot();
    const snapB = peerB.getSnapshot();
    assert.equal(snapA.state, 'reviewing');
    assert.equal(snapB.state, 'reviewing');
    assert.equal(snapA.sequenceId, snapB.sequenceId);
    assert.equal(snapA.shots.length, 2);
    assert.equal(snapB.shots.length, 2);

    for (let i = 0; i < 2; i++) {
      assert.equal(snapA.shots[i].shotId, snapB.shots[i].shotId);
      assert.equal(snapA.shots[i].status, 'captured');
      assert.equal(snapB.shots[i].status, 'captured');
      assert.ok(snapA.shots[i].localFrame);
      assert.ok(snapB.shots[i].localFrame);
      assert.equal(snapA.shots[i].remoteAckStatus, 'captured');
      assert.equal(snapB.shots[i].remoteAckStatus, 'captured');
      assert.equal(snapA.shots[i].syncWithinTolerance, true);
      assert.equal(snapB.shots[i].syncWithinTolerance, true);
    }

    // Retake Shot 1: Bob declines first -> original frame preserved
    assert.equal(peerA.requestRetake(0, 0).ok, true);
    await waitMs(40);
    assert.ok(peerB.getSnapshot().pendingRetakeInvite);
    assert.equal(peerB.respondToRetake(false, 'Let us keep Shot 1').ok, true);
    await waitMs(40);
    assert.equal(peerA.getSnapshot().state, 'reviewing');
    assert.equal(peerA.getSnapshot().shots[0].attempt, 1);

    // Retake Shot 1: Bob accepts -> increments attempt to 2, revokes old frames, recaptures synchronously
    assert.equal(peerA.requestRetake(0, 0).ok, true);
    await waitMs(40);
    assert.equal(peerB.respondToRetake(true).ok, true);
    await waitMs(650);

    const afterRetakeA = peerA.getSnapshot();
    const afterRetakeB = peerB.getSnapshot();
    assert.equal(afterRetakeA.state, 'reviewing');
    assert.equal(afterRetakeB.state, 'reviewing');
    assert.equal(afterRetakeA.shots[0].attempt, 2);
    assert.equal(afterRetakeB.shots[0].attempt, 2);
    assert.ok(revokedA.includes('blob:duetbooth/alice_0_a1'));
    assert.ok(revokedB.includes('blob:duetbooth/bob_0_a1'));

    // Cleanup on session termination revokes remaining frames
    peerA.handleSessionTerminated();
    peerB.handleSessionTerminated();
    assert.equal(peerA.getSnapshot().shots.length, 0);
    assert.ok(revokedA.includes('blob:duetbooth/alice_0_a2'));

    peerA.dispose();
    peerB.dispose();
  });

  it('handles prepare decline, duplicate message rejection, peer disconnect, and camera loss during countdown', async () => {
    const { peerA, peerB } = createPeerPair({ peerBClockSkewMs: 0, oneWayDelayMs: 5 });
    peerA.setLocalCameraAvailable(true);
    peerB.setLocalCameraAvailable(true);
    peerA.setDataChannelOpen(true);
    peerB.setDataChannelOpen(true);
    await waitMs(120);

    // 1. Prepare decline
    peerA.prepareSequence({ layoutId: 'classic_vertical_strip', countdownSeconds: 3 });
    await waitMs(25);
    peerB.respondToPrepare(false, 'Not ready for photos yet');
    await waitMs(25);
    assert.equal(peerA.getSnapshot().state, 'cancelled');
    assert.equal(peerB.getSnapshot().state, 'idle');

    // 2. Duplicate message rejection
    const dupPayload = serializeCaptureMessage({
      v: CAPTURE_PROTOCOL_VERSION,
      msgId: 'msg_exact_dup_1',
      sessionId: 'sess-sync-0001',
      sentAtMs: Date.now(),
      type: 'capture:clock_ping',
      pingId: 'clk_dup_1',
      t0LocalMs: Date.now(),
    });
    assert.equal(peerB.handleInboundMessage(dupPayload).handled, true);
    const secondTry = peerB.handleInboundMessage(dupPayload);
    assert.equal(secondTry.handled, false);
    assert.equal(secondTry.rejectedCode, 'DUPLICATE_MSG_ID');

    // 3. Peer disconnect during active countdown aborts safely
    peerA.prepareSequence({ layoutId: 'classic_vertical_strip', countdownSeconds: 3 });
    await waitMs(25);
    peerB.respondToPrepare(true);
    await waitMs(25);
    peerA.setLocalReady(true);
    peerB.setLocalReady(true);
    await waitMs(40);
    assert.equal(peerA.getSnapshot().state, 'countdown');
    assert.equal(peerB.getSnapshot().state, 'countdown');

    peerA.handleDataChannelClosed();
    assert.equal(peerA.getSnapshot().state, 'participant_disconnected');
    assert.equal(peerA.getSnapshot().activeShotIndex, null);

    // 4. Local camera lost during active countdown aborts safely
    peerB.handleLocalCameraLost();
    assert.equal(peerB.getSnapshot().state, 'failed');
    assert.equal(peerB.getSnapshot().localParticipantStatus, 'unable_to_capture');

    peerA.dispose();
    peerB.dispose();
  });

  it('supports truthful solo local photobooth capture without a remote peer', async () => {
    const solo = new SyncCaptureCoordinator({
      mode: 'solo',
      sessionId: 'solo-local',
      localUserId: 'solo-user',
      defaultInterShotDelayMs: 40,
      captureShot: async (ctx) => ({
        ok: true,
        localFrame: createMockFrame(`solo_${ctx.shotIndex}_a${ctx.attempt}`, 'local'),
      }),
    });

    solo.setLocalCameraAvailable(true);
    assert.equal(solo.prepareSequence({ layoutId: 'classic_vertical_strip', countdownSeconds: 0 }).ok, true);
    assert.equal(solo.setLocalReady(true).ok, true);

    await waitMs(1150);
    const snap = solo.getSnapshot();
    assert.equal(snap.state, 'reviewing');
    assert.equal(snap.shots.length, 2);
    assert.equal(snap.shots[0].status, 'captured');
    assert.equal(snap.shots[1].status, 'captured');

    assert.equal(solo.confirmCompleted(), true);
    assert.equal(solo.getSnapshot().state, 'completed');
    solo.dispose();
  });
});

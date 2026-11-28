import {
  ClockOffsetEstimator,
  MAX_ACCEPTABLE_SYNC_DEVIATION_MS,
  MIN_CLOCK_SYNC_SAMPLES,
  computeClockSample,
  evaluateSyncDeviation,
} from './clock-sync';
import { getPhotoboothLayout, isValidPhotoboothLayoutId } from './layouts';
import {
  CAPTURE_PROTOCOL_VERSION,
  createUniqueId,
  parseCaptureMessage,
  serializeCaptureMessage,
  type CaptureProtocolMessage,
} from './protocol';
import {
  CaptureScheduler,
  computeScheduledCaptureTimestampMs,
  type CaptureFireEvent,
} from './scheduler';
import { evaluateCaptureTransition, isCaptureSequenceInProgress } from './state-machine';
import type {
  CaptureSequenceSnapshot,
  CaptureState,
  CapturedFrame,
  CountdownDuration,
  ParticipantCaptureStatus,
  PendingPrepareInvite,
  PendingRetakeInvite,
  PhotoboothLayoutId,
  ShotSlotState,
} from './types';

export interface CaptureShotExecutionContext {
  readonly sequenceId: string;
  readonly shotId: string;
  readonly shotIndex: number;
  readonly attempt: number;
  readonly fireEvent: CaptureFireEvent;
}

export interface CaptureShotExecutionResult {
  readonly ok: boolean;
  readonly localFrame: CapturedFrame | null;
  readonly remotePreviewFrame?: CapturedFrame | null;
  readonly error?: string;
}

export interface SyncCaptureCoordinatorOptions {
  readonly mode: 'dual' | 'solo';
  readonly sessionId: string;
  readonly localUserId: string;
  readonly initialLayoutId?: PhotoboothLayoutId;
  readonly initialCountdownSeconds?: CountdownDuration;
  readonly defaultInterShotDelayMs?: number;
  readonly ackTimeoutMs?: number;
  readonly clockProbeIntervalMs?: number;
  readonly clockProbeCount?: number;
  readonly nowFn?: () => number;
  readonly sendChannelMessage?: (serialized: string) => boolean;
  readonly captureShot: (ctx: CaptureShotExecutionContext) => Promise<CaptureShotExecutionResult>;
  readonly onRevokeFrame?: (frame: CapturedFrame) => void;
  readonly onShutterFlash?: (shotIndex: number) => void;
}

export type CaptureSnapshotListener = (snapshot: CaptureSequenceSnapshot) => void;

const MAX_SEEN_MSG_IDS = 512;

function createInitialShots(shotIds: readonly string[]): ShotSlotState[] {
  return shotIds.map((shotId, shotIndex) => ({
    shotId,
    shotIndex,
    attempt: 1,
    status: 'pending',
    scheduledAtCoordinatorMs: null,
    localCapturedAtCoordinatorMs: null,
    localDeviationMs: null,
    remoteCapturedAtCoordinatorMs: null,
    remoteDeviationMs: null,
    remoteAckStatus: 'pending',
    syncWithinTolerance: null,
    localFrame: null,
    remotePreviewFrame: null,
    error: null,
  }));
}

export class SyncCaptureCoordinator {
  private readonly mode: 'dual' | 'solo';
  private readonly sessionId: string;
  private readonly localUserId: string;
  private readonly nowFn: () => number;
  private readonly sendChannelMessage: (serialized: string) => boolean;
  private readonly captureShotFn: (
    ctx: CaptureShotExecutionContext
  ) => Promise<CaptureShotExecutionResult>;
  private readonly onRevokeFrame?: (frame: CapturedFrame) => void;
  private readonly onShutterFlash?: (shotIndex: number) => void;
  private readonly defaultInterShotDelayMs: number;
  private readonly ackTimeoutMs: number;
  private readonly clockProbeIntervalMs: number;
  private readonly clockProbeCount: number;

  private readonly clockEstimator = new ClockOffsetEstimator();
  private readonly scheduler: CaptureScheduler;
  private readonly listeners = new Set<CaptureSnapshotListener>();
  private readonly seenMsgIds: string[] = [];
  private readonly seenMsgIdSet = new Set<string>();
  private readonly pendingClockPings = new Map<string, number>();

  private state: CaptureState = 'idle';
  private sequenceId: string | null = null;
  private coordinatorUserId: string | null = null;
  private isCoordinator = false;
  private layoutId: PhotoboothLayoutId;
  private countdownSeconds: CountdownDuration;
  private interShotDelayMs: number;

  private activeShotIndex: number | null = null;
  private activeShotId: string | null = null;
  private activeScheduledAtLocalMs: number | null = null;
  private countdownRemainingMs: number | null = null;
  private countdownDisplaySecond: number | null = null;
  private retakeModeActive = false;

  private localParticipantStatus: ParticipantCaptureStatus = 'not_ready';
  private remoteParticipantStatus: ParticipantCaptureStatus = 'not_ready';
  private localReady = false;
  private remoteReady = false;
  private localCameraAvailable = false;
  private remoteCameraAvailable = false;
  private dataChannelOpen = false;

  private pendingPrepareInvite: PendingPrepareInvite | null = null;
  private pendingRetakeInvite: PendingRetakeInvite | null = null;
  private shots: ShotSlotState[] = [];
  private syncWarning: string | null = null;
  private error: string | null = null;
  private lastCancelReason: string | null = null;

  private interShotTimer: ReturnType<typeof setTimeout> | null = null;
  private ackTimer: ReturnType<typeof setTimeout> | null = null;
  private clockProbeTimers: Array<ReturnType<typeof setTimeout>> = [];
  private disposed = false;

  constructor(options: SyncCaptureCoordinatorOptions) {
    this.mode = options.mode;
    this.sessionId = options.sessionId;
    this.localUserId = options.localUserId;
    this.layoutId = options.initialLayoutId ?? 'four_photo_vertical_strip';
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

    if (this.mode === 'solo') {
      this.remoteReady = true;
      this.remoteCameraAvailable = true;
      this.remoteParticipantStatus = 'ready';
      this.dataChannelOpen = true;
    }

    this.scheduler = new CaptureScheduler(
      {
        onTick: (remainingMs, displaySecond) => {
          this.countdownRemainingMs = remainingMs;
          this.countdownDisplaySecond = displaySecond;
          this.emit();
        },
        onFire: (event) => {
          void this.handleSchedulerFire(event);
        },
      },
      this.nowFn
    );
  }

  public subscribe(listener: CaptureSnapshotListener): () => void {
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
        // Isolate subscriber exceptions
      }
    }
  }

  public getSnapshot(): CaptureSequenceSnapshot {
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
      lastCancelReason: this.lastCancelReason,
    };
  }

  private transitionTo(next: CaptureState): boolean {
    const result = evaluateCaptureTransition(this.state, next);
    if (!result.allowed) {
      return false;
    }
    this.state = next;
    return true;
  }

  private sendMessage(
    payload: CaptureProtocolMessage extends infer M
      ? M extends CaptureProtocolMessage
        ? Omit<M, 'v' | 'msgId' | 'sessionId' | 'sentAtMs'>
        : never
      : never
  ): boolean {
    if (this.mode === 'solo') return true;
    const full = {
      ...payload,
      v: CAPTURE_PROTOCOL_VERSION,
      msgId: createUniqueId('msg'),
      sessionId: this.sessionId,
      sentAtMs: this.nowFn(),
    } as CaptureProtocolMessage;
    try {
      const serialized = serializeCaptureMessage(full);
      return this.sendChannelMessage(serialized);
    } catch {
      return false;
    }
  }

  private clearSequenceTimers() {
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

  private clearClockProbeTimers() {
    for (const t of this.clockProbeTimers) {
      clearTimeout(t);
    }
    this.clockProbeTimers = [];
  }

  private revokeAllShotFrames() {
    if (!this.onRevokeFrame) return;
    for (const shot of this.shots) {
      if (shot.localFrame) this.onRevokeFrame(shot.localFrame);
      if (shot.remotePreviewFrame) this.onRevokeFrame(shot.remotePreviewFrame);
    }
  }

  private recordSeenMsgId(msgId: string): boolean {
    if (this.seenMsgIdSet.has(msgId)) {
      return false;
    }
    this.seenMsgIdSet.add(msgId);
    this.seenMsgIds.push(msgId);
    if (this.seenMsgIds.length > MAX_SEEN_MSG_IDS) {
      const oldest = this.seenMsgIds.shift();
      if (oldest) this.seenMsgIdSet.delete(oldest);
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // External environment & hardware state synchronization
  // ---------------------------------------------------------------------------

  public setDataChannelOpen(open: boolean) {
    if (this.mode === 'solo') return;
    const wasOpen = this.dataChannelOpen;
    this.dataChannelOpen = open;
    if (open && !wasOpen) {
      if (this.state === 'participant_disconnected') {
        this.transitionTo('idle');
        this.remoteParticipantStatus = 'not_ready';
        this.error = null;
      }
      this.startClockSync();
      this.emit();
    } else if (!open && wasOpen) {
      this.handleDataChannelClosed();
    }
  }

  public setLocalCameraAvailable(available: boolean) {
    const prev = this.localCameraAvailable;
    this.localCameraAvailable = available;

    if (!available && prev) {
      this.handleLocalCameraLost();
      return;
    }

    if (available && this.localParticipantStatus === 'unable_to_capture') {
      this.localParticipantStatus = this.state === 'preparing' ? 'preparing' : 'not_ready';
      this.error = null;
    }
    this.emit();
  }

  public setRemoteCameraAvailable(available: boolean) {
    this.remoteCameraAvailable = available;
    this.emit();
  }

  public setLayout(layoutId: PhotoboothLayoutId): boolean {
    if (!isValidPhotoboothLayoutId(layoutId)) return false;
    if (
      this.state !== 'idle' &&
      this.state !== 'completed' &&
      this.state !== 'cancelled' &&
      this.state !== 'failed'
    ) {
      return false;
    }
    this.layoutId = layoutId;
    this.error = null;
    this.emit();
    return true;
  }

  public setCountdownSeconds(seconds: CountdownDuration): boolean {
    if (
      this.state !== 'idle' &&
      this.state !== 'completed' &&
      this.state !== 'cancelled' &&
      this.state !== 'failed' &&
      this.state !== 'reviewing'
    ) {
      return false;
    }
    this.countdownSeconds = seconds;
    this.error = null;
    this.emit();
    return true;
  }

  // ---------------------------------------------------------------------------
  // NTP-Style Repeated Clock Offset Synchronization
  // ---------------------------------------------------------------------------

  public startClockSync(probeCount = this.clockProbeCount) {
    if (this.mode === 'solo' || !this.dataChannelOpen || this.disposed) return;
    this.clearClockProbeTimers();

    const sendProbe = () => {
      if (this.disposed || !this.dataChannelOpen) return;
      const pingId = createUniqueId('clk');
      const t0LocalMs = this.nowFn();
      this.pendingClockPings.set(pingId, t0LocalMs);
      // Trim old unanswered pings
      if (this.pendingClockPings.size > 24) {
        const firstKey = this.pendingClockPings.keys().next().value;
        if (firstKey) this.pendingClockPings.delete(firstKey);
      }
      this.sendMessage({
        type: 'capture:clock_ping',
        pingId,
        t0LocalMs,
      });
    };

    for (let i = 0; i < probeCount; i++) {
      if (i === 0) {
        sendProbe();
      } else {
        const timer = setTimeout(sendProbe, i * this.clockProbeIntervalMs);
        this.clockProbeTimers.push(timer);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Capture Sequence Lifecycle Actions
  // ---------------------------------------------------------------------------

  public prepareSequence(options?: {
    layoutId?: PhotoboothLayoutId;
    countdownSeconds?: CountdownDuration;
    interShotDelayMs?: number;
  }): { ok: boolean; error?: string; sequenceId?: string } {
    if (isCaptureSequenceInProgress(this.state)) {
      return { ok: false, error: 'A capture sequence is already in progress.' };
    }
    if (this.state === 'participant_disconnected') {
      return { ok: false, error: 'Wait for your session partner to reconnect before capturing.' };
    }
    if (this.mode === 'dual' && !this.dataChannelOpen) {
      return {
        ok: false,
        error: 'Real-time capture control channel is not open yet. Wait for the peer connection to stabilize.',
      };
    }

    const chosenLayoutId = options?.layoutId ?? this.layoutId;
    if (!isValidPhotoboothLayoutId(chosenLayoutId)) {
      return { ok: false, error: 'Selected photobooth layout is invalid.' };
    }
    const chosenCountdown = options?.countdownSeconds ?? this.countdownSeconds;
    const chosenDelay = options?.interShotDelayMs ?? this.defaultInterShotDelayMs;

    const layout = getPhotoboothLayout(chosenLayoutId);
    const sequenceId = createUniqueId('seq');
    const shotIds = Array.from({ length: layout.shotCount }, (_, idx) =>
      createUniqueId(`shot${idx + 1}`)
    );

    // Clean any prior sequence resources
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

    if (this.mode === 'solo') {
      this.remoteReady = true;
      this.remoteParticipantStatus = 'ready';
      this.localParticipantStatus = 'preparing';
      this.transitionTo('preparing');
      this.emit();
      return { ok: true, sequenceId };
    }

    // Dual synchronized mode: require explicit peer acceptance first
    this.remoteReady = false;
    this.localParticipantStatus = 'preparing';
    this.remoteParticipantStatus = 'not_ready';
    this.transitionTo('waiting_for_participant');

    const sent = this.sendMessage({
      type: 'capture:prepare_request',
      sequenceId,
      initiatorUserId: this.localUserId,
      layoutId: chosenLayoutId,
      shotCount: layout.shotCount,
      countdownSeconds: chosenCountdown,
      interShotDelayMs: chosenDelay,
      shotIds,
    });

    if (!sent) {
      this.transitionTo('failed');
      this.error = 'Could not send capture invitation over the peer control channel.';
      this.emit();
      return { ok: false, error: this.error };
    }

    // Refresh clock sync probes while waiting for partner response
    if (this.clockEstimator.getEstimate().sampleCount < MIN_CLOCK_SYNC_SAMPLES) {
      this.startClockSync();
    }

    this.emit();
    return { ok: true, sequenceId };
  }

  public respondToPrepare(
    accepted: boolean,
    reason?: string
  ): { ok: boolean; error?: string } {
    const invite = this.pendingPrepareInvite;
    if (!invite) {
      return { ok: false, error: 'There is no pending capture invitation to respond to.' };
    }

    this.pendingPrepareInvite = null;

    if (!accepted) {
      this.sendMessage({
        type: 'capture:prepare_response',
        sequenceId: invite.sequenceId,
        accepted: false,
        reason: reason ?? 'Declined capture invitation.',
      });
      this.lastCancelReason = reason ?? 'You declined the capture invitation.';
      this.transitionTo('idle');
      this.localParticipantStatus = 'not_ready';
      this.emit();
      return { ok: true };
    }

    // Accept invitation -> enter preparing and require explicit readiness confirmation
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
    this.localParticipantStatus = 'preparing';
    this.remoteParticipantStatus = 'preparing';

    this.transitionTo('preparing');
    this.sendMessage({
      type: 'capture:prepare_response',
      sequenceId: invite.sequenceId,
      accepted: true,
    });

    // Ensure non-coordinator calibrates clock offset to coordinator before readiness
    if (this.clockEstimator.getEstimate().sampleCount < MIN_CLOCK_SYNC_SAMPLES) {
      this.startClockSync();
    }

    this.emit();
    return { ok: true };
  }

  /**
   * Explicit participant readiness confirmation — strictly separate from session join
   * and camera permission consent.
   */
  public setLocalReady(ready: boolean): { ok: boolean; error?: string } {
    if (!this.sequenceId || (this.state !== 'preparing' && this.state !== 'ready')) {
      return {
        ok: false,
        error: 'Cannot change capture readiness unless a sequence is in preparation.',
      };
    }

    if (ready && !this.localCameraAvailable) {
      this.localParticipantStatus = 'unable_to_capture';
      this.error = 'Enable your camera before confirming capture readiness.';
      this.emit();
      return { ok: false, error: this.error };
    }

    this.error = null;
    this.localReady = ready;
    this.localParticipantStatus = ready ? 'ready' : 'preparing';

    if (this.mode === 'dual') {
      const sent = this.sendMessage({
        type: 'capture:readiness',
        sequenceId: this.sequenceId,
        ready,
        cameraAvailable: this.localCameraAvailable,
      });
      if (!sent) {
        this.localReady = false;
        this.error = 'Unable to send readiness status because the control channel is closed.';
        this.emit();
        return { ok: false, error: this.error };
      }
    }

    this.emit();
    this.checkMutualReadinessAndStart();
    return { ok: true };
  }

  private checkMutualReadinessAndStart() {
    if (!this.sequenceId) return;
    if (this.state !== 'preparing' && this.state !== 'ready') return;
    if (!this.localReady || !this.remoteReady || !this.localCameraAvailable) {
      return;
    }

    this.transitionTo('ready');
    this.emit();

    if (this.isCoordinator) {
      this.scheduleShotIndex(0, 1, this.countdownSeconds);
    }
  }

  private scheduleShotIndex(
    shotIndex: number,
    attempt: number,
    countdownSeconds: CountdownDuration
  ) {
    if (!this.sequenceId) return;
    const shot = this.shots[shotIndex];
    if (!shot) return;

    const estimate = this.clockEstimator.getEstimate();
    const nowCoordMs = this.nowFn();
    const scheduledAtCoordinatorMs = computeScheduledCaptureTimestampMs({
      nowCoordinatorMs: nowCoordMs,
      countdownSeconds,
      medianRttMs: this.mode === 'solo' ? 0 : estimate.medianRttMs,
    });

    if (this.mode === 'dual') {
      const sent = this.sendMessage({
        type: 'capture:schedule_shot',
        sequenceId: this.sequenceId,
        shotId: shot.shotId,
        shotIndex,
        attempt,
        countdownSeconds,
        scheduledAtCoordinatorMs,
        clockRttMs: estimate.medianRttMs,
      });
      if (!sent) {
        this.transitionTo('failed');
        this.error = 'Failed to deliver synchronized shot schedule to your partner.';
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
      targetLocalMs: scheduledAtCoordinatorMs,
    });
  }

  private armShotCountdown(params: {
    sequenceId: string;
    shotId: string;
    shotIndex: number;
    attempt: number;
    countdownSeconds: CountdownDuration;
    scheduledAtCoordinatorMs: number;
    targetLocalMs: number;
  }) {
    const existing = this.shots[params.shotIndex];
    if (!existing || existing.shotId !== params.shotId) {
      return;
    }

    if (!this.transitionTo('countdown')) {
      return;
    }

    this.activeShotIndex = params.shotIndex;
    this.activeShotId = params.shotId;
    this.activeScheduledAtLocalMs = params.targetLocalMs;
    this.localParticipantStatus = 'counting_down';
    if (this.mode === 'dual') {
      this.remoteParticipantStatus = 'counting_down';
    }

    this.shots[params.shotIndex] = {
      ...existing,
      attempt: params.attempt,
      status: 'countdown',
      scheduledAtCoordinatorMs: params.scheduledAtCoordinatorMs,
      localCapturedAtCoordinatorMs: null,
      localDeviationMs: null,
      remoteCapturedAtCoordinatorMs: null,
      remoteDeviationMs: null,
      remoteAckStatus: this.mode === 'solo' ? 'captured' : 'pending',
      syncWithinTolerance: null,
      error: null,
    };

    const result = this.scheduler.schedule({
      sequenceId: params.sequenceId,
      shotId: params.shotId,
      shotIndex: params.shotIndex,
      attempt: params.attempt,
      countdownSeconds: params.countdownSeconds,
      targetLocalMs: params.targetLocalMs,
      scheduledAtCoordinatorMs: params.scheduledAtCoordinatorMs,
    });

    if (!result.scheduled) {
      if (result.reason === 'STALE_TARGET') {
        this.syncWarning =
          'A scheduled shot arrived after its target timestamp due to network delay. Retake this shot to resynchronize.';
        this.shots[params.shotIndex] = {
          ...this.shots[params.shotIndex],
          status: 'failed',
          error: 'Scheduled capture timestamp expired in transit.',
        };
        this.transitionTo('reviewing');
      }
      this.emit();
      return;
    }

    this.emit();
  }

  private async handleSchedulerFire(fireEvent: CaptureFireEvent) {
    const { target } = fireEvent;
    if (this.disposed || this.sequenceId !== target.sequenceId) return;
    if (this.state !== 'countdown') return;

    this.transitionTo('capturing');
    this.localParticipantStatus = 'capturing';
    this.onShutterFlash?.(target.shotIndex);

    const existing = this.shots[target.shotIndex];
    if (existing) {
      this.shots[target.shotIndex] = {
        ...existing,
        status: 'capturing',
      };
    }
    this.emit();

    const actualCoordinatorMs = this.clockEstimator.localToCoordinatorMs(
      fireEvent.actualLocalMs,
      this.isCoordinator
    );

    let captureResult: CaptureShotExecutionResult;
    try {
      captureResult = await this.captureShotFn({
        sequenceId: target.sequenceId,
        shotId: target.shotId,
        shotIndex: target.shotIndex,
        attempt: target.attempt,
        fireEvent,
      });
    } catch (err) {
      captureResult = {
        ok: false,
        localFrame: null,
        error: err instanceof Error ? err.message : 'Unexpected capture failure.',
      };
    }

    if (this.disposed || this.sequenceId !== target.sequenceId) {
      if (captureResult.localFrame) this.onRevokeFrame?.(captureResult.localFrame);
      if (captureResult.remotePreviewFrame) this.onRevokeFrame?.(captureResult.remotePreviewFrame);
      return;
    }

    // If sequence was cancelled or disconnected while awaiting canvas encoding, release new frames safely
    const postCaptureState = this.state as CaptureState;
    if (
      postCaptureState === 'cancelled' ||
      postCaptureState === 'participant_disconnected' ||
      postCaptureState === 'failed'
    ) {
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

    // Revoke previous attempt's frames now that replacement attempt finished
    if (currentSlot.localFrame) {
      this.onRevokeFrame?.(currentSlot.localFrame);
    }
    if (currentSlot.remotePreviewFrame) {
      this.onRevokeFrame?.(currentSlot.remotePreviewFrame);
    }

    const syncEval = evaluateSyncDeviation({
      scheduledAtCoordinatorMs: target.scheduledAtCoordinatorMs,
      localActualCoordinatorMs: actualCoordinatorMs,
      remoteActualCoordinatorMs: currentSlot.remoteCapturedAtCoordinatorMs,
    });

    if (!syncEval.withinTolerance) {
      const reasonDetail = fireEvent.tabWasHidden
        ? 'Browser tab was backgrounded during countdown, throttling capture timers.'
        : `Capture timing deviated by ${Math.abs(syncEval.localDeviationMs)}ms (threshold ${MAX_ACCEPTABLE_SYNC_DEVIATION_MS}ms).`;
      this.syncWarning = `${reasonDetail} You can retake Shot ${target.shotIndex + 1} anytime.`;
    }

    this.shots[target.shotIndex] = {
      ...currentSlot,
      status: captureResult.ok && captureResult.localFrame ? 'captured' : 'failed',
      localCapturedAtCoordinatorMs: actualCoordinatorMs,
      localDeviationMs: syncEval.localDeviationMs,
      syncWithinTolerance: syncEval.withinTolerance,
      localFrame: captureResult.ok ? captureResult.localFrame : null,
      remotePreviewFrame: captureResult.ok ? (captureResult.remotePreviewFrame ?? null) : null,
      error: captureResult.ok ? null : (captureResult.error ?? 'Failed to capture local frame.'),
    };

    if (this.mode === 'dual') {
      this.sendMessage({
        type: 'capture:shot_ack',
        sequenceId: target.sequenceId,
        shotId: target.shotId,
        shotIndex: target.shotIndex,
        attempt: target.attempt,
        status: captureResult.ok && captureResult.localFrame ? 'captured' : 'failed',
        actualCapturedAtCoordinatorMs: actualCoordinatorMs,
        deviationMs: syncEval.localDeviationMs,
        width: captureResult.localFrame?.width,
        height: captureResult.localFrame?.height,
        error: captureResult.ok ? undefined : captureResult.error,
      });
    }

    this.emit();
    this.maybeAdvanceAfterShot(target.shotIndex, target.attempt);
  }

  private maybeAdvanceAfterShot(shotIndex: number, attempt: number) {
    if (this.state !== 'capturing') return;
    const slot = this.shots[shotIndex];
    if (!slot || slot.attempt !== attempt) return;

    const localDone = slot.status === 'captured' || slot.status === 'failed';
    const remoteDone = this.mode === 'solo' || slot.remoteAckStatus !== 'pending';

    if (!localDone) return;

    if (!remoteDone) {
      // Wait for partner's shot_ack with a clean timeout guard so UI never hangs
      if (this.ackTimer === null) {
        this.ackTimer = setTimeout(() => {
          this.ackTimer = null;
          if (this.disposed || this.state !== 'capturing') return;
          const s = this.shots[shotIndex];
          if (s && s.attempt === attempt && s.remoteAckStatus === 'pending') {
            this.shots[shotIndex] = {
              ...s,
              remoteAckStatus: 'failed',
              syncWithinTolerance: false,
            };
            this.syncWarning = `Did not receive capture confirmation for Shot ${shotIndex + 1} from your partner in time. You can retake this shot.`;
            this.emit();
            this.finalizeShotStep(shotIndex);
          }
        }, this.ackTimeoutMs);
      }
      return;
    }

    if (this.ackTimer !== null) {
      clearTimeout(this.ackTimer);
      this.ackTimer = null;
    }

    this.finalizeShotStep(shotIndex);
  }

  private finalizeShotStep(shotIndex: number) {
    if (this.state !== 'capturing') return;

    // If this was an individual shot retake, return straight to reviewing
    if (this.retakeModeActive) {
      this.retakeModeActive = false;
      this.activeShotIndex = null;
      this.activeShotId = null;
      this.activeScheduledAtLocalMs = null;
      this.countdownRemainingMs = null;
      this.countdownDisplaySecond = null;
      this.localParticipantStatus = 'reviewing';
      if (this.mode === 'dual') this.remoteParticipantStatus = 'reviewing';
      this.transitionTo('reviewing');
      this.emit();
      return;
    }

    const nextIndex = shotIndex + 1;
    if (nextIndex < this.shots.length) {
      if (this.isCoordinator) {
        const delay = Math.max(0, this.interShotDelayMs);
        this.interShotTimer = setTimeout(() => {
          this.interShotTimer = null;
          if (this.disposed || this.state !== 'capturing') return;
          this.scheduleShotIndex(nextIndex, 1, this.countdownSeconds);
        }, delay);
      }
      return;
    }

    // All shots in sequence completed -> enter reviewing
    this.activeShotIndex = null;
    this.activeShotId = null;
    this.activeScheduledAtLocalMs = null;
    this.countdownRemainingMs = null;
    this.countdownDisplaySecond = null;
    this.localParticipantStatus = 'reviewing';
    if (this.mode === 'dual') this.remoteParticipantStatus = 'reviewing';
    this.transitionTo('reviewing');
    this.emit();
  }

  // ---------------------------------------------------------------------------
  // Retake, Confirm, Restart, Cancel
  // ---------------------------------------------------------------------------

  public requestRetake(
    shotIndex: number,
    countdownSeconds?: CountdownDuration
  ): { ok: boolean; error?: string } {
    if (!this.sequenceId || (this.state !== 'reviewing' && this.state !== 'completed')) {
      return { ok: false, error: 'Individual shot retake is only available during shot review.' };
    }
    const slot = this.shots[shotIndex];
    if (!slot) {
      return { ok: false, error: 'Invalid shot index for retake.' };
    }
    if (!this.localCameraAvailable) {
      return { ok: false, error: 'Enable your camera before retaking a shot.' };
    }

    const chosenCountdown = countdownSeconds ?? this.countdownSeconds;
    const newAttempt = slot.attempt + 1;
    this.retakeModeActive = true;
    this.error = null;
    this.syncWarning = null;
    this.transitionTo('retaking');
    this.localParticipantStatus = 'retaking';

    if (this.mode === 'solo') {
      this.emit();
      this.scheduleShotIndex(shotIndex, newAttempt, chosenCountdown);
      return { ok: true };
    }

    if (!this.dataChannelOpen) {
      this.retakeModeActive = false;
      this.transitionTo('reviewing');
      return { ok: false, error: 'Cannot request retake because the peer control channel is closed.' };
    }

    const sent = this.sendMessage({
      type: 'capture:retake_request',
      sequenceId: this.sequenceId,
      shotId: slot.shotId,
      shotIndex,
      newAttempt,
      countdownSeconds: chosenCountdown,
      requestedByUserId: this.localUserId,
    });

    if (!sent) {
      this.retakeModeActive = false;
      this.transitionTo('reviewing');
      return { ok: false, error: 'Failed to send retake request to your partner.' };
    }

    this.emit();
    return { ok: true };
  }

  public respondToRetake(accepted: boolean, reason?: string): { ok: boolean; error?: string } {
    const invite = this.pendingRetakeInvite;
    if (!invite || invite.sequenceId !== this.sequenceId) {
      return { ok: false, error: 'No pending retake request to respond to.' };
    }

    this.pendingRetakeInvite = null;

    if (!accepted) {
      this.sendMessage({
        type: 'capture:retake_response',
        sequenceId: invite.sequenceId,
        shotId: invite.shotId,
        shotIndex: invite.shotIndex,
        newAttempt: invite.newAttempt,
        accepted: false,
        reason: reason ?? 'Retake declined.',
      });
      this.retakeModeActive = false;
      this.transitionTo('reviewing');
      this.localParticipantStatus = 'reviewing';
      this.emit();
      return { ok: true };
    }

    if (!this.localCameraAvailable) {
      this.sendMessage({
        type: 'capture:retake_response',
        sequenceId: invite.sequenceId,
        shotId: invite.shotId,
        shotIndex: invite.shotIndex,
        newAttempt: invite.newAttempt,
        accepted: false,
        reason: 'Camera is currently unavailable.',
      });
      this.error = 'Enable your camera before accepting a retake.';
      this.transitionTo('reviewing');
      this.emit();
      return { ok: false, error: this.error };
    }

    this.retakeModeActive = true;
    this.error = null;
    this.syncWarning = null;
    this.transitionTo('retaking');
    this.localParticipantStatus = 'retaking';
    this.remoteParticipantStatus = 'retaking';

    this.sendMessage({
      type: 'capture:retake_response',
      sequenceId: invite.sequenceId,
      shotId: invite.shotId,
      shotIndex: invite.shotIndex,
      newAttempt: invite.newAttempt,
      accepted: true,
    });

    this.emit();

    // Coordinator always emits the synchronized schedule_shot timestamp
    if (this.isCoordinator) {
      this.scheduleShotIndex(invite.shotIndex, invite.newAttempt, invite.countdownSeconds);
    }

    return { ok: true };
  }

  public confirmCompleted(): boolean {
    if (this.state !== 'reviewing') return false;
    this.transitionTo('completed');
    this.localParticipantStatus = 'finished';
    if (this.mode === 'solo') {
      this.remoteParticipantStatus = 'finished';
    }
    this.emit();
    return true;
  }

  public cancelSequence(reason = 'Capture sequence cancelled by participant.') {
    this.clearSequenceTimers();
    const seqId = this.sequenceId;
    if (
      seqId &&
      this.mode === 'dual' &&
      this.dataChannelOpen &&
      this.state !== 'idle' &&
      this.state !== 'cancelled' &&
      this.state !== 'participant_disconnected'
    ) {
      this.sendMessage({
        type: 'capture:cancel',
        sequenceId: seqId,
        reason,
      });
    }

    this.pendingPrepareInvite = null;
    this.pendingRetakeInvite = null;
    this.retakeModeActive = false;
    this.activeShotIndex = null;
    this.activeShotId = null;
    this.activeScheduledAtLocalMs = null;
    this.countdownRemainingMs = null;
    this.countdownDisplaySecond = null;
    this.localReady = false;
    this.remoteReady = this.mode === 'solo';
    this.lastCancelReason = reason;
    this.localParticipantStatus = 'not_ready';
    if (this.state !== 'idle' && this.state !== 'participant_disconnected') {
      this.transitionTo('cancelled');
    }
    this.emit();
  }

  public restartSequence() {
    this.clearSequenceTimers();
    this.scheduler.resetHistory();

    const seqId = this.sequenceId;
    if (
      seqId &&
      this.mode === 'dual' &&
      this.dataChannelOpen &&
      this.state !== 'idle' &&
      this.state !== 'cancelled' &&
      this.state !== 'completed' &&
      this.state !== 'participant_disconnected'
    ) {
      this.sendMessage({
        type: 'capture:cancel',
        sequenceId: seqId,
        reason: 'Sequence restarted to prepare a fresh set.',
      });
    }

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
    this.remoteReady = this.mode === 'solo';
    this.syncWarning = null;
    this.error = null;
    this.lastCancelReason = null;
    this.localParticipantStatus = 'not_ready';
    this.remoteParticipantStatus = this.mode === 'solo' ? 'ready' : 'not_ready';
    this.state = 'idle';
    this.emit();
  }

  // ---------------------------------------------------------------------------
  // Inbound DataChannel Message Handling (Validation, Deduplication, Auth)
  // ---------------------------------------------------------------------------

  public handleInboundMessage(raw: string): { handled: boolean; rejectedCode?: string } {
    if (this.disposed || this.mode === 'solo') {
      return { handled: false, rejectedCode: 'IGNORED_IN_SOLO' };
    }

    // Ignore non-capture control messages (e.g. Phase 4 ping/pong diagnostics)
    try {
      const peek = JSON.parse(raw) as { type?: unknown };
      if (typeof peek?.type === 'string' && !peek.type.startsWith('capture:')) {
        return { handled: false };
      }
    } catch {
      return { handled: false, rejectedCode: 'INVALID_JSON' };
    }

    const parsed = parseCaptureMessage(raw, this.sessionId);
    if (!parsed.ok) {
      return { handled: false, rejectedCode: parsed.code };
    }

    const msg = parsed.message;
    if (!this.recordSeenMsgId(msg.msgId)) {
      return { handled: false, rejectedCode: 'DUPLICATE_MSG_ID' };
    }

    switch (msg.type) {
      case 'capture:clock_ping': {
        const t1RemoteMs = this.nowFn();
        this.sendMessage({
          type: 'capture:clock_pong',
          pingId: msg.pingId,
          t0LocalMs: msg.t0LocalMs,
          t1RemoteMs,
          t2RemoteMs: this.nowFn(),
        });
        return { handled: true };
      }

      case 'capture:clock_pong': {
        const sentAt = this.pendingClockPings.get(msg.pingId);
        if (sentAt === undefined) {
          return { handled: false, rejectedCode: 'UNKNOWN_CLOCK_PING' };
        }
        this.pendingClockPings.delete(msg.pingId);
        const t3LocalMs = this.nowFn();
        const sample = computeClockSample({
          pingId: msg.pingId,
          t0LocalMs: sentAt,
          t1RemoteMs: msg.t1RemoteMs,
          t2RemoteMs: msg.t2RemoteMs,
          t3LocalMs,
        });
        if (sample) {
          this.clockEstimator.addSample(sample);
          this.emit();
        }
        return { handled: true };
      }

      case 'capture:prepare_request': {
        // Reject if we are already mid-capture or in countdown
        if (isCaptureSequenceInProgress(this.state)) {
          this.sendMessage({
            type: 'capture:prepare_response',
            sequenceId: msg.sequenceId,
            accepted: false,
            reason: 'Partner already has a capture sequence in progress.',
          });
          return { handled: true };
        }

        // Handle simultaneous prepare race deterministically using userId lexicographic tie-break
        if (this.state === 'waiting_for_participant' && this.sequenceId) {
          if (this.localUserId < msg.initiatorUserId) {
            // Local initiator wins tie-break; politely decline incoming duplicate
            this.sendMessage({
              type: 'capture:prepare_response',
              sequenceId: msg.sequenceId,
              accepted: false,
              reason: 'Simultaneous capture invitation tie-break.',
            });
            return { handled: true };
          }
          // Otherwise defer to incoming initiator
          this.sequenceId = null;
          this.transitionTo('idle');
        }

        this.pendingPrepareInvite = {
          sequenceId: msg.sequenceId,
          initiatorUserId: msg.initiatorUserId,
          layoutId: msg.layoutId,
          shotCount: msg.shotCount,
          countdownSeconds: msg.countdownSeconds,
          interShotDelayMs: msg.interShotDelayMs,
          shotIds: msg.shotIds,
          receivedAtMs: this.nowFn(),
        };
        this.remoteParticipantStatus = 'preparing';
        this.error = null;
        this.emit();
        return { handled: true };
      }

      case 'capture:prepare_response': {
        if (!this.sequenceId || msg.sequenceId !== this.sequenceId) {
          return { handled: false, rejectedCode: 'STALE_SEQUENCE_ID' };
        }
        if (this.state !== 'waiting_for_participant') {
          return { handled: false, rejectedCode: 'OUT_OF_ORDER_STATE' };
        }

        if (!msg.accepted) {
          this.lastCancelReason = msg.reason ?? 'Partner declined the capture invitation.';
          this.remoteParticipantStatus = 'not_ready';
          this.localParticipantStatus = 'not_ready';
          this.localReady = false;
          this.remoteReady = false;
          this.transitionTo('cancelled');
          this.emit();
          return { handled: true };
        }

        this.remoteParticipantStatus = 'preparing';
        this.transitionTo('preparing');
        this.emit();
        return { handled: true };
      }

      case 'capture:readiness': {
        if (!this.sequenceId || msg.sequenceId !== this.sequenceId) {
          return { handled: false, rejectedCode: 'STALE_SEQUENCE_ID' };
        }
        // Prevent late readiness messages from mutating an active countdown/capture
        if (this.state !== 'preparing' && this.state !== 'ready') {
          return { handled: false, rejectedCode: 'OUT_OF_ORDER_STATE' };
        }

        this.remoteCameraAvailable = msg.cameraAvailable;
        this.remoteReady = msg.ready && msg.cameraAvailable;
        this.remoteParticipantStatus = !msg.cameraAvailable
          ? 'unable_to_capture'
          : msg.ready
            ? 'ready'
            : 'preparing';

        this.emit();
        this.checkMutualReadinessAndStart();
        return { handled: true };
      }

      case 'capture:schedule_shot': {
        if (!this.sequenceId || msg.sequenceId !== this.sequenceId) {
          return { handled: false, rejectedCode: 'STALE_SEQUENCE_ID' };
        }
        // Only the non-coordinator accepts schedule_shot commands from the coordinator
        if (this.isCoordinator) {
          return { handled: false, rejectedCode: 'UNEXPECTED_COORDINATOR_SCHEDULE' };
        }
        const slot = this.shots[msg.shotIndex];
        if (!slot || slot.shotId !== msg.shotId) {
          return { handled: false, rejectedCode: 'INVALID_SHOT_ID' };
        }
        if (msg.attempt < slot.attempt) {
          return { handled: false, rejectedCode: 'STALE_SHOT_ATTEMPT' };
        }

        const targetLocalMs = this.clockEstimator.coordinatorToLocalMs(
          msg.scheduledAtCoordinatorMs,
          false
        );

        this.armShotCountdown({
          sequenceId: msg.sequenceId,
          shotId: msg.shotId,
          shotIndex: msg.shotIndex,
          attempt: msg.attempt,
          countdownSeconds: msg.countdownSeconds,
          scheduledAtCoordinatorMs: msg.scheduledAtCoordinatorMs,
          targetLocalMs,
        });
        return { handled: true };
      }

      case 'capture:shot_ack': {
        if (!this.sequenceId || msg.sequenceId !== this.sequenceId) {
          return { handled: false, rejectedCode: 'STALE_SEQUENCE_ID' };
        }
        const slot = this.shots[msg.shotIndex];
        if (!slot || slot.shotId !== msg.shotId || slot.attempt !== msg.attempt) {
          return { handled: false, rejectedCode: 'STALE_SHOT_ACK' };
        }

        let syncWithinTolerance = slot.syncWithinTolerance;
        if (
          slot.scheduledAtCoordinatorMs !== null &&
          slot.localCapturedAtCoordinatorMs !== null
        ) {
          const syncEval = evaluateSyncDeviation({
            scheduledAtCoordinatorMs: slot.scheduledAtCoordinatorMs,
            localActualCoordinatorMs: slot.localCapturedAtCoordinatorMs,
            remoteActualCoordinatorMs: msg.actualCapturedAtCoordinatorMs,
          });
          syncWithinTolerance = syncEval.withinTolerance;
          if (!syncEval.withinTolerance && syncEval.interPeerSkewMs !== null) {
            this.syncWarning = `Shot ${msg.shotIndex + 1} inter-peer capture timing skew was ${syncEval.interPeerSkewMs}ms (limit ${MAX_ACCEPTABLE_SYNC_DEVIATION_MS}ms). Retake available.`;
          }
        }

        this.shots[msg.shotIndex] = {
          ...slot,
          remoteCapturedAtCoordinatorMs: msg.actualCapturedAtCoordinatorMs,
          remoteDeviationMs: msg.deviationMs,
          remoteAckStatus: msg.status,
          syncWithinTolerance,
        };

        this.emit();
        this.maybeAdvanceAfterShot(msg.shotIndex, msg.attempt);
        return { handled: true };
      }

      case 'capture:retake_request': {
        if (!this.sequenceId || msg.sequenceId !== this.sequenceId) {
          return { handled: false, rejectedCode: 'STALE_SEQUENCE_ID' };
        }
        if (this.state !== 'reviewing' && this.state !== 'completed') {
          this.sendMessage({
            type: 'capture:retake_response',
            sequenceId: msg.sequenceId,
            shotId: msg.shotId,
            shotIndex: msg.shotIndex,
            newAttempt: msg.newAttempt,
            accepted: false,
            reason: 'Partner is not currently in shot review.',
          });
          return { handled: true };
        }
        const slot = this.shots[msg.shotIndex];
        if (!slot || slot.shotId !== msg.shotId || msg.newAttempt !== slot.attempt + 1) {
          return { handled: false, rejectedCode: 'INVALID_RETAKE_TARGET' };
        }

        this.pendingRetakeInvite = {
          sequenceId: msg.sequenceId,
          shotId: msg.shotId,
          shotIndex: msg.shotIndex,
          newAttempt: msg.newAttempt,
          countdownSeconds: msg.countdownSeconds,
          requestedByUserId: msg.requestedByUserId,
        };
        this.emit();
        return { handled: true };
      }

      case 'capture:retake_response': {
        if (!this.sequenceId || msg.sequenceId !== this.sequenceId) {
          return { handled: false, rejectedCode: 'STALE_SEQUENCE_ID' };
        }
        if (this.state !== 'retaking') {
          return { handled: false, rejectedCode: 'OUT_OF_ORDER_STATE' };
        }

        if (!msg.accepted) {
          this.retakeModeActive = false;
          this.transitionTo('reviewing');
          this.localParticipantStatus = 'reviewing';
          this.remoteParticipantStatus = 'reviewing';
          this.lastCancelReason = msg.reason ?? 'Partner declined the retake request.';
          this.emit();
          return { handled: true };
        }

        this.remoteParticipantStatus = 'retaking';
        this.emit();

        // Coordinator schedules the synchronized retake countdown
        if (this.isCoordinator) {
          const slot = this.shots[msg.shotIndex];
          if (slot && slot.shotId === msg.shotId) {
            this.scheduleShotIndex(msg.shotIndex, msg.newAttempt, this.countdownSeconds);
          }
        }
        return { handled: true };
      }

      case 'capture:cancel': {
        if (this.pendingPrepareInvite?.sequenceId === msg.sequenceId) {
          this.pendingPrepareInvite = null;
          this.lastCancelReason = msg.reason;
          this.emit();
          return { handled: true };
        }
        if (!this.sequenceId || msg.sequenceId !== this.sequenceId) {
          return { handled: false, rejectedCode: 'STALE_SEQUENCE_ID' };
        }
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
        this.localParticipantStatus = 'not_ready';
        this.remoteParticipantStatus = 'not_ready';
        this.transitionTo('cancelled');
        this.emit();
        return { handled: true };
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Failure, Disconnection & Cleanup Handlers
  // ---------------------------------------------------------------------------

  public handlePeerDisconnect(reason = 'Your session partner disconnected during the photobooth session.') {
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
    this.remoteParticipantStatus = 'disconnected';
    this.error = reason;
    this.transitionTo('participant_disconnected');
    this.emit();
  }

  public handleDataChannelClosed() {
    if (this.mode === 'solo') return;
    this.dataChannelOpen = false;
    this.clearClockProbeTimers();
    if (
      this.state === 'waiting_for_participant' ||
      this.state === 'preparing' ||
      this.state === 'ready' ||
      this.state === 'countdown' ||
      this.state === 'capturing' ||
      this.state === 'retaking'
    ) {
      this.handlePeerDisconnect(
        'The peer control channel closed unexpectedly. Active countdowns were aborted safely.'
      );
    } else {
      this.emit();
    }
  }

  public handleSessionTerminated(reason = 'Session ended. Photobooth capture has been stopped and cleaned up.') {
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
    this.localParticipantStatus = 'not_ready';
    this.remoteParticipantStatus = 'disconnected';
    if (this.state !== 'idle') {
      this.transitionTo('cancelled');
    }
    this.emit();
  }

  public handleLocalCameraLost() {
    this.localCameraAvailable = false;
    this.localReady = false;
    this.localParticipantStatus = 'unable_to_capture';

    if (this.state === 'preparing' || this.state === 'ready') {
      if (this.sequenceId && this.mode === 'dual' && this.dataChannelOpen) {
        this.sendMessage({
          type: 'capture:readiness',
          sequenceId: this.sequenceId,
          ready: false,
          cameraAvailable: false,
          reason: 'Local camera turned off or disconnected.',
        });
      }
      this.error = 'Your camera turned off or was disconnected. Re-enable your camera to continue.';
      this.transitionTo('preparing');
      this.emit();
      return;
    }

    if (isCaptureSequenceInProgress(this.state)) {
      this.clearSequenceTimers();
      this.error =
        'Your camera disconnected during capture. The sequence was aborted safely so no blank shots are recorded.';
      if (this.sequenceId && this.mode === 'dual' && this.dataChannelOpen) {
        this.sendMessage({
          type: 'capture:cancel',
          sequenceId: this.sequenceId,
          reason: 'Partner camera disconnected during capture.',
        });
      }
      this.retakeModeActive = false;
      this.activeShotIndex = null;
      this.activeShotId = null;
      this.activeScheduledAtLocalMs = null;
      this.countdownRemainingMs = null;
      this.countdownDisplaySecond = null;
      this.transitionTo('failed');
      this.emit();
      return;
    }

    this.emit();
  }

  public dispose() {
    this.disposed = true;
    this.clearSequenceTimers();
    this.clearClockProbeTimers();
    this.scheduler.dispose();
    this.revokeAllShotFrames();
    this.shots = [];
    this.listeners.clear();
  }
}

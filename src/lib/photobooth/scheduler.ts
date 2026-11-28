import { MAX_ACCEPTABLE_SYNC_DEVIATION_MS } from './clock-sync';
import type { CountdownDuration } from './types';

/**
 * Even when countdown = 0s, both peers still coordinate a shared future capture timestamp
 * with a minimum delivery lead window so the remote peer receives the command before capture fires.
 */
export const ZERO_SECOND_LEAD_MS = 450;

/**
 * Extra scheduling safety cushion added to non-zero countdowns so both browsers display the
 * full countdown cleanly after DataChannel transit.
 */
export const COUNTDOWN_DELIVERY_BUFFER_MS = 350;

export interface ScheduledShotTarget {
  readonly sequenceId: string;
  readonly shotId: string;
  readonly shotIndex: number;
  readonly attempt: number;
  readonly countdownSeconds: CountdownDuration;
  readonly targetLocalMs: number;
  readonly scheduledAtCoordinatorMs: number;
}

export interface CaptureFireEvent {
  readonly target: ScheduledShotTarget;
  readonly actualLocalMs: number;
  readonly deviationLocalMs: number;
  readonly withinTolerance: boolean;
  readonly tabWasHidden: boolean;
}

export interface CaptureSchedulerCallbacks {
  onTick: (remainingMs: number, displaySecond: number) => void;
  onFire: (event: CaptureFireEvent) => void;
}

/**
 * Computes the shared future capture timestamp (in coordinator clock ms) for any countdown duration.
 * - 0s still reserves ZERO_SECOND_LEAD_MS + half RTT so both peers fire together.
 * - 3s/5s/10s adds COUNTDOWN_DELIVERY_BUFFER_MS + half RTT.
 */
export function computeScheduledCaptureTimestampMs(params: {
  nowCoordinatorMs: number;
  countdownSeconds: CountdownDuration;
  medianRttMs: number;
}): number {
  const halfRtt = Math.min(800, Math.max(0, Math.ceil(params.medianRttMs / 2)));
  if (params.countdownSeconds === 0) {
    return Math.round(params.nowCoordinatorMs + ZERO_SECOND_LEAD_MS + halfRtt);
  }
  return Math.round(
    params.nowCoordinatorMs + params.countdownSeconds * 1000 + COUNTDOWN_DELIVERY_BUFFER_MS + halfRtt
  );
}

/**
 * Computes the countdown integer shown to the user (e.g. 3, 2, 1, 0) from remaining milliseconds.
 */
export function computeCountdownDisplaySecond(
  remainingMs: number,
  countdownSeconds: CountdownDuration
): number {
  if (countdownSeconds === 0) {
    return 0;
  }
  if (remainingMs <= 0) return 0;
  return Math.min(countdownSeconds, Math.ceil(remainingMs / 1000));
}

/**
 * Synchronized Capture Scheduler.
 * - Never fires before `targetLocalMs`.
 * - Deduplicates by `${sequenceId}:${shotId}:${attempt}` to prevent double captures.
 * - Tracks background-tab visibility throttling honestly.
 * - Cleans up all timers immediately on cancel/dispose.
 */
export class CaptureScheduler {
  private readonly nowFn: () => number;
  private readonly callbacks: CaptureSchedulerCallbacks;
  private readonly firedKeys = new Set<string>();

  private activeTarget: ScheduledShotTarget | null = null;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private fireTimer: ReturnType<typeof setTimeout> | null = null;
  private tabWasHiddenDuringSchedule = false;
  private visibilityListener: (() => void) | null = null;

  constructor(callbacks: CaptureSchedulerCallbacks, nowFn: () => number = () => Date.now()) {
    this.callbacks = callbacks;
    this.nowFn = nowFn;
  }

  private static makeKey(target: Pick<ScheduledShotTarget, 'sequenceId' | 'shotId' | 'attempt'>): string {
    return `${target.sequenceId}:${target.shotId}:${target.attempt}`;
  }

  public hasFired(sequenceId: string, shotId: string, attempt: number): boolean {
    return this.firedKeys.has(`${sequenceId}:${shotId}:${attempt}`);
  }

  public getActiveTarget(): ScheduledShotTarget | null {
    return this.activeTarget;
  }

  public schedule(target: ScheduledShotTarget): {
    scheduled: boolean;
    reason?: 'DUPLICATE_SHOT' | 'STALE_TARGET';
  } {
    const key = CaptureScheduler.makeKey(target);
    if (this.firedKeys.has(key)) {
      return { scheduled: false, reason: 'DUPLICATE_SHOT' };
    }

    const now = this.nowFn();
    // Reject commands that are already excessively stale (> 3 seconds past scheduled fire time)
    if (now - target.targetLocalMs > 3000) {
      return { scheduled: false, reason: 'STALE_TARGET' };
    }

    this.cancelActive();
    this.activeTarget = target;
    this.tabWasHiddenDuringSchedule =
      typeof document !== 'undefined' && document.visibilityState === 'hidden';

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      this.visibilityListener = () => {
        if (document.visibilityState === 'hidden') {
          this.tabWasHiddenDuringSchedule = true;
        }
      };
      document.addEventListener('visibilitychange', this.visibilityListener);
    }

    const emitTick = () => {
      if (!this.activeTarget) return;
      const rem = Math.max(0, this.activeTarget.targetLocalMs - this.nowFn());
      this.callbacks.onTick(
        rem,
        computeCountdownDisplaySecond(rem, this.activeTarget.countdownSeconds)
      );
    };

    emitTick();
    this.tickTimer = setInterval(emitTick, 80);

    this.armFireTimer(target);
    return { scheduled: true };
  }

  private armFireTimer(target: ScheduledShotTarget) {
    const remaining = target.targetLocalMs - this.nowFn();
    if (remaining <= 0) {
      this.fireNow(target);
      return;
    }

    // Wake up slightly before the exact deadline when delay is long so we can re-arm precisely
    // and guarantee we NEVER fire early even if setTimeout wakes 1-4ms ahead of schedule.
    const stepDelay = remaining > 60 ? remaining - 25 : remaining;
    this.fireTimer = setTimeout(() => {
      this.fireTimer = null;
      if (!this.activeTarget || CaptureScheduler.makeKey(this.activeTarget) !== CaptureScheduler.makeKey(target)) {
        return;
      }
      const left = target.targetLocalMs - this.nowFn();
      if (left > 0) {
        this.armFireTimer(target);
      } else {
        this.fireNow(target);
      }
    }, Math.max(1, stepDelay));
  }

  private fireNow(target: ScheduledShotTarget) {
    const key = CaptureScheduler.makeKey(target);
    if (this.firedKeys.has(key)) {
      return;
    }
    this.firedKeys.add(key);

    const actualLocalMs = this.nowFn();
    const deviationLocalMs = Math.round(actualLocalMs - target.targetLocalMs);
    const tabWasHidden = this.tabWasHiddenDuringSchedule;
    const withinTolerance = Math.abs(deviationLocalMs) <= MAX_ACCEPTABLE_SYNC_DEVIATION_MS;

    this.cancelActive();
    this.callbacks.onTick(0, 0);
    this.callbacks.onFire({
      target,
      actualLocalMs,
      deviationLocalMs,
      withinTolerance,
      tabWasHidden,
    });
  }

  public cancelActive() {
    this.activeTarget = null;
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    if (this.fireTimer !== null) {
      clearTimeout(this.fireTimer);
      this.fireTimer = null;
    }
    if (
      this.visibilityListener &&
      typeof document !== 'undefined' &&
      typeof document.removeEventListener === 'function'
    ) {
      document.removeEventListener('visibilitychange', this.visibilityListener);
      this.visibilityListener = null;
    }
  }

  public resetHistory() {
    this.cancelActive();
    this.firedKeys.clear();
  }

  public dispose() {
    this.resetHistory();
  }
}

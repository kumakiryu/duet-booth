import type { ClockSyncEstimate, ClockSyncSample } from './types';

/**
 * Maximum acceptable synchronization deviation between scheduled target timestamp and actual
 * capture (or inter-peer capture skew). If exceeded, DuetBooth reports this honestly and offers retry.
 */
export const MAX_ACCEPTABLE_SYNC_DEVIATION_MS = 250;

/**
 * Minimum number of valid NTP-style ping/pong samples required before declaring clock synchronized.
 */
export const MIN_CLOCK_SYNC_SAMPLES = 3;

/**
 * Rolling sample window retained for robust outlier-filtered median estimation.
 */
export const MAX_CLOCK_SYNC_SAMPLES = 9;

function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Computes a single NTP-style 4-timestamp sample:
 *   t0: local send time
 *   t1: remote receive time
 *   t2: remote send time
 *   t3: local receive time
 *
 * RTT    = (t3 - t0) - (t2 - t1)
 * Offset = ((t1 - t0) + (t2 - t3)) / 2
 * Relationship: remoteClockMs ≈ localClockMs + offsetMs
 */
export function computeClockSample(params: {
  pingId: string;
  t0LocalMs: number;
  t1RemoteMs: number;
  t2RemoteMs: number;
  t3LocalMs: number;
}): ClockSyncSample | null {
  const { pingId, t0LocalMs, t1RemoteMs, t2RemoteMs, t3LocalMs } = params;
  if (t3LocalMs < t0LocalMs) {
    return null;
  }
  const remoteProcessing = Math.max(0, t2RemoteMs - t1RemoteMs);
  const rawRtt = t3LocalMs - t0LocalMs - remoteProcessing;
  const rttMs = Math.max(0, rawRtt);

  // Reject clearly corrupted or stalled samples (> 10 seconds RTT)
  if (rttMs > 10_000) {
    return null;
  }

  const offsetMs = (t1RemoteMs - t0LocalMs + (t2RemoteMs - t3LocalMs)) / 2;
  return {
    pingId,
    t0LocalMs,
    t1RemoteMs,
    t2RemoteMs,
    t3LocalMs,
    rttMs,
    offsetMs,
  };
}

/**
 * Robust Clock Offset Estimator.
 * Retains up to 9 recent ping/pong samples, discards the highest-RTT outlier samples
 * (which typically suffer asymmetric queuing delay), and computes the median offset
 * over the lowest-RTT core samples along with an explicit uncertainty bound.
 */
export class ClockOffsetEstimator {
  private readonly samples: ClockSyncSample[] = [];
  private lastSyncedAtMs: number | null = null;

  public reset() {
    this.samples.length = 0;
    this.lastSyncedAtMs = null;
  }

  public addSample(sample: ClockSyncSample): ClockSyncEstimate {
    this.samples.push(sample);
    if (this.samples.length > MAX_CLOCK_SYNC_SAMPLES) {
      this.samples.shift();
    }
    this.lastSyncedAtMs = sample.t3LocalMs;
    return this.getEstimate();
  }

  public getSamples(): readonly ClockSyncSample[] {
    return this.samples;
  }

  public getEstimate(): ClockSyncEstimate {
    if (this.samples.length === 0) {
      return {
        sampleCount: 0,
        usedSampleCount: 0,
        offsetMs: 0,
        medianRttMs: 0,
        maxUncertaintyMs: Number.POSITIVE_INFINITY,
        synchronized: false,
        withinTolerance: false,
        lastSyncedAtMs: null,
      };
    }

    // Sort by lowest RTT first; keep the lowest 60% (at least MIN_CLOCK_SYNC_SAMPLES when available)
    const byRtt = [...this.samples].sort((a, b) => a.rttMs - b.rttMs);
    const keepCount =
      byRtt.length <= MIN_CLOCK_SYNC_SAMPLES
        ? byRtt.length
        : Math.max(MIN_CLOCK_SYNC_SAMPLES, Math.ceil(byRtt.length * 0.6));
    const filtered = byRtt.slice(0, keepCount);

    const offsets = filtered.map((s) => s.offsetMs);
    const rtts = filtered.map((s) => s.rttMs);

    const medianOffset = Math.round(computeMedian(offsets));
    const medianRtt = Math.round(computeMedian(rtts));

    // Uncertainty bound combines half the median RTT (maximum asymmetric network path skew)
    // plus half the offset spread across the filtered samples.
    const minOffset = Math.min(...offsets);
    const maxOffset = Math.max(...offsets);
    const spreadHalf = (maxOffset - minOffset) / 2;
    const maxUncertaintyMs = Math.round(medianRtt / 2 + spreadHalf);

    const synchronized = this.samples.length >= MIN_CLOCK_SYNC_SAMPLES;
    const withinTolerance =
      synchronized && maxUncertaintyMs <= MAX_ACCEPTABLE_SYNC_DEVIATION_MS;

    return {
      sampleCount: this.samples.length,
      usedSampleCount: filtered.length,
      offsetMs: medianOffset,
      medianRttMs: medianRtt,
      maxUncertaintyMs,
      synchronized,
      withinTolerance,
      lastSyncedAtMs: this.lastSyncedAtMs,
    };
  }

  /**
   * Converts a timestamp in the coordinator's clock domain into this browser's local Date.now() domain.
   * When this browser IS the coordinator, offset is 0.
   */
  public coordinatorToLocalMs(coordinatorMs: number, isCoordinator: boolean): number {
    if (isCoordinator) return coordinatorMs;
    const estimate = this.getEstimate();
    return Math.round(coordinatorMs - estimate.offsetMs);
  }

  /**
   * Converts a local Date.now() timestamp into the coordinator's clock domain.
   */
  public localToCoordinatorMs(localMs: number, isCoordinator: boolean): number {
    if (isCoordinator) return localMs;
    const estimate = this.getEstimate();
    return Math.round(localMs + estimate.offsetMs);
  }
}

export function evaluateSyncDeviation(params: {
  scheduledAtCoordinatorMs: number;
  localActualCoordinatorMs: number;
  remoteActualCoordinatorMs?: number | null;
  maxAcceptableMs?: number;
}): {
  localDeviationMs: number;
  interPeerSkewMs: number | null;
  withinTolerance: boolean;
} {
  const limit = params.maxAcceptableMs ?? MAX_ACCEPTABLE_SYNC_DEVIATION_MS;
  const localDeviationMs = Math.round(
    params.localActualCoordinatorMs - params.scheduledAtCoordinatorMs
  );
  const interPeerSkewMs =
    typeof params.remoteActualCoordinatorMs === 'number'
      ? Math.round(
          Math.abs(params.localActualCoordinatorMs - params.remoteActualCoordinatorMs)
        )
      : null;

  const localOk = Math.abs(localDeviationMs) <= limit;
  const peerOk = interPeerSkewMs === null || interPeerSkewMs <= limit;

  return {
    localDeviationMs,
    interPeerSkewMs,
    withinTolerance: localOk && peerOk,
  };
}

/**
 * DuetBooth Phase 5 — Digital Photobooth Capture Domain Types.
 * Strictly separates session/transport state from capture coordination,
 * local capture readiness, remote participant readiness, and shot data.
 */

import type { BoothFrameId } from './booth-frames';
import type { CameraEffectId } from './camera-effects';

export const CAPTURE_STATES = [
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
] as const;

export type CaptureState = (typeof CAPTURE_STATES)[number];

export const PARTICIPANT_CAPTURE_STATUSES = [
  'not_ready',
  'preparing',
  'ready',
  'counting_down',
  'capturing',
  'reviewing',
  'retaking',
  'finished',
  'disconnected',
  'unable_to_capture',
] as const;

export type ParticipantCaptureStatus = (typeof PARTICIPANT_CAPTURE_STATUSES)[number];

export const SUPPORTED_COUNTDOWNS = [0, 3, 5, 10] as const;
export type CountdownDuration = (typeof SUPPORTED_COUNTDOWNS)[number];

export type PhotoboothLayoutId =
  | 'single_portrait'
  | 'classic_vertical_strip'
  | 'two_photo_horizontal'
  | 'three_photo_vertical'
  | 'three_photo_horizontal'
  | 'four_photo_grid'
  | 'four_photo_vertical_strip'
  | 'four_photo_wide_strip'
  | 'asymmetric_editorial'
  | 'two_column_collage'
  | 'five_photo_bento'
  | 'six_photo_grid'
  | 'premium_six_story'
  | 'nine_photo_contact_sheet';

export interface LayoutSlotSpec {
  /** Zero-based explicit ordering in the capture sequence */
  readonly index: number;
  /** Human-readable slot label */
  readonly label: string;
  /** Normalized coordinates (0..1) relative to output canvas */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Target slot aspect ratio (width / height) */
  readonly aspectRatio: number;
}

export interface PhotoboothLayoutDefinition {
  readonly id: PhotoboothLayoutId;
  readonly name: string;
  readonly category: string;
  readonly description: string;
  readonly shotCount: number;
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  readonly aspectRatioLabel: string;
  readonly backgroundColor: string;
  readonly slotBackgroundColor: string;
  readonly borderColor: string;
  readonly footerLabel: string;
  readonly slots: readonly LayoutSlotSpec[];
}

export interface ClockSyncSample {
  readonly pingId: string;
  readonly t0LocalMs: number;
  readonly t1RemoteMs: number;
  readonly t2RemoteMs: number;
  readonly t3LocalMs: number;
  readonly rttMs: number;
  /** offsetMs such that remoteClockMs ≈ localClockMs + offsetMs */
  readonly offsetMs: number;
}

export interface ClockSyncEstimate {
  readonly sampleCount: number;
  readonly usedSampleCount: number;
  /** Estimated offset: coordinatorTimeMs - localTimeMs */
  readonly offsetMs: number;
  readonly medianRttMs: number;
  readonly maxUncertaintyMs: number;
  readonly synchronized: boolean;
  readonly withinTolerance: boolean;
  readonly lastSyncedAtMs: number | null;
}

export interface CapturedFrame {
  readonly id: string;
  readonly source: 'local' | 'remote_stream';
  readonly blob: Blob;
  readonly objectUrl: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly capturedAtLocalMs: number;
  readonly mirrored: boolean;
  /** Optional clean filtered photo blob before frame overlay so multi-aspect strip slots never clip frame edges */
  readonly unframedBlob?: Blob;
  /** Selected decorative photo frame baked into `blob` (v1.3.2) */
  readonly boothFrameId?: BoothFrameId;
  /** Selected WebcamToy-style live camera effect baked into `blob` */
  readonly cameraEffectId?: CameraEffectId;
}

export type ShotSlotStatus = 'pending' | 'countdown' | 'capturing' | 'captured' | 'failed';

export interface ShotSlotState {
  readonly shotId: string;
  readonly shotIndex: number;
  readonly attempt: number;
  readonly status: ShotSlotStatus;
  readonly scheduledAtCoordinatorMs: number | null;
  readonly localCapturedAtCoordinatorMs: number | null;
  readonly localDeviationMs: number | null;
  readonly remoteCapturedAtCoordinatorMs: number | null;
  readonly remoteDeviationMs: number | null;
  readonly remoteAckStatus: 'pending' | 'captured' | 'failed';
  readonly syncWithinTolerance: boolean | null;
  readonly localFrame: CapturedFrame | null;
  /** Live WebRTC peer video frame captured alongside local frame for dual layout preview */
  readonly remotePreviewFrame: CapturedFrame | null;
  readonly error: string | null;
}

export interface PendingPrepareInvite {
  readonly sequenceId: string;
  readonly initiatorUserId: string;
  readonly layoutId: PhotoboothLayoutId;
  readonly shotCount: number;
  readonly countdownSeconds: CountdownDuration;
  readonly interShotDelayMs: number;
  readonly shotIds: readonly string[];
  readonly receivedAtMs: number;
}

export interface PendingRetakeInvite {
  readonly sequenceId: string;
  readonly shotId: string;
  readonly shotIndex: number;
  readonly newAttempt: number;
  readonly countdownSeconds: CountdownDuration;
  readonly requestedByUserId: string;
}

export interface CaptureSequenceSnapshot {
  readonly state: CaptureState;
  readonly mode: 'dual' | 'solo';
  readonly sequenceId: string | null;
  readonly coordinatorUserId: string | null;
  readonly isCoordinator: boolean;
  readonly layoutId: PhotoboothLayoutId;
  readonly shotCount: number;
  readonly countdownSeconds: CountdownDuration;
  readonly interShotDelayMs: number;
  readonly activeShotIndex: number | null;
  readonly activeShotId: string | null;
  readonly activeScheduledAtLocalMs: number | null;
  readonly countdownRemainingMs: number | null;
  readonly countdownDisplaySecond: number | null;
  readonly localParticipantStatus: ParticipantCaptureStatus;
  readonly remoteParticipantStatus: ParticipantCaptureStatus;
  readonly localReady: boolean;
  readonly remoteReady: boolean;
  readonly localCameraAvailable: boolean;
  readonly remoteCameraAvailable: boolean;
  readonly clockSync: ClockSyncEstimate;
  readonly pendingPrepareInvite: PendingPrepareInvite | null;
  readonly pendingRetakeInvite: PendingRetakeInvite | null;
  readonly shots: readonly ShotSlotState[];
  readonly syncWarning: string | null;
  readonly error: string | null;
  readonly lastCancelReason: string | null;
}

export interface CompositionResult {
  readonly layoutId: PhotoboothLayoutId;
  readonly blob: Blob;
  readonly objectUrl: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly populatedSlotCount: number;
  readonly totalSlotCount: number;
  readonly missingSlotIndices: readonly number[];
  readonly includesRemoteFrames: boolean;
  readonly boothFrameId?: BoothFrameId;
  readonly generatedAtMs: number;
}

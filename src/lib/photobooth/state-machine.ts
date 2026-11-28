import type { CaptureState } from './types';

/**
 * Authoritative Capture State Machine covering all 12 required Phase 5 states.
 * Rejects illegal state jumps and guarantees safe cancellation / recovery paths.
 */
const ALLOWED_CAPTURE_TRANSITIONS: Record<CaptureState, readonly CaptureState[]> = {
  idle: ['preparing', 'waiting_for_participant', 'ready', 'participant_disconnected'],
  preparing: [
    'waiting_for_participant',
    'ready',
    'cancelled',
    'failed',
    'participant_disconnected',
    'idle',
  ],
  waiting_for_participant: [
    'preparing',
    'ready',
    'cancelled',
    'failed',
    'participant_disconnected',
    'idle',
  ],
  ready: [
    'countdown',
    'preparing',
    'waiting_for_participant',
    'cancelled',
    'failed',
    'participant_disconnected',
    'idle',
  ],
  countdown: [
    'capturing',
    'cancelled',
    'failed',
    'participant_disconnected',
  ],
  capturing: [
    'countdown',
    'reviewing',
    'completed',
    'cancelled',
    'failed',
    'participant_disconnected',
  ],
  reviewing: [
    'retaking',
    'completed',
    'preparing',
    'cancelled',
    'failed',
    'participant_disconnected',
    'idle',
  ],
  retaking: [
    'countdown',
    'reviewing',
    'cancelled',
    'failed',
    'participant_disconnected',
  ],
  completed: [
    'reviewing',
    'retaking',
    'preparing',
    'waiting_for_participant',
    'idle',
    'cancelled',
    'participant_disconnected',
  ],
  cancelled: ['idle', 'preparing', 'waiting_for_participant', 'participant_disconnected'],
  failed: ['idle', 'preparing', 'waiting_for_participant', 'reviewing', 'participant_disconnected'],
  participant_disconnected: ['idle'],
};

export interface CaptureTransitionResult {
  readonly allowed: boolean;
  readonly from: CaptureState;
  readonly to: CaptureState;
  readonly code?: 'INVALID_CAPTURE_TRANSITION';
  readonly reason?: string;
}

export function evaluateCaptureTransition(
  from: CaptureState,
  to: CaptureState
): CaptureTransitionResult {
  if (from === to) {
    return { allowed: true, from, to };
  }
  const allowedTargets = ALLOWED_CAPTURE_TRANSITIONS[from];
  if (allowedTargets.includes(to)) {
    return { allowed: true, from, to };
  }
  return {
    allowed: false,
    from,
    to,
    code: 'INVALID_CAPTURE_TRANSITION',
    reason: `Cannot transition capture state directly from "${from}" to "${to}".`,
  };
}

export function isCaptureSequenceInProgress(state: CaptureState): boolean {
  return state === 'countdown' || state === 'capturing' || state === 'retaking';
}

export function isCaptureTerminalOrAborted(state: CaptureState): boolean {
  return state === 'cancelled' || state === 'failed' || state === 'participant_disconnected';
}

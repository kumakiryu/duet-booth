import { getBoothFilter, type BoothFilterId } from './booth-filters';
import { getCameraEffect, type CameraEffectId } from './camera-effects';
import { getPhotoboothLayout } from './layouts';
import type { CaptureSequenceSnapshot, CountdownDuration, PhotoboothLayoutId } from './types';

export type CameraDockTabId = 'effects' | 'filters' | 'layout' | 'timer';

export interface CameraDockTabDef {
  id: CameraDockTabId;
  label: string;
}

export const CAMERA_DOCK_TABS: readonly CameraDockTabDef[] = [
  { id: 'effects', label: 'Effects' },
  { id: 'filters', label: 'Filters' },
  { id: 'layout', label: 'Layout' },
  { id: 'timer', label: 'Timer' },
] as const;

export type PrimaryCaptureActionKind =
  | 'enable_camera'
  | 'take_photo'
  | 'mark_ready'
  | 'unmark_ready'
  | 'cancel'
  | 'keep_photo';

export interface PrimaryCaptureCta {
  kind: PrimaryCaptureActionKind;
  label: string;
  helperText: string | null;
  disabled: boolean;
  tone: 'shutter' | 'secondary' | 'destructive';
}

export interface DerivePrimaryCaptureCtaInput {
  mode: 'solo' | 'dual';
  snapshot: Pick<
    CaptureSequenceSnapshot,
    | 'state'
    | 'localReady'
    | 'remoteReady'
    | 'countdownDisplaySecond'
    | 'countdownSeconds'
    | 'activeShotIndex'
    | 'shotCount'
  >;
  localCameraEnabled: boolean;
  dataChannelOpen: boolean;
  peerDisplayName?: string;
}

/**
 * Pure view-model helper for the Unified Camera Workspace capture bar.
 * Guarantees consistent, short, user-friendly labels across Solo, Together Booth,
 * and Random Match without technical jargon.
 */
export function derivePrimaryCaptureCta(input: DerivePrimaryCaptureCtaInput): PrimaryCaptureCta {
  const { mode, snapshot, localCameraEnabled, dataChannelOpen, peerDisplayName } = input;
  const friendName = peerDisplayName?.trim() || 'your friend';

  if (snapshot.state === 'countdown' || snapshot.state === 'capturing') {
    const shotNum = (snapshot.activeShotIndex ?? 0) + 1;
    return {
      kind: 'cancel',
      label: 'Cancel',
      helperText:
        snapshot.state === 'capturing'
          ? `Photo ${shotNum} of ${snapshot.shotCount}`
          : snapshot.countdownDisplaySecond === 0
            ? 'Smile!'
            : `Photo ${shotNum} of ${snapshot.shotCount}`,
      disabled: false,
      tone: 'destructive',
    };
  }

  if (snapshot.state === 'waiting_for_participant') {
    return {
      kind: 'cancel',
      label: 'Cancel',
      helperText: 'Waiting for your friend...',
      disabled: false,
      tone: 'secondary',
    };
  }

  if (snapshot.state === 'preparing' || snapshot.state === 'ready') {
    if (snapshot.localReady && !snapshot.remoteReady) {
      return {
        kind: 'unmark_ready',
        label: "You're ready!",
        helperText: 'Waiting for your friend...',
        disabled: false,
        tone: 'secondary',
      };
    }
    if (!snapshot.localReady && snapshot.remoteReady) {
      return {
        kind: 'mark_ready',
        label: 'Take Photo',
        helperText: `${friendName} is ready`,
        disabled: false,
        tone: 'shutter',
      };
    }
    if (snapshot.state === 'ready') {
      return {
        kind: 'cancel',
        label: 'Cancel',
        helperText: 'Starting...',
        disabled: false,
        tone: 'secondary',
      };
    }
    return {
      kind: 'mark_ready',
      label: 'Take Photo',
      helperText: null,
      disabled: false,
      tone: 'shutter',
    };
  }

  if (snapshot.state === 'reviewing') {
    return {
      kind: 'keep_photo',
      label: 'Keep Photo',
      helperText: null,
      disabled: false,
      tone: 'shutter',
    };
  }

  if (mode === 'solo' && !localCameraEnabled) {
    return {
      kind: 'enable_camera',
      label: 'Turn On Camera',
      helperText: null,
      disabled: false,
      tone: 'shutter',
    };
  }

  if (mode === 'dual' && !dataChannelOpen) {
    return {
      kind: 'take_photo',
      label: 'Take Photo',
      helperText: 'Waiting for your friend...',
      disabled: true,
      tone: 'shutter',
    };
  }

  if (mode === 'dual' && !localCameraEnabled) {
    return {
      kind: 'enable_camera',
      label: 'Turn On Camera',
      helperText: null,
      disabled: false,
      tone: 'shutter',
    };
  }

  return {
    kind: 'take_photo',
    label: 'Take Photo',
    helperText: null,
    disabled: false,
    tone: 'shutter',
  };
}

export function getDockActiveValueLabel(
  tab: CameraDockTabId,
  state: {
    effectId: CameraEffectId;
    filterId: BoothFilterId;
    layoutId: PhotoboothLayoutId;
    countdownSeconds: CountdownDuration;
  }
): string {
  switch (tab) {
    case 'effects':
      return getCameraEffect(state.effectId).shortName;
    case 'filters':
      return getBoothFilter(state.filterId).shortName;
    case 'layout':
      return getPhotoboothLayout(state.layoutId).name;
    case 'timer':
      return state.countdownSeconds === 0 ? 'Off' : `${state.countdownSeconds}s`;
  }
}

export function countUnreadChatMessages(
  messages: ReadonlyArray<{ fromUserId: string }>,
  myUserId: string,
  lastSeenCount: number
): number {
  if (messages.length <= lastSeenCount) return 0;
  let unread = 0;
  for (let i = Math.max(0, lastSeenCount); i < messages.length; i++) {
    if (messages[i]?.fromUserId !== myUserId) {
      unread += 1;
    }
  }
  return unread;
}

export function isActiveSessionWorkspaceRoute(
  screen: string,
  sessionId?: string | null
): boolean {
  if (screen === 'photobooth-live') return true;
  if (
    (screen === 'connection-session' || screen === 'session') &&
    sessionId &&
    sessionId !== 'preview'
  ) {
    return true;
  }
  return false;
}

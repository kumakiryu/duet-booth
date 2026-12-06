import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_DOCK_TABS,
  countUnreadChatMessages,
  derivePrimaryCaptureCta,
  getDockActiveValueLabel,
  isActiveSessionWorkspaceRoute,
} from './workspace-state';
import { CAMERA_EFFECTS } from './camera-effects';
import { BOOTH_FILTERS } from './booth-filters';
import { PHOTOBOOTH_LAYOUTS } from './layouts';
import { SUPPORTED_COUNTDOWNS } from './types';

describe('Unified Camera Workspace state & inventory', () => {
  it('exposes the 4 unified dock tabs in exact order: Effects, Filters, Layout, Timer', () => {
    assert.deepEqual(
      CAMERA_DOCK_TABS.map((t) => t.id),
      ['effects', 'filters', 'layout', 'timer']
    );
    assert.deepEqual(
      CAMERA_DOCK_TABS.map((t) => t.label),
      ['Effects', 'Filters', 'Layout', 'Timer']
    );
  });

  it('preserves all 24 effects, 8 filters, 14 layouts, and 4 timer choices', () => {
    assert.equal(CAMERA_EFFECTS.length, 24);
    assert.equal(BOOTH_FILTERS.length, 8);
    assert.equal(PHOTOBOOTH_LAYOUTS.length, 14);
    assert.deepEqual([...SUPPORTED_COUNTDOWNS], [0, 3, 5, 10]);
  });

  it('derives concise Solo capture CTAs across camera-off, idle, countdown, and review states', () => {
    const base = {
      localReady: false,
      remoteReady: false,
      countdownDisplaySecond: null,
      countdownSeconds: 3 as const,
      activeShotIndex: null,
      shotCount: 4,
    };

    const camOff = derivePrimaryCaptureCta({
      mode: 'solo',
      snapshot: { ...base, state: 'idle' },
      localCameraEnabled: false,
      dataChannelOpen: true,
    });
    assert.equal(camOff.kind, 'enable_camera');
    assert.equal(camOff.label, 'Turn On Camera');

    const readyToShoot = derivePrimaryCaptureCta({
      mode: 'solo',
      snapshot: { ...base, state: 'idle' },
      localCameraEnabled: true,
      dataChannelOpen: true,
    });
    assert.equal(readyToShoot.kind, 'take_photo');
    assert.equal(readyToShoot.label, 'Take Photo');
    assert.equal(readyToShoot.disabled, false);

    const counting = derivePrimaryCaptureCta({
      mode: 'solo',
      snapshot: { ...base, state: 'countdown', countdownDisplaySecond: 2, activeShotIndex: 1 },
      localCameraEnabled: true,
      dataChannelOpen: true,
    });
    assert.equal(counting.kind, 'cancel');
    assert.equal(counting.label, 'Cancel');
    assert.equal(counting.helperText, 'Photo 2 of 4');

    const reviewing = derivePrimaryCaptureCta({
      mode: 'solo',
      snapshot: { ...base, state: 'reviewing' },
      localCameraEnabled: true,
      dataChannelOpen: true,
    });
    assert.equal(reviewing.kind, 'keep_photo');
    assert.equal(reviewing.label, 'Keep Photo');
  });

  it('derives dual readiness and friend-waiting CTAs cleanly for Together Booth and Random Match', () => {
    const base = {
      localReady: false,
      remoteReady: false,
      countdownDisplaySecond: null,
      countdownSeconds: 3 as const,
      activeShotIndex: null,
      shotCount: 4,
    };

    const connecting = derivePrimaryCaptureCta({
      mode: 'dual',
      snapshot: { ...base, state: 'idle' },
      localCameraEnabled: true,
      dataChannelOpen: false,
      peerDisplayName: 'Maya',
    });
    assert.equal(connecting.disabled, true);
    assert.equal(connecting.helperText, 'Waiting for your friend...');

    const waitingPeerInvite = derivePrimaryCaptureCta({
      mode: 'dual',
      snapshot: { ...base, state: 'waiting_for_participant' },
      localCameraEnabled: true,
      dataChannelOpen: true,
      peerDisplayName: 'Maya',
    });
    assert.equal(waitingPeerInvite.kind, 'cancel');
    assert.equal(waitingPeerInvite.helperText, 'Waiting for your friend...');

    const localReadyWaiting = derivePrimaryCaptureCta({
      mode: 'dual',
      snapshot: { ...base, state: 'preparing', localReady: true, remoteReady: false },
      localCameraEnabled: true,
      dataChannelOpen: true,
      peerDisplayName: 'Maya',
    });
    assert.equal(localReadyWaiting.kind, 'unmark_ready');
    assert.equal(localReadyWaiting.label, "You're ready!");
    assert.equal(localReadyWaiting.helperText, 'Waiting for your friend...');

    const remoteReadyPrompt = derivePrimaryCaptureCta({
      mode: 'dual',
      snapshot: { ...base, state: 'preparing', localReady: false, remoteReady: true },
      localCameraEnabled: true,
      dataChannelOpen: true,
      peerDisplayName: 'Maya',
    });
    assert.equal(remoteReadyPrompt.kind, 'mark_ready');
    assert.equal(remoteReadyPrompt.label, 'Take Photo');
    assert.equal(remoteReadyPrompt.helperText, 'Maya is ready');
  });

  it('formats active tab readout labels cleanly for every dock tab', () => {
    const state = {
      effectId: 'fisheye' as const,
      filterId: 'warm' as const,
      layoutId: 'four_photo_grid' as const,
      countdownSeconds: 5 as const,
    };
    assert.equal(getDockActiveValueLabel('effects', state), 'Fisheye');
    assert.equal(getDockActiveValueLabel('filters', state), 'Warm');
    assert.equal(getDockActiveValueLabel('layout', state), 'Four-Photo Grid');
    assert.equal(getDockActiveValueLabel('timer', state), '5s');
    assert.equal(
      getDockActiveValueLabel('timer', { ...state, countdownSeconds: 0 }),
      'Off'
    );
  });

  it('counts only peer-authored unread messages after lastSeenCount', () => {
    const msgs = [
      { fromUserId: 'peer-1' },
      { fromUserId: 'me-1' },
      { fromUserId: 'peer-1' },
      { fromUserId: 'peer-1' },
    ];
    assert.equal(countUnreadChatMessages(msgs, 'me-1', 0), 3);
    assert.equal(countUnreadChatMessages(msgs, 'me-1', 1), 2);
    assert.equal(countUnreadChatMessages(msgs, 'me-1', 4), 0);
  });

  it('identifies active camera workspace routes while keeping session lobby separate', () => {
    assert.equal(isActiveSessionWorkspaceRoute('photobooth-live', null), true);
    assert.equal(
      isActiveSessionWorkspaceRoute('connection-session', '123e4567-e89b-12d3-a456-426614174000'),
      true
    );
    assert.equal(isActiveSessionWorkspaceRoute('connection-session', 'preview'), false);
    assert.equal(
      isActiveSessionWorkspaceRoute('session', '123e4567-e89b-12d3-a456-426614174000'),
      true
    );
    assert.equal(isActiveSessionWorkspaceRoute('session', 'preview'), false);
    assert.equal(isActiveSessionWorkspaceRoute('random-match', null), false);
  });
});

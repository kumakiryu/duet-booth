import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUserProfilePath,
  formatProfileStatCount,
  getProfileInitials,
  selectSharedPhotosBetweenUsers,
} from './profile-view';
import type {
  OwnedPhotoListItem,
  PhotoShareView,
  SharedWithMeItem,
} from './gallery-client';

test('buildUserProfilePath normalizes handles and encodes safely', () => {
  assert.equal(buildUserProfilePath('@Maya_Studio'), '/u/maya_studio');
  assert.equal(buildUserProfilePath('  kai_01  '), '/u/kai_01');
});

test('getProfileInitials extracts clean 1-2 character initials', () => {
  assert.equal(getProfileInitials('Maya Chen'), 'MC');
  assert.equal(getProfileInitials('Solo'), 'S');
  assert.equal(getProfileInitials('   ', 'DB'), 'DB');
});

test('formatProfileStatCount formats small and large counts cleanly', () => {
  assert.equal(formatProfileStatCount(0), '0');
  assert.equal(formatProfileStatCount(42), '42');
  assert.equal(formatProfileStatCount(12500), '12.5K');
  assert.equal(formatProfileStatCount(-4), '0');
});

test('selectSharedPhotosBetweenUsers includes only active shares with target user and excludes private/revoked photos', () => {
  const baseAsset = {
    id: 'asset-1',
    mediaCategory: 'photobooth_composition',
    mimeType: 'image/png' as const,
    byteSize: 2048,
    width: 800,
    height: 800,
    storageProvider: 'supabase' as const,
    createdAt: '2026-11-29T10:00:00.000Z',
  };

  const sharedWithMe: SharedWithMeItem[] = [
    {
      shareId: 'sh-1',
      photoId: 'photo-from-maya',
      status: 'active',
      requiresDualConsent: false,
      note: '',
      sharedAt: '2026-11-29T12:00:00.000Z',
      createdAt: '2026-11-29T12:00:00.000Z',
      owner: { userId: 'user-maya', username: 'maya', displayName: 'Maya', avatarUrl: null },
      coParticipant: null,
      photo: {
        id: 'photo-from-maya',
        title: 'Coffee Strip',
        caption: '',
        layoutId: 'four-strip',
        captureMode: 'dual',
        mediaCategory: 'photobooth_composition',
        primaryAsset: baseAsset,
        thumbnailAssetId: 'thumb-1',
        createdAt: '2026-11-29T11:00:00.000Z',
      },
    },
    {
      shareId: 'sh-2',
      photoId: 'photo-revoked',
      status: 'revoked',
      requiresDualConsent: false,
      note: '',
      sharedAt: null,
      createdAt: '2026-11-29T12:30:00.000Z',
      owner: { userId: 'user-maya', username: 'maya', displayName: 'Maya', avatarUrl: null },
      coParticipant: null,
      photo: {
        id: 'photo-revoked',
        title: 'Revoked Strip',
        caption: '',
        layoutId: 'polaroid',
        captureMode: 'solo',
        mediaCategory: 'photobooth_composition',
        primaryAsset: baseAsset,
        thumbnailAssetId: null,
        createdAt: '2026-11-29T11:30:00.000Z',
      },
    },
    {
      shareId: 'sh-3',
      photoId: 'photo-from-other',
      status: 'active',
      requiresDualConsent: false,
      note: '',
      sharedAt: '2026-11-29T12:45:00.000Z',
      createdAt: '2026-11-29T12:45:00.000Z',
      owner: { userId: 'user-alex', username: 'alex', displayName: 'Alex', avatarUrl: null },
      coParticipant: null,
      photo: {
        id: 'photo-from-other',
        title: 'Alex Strip',
        caption: '',
        layoutId: 'polaroid',
        captureMode: 'solo',
        mediaCategory: 'photobooth_composition',
        primaryAsset: baseAsset,
        thumbnailAssetId: null,
        createdAt: '2026-11-29T11:45:00.000Z',
      },
    },
  ];

  const ownedPhotos: OwnedPhotoListItem[] = [
    {
      id: 'photo-sent-to-maya',
      ownerUserId: 'user-me',
      sessionId: null,
      coParticipant: null,
      captureMode: 'dual',
      mediaCategory: 'photobooth_composition',
      layoutId: 'two-panel',
      title: 'Duet Print',
      caption: '',
      collectionName: 'General',
      isFavorite: true,
      hasEditRecipe: false,
      primaryAsset: { ...baseAsset, id: 'asset-owned-1' },
      thumbnailAssetId: null,
      sourceAssetCount: 0,
      activeShareCount: 1,
      pendingShareCount: 0,
      expiresAt: null,
      createdAt: '2026-11-29T13:00:00.000Z',
      updatedAt: '2026-11-29T13:00:00.000Z',
    },
    {
      id: 'photo-private-unshared',
      ownerUserId: 'user-me',
      sessionId: null,
      coParticipant: null,
      captureMode: 'solo',
      mediaCategory: 'photobooth_composition',
      layoutId: 'polaroid',
      title: 'Strictly Private',
      caption: '',
      collectionName: 'General',
      isFavorite: false,
      hasEditRecipe: false,
      primaryAsset: { ...baseAsset, id: 'asset-private' },
      thumbnailAssetId: null,
      sourceAssetCount: 0,
      activeShareCount: 0,
      pendingShareCount: 0,
      expiresAt: null,
      createdAt: '2026-11-29T14:00:00.000Z',
      updatedAt: '2026-11-29T14:00:00.000Z',
    },
  ];

  const outgoingShares: PhotoShareView[] = [
    {
      shareId: 'out-1',
      photoId: 'photo-sent-to-maya',
      status: 'active',
      requiresDualConsent: false,
      note: '',
      owner: { userId: 'user-me', username: 'me', displayName: 'Me', avatarUrl: null },
      recipient: { userId: 'user-maya', username: 'maya', displayName: 'Maya', avatarUrl: null },
      coParticipant: null,
      sharedAt: '2026-11-29T13:05:00.000Z',
      revokedAt: null,
      createdAt: '2026-11-29T13:05:00.000Z',
      consents: [],
    },
  ];

  const grid = selectSharedPhotosBetweenUsers({
    otherUserId: 'user-maya',
    sharedWithMe,
    ownedPhotos,
    outgoingShares,
  });

  assert.equal(grid.length, 2);
  assert.equal(grid[0].photoId, 'photo-sent-to-maya');
  assert.equal(grid[0].sharedDirection, 'sent');
  assert.equal(grid[1].photoId, 'photo-from-maya');
  assert.equal(grid[1].sharedDirection, 'received');
  assert.equal(grid[1].assetId, 'thumb-1');
});

/**
 * Shared pure validation, 18+ age verification, username rules, and data sanitization.
 * Used on both server (authoritative enforcement) and client (instant UX feedback).
 */

export const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'api',
  'auth',
  'booth',
  'connections',
  'discover',
  'duetbooth',
  'gallery',
  'help',
  'home',
  'login',
  'me',
  'mod',
  'moderator',
  'onboarding',
  'privacy',
  'profile',
  'register',
  'safety',
  'session',
  'settings',
  'studio',
  'support',
  'system',
]);

export const VALID_BOOTH_MODES = [
  'classic_two_panel',
  'vertical_split',
  'horizontal_split',
  'four_frame_strip',
  'polaroid',
  'collage',
  'minimalist_studio',
  'custom_creative',
] as const;

export type BoothModeId = (typeof VALID_BOOTH_MODES)[number];

export const VALID_CONNECTION_INTENTS = [
  'creative_hangout',
  'make_friends',
  'photo_buddies',
  'shared_hobbies',
] as const;

export type ConnectionIntent = (typeof VALID_CONNECTION_INTENTS)[number];

export const VALID_AVAILABILITY_STATUSES = ['online', 'in_booth', 'away', 'offline'] as const;
export type AvailabilityStatus = (typeof VALID_AVAILABILITY_STATUSES)[number];

export const VALID_PROFILE_VISIBILITIES = [
  'eligible_discovery',
  'connections_only',
  'hidden',
] as const;
export type ProfileVisibility = (typeof VALID_PROFILE_VISIBILITIES)[number];

export const DEFAULT_PROFILE_VISIBILITY: ProfileVisibility = 'eligible_discovery';

export function resolveDefaultProfileVisibility(raw?: unknown): ProfileVisibility {
  if (
    typeof raw === 'string' &&
    VALID_PROFILE_VISIBILITIES.includes(raw as ProfileVisibility)
  ) {
    return raw as ProfileVisibility;
  }
  return DEFAULT_PROFILE_VISIBILITY;
}

export const VALID_ONLINE_STATUS_VISIBILITIES = [
  'everyone_eligible',
  'connections_only',
  'nobody',
] as const;
export type OnlineStatusVisibility = (typeof VALID_ONLINE_STATUS_VISIBILITIES)[number];

export const VALID_INVITE_POLICIES = ['connections_only', 'compatible_matches'] as const;
export type InvitePolicy = (typeof VALID_INVITE_POLICIES)[number];

export const VALID_CAMERA_RESOLUTIONS = ['480p', '720p', '1080p'] as const;
export type CameraResolution = (typeof VALID_CAMERA_RESOLUTIONS)[number];

export const VALID_PHOTO_RETENTION_DAYS = [30, 90, 365] as const;

export const VALID_MESSAGE_REQUEST_POLICIES = ['everyone_eligible', 'connections_only'] as const;
export type MessageRequestPolicy = (typeof VALID_MESSAGE_REQUEST_POLICIES)[number];

export const MIN_INTERESTS = 3;
export const MAX_INTERESTS = 15;

export interface AgeCheckResult {
  valid: boolean;
  eligible18Plus: boolean;
  ageYears: number | null;
  normalizedDob: string | null;
  error?: string;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Authoritative 18+ age evaluation using calendar dates in UTC to avoid timezone drift.
 */
export function evaluateAgeEligibility(
  rawDob: unknown,
  referenceDate: Date = new Date()
): AgeCheckResult {
  if (typeof rawDob !== 'string') {
    return {
      valid: false,
      eligible18Plus: false,
      ageYears: null,
      normalizedDob: null,
      error: 'Date of birth must be provided as YYYY-MM-DD.',
    };
  }

  const trimmed = rawDob.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) {
    return {
      valid: false,
      eligible18Plus: false,
      ageYears: null,
      normalizedDob: null,
      error: 'Enter a valid date of birth in YYYY-MM-DD format.',
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return {
      valid: false,
      eligible18Plus: false,
      ageYears: null,
      normalizedDob: null,
      error: 'That calendar date does not exist.',
    };
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();

  if (
    year > refYear ||
    (year === refYear && month > refMonth) ||
    (year === refYear && month === refMonth && day > refDay)
  ) {
    return {
      valid: false,
      eligible18Plus: false,
      ageYears: null,
      normalizedDob: null,
      error: 'Date of birth cannot be in the future.',
    };
  }

  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }

  if (age > 120) {
    return {
      valid: false,
      eligible18Plus: false,
      ageYears: null,
      normalizedDob: null,
      error: 'Enter a valid date of birth.',
    };
  }

  return {
    valid: true,
    eligible18Plus: age >= 18,
    ageYears: age,
    normalizedDob: trimmed,
    error: age < 18 ? 'This account does not meet the age eligibility requirement.' : undefined,
  };
}

export interface UsernameValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

const USERNAME_RE = /^[a-z0-9_]{3,24}$/;

export function validateUsername(raw: unknown): UsernameValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, normalized: '', error: 'Username is required.' };
  }
  const normalized = raw.trim().toLowerCase().replace(/^@+/, '');
  if (normalized.length < 3 || normalized.length > 24) {
    return {
      valid: false,
      normalized,
      error: 'Username must be between 3 and 24 characters.',
    };
  }
  if (!USERNAME_RE.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Use only lowercase letters, numbers, and underscores.',
    };
  }
  if (normalized.startsWith('_') || normalized.endsWith('_') || normalized.includes('__')) {
    return {
      valid: false,
      normalized,
      error: 'Username cannot start, end, or repeat underscores.',
    };
  }
  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'This username is reserved. Please choose another.',
    };
  }
  return { valid: true, normalized };
}

export function validateDisplayName(raw: unknown): { valid: boolean; value: string; error?: string } {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Display name is required.' };
  }
  const value = raw.trim().replace(/\s+/g, ' ');
  if (value.length < 1 || value.length > 50) {
    return { valid: false, value, error: 'Display name must be 1 to 50 characters.' };
  }
  return { valid: true, value };
}

export function validateBio(raw: unknown): { valid: boolean; value: string; error?: string } {
  if (raw === undefined || raw === null) {
    return { valid: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Bio must be text.' };
  }
  const value = raw.trim();
  if (value.length > 280) {
    return { valid: false, value, error: 'Bio must be 280 characters or fewer.' };
  }
  return { valid: true, value };
}

export function validateAvatarUrl(raw: unknown): { valid: boolean; value: string | null; error?: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: null, error: 'Profile picture URL must be a string.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > 500) {
    return { valid: false, value: null, error: 'Profile picture URL is too long.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        value: null,
        error: 'Profile picture URL must use https://.',
      };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return { valid: false, value: null, error: 'Enter a valid https:// image URL.' };
  }
}

export function validateBoothModes(raw: unknown): {
  valid: boolean;
  value: BoothModeId[];
  error?: string;
} {
  if (raw === undefined || raw === null) {
    return { valid: true, value: [] };
  }
  if (!Array.isArray(raw)) {
    return { valid: false, value: [], error: 'Preferred booth modes must be a list.' };
  }
  const allowed = new Set<string>(VALID_BOOTH_MODES);
  const deduped: BoothModeId[] = [];
  for (const item of raw) {
    if (typeof item !== 'string' || !allowed.has(item)) {
      return { valid: false, value: [], error: `Unsupported booth mode: ${String(item)}.` };
    }
    if (!deduped.includes(item as BoothModeId)) {
      deduped.push(item as BoothModeId);
    }
  }
  if (deduped.length > 4) {
    return { valid: false, value: [], error: 'Choose up to 4 preferred booth modes.' };
  }
  return { valid: true, value: deduped };
}

export interface PrivacyPatchInput {
  profileVisibility?: ProfileVisibility;
  showOnlineStatus?: OnlineStatusVisibility;
  allowSessionInvitesFrom?: InvitePolicy;
  defaultCameraResolution?: CameraResolution;
  defaultMicMuted?: boolean;
  requireSaveApproval?: boolean;
  photoRetentionDays?: number | null;
  showReadReceipts?: boolean;
  showTypingIndicators?: boolean;
  allowMessageRequests?: MessageRequestPolicy;
  messageNotificationsEnabled?: boolean;
  hideMessagePreviews?: boolean;
  showActivityInFeed?: boolean;
  activityNotificationsEnabled?: boolean;
}

export function withOnboardingPrivacyDefaults(
  patch: PrivacyPatchInput
): PrivacyPatchInput & { profileVisibility: ProfileVisibility } {
  return {
    ...patch,
    profileVisibility: resolveDefaultProfileVisibility(patch.profileVisibility),
  };
}

export function validatePrivacyPatch(raw: unknown): {
  valid: boolean;
  patch: PrivacyPatchInput;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, patch: {}, error: 'Invalid privacy preferences payload.' };
  }
  const input = raw as Record<string, unknown>;
  const patch: PrivacyPatchInput = {};

  if ('profileVisibility' in input) {
    if (!VALID_PROFILE_VISIBILITIES.includes(input.profileVisibility as ProfileVisibility)) {
      return { valid: false, patch: {}, error: 'Invalid profile visibility option.' };
    }
    patch.profileVisibility = input.profileVisibility as ProfileVisibility;
  }

  if ('showOnlineStatus' in input) {
    if (!VALID_ONLINE_STATUS_VISIBILITIES.includes(input.showOnlineStatus as OnlineStatusVisibility)) {
      return { valid: false, patch: {}, error: 'Invalid online status visibility option.' };
    }
    patch.showOnlineStatus = input.showOnlineStatus as OnlineStatusVisibility;
  }

  if ('allowSessionInvitesFrom' in input) {
    if (!VALID_INVITE_POLICIES.includes(input.allowSessionInvitesFrom as InvitePolicy)) {
      return { valid: false, patch: {}, error: 'Invalid session invite policy.' };
    }
    patch.allowSessionInvitesFrom = input.allowSessionInvitesFrom as InvitePolicy;
  }

  if ('defaultCameraResolution' in input) {
    if (!VALID_CAMERA_RESOLUTIONS.includes(input.defaultCameraResolution as CameraResolution)) {
      return { valid: false, patch: {}, error: 'Invalid camera resolution preset.' };
    }
    patch.defaultCameraResolution = input.defaultCameraResolution as CameraResolution;
  }

  if ('defaultMicMuted' in input) {
    if (typeof input.defaultMicMuted !== 'boolean') {
      return { valid: false, patch: {}, error: 'defaultMicMuted must be boolean.' };
    }
    patch.defaultMicMuted = input.defaultMicMuted;
  }

  if ('requireSaveApproval' in input) {
    if (typeof input.requireSaveApproval !== 'boolean') {
      return { valid: false, patch: {}, error: 'requireSaveApproval must be boolean.' };
    }
    patch.requireSaveApproval = input.requireSaveApproval;
  }

  if ('photoRetentionDays' in input) {
    const val = input.photoRetentionDays;
    if (
      val !== null &&
      (typeof val !== 'number' || !VALID_PHOTO_RETENTION_DAYS.includes(val as 30 | 90 | 365))
    ) {
      return {
        valid: false,
        patch: {},
        error: 'Photo retention must be null (keep indefinitely), 30, 90, or 365 days.',
      };
    }
    patch.photoRetentionDays = val;
  }

  if ('showReadReceipts' in input) {
    if (typeof input.showReadReceipts !== 'boolean') {
      return { valid: false, patch: {}, error: 'showReadReceipts must be boolean.' };
    }
    patch.showReadReceipts = input.showReadReceipts;
  }

  if ('showTypingIndicators' in input) {
    if (typeof input.showTypingIndicators !== 'boolean') {
      return { valid: false, patch: {}, error: 'showTypingIndicators must be boolean.' };
    }
    patch.showTypingIndicators = input.showTypingIndicators;
  }

  if ('allowMessageRequests' in input) {
    if (!VALID_MESSAGE_REQUEST_POLICIES.includes(input.allowMessageRequests as MessageRequestPolicy)) {
      return { valid: false, patch: {}, error: 'Invalid message request policy.' };
    }
    patch.allowMessageRequests = input.allowMessageRequests as MessageRequestPolicy;
  }

  if ('messageNotificationsEnabled' in input) {
    if (typeof input.messageNotificationsEnabled !== 'boolean') {
      return { valid: false, patch: {}, error: 'messageNotificationsEnabled must be boolean.' };
    }
    patch.messageNotificationsEnabled = input.messageNotificationsEnabled;
  }

  if ('hideMessagePreviews' in input) {
    if (typeof input.hideMessagePreviews !== 'boolean') {
      return { valid: false, patch: {}, error: 'hideMessagePreviews must be boolean.' };
    }
    patch.hideMessagePreviews = input.hideMessagePreviews;
  }

  if ('showActivityInFeed' in input) {
    if (typeof input.showActivityInFeed !== 'boolean') {
      return { valid: false, patch: {}, error: 'showActivityInFeed must be boolean.' };
    }
    patch.showActivityInFeed = input.showActivityInFeed;
  }

  if ('activityNotificationsEnabled' in input) {
    if (typeof input.activityNotificationsEnabled !== 'boolean') {
      return { valid: false, patch: {}, error: 'activityNotificationsEnabled must be boolean.' };
    }
    patch.activityNotificationsEnabled = input.activityNotificationsEnabled;
  }

  return { valid: true, patch };
}

export interface PublicProfileProjection {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  preferredBoothModes: string[];
  connectionIntent: string;
  availabilityStatus: string | null;
  interests: Array<{ id: string; slug: string; label: string; category: string }>;
}

/**
 * Strips all private account attributes (email, DOB, authUid, role, privacy settings)
 * and masks online availability when target's privacy policy hides it.
 */
export function projectPublicProfile(input: {
  profile: {
    username: string;
    displayName: string;
    bio: string;
    avatarUrl: string | null;
    preferredBoothModes: string[];
    connectionIntent: string;
    availabilityStatus: string;
  };
  privacy: {
    showOnlineStatus: string;
  };
  interests: Array<{ id: string; slug: string; label: string; category: string }>;
  viewerIsConnection: boolean;
}): PublicProfileProjection {
  const canSeeOnline =
    input.privacy.showOnlineStatus === 'everyone_eligible' ||
    (input.privacy.showOnlineStatus === 'connections_only' && input.viewerIsConnection);

  return {
    username: input.profile.username,
    displayName: input.profile.displayName,
    bio: input.profile.bio,
    avatarUrl: input.profile.avatarUrl,
    preferredBoothModes: input.profile.preferredBoothModes,
    connectionIntent: input.profile.connectionIntent,
    availabilityStatus: canSeeOnline ? input.profile.availabilityStatus : null,
    interests: input.interests,
  };
}

/**
 * Backward-compatible re-export pointing to the single authoritative
 * UnifiedProfileView renderer shared by ProfilePage and ProfileCustomizePage.
 */
export {
  UnifiedProfileView as ProfileCanvas,
  PROFILE_THEMES,
  type UnifiedProfileViewProps as ProfileCanvasProps,
  type ProfileCanvasIdentity,
  type InteractiveDecorationsConfig,
} from './UnifiedProfileView';

import type { CompatibilityBreakdown, ConnectionRequestStatus, RelationshipState } from '../../lib/discovery';
import type { ResolvedProfileCustomization } from '../../lib/profile-customization';

export interface SocialInterest {
  id: string;
  slug: string;
  label: string;
  category: string;
}

export interface PublicProfileData {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  preferredBoothModes: string[];
  connectionIntent: string;
  availabilityStatus: string | null;
  interests: SocialInterest[];
}

export interface DiscoveryCardData {
  userId: string;
  profile: PublicProfileData;
  compatibility: CompatibilityBreakdown;
  sharedInterests: SocialInterest[];
  relationship: RelationshipState;
  pendingRequestId: string | null;
  connectionId: string | null;
  canInviteToSession: boolean;
  isOnlineNow?: boolean;
  joinedAt?: string;
}

export interface DetailedProfileData extends DiscoveryCardData {
  isSelf: boolean;
  connectionsCount?: number;
  customization?: ResolvedProfileCustomization;
}

export interface ConnectionRequestData {
  id: string;
  direction: 'incoming' | 'outgoing';
  status: ConnectionRequestStatus;
  note: string;
  createdAt: string;
  expiresAt: string;
  otherUserId: string;
  profile: PublicProfileData;
  compatibility: CompatibilityBreakdown;
  sharedInterests: SocialInterest[];
}

export interface EstablishedConnectionData {
  connectionId: string;
  connectedAt: string;
  isFavorite: boolean;
  otherUserId: string;
  profile: PublicProfileData;
  compatibility: CompatibilityBreakdown;
  sharedInterests: SocialInterest[];
  canInviteToSession: boolean;
}

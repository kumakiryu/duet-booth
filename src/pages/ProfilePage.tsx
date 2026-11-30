import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Ban,
  Camera,
  Check,
  Clock,
  Copy,
  Flag,
  Grid3X3,
  Heart,
  Lock,
  MessageCircle,
  Palette,
  Pencil,
  Plus,
  Send,
  Settings,
  Sparkles,
  User,
  UserCheck,
  UserMinus,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { Alert } from '../components/ui/Alert';
import { Textarea } from '../components/ui/Input';
import { useToast } from '../components/ui/Toast';
import { MAX_MESSAGE_REQUEST_LENGTH } from '../lib/messaging';
import { useRouter } from '../router/RouterProvider';
import {
  BOOTH_MODE_LABELS,
  CONNECTION_INTENT_LABELS,
  useAuth,
} from '../auth/AuthProvider';
import type { BoothModeId, ConnectionIntent } from '../lib/validation';
import {
  buildUserProfilePath,
  formatHighlightLabel,
  formatProfileStatCount,
  getProfileInitials,
  selectOwnHighlightPhotos,
  selectSharedPhotosBetweenUsers,
  type ProfileGridPhoto,
} from '../lib/profile-view';
import { invalidateCachedMediaAsset } from '../lib/media-cache';
import {
  fetchCachedQuery,
  getCachedQuery,
  invalidateQueryPrefix,
} from '../lib/query-cache';
import type {
  AuthorizedPhotoDetailView,
  OwnedPhotoListItem,
  PhotoShareView,
  SharedWithMeItem,
} from '../lib/gallery-client';
import type { DetailedProfileData, EstablishedConnectionData } from '../components/social/types';
import {
  BlockUserModal,
  ReportUserModal,
  SendRequestModal,
  formatAvailabilityLabel,
} from '../components/social/ProfileDetailModal';
import { SessionInviteModal } from '../components/session/SessionInviteModal';
import { AuthenticatedMediaImage } from '../components/gallery/AuthenticatedMediaImage';
import { PhotoDetailModal } from '../components/gallery/PhotoDetailModal';
import { SharePhotoModal } from '../components/gallery/SharePhotoModal';
import {
  EditProfileModal,
  type EditProfileInitialTab,
} from '../components/profile/EditProfileModal';
import { AddHighlightModal } from '../components/profile/AddHighlightModal';
import { ProfileCanvas } from '../components/profile/ProfileCanvas';
import {
  DEFAULT_BANNER_CROP,
  DEFAULT_INTRO_ACCENT_ID,
  DEFAULT_INTRO_STYLE_ID,
  DEFAULT_LAYOUT_ID,
  DEFAULT_THEME_ID,
  createDefaultProfileWidgets,
  type ResolvedProfileCustomization,
} from '../lib/profile-customization';

export interface ProfilePageProps {
  targetUsername?: string;
}

type OwnProfileTab = 'strips' | 'favorites' | 'about';
type OtherProfileTab = 'shared' | 'about';

export function ProfilePage({ targetUsername }: ProfilePageProps) {
  const { navigate, goBack } = useRouter();
  const { pushToast } = useToast();
  const { firebaseUser, accountBundle, apiFetch } = useAuth();
  const uid = firebaseUser?.uid ?? null;

  const ownUsername = accountBundle?.profile?.username ?? '';
  const normalizedTarget = (targetUsername ?? '').trim().toLowerCase().replace(/^@+/, '');
  const isOwnProfile = !normalizedTarget || normalizedTarget === ownUsername.toLowerCase();

  const initialOwnPhotos = getCachedQuery<{ items: OwnedPhotoListItem[] }>(uid, '/api/photos?limit=36');
  const initialOwnConns = getCachedQuery<{ connections?: EstablishedConnectionData[]; totalCount?: number }>(
    uid,
    '/api/connections'
  );
  const initialOwnCustomization = getCachedQuery<{ customization: ResolvedProfileCustomization }>(
    uid,
    '/api/me/profile-customization'
  );
  const initialOtherProfile = !isOwnProfile && normalizedTarget
    ? getCachedQuery<DetailedProfileData>(uid, `/api/profiles/${encodeURIComponent(normalizedTarget)}`)
    : null;

  // Edit profile & highlight modals (own profile)
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editModalTab, setEditModalTab] = useState<EditProfileInitialTab>('details');
  const [highlightModalOpen, setHighlightModalOpen] = useState(false);

  // Own profile data
  const [ownTab, setOwnTab] = useState<OwnProfileTab>('strips');
  const [ownedPhotos, setOwnedPhotos] = useState<OwnedPhotoListItem[]>(
    () => initialOwnPhotos?.items ?? []
  );
  const [ownPhotosLoading, setOwnPhotosLoading] = useState(() => isOwnProfile && !initialOwnPhotos);
  const [ownConnectionsCount, setOwnConnectionsCount] = useState<number>(
    () => initialOwnConns?.totalCount ?? initialOwnConns?.connections?.length ?? 0
  );
  const [ownCustomization, setOwnCustomization] = useState<ResolvedProfileCustomization | null>(
    () => initialOwnCustomization?.customization ?? null
  );

  // Other user profile data
  const [otherTab, setOtherTab] = useState<OtherProfileTab>('shared');
  const [otherProfile, setOtherProfile] = useState<DetailedProfileData | null>(
    () => initialOtherProfile ?? null
  );
  const [otherLoading, setOtherLoading] = useState(() => !isOwnProfile && !initialOtherProfile);
  const [otherError, setOtherError] = useState('');
  const [sharedGridPhotos, setSharedGridPhotos] = useState<ProfileGridPhoto[]>([]);
  const [sharedPhotosLoading, setSharedPhotosLoading] = useState(false);
  const otherRequestSeqRef = useRef(0);

  // Photo lightbox & share modals
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [shareModalPhoto, setShareModalPhoto] = useState<AuthorizedPhotoDetailView | null>(null);
  const [photoRefreshSignal, setPhotoRefreshSignal] = useState(0);

  // Social action modals for other user profile
  const [connectOpen, setConnectOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  const [socialBusy, setSocialBusy] = useState<string | null>(null);
  const [messageRequestOpen, setMessageRequestOpen] = useState(false);
  const [messageRequestText, setMessageRequestText] = useState('');
  const [messageRequestError, setMessageRequestError] = useState('');

  const openEditModal = (tab: EditProfileInitialTab = 'details') => {
    setEditModalTab(tab);
    setEditModalOpen(true);
  };

  // Load own profile photos + connections count + customization in parallel with SWR cache
  const loadOwnProfileData = useCallback(
    async (force = false) => {
      const photosKey = '/api/photos?limit=36';
      const connsKey = '/api/connections';
      const customKey = '/api/me/profile-customization';

      const cachedPhotos = force
        ? null
        : getCachedQuery<{ items: OwnedPhotoListItem[] }>(uid, photosKey);
      const cachedConns = force
        ? null
        : getCachedQuery<{ connections?: EstablishedConnectionData[]; totalCount?: number }>(
            uid,
            connsKey
          );
      const cachedCustom = force
        ? null
        : getCachedQuery<{ customization: ResolvedProfileCustomization }>(uid, customKey);

      if (cachedPhotos) {
        setOwnedPhotos(cachedPhotos.items ?? []);
        setOwnPhotosLoading(false);
      } else {
        setOwnPhotosLoading(true);
      }
      if (cachedConns) {
        setOwnConnectionsCount(cachedConns.totalCount ?? cachedConns.connections?.length ?? 0);
      }
      if (cachedCustom?.customization) {
        setOwnCustomization(cachedCustom.customization);
      }

      try {
        const [photosRes, connsRes, customRes] = await Promise.all([
          fetchCachedQuery<{ items: OwnedPhotoListItem[] }>(
            uid,
            photosKey,
            () => apiFetch<{ items: OwnedPhotoListItem[] }>(photosKey),
            { force }
          ).catch(() => ({
            items: cachedPhotos?.items ?? ([] as OwnedPhotoListItem[]),
          })),
          fetchCachedQuery<{ connections?: EstablishedConnectionData[]; totalCount?: number }>(
            uid,
            connsKey,
            () =>
              apiFetch<{ connections?: EstablishedConnectionData[]; totalCount?: number }>(connsKey),
            { force }
          ).catch(() => ({
            connections: cachedConns?.connections ?? ([] as EstablishedConnectionData[]),
            totalCount: cachedConns?.totalCount ?? 0,
          })),
          fetchCachedQuery<{ customization: ResolvedProfileCustomization }>(
            uid,
            customKey,
            () => apiFetch<{ customization: ResolvedProfileCustomization }>(customKey),
            { force }
          ).catch(() => (cachedCustom ? cachedCustom : null)),
        ]);
        setOwnedPhotos(photosRes.items ?? []);
        setOwnConnectionsCount(connsRes.totalCount ?? connsRes.connections?.length ?? 0);
        if (customRes?.customization) {
          setOwnCustomization(customRes.customization);
        }
      } finally {
        setOwnPhotosLoading(false);
      }
    },
    [apiFetch, uid]
  );

  // Load another user's public profile + mutually shared photos in parallel with SWR cache
  const loadOtherProfileData = useCallback(
    async (handle: string, force = false) => {
      const normalized = handle.trim().toLowerCase();
      const profileKey = `/api/profiles/${encodeURIComponent(normalized)}`;
      const sharesKey = '/api/photo-shares';
      const ownPhotosKey = '/api/photos?limit=50';
      const seq = ++otherRequestSeqRef.current;

      const cachedDetail = force ? null : getCachedQuery<DetailedProfileData>(uid, profileKey);
      const cachedShares = force
        ? null
        : getCachedQuery<{ sharedWithMe: SharedWithMeItem[]; outgoingShares: PhotoShareView[] }>(
            uid,
            sharesKey
          );
      const cachedOwnPhotos = force
        ? null
        : getCachedQuery<{ items: OwnedPhotoListItem[] }>(uid, ownPhotosKey) ??
          getCachedQuery<{ items: OwnedPhotoListItem[] }>(uid, '/api/photos?limit=36');

      if (cachedDetail) {
        setOtherProfile(cachedDetail);
        setOtherLoading(false);
        if (cachedDetail.profile.displayName) {
          document.title = `${cachedDetail.profile.displayName} (@${cachedDetail.profile.username}) — DuetBooth`;
        }
        if (cachedShares && cachedOwnPhotos) {
          setSharedGridPhotos(
            selectSharedPhotosBetweenUsers({
              otherUserId: cachedDetail.userId,
              sharedWithMe: cachedShares.sharedWithMe ?? [],
              ownedPhotos: cachedOwnPhotos.items ?? [],
              outgoingShares: cachedShares.outgoingShares ?? [],
            })
          );
          setSharedPhotosLoading(false);
        } else {
          setSharedPhotosLoading(true);
        }
      } else {
        setOtherProfile(null);
        setSharedGridPhotos([]);
        setOtherLoading(true);
        setSharedPhotosLoading(true);
      }
      setOtherError('');

      try {
        const [detail, sharesRes, ownRes] = await Promise.all([
          fetchCachedQuery<DetailedProfileData>(
            uid,
            profileKey,
            () => apiFetch<DetailedProfileData>(profileKey),
            { force }
          ),
          fetchCachedQuery<{
            sharedWithMe: SharedWithMeItem[];
            outgoingShares: PhotoShareView[];
          }>(
            uid,
            sharesKey,
            () =>
              apiFetch<{
                sharedWithMe: SharedWithMeItem[];
                outgoingShares: PhotoShareView[];
              }>(sharesKey),
            { force }
          ).catch(() => ({
            sharedWithMe: [] as SharedWithMeItem[],
            outgoingShares: [] as PhotoShareView[],
          })),
          fetchCachedQuery<{ items: OwnedPhotoListItem[] }>(
            uid,
            ownPhotosKey,
            () => apiFetch<{ items: OwnedPhotoListItem[] }>(ownPhotosKey),
            { force }
          ).catch(() => ({
            items: [] as OwnedPhotoListItem[],
          })),
        ]);
        if (seq !== otherRequestSeqRef.current) return;

        setOtherProfile(detail);
        if (detail.profile.displayName) {
          document.title = `${detail.profile.displayName} (@${detail.profile.username}) — DuetBooth`;
        }

        const mutual = selectSharedPhotosBetweenUsers({
          otherUserId: detail.userId,
          sharedWithMe: sharesRes.sharedWithMe ?? [],
          ownedPhotos: ownRes.items ?? [],
          outgoingShares: sharesRes.outgoingShares ?? [],
        });
        setSharedGridPhotos(mutual);
      } catch (err) {
        if (seq !== otherRequestSeqRef.current) return;
        if (!cachedDetail) {
          setOtherProfile(null);
          setSharedGridPhotos([]);
          setOtherError(err instanceof Error ? err.message : 'Unable to load this profile.');
        }
      } finally {
        if (seq === otherRequestSeqRef.current) {
          setOtherLoading(false);
          setSharedPhotosLoading(false);
        }
      }
    },
    [apiFetch, uid]
  );

  useEffect(() => {
    if (isOwnProfile) {
      setOtherProfile(null);
      setOtherError('');
      void loadOwnProfileData();
    } else if (normalizedTarget) {
      setOtherTab('shared');
      void loadOtherProfileData(normalizedTarget);
    }
  }, [isOwnProfile, normalizedTarget, loadOwnProfileData, loadOtherProfileData]);

  const ownHighlights: ProfileGridPhoto[] = useMemo(
    () => selectOwnHighlightPhotos(ownedPhotos, 12),
    [ownedPhotos]
  );

  const ownGridPhotos: ProfileGridPhoto[] = useMemo(() => {
    const source = ownTab === 'favorites' ? ownedPhotos.filter((p) => p.isFavorite) : ownedPhotos;
    return source.map((photo) => ({
      photoId: photo.id,
      assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
      title: photo.title,
      caption: photo.caption,
      layoutId: photo.layoutId,
      captureMode: photo.captureMode,
      isFavorite: photo.isFavorite,
      createdAt: photo.createdAt,
      moderationStatus: photo.moderationStatus,
    }));
  }, [ownedPhotos, ownTab]);

  const handleCopyProfileLink = async (handle: string) => {
    const shareUrl = `${window.location.origin}${buildUserProfilePath(handle)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast({
        tone: 'success',
        title: 'Profile link copied',
        description: `Copied @${handle}'s DuetBooth profile link.`,
      });
    } catch {
      pushToast({
        tone: 'info',
        title: `@${handle}`,
        description: shareUrl,
      });
    }
  };

  const invalidateSocialCaches = () => {
    invalidateQueryPrefix('/api/profiles/');
    invalidateQueryPrefix('/api/connections');
    invalidateQueryPrefix('/api/connection-requests');
    invalidateQueryPrefix('/api/discover');
  };

  const handleRequestAction = async (action: 'accept' | 'decline' | 'cancel') => {
    if (!otherProfile?.pendingRequestId) return;
    setSocialBusy(action);
    try {
      await apiFetch(
        `/api/connection-requests/${encodeURIComponent(otherProfile.pendingRequestId)}/respond`,
        {
          method: 'POST',
          body: JSON.stringify({ action }),
        }
      );
      invalidateSocialCaches();
      pushToast({
        tone: action === 'accept' ? 'success' : 'info',
        title:
          action === 'accept'
            ? `Connected with ${otherProfile.profile.displayName}`
            : action === 'cancel'
              ? 'Request canceled'
              : 'Request declined',
      });
      await loadOtherProfileData(otherProfile.profile.username, true);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Unable to update request.',
      });
    } finally {
      setSocialBusy(null);
    }
  };

  const handleConfirmRemoveConnection = async () => {
    if (!otherProfile?.connectionId) return;
    setSocialBusy('remove');
    try {
      await apiFetch(`/api/connections/${encodeURIComponent(otherProfile.connectionId)}`, {
        method: 'DELETE',
      });
      invalidateSocialCaches();
      setRemoveConfirmOpen(false);
      pushToast({
        tone: 'info',
        title: `Removed ${otherProfile.profile.displayName}`,
        description: 'You are no longer connected.',
      });
      await loadOtherProfileData(otherProfile.profile.username, true);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not remove connection',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSocialBusy(null);
    }
  };

  const handlePhotoUpdated = (updated: AuthorizedPhotoDetailView) => {
    invalidateQueryPrefix('/api/photos');
    invalidateQueryPrefix('/api/photo-shares');
    setOwnedPhotos((prev) =>
      prev.map((item) =>
        item.id === updated.id
          ? {
              ...item,
              title: updated.title,
              caption: updated.caption,
              collectionName: updated.collectionName,
              isFavorite: updated.isFavorite,
            }
          : item
      )
    );
    setPhotoRefreshSignal((v) => v + 1);
  };

  const handleHighlightAdded = (created: AuthorizedPhotoDetailView) => {
    invalidateQueryPrefix('/api/photos');
    setOwnedPhotos((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    setPhotoRefreshSignal((v) => v + 1);
  };

  const handlePhotoDeleted = (deletedId: string) => {
    invalidateQueryPrefix('/api/photos');
    invalidateQueryPrefix('/api/photo-shares');
    const removed = ownedPhotos.find((item) => item.id === deletedId);
    if (removed) {
      if (removed.thumbnailAssetId) invalidateCachedMediaAsset(removed.thumbnailAssetId);
      invalidateCachedMediaAsset(removed.primaryAsset.id);
    }
    setOwnedPhotos((prev) => prev.filter((item) => item.id !== deletedId));
    setSharedGridPhotos((prev) => prev.filter((item) => item.photoId !== deletedId));
    setActivePhotoId(null);
  };

  // --- LOADING / ERROR STATES FOR OTHER PROFILES ---
  if (!isOwnProfile && otherLoading && !otherProfile) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 w-28 rounded-lg bg-subtle" />
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-10">
          <div className="w-24 h-24 sm:w-36 sm:h-36 rounded-full bg-subtle shrink-0" />
          <div className="flex-1 space-y-3 w-full">
            <div className="h-6 w-48 rounded bg-subtle" />
            <div className="h-4 w-72 rounded bg-subtle" />
            <div className="h-4 w-64 rounded bg-subtle" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-4 border-t border-hairline">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="aspect-square rounded-xl bg-subtle" />
          ))}
        </div>
      </div>
    );
  }

  if (!isOwnProfile && (otherError || !otherProfile)) {
    return (
      <div className="max-w-2xl mx-auto space-y-5 py-6">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <EmptyState
          icon={<User className="w-5 h-5" aria-hidden="true" />}
          title="Profile unavailable"
          description={
            otherError ||
            'This profile may be hidden, restricted to connections, or no longer available.'
          }
          action={
            <Button variant="primary" onClick={() => navigate('/discover')}>
              Explore Discover
            </Button>
          }
        />
      </div>
    );
  }

  // --- UNIFIED PROFILE DATA FOR INSTAGRAM-STYLE VIEW ---
  const activeProfile = isOwnProfile
    ? {
        displayName: accountBundle?.profile?.displayName ?? 'Member',
        username: accountBundle?.profile?.username ?? '',
        bio: accountBundle?.profile?.bio ?? '',
        avatarUrl: accountBundle?.profile?.avatarUrl ?? null,
        connectionIntent: accountBundle?.profile?.connectionIntent ?? 'creative_hangout',
        availabilityStatus: accountBundle?.profile?.availabilityStatus ?? null,
        preferredBoothModes: accountBundle?.profile?.preferredBoothModes ?? [],
        interests: accountBundle?.interests ?? [],
      }
    : {
        displayName: otherProfile!.profile.displayName,
        username: otherProfile!.profile.username,
        bio: otherProfile!.profile.bio,
        avatarUrl: otherProfile!.profile.avatarUrl,
        connectionIntent: otherProfile!.profile.connectionIntent,
        availabilityStatus: otherProfile!.profile.availabilityStatus,
        preferredBoothModes: otherProfile!.profile.preferredBoothModes,
        interests: otherProfile!.profile.interests,
      };

  const initials = getProfileInitials(activeProfile.displayName, 'DB');
  const availabilityLabel = formatAvailabilityLabel(activeProfile.availabilityStatus);
  const intentLabel =
    CONNECTION_INTENT_LABELS[activeProfile.connectionIntent as ConnectionIntent] ??
    activeProfile.connectionIntent;
  const sharedInterestIdSet = new Set(
    !isOwnProfile && otherProfile ? otherProfile.compatibility.sharedInterestIds : []
  );

  const displayedGridPhotos = isOwnProfile ? ownGridPhotos : sharedGridPhotos;
  const gridLoading = isOwnProfile ? ownPhotosLoading : sharedPhotosLoading;

  const fallbackCustomization: ResolvedProfileCustomization = {
    themeId: DEFAULT_THEME_ID,
    layoutId: DEFAULT_LAYOUT_ID,
    introStyle: DEFAULT_INTRO_STYLE_ID,
    introAccent: DEFAULT_INTRO_ACCENT_ID,
    bannerType: 'none',
    bannerPresetId: null,
    bannerAssetId: null,
    bannerCrop: { ...DEFAULT_BANNER_CROP },
    showBadges: true,
    widgets: createDefaultProfileWidgets().filter((w) => w.enabled),
    featuredPhotos: [],
    featuredAlbums: [],
    favoriteMemories: [],
    decorations: [],
    badges: [],
    stats: {
      stripsCount: ownedPhotos.length,
      albumsCount: 0,
      connectionsCount: isOwnProfile ? ownConnectionsCount : (otherProfile?.connectionsCount ?? 0),
      interestsCount: activeProfile.interests.length,
    },
    updatedAt: null,
  };

  const activeCustomization: ResolvedProfileCustomization = isOwnProfile
    ? ownCustomization
      ? {
          ...ownCustomization,
          widgets: ownCustomization.widgets.filter((w) => w.enabled),
        }
      : fallbackCustomization
    : otherProfile?.customization ?? fallbackCustomization;

  const headerActionsNode = isOwnProfile ? (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="primary"
        icon={<Palette className="w-3.5 h-3.5" />}
        onClick={() => navigate('/settings/profile/customize')}
      >
        Customize
      </Button>
      <Button
        size="sm"
        variant="secondary"
        icon={<Pencil className="w-3.5 h-3.5" />}
        onClick={() => openEditModal('details')}
      >
        Edit Profile
      </Button>
      <Button
        size="sm"
        variant="ghost"
        icon={<Copy className="w-3.5 h-3.5" />}
        onClick={() => void handleCopyProfileLink(activeProfile.username)}
      >
        Share Link
      </Button>
      <button
        type="button"
        aria-label="Privacy settings"
        onClick={() => navigate('/settings/privacy')}
        className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-hairline bg-surface text-muted hover:text-ink hover:border-hairline-strong transition-colors cursor-pointer"
      >
        <Settings className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  ) : otherProfile ? (
    <div className="flex flex-wrap items-center gap-2">
      {otherProfile.relationship === 'none' ? (
        <Button
          size="sm"
          variant="primary"
          icon={<UserPlus className="w-3.5 h-3.5" />}
          onClick={() => setConnectOpen(true)}
        >
          Connect
        </Button>
      ) : null}

      {otherProfile.relationship === 'pending_outgoing' ? (
        <Button
          size="sm"
          variant="secondary"
          loading={socialBusy === 'cancel'}
          icon={<Clock className="w-3.5 h-3.5" />}
          onClick={() => void handleRequestAction('cancel')}
        >
          Cancel Request
        </Button>
      ) : null}

      {otherProfile.relationship === 'pending_incoming' ? (
        <>
          <Button
            size="sm"
            variant="primary"
            loading={socialBusy === 'accept'}
            icon={<Check className="w-3.5 h-3.5" />}
            onClick={() => void handleRequestAction('accept')}
          >
            Accept Request
          </Button>
          <Button
            size="sm"
            variant="secondary"
            loading={socialBusy === 'decline'}
            icon={<X className="w-3.5 h-3.5" />}
            onClick={() => void handleRequestAction('decline')}
          >
            Decline
          </Button>
        </>
      ) : null}

      {otherProfile.relationship === 'connected' ? (
        <>
          <Button
            size="sm"
            variant="primary"
            loading={socialBusy === 'message'}
            icon={<MessageCircle className="w-3.5 h-3.5" />}
            onClick={async () => {
              setSocialBusy('message');
              try {
                const res = await apiFetch<{ conversation: { id: string } }>(
                  '/api/messages/conversations',
                  {
                    method: 'POST',
                    body: JSON.stringify({ targetUserId: otherProfile.userId }),
                  }
                );
                navigate(`/messages/${res.conversation.id}`);
              } catch (err) {
                pushToast({
                  tone: 'error',
                  title: 'Could not open conversation',
                  description: err instanceof Error ? err.message : 'Please try again.',
                });
              } finally {
                setSocialBusy(null);
              }
            }}
          >
            Message
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Video className="w-3.5 h-3.5" />}
            onClick={() => setInviteOpen(true)}
          >
            Start Session
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<UserCheck className="w-3.5 h-3.5" />}
            onClick={() => setRemoveConfirmOpen(true)}
          >
            Connected
          </Button>
        </>
      ) : (
        <>
          <Button
            size="sm"
            variant="secondary"
            icon={<MessageCircle className="w-3.5 h-3.5" />}
            onClick={() => {
              setMessageRequestText('');
              setMessageRequestError('');
              setMessageRequestOpen(true);
            }}
          >
            Message
          </Button>
          {otherProfile.canInviteToSession ? (
            <Button
              size="sm"
              variant="secondary"
              icon={<Video className="w-3.5 h-3.5" />}
              onClick={() => setInviteOpen(true)}
            >
              Invite to Booth
            </Button>
          ) : null}
        </>
      )}
    </div>
  ) : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {/* Slim Top Navigation Bar when viewing another person's profile */}
      {!isOwnProfile && otherProfile ? (
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-hairline">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1.5 min-h-10 px-2 -ml-2 rounded-lg text-sm font-medium text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <span className="font-mono text-xs text-muted truncate">
            @{otherProfile.profile.username}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={`Report ${otherProfile.profile.displayName}`}
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1 min-h-9 px-2.5 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Report</span>
            </button>
            <button
              type="button"
              aria-label={`Block ${otherProfile.profile.displayName}`}
              onClick={() => setBlockOpen(true)}
              className="inline-flex items-center gap-1 min-h-9 px-2.5 rounded-lg text-xs font-medium text-muted hover:text-danger hover:bg-subtle transition-colors cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Block</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Unified Phase 12 ProfileCanvas + Instagram Profile Layout */}
      <ProfileCanvas
        profile={activeProfile}
        customization={{
          ...activeCustomization,
          stats: {
            ...activeCustomization.stats,
            stripsCount: isOwnProfile
              ? Math.max(activeCustomization.stats.stripsCount, ownedPhotos.length)
              : activeCustomization.stats.stripsCount,
            connectionsCount: isOwnProfile
              ? Math.max(activeCustomization.stats.connectionsCount, ownConnectionsCount)
              : (otherProfile?.connectionsCount ?? activeCustomization.stats.connectionsCount),
            interestsCount: activeProfile.interests.length,
          },
        }}
        isOwnProfile={isOwnProfile}
        sharedInterests={!isOwnProfile && otherProfile ? otherProfile.sharedInterests : []}
        compatibilityScore={
          !isOwnProfile && otherProfile ? otherProfile.compatibility.score : null
        }
        profileVisibilityLabel={
          isOwnProfile && accountBundle?.privacy.profileVisibility
            ? accountBundle.privacy.profileVisibility
            : null
        }
        headerActions={headerActionsNode}
        onAvatarClick={isOwnProfile ? () => openEditModal('details') : undefined}
        onStatClick={(stat) => {
          if (stat === 'strips') {
            if (isOwnProfile) setOwnTab('strips');
            else setOtherTab('shared');
          } else if (stat === 'connections') {
            if (isOwnProfile) navigate('/connections');
          } else if (stat === 'sparks') {
            if (isOwnProfile) setOwnTab('about');
            else setOtherTab('about');
          }
        }}
        onOpenPhoto={(photoId) => setActivePhotoId(photoId)}
        onOpenAlbum={isOwnProfile ? () => navigate('/gallery') : undefined}
        highlightsSlot={
          isOwnProfile || sharedGridPhotos.length > 0 ? (
            <section aria-label="Photo highlights" className="pt-1">
              <div className="flex items-start gap-4 overflow-x-auto pb-1 -mx-1 px-1">
                {(isOwnProfile ? ownHighlights : sharedGridPhotos.slice(0, 8)).map((item) => (
                  <button
                    key={`hl-${item.photoId}`}
                    type="button"
                    onClick={() => setActivePhotoId(item.photoId)}
                    aria-label={`Open highlight ${formatHighlightLabel(item.title)}`}
                    className="group shrink-0 w-[74px] sm:w-[82px] flex flex-col items-center gap-1.5 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-xl"
                  >
                    <div className="w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] rounded-full p-[2.5px] ring-2 ring-hairline-strong group-hover:ring-shutter transition-colors overflow-hidden bg-subtle">
                      <AuthenticatedMediaImage
                        assetId={item.assetId}
                        alt={item.title || 'Highlight'}
                        priority
                        className="w-full h-full rounded-full object-cover transition-transform duration-200 group-hover:scale-105"
                        containerClassName="w-full h-full rounded-full"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-ink-secondary truncate w-full">
                      {formatHighlightLabel(item.title)}
                    </span>
                  </button>
                ))}

                {isOwnProfile ? (
                  <button
                    type="button"
                    onClick={() => setHighlightModalOpen(true)}
                    aria-label="Add photo highlight"
                    className="group shrink-0 w-[74px] sm:w-[82px] flex flex-col items-center gap-1.5 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-xl"
                  >
                    <div className="w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] rounded-full bg-surface border border-dashed border-hairline-strong group-hover:border-ink flex items-center justify-center text-muted group-hover:text-ink transition-colors">
                      <Plus className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-medium text-muted group-hover:text-ink transition-colors">
                      New
                    </span>
                  </button>
                ) : null}
              </div>
            </section>
          ) : null
        }
        gallerySlot={
          <div className="space-y-5">
            {/* Instagram-Style Hairline Tab Bar */}
            <div className="border-t border-hairline">
              {isOwnProfile ? (
                <div
                  role="tablist"
                  aria-label="Profile sections"
                  className="flex items-center justify-center gap-8 sm:gap-12"
                >
                  {(
                    [
                      { id: 'strips', label: 'Strips', icon: Grid3X3 },
                      { id: 'favorites', label: 'Favorites', icon: Heart },
                      { id: 'about', label: 'About', icon: User },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => {
                    const active = ownTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setOwnTab(id)}
                        className={[
                          'inline-flex items-center gap-2 py-3 text-xs font-semibold tracking-wide border-t-2 -mt-px transition-colors cursor-pointer whitespace-nowrap',
                          active
                            ? 'border-ink text-ink'
                            : 'border-transparent text-muted hover:text-ink',
                        ].join(' ')}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div
                  role="tablist"
                  aria-label="Member profile sections"
                  className="flex items-center justify-center gap-10"
                >
                  {(
                    [
                      {
                        id: 'shared',
                        label: `Shared Strips (${sharedGridPhotos.length})`,
                        icon: Grid3X3,
                      },
                      { id: 'about', label: 'About', icon: User },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => {
                    const active = otherTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setOtherTab(id)}
                        className={[
                          'inline-flex items-center gap-2 py-3 text-xs font-semibold tracking-wide border-t-2 -mt-px transition-colors cursor-pointer whitespace-nowrap',
                          active
                            ? 'border-ink text-ink'
                            : 'border-transparent text-muted hover:text-ink',
                        ].join(' ')}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tab Content Area */}
            {(isOwnProfile && ownTab !== 'about') || (!isOwnProfile && otherTab === 'shared') ? (
              gridLoading ? (
                <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="aspect-square rounded-lg sm:rounded-xl bg-subtle animate-pulse"
                    />
                  ))}
                </div>
              ) : displayedGridPhotos.length === 0 ? (
                <EmptyState
                  icon={
                    isOwnProfile && ownTab === 'favorites' ? (
                      <Heart className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Camera className="w-5 h-5" aria-hidden="true" />
                    )
                  }
                  title={
                    isOwnProfile
                      ? ownTab === 'favorites'
                        ? 'No favorite strips yet'
                        : 'Your private photobooth grid is ready'
                      : 'No shared strips together yet'
                  }
                  description={
                    isOwnProfile
                      ? ownTab === 'favorites'
                        ? 'Tap any saved photo strip and mark it as a favorite to pin it here.'
                        : 'Every strip you save in Solo Booth or Dual Sessions appears here privately—only visible to you unless you share it.'
                      : `DuetBooth galleries stay private by default. Once you and ${activeProfile.displayName} capture and share strips together, they will appear right here.`
                  }
                  action={
                    isOwnProfile ? (
                      <Button variant="primary" onClick={() => navigate('/booth/setup')}>
                        Open Photobooth
                      </Button>
                    ) : otherProfile?.relationship === 'connected' ||
                      otherProfile?.canInviteToSession ? (
                      <Button
                        variant="primary"
                        icon={<Video className="w-4 h-4" />}
                        onClick={() => setInviteOpen(true)}
                      >
                        Start Photobooth Session
                      </Button>
                    ) : otherProfile?.relationship === 'none' ? (
                      <Button
                        variant="primary"
                        icon={<UserPlus className="w-4 h-4" />}
                        onClick={() => setConnectOpen(true)}
                      >
                        Connect with {activeProfile.displayName}
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                  {displayedGridPhotos.map((item, idx) => (
                    <button
                      key={item.photoId}
                      type="button"
                      onClick={() => setActivePhotoId(item.photoId)}
                      aria-label={`Open ${item.title || 'photo strip'}`}
                      className="group relative aspect-square rounded-lg sm:rounded-xl overflow-hidden bg-subtle border border-hairline cursor-pointer focus-visible:ring-2 focus-visible:ring-cobalt"
                    >
                      <AuthenticatedMediaImage
                        assetId={item.assetId}
                        alt={item.title || 'DuetBooth strip'}
                        priority={idx < 6}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-end justify-between gap-2 text-white">
                        <span className="text-xs font-medium truncate">
                          {item.title || (item.captureMode === 'dual' ? 'Dual Strip' : 'Solo Strip')}
                        </span>
                        {item.isFavorite ? (
                          <Heart
                            className="w-3.5 h-3.5 shrink-0 fill-current text-shutter"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : (
              /* About Tab (Clean Editorial Breakdown inside the themed canvas) */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Surface padding="md" className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-ink">
                      Interests &amp; Sparks
                    </h2>
                    {isOwnProfile ? (
                      <button
                        type="button"
                        onClick={() => openEditModal('interests')}
                        className="text-xs font-medium text-shutter hover:underline cursor-pointer"
                      >
                        Edit Sparks
                      </button>
                    ) : null}
                  </div>

                  {activeProfile.interests.length === 0 ? (
                    <p className="text-sm text-muted">No interests selected yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {activeProfile.interests.map((interest) => {
                        const isShared = sharedInterestIdSet.has(interest.id);
                        return (
                          <span
                            key={interest.id}
                            className={[
                              'px-2.5 py-1 rounded-lg text-xs border',
                              isShared
                                ? 'bg-subtle border-shutter text-ink font-medium'
                                : 'bg-canvas border-hairline text-ink-secondary',
                            ].join(' ')}
                          >
                            {interest.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </Surface>

                <Surface padding="md" className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-ink">
                      Favorite Booth Styles
                    </h2>
                    {isOwnProfile ? (
                      <button
                        type="button"
                        onClick={() => openEditModal('details')}
                        className="text-xs font-medium text-shutter hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    ) : null}
                  </div>

                  {activeProfile.preferredBoothModes.length === 0 ? (
                    <p className="text-sm text-muted">No booth styles chosen yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {activeProfile.preferredBoothModes.map((mode) => (
                        <span
                          key={mode}
                          className="px-2.5 py-1 rounded-lg text-xs border border-hairline bg-canvas text-ink-secondary"
                        >
                          {BOOTH_MODE_LABELS[mode as BoothModeId] ?? mode}
                        </span>
                      ))}
                    </div>
                  )}

                  {isOwnProfile ? (
                    <div className="pt-3 border-t border-hairline flex items-start gap-2.5 text-xs text-muted">
                      <Lock className="w-4 h-4 text-consent shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="leading-relaxed">
                        Your email ({accountBundle?.account.email ?? 'private'}), birthday, blocked
                        list, and unshared strips are strictly private and never shown to other
                        members.
                      </p>
                    </div>
                  ) : otherProfile && otherProfile.compatibility.reasons.length > 0 ? (
                    <div className="pt-3 border-t border-hairline space-y-1.5">
                      <p className="text-xs font-medium text-ink">Why you match</p>
                      <p className="text-xs text-muted leading-relaxed">
                        {otherProfile.compatibility.reasons.join(' · ')}
                      </p>
                    </div>
                  ) : null}
                </Surface>
              </div>
            )}
          </div>
        }
      />

      {/* Own Profile Edit & Highlight Modals */}
      {isOwnProfile ? (
        <>
          <EditProfileModal
            open={editModalOpen}
            initialTab={editModalTab}
            onClose={() => setEditModalOpen(false)}
          />
          <AddHighlightModal
            open={highlightModalOpen}
            ownedPhotos={ownedPhotos}
            onClose={() => setHighlightModalOpen(false)}
            onHighlightAdded={handleHighlightAdded}
            onHighlightUpdated={handlePhotoUpdated}
          />
        </>
      ) : null}

      {/* Photo Lightbox & Share Modals */}
      <PhotoDetailModal
        photoId={activePhotoId}
        onClose={() => setActivePhotoId(null)}
        onPhotoUpdated={handlePhotoUpdated}
        onPhotoDeleted={handlePhotoDeleted}
        onOpenShareModal={(photo) => setShareModalPhoto(photo)}
        refreshSignal={photoRefreshSignal}
      />

      <SharePhotoModal
        open={Boolean(shareModalPhoto)}
        photo={shareModalPhoto}
        onClose={() => setShareModalPhoto(null)}
        onShared={() => {
          invalidateQueryPrefix('/api/photos');
          invalidateQueryPrefix('/api/photo-shares');
          setShareModalPhoto(null);
          setPhotoRefreshSignal((v) => v + 1);
          if (isOwnProfile) {
            void loadOwnProfileData(true);
          } else if (otherProfile) {
            void loadOtherProfileData(otherProfile.profile.username, true);
          }
        }}
      />

      {/* Other User Social Modals */}
      {!isOwnProfile && otherProfile ? (
        <>
          <SendRequestModal
            open={connectOpen}
            targetUsername={otherProfile.profile.username}
            targetDisplayName={otherProfile.profile.displayName}
            onClose={() => setConnectOpen(false)}
            onCompleted={() => {
              invalidateSocialCaches();
              void loadOtherProfileData(otherProfile.profile.username, true);
            }}
          />

          <SessionInviteModal
            open={inviteOpen}
            targetUsername={otherProfile.profile.username}
            targetDisplayName={otherProfile.profile.displayName}
            onClose={() => setInviteOpen(false)}
          />

          <ReportUserModal
            open={reportOpen}
            targetUsername={otherProfile.profile.username}
            targetDisplayName={otherProfile.profile.displayName}
            onClose={() => setReportOpen(false)}
            onSubmitted={(blocked) => {
              if (blocked) {
                invalidateSocialCaches();
                navigate('/discover');
              }
            }}
          />

          <BlockUserModal
            open={blockOpen}
            targetUsername={otherProfile.profile.username}
            targetDisplayName={otherProfile.profile.displayName}
            onClose={() => setBlockOpen(false)}
            onBlocked={() => {
              invalidateSocialCaches();
              navigate('/discover');
            }}
          />

          <Modal
            open={removeConfirmOpen}
            onClose={() => {
              if (!socialBusy) setRemoveConfirmOpen(false);
            }}
            title={`Remove ${otherProfile.profile.displayName}?`}
            description="You will no longer appear in each other's Connections list."
            footer={
              <>
                <Button
                  variant="ghost"
                  disabled={Boolean(socialBusy)}
                  onClick={() => setRemoveConfirmOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  loading={socialBusy === 'remove'}
                  icon={<UserMinus className="w-4 h-4" />}
                  onClick={() => void handleConfirmRemoveConnection()}
                >
                  Remove Connection
                </Button>
              </>
            }
          >
            <p className="text-sm text-ink-secondary">
              Removing a connection does not block either account. You can reconnect later if you
              both choose to.
            </p>
          </Modal>

          <Modal
            open={messageRequestOpen}
            onClose={() => {
              if (socialBusy !== 'message-request') setMessageRequestOpen(false);
            }}
            title={`Message ${otherProfile.profile.displayName}`}
            description={`You are not yet mutual connections with @${otherProfile.profile.username}. Send a message request to start chatting.`}
          >
            <form
              onSubmit={async (e: FormEvent) => {
                e.preventDefault();
                const trimmed = messageRequestText.trim();
                if (!trimmed) {
                  setMessageRequestError('Write a brief introductory message.');
                  return;
                }
                setMessageRequestError('');
                setSocialBusy('message-request');
                try {
                  const res = await apiFetch<{
                    outcome: 'request_sent' | 'direct_conversation' | 'request_accepted';
                    conversationId?: string;
                  }>('/api/messages/requests', {
                    method: 'POST',
                    body: JSON.stringify({
                      targetUserId: otherProfile.userId,
                      message: trimmed,
                    }),
                  });
                  setMessageRequestOpen(false);
                  if (res.conversationId) {
                    pushToast({
                      tone: 'success',
                      title: 'Conversation opened',
                    });
                    navigate(`/messages/${res.conversationId}`);
                  } else {
                    pushToast({
                      tone: 'success',
                      title: `Message request sent to @${otherProfile.profile.username}`,
                      description: 'They can accept or decline it in their Messages inbox.',
                    });
                  }
                } catch (err) {
                  setMessageRequestError(
                    err instanceof Error ? err.message : 'Unable to send message request.'
                  );
                } finally {
                  setSocialBusy(null);
                }
              }}
              className="space-y-4"
            >
              <Textarea
                label="Introductory message"
                placeholder={`Say hi to ${otherProfile.profile.displayName}...`}
                maxLength={MAX_MESSAGE_REQUEST_LENGTH}
                value={messageRequestText}
                onChange={(e) => setMessageRequestText(e.target.value)}
                disabled={socialBusy === 'message-request'}
                helperText={`${messageRequestText.trim().length} / ${MAX_MESSAGE_REQUEST_LENGTH} characters · Respects their messaging privacy settings.`}
              />

              {messageRequestError ? (
                <Alert tone="danger" title="Could not send message request">
                  {messageRequestError}
                </Alert>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  variant="ghost"
                  disabled={socialBusy === 'message-request'}
                  onClick={() => setMessageRequestOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={socialBusy === 'message-request'}
                  icon={<Send className="w-4 h-4" />}
                >
                  Send Request
                </Button>
              </div>
            </form>
          </Modal>
        </>
      ) : null}
    </div>
  );
}

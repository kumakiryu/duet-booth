import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Check,
  Eye,
  FolderHeart,
  Image as ImageIcon,
  LayoutGrid,
  Monitor,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { useRouter } from '../router/RouterProvider';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { Alert } from '../components/ui/Alert';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea } from '../components/ui/Input';
import { Switch } from '../components/ui/Switch';
import { useToast } from '../components/ui/Toast';
import {
  fetchCachedQuery,
  getCachedQuery,
  invalidateQueryPrefix,
} from '../lib/query-cache';
import { invalidateCachedMediaAsset } from '../lib/media-cache';
import { resolveApiUrl } from '../lib/runtime-config';
import type { OwnedPhotoListItem } from '../lib/gallery-client';
import {
  selectOwnHighlightPhotos,
  type ProfileGridPhoto,
} from '../lib/profile-view';
import {
  getRecommendedPreviewTabForStudioCategory,
  type OwnProfileTabId,
} from '../lib/profile-layout-engine';
import {
  MAX_CUSTOM_TEXT_WIDGETS,
  MAX_CUSTOM_WIDGET_BODY_LENGTH,
  MAX_CUSTOM_WIDGET_TITLE_LENGTH,
  MAX_FEATURED_ITEMS,
  MAX_PROFILE_DECORATIONS,
  PRESET_BANNERS,
  PROFILE_DECORATIONS_CATALOG,
  PROFILE_INTRO_ACCENTS,
  PROFILE_INTRO_STYLES,
  PROFILE_LAYOUTS,
  PROFILE_THEMES,
  PROFILE_WIDGET_CATALOG,
  type BannerCropConfig,
  type BannerType,
  type DecorationPlacement,
  type FeaturedAudience,
  type PresetBannerId,
  type ProfileDecorationId,
  type ProfileDecorationItem,
  type ProfileIntroAccentId,
  type ProfileIntroStyleId,
  type ProfileLayoutId,
  type ProfileThemeId,
  type ProfileWidgetItem,
  type ResolvedFeaturedAlbum,
  type ResolvedFeaturedPhoto,
  type ResolvedProfileCustomization,
  type WidgetAppearance,
  type WidgetVisibility,
} from '../lib/profile-customization';
import { UnifiedProfileView } from '../components/profile/UnifiedProfileView';
import { ProfileDecorationArt } from '../components/profile/ProfileDecorationArt';
import { AuthenticatedMediaImage } from '../components/gallery/AuthenticatedMediaImage';
import { EditProfileModal } from '../components/profile/EditProfileModal';

type StudioCategory =
  | 'theme'
  | 'layout'
  | 'banner'
  | 'intro'
  | 'featured'
  | 'widgets'
  | 'decorations'
  | 'badges';

interface RawFeaturedItem {
  id: string;
  itemType: 'photo' | 'album';
  photoId: string | null;
  albumName: string | null;
  audience: FeaturedAudience;
  sortOrder: number;
}

interface EligiblePhotoPickerItem {
  id: string;
  primaryAssetId: string;
  thumbnailAssetId: string | null;
  layoutType: string;
  captureMode: string;
  title: string | null;
  caption: string | null;
  collectionName: string | null;
  isFavorite: boolean;
  isDualWithCoParticipant: boolean;
  createdAt: string;
}

interface EligibleAlbumPickerItem {
  albumName: string;
  photoCount: number;
  coverAssetId: string | null;
}

interface WorkspaceResponse {
  customization: ResolvedProfileCustomization;
  rawFeaturedItems: RawFeaturedItem[];
  eligiblePhotos: EligiblePhotoPickerItem[];
  eligibleAlbums: EligibleAlbumPickerItem[];
  profileVisibility: 'eligible_discovery' | 'connections_only' | 'hidden';
}

interface DraftState {
  themeId: ProfileThemeId;
  layoutId: ProfileLayoutId;
  introStyle: ProfileIntroStyleId;
  introAccent: ProfileIntroAccentId;
  bannerType: BannerType;
  bannerPresetId: PresetBannerId | null;
  bannerAssetId: string | null;
  bannerCrop: BannerCropConfig;
  showBadges: boolean;
  widgets: ProfileWidgetItem[];
  featuredItems: RawFeaturedItem[];
  decorations: ProfileDecorationItem[];
}

const STUDIO_CATEGORIES: ReadonlyArray<{
  id: StudioCategory;
  label: string;
  icon: typeof Palette;
}> = [
  { id: 'theme', label: 'Theme', icon: Palette },
  { id: 'layout', label: 'Layout', icon: LayoutGrid },
  { id: 'banner', label: 'Banner', icon: ImageIcon },
  { id: 'intro', label: 'Intro', icon: Type },
  { id: 'featured', label: 'Featured', icon: FolderHeart },
  { id: 'widgets', label: 'Widgets', icon: SlidersHorizontal },
  { id: 'decorations', label: 'Stickers', icon: Sticker },
  { id: 'badges', label: 'Badges', icon: Award },
];

function buildDraftFromWorkspace(ws: WorkspaceResponse): DraftState {
  return {
    themeId: ws.customization.themeId,
    layoutId: ws.customization.layoutId,
    introStyle: ws.customization.introStyle,
    introAccent: ws.customization.introAccent,
    bannerType: ws.customization.bannerType,
    bannerPresetId: ws.customization.bannerPresetId,
    bannerAssetId: ws.customization.bannerAssetId,
    bannerCrop: { ...ws.customization.bannerCrop },
    showBadges: ws.customization.showBadges,
    widgets: ws.customization.widgets.map((w) => ({ ...w, config: { ...w.config } })),
    featuredItems: ws.rawFeaturedItems.map((f) => ({ ...f })),
    decorations: ws.customization.decorations.map((d) => ({ ...d })),
  };
}

export function ProfileCustomizePage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { firebaseUser, accountBundle, apiFetch } = useAuth();

  const uid = firebaseUser?.uid ?? null;
  const initialCachedPhotos = getCachedQuery<{ items: OwnedPhotoListItem[] }>(
    uid,
    '/api/photos?limit=36',
  );

  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [studioOwnedPhotos, setStudioOwnedPhotos] = useState<OwnedPhotoListItem[]>(
    () => initialCachedPhotos?.items ?? [],
  );
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [savedSnapshotJson, setSavedSnapshotJson] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const [activeCategory, setActiveCategory] = useState<StudioCategory>('theme');
  const [previewTab, setPreviewTab] = useState<OwnProfileTabId>('strips');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');

  const [bannerUploading, setBannerUploading] = useState(false);
  const [bannerRemoving, setBannerRemoving] = useState(false);
  const [bannerLocalPreviewUrl, setBannerLocalPreviewUrl] = useState<string | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedDecorationId, setSelectedDecorationId] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [editIdentityOpen, setEditIdentityOpen] = useState(false);

  const handleSelectCategory = useCallback((category: StudioCategory) => {
    setActiveCategory(category);
    setPreviewTab(getRecommendedPreviewTabForStudioCategory(category));
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const photosKey = '/api/photos?limit=36';
      const [data, photosRes] = await Promise.all([
        apiFetch<WorkspaceResponse>('/api/me/profile-customization'),
        fetchCachedQuery<{ items: OwnedPhotoListItem[] }>(
          uid,
          photosKey,
          () => apiFetch<{ items: OwnedPhotoListItem[] }>(photosKey),
        ).catch(() => ({ items: [] as OwnedPhotoListItem[] })),
      ]);
      setWorkspace(data);
      if (photosRes.items.length > 0) {
        setStudioOwnedPhotos(photosRes.items);
      }
      const initialDraft = buildDraftFromWorkspace(data);
      setDraft(initialDraft);
      setSavedSnapshotJson(JSON.stringify(initialDraft));
      setSelectedDecorationId(initialDraft.decorations[0]?.id ?? null);
    } catch (err) {
      const apiErr = err as { status?: number; code?: string; message?: string };
      if (apiErr?.status === 404 || apiErr?.code === 'NOT_FOUND') {
        setLoadError(
          'Profile Customization API endpoint was not found on the connected backend server. If you are using a separate deployed API (such as Render), please redeploy the backend with the latest changes and refresh.',
        );
      } else {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load Profile Customization Studio.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch, uid]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const previewHighlights = useMemo<ProfileGridPhoto[]>(() => {
    if (studioOwnedPhotos.length > 0) {
      return selectOwnHighlightPhotos(studioOwnedPhotos, 12);
    }
    if (!workspace) return [];
    return workspace.eligiblePhotos
      .filter((p) => (p.collectionName ?? '').trim().toLowerCase() === 'highlights')
      .slice(0, 12)
      .map((p) => ({
        photoId: p.id,
        assetId: p.thumbnailAssetId || p.primaryAssetId,
        title: p.title ?? '',
        caption: p.caption ?? '',
        layoutId: p.layoutType,
        captureMode: (p.captureMode as OwnedPhotoListItem['captureMode']) || 'solo',
        isFavorite: p.isFavorite,
        createdAt: p.createdAt,
      }));
  }, [studioOwnedPhotos, workspace]);

  const previewGridPhotos = useMemo<ProfileGridPhoto[]>(() => {
    if (studioOwnedPhotos.length > 0) {
      return studioOwnedPhotos.map((photo) => ({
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
    }
    if (!workspace) return [];
    return workspace.eligiblePhotos.map((p) => ({
      photoId: p.id,
      assetId: p.thumbnailAssetId || p.primaryAssetId,
      title: p.title ?? '',
      caption: p.caption ?? '',
      layoutId: p.layoutType,
      captureMode: (p.captureMode as OwnedPhotoListItem['captureMode']) || 'solo',
      isFavorite: p.isFavorite,
      createdAt: p.createdAt,
    }));
  }, [studioOwnedPhotos, workspace]);

  const previewFavoritePhotos = useMemo<ProfileGridPhoto[]>(
    () => previewGridPhotos.filter((p) => p.isFavorite),
    [previewGridPhotos],
  );

  const isDirty = useMemo(() => {
    if (!draft) return false;
    return JSON.stringify(draft) !== savedSnapshotJson;
  }, [draft, savedSnapshotJson]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // Build live ResolvedProfileCustomization for the single shared <ProfileCanvas /> preview
  const livePreviewCustomization = useMemo<ResolvedProfileCustomization | null>(() => {
    if (!workspace || !draft) return null;

    const photoMap = new Map(workspace.eligiblePhotos.map((p) => [p.id, p]));
    const albumMap = new Map(
      workspace.eligibleAlbums.map((a) => [a.albumName.toLowerCase(), a]),
    );

    const featuredPhotos: ResolvedFeaturedPhoto[] = [];
    const featuredAlbums: ResolvedFeaturedAlbum[] = [];

    for (const item of draft.featuredItems) {
      if (item.itemType === 'photo' && item.photoId) {
        const photo = photoMap.get(item.photoId);
        if (!photo) continue;
        featuredPhotos.push({
          id: item.id,
          photoId: photo.id,
          audience: item.audience,
          sortOrder: item.sortOrder,
          primaryAssetId: photo.primaryAssetId,
          thumbnailAssetId: photo.thumbnailAssetId,
          layoutType: photo.layoutType,
          captureMode: photo.captureMode,
          title: photo.title,
          caption: photo.caption,
          collectionName: photo.collectionName,
          isFavorite: photo.isFavorite,
          createdAt: photo.createdAt,
        });
      } else if (item.itemType === 'album' && item.albumName) {
        const album = albumMap.get(item.albumName.toLowerCase());
        if (!album) continue;
        featuredAlbums.push({
          id: item.id,
          albumName: album.albumName,
          audience: item.audience,
          sortOrder: item.sortOrder,
          photoCount: album.photoCount,
          coverAssetId: album.coverAssetId,
          previewAssetIds: album.coverAssetId ? [album.coverAssetId] : [],
        });
      }
    }

    return {
      themeId: draft.themeId,
      layoutId: draft.layoutId,
      introStyle: draft.introStyle,
      introAccent: draft.introAccent,
      bannerType: draft.bannerType,
      bannerPresetId: draft.bannerPresetId,
      bannerAssetId: draft.bannerAssetId,
      bannerCrop: draft.bannerCrop,
      showBadges: draft.showBadges,
      widgets: draft.widgets,
      featuredPhotos,
      featuredAlbums,
      favoriteMemories: workspace.customization.favoriteMemories,
      decorations: draft.decorations,
      badges: workspace.customization.badges,
      stats: workspace.customization.stats,
      updatedAt: workspace.customization.updatedAt,
    };
  }, [workspace, draft]);

  const activeProfileIdentity = useMemo(
    () => ({
      displayName: accountBundle?.profile?.displayName ?? 'Member',
      username: accountBundle?.profile?.username ?? '',
      bio: accountBundle?.profile?.bio ?? '',
      avatarUrl: accountBundle?.profile?.avatarUrl ?? null,
      connectionIntent: accountBundle?.profile?.connectionIntent ?? 'creative_hangout',
      availabilityStatus: accountBundle?.profile?.availabilityStatus ?? null,
      preferredBoothModes: accountBundle?.profile?.preferredBoothModes ?? [],
      interests: accountBundle?.interests ?? [],
    }),
    [accountBundle],
  );

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setSaveError('');
    try {
      const updated = await apiFetch<WorkspaceResponse>('/api/me/profile-customization', {
        method: 'PUT',
        body: JSON.stringify({
          themeId: draft.themeId,
          layoutId: draft.layoutId,
          introStyle: draft.introStyle,
          introAccent: draft.introAccent,
          bannerType: draft.bannerType,
          bannerPresetId: draft.bannerPresetId,
          bannerCrop: draft.bannerCrop,
          showBadges: draft.showBadges,
          widgets: draft.widgets,
          featuredItems: draft.featuredItems.map((item, idx) => ({
            itemType: item.itemType,
            photoId: item.photoId,
            albumName: item.albumName,
            audience: item.audience,
            sortOrder: idx,
          })),
          decorations: draft.decorations,
        }),
      });
      setWorkspace(updated);
      const nextDraft = buildDraftFromWorkspace(updated);
      setDraft(nextDraft);
      setSavedSnapshotJson(JSON.stringify(nextDraft));
      invalidateQueryPrefix('/api/profiles/');
      invalidateQueryPrefix('/api/me/profile-customization');
      pushToast({
        tone: 'success',
        title: 'Profile customization published',
        description: 'Your theme, layout, and profile sections are now live.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save profile customization.';
      setSaveError(msg);
      pushToast({ tone: 'error', title: 'Could not save', description: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleBannerFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !firebaseUser || !draft) return;

    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      pushToast({
        tone: 'error',
        title: 'Unsupported file format',
        description: 'Please upload a PNG, JPEG, or WebP banner image.',
      });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setBannerLocalPreviewUrl(previewUrl);
    setBannerUploading(true);
    setSaveError('');

    try {
      const token = await firebaseUser.getIdToken();
      const formData = new FormData();
      formData.append('banner', file, file.name);
      formData.append('crop', JSON.stringify(draft.bannerCrop));

      const response = await fetch(resolveApiUrl('/api/me/profile-customization/banner'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload custom banner.');
      }

      const prevAssetId = draft.bannerAssetId;
      if (prevAssetId) invalidateCachedMediaAsset(prevAssetId);
      const updatedWorkspace = data.workspace as WorkspaceResponse;
      setWorkspace(updatedWorkspace);
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              bannerType: 'custom',
              bannerPresetId: null,
              bannerAssetId: updatedWorkspace.customization.bannerAssetId,
            }
          : buildDraftFromWorkspace(updatedWorkspace),
      );
      // Keep saved snapshot banner in sync since banner upload persists immediately
      setSavedSnapshotJson((prevJson) => {
        try {
          const parsed = JSON.parse(prevJson) as DraftState;
          return JSON.stringify({
            ...parsed,
            bannerType: 'custom',
            bannerPresetId: null,
            bannerAssetId: updatedWorkspace.customization.bannerAssetId,
          });
        } catch {
          return prevJson;
        }
      });
      invalidateQueryPrefix('/api/profiles/');
      pushToast({
        tone: 'success',
        title: 'Custom banner uploaded',
        description: 'Stored privately and verified. Adjust crop position or Save Changes.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload banner.';
      setSaveError(msg);
      pushToast({ tone: 'error', title: 'Banner upload failed', description: msg });
    } finally {
      setBannerUploading(false);
      URL.revokeObjectURL(previewUrl);
      setBannerLocalPreviewUrl(null);
    }
  };

  const handleRemoveCustomBanner = async () => {
    if (!draft) return;
    setBannerRemoving(true);
    setSaveError('');
    try {
      const prevAssetId = draft.bannerAssetId;
      const updated = await apiFetch<WorkspaceResponse>('/api/me/profile-customization/banner', {
        method: 'DELETE',
      });
      if (prevAssetId) invalidateCachedMediaAsset(prevAssetId);
      setWorkspace(updated);
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              bannerType: 'none',
              bannerPresetId: null,
              bannerAssetId: null,
              bannerCrop: { positionX: 50, positionY: 50, zoom: 100 },
            }
          : buildDraftFromWorkspace(updated),
      );
      setSavedSnapshotJson((prevJson) => {
        try {
          const parsed = JSON.parse(prevJson) as DraftState;
          return JSON.stringify({
            ...parsed,
            bannerType: 'none',
            bannerPresetId: null,
            bannerAssetId: null,
            bannerCrop: { positionX: 50, positionY: 50, zoom: 100 },
          });
        } catch {
          return prevJson;
        }
      });
      invalidateQueryPrefix('/api/profiles/');
      pushToast({ tone: 'info', title: 'Banner removed' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not remove banner',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBannerRemoving(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      const prevAssetId = draft?.bannerAssetId ?? null;
      const updated = await apiFetch<WorkspaceResponse>('/api/me/profile-customization/reset', {
        method: 'POST',
      });
      if (prevAssetId) invalidateCachedMediaAsset(prevAssetId);
      setWorkspace(updated);
      const freshDraft = buildDraftFromWorkspace(updated);
      setDraft(freshDraft);
      setSavedSnapshotJson(JSON.stringify(freshDraft));
      setSelectedDecorationId(null);
      setResetModalOpen(false);
      invalidateQueryPrefix('/api/profiles/');
      pushToast({
        tone: 'info',
        title: 'Profile customization reset',
        description: 'Restored Warm Studio theme, Classic layout, and default widgets.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Reset failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setResetting(false);
    }
  };

  const handleBackOrCancel = () => {
    if (isDirty) {
      setDiscardModalOpen(true);
    } else {
      navigate('/profile');
    }
  };

  const moveWidget = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const target = index + direction;
      if (target < 0 || target >= prev.widgets.length) return prev;
      const next = [...prev.widgets];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return {
        ...prev,
        widgets: next.map((w, idx) => ({ ...w, sortOrder: idx })),
      };
    });
  };

  const updateWidget = (id: string, patch: Partial<ProfileWidgetItem>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        widgets: prev.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      };
    });
  };

  const addCustomTextWidget = () => {
    setDraft((prev) => {
      if (!prev) return prev;
      const customCount = prev.widgets.filter((w) => w.widgetType === 'custom_text').length;
      if (customCount >= MAX_CUSTOM_TEXT_WIDGETS) return prev;
      const nextItem: ProfileWidgetItem = {
        id: `custom-text-${Date.now()}`,
        widgetType: 'custom_text',
        enabled: true,
        sortOrder: prev.widgets.length,
        visibility: 'everyone',
        appearance: 'soft',
        config: { title: 'Studio Prompt', body: '' },
      };
      return { ...prev, widgets: [...prev.widgets, nextItem] };
    });
  };

  const toggleFeaturedPhoto = (photoId: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const exists = prev.featuredItems.some(
        (f) => f.itemType === 'photo' && f.photoId === photoId,
      );
      if (exists) {
        return {
          ...prev,
          featuredItems: prev.featuredItems
            .filter((f) => !(f.itemType === 'photo' && f.photoId === photoId))
            .map((f, idx) => ({ ...f, sortOrder: idx })),
        };
      }
      if (prev.featuredItems.length >= MAX_FEATURED_ITEMS) {
        pushToast({
          tone: 'info',
          title: `Maximum ${MAX_FEATURED_ITEMS} featured items reached`,
        });
        return prev;
      }
      return {
        ...prev,
        featuredItems: [
          ...prev.featuredItems,
          {
            id: `feat-photo-${photoId}`,
            itemType: 'photo',
            photoId,
            albumName: null,
            audience: 'connections_only',
            sortOrder: prev.featuredItems.length,
          },
        ],
      };
    });
  };

  const toggleFeaturedAlbum = (albumName: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const exists = prev.featuredItems.some(
        (f) => f.itemType === 'album' && f.albumName?.toLowerCase() === albumName.toLowerCase(),
      );
      if (exists) {
        return {
          ...prev,
          featuredItems: prev.featuredItems
            .filter(
              (f) =>
                !(f.itemType === 'album' && f.albumName?.toLowerCase() === albumName.toLowerCase()),
            )
            .map((f, idx) => ({ ...f, sortOrder: idx })),
        };
      }
      if (prev.featuredItems.length >= MAX_FEATURED_ITEMS) {
        pushToast({
          tone: 'info',
          title: `Maximum ${MAX_FEATURED_ITEMS} featured items reached`,
        });
        return prev;
      }
      return {
        ...prev,
        featuredItems: [
          ...prev.featuredItems,
          {
            id: `feat-album-${albumName}`,
            itemType: 'album',
            photoId: null,
            albumName,
            audience: 'connections_only',
            sortOrder: prev.featuredItems.length,
          },
        ],
      };
    });
  };

  const moveFeaturedItem = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const target = index + direction;
      if (target < 0 || target >= prev.featuredItems.length) return prev;
      const next = [...prev.featuredItems];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return {
        ...prev,
        featuredItems: next.map((f, idx) => ({ ...f, sortOrder: idx })),
      };
    });
  };

  const addDecoration = (decorationId: ProfileDecorationId) => {
    setDraft((prev) => {
      if (!prev) return prev;
      if (prev.decorations.length >= MAX_PROFILE_DECORATIONS) {
        pushToast({
          tone: 'info',
          title: `Limit of ${MAX_PROFILE_DECORATIONS} decorative elements reached`,
        });
        return prev;
      }
      const hasBanner = prev.bannerType !== 'none';
      const newDec: ProfileDecorationItem = {
        id: `dec-${decorationId}-${Date.now()}`,
        decorationId,
        placement: hasBanner ? 'banner' : 'header',
        posX: 16 + ((prev.decorations.length * 19) % 68),
        posY: 28 + ((prev.decorations.length * 23) % 44),
        scale: 100,
        rotation: 0,
        zIndex: Math.min(10, 2 + prev.decorations.length),
      };
      setSelectedDecorationId(newDec.id);
      return { ...prev, decorations: [...prev.decorations, newDec] };
    });
  };

  const updateDecoration = (id: string, patch: Partial<ProfileDecorationItem>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        decorations: prev.decorations.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      };
    });
  };

  const removeDecoration = (id: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const remaining = prev.decorations.filter((d) => d.id !== id);
      if (selectedDecorationId === id) {
        setSelectedDecorationId(remaining[0]?.id ?? null);
      }
      return { ...prev, decorations: remaining };
    });
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-full rounded-xl bg-subtle" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-2 h-80 rounded-xl bg-subtle" />
          <div className="lg:col-span-6 h-[520px] rounded-2xl bg-subtle" />
          <div className="lg:col-span-4 h-[520px] rounded-xl bg-subtle" />
        </div>
      </div>
    );
  }

  if (loadError || !workspace || !draft || !livePreviewCustomization) {
    return (
      <div className="max-w-xl mx-auto py-8 space-y-4">
        <Alert tone="danger" title="Could not open Profile Customization Studio">
          {loadError || 'Unable to load your profile customization workspace.'}
        </Alert>
        <div className="flex items-center gap-3">
          <Button variant="primary" onClick={() => void loadWorkspace()}>
            Retry
          </Button>
          <Button variant="secondary" onClick={() => navigate('/profile')}>
            Back to Profile
          </Button>
        </div>
      </div>
    );
  }

  const selectedDecoration =
    draft.decorations.find((d) => d.id === selectedDecorationId) ?? draft.decorations[0] ?? null;

  const renderInspectorPanel = () => {
    switch (activeCategory) {
      case 'theme':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">Profile Theme</h2>
              <p className="text-xs text-muted mt-0.5">
                Choose a curated palette with accessible typography contrast across desktop and
                mobile.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {PROFILE_THEMES.map((themeOption) => {
                const selected = draft.themeId === themeOption.id;
                return (
                  <button
                    key={themeOption.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDraft({ ...draft, themeId: themeOption.id })}
                    className={[
                      'w-full text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3',
                      selected
                        ? 'border-shutter bg-subtle ring-1 ring-shutter/30'
                        : 'border-hairline bg-canvas hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <div className="flex -space-x-1.5 shrink-0" aria-hidden="true">
                      {themeOption.swatchColors.map((hex, i) => (
                        <span
                          key={i}
                          style={{ backgroundColor: hex }}
                          className="w-6 h-6 rounded-full border border-hairline-strong shadow-xs"
                        />
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-ink truncate">
                          {themeOption.name}
                        </p>
                        {selected ? (
                          <Check className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
                        ) : null}
                      </div>
                      <p className="text-[11px] text-muted line-clamp-1">{themeOption.tagline}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'layout':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">Layout Template</h2>
              <p className="text-xs text-muted mt-0.5">
                Pick how your featured strips, albums, and widgets are arranged on your profile.
              </p>
            </div>
            <div className="space-y-2.5">
              {PROFILE_LAYOUTS.map((layoutOption) => {
                const selected = draft.layoutId === layoutOption.id;
                return (
                  <button
                    key={layoutOption.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDraft({ ...draft, layoutId: layoutOption.id })}
                    className={[
                      'w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1',
                      selected
                        ? 'border-shutter bg-subtle ring-1 ring-shutter/30'
                        : 'border-hairline bg-canvas hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-ink">
                        {layoutOption.name}
                      </span>
                      {selected ? (
                        <Check className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
                      ) : null}
                    </div>
                    <p className="text-xs text-muted leading-relaxed">{layoutOption.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'banner':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">Profile Banner</h2>
              <p className="text-xs text-muted mt-0.5">
                Upload a private studio banner or choose an approved preset backdrop.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'none', label: 'None' },
                  { id: 'preset', label: 'Preset' },
                  { id: 'custom', label: 'Upload' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={draft.bannerType === mode.id}
                  onClick={() => {
                    if (mode.id === 'preset') {
                      setDraft({
                        ...draft,
                        bannerType: 'preset',
                        bannerPresetId: draft.bannerPresetId ?? 'studio_linen',
                      });
                    } else if (mode.id === 'custom') {
                      if (draft.bannerAssetId) {
                        setDraft({ ...draft, bannerType: 'custom' });
                      } else {
                        bannerInputRef.current?.click();
                      }
                    } else {
                      setDraft({ ...draft, bannerType: 'none', bannerPresetId: null });
                    }
                  }}
                  className={[
                    'py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer',
                    draft.bannerType === mode.id
                      ? 'border-shutter bg-subtle text-ink'
                      : 'border-hairline bg-canvas text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {/* Private Banner Upload */}
            <div className="space-y-2.5 p-3.5 rounded-xl border border-hairline bg-canvas">
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleBannerFileSelected}
                className="sr-only"
                aria-label="Upload custom profile banner"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  loading={bannerUploading}
                  icon={<Upload className="w-3.5 h-3.5" />}
                  onClick={() => bannerInputRef.current?.click()}
                >
                  {draft.bannerAssetId ? 'Replace Banner' : 'Upload Image'}
                </Button>
                {draft.bannerAssetId ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={bannerRemoving}
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => void handleRemoveCustomBanner()}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <p className="text-[11px] text-muted leading-snug">
                PNG, JPEG, or WebP · min 320×120px · up to 8 MB · stored privately with your
                profile visibility rules.
              </p>
            </div>

            {/* Crop & Position Controls (when custom banner active) */}
            {draft.bannerType === 'custom' && draft.bannerAssetId ? (
              <div className="space-y-3 p-3.5 rounded-xl border border-hairline bg-canvas">
                <p className="text-xs font-semibold text-ink">Crop &amp; Position</p>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-muted">
                    <span>Horizontal focus</span>
                    <span className="font-mono">{draft.bannerCrop.positionX}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={draft.bannerCrop.positionX}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        bannerCrop: { ...draft.bannerCrop, positionX: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-shutter"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-muted">
                    <span>Vertical focus</span>
                    <span className="font-mono">{draft.bannerCrop.positionY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={draft.bannerCrop.positionY}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        bannerCrop: { ...draft.bannerCrop, positionY: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-shutter"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-muted">
                    <span>Zoom</span>
                    <span className="font-mono">{draft.bannerCrop.zoom}%</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={250}
                    value={draft.bannerCrop.zoom}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        bannerCrop: { ...draft.bannerCrop, zoom: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-shutter"
                  />
                </label>
              </div>
            ) : null}

            {/* Preset Banner Picker */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-ink">Approved Preset Banners</p>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_BANNERS.map((preset) => {
                  const active =
                    draft.bannerType === 'preset' && draft.bannerPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          bannerType: 'preset',
                          bannerPresetId: preset.id,
                        })
                      }
                      className={[
                        'rounded-xl border overflow-hidden text-left transition-all cursor-pointer',
                        active
                          ? 'border-shutter ring-1 ring-shutter/40'
                          : 'border-hairline hover:border-hairline-strong',
                      ].join(' ')}
                    >
                      <div className="h-12 w-full" style={{ background: preset.gradient }} />
                      <div className="px-2.5 py-1.5 bg-canvas">
                        <p className="text-xs font-medium text-ink truncate">{preset.name}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'intro':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Profile Introduction
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Customize how your name, bio, and header framing appear while preserving your
                verified @username.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-hairline bg-canvas flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">
                  {activeProfileIdentity.displayName}
                </p>
                <p className="text-[11px] font-mono text-muted truncate">
                  @{activeProfileIdentity.username}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                icon={<Pencil className="w-3.5 h-3.5" />}
                onClick={() => setEditIdentityOpen(true)}
              >
                Edit Bio
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">Header Style</p>
              <div className="space-y-2">
                {PROFILE_INTRO_STYLES.map((styleOpt) => {
                  const active = draft.introStyle === styleOpt.id;
                  return (
                    <button
                      key={styleOpt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDraft({ ...draft, introStyle: styleOpt.id })}
                      className={[
                        'w-full text-left p-3 rounded-xl border cursor-pointer transition-colors',
                        active
                          ? 'border-shutter bg-subtle ring-1 ring-shutter/30'
                          : 'border-hairline bg-canvas hover:border-hairline-strong',
                      ].join(' ')}
                    >
                      <p className="text-xs font-semibold text-ink">{styleOpt.name}</p>
                      <p className="text-[11px] text-muted mt-0.5">{styleOpt.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">Decorative Accent</p>
              <div className="grid grid-cols-2 gap-2">
                {PROFILE_INTRO_ACCENTS.map((accentOpt) => {
                  const active = draft.introAccent === accentOpt.id;
                  return (
                    <button
                      key={accentOpt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDraft({ ...draft, introAccent: accentOpt.id })}
                      className={[
                        'text-left p-2.5 rounded-lg border cursor-pointer transition-colors',
                        active
                          ? 'border-shutter bg-subtle text-ink'
                          : 'border-hairline bg-canvas text-muted hover:text-ink',
                      ].join(' ')}
                    >
                      <p className="text-xs font-semibold text-ink">{accentOpt.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'featured':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Featured Strips &amp; Albums
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Every item is re-authorized live. Deleted, restricted, or unconsented dual strips
                are automatically hidden.
              </p>
            </div>

            {/* Active Featured Order & Audience */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink">
                  Selected ({draft.featuredItems.length}/{MAX_FEATURED_ITEMS})
                </p>
              </div>
              {draft.featuredItems.length === 0 ? (
                <p className="text-xs text-muted p-3 rounded-lg border border-dashed border-hairline">
                  Select strips or albums below to feature them on your profile.
                </p>
              ) : (
                <div className="space-y-2">
                  {draft.featuredItems.map((item, idx) => {
                    const photo =
                      item.itemType === 'photo'
                        ? workspace.eligiblePhotos.find((p) => p.id === item.photoId)
                        : null;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl border border-hairline bg-canvas space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-ink truncate">
                              {item.itemType === 'album'
                                ? `Album: ${item.albumName}`
                                : photo?.title || 'Photobooth Strip'}
                            </p>
                            {photo?.isDualWithCoParticipant ? (
                              <p className="text-[10px] text-muted">
                                Dual strip · only visible to co-participant unless shared
                              </p>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label="Move up"
                              disabled={idx === 0}
                              onClick={() => moveFeaturedItem(idx, -1)}
                              className="p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Move down"
                              disabled={idx === draft.featuredItems.length - 1}
                              onClick={() => moveFeaturedItem(idx, 1)}
                              className="p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Remove featured item"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  featuredItems: draft.featuredItems
                                    .filter((_, i) => i !== idx)
                                    .map((f, i) => ({ ...f, sortOrder: i })),
                                })
                              }
                              className="p-1 rounded text-muted hover:text-danger hover:bg-subtle cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-muted">Audience</span>
                          <select
                            aria-label="Featured item audience"
                            value={item.audience}
                            onChange={(e) => {
                              const nextAud = e.target.value as FeaturedAudience;
                              setDraft({
                                ...draft,
                                featuredItems: draft.featuredItems.map((f, i) =>
                                  i === idx ? { ...f, audience: nextAud } : f,
                                ),
                              });
                            }}
                            className="rounded-md border border-hairline bg-surface px-2 py-1 text-xs text-ink"
                          >
                            <option value="connections_only">Connections only</option>
                            <option value="eligible_discovery">Eligible viewers</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Eligible Albums Picker */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">Your Gallery Albums</p>
              {workspace.eligibleAlbums.length === 0 ? (
                <p className="text-xs text-muted">
                  No named albums yet. Assign photos to collections in My Gallery.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {workspace.eligibleAlbums.map((album) => {
                    const selected = draft.featuredItems.some(
                      (f) =>
                        f.itemType === 'album' &&
                        f.albumName?.toLowerCase() === album.albumName.toLowerCase(),
                    );
                    return (
                      <button
                        key={album.albumName}
                        type="button"
                        onClick={() => toggleFeaturedAlbum(album.albumName)}
                        className={[
                          'w-full flex items-center justify-between gap-2 p-2.5 rounded-lg border text-left cursor-pointer transition-colors',
                          selected
                            ? 'border-shutter bg-subtle'
                            : 'border-hairline bg-canvas hover:border-hairline-strong',
                        ].join(' ')}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink truncate">
                            {album.albumName}
                          </p>
                          <p className="text-[11px] font-mono text-muted">
                            {album.photoCount} {album.photoCount === 1 ? 'strip' : 'strips'}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-shutter">
                          {selected ? 'Featured' : 'Add'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Eligible Photos Picker */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">Your Photobooth Strips</p>
              {workspace.eligiblePhotos.length === 0 ? (
                <p className="text-xs text-muted">
                  Save a photobooth strip first to feature it on your profile.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {workspace.eligiblePhotos.slice(0, 18).map((photo) => {
                    const selected = draft.featuredItems.some(
                      (f) => f.itemType === 'photo' && f.photoId === photo.id,
                    );
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => toggleFeaturedPhoto(photo.id)}
                        className={[
                          'relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-all',
                          selected ? 'border-shutter ring-1 ring-shutter/40' : 'border-hairline',
                        ].join(' ')}
                      >
                        <AuthenticatedMediaImage
                          assetId={photo.thumbnailAssetId || photo.primaryAssetId}
                          alt={photo.title || 'Strip'}
                          className="w-full h-full object-cover"
                          containerClassName="w-full h-full"
                        />
                        {selected ? (
                          <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-shutter text-shutter-ink flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );

      case 'widgets': {
        const customCount = draft.widgets.filter((w) => w.widgetType === 'custom_text').length;
        return (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">Profile Widgets</h2>
                <p className="text-xs text-muted mt-0.5">
                  Toggle, reorder, and set audience visibility for each curated section.
                </p>
              </div>
              {customCount < MAX_CUSTOM_TEXT_WIDGETS ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={addCustomTextWidget}
                >
                  Text Card
                </Button>
              ) : null}
            </div>

            <div className="space-y-3">
              {draft.widgets.map((widget, idx) => {
                const meta = PROFILE_WIDGET_CATALOG.find((m) => m.type === widget.widgetType);
                return (
                  <div
                    key={widget.id}
                    className="p-3 rounded-xl border border-hairline bg-canvas space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <Switch
                          label={meta?.label ?? widget.widgetType}
                          checked={widget.enabled}
                          onChange={(checked) => updateWidget(widget.id, { enabled: checked })}
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label="Move widget up"
                          disabled={idx === 0}
                          onClick={() => moveWidget(idx, -1)}
                          className="p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move widget down"
                          disabled={idx === draft.widgets.length - 1}
                          onClick={() => moveWidget(idx, 1)}
                          className="p-1 rounded hover:bg-subtle disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {widget.enabled ? (
                      <div className="space-y-2.5 pt-1 border-t border-hairline">
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1">
                            <span className="block text-[11px] text-muted">Visibility</span>
                            <select
                              value={widget.visibility}
                              onChange={(e) =>
                                updateWidget(widget.id, {
                                  visibility: e.target.value as WidgetVisibility,
                                })
                              }
                              className="w-full rounded-md border border-hairline bg-surface px-2 py-1 text-xs text-ink"
                            >
                              <option value="everyone">Profile viewers</option>
                              <option value="connections_only">Connections only</option>
                              <option value="only_me">Only me</option>
                            </select>
                          </label>
                          <label className="space-y-1">
                            <span className="block text-[11px] text-muted">Card Style</span>
                            <select
                              value={widget.appearance}
                              onChange={(e) =>
                                updateWidget(widget.id, {
                                  appearance: e.target.value as WidgetAppearance,
                                })
                              }
                              className="w-full rounded-md border border-hairline bg-surface px-2 py-1 text-xs text-ink"
                            >
                              <option value="default">Default</option>
                              <option value="elevated">Elevated</option>
                              <option value="soft">Soft Tint</option>
                              <option value="outline">Outline</option>
                            </select>
                          </label>
                        </div>

                        {widget.widgetType === 'custom_text' ? (
                          <div className="space-y-2">
                            <Input
                              label="Card Title"
                              maxLength={MAX_CUSTOM_WIDGET_TITLE_LENGTH}
                              value={widget.config.title ?? ''}
                              onChange={(e) =>
                                updateWidget(widget.id, {
                                  config: { ...widget.config, title: e.target.value },
                                })
                              }
                              placeholder="Studio Note"
                            />
                            <Textarea
                              label="Plain Text Body"
                              rows={3}
                              maxLength={MAX_CUSTOM_WIDGET_BODY_LENGTH}
                              value={widget.config.body ?? ''}
                              onChange={(e) =>
                                updateWidget(widget.id, {
                                  config: { ...widget.config, body: e.target.value },
                                })
                              }
                              placeholder="Share a favorite photobooth prompt or creative note..."
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'decorations':
        return (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Stickers &amp; Decorative Elements
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Add curated studio stickers ({draft.decorations.length}/{MAX_PROFILE_DECORATIONS}).
                Drag directly on the preview or adjust controls below.
              </p>
            </div>

            {/* Catalog Picker */}
            <div className="grid grid-cols-2 gap-2">
              {PROFILE_DECORATIONS_CATALOG.map((dec) => (
                <button
                  key={dec.id}
                  type="button"
                  onClick={() => addDecoration(dec.id)}
                  className="p-2.5 rounded-xl border border-hairline bg-canvas hover:border-shutter transition-colors flex flex-col items-center gap-1.5 text-center cursor-pointer"
                >
                  <ProfileDecorationArt
                    decorationId={dec.id}
                    accentColor="#C4344D"
                    inkColor="#1C1917"
                    className="w-9 h-9 shrink-0"
                  />
                  <span className="text-[11px] font-medium text-ink leading-snug line-clamp-2">
                    {dec.name}
                  </span>
                </button>
              ))}
            </div>

            {/* Placed Decorations Inspector */}
            {draft.decorations.length > 0 ? (
              <div className="space-y-3 pt-2 border-t border-hairline">
                <p className="text-xs font-semibold text-ink">Placed Elements</p>
                <div className="flex flex-wrap gap-1.5">
                  {draft.decorations.map((item, idx) => {
                    const active = selectedDecoration?.id === item.id;
                    const catalogEntry = PROFILE_DECORATIONS_CATALOG.find(
                      (c) => c.id === item.decorationId,
                    );
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedDecorationId(item.id)}
                        className={[
                          'px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer',
                          active
                            ? 'border-shutter bg-subtle text-ink'
                            : 'border-hairline bg-canvas text-muted',
                        ].join(' ')}
                      >
                        #{idx + 1} {catalogEntry?.name ?? item.decorationId.replace(/_/g, ' ')}
                      </button>
                    );
                  })}
                </div>

                {selectedDecoration ? (
                  <div className="p-3.5 rounded-xl border border-hairline bg-canvas space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {PROFILE_DECORATIONS_CATALOG.find(
                          (c) => c.id === selectedDecoration.decorationId,
                        )?.name ?? selectedDecoration.decorationId.replace(/_/g, ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeDecoration(selectedDecoration.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-danger hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {(['banner', 'header'] as DecorationPlacement[]).map((place) => (
                        <button
                          key={place}
                          type="button"
                          disabled={place === 'banner' && draft.bannerType === 'none'}
                          onClick={() =>
                            updateDecoration(selectedDecoration.id, { placement: place })
                          }
                          className={[
                            'py-1.5 px-2 rounded-lg border text-xs font-medium capitalize cursor-pointer disabled:opacity-40',
                            selectedDecoration.placement === place
                              ? 'border-shutter bg-subtle text-ink'
                              : 'border-hairline bg-surface text-muted',
                          ].join(' ')}
                        >
                          On {place}
                        </button>
                      ))}
                    </div>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-muted">
                        <span>Horizontal (X)</span>
                        <span className="font-mono">{selectedDecoration.posX}%</span>
                      </div>
                      <input
                        type="range"
                        min={4}
                        max={96}
                        value={selectedDecoration.posX}
                        onChange={(e) =>
                          updateDecoration(selectedDecoration.id, {
                            posX: Number(e.target.value),
                          })
                        }
                        className="w-full accent-shutter"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-muted">
                        <span>Vertical (Y)</span>
                        <span className="font-mono">{selectedDecoration.posY}%</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={92}
                        value={selectedDecoration.posY}
                        onChange={(e) =>
                          updateDecoration(selectedDecoration.id, {
                            posY: Number(e.target.value),
                          })
                        }
                        className="w-full accent-shutter"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-muted">
                        <span>Size</span>
                        <span className="font-mono">{selectedDecoration.scale}%</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={200}
                        value={selectedDecoration.scale}
                        onChange={(e) =>
                          updateDecoration(selectedDecoration.id, {
                            scale: Number(e.target.value),
                          })
                        }
                        className="w-full accent-shutter"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-muted">
                        <span>Rotation</span>
                        <span className="font-mono">{selectedDecoration.rotation}°</span>
                      </div>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        value={selectedDecoration.rotation}
                        onChange={(e) =>
                          updateDecoration(selectedDecoration.id, {
                            rotation: Number(e.target.value),
                          })
                        }
                        className="w-full accent-shutter"
                      />
                    </label>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        );

      case 'badges':
        return (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Verifiable Achievement Badges
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Badges are awarded strictly server-side from your real DuetBooth sessions, strips,
                and mutual connections.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-hairline bg-canvas">
              <Switch
                label="Show earned badges on profile"
                description="Hide or showcase your verified milestones anytime."
                checked={draft.showBadges}
                onChange={(checked) => setDraft({ ...draft, showBadges: checked })}
              />
            </div>

            <div className="space-y-2">
              {workspace.customization.badges.map((badge) => (
                <div
                  key={badge.id}
                  className="p-3 rounded-xl border border-hairline bg-canvas space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink">{badge.name}</p>
                    <span
                      className={[
                        'font-mono text-[11px] font-semibold',
                        badge.earned ? 'text-shutter' : 'text-muted',
                      ].join(' ')}
                    >
                      {badge.earned
                        ? 'Earned'
                        : `${badge.progressCurrent}/${badge.progressTarget}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted">{badge.description}</p>
                </div>
              ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      {/* Studio Top Bar */}
      <Surface padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBackOrCancel}
            className="inline-flex items-center gap-1.5 min-h-9 px-2.5 rounded-lg text-sm font-medium text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Profile</span>
          </button>
          <div className="h-5 w-px bg-hairline hidden sm:block" />
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-lg font-semibold text-ink truncate">
              Profile Customization Studio
            </h1>
            <p className="text-xs text-muted hidden sm:block">
              {isDirty ? 'Unsaved changes · live preview active' : 'All changes saved'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Desktop / Mobile Viewport Preview Switcher */}
          <div
            role="group"
            aria-label="Preview viewport"
            className="hidden lg:inline-flex items-center rounded-lg border border-hairline bg-canvas p-0.5"
          >
            <button
              type="button"
              aria-pressed={previewViewport === 'desktop'}
              onClick={() => setPreviewViewport('desktop')}
              className={[
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors',
                previewViewport === 'desktop'
                  ? 'bg-surface text-ink shadow-2xs'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              aria-pressed={previewViewport === 'mobile'}
              onClick={() => setPreviewViewport('mobile')}
              className={[
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors',
                previewViewport === 'mobile'
                  ? 'bg-surface text-ink shadow-2xs'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mobile</span>
            </button>
          </div>

          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setResetModalOpen(true)}
          >
            Reset
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleBackOrCancel}
            className="hidden sm:inline-flex"
          >
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            loading={saving}
            disabled={!isDirty && !saving}
            icon={<Save className="w-3.5 h-3.5" />}
            onClick={() => void handleSave()}
          >
            Save Changes
          </Button>
        </div>
      </Surface>

      {saveError ? (
        <Alert tone="danger" title="Could not save customization">
          {saveError}
        </Alert>
      ) : null}

      {/* Mobile Edit / Live Preview Switcher */}
      <div className="lg:hidden flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 w-full">
          <button
            type="button"
            onClick={() => setMobilePane('editor')}
            className={[
              'flex-1 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer',
              mobilePane === 'editor' ? 'bg-subtle text-ink' : 'text-muted',
            ].join(' ')}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Customize</span>
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={[
              'flex-1 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer',
              mobilePane === 'preview' ? 'bg-subtle text-ink' : 'text-muted',
            ].join(' ')}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live Preview</span>
          </button>
        </div>
      </div>

      {/* Mobile Scrollable Category Strip */}
      <div className="lg:hidden overflow-x-auto pb-1 -mx-1 px-1">
        <div className="flex items-center gap-1.5 w-max">
          {STUDIO_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  handleSelectCategory(cat.id);
                  setMobilePane('editor');
                }}
                className={[
                  'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer',
                  active
                    ? 'border-shutter bg-subtle text-ink'
                    : 'border-hairline bg-surface text-muted',
                ].join(' ')}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Desktop Studio Layout: Left Categories · Center Live Preview · Right Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[176px_minmax(0,1fr)_308px] gap-5 items-start">
        {/* Left: Category Rail (Desktop) */}
        <Surface padding="sm" className="hidden lg:block space-y-1 sticky top-6">
          <p className="px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-muted">
            Studio Tools
          </p>
          {STUDIO_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectCategory(cat.id)}
                className={[
                  'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left',
                  active
                    ? 'bg-subtle text-ink font-semibold'
                    : 'text-muted hover:text-ink hover:bg-subtle/60',
                ].join(' ')}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-shutter' : ''}`}
                  aria-hidden="true"
                />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </Surface>

        {/* Center: Live Profile Preview (Single Authoritative UnifiedProfileView Renderer) */}
        <div className={mobilePane === 'preview' ? 'block' : 'hidden lg:block'}>
          <div
            className={
              previewViewport === 'mobile'
                ? 'max-w-[390px] mx-auto transition-all duration-200'
                : 'w-full transition-all duration-200'
            }
          >
            <UnifiedProfileView
              profile={activeProfileIdentity}
              customization={{
                ...livePreviewCustomization,
                stats: {
                  ...livePreviewCustomization.stats,
                  stripsCount: Math.max(
                    livePreviewCustomization.stats.stripsCount,
                    previewGridPhotos.length,
                  ),
                  interestsCount: activeProfileIdentity.interests.length,
                },
              }}
              isOwnProfile
              highlights={previewHighlights}
              gridPhotos={previewGridPhotos}
              favoritePhotos={previewFavoritePhotos}
              activeTab={previewTab}
              onTabChange={(tab) => {
                if (tab === 'strips' || tab === 'favorites' || tab === 'about') {
                  setPreviewTab(tab);
                }
              }}
              profileVisibilityLabel={workspace.profileVisibility.replace(/_/g, ' ')}
              privateEmailNote={accountBundle?.account.email ?? null}
              previewMode={previewViewport}
              bannerPreviewDataUrl={bannerLocalPreviewUrl}
              interactiveDecorations={{
                selectedId: selectedDecorationId,
                onSelect: (id) => {
                  setSelectedDecorationId(id);
                  setActiveCategory('decorations');
                },
                onMove: (id, posX, posY) => updateDecoration(id, { posX, posY }),
              }}
            />
          </div>
        </div>

        {/* Right: Active Element Inspector */}
        <Surface
          padding="md"
          className={[
            mobilePane === 'editor' ? 'block' : 'hidden lg:block',
            'lg:sticky lg:top-6 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto',
          ].join(' ')}
        >
          {renderInspectorPanel()}
        </Surface>
      </div>

      {/* Compact Mobile Save Footer */}
      {isDirty ? (
        <div className="lg:hidden fixed inset-x-0 bottom-16 z-30 px-4 py-2.5 bg-surface/95 backdrop-blur border-t border-hairline flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted">Unsaved changes</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleBackOrCancel}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              loading={saving}
              onClick={() => void handleSave()}
            >
              Save
            </Button>
          </div>
        </div>
      ) : null}

      {/* Reset to Default Confirmation Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset profile customization?"
        description="This restores Warm Studio theme, Classic layout, default widgets, and removes any custom banner or decorative stickers."
      >
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setResetModalOpen(false)}>
            Keep Current Look
          </Button>
          <Button
            variant="destructive"
            loading={resetting}
            onClick={() => void handleConfirmReset()}
          >
            Reset to Defaults
          </Button>
        </div>
      </Modal>

      {/* Unsaved Changes Confirmation Modal */}
      <Modal
        open={discardModalOpen}
        onClose={() => setDiscardModalOpen(false)}
        title="Discard unsaved changes?"
        description="You have unpublished customization edits. Leave without saving?"
      >
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setDiscardModalOpen(false)}>
            Stay in Studio
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setDiscardModalOpen(false);
              navigate('/profile');
            }}
          >
            Discard &amp; Leave
          </Button>
        </div>
      </Modal>

      {/* Quick Identity Bio Editor */}
      <EditProfileModal
        open={editIdentityOpen}
        initialTab="details"
        onClose={() => setEditIdentityOpen(false)}
      />
    </div>
  );
}

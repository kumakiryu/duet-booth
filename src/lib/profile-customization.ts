export type ProfileThemeId =
  | 'warm_studio'
  | 'darkroom'
  | 'lavender_dream'
  | 'soft_peach'
  | 'midnight'
  | 'minimal_editorial'
  | 'vintage_film'
  | 'pastel_scrapbook';

export type ProfileLayoutId =
  | 'classic'
  | 'editorial'
  | 'scrapbook'
  | 'gallery'
  | 'creator';

export type ProfileIntroStyleId =
  | 'minimal'
  | 'editorial'
  | 'polaroid'
  | 'studio_card';

export type ProfileIntroAccentId =
  | 'none'
  | 'film_sprockets'
  | 'studio_frame'
  | 'spark_rule'
  | 'corner_marks';

export type BannerType = 'none' | 'preset' | 'custom';

export type PresetBannerId =
  | 'studio_linen'
  | 'darkroom_grain'
  | 'lavender_mist'
  | 'golden_hour'
  | 'midnight_arc'
  | 'film_contact'
  | 'peach_wash'
  | 'editorial_grid';

export type ProfileWidgetType =
  | 'about_me'
  | 'featured_photos'
  | 'featured_albums'
  | 'interests'
  | 'favorite_memories'
  | 'profile_stats'
  | 'achievement_badges'
  | 'custom_text';

export type WidgetVisibility = 'everyone' | 'connections_only' | 'only_me';

export type WidgetAppearance = 'default' | 'elevated' | 'outline' | 'soft';

export type FeaturedItemType = 'photo' | 'album';

export type FeaturedAudience = 'connections_only' | 'eligible_discovery';

export type DecorationCategory = 'sticker' | 'icon' | 'frame' | 'animated';

export type DecorationPlacement = 'banner' | 'header';

export type ProfileDecorationId =
  | 'film_roll'
  | 'instant_frame'
  | 'shutter_mark'
  | 'tape_strip'
  | 'heart_stamp'
  | 'vintage_ticket'
  | 'flower_doodle'
  | 'date_badge'
  | 'corner_bracket'
  | 'prism_arc'
  | 'spark_glint'
  | 'twinkle_halo';

export type AchievementBadgeId =
  | 'first_photobooth'
  | 'creative_explorer'
  | 'memory_collector'
  | 'studio_regular'
  | 'community_member';

export interface ProfileThemeDefinition {
  id: ProfileThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  canvasBg: string;
  surfaceBg: string;
  subtleBg: string;
  ink: string;
  inkSecondary: string;
  muted: string;
  accent: string;
  accentInk: string;
  border: string;
  cardStyle: 'studio' | 'editorial' | 'soft' | 'hairline' | 'film' | 'scrapbook';
  pattern: 'none' | 'grain' | 'dots' | 'warm_glow' | 'starlight' | 'grid' | 'sprockets' | 'notebook';
  swatchColors: [string, string, string];
}

export interface ProfileLayoutDefinition {
  id: ProfileLayoutId;
  name: string;
  description: string;
}

export interface PresetBannerDefinition {
  id: PresetBannerId;
  name: string;
  description: string;
  gradient: string;
  accentColor: string;
  inkColor: string;
  pattern: 'linen' | 'grain' | 'mist' | 'horizon' | 'arc' | 'sprockets' | 'wash' | 'grid';
}

export interface ProfileIntroStyleDefinition {
  id: ProfileIntroStyleId;
  name: string;
  description: string;
}

export interface ProfileIntroAccentDefinition {
  id: ProfileIntroAccentId;
  name: string;
  description: string;
}

export interface ProfileWidgetMetadata {
  type: ProfileWidgetType;
  label: string;
  description: string;
  defaultEnabled: boolean;
  defaultVisibility: WidgetVisibility;
  supportsCustomText: boolean;
  supportsMaxItems: boolean;
  maxInstances: number;
}

export interface ProfileWidgetConfig {
  title?: string;
  body?: string;
  maxItems?: number;
}

export interface ProfileWidgetItem {
  id: string;
  widgetType: ProfileWidgetType;
  enabled: boolean;
  sortOrder: number;
  visibility: WidgetVisibility;
  appearance: WidgetAppearance;
  config: ProfileWidgetConfig;
}

export interface FeaturedItemInput {
  id?: string;
  itemType: FeaturedItemType;
  photoId?: string | null;
  albumName?: string | null;
  audience: FeaturedAudience;
  sortOrder: number;
}

export interface ProfileDecorationDefinition {
  id: ProfileDecorationId;
  name: string;
  category: DecorationCategory;
  animated: boolean;
  defaultScale: number;
  description: string;
}

export interface ProfileDecorationItem {
  id: string;
  decorationId: ProfileDecorationId;
  placement: DecorationPlacement;
  posX: number;
  posY: number;
  scale: number;
  rotation: number;
  zIndex: number;
}

export interface BannerCropConfig {
  positionX: number;
  positionY: number;
  zoom: number;
}

export interface AchievementBadgeDefinition {
  id: AchievementBadgeId;
  name: string;
  description: string;
  criteriaLabel: string;
  icon: 'camera' | 'sparkles' | 'layers' | 'film' | 'users';
}

export interface VerifiableBadgeFacts {
  savedPhotoboothCount: number;
  completedSessionsCount: number;
  editedPhotosCount: number;
  distinctLayoutsCount: number;
  activePhotosCount: number;
  mutualConnectionsCount: number;
  onboardingCompleted: boolean;
}

export interface EvaluatedAchievementBadge extends AchievementBadgeDefinition {
  earned: boolean;
  progressCurrent: number;
  progressTarget: number;
}

export interface ProfileStatsSnapshot {
  stripsCount: number;
  albumsCount: number;
  connectionsCount: number;
  interestsCount: number;
}

export interface ResolvedFeaturedPhoto {
  id: string;
  photoId: string;
  audience: FeaturedAudience;
  sortOrder: number;
  primaryAssetId: string;
  thumbnailAssetId: string | null;
  layoutType: string;
  captureMode: string;
  title: string | null;
  caption: string | null;
  collectionName: string | null;
  isFavorite: boolean;
  createdAt: string;
}

export interface ResolvedFeaturedAlbum {
  id: string;
  albumName: string;
  audience: FeaturedAudience;
  sortOrder: number;
  photoCount: number;
  coverAssetId: string | null;
  previewAssetIds: string[];
}

export interface ResolvedProfileCustomization {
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
  featuredPhotos: ResolvedFeaturedPhoto[];
  featuredAlbums: ResolvedFeaturedAlbum[];
  favoriteMemories: ResolvedFeaturedPhoto[];
  decorations: ProfileDecorationItem[];
  badges: EvaluatedAchievementBadge[];
  stats: ProfileStatsSnapshot;
  updatedAt: string | null;
}

export const DEFAULT_THEME_ID: ProfileThemeId = 'warm_studio';
export const DEFAULT_LAYOUT_ID: ProfileLayoutId = 'classic';
export const DEFAULT_INTRO_STYLE_ID: ProfileIntroStyleId = 'minimal';
export const DEFAULT_INTRO_ACCENT_ID: ProfileIntroAccentId = 'none';
export const DEFAULT_BANNER_CROP: BannerCropConfig = {
  positionX: 50,
  positionY: 50,
  zoom: 100,
};

export const MAX_CUSTOM_WIDGET_TITLE_LENGTH = 60;
export const MAX_CUSTOM_WIDGET_BODY_LENGTH = 400;
export const MAX_FEATURED_ITEMS = 12;
export const MAX_PROFILE_DECORATIONS = 8;
export const MAX_CUSTOM_TEXT_WIDGETS = 2;
export const MAX_BANNER_BYTES = 8 * 1024 * 1024;
export const MIN_BANNER_WIDTH = 320;
export const MIN_BANNER_HEIGHT = 120;

export const PROFILE_THEMES: readonly ProfileThemeDefinition[] = [
  {
    id: 'warm_studio',
    name: 'Warm Studio',
    tagline: 'Editorial alabaster paper with signature studio crimson.',
    isDark: false,
    canvasBg: '#FAF7F2',
    surfaceBg: '#FFFFFF',
    subtleBg: '#F2ECE4',
    ink: '#1C1917',
    inkSecondary: '#4E4944',
    muted: '#736C65',
    accent: '#C4344D',
    accentInk: '#FFFFFF',
    border: '#E6DDD3',
    cardStyle: 'studio',
    pattern: 'none',
    swatchColors: ['#FAF7F2', '#C4344D', '#1C1917'],
  },
  {
    id: 'darkroom',
    name: 'Darkroom',
    tagline: 'Obsidian safelight gallery built for luminous strips.',
    isDark: true,
    canvasBg: '#121010',
    surfaceBg: '#1B1817',
    subtleBg: '#262220',
    ink: '#F6F2EB',
    inkSecondary: '#C8C0B6',
    muted: '#9D9389',
    accent: '#E3536B',
    accentInk: '#FFFFFF',
    border: '#322D2B',
    cardStyle: 'editorial',
    pattern: 'grain',
    swatchColors: ['#121010', '#E3536B', '#F6F2EB'],
  },
  {
    id: 'lavender_dream',
    name: 'Lavender Dream',
    tagline: 'Airy lilac stationery paired with rich iris ink.',
    isDark: false,
    canvasBg: '#F5F2FA',
    surfaceBg: '#FFFFFF',
    subtleBg: '#ECE5F7',
    ink: '#1E172E',
    inkSecondary: '#4B4163',
    muted: '#6A5E82',
    accent: '#6741B8',
    accentInk: '#FFFFFF',
    border: '#DDD3EE',
    cardStyle: 'soft',
    pattern: 'dots',
    swatchColors: ['#F5F2FA', '#6741B8', '#1E172E'],
  },
  {
    id: 'soft_peach',
    name: 'Soft Peach',
    tagline: 'Sun-warmed apricot cardstock with terracotta accents.',
    isDark: false,
    canvasBg: '#FDF5EF',
    surfaceBg: '#FFFFFF',
    subtleBg: '#F8E8DD',
    ink: '#291B15',
    inkSecondary: '#5F4438',
    muted: '#7A5D50',
    accent: '#B54726',
    accentInk: '#FFFFFF',
    border: '#EDD7C9',
    cardStyle: 'soft',
    pattern: 'warm_glow',
    swatchColors: ['#FDF5EF', '#B54726', '#291B15'],
  },
  {
    id: 'midnight',
    name: 'Midnight',
    tagline: 'Deep twilight indigo with crisp moonlight contrast.',
    isDark: true,
    canvasBg: '#0E1320',
    surfaceBg: '#161E31',
    subtleBg: '#1F2A42',
    ink: '#F1F5F9',
    inkSecondary: '#CBD5E1',
    muted: '#94A3B8',
    accent: '#60A5FA',
    accentInk: '#0A101D',
    border: '#2B3854',
    cardStyle: 'editorial',
    pattern: 'starlight',
    swatchColors: ['#0E1320', '#60A5FA', '#F1F5F9'],
  },
  {
    id: 'minimal_editorial',
    name: 'Minimal Editorial',
    tagline: 'Monochrome print zine with razor-sharp hairlines.',
    isDark: false,
    canvasBg: '#FFFFFF',
    surfaceBg: '#FFFFFF',
    subtleBg: '#F5F5F4',
    ink: '#111111',
    inkSecondary: '#444444',
    muted: '#666666',
    accent: '#111111',
    accentInk: '#FFFFFF',
    border: '#E0E0DE',
    cardStyle: 'hairline',
    pattern: 'grid',
    swatchColors: ['#FFFFFF', '#111111', '#E0E0DE'],
  },
  {
    id: 'vintage_film',
    name: 'Vintage Film',
    tagline: 'Archival 35mm contact sheet in warm sepia and amber.',
    isDark: false,
    canvasBg: '#F4EFE1',
    surfaceBg: '#FBF8EF',
    subtleBg: '#EAE1CC',
    ink: '#241F17',
    inkSecondary: '#524A3C',
    muted: '#6D6353',
    accent: '#8B4924',
    accentInk: '#FBF8EF',
    border: '#D6CBB3',
    cardStyle: 'film',
    pattern: 'sprockets',
    swatchColors: ['#F4EFE1', '#8B4924', '#241F17'],
  },
  {
    id: 'pastel_scrapbook',
    name: 'Pastel Scrapbook',
    tagline: 'Tactile sage-and-cream notebook made for keepsakes.',
    isDark: false,
    canvasBg: '#F6F5EE',
    surfaceBg: '#FFFDF9',
    subtleBg: '#EBF1EC',
    ink: '#1D2620',
    inkSecondary: '#45544B',
    muted: '#5F7065',
    accent: '#2B6B5A',
    accentInk: '#FFFFFF',
    border: '#D6E1D8',
    cardStyle: 'scrapbook',
    pattern: 'notebook',
    swatchColors: ['#F6F5EE', '#2B6B5A', '#1D2620'],
  },
] as const;

export const PROFILE_LAYOUTS: readonly ProfileLayoutDefinition[] = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'Balanced studio showcase with clean visual hierarchy.',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Lead with large featured strips beside an architectural bio column.',
  },
  {
    id: 'scrapbook',
    name: 'Scrapbook',
    description: 'Expressive keepsake arrangement with framed memories and notes.',
  },
  {
    id: 'gallery',
    name: 'Gallery',
    description: 'Album-first exhibition layout designed for photo collections.',
  },
  {
    id: 'creator',
    name: 'Creator',
    description: 'Modular studio layout pairing widgets, badges, and curated work.',
  },
] as const;

export const PRESET_BANNERS: readonly PresetBannerDefinition[] = [
  {
    id: 'studio_linen',
    name: 'Studio Linen',
    description: 'Warm daylight paper with subtle rose editorial wash.',
    gradient: 'linear-gradient(125deg, #F5ECE3 0%, #EFE2D8 48%, #E9D3D8 100%)',
    accentColor: '#C4344D',
    inkColor: '#1C1917',
    pattern: 'linen',
  },
  {
    id: 'darkroom_grain',
    name: 'Darkroom Safelight',
    description: 'Velvet charcoal lit by a crimson darkroom glow.',
    gradient: 'linear-gradient(130deg, #161313 0%, #26181B 55%, #3B1A22 100%)',
    accentColor: '#E3536B',
    inkColor: '#F6F2EB',
    pattern: 'grain',
  },
  {
    id: 'lavender_mist',
    name: 'Lavender Mist',
    description: 'Dreamy violet-petal dusk gradient.',
    gradient: 'linear-gradient(125deg, #ECE4F9 0%, #E0D4F7 50%, #F4E6F2 100%)',
    accentColor: '#6741B8',
    inkColor: '#1E172E',
    pattern: 'mist',
  },
  {
    id: 'golden_hour',
    name: 'Golden Hour',
    description: 'Late afternoon amber and peach studio haze.',
    gradient: 'linear-gradient(125deg, #F9E3C8 0%, #F3C8A8 52%, #EAB39B 100%)',
    accentColor: '#9C3E1F',
    inkColor: '#291B15',
    pattern: 'horizon',
  },
  {
    id: 'midnight_arc',
    name: 'Midnight Arc',
    description: 'Deep starlit cobalt with soft celestial horizon.',
    gradient: 'linear-gradient(130deg, #0D1426 0%, #162341 55%, #23335A 100%)',
    accentColor: '#60A5FA',
    inkColor: '#F1F5F9',
    pattern: 'arc',
  },
  {
    id: 'film_contact',
    name: '35mm Contact Sheet',
    description: 'Archival warm sepia backdrop with frame markers.',
    gradient: 'linear-gradient(125deg, #ECE3CE 0%, #DFD1B3 52%, #D4C19F 100%)',
    accentColor: '#8B4924',
    inkColor: '#241F17',
    pattern: 'sprockets',
  },
  {
    id: 'peach_wash',
    name: 'Peach Watercolor',
    description: 'Airy rose-apricot studio backdrop.',
    gradient: 'linear-gradient(125deg, #FDECE2 0%, #F9D9CC 52%, #F3CFC8 100%)',
    accentColor: '#B54726',
    inkColor: '#291B15',
    pattern: 'wash',
  },
  {
    id: 'editorial_grid',
    name: 'Editorial Grid',
    description: 'Architectural gallery stone with crisp registration lines.',
    gradient: 'linear-gradient(125deg, #F4F4F2 0%, #E8E8E4 55%, #DEDED8 100%)',
    accentColor: '#111111',
    inkColor: '#111111',
    pattern: 'grid',
  },
] as const;

export const PROFILE_INTRO_STYLES: readonly ProfileIntroStyleDefinition[] = [
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean horizontal editorial header with crisp typography.',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Magazine-style display name with structured bio framing.',
  },
  {
    id: 'polaroid',
    name: 'Instant Frame',
    description: 'Tactile framed portrait with archival metadata line.',
  },
  {
    id: 'studio_card',
    name: 'Studio Card',
    description: 'Elevated profile card anchored seamlessly over your banner.',
  },
] as const;

export const PROFILE_INTRO_ACCENTS: readonly ProfileIntroAccentDefinition[] = [
  { id: 'none', name: 'None', description: 'Unadorned clean header.' },
  { id: 'film_sprockets', name: 'Film Sprockets', description: 'Subtle 35mm sprocket trim.' },
  { id: 'studio_frame', name: 'Viewfinder Marks', description: 'Camera viewfinder corner ticks.' },
  { id: 'spark_rule', name: 'Editorial Rule', description: 'Fine accent hairline divider.' },
  { id: 'corner_marks', name: 'Crop Marks', description: 'Print registration crop lines.' },
] as const;

export const PROFILE_WIDGET_CATALOG: readonly ProfileWidgetMetadata[] = [
  {
    type: 'about_me',
    label: 'About Me',
    description: 'Share your bio and a short personal studio note.',
    defaultEnabled: true,
    defaultVisibility: 'everyone',
    supportsCustomText: false,
    supportsMaxItems: false,
    maxInstances: 1,
  },
  {
    type: 'featured_photos',
    label: 'Featured Photos',
    description: 'Highlight selected authorized photobooth strips and photos.',
    defaultEnabled: true,
    defaultVisibility: 'everyone',
    supportsCustomText: false,
    supportsMaxItems: true,
    maxInstances: 1,
  },
  {
    type: 'featured_albums',
    label: 'Featured Albums',
    description: 'Curate eligible gallery collections on your profile.',
    defaultEnabled: true,
    defaultVisibility: 'everyone',
    supportsCustomText: false,
    supportsMaxItems: true,
    maxInstances: 1,
  },
  {
    type: 'interests',
    label: 'Interests',
    description: 'Showcase your shared sparks and creative interests.',
    defaultEnabled: true,
    defaultVisibility: 'everyone',
    supportsCustomText: false,
    supportsMaxItems: false,
    maxInstances: 1,
  },
  {
    type: 'favorite_memories',
    label: 'Favorite Memories',
    description: 'Surface your starred keepsakes for authorized viewers.',
    defaultEnabled: false,
    defaultVisibility: 'connections_only',
    supportsCustomText: false,
    supportsMaxItems: true,
    maxInstances: 1,
  },
  {
    type: 'profile_stats',
    label: 'Profile Statistics',
    description: 'Display real, verified counts from your DuetBooth activity.',
    defaultEnabled: true,
    defaultVisibility: 'everyone',
    supportsCustomText: false,
    supportsMaxItems: false,
    maxInstances: 1,
  },
  {
    type: 'achievement_badges',
    label: 'Achievement Badges',
    description: 'Display server-verified milestones earned through real activity.',
    defaultEnabled: true,
    defaultVisibility: 'everyone',
    supportsCustomText: false,
    supportsMaxItems: false,
    maxInstances: 1,
  },
  {
    type: 'custom_text',
    label: 'Custom Text Card',
    description: 'Add a plain-text studio note, favorite quote, or booth prompt.',
    defaultEnabled: false,
    defaultVisibility: 'everyone',
    supportsCustomText: true,
    supportsMaxItems: false,
    maxInstances: MAX_CUSTOM_TEXT_WIDGETS,
  },
] as const;

export const PROFILE_DECORATIONS_CATALOG: readonly ProfileDecorationDefinition[] = [
  {
    id: 'film_roll',
    name: '35mm Film Roll',
    category: 'sticker',
    animated: false,
    defaultScale: 100,
    description: 'Vintage analog canister sticker.',
  },
  {
    id: 'instant_frame',
    name: 'Instant Frame',
    category: 'frame',
    animated: false,
    defaultScale: 100,
    description: 'Miniature instant photo outline.',
  },
  {
    id: 'tape_strip',
    name: 'Washi Tape',
    category: 'sticker',
    animated: false,
    defaultScale: 100,
    description: 'Translucent scrapbook tape strip.',
  },
  {
    id: 'shutter_mark',
    name: 'Aperture Emblem',
    category: 'icon',
    animated: false,
    defaultScale: 95,
    description: 'Crisp camera aperture blade icon.',
  },
  {
    id: 'heart_stamp',
    name: 'Postage Heart',
    category: 'sticker',
    animated: false,
    defaultScale: 90,
    description: 'Perforated studio keepsake stamp.',
  },
  {
    id: 'vintage_ticket',
    name: 'Booth Ticket',
    category: 'sticker',
    animated: false,
    defaultScale: 105,
    description: 'Admit-two photobooth stub.',
  },
  {
    id: 'flower_doodle',
    name: 'Pressed Daisy',
    category: 'sticker',
    animated: false,
    defaultScale: 95,
    description: 'Minimal botanical sketchbook doodle.',
  },
  {
    id: 'date_badge',
    name: 'Studio Seal',
    category: 'icon',
    animated: false,
    defaultScale: 95,
    description: 'Circular archival studio emblem.',
  },
  {
    id: 'corner_bracket',
    name: 'Viewfinder Frame',
    category: 'frame',
    animated: false,
    defaultScale: 110,
    description: 'Geometric framing bracket.',
  },
  {
    id: 'prism_arc',
    name: 'Prism Arc',
    category: 'frame',
    animated: false,
    defaultScale: 110,
    description: 'Soft architectural rainbow arc.',
  },
  {
    id: 'spark_glint',
    name: 'Studio Glint',
    category: 'animated',
    animated: true,
    defaultScale: 90,
    description: 'Subtle pulsing four-point light sparkle.',
  },
  {
    id: 'twinkle_halo',
    name: 'Starlight Cluster',
    category: 'animated',
    animated: true,
    defaultScale: 95,
    description: 'Gentle shimmering star trio.',
  },
] as const;

export const ACHIEVEMENT_BADGES_CATALOG: readonly AchievementBadgeDefinition[] = [
  {
    id: 'first_photobooth',
    name: 'First Photobooth',
    description: 'Captured or saved your first DuetBooth photobooth strip.',
    criteriaLabel: '1 photobooth strip or session',
    icon: 'camera',
  },
  {
    id: 'creative_explorer',
    name: 'Creative Explorer',
    description: 'Customized a strip in the editor or experimented across multiple layouts.',
    criteriaLabel: '1 edited strip or 2 layouts',
    icon: 'sparkles',
  },
  {
    id: 'memory_collector',
    name: 'Memory Collector',
    description: 'Curated at least 5 saved photos in your private gallery.',
    criteriaLabel: '5 active gallery photos',
    icon: 'layers',
  },
  {
    id: 'studio_regular',
    name: 'Studio Regular',
    description: 'Returned across multiple sessions or built a varied strip archive.',
    criteriaLabel: '2 sessions or 3 strips across 2 layouts',
    icon: 'film',
  },
  {
    id: 'community_member',
    name: 'Community Member',
    description: 'Completed your verified adult profile and made a mutual connection.',
    criteriaLabel: 'Verified profile + 1 mutual connection',
    icon: 'users',
  },
] as const;

const THEME_MAP = new Map<string, ProfileThemeDefinition>(
  PROFILE_THEMES.map((t) => [t.id, t]),
);
const LAYOUT_MAP = new Map<string, ProfileLayoutDefinition>(
  PROFILE_LAYOUTS.map((l) => [l.id, l]),
);
const PRESET_BANNER_MAP = new Map<string, PresetBannerDefinition>(
  PRESET_BANNERS.map((b) => [b.id, b]),
);
const INTRO_STYLE_MAP = new Map<string, ProfileIntroStyleDefinition>(
  PROFILE_INTRO_STYLES.map((s) => [s.id, s]),
);
const INTRO_ACCENT_MAP = new Map<string, ProfileIntroAccentDefinition>(
  PROFILE_INTRO_ACCENTS.map((a) => [a.id, a]),
);
const WIDGET_MAP = new Map<string, ProfileWidgetMetadata>(
  PROFILE_WIDGET_CATALOG.map((w) => [w.type, w]),
);
const DECORATION_MAP = new Map<string, ProfileDecorationDefinition>(
  PROFILE_DECORATIONS_CATALOG.map((d) => [d.id, d]),
);

export const VALID_WIDGET_VISIBILITIES: readonly WidgetVisibility[] = [
  'everyone',
  'connections_only',
  'only_me',
] as const;

export const VALID_WIDGET_APPEARANCES: readonly WidgetAppearance[] = [
  'default',
  'elevated',
  'outline',
  'soft',
] as const;

export const VALID_FEATURED_AUDIENCES: readonly FeaturedAudience[] = [
  'connections_only',
  'eligible_discovery',
] as const;

export const VALID_BANNER_TYPES: readonly BannerType[] = ['none', 'preset', 'custom'] as const;

export const VALID_DECORATION_PLACEMENTS: readonly DecorationPlacement[] = [
  'banner',
  'header',
] as const;

export function isValidProfileThemeId(value: unknown): value is ProfileThemeId {
  return typeof value === 'string' && THEME_MAP.has(value);
}

export function resolveProfileTheme(value: unknown): ProfileThemeDefinition {
  if (typeof value === 'string') {
    const matched = THEME_MAP.get(value);
    if (matched) return matched;
  }
  return THEME_MAP.get(DEFAULT_THEME_ID)!;
}

export function isValidProfileLayoutId(value: unknown): value is ProfileLayoutId {
  return typeof value === 'string' && LAYOUT_MAP.has(value);
}

export function resolveProfileLayout(value: unknown): ProfileLayoutDefinition {
  if (typeof value === 'string') {
    const matched = LAYOUT_MAP.get(value);
    if (matched) return matched;
  }
  return LAYOUT_MAP.get(DEFAULT_LAYOUT_ID)!;
}

export function isValidPresetBannerId(value: unknown): value is PresetBannerId {
  return typeof value === 'string' && PRESET_BANNER_MAP.has(value);
}

export function resolvePresetBanner(value: unknown): PresetBannerDefinition | null {
  if (typeof value === 'string') {
    return PRESET_BANNER_MAP.get(value) ?? null;
  }
  return null;
}

export function resolveIntroStyle(value: unknown): ProfileIntroStyleId {
  if (typeof value === 'string' && INTRO_STYLE_MAP.has(value)) {
    return value as ProfileIntroStyleId;
  }
  return DEFAULT_INTRO_STYLE_ID;
}

export function resolveIntroAccent(value: unknown): ProfileIntroAccentId {
  if (typeof value === 'string' && INTRO_ACCENT_MAP.has(value)) {
    return value as ProfileIntroAccentId;
  }
  return DEFAULT_INTRO_ACCENT_ID;
}

export function getDecorationDefinition(id: unknown): ProfileDecorationDefinition | null {
  if (typeof id === 'string') {
    return DECORATION_MAP.get(id) ?? null;
  }
  return null;
}

export function createDefaultProfileWidgets(): ProfileWidgetItem[] {
  return PROFILE_WIDGET_CATALOG.map((meta, index) => ({
    id: `default-${meta.type}`,
    widgetType: meta.type,
    enabled: meta.defaultEnabled,
    sortOrder: index,
    visibility: meta.defaultVisibility,
    appearance: 'default',
    config:
      meta.type === 'custom_text'
        ? { title: 'Studio Note', body: '' }
        : meta.supportsMaxItems
          ? { maxItems: 6 }
          : {},
  }));
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function sanitizePlainText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  // Strip control characters except newlines/tabs, collapse excessive blank lines, and trim.
  const cleaned = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function containsDisallowedMarkup(text: string): boolean {
  return /<\s*\/?\s*(script|iframe|object|embed|style|svg|link|meta|form)\b|javascript\s*:/i.test(
    text,
  );
}

export function validateBannerCrop(input: unknown): BannerCropConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_BANNER_CROP };
  }
  const obj = input as Record<string, unknown>;
  return {
    positionX: clampInt(obj.positionX, 0, 100, DEFAULT_BANNER_CROP.positionX),
    positionY: clampInt(obj.positionY, 0, 100, DEFAULT_BANNER_CROP.positionY),
    zoom: clampInt(obj.zoom, 100, 250, DEFAULT_BANNER_CROP.zoom),
  };
}

export interface ValidationResult<T> {
  ok: true;
  value: T;
}

export interface ValidationError {
  ok: false;
  code: string;
  message: string;
}

export type ValidationOutcome<T> = ValidationResult<T> | ValidationError;

export function validateWidgetsInput(input: unknown): ValidationOutcome<ProfileWidgetItem[]> {
  if (!Array.isArray(input)) {
    return { ok: false, code: 'INVALID_WIDGETS', message: 'Widgets must be provided as a list.' };
  }
  if (input.length > 16) {
    return { ok: false, code: 'TOO_MANY_WIDGETS', message: 'Too many widgets configured.' };
  }

  const instanceCounts = new Map<ProfileWidgetType, number>();
  const normalized: ProfileWidgetItem[] = [];

  for (let i = 0; i < input.length; i += 1) {
    const raw = input[i];
    if (!raw || typeof raw !== 'object') {
      return { ok: false, code: 'INVALID_WIDGET', message: 'Each widget entry must be an object.' };
    }
    const obj = raw as Record<string, unknown>;
    const widgetType = obj.widgetType;
    if (typeof widgetType !== 'string' || !WIDGET_MAP.has(widgetType)) {
      return {
        ok: false,
        code: 'UNKNOWN_WIDGET_TYPE',
        message: `Unsupported widget type: ${String(widgetType)}.`,
      };
    }

    const meta = WIDGET_MAP.get(widgetType)!;
    const count = (instanceCounts.get(meta.type) ?? 0) + 1;
    if (count > meta.maxInstances) {
      return {
        ok: false,
        code: 'WIDGET_LIMIT_EXCEEDED',
        message: `You can include at most ${meta.maxInstances} ${meta.label} widget(s).`,
      };
    }
    instanceCounts.set(meta.type, count);

    const visibility = VALID_WIDGET_VISIBILITIES.includes(obj.visibility as WidgetVisibility)
      ? (obj.visibility as WidgetVisibility)
      : meta.defaultVisibility;

    const appearance = VALID_WIDGET_APPEARANCES.includes(obj.appearance as WidgetAppearance)
      ? (obj.appearance as WidgetAppearance)
      : 'default';

    const rawConfig =
      obj.config && typeof obj.config === 'object' ? (obj.config as Record<string, unknown>) : {};
    const config: ProfileWidgetConfig = {};

    if (meta.supportsCustomText) {
      const titleRaw = typeof rawConfig.title === 'string' ? rawConfig.title : '';
      const bodyRaw = typeof rawConfig.body === 'string' ? rawConfig.body : '';
      if (titleRaw.trim().length > MAX_CUSTOM_WIDGET_TITLE_LENGTH) {
        return {
          ok: false,
          code: 'WIDGET_TITLE_TOO_LONG',
          message: `Custom text card title must be ${MAX_CUSTOM_WIDGET_TITLE_LENGTH} characters or fewer.`,
        };
      }
      if (bodyRaw.trim().length > MAX_CUSTOM_WIDGET_BODY_LENGTH) {
        return {
          ok: false,
          code: 'WIDGET_BODY_TOO_LONG',
          message: `Custom text card body must be ${MAX_CUSTOM_WIDGET_BODY_LENGTH} characters or fewer.`,
        };
      }
      if (containsDisallowedMarkup(titleRaw) || containsDisallowedMarkup(bodyRaw)) {
        return {
          ok: false,
          code: 'DISALLOWED_MARKUP',
          message: 'Embedded scripts and executable HTML are not allowed in profile cards.',
        };
      }
      config.title = sanitizePlainText(titleRaw, MAX_CUSTOM_WIDGET_TITLE_LENGTH) || 'Studio Note';
      config.body = sanitizePlainText(bodyRaw, MAX_CUSTOM_WIDGET_BODY_LENGTH);
    }

    if (meta.supportsMaxItems) {
      config.maxItems = clampInt(rawConfig.maxItems, 2, 12, 6);
    }

    const rawId = typeof obj.id === 'string' && obj.id.trim().length > 0 ? obj.id.trim().slice(0, 64) : `w-${meta.type}-${count}`;
    normalized.push({
      id: rawId,
      widgetType: meta.type,
      enabled: Boolean(obj.enabled),
      sortOrder: i,
      visibility,
      appearance,
      config,
    });
  }

  return { ok: true, value: normalized };
}

export function filterVisibleWidgetsForViewer(
  widgets: readonly ProfileWidgetItem[],
  viewer: { isSelf: boolean; isConnection: boolean },
): ProfileWidgetItem[] {
  return [...widgets]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((widget) => {
      if (!widget.enabled) return false;
      if (viewer.isSelf) return true;
      if (widget.visibility === 'only_me') return false;
      if (widget.visibility === 'connections_only') return viewer.isConnection;
      return true;
    });
}

export function validateDecorationsInput(
  input: unknown,
): ValidationOutcome<ProfileDecorationItem[]> {
  if (!Array.isArray(input)) {
    return {
      ok: false,
      code: 'INVALID_DECORATIONS',
      message: 'Decorations must be provided as a list.',
    };
  }
  if (input.length > MAX_PROFILE_DECORATIONS) {
    return {
      ok: false,
      code: 'TOO_MANY_DECORATIONS',
      message: `You can place up to ${MAX_PROFILE_DECORATIONS} decorative elements on your profile.`,
    };
  }

  const normalized: ProfileDecorationItem[] = [];
  for (let i = 0; i < input.length; i += 1) {
    const raw = input[i];
    if (!raw || typeof raw !== 'object') {
      return {
        ok: false,
        code: 'INVALID_DECORATION',
        message: 'Each decoration entry must be an object.',
      };
    }
    const obj = raw as Record<string, unknown>;
    const decorationId = obj.decorationId;
    if (typeof decorationId !== 'string' || !DECORATION_MAP.has(decorationId)) {
      return {
        ok: false,
        code: 'UNAPPROVED_DECORATION',
        message: 'Only approved DuetBooth stickers and frames can be added.',
      };
    }
    // Explicitly reject any attempt to sneak external asset URLs.
    if (typeof obj.url === 'string' || typeof obj.src === 'string' || typeof obj.assetUrl === 'string') {
      return {
        ok: false,
        code: 'EXTERNAL_ASSET_NOT_ALLOWED',
        message: 'External sticker URLs are not permitted.',
      };
    }

    const placement = VALID_DECORATION_PLACEMENTS.includes(obj.placement as DecorationPlacement)
      ? (obj.placement as DecorationPlacement)
      : 'banner';
    const rawId =
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim().slice(0, 64)
        : `dec-${decorationId}-${i}`;

    normalized.push({
      id: rawId,
      decorationId: decorationId as ProfileDecorationId,
      placement,
      posX: clampInt(obj.posX, 4, 96, 50),
      posY: clampInt(obj.posY, 8, 92, 50),
      scale: clampInt(obj.scale, 50, 200, 100),
      rotation: clampInt(obj.rotation, -45, 45, 0),
      zIndex: clampInt(obj.zIndex, 1, 10, 2),
    });
  }

  return { ok: true, value: normalized };
}

export function validateFeaturedItemsInput(
  input: unknown,
): ValidationOutcome<FeaturedItemInput[]> {
  if (!Array.isArray(input)) {
    return {
      ok: false,
      code: 'INVALID_FEATURED_ITEMS',
      message: 'Featured items must be provided as a list.',
    };
  }
  if (input.length > MAX_FEATURED_ITEMS) {
    return {
      ok: false,
      code: 'TOO_MANY_FEATURED_ITEMS',
      message: `You can feature up to ${MAX_FEATURED_ITEMS} photos and albums.`,
    };
  }

  const seen = new Set<string>();
  const normalized: FeaturedItemInput[] = [];

  for (let i = 0; i < input.length; i += 1) {
    const raw = input[i];
    if (!raw || typeof raw !== 'object') {
      return {
        ok: false,
        code: 'INVALID_FEATURED_ITEM',
        message: 'Each featured item must be an object.',
      };
    }
    const obj = raw as Record<string, unknown>;
    const itemType = obj.itemType;
    if (itemType !== 'photo' && itemType !== 'album') {
      return {
        ok: false,
        code: 'INVALID_FEATURED_ITEM_TYPE',
        message: 'Featured items must be a photo or album.',
      };
    }

    const audience = VALID_FEATURED_AUDIENCES.includes(obj.audience as FeaturedAudience)
      ? (obj.audience as FeaturedAudience)
      : 'connections_only';

    if (itemType === 'photo') {
      const photoId = typeof obj.photoId === 'string' ? obj.photoId.trim() : '';
      if (!/^[0-9a-f-]{32,36}$/i.test(photoId)) {
        return {
          ok: false,
          code: 'INVALID_FEATURED_PHOTO_ID',
          message: 'Featured photo identifier is invalid.',
        };
      }
      const key = `photo:${photoId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      normalized.push({
        itemType: 'photo',
        photoId,
        albumName: null,
        audience,
        sortOrder: normalized.length,
      });
    } else {
      const albumName = sanitizePlainText(obj.albumName, 60);
      if (!albumName) {
        return {
          ok: false,
          code: 'INVALID_FEATURED_ALBUM',
          message: 'Featured album name cannot be empty.',
        };
      }
      const key = `album:${albumName.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      normalized.push({
        itemType: 'album',
        photoId: null,
        albumName,
        audience,
        sortOrder: normalized.length,
      });
    }
  }

  return { ok: true, value: normalized };
}

export function evaluateAchievementBadges(
  facts: VerifiableBadgeFacts,
): EvaluatedAchievementBadge[] {
  const safeSavedBooth = Math.max(0, Math.floor(facts.savedPhotoboothCount));
  const safeSessions = Math.max(0, Math.floor(facts.completedSessionsCount));
  const safeEdited = Math.max(0, Math.floor(facts.editedPhotosCount));
  const safeLayouts = Math.max(0, Math.floor(facts.distinctLayoutsCount));
  const safeActivePhotos = Math.max(0, Math.floor(facts.activePhotosCount));
  const safeConnections = Math.max(0, Math.floor(facts.mutualConnectionsCount));
  const onboarded = Boolean(facts.onboardingCompleted);

  return ACHIEVEMENT_BADGES_CATALOG.map((badge) => {
    switch (badge.id) {
      case 'first_photobooth': {
        const earned = safeSavedBooth >= 1 || safeSessions >= 1;
        return {
          ...badge,
          earned,
          progressCurrent: earned ? 1 : 0,
          progressTarget: 1,
        };
      }
      case 'creative_explorer': {
        const earned = safeEdited >= 1 || safeLayouts >= 2;
        const progressCurrent = earned ? 2 : Math.min(1, safeLayouts);
        return {
          ...badge,
          earned,
          progressCurrent,
          progressTarget: 2,
        };
      }
      case 'memory_collector': {
        const earned = safeActivePhotos >= 5;
        return {
          ...badge,
          earned,
          progressCurrent: Math.min(5, safeActivePhotos),
          progressTarget: 5,
        };
      }
      case 'studio_regular': {
        const earned = safeSessions >= 2 || (safeSavedBooth >= 3 && safeLayouts >= 2);
        const progressCurrent = earned
          ? 2
          : Math.min(1, Math.max(safeSessions, safeSavedBooth >= 3 ? 1 : 0));
        return {
          ...badge,
          earned,
          progressCurrent,
          progressTarget: 2,
        };
      }
      case 'community_member': {
        const earned = onboarded && safeConnections >= 1;
        return {
          ...badge,
          earned,
          progressCurrent: earned ? 2 : onboarded ? 1 : 0,
          progressTarget: 2,
        };
      }
    }
  });
}

export function canViewerSeeFeaturedAudience(params: {
  audience: FeaturedAudience;
  isSelf: boolean;
  isConnection: boolean;
  profileVisibility: 'eligible_discovery' | 'connections_only' | 'hidden';
}): boolean {
  if (params.isSelf) return true;
  if (params.profileVisibility === 'hidden') return false;
  if (params.profileVisibility === 'connections_only') {
    return params.isConnection;
  }
  if (params.audience === 'connections_only') {
    return params.isConnection;
  }
  return true;
}

export function isPhotoEligibleForProfileFeaturing(photo: {
  deletionStatus: string;
  moderationStatus: string;
  captureMode: string;
  coParticipantUserId: string | null;
  viewerUserId: string;
  ownerUserId: string;
  hasExplicitViewerShare?: boolean;
}): boolean {
  if (photo.deletionStatus !== 'active') return false;
  if (photo.moderationStatus !== 'active') return false;
  // Owner can always see their own active featured photo.
  if (photo.viewerUserId === photo.ownerUserId) return true;
  // Dual-capture photos with another participant NEVER appear to third-party viewers
  // unless the viewer is the depicted co-participant or has an explicit active photo share.
  if (photo.captureMode === 'dual' && photo.coParticipantUserId) {
    if (photo.viewerUserId === photo.coParticipantUserId) return true;
    return Boolean(photo.hasExplicitViewerShare);
  }
  return true;
}

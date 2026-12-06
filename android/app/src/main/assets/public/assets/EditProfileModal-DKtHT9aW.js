import { B as Modal, F as Alert, L as Input, P as formatAvailabilityLabel, R as Textarea, V as Button, W as useToast, at as useAuth, it as CONNECTION_INTENT_LABELS, rt as BOOTH_MODE_LABELS, z as Select } from "./index-1IvEd3t8.js";
import { Dt as Grid3x3, Et as Heart, It as Film, J as Plus, Nt as FolderHeart, St as Image, T as Sparkles, V as Save, Y as Pin, Zt as CircleCheck, _t as Layers, in as Camera, mt as LoaderCircle, o as Users, pt as Lock, s as User, tn as Check, un as Award, vn as require_react } from "./vendor-icons-BkaLwKQl.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
import { r as resolveApiUrl } from "./runtime-config-CkkcPJBG.js";
import { a as validateAvatarUrl, c as validateUsername, n as VALID_BOOTH_MODES, o as validateBio, r as VALID_CONNECTION_INTENTS, s as validateDisplayName, t as VALID_AVAILABILITY_STATUSES } from "./validation-C3iBt2mC.js";
import { a as getProfileInitials, i as formatProfileStatCount, r as formatHighlightLabel } from "./profile-view-Dk8kZ8Ad.js";
import { t as AuthenticatedMediaImage } from "./AuthenticatedMediaImage-EmJDp0Gr.js";
// src/lib/profile-layout-engine.ts
var import_react = require_react();
/**
* Returns earned achievement badges eligible for compact display in the profile header.
* Never fabricates or exposes unearned badges in the header bar.
*/
function resolveHeaderEarnedBadges(customization, maxCount = 3) {
	if (!customization.showBadges) return [];
	return customization.badges.filter((b) => b.earned).slice(0, Math.max(0, maxCount));
}
/**
* Determines whether a custom_text widget should be pinned on the Featured Shelf
* (above the profile tabs) rather than rendered inside the About tab.
* Ensures zero duplicate rendering across Featured Shelf and About tab.
*/
function isCustomTextPinnedToShelf(layoutId) {
	return layoutId === "creator" || layoutId === "editorial";
}
/**
* Resolves the optional Featured Shelf sections shown between Highlights and Profile Tabs.
* Strictly hides empty sections (0 featured strips, 0 featured albums, blank custom notes)
* identically in both the Customization Studio preview and the saved profile.
*/
function resolveFeaturedShelfSections(customization, layoutId) {
	const enabled = [...customization.widgets].filter((w) => w.enabled).sort((a, b) => a.sortOrder - b.sortOrder);
	const sections = [];
	const pinCustomText = isCustomTextPinnedToShelf(layoutId);
	let pinnedCustomCount = 0;
	for (const widget of enabled) if (widget.widgetType === "featured_photos") {
		if (customization.featuredPhotos.length > 0) sections.push({
			widget,
			kind: "featured_photos"
		});
	} else if (widget.widgetType === "featured_albums") {
		if (customization.featuredAlbums.length > 0) sections.push({
			widget,
			kind: "featured_albums"
		});
	} else if (widget.widgetType === "custom_text" && pinCustomText && pinnedCustomCount === 0) {
		if ((widget.config.body ?? "").trim().length > 0) {
			sections.push({
				widget,
				kind: "custom_text"
			});
			pinnedCustomCount += 1;
		}
	}
	const priorityOrder = {
		classic: [
			"featured_photos",
			"featured_albums",
			"custom_text"
		],
		editorial: [
			"featured_photos",
			"custom_text",
			"featured_albums"
		],
		scrapbook: [
			"featured_photos",
			"featured_albums",
			"custom_text"
		],
		gallery: [
			"featured_albums",
			"featured_photos",
			"custom_text"
		],
		creator: [
			"custom_text",
			"featured_photos",
			"featured_albums"
		]
	};
	const order = priorityOrder[layoutId] ?? priorityOrder.classic;
	return [...sections].sort((a, b) => {
		const ai = order.indexOf(a.kind);
		const bi = order.indexOf(b.kind);
		if (ai !== bi) return ai - bi;
		return a.widget.sortOrder - b.widget.sortOrder;
	});
}
/**
* Resolves the ordered list of information-heavy widgets rendered inside the `About` tab.
* Respects widget enabled state, user ordering, non-empty content rules, and prevents
* duplicating any Custom Text card already pinned on the Featured Shelf.
*/
function resolveAboutTabWidgets(customization, layoutId, options) {
	const shelfIds = new Set(resolveFeaturedShelfSections(customization, layoutId).map((s) => s.widget.id));
	const earnedBadgesCount = customization.badges.filter((b) => b.earned).length;
	return [...customization.widgets].filter((widget) => {
		if (!widget.enabled) return false;
		if (shelfIds.has(widget.id)) return false;
		switch (widget.widgetType) {
			case "featured_photos":
			case "featured_albums": return false;
			case "about_me":
			case "interests":
			case "profile_stats": return true;
			case "favorite_memories": return customization.favoriteMemories.length > 0;
			case "achievement_badges":
				if (!customization.showBadges) return false;
				return options.isOwnProfile ? customization.badges.length > 0 : earnedBadgesCount > 0;
			case "custom_text": return (widget.config.body ?? "").trim().length > 0;
			default: return false;
		}
	}).sort((a, b) => a.sortOrder - b.sortOrder);
}
/**
* Determines whether the Highlights row should be displayed.
* Hides empty highlight rows for visitors and inside the Studio preview when 0 highlights exist,
* while keeping the "+ New" creation affordance on the owner's live profile.
*/
function shouldShowHighlightsRow(params) {
	return params.highlightsCount > 0 || params.canAddHighlight;
}
/**
* Returns the most relevant preview tab when a user switches tool categories
* in Profile Customization Studio. Users can still manually click any tab at any time.
*/
function getRecommendedPreviewTabForStudioCategory(category) {
	if (category === "widgets" || category === "badges") return "about";
	return "strips";
}
/**
* Shared theme token overrides so every nested component (header, highlights,
* featured shelf, tabs, photo grid, empty states, About cards) inherits the
* active profile theme from a single authoritative token map.
*/
function buildProfileThemeCssVars(theme) {
	return {
		"--color-ink": theme.ink,
		"--color-ink-secondary": theme.inkSecondary,
		"--color-muted": theme.muted,
		"--color-surface": theme.surfaceBg,
		"--color-subtle": theme.subtleBg,
		"--color-canvas": theme.canvasBg,
		"--color-hairline": theme.border,
		"--color-hairline-strong": theme.border,
		"--profile-accent": theme.accent,
		"--profile-accent-ink": theme.accentInk
	};
}
function getProfilePatternStyle(theme) {
	switch (theme.pattern) {
		case "dots": return {
			backgroundImage: `radial-gradient(${theme.border} 1px, transparent 1px)`,
			backgroundSize: "20px 20px"
		};
		case "grid": return {
			backgroundImage: `linear-gradient(to right, ${theme.border}55 1px, transparent 1px), linear-gradient(to bottom, ${theme.border}55 1px, transparent 1px)`,
			backgroundSize: "36px 36px"
		};
		case "notebook": return {
			backgroundImage: `linear-gradient(to bottom, transparent 27px, ${theme.border}80 28px)`,
			backgroundSize: "100% 28px"
		};
		case "starlight": return {
			backgroundImage: "radial-gradient(rgba(147, 197, 253, 0.16) 1px, transparent 1px)",
			backgroundSize: "28px 28px"
		};
		case "warm_glow": return { backgroundImage: `radial-gradient(circle at 88% 8%, ${theme.accent}18 0%, transparent 45%)` };
		default: return {};
	}
}
function getProfileCardRadiusClass(theme) {
	if (theme.cardStyle === "hairline") return "rounded-md";
	if (theme.cardStyle === "soft" || theme.cardStyle === "scrapbook") return "rounded-2xl";
	return "rounded-xl";
}
function getWidgetAppearanceStyle(theme, appearance) {
	switch (appearance) {
		case "elevated": return {
			backgroundColor: theme.surfaceBg,
			borderColor: theme.border,
			boxShadow: theme.isDark ? "0 10px 28px rgba(0, 0, 0, 0.35)" : "0 8px 24px rgba(28, 25, 23, 0.07)"
		};
		case "outline": return {
			backgroundColor: "transparent",
			borderColor: theme.border
		};
		case "soft": return {
			backgroundColor: theme.subtleBg,
			borderColor: theme.border
		};
		default: return {
			backgroundColor: theme.surfaceBg,
			borderColor: theme.border
		};
	}
}
/**
* Returns banner height Tailwind classes tailored to the selected layout template
* and preview viewport mode.
*/
function getBannerHeightClass(layoutId, isMobilePreview) {
	if (isMobilePreview) {
		if (layoutId === "editorial") return "h-40";
		if (layoutId === "scrapbook") return "h-36";
		return "h-28";
	}
	if (layoutId === "editorial") return "h-48 sm:h-60";
	if (layoutId === "scrapbook") return "h-44 sm:h-52";
	if (layoutId === "gallery") return "h-36 sm:h-44";
	return "h-36 sm:h-48";
}
// src/lib/profile-customization.ts
var DEFAULT_THEME_ID = "warm_studio";
var DEFAULT_LAYOUT_ID = "classic";
var DEFAULT_INTRO_STYLE_ID = "minimal";
var DEFAULT_INTRO_ACCENT_ID = "none";
var DEFAULT_BANNER_CROP = {
	positionX: 50,
	positionY: 50,
	zoom: 100
};
var PROFILE_THEMES = [
	{
		id: "warm_studio",
		name: "Warm Studio",
		tagline: "Editorial alabaster paper with signature studio crimson.",
		isDark: false,
		canvasBg: "#FAF7F2",
		surfaceBg: "#FFFFFF",
		subtleBg: "#F2ECE4",
		ink: "#1C1917",
		inkSecondary: "#4E4944",
		muted: "#736C65",
		accent: "#C4344D",
		accentInk: "#FFFFFF",
		border: "#E6DDD3",
		cardStyle: "studio",
		pattern: "none",
		swatchColors: [
			"#FAF7F2",
			"#C4344D",
			"#1C1917"
		]
	},
	{
		id: "darkroom",
		name: "Darkroom",
		tagline: "Obsidian safelight gallery built for luminous strips.",
		isDark: true,
		canvasBg: "#121010",
		surfaceBg: "#1B1817",
		subtleBg: "#262220",
		ink: "#F6F2EB",
		inkSecondary: "#C8C0B6",
		muted: "#9D9389",
		accent: "#E3536B",
		accentInk: "#FFFFFF",
		border: "#322D2B",
		cardStyle: "editorial",
		pattern: "grain",
		swatchColors: [
			"#121010",
			"#E3536B",
			"#F6F2EB"
		]
	},
	{
		id: "lavender_dream",
		name: "Lavender Dream",
		tagline: "Airy lilac stationery paired with rich iris ink.",
		isDark: false,
		canvasBg: "#F5F2FA",
		surfaceBg: "#FFFFFF",
		subtleBg: "#ECE5F7",
		ink: "#1E172E",
		inkSecondary: "#4B4163",
		muted: "#6A5E82",
		accent: "#6741B8",
		accentInk: "#FFFFFF",
		border: "#DDD3EE",
		cardStyle: "soft",
		pattern: "dots",
		swatchColors: [
			"#F5F2FA",
			"#6741B8",
			"#1E172E"
		]
	},
	{
		id: "soft_peach",
		name: "Soft Peach",
		tagline: "Sun-warmed apricot cardstock with terracotta accents.",
		isDark: false,
		canvasBg: "#FDF5EF",
		surfaceBg: "#FFFFFF",
		subtleBg: "#F8E8DD",
		ink: "#291B15",
		inkSecondary: "#5F4438",
		muted: "#7A5D50",
		accent: "#B54726",
		accentInk: "#FFFFFF",
		border: "#EDD7C9",
		cardStyle: "soft",
		pattern: "warm_glow",
		swatchColors: [
			"#FDF5EF",
			"#B54726",
			"#291B15"
		]
	},
	{
		id: "midnight",
		name: "Midnight",
		tagline: "Deep twilight indigo with crisp moonlight contrast.",
		isDark: true,
		canvasBg: "#0E1320",
		surfaceBg: "#161E31",
		subtleBg: "#1F2A42",
		ink: "#F1F5F9",
		inkSecondary: "#CBD5E1",
		muted: "#94A3B8",
		accent: "#60A5FA",
		accentInk: "#0A101D",
		border: "#2B3854",
		cardStyle: "editorial",
		pattern: "starlight",
		swatchColors: [
			"#0E1320",
			"#60A5FA",
			"#F1F5F9"
		]
	},
	{
		id: "minimal_editorial",
		name: "Minimal Editorial",
		tagline: "Monochrome print zine with razor-sharp hairlines.",
		isDark: false,
		canvasBg: "#FFFFFF",
		surfaceBg: "#FFFFFF",
		subtleBg: "#F5F5F4",
		ink: "#111111",
		inkSecondary: "#444444",
		muted: "#666666",
		accent: "#111111",
		accentInk: "#FFFFFF",
		border: "#E0E0DE",
		cardStyle: "hairline",
		pattern: "grid",
		swatchColors: [
			"#FFFFFF",
			"#111111",
			"#E0E0DE"
		]
	},
	{
		id: "vintage_film",
		name: "Vintage Film",
		tagline: "Archival 35mm contact sheet in warm sepia and amber.",
		isDark: false,
		canvasBg: "#F4EFE1",
		surfaceBg: "#FBF8EF",
		subtleBg: "#EAE1CC",
		ink: "#241F17",
		inkSecondary: "#524A3C",
		muted: "#6D6353",
		accent: "#8B4924",
		accentInk: "#FBF8EF",
		border: "#D6CBB3",
		cardStyle: "film",
		pattern: "sprockets",
		swatchColors: [
			"#F4EFE1",
			"#8B4924",
			"#241F17"
		]
	},
	{
		id: "pastel_scrapbook",
		name: "Pastel Scrapbook",
		tagline: "Tactile sage-and-cream notebook made for keepsakes.",
		isDark: false,
		canvasBg: "#F6F5EE",
		surfaceBg: "#FFFDF9",
		subtleBg: "#EBF1EC",
		ink: "#1D2620",
		inkSecondary: "#45544B",
		muted: "#5F7065",
		accent: "#2B6B5A",
		accentInk: "#FFFFFF",
		border: "#D6E1D8",
		cardStyle: "scrapbook",
		pattern: "notebook",
		swatchColors: [
			"#F6F5EE",
			"#2B6B5A",
			"#1D2620"
		]
	}
];
var PROFILE_LAYOUTS = [
	{
		id: "classic",
		name: "Classic",
		description: "Balanced studio showcase with clean visual hierarchy."
	},
	{
		id: "editorial",
		name: "Editorial",
		description: "Lead with large featured strips beside an architectural bio column."
	},
	{
		id: "scrapbook",
		name: "Scrapbook",
		description: "Expressive keepsake arrangement with framed memories and notes."
	},
	{
		id: "gallery",
		name: "Gallery",
		description: "Album-first exhibition layout designed for photo collections."
	},
	{
		id: "creator",
		name: "Creator",
		description: "Modular studio layout pairing widgets, badges, and curated work."
	}
];
var PRESET_BANNERS = [
	{
		id: "studio_linen",
		name: "Studio Linen",
		description: "Warm daylight paper with subtle rose editorial wash.",
		gradient: "linear-gradient(125deg, #F5ECE3 0%, #EFE2D8 48%, #E9D3D8 100%)",
		accentColor: "#C4344D",
		inkColor: "#1C1917",
		pattern: "linen"
	},
	{
		id: "darkroom_grain",
		name: "Darkroom Safelight",
		description: "Velvet charcoal lit by a crimson darkroom glow.",
		gradient: "linear-gradient(130deg, #161313 0%, #26181B 55%, #3B1A22 100%)",
		accentColor: "#E3536B",
		inkColor: "#F6F2EB",
		pattern: "grain"
	},
	{
		id: "lavender_mist",
		name: "Lavender Mist",
		description: "Dreamy violet-petal dusk gradient.",
		gradient: "linear-gradient(125deg, #ECE4F9 0%, #E0D4F7 50%, #F4E6F2 100%)",
		accentColor: "#6741B8",
		inkColor: "#1E172E",
		pattern: "mist"
	},
	{
		id: "golden_hour",
		name: "Golden Hour",
		description: "Late afternoon amber and peach studio haze.",
		gradient: "linear-gradient(125deg, #F9E3C8 0%, #F3C8A8 52%, #EAB39B 100%)",
		accentColor: "#9C3E1F",
		inkColor: "#291B15",
		pattern: "horizon"
	},
	{
		id: "midnight_arc",
		name: "Midnight Arc",
		description: "Deep starlit cobalt with soft celestial horizon.",
		gradient: "linear-gradient(130deg, #0D1426 0%, #162341 55%, #23335A 100%)",
		accentColor: "#60A5FA",
		inkColor: "#F1F5F9",
		pattern: "arc"
	},
	{
		id: "film_contact",
		name: "35mm Contact Sheet",
		description: "Archival warm sepia backdrop with frame markers.",
		gradient: "linear-gradient(125deg, #ECE3CE 0%, #DFD1B3 52%, #D4C19F 100%)",
		accentColor: "#8B4924",
		inkColor: "#241F17",
		pattern: "sprockets"
	},
	{
		id: "peach_wash",
		name: "Peach Watercolor",
		description: "Airy rose-apricot studio backdrop.",
		gradient: "linear-gradient(125deg, #FDECE2 0%, #F9D9CC 52%, #F3CFC8 100%)",
		accentColor: "#B54726",
		inkColor: "#291B15",
		pattern: "wash"
	},
	{
		id: "editorial_grid",
		name: "Editorial Grid",
		description: "Architectural gallery stone with crisp registration lines.",
		gradient: "linear-gradient(125deg, #F4F4F2 0%, #E8E8E4 55%, #DEDED8 100%)",
		accentColor: "#111111",
		inkColor: "#111111",
		pattern: "grid"
	}
];
var PROFILE_INTRO_STYLES = [
	{
		id: "minimal",
		name: "Minimal",
		description: "Clean horizontal editorial header with crisp typography."
	},
	{
		id: "editorial",
		name: "Editorial",
		description: "Magazine-style display name with structured bio framing."
	},
	{
		id: "polaroid",
		name: "Instant Frame",
		description: "Tactile framed portrait with archival metadata line."
	},
	{
		id: "studio_card",
		name: "Studio Card",
		description: "Elevated profile card anchored seamlessly over your banner."
	}
];
var PROFILE_INTRO_ACCENTS = [
	{
		id: "none",
		name: "None",
		description: "Unadorned clean header."
	},
	{
		id: "film_sprockets",
		name: "Film Sprockets",
		description: "Subtle 35mm sprocket trim."
	},
	{
		id: "studio_frame",
		name: "Viewfinder Marks",
		description: "Camera viewfinder corner ticks."
	},
	{
		id: "spark_rule",
		name: "Editorial Rule",
		description: "Fine accent hairline divider."
	},
	{
		id: "corner_marks",
		name: "Crop Marks",
		description: "Print registration crop lines."
	}
];
var PROFILE_WIDGET_CATALOG = [
	{
		type: "about_me",
		label: "About Me",
		description: "Share your bio and a short personal studio note.",
		defaultEnabled: true,
		defaultVisibility: "everyone",
		supportsCustomText: false,
		supportsMaxItems: false,
		maxInstances: 1
	},
	{
		type: "featured_photos",
		label: "Featured Photos",
		description: "Highlight selected authorized photobooth strips and photos.",
		defaultEnabled: true,
		defaultVisibility: "everyone",
		supportsCustomText: false,
		supportsMaxItems: true,
		maxInstances: 1
	},
	{
		type: "featured_albums",
		label: "Featured Albums",
		description: "Curate eligible gallery collections on your profile.",
		defaultEnabled: true,
		defaultVisibility: "everyone",
		supportsCustomText: false,
		supportsMaxItems: true,
		maxInstances: 1
	},
	{
		type: "interests",
		label: "Interests",
		description: "Showcase your shared sparks and creative interests.",
		defaultEnabled: true,
		defaultVisibility: "everyone",
		supportsCustomText: false,
		supportsMaxItems: false,
		maxInstances: 1
	},
	{
		type: "favorite_memories",
		label: "Favorite Memories",
		description: "Surface your starred keepsakes for authorized viewers.",
		defaultEnabled: false,
		defaultVisibility: "connections_only",
		supportsCustomText: false,
		supportsMaxItems: true,
		maxInstances: 1
	},
	{
		type: "profile_stats",
		label: "Profile Statistics",
		description: "Display real, verified counts from your DuetBooth activity.",
		defaultEnabled: true,
		defaultVisibility: "everyone",
		supportsCustomText: false,
		supportsMaxItems: false,
		maxInstances: 1
	},
	{
		type: "achievement_badges",
		label: "Achievement Badges",
		description: "Display server-verified milestones earned through real activity.",
		defaultEnabled: true,
		defaultVisibility: "everyone",
		supportsCustomText: false,
		supportsMaxItems: false,
		maxInstances: 1
	},
	{
		type: "custom_text",
		label: "Custom Text Card",
		description: "Add a plain-text studio note, favorite quote, or booth prompt.",
		defaultEnabled: false,
		defaultVisibility: "everyone",
		supportsCustomText: true,
		supportsMaxItems: false,
		maxInstances: 2
	}
];
var PROFILE_DECORATIONS_CATALOG = [
	{
		id: "film_roll",
		name: "35mm Film Roll",
		category: "sticker",
		animated: false,
		defaultScale: 100,
		description: "Vintage analog canister sticker."
	},
	{
		id: "instant_frame",
		name: "Instant Frame",
		category: "frame",
		animated: false,
		defaultScale: 100,
		description: "Miniature instant photo outline."
	},
	{
		id: "tape_strip",
		name: "Washi Tape",
		category: "sticker",
		animated: false,
		defaultScale: 100,
		description: "Translucent scrapbook tape strip."
	},
	{
		id: "shutter_mark",
		name: "Aperture Emblem",
		category: "icon",
		animated: false,
		defaultScale: 95,
		description: "Crisp camera aperture blade icon."
	},
	{
		id: "heart_stamp",
		name: "Postage Heart",
		category: "sticker",
		animated: false,
		defaultScale: 90,
		description: "Perforated studio keepsake stamp."
	},
	{
		id: "vintage_ticket",
		name: "Booth Ticket",
		category: "sticker",
		animated: false,
		defaultScale: 105,
		description: "Admit-two photobooth stub."
	},
	{
		id: "flower_doodle",
		name: "Pressed Daisy",
		category: "sticker",
		animated: false,
		defaultScale: 95,
		description: "Minimal botanical sketchbook doodle."
	},
	{
		id: "date_badge",
		name: "Studio Seal",
		category: "icon",
		animated: false,
		defaultScale: 95,
		description: "Circular archival studio emblem."
	},
	{
		id: "corner_bracket",
		name: "Viewfinder Frame",
		category: "frame",
		animated: false,
		defaultScale: 110,
		description: "Geometric framing bracket."
	},
	{
		id: "prism_arc",
		name: "Prism Arc",
		category: "frame",
		animated: false,
		defaultScale: 110,
		description: "Soft architectural rainbow arc."
	},
	{
		id: "spark_glint",
		name: "Studio Glint",
		category: "animated",
		animated: true,
		defaultScale: 90,
		description: "Subtle pulsing four-point light sparkle."
	},
	{
		id: "twinkle_halo",
		name: "Starlight Cluster",
		category: "animated",
		animated: true,
		defaultScale: 95,
		description: "Gentle shimmering star trio."
	}
];
var THEME_MAP = new Map(PROFILE_THEMES.map((t) => [t.id, t]));
var LAYOUT_MAP = new Map(PROFILE_LAYOUTS.map((l) => [l.id, l]));
var PRESET_BANNER_MAP = new Map(PRESET_BANNERS.map((b) => [b.id, b]));
var INTRO_STYLE_MAP = new Map(PROFILE_INTRO_STYLES.map((s) => [s.id, s]));
var INTRO_ACCENT_MAP = new Map(PROFILE_INTRO_ACCENTS.map((a) => [a.id, a]));
new Map(PROFILE_WIDGET_CATALOG.map((w) => [w.type, w]));
new Map(PROFILE_DECORATIONS_CATALOG.map((d) => [d.id, d]));
function resolveProfileTheme(value) {
	if (typeof value === "string") {
		const matched = THEME_MAP.get(value);
		if (matched) return matched;
	}
	return THEME_MAP.get(DEFAULT_THEME_ID);
}
function resolveProfileLayout(value) {
	if (typeof value === "string") {
		const matched = LAYOUT_MAP.get(value);
		if (matched) return matched;
	}
	return LAYOUT_MAP.get(DEFAULT_LAYOUT_ID);
}
function resolvePresetBanner(value) {
	if (typeof value === "string") return PRESET_BANNER_MAP.get(value) ?? null;
	return null;
}
function resolveIntroStyle(value) {
	if (typeof value === "string" && INTRO_STYLE_MAP.has(value)) return value;
	return DEFAULT_INTRO_STYLE_ID;
}
function resolveIntroAccent(value) {
	if (typeof value === "string" && INTRO_ACCENT_MAP.has(value)) return value;
	return DEFAULT_INTRO_ACCENT_ID;
}
function createDefaultProfileWidgets() {
	return PROFILE_WIDGET_CATALOG.map((meta, index) => ({
		id: `default-${meta.type}`,
		widgetType: meta.type,
		enabled: meta.defaultEnabled,
		sortOrder: index,
		visibility: meta.defaultVisibility,
		appearance: "default",
		config: meta.type === "custom_text" ? {
			title: "Studio Note",
			body: ""
		} : meta.supportsMaxItems ? { maxItems: 6 } : {}
	}));
}
// src/components/profile/ProfileDecorationArt.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* Curated inline vector SVG artwork for Profile Customization 2.0.
* Zero external URLs; subtle animated elements honor prefers-reduced-motion via Tailwind motion-safe.
*/
function ProfileDecorationArt({ decorationId, accentColor, inkColor, className = "w-12 h-12" }) {
	switch (decorationId) {
		case "film_roll": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "10",
					y: "14",
					width: "26",
					height: "38",
					rx: "4",
					fill: inkColor,
					opacity: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "15",
					y: "9",
					width: "16",
					height: "5",
					rx: "2",
					fill: accentColor
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "14",
					y: "21",
					width: "18",
					height: "22",
					rx: "2",
					fill: accentColor,
					opacity: "0.92"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M36 22H52C54 22 55 23 55 25V41C55 43 54 44 52 44H36V22Z",
					fill: inkColor,
					opacity: "0.82"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "40",
					y: "25",
					width: "4",
					height: "3",
					rx: "0.8",
					fill: "#FFFFFF",
					opacity: "0.85"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "47",
					y: "25",
					width: "4",
					height: "3",
					rx: "0.8",
					fill: "#FFFFFF",
					opacity: "0.85"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "40",
					y: "38",
					width: "4",
					height: "3",
					rx: "0.8",
					fill: "#FFFFFF",
					opacity: "0.85"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "47",
					y: "38",
					width: "4",
					height: "3",
					rx: "0.8",
					fill: "#FFFFFF",
					opacity: "0.85"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
					x: "17",
					y: "35",
					fill: "#FFFFFF",
					fontSize: "8",
					fontWeight: "700",
					fontFamily: "monospace",
					children: "35"
				})
			]
		});
		case "instant_frame": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "10",
					y: "8",
					width: "44",
					height: "48",
					rx: "3",
					fill: "#FFFFFF",
					stroke: inkColor,
					strokeWidth: "2",
					strokeOpacity: "0.35"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "15",
					y: "13",
					width: "34",
					height: "31",
					rx: "1.5",
					fill: accentColor,
					opacity: "0.22"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "26",
					cy: "24",
					r: "4",
					fill: accentColor,
					opacity: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M16 42L26 31L34 38L40 33L48 42H16Z",
					fill: inkColor,
					opacity: "0.45"
				})
			]
		});
		case "tape_strip": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 72 32",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M4 6L68 4L65 26L7 28L4 6Z",
					fill: accentColor,
					fillOpacity: "0.32",
					stroke: accentColor,
					strokeOpacity: "0.55",
					strokeWidth: "1.5"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "14",
					y1: "12",
					x2: "58",
					y2: "11",
					stroke: inkColor,
					strokeOpacity: "0.2",
					strokeDasharray: "3 4"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "14",
					y1: "20",
					x2: "56",
					y2: "19",
					stroke: inkColor,
					strokeOpacity: "0.2",
					strokeDasharray: "3 4"
				})
			]
		});
		case "shutter_mark": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "32",
					cy: "32",
					r: "24",
					stroke: inkColor,
					strokeWidth: "2.5",
					strokeOpacity: "0.75"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "32",
					cy: "32",
					r: "9",
					stroke: accentColor,
					strokeWidth: "2.5"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M32 8L41 26M53 20L39 36M53 44L32 41M32 56L23 38M11 44L25 28M11 20L32 23",
					stroke: inkColor,
					strokeWidth: "2",
					strokeOpacity: "0.65",
					strokeLinecap: "round"
				})
			]
		});
		case "heart_stamp": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "10",
				y: "10",
				width: "44",
				height: "44",
				rx: "4",
				fill: "#FFFFFF",
				fillOpacity: "0.92",
				stroke: accentColor,
				strokeWidth: "2.2",
				strokeDasharray: "4 3"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M32 43C32 43 19 34.8 19 25.8C19 21.8 22.1 19 25.8 19C28.3 19 30.6 20.4 32 22.5C33.4 20.4 35.7 19 38.2 19C41.9 19 45 21.8 45 25.8C45 34.8 32 43 32 43Z",
				fill: accentColor
			})]
		});
		case "vintage_ticket": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 76 44",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M6 8H70V17C67 17 65 19.2 65 22C65 24.8 67 27 70 27V36H6V27C9 27 11 24.8 11 22C11 19.2 9 17 6 17V8Z",
					fill: "#FFFFFF",
					fillOpacity: "0.92",
					stroke: inkColor,
					strokeWidth: "2",
					strokeOpacity: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "22",
					y1: "10",
					x2: "22",
					y2: "34",
					stroke: accentColor,
					strokeWidth: "1.5",
					strokeDasharray: "3 3"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
					x: "29",
					y: "21",
					fill: inkColor,
					fontSize: "7.5",
					fontWeight: "700",
					fontFamily: "monospace",
					children: "DUET"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
					x: "29",
					y: "30",
					fill: accentColor,
					fontSize: "7",
					fontWeight: "700",
					fontFamily: "monospace",
					children: "ADMIT 02"
				})
			]
		});
		case "flower_doodle": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
					fill: accentColor,
					opacity: "0.85",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "32",
							cy: "15",
							rx: "6",
							ry: "10"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "32",
							cy: "49",
							rx: "6",
							ry: "10"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "15",
							cy: "32",
							rx: "10",
							ry: "6"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "49",
							cy: "32",
							rx: "10",
							ry: "6"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "20",
							cy: "20",
							rx: "6",
							ry: "9",
							transform: "rotate(-45 20 20)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "44",
							cy: "44",
							rx: "6",
							ry: "9",
							transform: "rotate(-45 44 44)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "44",
							cy: "20",
							rx: "6",
							ry: "9",
							transform: "rotate(45 44 20)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
							cx: "20",
							cy: "44",
							rx: "6",
							ry: "9",
							transform: "rotate(45 20 44)"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "32",
					cy: "32",
					r: "8",
					fill: "#FFFFFF",
					stroke: inkColor,
					strokeWidth: "2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "32",
					cy: "32",
					r: "3.5",
					fill: inkColor
				})
			]
		});
		case "date_badge": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "32",
					cy: "32",
					r: "24",
					stroke: accentColor,
					strokeWidth: "2",
					strokeDasharray: "3 2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "32",
					cy: "32",
					r: "19",
					stroke: inkColor,
					strokeWidth: "1.5",
					strokeOpacity: "0.65"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
					x: "32",
					y: "29",
					textAnchor: "middle",
					fill: inkColor,
					fontSize: "7",
					fontWeight: "700",
					fontFamily: "monospace",
					children: "STUDIO"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
					x: "32",
					y: "39",
					textAnchor: "middle",
					fill: accentColor,
					fontSize: "7.5",
					fontWeight: "700",
					fontFamily: "monospace",
					children: "BOOTH"
				})
			]
		});
		case "corner_bracket": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M10 24V10H24",
					stroke: accentColor,
					strokeWidth: "3.5",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M54 24V10H40",
					stroke: inkColor,
					strokeWidth: "2.5",
					strokeOpacity: "0.65",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M10 40V54H24",
					stroke: inkColor,
					strokeWidth: "2.5",
					strokeOpacity: "0.65",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M54 40V54H40",
					stroke: accentColor,
					strokeWidth: "3.5",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "32",
					cy: "32",
					r: "3",
					fill: accentColor
				})
			]
		});
		case "prism_arc": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 72 44",
			fill: "none",
			className,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M10 38C10 22.5 21.6 10 36 10C50.4 10 62 22.5 62 38",
					stroke: accentColor,
					strokeWidth: "4",
					strokeLinecap: "round",
					opacity: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M18 38C18 27 26 18 36 18C46 18 54 27 54 38",
					stroke: inkColor,
					strokeWidth: "3",
					strokeLinecap: "round",
					opacity: "0.55"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M26 38C26 31.8 30.5 27 36 27C41.5 27 46 31.8 46 38",
					stroke: accentColor,
					strokeWidth: "2.5",
					strokeLinecap: "round",
					opacity: "0.5"
				})
			]
		});
		case "spark_glint": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className: `${className} motion-safe:animate-pulse`,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M32 6L36.8 25.2L56 30L36.8 34.8L32 54L27.2 34.8L8 30L27.2 25.2L32 6Z",
					fill: accentColor
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "50",
					cy: "15",
					r: "3",
					fill: inkColor,
					opacity: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "15",
					cy: "48",
					r: "2.5",
					fill: accentColor,
					opacity: "0.7"
				})
			]
		});
		case "twinkle_halo": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 64 64",
			fill: "none",
			className: `${className} motion-safe:animate-pulse`,
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M24 12L26.8 21.2L36 24L26.8 26.8L24 36L21.2 26.8L12 24L21.2 21.2L24 12Z",
					fill: accentColor
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M46 28L47.8 34.2L54 36L47.8 37.8L46 44L44.2 37.8L38 36L44.2 34.2L46 28Z",
					fill: inkColor,
					opacity: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M32 42L33.4 46.6L38 48L33.4 49.4L32 54L30.6 49.4L26 48L30.6 46.6L32 42Z",
					fill: accentColor,
					opacity: "0.75"
				})
			]
		});
	}
}
// src/components/profile/ProfileHeader.tsx
function BadgeGlyph({ icon, color }) {
	const props = {
		className: "w-3.5 h-3.5 shrink-0",
		style: { color },
		"aria-hidden": true
	};
	switch (icon) {
		case "camera": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { ...props });
		case "sparkles": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { ...props });
		case "layers": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { ...props });
		case "film": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { ...props });
		case "users": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { ...props });
	}
}
function DecorationLayer({ decorations, theme, interactive }) {
	const layerRef = (0, import_react.useRef)(null);
	const draggingIdRef = (0, import_react.useRef)(null);
	if (decorations.length === 0) return null;
	const updatePointerPos = (id, clientX, clientY) => {
		const rect = layerRef.current?.getBoundingClientRect();
		if (!rect || rect.width <= 0 || rect.height <= 0 || !interactive) return;
		const x = Math.round((clientX - rect.left) / rect.width * 100);
		const y = Math.round((clientY - rect.top) / rect.height * 100);
		interactive.onMove(id, Math.max(4, Math.min(96, x)), Math.max(8, Math.min(92, y)));
	};
	const handlePointerDown = (e, item) => {
		if (!interactive) return;
		e.stopPropagation();
		draggingIdRef.current = item.id;
		interactive.onSelect(item.id);
		e.currentTarget.setPointerCapture(e.pointerId);
	};
	const handlePointerMove = (e, item) => {
		if (!interactive || draggingIdRef.current !== item.id) return;
		updatePointerPos(item.id, e.clientX, e.clientY);
	};
	const handlePointerUp = (e, item) => {
		if (draggingIdRef.current === item.id) {
			draggingIdRef.current = null;
			if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: layerRef,
		className: "absolute inset-0 overflow-hidden pointer-events-none",
		"aria-label": "Profile decorative elements",
		children: decorations.map((item) => {
			const isSelected = interactive?.selectedId === item.id;
			const style = {
				left: `${item.posX}%`,
				top: `${item.posY}%`,
				zIndex: item.zIndex,
				transform: `translate(-50%, -50%) scale(${item.scale / 100}) rotate(${item.rotation}deg)`
			};
			if (interactive) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onPointerDown: (e) => handlePointerDown(e, item),
				onPointerMove: (e) => handlePointerMove(e, item),
				onPointerUp: (e) => handlePointerUp(e, item),
				onClick: (e) => {
					e.stopPropagation();
					interactive.onSelect(item.id);
				},
				"aria-label": `Reposition decoration ${item.decorationId.replace(/_/g, " ")}`,
				style,
				className: ["absolute pointer-events-auto touch-none cursor-grab active:cursor-grabbing rounded-lg p-1 transition-shadow", isSelected ? "ring-2 ring-offset-1 ring-cobalt shadow-md" : "hover:ring-1 hover:ring-ink/40"].join(" "),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileDecorationArt, {
					decorationId: item.decorationId,
					accentColor: theme.accent,
					inkColor: theme.ink,
					className: "w-12 h-12 sm:w-14 sm:h-14"
				})
			}, item.id);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				style,
				className: "absolute select-none",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileDecorationArt, {
					decorationId: item.decorationId,
					accentColor: theme.accent,
					inkColor: theme.ink,
					className: "w-12 h-12 sm:w-14 sm:h-14"
				})
			}, item.id);
		})
	});
}
function ProfileHeader({ profile, customization, theme, layoutId, isOwnProfile, sharedInterests = [], compatibilityScore = null, profileVisibilityLabel = null, isMobilePreview = false, bannerPreviewDataUrl = null, headerActions, onAvatarClick, onStatClick, interactiveDecorations }) {
	const introStyle = resolveIntroStyle(customization.introStyle);
	const introAccent = resolveIntroAccent(customization.introAccent);
	const presetBanner = customization.bannerType === "preset" ? resolvePresetBanner(customization.bannerPresetId) : null;
	const hasBanner = customization.bannerType === "custom" && (Boolean(customization.bannerAssetId) || Boolean(bannerPreviewDataUrl)) || customization.bannerType === "preset" && Boolean(presetBanner);
	const initials = getProfileInitials(profile.displayName, "DB");
	const availabilityLabel = formatAvailabilityLabel(profile.availabilityStatus);
	const intentLabel = CONNECTION_INTENT_LABELS[profile.connectionIntent] ?? profile.connectionIntent;
	const formattedVisibilityLabel = profileVisibilityLabel ? {
		eligible_discovery: "Visible in Discovery",
		"eligible discovery": "Visible in Discovery",
		connections_only: "Connections Only",
		"connections only": "Connections Only",
		hidden: "Hidden Profile"
	}[profileVisibilityLabel.toLowerCase()] ?? profileVisibilityLabel : null;
	const bannerDecorations = customization.decorations.filter((d) => d.placement === "banner");
	const headerDecorations = customization.decorations.filter((d) => d.placement === "header");
	const earnedHeaderBadges = resolveHeaderEarnedBadges(customization, layoutId === "creator" ? 4 : 3);
	const cardRadiusClass = getProfileCardRadiusClass(theme);
	const isEditorial = layoutId === "editorial";
	const isPolaroidAvatar = introStyle === "polaroid" || layoutId === "scrapbook";
	const avatarSizeClass = isPolaroidAvatar ? isMobilePreview ? "w-20 h-20 rounded-lg p-1 bg-white shadow-xs" : "w-20 h-20 sm:w-28 sm:h-28 rounded-lg p-1 bg-white shadow-xs" : isMobilePreview ? "w-20 h-20 rounded-full p-0.5" : isEditorial ? "w-20 h-20 sm:w-32 sm:h-32 rounded-full p-0.5" : "w-20 h-20 sm:w-28 sm:h-28 rounded-full p-0.5";
	const renderAvatarInner = () => profile.avatarUrl && profile.avatarUrl.startsWith("https://") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: profile.avatarUrl,
		alt: profile.displayName,
		referrerPolicy: "no-referrer",
		className: isPolaroidAvatar ? "w-full h-full rounded object-cover" : "w-full h-full rounded-full object-cover"
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		style: {
			backgroundColor: theme.subtleBg,
			color: theme.ink
		},
		className: ["w-full h-full flex items-center justify-center font-display text-2xl sm:text-3xl font-semibold", isPolaroidAvatar ? "rounded" : "rounded-full"].join(" "),
		children: initials
	});
	const renderEarnedBadgesRow = () => {
		if (earnedHeaderBadges.length === 0) return null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-wrap items-center gap-1.5 pt-1",
			"aria-label": "Verified achievement badges",
			children: earnedHeaderBadges.map((badge) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				title: badge.description,
				style: {
					backgroundColor: theme.subtleBg,
					borderColor: `${theme.accent}55`,
					color: theme.ink
				},
				className: "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-medium",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeGlyph, {
						icon: badge.icon,
						color: theme.accent
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: badge.name }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
						className: "w-3 h-3 shrink-0",
						style: { color: theme.accent },
						"aria-hidden": "true"
					})
				]
			}, badge.id))
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [hasBanner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-profile-banner": "true",
		className: ["relative w-full overflow-hidden border-b", getBannerHeightClass(layoutId, isMobilePreview)].join(" "),
		style: {
			borderColor: theme.border,
			backgroundColor: theme.subtleBg
		},
		children: [customization.bannerType === "custom" && bannerPreviewDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: bannerPreviewDataUrl,
			alt: `${profile.displayName} banner`,
			className: "w-full h-full object-cover select-none",
			style: {
				objectPosition: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`,
				transform: `scale(${customization.bannerCrop.zoom / 100})`,
				transformOrigin: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`
			}
		}) : customization.bannerType === "custom" && customization.bannerAssetId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
			assetId: customization.bannerAssetId,
			alt: `${profile.displayName} banner`,
			priority: true,
			className: "w-full h-full object-cover select-none",
			containerClassName: "w-full h-full",
			imgStyle: {
				objectPosition: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`,
				transform: `scale(${customization.bannerCrop.zoom / 100})`,
				transformOrigin: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`
			}
		}) : presetBanner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full h-full relative",
			style: { background: presetBanner.gradient },
			children: [
				presetBanner.pattern === "sprockets" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"aria-hidden": "true",
					className: "absolute inset-x-0 top-2.5 flex justify-between px-4 opacity-30",
					children: Array.from({ length: 14 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-3 h-2 rounded-[2px]",
						style: { backgroundColor: presetBanner.inkColor }
					}, i))
				}) : null,
				presetBanner.pattern === "grid" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"aria-hidden": "true",
					className: "absolute inset-0 opacity-25",
					style: {
						backgroundImage: `linear-gradient(to right, ${presetBanner.inkColor} 1px, transparent 1px), linear-gradient(to bottom, ${presetBanner.inkColor} 1px, transparent 1px)`,
						backgroundSize: "32px 32px"
					}
				}) : null,
				presetBanner.pattern === "arc" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					"aria-hidden": "true",
					viewBox: "0 0 800 220",
					className: "absolute inset-0 w-full h-full opacity-25",
					preserveAspectRatio: "none",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "640",
						cy: "240",
						r: "210",
						stroke: presetBanner.accentColor,
						strokeWidth: "2",
						fill: "none"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "640",
						cy: "240",
						r: "150",
						stroke: presetBanner.inkColor,
						strokeWidth: "1.5",
						fill: "none"
					})]
				}) : null
			]
		}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DecorationLayer, {
			decorations: bannerDecorations,
			theme,
			interactive: interactiveDecorations
		})]
	}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: isMobilePreview ? "px-4 pt-4" : "px-5 sm:px-8 pt-5 sm:pt-7",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			"data-profile-header": "true",
			style: {
				backgroundColor: introStyle === "studio_card" || introStyle === "polaroid" ? theme.surfaceBg : "transparent",
				borderColor: introStyle === "studio_card" || introStyle === "polaroid" ? theme.border : "transparent"
			},
			className: [
				"relative",
				hasBanner && introStyle === "studio_card" ? "-mt-12 sm:-mt-14 z-10" : "",
				introStyle === "studio_card" ? `border ${cardRadiusClass} p-4 sm:p-5 shadow-sm` : introStyle === "polaroid" ? "border rounded-xl p-4 sm:p-5 shadow-sm" : isEditorial ? "pb-1" : ""
			].join(" "),
			children: [
				introAccent === "corner_marks" || introAccent === "studio_frame" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"aria-hidden": "true",
					className: "pointer-events-none",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2",
							style: { borderColor: theme.accent }
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2",
							style: { borderColor: theme.accent }
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2",
							style: { borderColor: theme.accent }
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2",
							style: { borderColor: theme.accent }
						})
					]
				}) : null,
				introAccent === "film_sprockets" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"aria-hidden": "true",
					className: "flex items-center gap-2 mb-3 opacity-45 overflow-hidden",
					children: Array.from({ length: 12 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-2.5 h-1.5 rounded-[1px] shrink-0",
						style: { backgroundColor: theme.accent }
					}, i))
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DecorationLayer, {
					decorations: headerDecorations,
					theme,
					interactive: interactiveDecorations
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative z-10 space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: ["flex items-center", isMobilePreview ? "gap-4" : isEditorial ? "gap-5 sm:gap-10" : "gap-5 sm:gap-8"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "shrink-0",
							children: onAvatarClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onAvatarClick,
								"aria-label": "Edit profile photo and details",
								style: {
									borderColor: theme.accent,
									backgroundColor: theme.subtleBg
								},
								className: ["group relative overflow-hidden border-2 transition-transform hover:scale-[1.02] cursor-pointer block", avatarSizeClass].join(" "),
								children: renderAvatarInner()
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									borderColor: isOwnProfile ? theme.accent : theme.border,
									backgroundColor: theme.subtleBg
								},
								className: ["overflow-hidden border-2", avatarSizeClass].join(" "),
								children: renderAvatarInner()
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: ["grid grid-cols-3 gap-2 text-center", isMobilePreview ? "" : "sm:hidden"].join(" "),
									children: [
										{
											key: "strips",
											label: "Strips",
											value: customization.stats.stripsCount
										},
										{
											key: "connections",
											label: "Connections",
											value: customization.stats.connectionsCount
										},
										{
											key: "sparks",
											label: "Sparks",
											value: customization.stats.interestsCount
										}
									].map((stat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !onStatClick,
										onClick: () => onStatClick?.(stat.key),
										className: "flex flex-col items-center justify-center py-1 rounded-lg disabled:cursor-default cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-base font-semibold tabular-nums leading-tight",
											style: { color: theme.ink },
											children: formatProfileStatCount(stat.value)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] leading-tight",
											style: { color: theme.muted },
											children: stat.label
										})]
									}, stat.key))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: isMobilePreview ? "hidden" : "hidden sm:flex flex-wrap items-center gap-x-4 gap-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-baseline gap-2.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
											className: ["font-display font-semibold tracking-tight truncate", introStyle === "editorial" || isEditorial ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"].join(" "),
											style: { color: theme.ink },
											children: profile.displayName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-xs truncate",
											style: { color: theme.muted },
											children: ["@", profile.username]
										})]
									}), headerActions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: headerActions
									}) : null]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: isMobilePreview ? "hidden" : "hidden sm:flex items-center gap-7 text-sm",
									children: [
										{
											key: "strips",
											label: "strips",
											value: customization.stats.stripsCount
										},
										{
											key: "connections",
											label: "connections",
											value: customization.stats.connectionsCount
										},
										{
											key: "sparks",
											label: "sparks",
											value: customization.stats.interestsCount
										}
									].map((stat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !onStatClick,
										onClick: () => onStatClick?.(stat.key),
										className: "inline-flex items-baseline gap-1.5 hover:opacity-80 transition-opacity disabled:cursor-default cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-semibold tabular-nums",
											style: { color: theme.ink },
											children: formatProfileStatCount(stat.value)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											style: { color: theme.muted },
											children: stat.label
										})]
									}, stat.key))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: isMobilePreview ? "hidden" : "hidden sm:block space-y-1.5",
									children: [
										profile.bio ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: ["leading-relaxed max-w-xl whitespace-pre-line", isEditorial ? "text-[15px]" : "text-sm"].join(" "),
											style: { color: theme.inkSecondary },
											children: profile.bio
										}) : null,
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs leading-relaxed",
											style: { color: theme.muted },
											children: [
												intentLabel,
												availabilityLabel ? ` · ${availabilityLabel}` : "",
												formattedVisibilityLabel ? ` · ${formattedVisibilityLabel}` : "",
												compatibilityScore !== null && !isOwnProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" · ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono font-semibold",
													style: { color: theme.accent },
													children: [compatibilityScore, "% match"]
												})] }) : null
											]
										}),
										!isOwnProfile && sharedInterests.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs flex items-center gap-1.5",
											style: { color: theme.muted },
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
												className: "w-3.5 h-3.5 shrink-0",
												style: { color: theme.accent },
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Shared sparks:",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													style: { color: theme.ink },
													children: sharedInterests.slice(0, 4).map((i) => i.label).join(", ")
												})
											] })]
										}) : null,
										renderEarnedBadgesRow()
									]
								})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: isMobilePreview ? "space-y-3" : "sm:hidden space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-baseline gap-x-2 gap-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: ["font-display font-semibold tracking-tight", introStyle === "editorial" || isEditorial ? "text-xl" : "text-lg"].join(" "),
										style: { color: theme.ink },
										children: profile.displayName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-xs",
										style: { color: theme.muted },
										children: ["@", profile.username]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs leading-relaxed",
									style: { color: theme.muted },
									children: [
										intentLabel,
										availabilityLabel ? ` · ${availabilityLabel}` : "",
										formattedVisibilityLabel ? ` · ${formattedVisibilityLabel}` : "",
										compatibilityScore !== null && !isOwnProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" · ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-semibold",
											style: { color: theme.accent },
											children: [compatibilityScore, "% match"]
										})] }) : null
									]
								}),
								profile.bio ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm leading-relaxed whitespace-pre-line pt-0.5",
									style: { color: theme.inkSecondary },
									children: profile.bio
								}) : null,
								!isOwnProfile && sharedInterests.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs pt-0.5 flex items-center gap-1.5",
									style: { color: theme.muted },
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
										className: "w-3.5 h-3.5 shrink-0",
										style: { color: theme.accent },
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Shared sparks:",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											style: { color: theme.ink },
											children: sharedInterests.slice(0, 4).map((i) => i.label).join(", ")
										})
									] })]
								}) : null,
								renderEarnedBadgesRow()
							]
						}), headerActions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: headerActions
						}) : null]
					})]
				}),
				introAccent === "spark_rule" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"aria-hidden": "true",
					className: "mt-4 h-[2px] w-24 rounded-full",
					style: { backgroundColor: theme.accent }
				}) : null
			]
		})
	})] });
}
// src/components/profile/ProfileHighlights.tsx
/**
* Shared Instagram-style circular Highlights strip.
* Hides automatically when empty (except when `onAddHighlight` is provided on the
* owner's live profile so they can create their first highlight).
*/
function ProfileHighlights({ highlights, theme, isMobilePreview = false, onOpenPhoto, onAddHighlight }) {
	if (!shouldShowHighlightsRow({
		highlightsCount: highlights.length,
		canAddHighlight: Boolean(onAddHighlight)
	})) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		"aria-label": "Photo highlights",
		"data-profile-highlights": "true",
		className: isMobilePreview ? "px-4" : "px-5 sm:px-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-4 overflow-x-auto pb-1 -mx-1 px-1",
			children: [highlights.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled: !onOpenPhoto,
				onClick: () => onOpenPhoto?.(item.photoId),
				"aria-label": `Open highlight ${formatHighlightLabel(item.title)}`,
				className: [
					"group shrink-0 flex flex-col items-center gap-1.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-xl",
					isMobilePreview ? "w-[70px]" : "w-[74px] sm:w-[82px]",
					onOpenPhoto ? "cursor-pointer" : "cursor-default"
				].join(" "),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					style: {
						backgroundColor: theme.subtleBg,
						borderColor: theme.accent
					},
					className: ["rounded-full p-[2.5px] border-2 transition-transform duration-150 group-hover:scale-[1.03] overflow-hidden", isMobilePreview ? "w-[62px] h-[62px]" : "w-[66px] h-[66px] sm:w-[74px] sm:h-[74px]"].join(" "),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
						assetId: item.assetId,
						alt: item.title || "Highlight",
						priority: true,
						className: "w-full h-full rounded-full object-cover transition-transform duration-200 group-hover:scale-105",
						containerClassName: "w-full h-full rounded-full"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-medium truncate w-full",
					style: { color: theme.inkSecondary },
					children: formatHighlightLabel(item.title)
				})]
			}, `hl-${item.photoId}`)), onAddHighlight ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onAddHighlight,
				"aria-label": "Add photo highlight",
				className: ["group shrink-0 flex flex-col items-center gap-1.5 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-xl", isMobilePreview ? "w-[70px]" : "w-[74px] sm:w-[82px]"].join(" "),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					style: {
						backgroundColor: theme.surfaceBg,
						borderColor: theme.border,
						color: theme.muted
					},
					className: ["rounded-full border border-dashed flex items-center justify-center transition-colors group-hover:opacity-90", isMobilePreview ? "w-[62px] h-[62px]" : "w-[66px] h-[66px] sm:w-[74px] sm:h-[74px]"].join(" "),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
						className: "w-5 h-5",
						"aria-hidden": "true"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-medium",
					style: { color: theme.muted },
					children: "New"
				})]
			}) : null]
		})
	});
}
// src/components/profile/ProfileFeaturedShelf.tsx
/**
* Optional Featured Shelf rendered between Highlights and Profile Tabs.
* Strictly renders ONLY when configured, non-empty featured content exists.
* Adapts layout presentation across Classic, Editorial, Scrapbook, Gallery, and Creator.
*/
function ProfileFeaturedShelf({ customization, theme, layoutId, isMobilePreview = false, onOpenPhoto, onOpenAlbum }) {
	const sections = resolveFeaturedShelfSections(customization, layoutId);
	if (sections.length === 0) return null;
	const cardRadiusClass = getProfileCardRadiusClass(theme);
	const isEditorial = layoutId === "editorial";
	const isScrapbook = layoutId === "scrapbook";
	const isGallery = layoutId === "gallery";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-profile-featured-shelf": "true",
		className: isMobilePreview ? "px-4 space-y-4" : "px-5 sm:px-8 space-y-4",
		children: sections.map(({ widget, kind }) => {
			const surfaceStyle = getWidgetAppearanceStyle(theme, widget.appearance);
			const maxItems = widget.config.maxItems ?? 6;
			if (kind === "custom_text") {
				const title = widget.config.title?.trim() || "Studio Note";
				const body = widget.config.body?.trim() || "";
				if (!body) return null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					style: surfaceStyle,
					className: `border ${cardRadiusClass} px-4 py-3.5 space-y-1`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pin, {
							className: "w-3.5 h-3.5 shrink-0",
							style: { color: theme.accent },
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-xs font-semibold tracking-tight uppercase",
							style: { color: theme.ink },
							children: title
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm leading-relaxed whitespace-pre-line break-words",
						style: { color: theme.inkSecondary },
						children: body
					})]
				}, widget.id);
			}
			if (kind === "featured_photos") {
				const items = customization.featuredPhotos.slice(0, maxItems);
				if (items.length === 0) return null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					style: surfaceStyle,
					className: `border ${cardRadiusClass} p-4 space-y-3`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
								className: "w-4 h-4",
								style: { color: theme.accent },
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-tight",
								style: { color: theme.ink },
								children: isEditorial ? "Featured Showcase" : "Featured Strips"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-xs",
							style: { color: theme.muted },
							children: [
								items.length,
								" ",
								items.length === 1 ? "strip" : "strips"
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: isMobilePreview ? "grid grid-cols-2 gap-2.5" : isEditorial ? "grid grid-cols-2 sm:grid-cols-3 gap-3" : "grid grid-cols-2 sm:grid-cols-3 gap-3",
						children: items.map((item, idx) => {
							const tiltClass = isScrapbook && !isMobilePreview ? idx % 2 === 0 ? "-rotate-1 hover:rotate-0" : "rotate-1 hover:rotate-0" : "";
							const isEditorialLead = isEditorial && idx === 0 && !isMobilePreview && items.length > 1;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: !onOpenPhoto,
								onClick: () => onOpenPhoto?.(item.photoId),
								style: {
									backgroundColor: isScrapbook ? "#FFFFFF" : theme.subtleBg,
									borderColor: theme.border
								},
								className: [
									"group text-left border overflow-hidden transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt",
									onOpenPhoto ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default",
									isScrapbook ? "p-2 pb-3 rounded-lg shadow-sm" : "rounded-xl",
									tiltClass,
									isEditorialLead ? "sm:col-span-2 sm:row-span-2" : ""
								].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: isEditorialLead ? "aspect-[4/3] w-full overflow-hidden rounded-lg" : "aspect-square w-full overflow-hidden rounded-lg",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
										assetId: item.thumbnailAssetId || item.primaryAssetId,
										alt: item.title || "Featured photobooth strip",
										className: "w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]",
										containerClassName: "w-full h-full"
									})
								}), item.title ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 px-1 text-xs font-medium truncate",
									style: { color: isScrapbook ? "#1C1917" : theme.ink },
									children: item.title
								}) : null]
							}, item.id);
						})
					})]
				}, widget.id);
			}
			if (kind === "featured_albums") {
				const albums = customization.featuredAlbums.slice(0, maxItems);
				if (albums.length === 0) return null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					style: surfaceStyle,
					className: `border ${cardRadiusClass} p-4 space-y-3`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderHeart, {
								className: "w-4 h-4",
								style: { color: theme.accent },
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-tight",
								style: { color: theme.ink },
								children: isGallery ? "Curated Albums" : "Featured Albums"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-xs",
							style: { color: theme.muted },
							children: albums.length
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: isGallery && !isMobilePreview ? "grid grid-cols-2 sm:grid-cols-3 gap-3" : isMobilePreview ? "grid grid-cols-1 gap-2.5" : "grid grid-cols-1 sm:grid-cols-2 gap-3",
						children: albums.map((album) => isGallery && !isMobilePreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !onOpenAlbum,
							onClick: () => onOpenAlbum?.(album.albumName),
							style: {
								backgroundColor: theme.subtleBg,
								borderColor: theme.border
							},
							className: ["group rounded-xl border overflow-hidden text-left transition-transform duration-150", onOpenAlbum ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "aspect-[4/3] w-full overflow-hidden bg-canvas",
								children: album.coverAssetId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
									assetId: album.coverAssetId,
									alt: album.albumName,
									className: "w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]",
									containerClassName: "w-full h-full"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full h-full flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, {
										className: "w-5 h-5",
										style: { color: theme.muted },
										"aria-hidden": "true"
									})
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-display text-xs font-semibold truncate",
									style: { color: theme.ink },
									children: album.albumName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-mono mt-0.5",
									style: { color: theme.muted },
									children: [
										album.photoCount,
										" ",
										album.photoCount === 1 ? "strip" : "strips"
									]
								})]
							})]
						}, album.id) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !onOpenAlbum,
							onClick: () => onOpenAlbum?.(album.albumName),
							style: {
								backgroundColor: theme.subtleBg,
								borderColor: theme.border
							},
							className: ["group flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors", onOpenAlbum ? "cursor-pointer" : "cursor-default"].join(" "),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-canvas",
								children: album.coverAssetId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
									assetId: album.coverAssetId,
									alt: album.albumName,
									className: "w-full h-full object-cover",
									containerClassName: "w-full h-full"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full h-full flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, {
										className: "w-5 h-5",
										style: { color: theme.muted },
										"aria-hidden": "true"
									})
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-display text-sm font-semibold truncate",
									style: { color: theme.ink },
									children: album.albumName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-mono mt-0.5",
									style: { color: theme.muted },
									children: [
										album.photoCount,
										" ",
										album.photoCount === 1 ? "strip" : "strips"
									]
								})]
							})]
						}, album.id))
					})]
				}, widget.id);
			}
			return null;
		})
	});
}
// src/components/profile/ProfileTabs.tsx
/**
* Shared Instagram-style hairline tab bar used identically in the saved profile
* and the Profile Customization Studio live preview.
*/
function ProfileTabs({ isOwnProfile, activeTab, onTabChange, sharedCount = 0, theme, isMobilePreview = false }) {
	const tabs = isOwnProfile ? [
		{
			id: "strips",
			label: "Strips",
			icon: Grid3x3
		},
		{
			id: "favorites",
			label: "Favorites",
			icon: Heart
		},
		{
			id: "about",
			label: "About",
			icon: User
		}
	] : [{
		id: "shared",
		label: `Shared Strips (${sharedCount})`,
		icon: Grid3x3
	}, {
		id: "about",
		label: "About",
		icon: User
	}];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-profile-tabs": "true",
		className: isMobilePreview ? "px-4" : "px-5 sm:px-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "border-t",
			style: { borderColor: theme.border },
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "tablist",
				"aria-label": isOwnProfile ? "Profile sections" : "Member profile sections",
				className: ["flex items-center justify-center", isMobilePreview ? "gap-6" : "gap-7 sm:gap-12"].join(" "),
				children: tabs.map(({ id, label, icon: Icon }) => {
					const active = activeTab === id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": active,
						onClick: () => onTabChange(id),
						style: {
							borderTopColor: active ? theme.ink : "transparent",
							color: active ? theme.ink : theme.muted
						},
						className: "inline-flex items-center gap-2 py-3 text-xs font-semibold tracking-wide border-t-2 -mt-px transition-colors cursor-pointer whitespace-nowrap hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-b",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
							className: "w-4 h-4 shrink-0",
							style: { color: active ? theme.accent : theme.muted },
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
					}, id);
				})
			})
		})
	});
}
// src/components/profile/ProfilePhotoGrid.tsx
/**
* Shared photo-first 3-column Instagram grid using private authenticated media loading.
* Preserves aspect ratio, loading skeletons, private media authorization, and theme styling.
*/
function ProfilePhotoGrid({ photos, loading = false, isOwnProfile, activeTab, displayName, theme, layoutId, isMobilePreview = false, onOpenPhoto, emptyAction }) {
	const cardRadiusClass = getProfileCardRadiusClass(theme);
	const gridGapClass = isMobilePreview ? "gap-1.5" : "gap-1.5 sm:gap-3";
	const tileRadiusClass = layoutId === "editorial" ? "rounded-md" : isMobilePreview ? "rounded-lg" : "rounded-lg sm:rounded-xl";
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-profile-photo-grid": "loading",
		className: `grid grid-cols-3 ${gridGapClass}`,
		children: Array.from({ length: 6 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			style: { backgroundColor: theme.subtleBg },
			className: `aspect-square ${tileRadiusClass} animate-pulse`
		}, idx))
	});
	if (photos.length === 0) {
		const isFavorites = isOwnProfile && activeTab === "favorites";
		const title = isOwnProfile ? isFavorites ? "No favorite strips yet" : "Your private photobooth grid is ready" : "No shared strips together yet";
		const description = isOwnProfile ? isFavorites ? "Tap any saved photo strip and mark it as a favorite to pin it here." : "Every strip you save in Solo Booth or Dual Sessions appears here privately—only visible to you unless you share it." : `DuetBooth galleries stay private by default. Once you and ${displayName} capture and share strips together, they will appear right here.`;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"data-profile-photo-grid": "empty",
			style: {
				backgroundColor: theme.surfaceBg,
				borderColor: theme.border
			},
			className: `border ${cardRadiusClass} p-6 sm:p-8 flex flex-col items-start gap-3`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					style: {
						backgroundColor: theme.subtleBg,
						color: theme.accent,
						borderColor: theme.border
					},
					className: "w-10 h-10 rounded-xl border flex items-center justify-center",
					children: isFavorites ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, {
						className: "w-5 h-5",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
						className: "w-5 h-5",
						"aria-hidden": "true"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1 max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-display text-base font-semibold tracking-tight",
						style: { color: theme.ink },
						children: title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm leading-relaxed",
						style: { color: theme.muted },
						children: description
					})]
				}),
				emptyAction ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pt-1",
					children: emptyAction
				}) : null
			]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-profile-photo-grid": "ready",
		className: `grid grid-cols-3 ${gridGapClass}`,
		children: photos.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			disabled: !onOpenPhoto,
			onClick: () => onOpenPhoto?.(item.photoId),
			"aria-label": `Open ${item.title || "photo strip"}`,
			style: {
				backgroundColor: theme.subtleBg,
				borderColor: theme.border
			},
			className: [`group relative aspect-square ${tileRadiusClass} overflow-hidden border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt`, onOpenPhoto ? "cursor-pointer" : "cursor-default"].join(" "),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
				assetId: item.assetId,
				alt: item.title || "DuetBooth strip",
				priority: idx < 6,
				className: "w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]",
				containerClassName: "w-full h-full"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2 sm:p-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-end justify-between gap-2 text-white",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs font-medium truncate",
					children: item.title || (item.captureMode === "dual" ? "Dual Strip" : "Solo Strip")
				}), item.isFavorite ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, {
					className: "w-3.5 h-3.5 shrink-0 fill-current text-shutter",
					"aria-hidden": "true"
				}) : null]
			})]
		}, item.photoId))
	});
}
// src/components/profile/ProfileAboutSections.tsx
function BadgeIcon({ icon, color }) {
	const props = {
		className: "w-4 h-4 shrink-0",
		style: { color },
		"aria-hidden": true
	};
	switch (icon) {
		case "camera": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { ...props });
		case "sparkles": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { ...props });
		case "layers": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { ...props });
		case "film": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { ...props });
		case "users": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { ...props });
	}
}
/**
* Shared About tab renderer housing information-heavy profile widgets
* (About Me, Interests, Favorite Memories, Studio Statistics, Achievement Badges,
* and non-pinned Custom Text Cards) while strictly respecting widget visibility,
* ordering, enabled state, and theme tokens.
*/
function ProfileAboutSections({ profile, customization, theme, layoutId, isOwnProfile, isMobilePreview = false, sharedInterests = [], compatibilityReasons = [], privateEmailNote = null, onEditSparks, onEditDetails, onOpenPhoto }) {
	const widgets = resolveAboutTabWidgets(customization, layoutId, { isOwnProfile });
	const cardRadiusClass = getProfileCardRadiusClass(theme);
	const sharedIdSet = new Set(sharedInterests.map((i) => i.id));
	const availabilityLabel = formatAvailabilityLabel(profile.availabilityStatus);
	const intentLabel = CONNECTION_INTENT_LABELS[profile.connectionIntent] ?? profile.connectionIntent;
	const earnedBadges = customization.badges.filter((b) => b.earned);
	const displayedBadges = isOwnProfile ? customization.badges : earnedBadges;
	const renderVisibilityBadge = (widget) => {
		if (!isOwnProfile || widget.visibility === "everyone") return null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "inline-flex items-center gap-1 text-[11px] font-mono shrink-0",
			style: { color: theme.muted },
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
				className: "w-3 h-3",
				"aria-hidden": "true"
			}), widget.visibility === "only_me" ? "Only you" : "Connections"]
		});
	};
	if (widgets.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-profile-about": "empty",
		style: {
			backgroundColor: theme.surfaceBg,
			borderColor: theme.border
		},
		className: `border ${cardRadiusClass} p-6 text-sm`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			style: { color: theme.muted },
			children: isOwnProfile ? "All About widgets are currently hidden. Enable widgets in Customize Profile to showcase details here." : "This member keeps their About sections minimal."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-profile-about": "ready",
		className: isMobilePreview ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 md:grid-cols-2 gap-4",
		children: widgets.map((widget) => {
			const surfaceStyle = getWidgetAppearanceStyle(theme, widget.appearance);
			const maxItems = widget.config.maxItems ?? 6;
			const spanFull = !isMobilePreview && (widget.widgetType === "profile_stats" || widget.widgetType === "achievement_badges" || widget.widgetType === "favorite_memories");
			switch (widget.widgetType) {
				case "about_me": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					style: surfaceStyle,
					className: `border ${cardRadiusClass} p-5 space-y-3.5`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-tight",
								style: { color: theme.ink },
								children: "About Me"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2.5",
								children: [renderVisibilityBadge(widget), isOwnProfile && onEditDetails ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: onEditDetails,
									style: { color: theme.accent },
									className: "text-xs font-medium hover:underline cursor-pointer",
									children: "Edit"
								}) : null]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm leading-relaxed whitespace-pre-line",
							style: { color: theme.inkSecondary },
							children: profile.bio || (isOwnProfile ? "Add a bio from Edit Profile so people know your booth style." : "No bio shared yet.")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t flex flex-wrap gap-x-5 gap-y-1.5 text-xs",
							style: {
								borderColor: theme.border,
								color: theme.muted
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Intent: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								style: { color: theme.ink },
								children: intentLabel
							})] }), availabilityLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Status: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								style: { color: theme.ink },
								children: availabilityLabel
							})] }) : null]
						}),
						profile.preferredBoothModes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-medium",
								style: { color: theme.muted },
								children: "Favorite Booth Styles"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-1.5",
								children: profile.preferredBoothModes.map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									style: {
										backgroundColor: theme.subtleBg,
										borderColor: theme.border,
										color: theme.inkSecondary
									},
									className: "px-2.5 py-1 rounded-md text-xs border",
									children: BOOTH_MODE_LABELS[mode] ?? mode
								}, mode))
							})]
						}) : null,
						isOwnProfile && privateEmailNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t flex items-start gap-2 text-xs",
							style: {
								borderColor: theme.border,
								color: theme.muted
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
								className: "w-3.5 h-3.5 shrink-0 mt-0.5",
								style: { color: theme.accent },
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "leading-relaxed",
								children: [
									"Your email (",
									privateEmailNote,
									"), birthday, blocked list, and unshared strips stay strictly private."
								]
							})]
						}) : !isOwnProfile && compatibilityReasons.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t space-y-1 text-xs",
							style: { borderColor: theme.border },
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-medium",
								style: { color: theme.ink },
								children: "Why you match"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "leading-relaxed",
								style: { color: theme.muted },
								children: compatibilityReasons.join(" · ")
							})]
						}) : null
					]
				}, widget.id);
				case "interests": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					style: surfaceStyle,
					className: `border ${cardRadiusClass} p-5 space-y-3.5`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
								className: "w-4 h-4",
								style: { color: theme.accent },
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-tight",
								style: { color: theme.ink },
								children: "Interests & Sparks"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5",
							children: [renderVisibilityBadge(widget), isOwnProfile && onEditSparks ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onEditSparks,
								style: { color: theme.accent },
								className: "text-xs font-medium hover:underline cursor-pointer",
								children: "Edit Sparks"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-xs",
								style: { color: theme.muted },
								children: profile.interests.length
							})]
						})]
					}), profile.interests.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs",
						style: { color: theme.muted },
						children: "No interests selected yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: profile.interests.map((interest) => {
							const isShared = sharedIdSet.has(interest.id);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								style: {
									backgroundColor: isShared ? theme.accent : theme.subtleBg,
									color: isShared ? theme.accentInk : theme.ink,
									borderColor: isShared ? theme.accent : theme.border
								},
								className: "inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium",
								children: interest.label
							}, interest.id);
						})
					})]
				}, widget.id);
				case "favorite_memories": {
					const favorites = customization.favoriteMemories.slice(0, maxItems);
					if (favorites.length === 0) return null;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						style: surfaceStyle,
						className: `border ${cardRadiusClass} p-5 space-y-3.5 ${spanFull ? "md:col-span-2" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, {
									className: "w-4 h-4",
									style: { color: theme.accent },
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-sm font-semibold tracking-tight",
									style: { color: theme.ink },
									children: "Favorite Memories"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [renderVisibilityBadge(widget), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-xs",
									style: { color: theme.muted },
									children: favorites.length
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: isMobilePreview ? "grid grid-cols-3 gap-2" : "grid grid-cols-3 sm:grid-cols-4 gap-3",
							children: favorites.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !onOpenPhoto,
								onClick: () => onOpenPhoto?.(item.photoId),
								style: {
									borderColor: theme.border,
									backgroundColor: theme.subtleBg
								},
								className: ["group rounded-xl border overflow-hidden aspect-square text-left", onOpenPhoto ? "cursor-pointer" : "cursor-default"].join(" "),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthenticatedMediaImage, {
									assetId: item.thumbnailAssetId || item.primaryAssetId,
									alt: item.title || "Favorite memory",
									className: "w-full h-full object-cover transition-transform duration-200 group-hover:scale-105",
									containerClassName: "w-full h-full"
								})
							}, item.id))
						})]
					}, widget.id);
				}
				case "profile_stats": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					style: surfaceStyle,
					className: `border ${cardRadiusClass} p-5 space-y-3 ${spanFull ? "md:col-span-2" : ""}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-sm font-semibold tracking-tight",
							style: { color: theme.ink },
							children: "Studio Activity"
						}), renderVisibilityBadge(widget)]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `grid ${isMobilePreview ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"} gap-3`,
						children: [
							{
								label: "Strips",
								value: customization.stats.stripsCount
							},
							{
								label: "Albums",
								value: customization.stats.albumsCount
							},
							{
								label: "Connections",
								value: customization.stats.connectionsCount
							},
							{
								label: "Sparks",
								value: customization.stats.interestsCount
							}
						].map((stat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								backgroundColor: theme.subtleBg,
								borderColor: theme.border
							},
							className: "rounded-lg border px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-lg font-semibold tabular-nums",
								style: { color: theme.ink },
								children: formatProfileStatCount(stat.value)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs",
								style: { color: theme.muted },
								children: stat.label
							})]
						}, stat.label))
					})]
				}, widget.id);
				case "achievement_badges":
					if (!customization.showBadges || displayedBadges.length === 0) return null;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						style: surfaceStyle,
						className: `border ${cardRadiusClass} p-5 space-y-3.5 ${spanFull ? "md:col-span-2" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, {
									className: "w-4 h-4",
									style: { color: theme.accent },
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-sm font-semibold tracking-tight",
									style: { color: theme.ink },
									children: "Achievement Badges"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [renderVisibilityBadge(widget), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs",
									style: { color: theme.muted },
									children: [
										earnedBadges.length,
										"/",
										customization.badges.length,
										" earned"
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: isMobilePreview ? "grid grid-cols-1 gap-2" : "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
							children: displayedBadges.map((badge) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: {
									backgroundColor: badge.earned ? theme.subtleBg : "transparent",
									borderColor: badge.earned ? `${theme.accent}66` : theme.border,
									opacity: badge.earned ? 1 : .65
								},
								className: "flex items-start gap-3 rounded-lg border p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: {
										backgroundColor: theme.surfaceBg,
										borderColor: theme.border
									},
									className: "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeIcon, {
										icon: badge.icon,
										color: badge.earned ? theme.accent : theme.muted
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold truncate",
											style: { color: theme.ink },
											children: badge.name
										}), badge.earned ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
											className: "w-3.5 h-3.5 shrink-0",
											style: { color: theme.accent },
											"aria-label": "Verified badge earned"
										}) : null]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] leading-snug mt-0.5",
										style: { color: theme.muted },
										children: badge.earned ? badge.description : `Unlock: ${badge.criteriaLabel}`
									})]
								})]
							}, badge.id))
						})]
					}, widget.id);
				case "custom_text": {
					const title = widget.config.title?.trim() || "Studio Note";
					const body = widget.config.body?.trim() || "";
					if (!body) return null;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						style: surfaceStyle,
						className: `border ${cardRadiusClass} p-5 space-y-2`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm font-semibold tracking-tight",
								style: { color: theme.ink },
								children: title
							}), renderVisibilityBadge(widget)]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm leading-relaxed whitespace-pre-line break-words",
							style: { color: theme.inkSecondary },
							children: body
						})]
					}, widget.id);
				}
				default: return null;
			}
		})
	});
}
// src/components/profile/UnifiedProfileView.tsx
/**
* Single Authoritative Unified Instagram-Style Profile Renderer.
* Used identically by:
* - `/profile` and `/u/:username` (`ProfilePage`)
* - `/settings/profile/customize` live preview (`ProfileCustomizePage`)
*
* Structure:
*   1. ProfileHeader (Banner + Stickers + Intro Style + Avatar + Stats + Actions + Bio + Earned Badges)
*   2. ProfileHighlights (Circular covers; hidden when empty unless owner can add)
*   3. ProfileFeaturedShelf (Optional; rendered ONLY when curated items exist)
*   4. ProfileTabs (`Strips | Favorites | About` or `Shared Strips | About`)
*   5. ProfilePhotoGrid (3-column square grid) OR ProfileAboutSections (Configured About widgets)
*/
function UnifiedProfileView({ profile, customization, isOwnProfile, highlights = [], gridPhotos = [], favoritePhotos, photosLoading = false, activeTab: controlledTab, onTabChange, sharedInterests = [], compatibilityScore = null, compatibilityReasons = [], profileVisibilityLabel = null, privateEmailNote = null, previewMode, bannerPreviewDataUrl = null, interactiveDecorations, headerActions, emptyGridAction, onAvatarClick, onStatClick, onAddHighlight, onOpenPhoto, onOpenAlbum, onEditSparks, onEditDetails, extraContent }) {
	const [internalTab, setInternalTab] = (0, import_react.useState)(isOwnProfile ? "strips" : "shared");
	const activeTab = controlledTab ?? internalTab;
	const handleTabChange = (next) => {
		if (onTabChange) onTabChange(next);
		else setInternalTab(next);
	};
	const theme = resolveProfileTheme(customization.themeId);
	const layout = resolveProfileLayout(customization.layoutId);
	const isMobilePreview = previewMode === "mobile";
	const resolvedFavorites = favoritePhotos ?? gridPhotos.filter((item) => item.isFavorite);
	const displayedGridPhotos = isOwnProfile && activeTab === "favorites" ? resolvedFavorites : gridPhotos;
	const handleHeaderStatClick = (stat) => {
		if (onStatClick) {
			onStatClick(stat);
			return;
		}
		if (stat === "strips") handleTabChange(isOwnProfile ? "strips" : "shared");
		else if (stat === "sparks") handleTabChange("about");
	};
	const cssVars = buildProfileThemeCssVars(theme);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-unified-profile": "true",
		"data-profile-theme": theme.id,
		"data-profile-layout": layout.id,
		"data-profile-preview-mode": previewMode ?? "live",
		style: {
			...cssVars,
			backgroundColor: theme.canvasBg,
			color: theme.ink,
			borderColor: theme.border,
			...getProfilePatternStyle(theme)
		},
		className: ["border overflow-hidden transition-colors duration-200 rounded-2xl", previewMode ? "shadow-sm" : ""].join(" "),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: isMobilePreview ? "space-y-4 pb-5" : "space-y-5 sm:space-y-6 pb-6 sm:pb-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileHeader, {
					profile,
					customization,
					theme,
					layoutId: layout.id,
					isOwnProfile,
					sharedInterests,
					compatibilityScore,
					profileVisibilityLabel,
					isMobilePreview,
					bannerPreviewDataUrl,
					headerActions,
					onAvatarClick,
					onStatClick: handleHeaderStatClick,
					interactiveDecorations
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileHighlights, {
					highlights,
					theme,
					isMobilePreview,
					onOpenPhoto,
					onAddHighlight
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileFeaturedShelf, {
					customization,
					theme,
					layoutId: layout.id,
					isMobilePreview,
					onOpenPhoto,
					onOpenAlbum
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileTabs, {
						isOwnProfile,
						activeTab,
						onTabChange: handleTabChange,
						sharedCount: gridPhotos.length,
						theme,
						isMobilePreview
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: isMobilePreview ? "px-4" : "px-5 sm:px-8",
						children: activeTab === "about" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileAboutSections, {
							profile,
							customization,
							theme,
							layoutId: layout.id,
							isOwnProfile,
							isMobilePreview,
							sharedInterests,
							compatibilityReasons,
							privateEmailNote,
							onEditSparks,
							onEditDetails,
							onOpenPhoto
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfilePhotoGrid, {
							photos: displayedGridPhotos,
							loading: photosLoading,
							isOwnProfile,
							activeTab: activeTab === "favorites" ? "favorites" : isOwnProfile ? "strips" : "shared",
							displayName: profile.displayName,
							theme,
							layoutId: layout.id,
							isMobilePreview,
							onOpenPhoto,
							emptyAction: emptyGridAction
						})
					})]
				}),
				extraContent ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: isMobilePreview ? "px-4" : "px-5 sm:px-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-4 border-t",
						style: { borderColor: theme.border },
						children: extraContent
					})
				}) : null
			]
		})
	});
}
// src/components/profile/EditProfileModal.tsx
var AVAILABILITY_LABELS = {
	online: "Online",
	in_booth: "In Photobooth",
	away: "Away",
	offline: "Appear Offline"
};
function EditProfileModal({ open, initialTab = "details", onClose }) {
	const { pushToast } = useToast();
	const { accountBundle, apiFetch, setAccountBundle } = useAuth();
	const profile = accountBundle?.profile;
	const [activeTab, setActiveTab] = (0, import_react.useState)(initialTab);
	const [displayName, setDisplayName] = (0, import_react.useState)(profile?.displayName ?? "");
	const [username, setUsername] = (0, import_react.useState)(profile?.username ?? "");
	const [bio, setBio] = (0, import_react.useState)(profile?.bio ?? "");
	const [avatarUrl, setAvatarUrl] = (0, import_react.useState)(profile?.avatarUrl ?? "");
	const [connectionIntent, setConnectionIntent] = (0, import_react.useState)(profile?.connectionIntent ?? "creative_hangout");
	const [availabilityStatus, setAvailabilityStatus] = (0, import_react.useState)(profile?.availabilityStatus ?? "online");
	const [preferredBoothModes, setPreferredBoothModes] = (0, import_react.useState)(profile?.preferredBoothModes ?? []);
	const [usernameStatus, setUsernameStatus] = (0, import_react.useState)({ state: "idle" });
	const [profileSaving, setProfileSaving] = (0, import_react.useState)(false);
	const [profileError, setProfileError] = (0, import_react.useState)("");
	const [catalog, setCatalog] = (0, import_react.useState)([]);
	const [catalogLoading, setCatalogLoading] = (0, import_react.useState)(false);
	const [selectedInterestIds, setSelectedInterestIds] = (0, import_react.useState)(accountBundle?.interests.map((i) => i.id) ?? []);
	const [interestsSaving, setInterestsSaving] = (0, import_react.useState)(false);
	const [interestsError, setInterestsError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setActiveTab(initialTab);
		setProfileError("");
		setInterestsError("");
		if (accountBundle?.profile) {
			setDisplayName(accountBundle.profile.displayName);
			setUsername(accountBundle.profile.username);
			setBio(accountBundle.profile.bio);
			setAvatarUrl(accountBundle.profile.avatarUrl ?? "");
			setConnectionIntent(accountBundle.profile.connectionIntent);
			setAvailabilityStatus(accountBundle.profile.availabilityStatus);
			setPreferredBoothModes(accountBundle.profile.preferredBoothModes);
			setSelectedInterestIds(accountBundle.interests.map((i) => i.id));
			setUsernameStatus({ state: "idle" });
		}
	}, [
		open,
		initialTab,
		accountBundle
	]);
	(0, import_react.useEffect)(() => {
		if (!open || catalog.length > 0) return;
		let active = true;
		setCatalogLoading(true);
		fetch(resolveApiUrl("/api/interests")).then(async (res) => {
			if (!res.ok) throw new Error("Unable to load interests.");
			const data = await res.json();
			if (active) setCatalog(data.interests ?? []);
		}).catch(() => {
			if (active) setInterestsError("Unable to load interest catalog right now.");
		}).finally(() => {
			if (active) setCatalogLoading(false);
		});
		return () => {
			active = false;
		};
	}, [open, catalog.length]);
	(0, import_react.useEffect)(() => {
		if (!open || !profile) return;
		const normalized = username.trim().toLowerCase().replace(/^@+/, "");
		if (!normalized || normalized === profile.username) {
			setUsernameStatus({ state: "idle" });
			return;
		}
		const localCheck = validateUsername(normalized);
		if (!localCheck.valid) {
			setUsernameStatus({
				state: "unavailable",
				message: localCheck.error
			});
			return;
		}
		let cancelled = false;
		setUsernameStatus({
			state: "checking",
			message: "Checking handle availability..."
		});
		const timer = window.setTimeout(async () => {
			try {
				const res = await apiFetch(`/api/usernames/check?username=${encodeURIComponent(localCheck.normalized)}`);
				if (cancelled) return;
				setUsernameStatus(res.available ? {
					state: "available",
					message: `@${res.normalized} is available.`
				} : {
					state: "unavailable",
					message: res.reason ?? "Username is already taken."
				});
			} catch {
				if (!cancelled) setUsernameStatus({ state: "idle" });
			}
		}, 300);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [
		open,
		username,
		profile,
		apiFetch
	]);
	const groupedInterests = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const item of catalog) {
			const list = map.get(item.category) ?? [];
			list.push(item);
			map.set(item.category, list);
		}
		return Array.from(map.entries());
	}, [catalog]);
	const toggleBoothMode = (mode) => {
		setPreferredBoothModes((prev) => {
			if (prev.includes(mode)) return prev.filter((m) => m !== mode);
			if (prev.length >= 4) return prev;
			return [...prev, mode];
		});
	};
	const toggleInterest = (id) => {
		setSelectedInterestIds((prev) => {
			if (prev.includes(id)) return prev.filter((item) => item !== id);
			if (prev.length >= 15) return prev;
			return [...prev, id];
		});
	};
	const handleSaveProfile = async (e) => {
		e.preventDefault();
		setProfileError("");
		const nameCheck = validateDisplayName(displayName);
		if (!nameCheck.valid) {
			setProfileError(nameCheck.error ?? "Invalid display name.");
			return;
		}
		const userCheck = validateUsername(username);
		if (!userCheck.valid) {
			setProfileError(userCheck.error ?? "Invalid username.");
			return;
		}
		if (usernameStatus.state === "unavailable") {
			setProfileError(usernameStatus.message ?? "Choose an available username.");
			return;
		}
		const bioCheck = validateBio(bio);
		if (!bioCheck.valid) {
			setProfileError(bioCheck.error ?? "Invalid bio.");
			return;
		}
		const avatarCheck = validateAvatarUrl(avatarUrl);
		if (!avatarCheck.valid) {
			setProfileError(avatarCheck.error ?? "Invalid avatar URL.");
			return;
		}
		setProfileSaving(true);
		try {
			const updated = await apiFetch("/api/me/profile", {
				method: "PATCH",
				body: JSON.stringify({
					displayName: nameCheck.value,
					username: userCheck.normalized,
					bio: bioCheck.value,
					avatarUrl: avatarCheck.value,
					connectionIntent,
					availabilityStatus,
					preferredBoothModes
				})
			});
			setAccountBundle(updated);
			pushToast({
				tone: "success",
				title: "Profile updated",
				description: `Saved changes for @${updated.profile?.username ?? userCheck.normalized}.`
			});
			onClose();
		} catch (err) {
			setProfileError(err instanceof Error ? err.message : "Unable to save profile.");
		} finally {
			setProfileSaving(false);
		}
	};
	const handleSaveInterests = async () => {
		setInterestsError("");
		if (selectedInterestIds.length < 3 || selectedInterestIds.length > 15) {
			setInterestsError(`Select between 3 and 15 interests.`);
			return;
		}
		setInterestsSaving(true);
		try {
			const updated = await apiFetch("/api/me/interests", {
				method: "PUT",
				body: JSON.stringify({ interestIds: selectedInterestIds })
			});
			setAccountBundle(updated);
			pushToast({
				tone: "success",
				title: "Interests updated",
				description: `Saved ${updated.interests.length} interests to your profile.`
			});
			onClose();
		} catch (err) {
			setInterestsError(err instanceof Error ? err.message : "Unable to save interests.");
		} finally {
			setInterestsSaving(false);
		}
	};
	const initials = getProfileInitials(displayName || profile?.displayName || "DB");
	const busy = profileSaving || interestsSaving;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: () => {
			if (!busy) onClose();
		},
		title: "Edit Profile",
		description: "Customize your profile photo, bio, handle, booth layouts, and interests.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "tablist",
				"aria-label": "Edit profile sections",
				className: "inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					role: "tab",
					"aria-selected": activeTab === "details",
					onClick: () => setActiveTab("details"),
					className: ["min-h-9 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap", activeTab === "details" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
					children: "Profile Details"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "tab",
					"aria-selected": activeTab === "interests",
					onClick: () => setActiveTab("interests"),
					className: ["min-h-9 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap", activeTab === "interests" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"].join(" "),
					children: [
						"Interests (",
						selectedInterestIds.length,
						"/",
						15,
						")"
					]
				})]
			}), activeTab === "details" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSaveProfile,
				noValidate: true,
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-4 p-3.5 rounded-xl bg-subtle border border-hairline",
						children: [avatarUrl && avatarUrl.startsWith("https://") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: avatarUrl,
							alt: displayName || "Profile avatar",
							referrerPolicy: "no-referrer",
							className: "w-14 h-14 rounded-full object-cover border border-hairline-strong shrink-0"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-14 h-14 rounded-full bg-surface border border-hairline-strong flex items-center justify-center font-display text-base font-semibold text-ink shrink-0",
							children: initials
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-ink truncate",
								children: displayName.trim() || "Your Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-mono text-muted truncate",
								children: ["@", username.trim() || "username"]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						label: "Profile photo URL (optional)",
						type: "url",
						placeholder: "https://images.example.com/portrait.jpg",
						value: avatarUrl,
						onChange: (e) => setAvatarUrl(e.target.value),
						helperText: "Paste a direct https:// image URL or leave blank to use your initials."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							label: "Display name",
							type: "text",
							maxLength: 50,
							value: displayName,
							onChange: (e) => setDisplayName(e.target.value)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									label: "Username",
									type: "text",
									maxLength: 24,
									value: username,
									onChange: (e) => setUsername(e.target.value.toLowerCase().replace(/^@+/, "")),
									helperText: "3–24 lowercase letters, numbers, underscores."
								}),
								usernameStatus.state === "checking" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
										className: "w-3.5 h-3.5 animate-spin",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: usernameStatus.message })]
								}) : null,
								usernameStatus.state === "available" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-consent flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: usernameStatus.message })]
								}) : null,
								usernameStatus.state === "unavailable" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									role: "alert",
									className: "text-xs text-danger",
									children: usernameStatus.message
								}) : null
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						label: "Bio",
						maxLength: 280,
						value: bio,
						onChange: (e) => setBio(e.target.value),
						helperText: `${bio.trim().length} / 280 characters`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Connection intent",
							value: connectionIntent,
							onChange: (e) => setConnectionIntent(e.target.value),
							options: VALID_CONNECTION_INTENTS.map((intent) => ({
								value: intent,
								label: CONNECTION_INTENT_LABELS[intent]
							}))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, {
							label: "Availability status",
							value: availabilityStatus,
							onChange: (e) => setAvailabilityStatus(e.target.value),
							options: VALID_AVAILABILITY_STATUSES.map((status) => ({
								value: status,
								label: AVAILABILITY_LABELS[status]
							}))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-medium text-ink",
							children: [
								"Favorite photobooth layouts",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-normal text-muted",
									children: [
										"(",
										preferredBoothModes.length,
										" / 4)"
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2",
							children: VALID_BOOTH_MODES.map((mode) => {
								const selected = preferredBoothModes.includes(mode);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": selected,
									onClick: () => toggleBoothMode(mode),
									className: ["px-3 py-2 rounded-lg text-left text-xs font-medium border transition-colors duration-150 cursor-pointer flex items-center justify-between gap-2", selected ? "bg-subtle border-shutter text-ink" : "bg-canvas border-hairline text-muted hover:text-ink hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: BOOTH_MODE_LABELS[mode]
									}), selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-shutter shrink-0" }) : null]
								}, mode);
							})
						})]
					}),
					profileError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Could not save profile",
						children: profileError
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2 pt-2 border-t border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							disabled: profileSaving,
							onClick: onClose,
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							variant: "primary",
							loading: profileSaving,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-4 h-4" }),
							children: "Save Changes"
						})]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted",
						children: [
							"Choose ",
							3,
							" to ",
							15,
							" interests that show on your profile highlights and match you with compatible people."
						]
					}),
					catalogLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-8 flex items-center gap-2 text-sm text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
							className: "w-4 h-4 animate-spin",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading interest catalog..." })]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-4 max-h-[340px] overflow-y-auto pr-1",
						children: groupedInterests.map(([category, items]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-muted",
								children: category
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-2",
								children: items.map((item) => {
									const selected = selectedInterestIds.includes(item.id);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": selected,
										onClick: () => toggleInterest(item.id),
										className: ["px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5", selected ? "bg-shutter text-shutter-ink border-transparent" : "bg-canvas text-ink-secondary border-hairline-strong hover:border-ink"].join(" "),
										children: [selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3 shrink-0" }) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
									}, item.id);
								})
							})]
						}, category))
					}),
					interestsError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Interest selection issue",
						children: interestsError
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2 pt-2 border-t border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							disabled: interestsSaving,
							onClick: onClose,
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "primary",
							loading: interestsSaving,
							disabled: selectedInterestIds.length < 3,
							onClick: handleSaveInterests,
							children: "Save Interests"
						})]
					})
				]
			})]
		})
	});
}
export { getRecommendedPreviewTabForStudioCategory as _, DEFAULT_INTRO_ACCENT_ID as a, DEFAULT_THEME_ID as c, PROFILE_INTRO_ACCENTS as d, PROFILE_INTRO_STYLES as f, createDefaultProfileWidgets as g, PROFILE_WIDGET_CATALOG as h, DEFAULT_BANNER_CROP as i, PRESET_BANNERS as l, PROFILE_THEMES as m, UnifiedProfileView as n, DEFAULT_INTRO_STYLE_ID as o, PROFILE_LAYOUTS as p, ProfileDecorationArt as r, DEFAULT_LAYOUT_ID as s, EditProfileModal as t, PROFILE_DECORATIONS_CATALOG as u };

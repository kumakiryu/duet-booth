import { n as PHOTOBOOTH_LAYOUTS } from "./layouts-Ckv7kf4E.js";
// src/lib/virtual-studio/catalog.ts
var SEASONAL_VARIANTS = [
	{
		id: "spring_bloom",
		label: "Spring Bloom",
		accent: "#D96B93",
		glowPrimary: "rgba(244, 169, 196, 0.34)",
		glowSecondary: "rgba(176, 224, 198, 0.28)",
		backdropA: "#FDF4F7",
		backdropB: "#EBF7F0"
	},
	{
		id: "summer_sun",
		label: "Summer Sun",
		accent: "#E07A2F",
		glowPrimary: "rgba(255, 198, 92, 0.36)",
		glowSecondary: "rgba(98, 200, 219, 0.26)",
		backdropA: "#FFF8EC",
		backdropB: "#E7F6FA"
	},
	{
		id: "autumn_amber",
		label: "Autumn Amber",
		accent: "#B8542A",
		glowPrimary: "rgba(227, 134, 72, 0.36)",
		glowSecondary: "rgba(153, 86, 52, 0.26)",
		backdropA: "#FBF2EA",
		backdropB: "#EFE0D1"
	},
	{
		id: "winter_frost",
		label: "Winter Frost",
		accent: "#4F7CAC",
		glowPrimary: "rgba(165, 216, 255, 0.36)",
		glowSecondary: "rgba(209, 226, 248, 0.30)",
		backdropA: "#F2F7FC",
		backdropB: "#DFECF7"
	}
];
var VIRTUAL_ENVIRONMENTS = [
	{
		id: "neon_studio",
		name: "Neon Studio",
		tagline: "Electric rim light & vibrant club atmosphere",
		description: "Dual-tone magenta and cyan rim light overlays with crisp studio edge framing for modern night-out portraits.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#130D24",
			backdropB: "#1F1438",
			glowPrimary: "rgba(236, 72, 153, 0.34)",
			glowSecondary: "rgba(34, 211, 238, 0.30)",
			accent: "#EC4899",
			border: "#5B2B82",
			frameInk: "#F9E6FF",
			isDark: true
		},
		defaultLighting: {
			brightness: 2,
			warmth: -8,
			colorTint: -16,
			ambientGlow: 58,
			vignette: 42,
			softEffect: 24,
			environmentIntensity: 80
		},
		recommendedProps: [
			"neon_ring",
			"neon_bolt",
			"sparkle_burst"
		],
		frameStyle: "neon_rim",
		filterSignature: {
			contrastDelta: 10,
			saturateDelta: 22,
			sepiaBase: 0,
			hueShiftDeg: -4
		}
	},
	{
		id: "cozy_room",
		name: "Cozy Room",
		tagline: "Warm tungsten lamp glow & soft linen tone",
		description: "Inviting amber indoor keylight with gentle vignette falloff and tactile warm framing.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#2B201A",
			backdropB: "#443226",
			glowPrimary: "rgba(251, 178, 92, 0.34)",
			glowSecondary: "rgba(217, 119, 6, 0.20)",
			accent: "#D97706",
			border: "#7C5840",
			frameInk: "#FFF5E8",
			isDark: true
		},
		defaultLighting: {
			brightness: 4,
			warmth: 24,
			colorTint: 6,
			ambientGlow: 46,
			vignette: 32,
			softEffect: 22,
			environmentIntensity: 75
		},
		recommendedProps: [
			"floating_hearts",
			"polaroid_tape",
			"sparkle_burst"
		],
		frameStyle: "warm_mat",
		filterSignature: {
			contrastDelta: 2,
			saturateDelta: 6,
			sepiaBase: 14,
			hueShiftDeg: 0
		}
	},
	{
		id: "dreamy_pastel",
		name: "Dreamy Pastel",
		tagline: "Airy lavender bloom & soft pearl diffusion",
		description: "Delicate rose-and-lilac atmospheric wash with gentle soft-focus bloom for bright, airy portraits.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#F6F0FA",
			backdropB: "#FCEEF5",
			glowPrimary: "rgba(196, 155, 255, 0.34)",
			glowSecondary: "rgba(251, 182, 206, 0.30)",
			accent: "#8B5CF6",
			border: "#D8C7EE",
			frameInk: "#3D2A5C",
			isDark: false
		},
		defaultLighting: {
			brightness: 8,
			warmth: 4,
			colorTint: -10,
			ambientGlow: 50,
			vignette: 16,
			softEffect: 40,
			environmentIntensity: 75
		},
		recommendedProps: [
			"star_cluster",
			"floating_hearts",
			"rainbow_prism"
		],
		frameStyle: "pastel_bloom",
		filterSignature: {
			contrastDelta: -6,
			saturateDelta: 8,
			sepiaBase: 4,
			hueShiftDeg: -3
		}
	},
	{
		id: "vintage_film_room",
		name: "Vintage Film Room",
		tagline: "35mm archival stock, light leak & film gate",
		description: "Classic analog print stock tone with subtle sprocket framing, organic grain, and warm edge halation.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#231D18",
			backdropB: "#382D24",
			glowPrimary: "rgba(232, 146, 74, 0.32)",
			glowSecondary: "rgba(181, 88, 52, 0.22)",
			accent: "#C96F3B",
			border: "#6A5444",
			frameInk: "#F6E8D5",
			isDark: true
		},
		defaultLighting: {
			brightness: -2,
			warmth: 20,
			colorTint: 8,
			ambientGlow: 36,
			vignette: 48,
			softEffect: 18,
			environmentIntensity: 82
		},
		recommendedProps: [
			"film_sprockets",
			"vintage_stamp",
			"polaroid_tape"
		],
		frameStyle: "film_gate",
		filterSignature: {
			contrastDelta: 8,
			saturateDelta: -18,
			sepiaBase: 28,
			hueShiftDeg: -2
		}
	},
	{
		id: "minimal_white_studio",
		name: "Minimal White Studio",
		tagline: "Clean editorial keylight & crisp gallery edge",
		description: "Balanced neutral portrait illumination with ultra-clean hairline studio margins and zero color cast.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#F8F8F7",
			backdropB: "#ECECE9",
			glowPrimary: "rgba(255, 255, 255, 0.34)",
			glowSecondary: "rgba(214, 211, 209, 0.22)",
			accent: "#18181B",
			border: "#D4D4D8",
			frameInk: "#27272A",
			isDark: false
		},
		defaultLighting: {
			brightness: 6,
			warmth: 0,
			colorTint: 0,
			ambientGlow: 20,
			vignette: 12,
			softEffect: 10,
			environmentIntensity: 60
		},
		recommendedProps: [
			"focus_reticle",
			"camera_rec_hud",
			"vintage_stamp"
		],
		frameStyle: "editorial_hairline",
		filterSignature: {
			contrastDelta: 4,
			saturateDelta: -4,
			sepiaBase: 0,
			hueShiftDeg: 0
		}
	},
	{
		id: "sunset_lounge",
		name: "Sunset Lounge",
		tagline: "Golden-hour coral glow & warm dusk flare",
		description: "Directional golden-hour sunlight wash blending apricot highlights with velvety twilight shadows.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#301A1D",
			backdropB: "#592C27",
			glowPrimary: "rgba(251, 146, 60, 0.40)",
			glowSecondary: "rgba(244, 63, 94, 0.26)",
			accent: "#F97316",
			border: "#9A4A3A",
			frameInk: "#FFF1E6",
			isDark: true
		},
		defaultLighting: {
			brightness: 4,
			warmth: 34,
			colorTint: 12,
			ambientGlow: 56,
			vignette: 34,
			softEffect: 28,
			environmentIntensity: 82
		},
		recommendedProps: [
			"rainbow_prism",
			"sparkle_burst",
			"floating_hearts"
		],
		frameStyle: "sunset_wash",
		filterSignature: {
			contrastDelta: 6,
			saturateDelta: 18,
			sepiaBase: 16,
			hueShiftDeg: -4
		}
	},
	{
		id: "arcade_night",
		name: "Arcade Night",
		tagline: "Retro phosphor glow & playful CRT scanlines",
		description: "Electric cobalt and violet cabinet glow paired with crisp viewfinder corners and subtle retro scanlines.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#0E1226",
			backdropB: "#181E42",
			glowPrimary: "rgba(56, 189, 248, 0.34)",
			glowSecondary: "rgba(168, 85, 247, 0.30)",
			accent: "#38BDF8",
			border: "#334685",
			frameInk: "#E0F2FE",
			isDark: true
		},
		defaultLighting: {
			brightness: 0,
			warmth: -18,
			colorTint: -14,
			ambientGlow: 52,
			vignette: 44,
			softEffect: 14,
			environmentIntensity: 82
		},
		recommendedProps: [
			"camera_rec_hud",
			"neon_bolt",
			"star_cluster"
		],
		frameStyle: "arcade_crt",
		filterSignature: {
			contrastDelta: 12,
			saturateDelta: 20,
			sepiaBase: 0,
			hueShiftDeg: 6
		}
	},
	{
		id: "seasonal_studio",
		name: "Seasonal Studio",
		tagline: "Configurable Spring, Summer, Autumn & Winter mood",
		description: "Switch effortlessly between four curated seasonal color palettes, ambient lighting washes, and matching seasonal accents.",
		renderMode: "atmosphere_overlay",
		palette: {
			backdropA: "#FDF4F7",
			backdropB: "#EBF7F0",
			glowPrimary: "rgba(244, 169, 196, 0.34)",
			glowSecondary: "rgba(176, 224, 198, 0.28)",
			accent: "#D96B93",
			border: "#DFC5D0",
			frameInk: "#4A2B38",
			isDark: false
		},
		defaultLighting: {
			brightness: 5,
			warmth: 6,
			colorTint: 0,
			ambientGlow: 42,
			vignette: 22,
			softEffect: 24,
			environmentIntensity: 75
		},
		recommendedProps: [
			"seasonal_blossom",
			"sparkle_burst",
			"polaroid_tape"
		],
		frameStyle: "seasonal_crest",
		filterSignature: {
			contrastDelta: 2,
			saturateDelta: 10,
			sepiaBase: 4,
			hueShiftDeg: 0
		}
	}
];
var STUDIO_PROPS_CATALOG = [
	{
		id: "floating_hearts",
		label: "Floating Hearts",
		category: "mood",
		defaultScale: 1,
		accentColor: "#F43F5E"
	},
	{
		id: "star_cluster",
		label: "Star Cluster",
		category: "mood",
		defaultScale: 1,
		accentColor: "#F59E0B"
	},
	{
		id: "sparkle_burst",
		label: "Sparkles",
		category: "mood",
		defaultScale: .95,
		accentColor: "#FDE047"
	},
	{
		id: "film_sprockets",
		label: "Film Strip Edge",
		category: "cinema",
		defaultScale: 1.1,
		accentColor: "#E7E5E4"
	},
	{
		id: "seasonal_blossom",
		label: "Seasonal Accent",
		category: "seasonal",
		defaultScale: 1.05,
		accentColor: "#EC4899"
	},
	{
		id: "neon_ring",
		label: "Neon Halo",
		category: "neon",
		defaultScale: 1.15,
		accentColor: "#22D3EE"
	},
	{
		id: "neon_bolt",
		label: "Neon Bolt",
		category: "neon",
		defaultScale: .95,
		accentColor: "#E879F9"
	},
	{
		id: "camera_rec_hud",
		label: "REC Viewfinder",
		category: "cinema",
		defaultScale: 1,
		accentColor: "#EF4444"
	},
	{
		id: "focus_reticle",
		label: "Focus Reticle",
		category: "cinema",
		defaultScale: 1.1,
		accentColor: "#F8FAFC"
	},
	{
		id: "polaroid_tape",
		label: "Washi Tape",
		category: "mood",
		defaultScale: 1.05,
		accentColor: "#F5D0A9"
	},
	{
		id: "rainbow_prism",
		label: "Light Prism",
		category: "neon",
		defaultScale: 1.1,
		accentColor: "#C084FC"
	},
	{
		id: "vintage_stamp",
		label: "Studio Stamp",
		category: "cinema",
		defaultScale: 1,
		accentColor: "#F59E0B"
	}
];
var ENVIRONMENT_ID_SET = new Set(VIRTUAL_ENVIRONMENTS.map((e) => e.id));
new Set(SEASONAL_VARIANTS.map((s) => s.id));
new Set(STUDIO_PROPS_CATALOG.map((p) => p.id));
new Set(PHOTOBOOTH_LAYOUTS.map((l) => l.id));
function isValidVirtualEnvironmentId(value) {
	return typeof value === "string" && ENVIRONMENT_ID_SET.has(value);
}
function getVirtualEnvironment(id) {
	return VIRTUAL_ENVIRONMENTS.find((env) => env.id === id) ?? VIRTUAL_ENVIRONMENTS[4];
}
function getSeasonalVariant(id) {
	return SEASONAL_VARIANTS.find((s) => s.id === id) ?? SEASONAL_VARIANTS[0];
}
function getEffectiveEnvironmentPalette(environmentId, seasonalVariant) {
	const env = getVirtualEnvironment(environmentId);
	if (env.id !== "seasonal_studio") return env.palette;
	const season = getSeasonalVariant(seasonalVariant);
	return {
		...env.palette,
		backdropA: season.backdropA,
		backdropB: season.backdropB,
		glowPrimary: season.glowPrimary,
		glowSecondary: season.glowSecondary,
		accent: season.accent
	};
}
function getStudioPropDefinition(id) {
	return STUDIO_PROPS_CATALOG.find((p) => p.id === id) ?? STUDIO_PROPS_CATALOG[0];
}
/**
* Generates a GPU-accelerated CSS filter string matching the Canvas lighting pass
* so live <video> previews run smoothly at 30/60fps without per-frame pixel readbacks.
*/
function buildLivePreviewCssFilter(config) {
	if (!config || !config.enabled) return "none";
	const env = getVirtualEnvironment(config.environmentId);
	const envScale = Math.max(0, Math.min(1, config.lighting.environmentIntensity / 100));
	const brightnessPct = Math.round(100 + config.lighting.brightness * .75);
	const contrastPct = Math.round(100 + env.filterSignature.contrastDelta * envScale - config.lighting.softEffect * .08);
	const saturatePct = Math.round(100 + env.filterSignature.saturateDelta * envScale + config.lighting.warmth * .22);
	const sepiaPct = Math.round(Math.max(0, env.filterSignature.sepiaBase * envScale + Math.max(0, config.lighting.warmth) * .35));
	const hueDeg = Math.round(env.filterSignature.hueShiftDeg * envScale + config.lighting.colorTint * .45);
	const softBlurPx = config.lighting.softEffect > 35 ? Number(((config.lighting.softEffect - 35) * .012).toFixed(2)) : 0;
	const parts = [
		`brightness(${Math.max(55, Math.min(145, brightnessPct))}%)`,
		`contrast(${Math.max(75, Math.min(135, contrastPct))}%)`,
		`saturate(${Math.max(45, Math.min(165, saturatePct))}%)`
	];
	if (sepiaPct > 0) parts.push(`sepia(${Math.min(55, sepiaPct)}%)`);
	if (hueDeg !== 0) parts.push(`hue-rotate(${hueDeg}deg)`);
	if (softBlurPx > 0) parts.push(`blur(${softBlurPx}px)`);
	return parts.join(" ");
}
export { getVirtualEnvironment as a, getStudioPropDefinition as i, getEffectiveEnvironmentPalette as n, isValidVirtualEnvironmentId as o, getSeasonalVariant as r, buildLivePreviewCssFilter as t };

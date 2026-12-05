import { F as invalidateQueryPrefix, M as useAuth, U as useRouter, h as Button, l as Alert, v as useToast, z as primeCachedMediaBlob } from "./index-ClV2PDR6.js";
import { H as RefreshCw, Ut as CloudUpload, dt as Lock, j as ShieldCheck, ln as require_react, t as X, vt as Images } from "./vendor-icons-BEWcrFZh.js";
import { t as require_jsx_runtime } from "./vendor-react-B-rKNXdk.js";
import { a as formatPhotoBytes, c as uploadPhotoWithProgress, n as createThumbnailBlob, s as generateUploadIdempotencyKey, t as GalleryUploadError } from "./gallery-client-CLnj_3Eo.js";
import { r as getPhotoboothLayout } from "./layouts-Ckv7kf4E.js";
import { a as getVirtualEnvironment, i as getStudioPropDefinition, n as getEffectiveEnvironmentPalette, r as getSeasonalVariant, t as buildLivePreviewCssFilter } from "./catalog-BKiaLmvN.js";
// src/lib/studio/filters.ts
var DEFAULT_ADJUSTMENTS = {
	brightness: 0,
	contrast: 0,
	saturation: 0,
	temperature: 0,
	tint: 0,
	exposure: 0,
	highlights: 0,
	shadows: 0
};
var ADJUSTMENT_DEFINITIONS = [
	{
		key: "exposure",
		label: "Exposure",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "EV",
		formatValue: (v) => `${v >= 0 ? "+" : ""}${(v / 50).toFixed(2)} EV`
	},
	{
		key: "brightness",
		label: "Brightness",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "contrast",
		label: "Contrast",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "highlights",
		label: "Highlights",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "shadows",
		label: "Shadows",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "saturation",
		label: "Saturation",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "temperature",
		label: "Temperature",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	},
	{
		key: "tint",
		label: "Tint",
		min: -100,
		max: 100,
		step: 1,
		defaultValue: 0,
		unit: "",
		formatValue: (v) => `${v > 0 ? "+" : ""}${v}`
	}
];
var FILTER_PRESETS = [
	{
		id: "original",
		name: "Original",
		shortLabel: "Original",
		description: "Unmodified natural color from your captured frame.",
		swatchGradient: "linear-gradient(135deg, #E8E3DC 0%, #B8B0A6 100%)",
		profile: {
			rgbGain: [
				1,
				1,
				1
			],
			rgbOffset: [
				0,
				0,
				0
			],
			contrast: 1,
			saturation: 1,
			blackLift: 0,
			highlightRollOff: 0,
			shadowTint: [
				0,
				0,
				0
			],
			highlightTint: [
				0,
				0,
				0
			],
			softGlow: 0,
			vignette: 0,
			grain: 0
		}
	},
	{
		id: "warm_film",
		name: "Warm Film",
		shortLabel: "Warm Film",
		description: "Amber-balanced 35mm portrait stock with creamy highlights and gentle grain.",
		swatchGradient: "linear-gradient(135deg, #F0C49A 0%, #B96B48 100%)",
		profile: {
			rgbGain: [
				1.07,
				1.01,
				.91
			],
			rgbOffset: [
				6,
				2,
				-6
			],
			contrast: 1.06,
			saturation: 1.08,
			blackLift: 10,
			highlightRollOff: 6,
			shadowTint: [
				10,
				4,
				-6
			],
			highlightTint: [
				14,
				7,
				-8
			],
			softGlow: .08,
			vignette: .16,
			grain: 6
		}
	},
	{
		id: "soft_matte",
		name: "Soft Matte",
		shortLabel: "Soft Matte",
		description: "Velvety lifted blacks, gentle highlight roll-off, and calm muted tones.",
		swatchGradient: "linear-gradient(135deg, #E2D9CE 0%, #8F867D 100%)",
		profile: {
			rgbGain: [
				1.01,
				1,
				.98
			],
			rgbOffset: [
				2,
				2,
				1
			],
			contrast: .88,
			saturation: .82,
			blackLift: 28,
			highlightRollOff: 16,
			shadowTint: [
				8,
				6,
				8
			],
			highlightTint: [
				4,
				2,
				-2
			],
			softGlow: .12,
			vignette: .08,
			grain: 3
		}
	},
	{
		id: "classic_monochrome",
		name: "Classic Monochrome",
		shortLabel: "Mono",
		description: "Timeless silver-gelatin black & white with crisp tonal separation.",
		swatchGradient: "linear-gradient(135deg, #F2F2F2 0%, #242427 100%)",
		profile: {
			rgbGain: [
				1.02,
				1.02,
				1.02
			],
			rgbOffset: [
				0,
				0,
				0
			],
			contrast: 1.24,
			saturation: 0,
			blackLift: 4,
			highlightRollOff: 4,
			shadowTint: [
				0,
				0,
				0
			],
			highlightTint: [
				0,
				0,
				0
			],
			softGlow: 0,
			vignette: .18,
			grain: 7
		}
	},
	{
		id: "cool_studio",
		name: "Cool Studio",
		shortLabel: "Cool Studio",
		description: "Clean daylight strobe balance with crisp cobalt-tinted shadows.",
		swatchGradient: "linear-gradient(135deg, #CFE2F5 0%, #3F638E 100%)",
		profile: {
			rgbGain: [
				.93,
				1.01,
				1.09
			],
			rgbOffset: [
				-5,
				1,
				8
			],
			contrast: 1.1,
			saturation: .96,
			blackLift: 4,
			highlightRollOff: 2,
			shadowTint: [
				-8,
				2,
				16
			],
			highlightTint: [
				-4,
				2,
				8
			],
			softGlow: 0,
			vignette: .08,
			grain: 0
		}
	},
	{
		id: "golden_hour",
		name: "Golden Hour",
		shortLabel: "Golden Hr",
		description: "Sunlit honey highlights, warm terracotta glow, and rich luminous midtones.",
		swatchGradient: "linear-gradient(135deg, #FBD28B 0%, #D96D36 100%)",
		profile: {
			rgbGain: [
				1.14,
				1.04,
				.84
			],
			rgbOffset: [
				12,
				5,
				-10
			],
			contrast: 1.08,
			saturation: 1.2,
			blackLift: 8,
			highlightRollOff: 6,
			shadowTint: [
				14,
				2,
				-10
			],
			highlightTint: [
				24,
				14,
				-14
			],
			softGlow: .22,
			vignette: .14,
			grain: 2
		}
	},
	{
		id: "vintage_fade",
		name: "Vintage Fade",
		shortLabel: "Vintage",
		description: "Archival 70s print fade with dusty teal shadows and sun-warmed cream whites.",
		swatchGradient: "linear-gradient(135deg, #E8D5B5 0%, #5B736E 100%)",
		profile: {
			rgbGain: [
				1.04,
				1.01,
				.92
			],
			rgbOffset: [
				6,
				4,
				-2
			],
			contrast: .86,
			saturation: .72,
			blackLift: 34,
			highlightRollOff: 20,
			shadowTint: [
				-6,
				12,
				14
			],
			highlightTint: [
				18,
				12,
				-10
			],
			softGlow: .1,
			vignette: .24,
			grain: 11
		}
	},
	{
		id: "high_contrast",
		name: "High Contrast",
		shortLabel: "Hi-Contrast",
		description: "Bold editorial punch with deep shadows, crisp highlights, and vivid color.",
		swatchGradient: "linear-gradient(135deg, #FF7058 0%, #191820 100%)",
		profile: {
			rgbGain: [
				1.03,
				1.02,
				1.03
			],
			rgbOffset: [
				-4,
				-4,
				-4
			],
			contrast: 1.38,
			saturation: 1.22,
			blackLift: 0,
			highlightRollOff: 0,
			shadowTint: [
				-6,
				-6,
				-4
			],
			highlightTint: [
				8,
				8,
				6
			],
			softGlow: 0,
			vignette: .12,
			grain: 0
		}
	},
	{
		id: "soft_glow",
		name: "Soft Glow",
		shortLabel: "Soft Glow",
		description: "Airy pro-mist diffusion with pastel highlight bloom and flattering skin warmth.",
		swatchGradient: "linear-gradient(135deg, #FCE7EC 0%, #D99B9C 100%)",
		profile: {
			rgbGain: [
				1.05,
				1.02,
				1.01
			],
			rgbOffset: [
				10,
				8,
				8
			],
			contrast: .91,
			saturation: .94,
			blackLift: 16,
			highlightRollOff: 10,
			shadowTint: [
				10,
				6,
				10
			],
			highlightTint: [
				16,
				12,
				14
			],
			softGlow: .36,
			vignette: .06,
			grain: 2
		}
	},
	{
		id: "cinematic",
		name: "Cinematic",
		shortLabel: "Cinematic",
		description: "Theatrical teal-shadow and warm-amber highlight split toning with dramatic depth.",
		swatchGradient: "linear-gradient(135deg, #E8A76E 0%, #1D4B5A 100%)",
		profile: {
			rgbGain: [
				1.04,
				1,
				.98
			],
			rgbOffset: [
				-2,
				0,
				2
			],
			contrast: 1.2,
			saturation: 1.04,
			blackLift: 6,
			highlightRollOff: 8,
			shadowTint: [
				-18,
				8,
				22
			],
			highlightTint: [
				22,
				10,
				-14
			],
			softGlow: .06,
			vignette: .28,
			grain: 5
		}
	}
];
function getFilterPreset(id) {
	return FILTER_PRESETS.find((preset) => preset.id === id) ?? FILTER_PRESETS[0];
}
function hasNonDefaultAdjustments(adjustments) {
	return Object.keys(DEFAULT_ADJUSTMENTS).some((key) => adjustments[key] !== DEFAULT_ADJUSTMENTS[key]);
}
// src/lib/studio/pixel-processor.ts
function clamp255(value) {
	if (value <= 0) return 0;
	if (value >= 255) return 255;
	return value;
}
/**
* Deterministic fast hash for repeatable film grain across preview and export renders.
*/
function deterministicNoise(index) {
	let n = index ^ 61 ^ index >>> 16;
	n = n + (n << 3);
	n = n ^ n >>> 4;
	n = Math.imul(n, 668265261);
	n = n ^ n >>> 15;
	return (n >>> 0) / 0xffffffff * 2 - 1;
}
/**
* Applies a Phase 6 FilterColorProfile directly onto an RGBA buffer with smooth 0..100 intensity blending.
* Shared by both Creative Studio and the filter-first Photobooth capture pipeline.
*/
function applyFilterProfileToRgba(rgba, width, height, preset, filterIntensity) {
	const t = Math.max(0, Math.min(100, filterIntensity)) / 100;
	if (t <= 0) return;
	const fGainR = 1 + (preset.rgbGain[0] - 1) * t;
	const fGainG = 1 + (preset.rgbGain[1] - 1) * t;
	const fGainB = 1 + (preset.rgbGain[2] - 1) * t;
	const fOffR = preset.rgbOffset[0] * t;
	const fOffG = preset.rgbOffset[1] * t;
	const fOffB = preset.rgbOffset[2] * t;
	const fContrast = 1 + (preset.contrast - 1) * t;
	const fSat = 1 + (preset.saturation - 1) * t;
	const fBlackLift = preset.blackLift * t;
	const fHighRoll = preset.highlightRollOff * t;
	const fShadowR = preset.shadowTint[0] * t;
	const fShadowG = preset.shadowTint[1] * t;
	const fShadowB = preset.shadowTint[2] * t;
	const fHighR = preset.highlightTint[0] * t;
	const fHighG = preset.highlightTint[1] * t;
	const fHighB = preset.highlightTint[2] * t;
	const fGlow = preset.softGlow * t;
	const fVignette = preset.vignette * t;
	const fGrain = preset.grain * t;
	const invHalfW = width > 1 ? 2 / width : 0;
	const invHalfH = height > 1 ? 2 / height : 0;
	let pixelIndex = 0;
	for (let y = 0; y < height; y++) {
		const ny = y * invHalfH - 1;
		const ny2 = ny * ny;
		for (let x = 0; x < width; x++) {
			const i = pixelIndex * 4;
			let r = rgba[i] * fGainR + fOffR;
			let g = rgba[i + 1] * fGainG + fOffG;
			let b = rgba[i + 2] * fGainB + fOffB;
			if (fContrast !== 1) {
				r = (r - 128) * fContrast + 128;
				g = (g - 128) * fContrast + 128;
				b = (b - 128) * fContrast + 128;
			}
			if (fSat !== 1) {
				const luma = .2126 * r + .7152 * g + .0722 * b;
				r = luma + (r - luma) * fSat;
				g = luma + (g - luma) * fSat;
				b = luma + (b - luma) * fSat;
			}
			const normLuma = clamp255(.2126 * r + .7152 * g + .0722 * b) / 255;
			const shadowWeight = Math.max(0, 1 - normLuma * 1.65);
			const highlightWeight = Math.max(0, (normLuma - .38) / .62);
			r += fShadowR * shadowWeight + fHighR * highlightWeight;
			g += fShadowG * shadowWeight + fHighG * highlightWeight;
			b += fShadowB * shadowWeight + fHighB * highlightWeight;
			if (fGlow > 0) {
				const bloom = Math.pow(normLuma, 1.4) * 34 * fGlow;
				r += bloom;
				g += bloom * .96;
				b += bloom * .94;
			}
			if (fBlackLift > 0 || fHighRoll > 0) {
				const span = (255 - fBlackLift - fHighRoll) / 255;
				r = fBlackLift + clamp255(r) * span;
				g = fBlackLift + clamp255(g) * span;
				b = fBlackLift + clamp255(b) * span;
			}
			if (fVignette > 0) {
				const nx = x * invHalfW - 1;
				const dist2 = nx * nx + ny2;
				if (dist2 > .35) {
					const vigFactor = Math.max(.45, 1 - (dist2 - .35) * fVignette * .85);
					r *= vigFactor;
					g *= vigFactor;
					b *= vigFactor;
				}
			}
			if (fGrain > 0) {
				const noise = deterministicNoise(pixelIndex) * fGrain;
				r += noise;
				g += noise;
				b += noise;
			}
			rgba[i] = clamp255(r);
			rgba[i + 1] = clamp255(g);
			rgba[i + 2] = clamp255(b);
			pixelIndex += 1;
		}
	}
}
/**
* Applies all 8 real-time color adjustments followed by the selected filter preset
* (blended smoothly by filterIntensity 0..100) directly onto an RGBA Uint8ClampedArray.
*
* Pure and DOM-free: runs identically in unit tests, preview canvases, and full-res export canvases.
*/
function applyColorAndFilterPipeline(rgba, width, height, adjustments, filterId, filterIntensity) {
	const hasAdj = hasNonDefaultAdjustments(adjustments);
	const t = Math.max(0, Math.min(100, filterIntensity)) / 100;
	const applyFilter = filterId !== "original" && t > 0;
	if (!hasAdj && !applyFilter) return;
	const preset = getFilterPreset(filterId).profile;
	const exposureGain = Math.pow(2, adjustments.exposure / 50);
	const brightnessOffset = adjustments.brightness * 1.15;
	const contrastFactor = adjustments.contrast >= 0 ? 1 + adjustments.contrast / 100 * 1.15 : 1 + adjustments.contrast / 100 * .72;
	const satFactor = 1 + adjustments.saturation / 100;
	const tempShift = adjustments.temperature * .65;
	const tintShift = adjustments.tint * .55;
	const highlightAdj = adjustments.highlights * .9;
	const shadowAdj = adjustments.shadows * .9;
	const fGainR = 1 + (preset.rgbGain[0] - 1) * t;
	const fGainG = 1 + (preset.rgbGain[1] - 1) * t;
	const fGainB = 1 + (preset.rgbGain[2] - 1) * t;
	const fOffR = preset.rgbOffset[0] * t;
	const fOffG = preset.rgbOffset[1] * t;
	const fOffB = preset.rgbOffset[2] * t;
	const fContrast = 1 + (preset.contrast - 1) * t;
	const fSat = 1 + (preset.saturation - 1) * t;
	const fBlackLift = preset.blackLift * t;
	const fHighRoll = preset.highlightRollOff * t;
	const fShadowR = preset.shadowTint[0] * t;
	const fShadowG = preset.shadowTint[1] * t;
	const fShadowB = preset.shadowTint[2] * t;
	const fHighR = preset.highlightTint[0] * t;
	const fHighG = preset.highlightTint[1] * t;
	const fHighB = preset.highlightTint[2] * t;
	const fGlow = preset.softGlow * t;
	const fVignette = preset.vignette * t;
	const fGrain = preset.grain * t;
	const invHalfW = width > 1 ? 2 / width : 0;
	const invHalfH = height > 1 ? 2 / height : 0;
	let pixelIndex = 0;
	for (let y = 0; y < height; y++) {
		const ny = y * invHalfH - 1;
		const ny2 = ny * ny;
		for (let x = 0; x < width; x++) {
			const i = pixelIndex * 4;
			let r = rgba[i];
			let g = rgba[i + 1];
			let b = rgba[i + 2];
			if (hasAdj) {
				if (adjustments.exposure !== 0) {
					r *= exposureGain;
					g *= exposureGain;
					b *= exposureGain;
				}
				if (adjustments.brightness !== 0) {
					r += brightnessOffset;
					g += brightnessOffset;
					b += brightnessOffset;
				}
				if (adjustments.contrast !== 0) {
					r = (r - 128) * contrastFactor + 128;
					g = (g - 128) * contrastFactor + 128;
					b = (b - 128) * contrastFactor + 128;
				}
				if (adjustments.highlights !== 0 || adjustments.shadows !== 0) {
					const luma = (.2126 * clamp255(r) + .7152 * clamp255(g) + .0722 * clamp255(b)) / 255;
					if (adjustments.highlights !== 0 && luma > .45) {
						const delta = highlightAdj * Math.pow((luma - .45) / .55, 1.35);
						r += delta;
						g += delta;
						b += delta;
					}
					if (adjustments.shadows !== 0 && luma < .55) {
						const delta = shadowAdj * Math.pow((.55 - luma) / .55, 1.35);
						r += delta;
						g += delta;
						b += delta;
					}
				}
				if (adjustments.temperature !== 0) {
					r += tempShift;
					g += tempShift * .14;
					b -= tempShift;
				}
				if (adjustments.tint !== 0) {
					g += tintShift;
					r -= tintShift * .45;
					b -= tintShift * .45;
				}
				if (adjustments.saturation !== 0) {
					const luma = .2126 * r + .7152 * g + .0722 * b;
					r = luma + (r - luma) * satFactor;
					g = luma + (g - luma) * satFactor;
					b = luma + (b - luma) * satFactor;
				}
				r = clamp255(r);
				g = clamp255(g);
				b = clamp255(b);
			}
			if (applyFilter) {
				r = r * fGainR + fOffR;
				g = g * fGainG + fOffG;
				b = b * fGainB + fOffB;
				if (fContrast !== 1) {
					r = (r - 128) * fContrast + 128;
					g = (g - 128) * fContrast + 128;
					b = (b - 128) * fContrast + 128;
				}
				if (fSat !== 1) {
					const luma = .2126 * r + .7152 * g + .0722 * b;
					r = luma + (r - luma) * fSat;
					g = luma + (g - luma) * fSat;
					b = luma + (b - luma) * fSat;
				}
				const normLuma = clamp255(.2126 * r + .7152 * g + .0722 * b) / 255;
				const shadowWeight = Math.max(0, 1 - normLuma * 1.65);
				const highlightWeight = Math.max(0, (normLuma - .38) / .62);
				r += fShadowR * shadowWeight + fHighR * highlightWeight;
				g += fShadowG * shadowWeight + fHighG * highlightWeight;
				b += fShadowB * shadowWeight + fHighB * highlightWeight;
				if (fGlow > 0) {
					const bloom = Math.pow(normLuma, 1.4) * 34 * fGlow;
					r += bloom;
					g += bloom * .96;
					b += bloom * .94;
				}
				if (fBlackLift > 0 || fHighRoll > 0) {
					const span = (255 - fBlackLift - fHighRoll) / 255;
					r = fBlackLift + clamp255(r) * span;
					g = fBlackLift + clamp255(g) * span;
					b = fBlackLift + clamp255(b) * span;
				}
				if (fVignette > 0) {
					const nx = x * invHalfW - 1;
					const dist2 = nx * nx + ny2;
					if (dist2 > .35) {
						const vigFactor = Math.max(.45, 1 - (dist2 - .35) * fVignette * .85);
						r *= vigFactor;
						g *= vigFactor;
						b *= vigFactor;
					}
				}
				if (fGrain > 0) {
					const noise = deterministicNoise(pixelIndex) * fGrain;
					r += noise;
					g += noise;
					b += noise;
				}
			}
			rgba[i] = clamp255(r);
			rgba[i + 1] = clamp255(g);
			rgba[i + 2] = clamp255(b);
			pixelIndex += 1;
		}
	}
}
// src/lib/photobooth/booth-frames.ts
var BOOTH_FRAMES = [
	{
		id: "none",
		name: "Original",
		shortName: "Original",
		plannedThemeSlot: null,
		licensingStatus: "none",
		authorizedAssetPath: null,
		licensedAssetUrl: null,
		licensedAssetUrls: null,
		hasSolidOuterBorder: false,
		palette: {
			outerBorder: "#DCD7CE",
			innerTrim: "#FAF9F6",
			accent: "#C8C2B8",
			secondary: "#ECE9E2",
			highlight: "#FFFFFF",
			stripBg: "#FAF9F6",
			stripBorder: "#DCD7CE",
			stripInk: "#4A4640"
		},
		footerTag: ""
	},
	{
		id: "hello_kitty",
		name: "Hello Kitty",
		shortName: "Hello Kitty",
		plannedThemeSlot: "Hello Kitty",
		licensingStatus: "licensed",
		authorizedAssetPath: "/assets/frames/licensed/hello-kitty.png",
		licensedAssetUrl: "/assets/frames/licensed/hello-kitty.png",
		licensedAssetUrls: null,
		hasSolidOuterBorder: true,
		photoInset: {
			top: .015,
			right: .015,
			bottom: .015,
			left: .015
		},
		palette: {
			outerBorder: "#F48FB1",
			innerTrim: "#FFFDF9",
			accent: "#E94E89",
			secondary: "#FDE2EC",
			highlight: "#FFD166",
			stripBg: "#FFF5F8",
			stripBorder: "#F4B6CC",
			stripInk: "#A32252"
		},
		footerTag: "HELLO KITTY"
	},
	{
		id: "my_melody",
		name: "My Melody",
		shortName: "My Melody",
		plannedThemeSlot: "My Melody",
		licensingStatus: "licensed",
		authorizedAssetPath: "/assets/frames/licensed/my-melody.png",
		licensedAssetUrl: "/assets/frames/licensed/my-melody.png",
		licensedAssetUrls: null,
		hasSolidOuterBorder: true,
		photoInset: {
			top: .012,
			right: .012,
			bottom: .025,
			left: .012
		},
		palette: {
			outerBorder: "#F9B9C3",
			innerTrim: "#FFF9FB",
			accent: "#E25E8A",
			secondary: "#FDE6EE",
			highlight: "#FFD4DE",
			stripBg: "#FFF6F8",
			stripBorder: "#F3BCC8",
			stripInk: "#983D5E"
		},
		footerTag: "MY MELODY"
	},
	{
		id: "kuromi",
		name: "Kuromi",
		shortName: "Kuromi",
		plannedThemeSlot: "Kuromi",
		licensingStatus: "licensed",
		authorizedAssetPath: "/assets/frames/licensed/kuromi.png",
		licensedAssetUrl: "/assets/frames/licensed/kuromi.png",
		licensedAssetUrls: null,
		hasSolidOuterBorder: true,
		photoInset: {
			top: .068,
			right: .02,
			bottom: .068,
			left: .02
		},
		palette: {
			outerBorder: "#C8B6F6",
			innerTrim: "#FBF8FF",
			accent: "#8E5FD4",
			secondary: "#EFE7FF",
			highlight: "#FAF5FF",
			stripBg: "#F4EEFF",
			stripBorder: "#C7B2EA",
			stripInk: "#5B3A8A"
		},
		footerTag: "KUROMI"
	},
	{
		id: "cinnamoroll",
		name: "Cinnamoroll",
		shortName: "Cinnamoroll",
		plannedThemeSlot: "Cinnamoroll",
		licensingStatus: "licensed",
		authorizedAssetPath: "/assets/frames/licensed/cinnamoroll.png",
		licensedAssetUrl: "/assets/frames/licensed/cinnamoroll.png",
		licensedAssetUrls: null,
		hasSolidOuterBorder: true,
		photoInset: {
			top: .012,
			right: .012,
			bottom: .012,
			left: .012
		},
		palette: {
			outerBorder: "#9AD6F8",
			innerTrim: "#FFFFFF",
			accent: "#59B0E6",
			secondary: "#E1F3FE",
			highlight: "#FFB5C8",
			stripBg: "#F2FAFF",
			stripBorder: "#A4D5F3",
			stripInk: "#2B6287"
		},
		footerTag: "CINNAMOROLL"
	},
	{
		id: "pompompurin",
		name: "Pompompurin",
		shortName: "Pompompurin",
		plannedThemeSlot: "Pompompurin",
		licensingStatus: "licensed",
		authorizedAssetPath: "/assets/frames/licensed/pompompurin.png",
		licensedAssetUrl: "/assets/frames/licensed/pompompurin.png",
		licensedAssetUrls: null,
		hasSolidOuterBorder: true,
		photoInset: {
			top: .034,
			right: .056,
			bottom: .048,
			left: .056
		},
		palette: {
			outerBorder: "#F5B056",
			innerTrim: "#FFFDF5",
			accent: "#8C5835",
			secondary: "#FDF0BD",
			highlight: "#F9D976",
			stripBg: "#FFFDF5",
			stripBorder: "#EFC074",
			stripInk: "#78492A"
		},
		footerTag: "POMPOMPURIN"
	},
	{
		id: "pochacco",
		name: "Pochacco",
		shortName: "Pochacco",
		plannedThemeSlot: "Pochacco",
		licensingStatus: "licensed",
		authorizedAssetPath: "/assets/frames/licensed/pochacco.png",
		licensedAssetUrl: "/assets/frames/licensed/pochacco.png",
		licensedAssetUrls: null,
		hasSolidOuterBorder: false,
		photoInset: {
			top: .014,
			right: .014,
			bottom: .014,
			left: .014
		},
		palette: {
			outerBorder: "#6FD0B8",
			innerTrim: "#FFFFFF",
			accent: "#F06558",
			secondary: "#DCF5EC",
			highlight: "#2E3A40",
			stripBg: "#F7FFFC",
			stripBorder: "#91D6BE",
			stripInk: "#245B4B"
		},
		footerTag: "POCHACCO"
	}
];
var BOOTH_FRAME_MAP = new Map(BOOTH_FRAMES.map((frame) => [frame.id, frame]));
function isValidBoothFrameId(value) {
	return typeof value === "string" && BOOTH_FRAME_MAP.has(value);
}
function getBoothFrame(id) {
	if (id && BOOTH_FRAME_MAP.has(id)) return BOOTH_FRAME_MAP.get(id);
	return BOOTH_FRAME_MAP.get("none");
}
function detectFrameOrientation(width, height) {
	if (width <= 0 || height <= 0) return "square";
	const ratio = width / height;
	if (ratio > 1.12) return "landscape";
	if (ratio < .89) return "portrait";
	return "square";
}
/**
* Pure proportional frame geometry shared identically between live preview and high-res export.
* Guarantees a generous, unobstructed transparent center window in portrait, landscape, and square sizes.
*/
function computeBoothFrameGeometry(width, height, frameId) {
	const safeW = Math.max(1, width);
	const safeH = Math.max(1, height);
	const orientation = detectFrameOrientation(safeW, safeH);
	if (getBoothFrame(frameId).id === "none") return {
		width: safeW,
		height: safeH,
		orientation,
		bandPx: 0,
		cornerRadiusPx: 0,
		ornamentRadiusPx: 0,
		safeInnerRect: {
			x: 0,
			y: 0,
			width: safeW,
			height: safeH
		},
		unobstructedAreaRatio: 1
	};
	const minEdge = Math.min(safeW, safeH);
	const bandPx = Math.max(4, Math.min(minEdge * .09, Math.round(minEdge * .048)));
	const cornerRadiusPx = Math.max(6, Math.round(minEdge * .036));
	const ornamentRadiusPx = Math.max(8, Math.round(minEdge * .072));
	const innerX = bandPx;
	const innerY = bandPx;
	const innerW = Math.max(1, safeW - bandPx * 2);
	const innerH = Math.max(1, safeH - bandPx * 2);
	return {
		width: safeW,
		height: safeH,
		orientation,
		bandPx,
		cornerRadiusPx,
		ornamentRadiusPx,
		safeInnerRect: {
			x: innerX,
			y: innerY,
			width: innerW,
			height: innerH
		},
		unobstructedAreaRatio: innerW * innerH / (safeW * safeH)
	};
}
/**
* Selects the best licensed transparent PNG/WebP URL for the target orientation if configured.
*/
function resolveLicensedFrameAssetUrl(frame, width, height) {
	if (frame.licensingStatus !== "licensed") return null;
	const orientation = detectFrameOrientation(width, height);
	const variants = frame.licensedAssetUrls;
	if (variants) {
		if (orientation === "portrait" && variants.portrait) return variants.portrait;
		if (orientation === "landscape" && variants.landscape) return variants.landscape;
		if (orientation === "square" && variants.square) return variants.square;
		if (variants.default) return variants.default;
		return variants.landscape ?? variants.portrait ?? variants.square ?? null;
	}
	return frame.licensedAssetUrl ?? null;
}
/**
* Bounded browser image cache for optional licensed transparent PNG/WebP frame assets.
* Automatically evicts least-recently-used entries and supports explicit teardown to avoid memory leaks.
*/
var FrameAssetCache = class {
	constructor(maxEntries = 8) {
		this.entries = /* @__PURE__ */ new Map();
		this.inflight = /* @__PURE__ */ new Map();
		this.maxEntries = Math.max(1, maxEntries);
	}
	getCached(url) {
		const found = this.entries.get(url) ?? null;
		if (found) {
			this.entries.delete(url);
			this.entries.set(url, found);
		}
		return found;
	}
	setCached(url, img) {
		if (this.entries.has(url)) this.entries.delete(url);
		else if (this.entries.size >= this.maxEntries) {
			const oldestKey = this.entries.keys().next().value;
			if (oldestKey) this.evict(oldestKey);
		}
		this.entries.set(url, img);
	}
	async load(url) {
		const existing = this.getCached(url);
		if (existing) return existing;
		const pending = this.inflight.get(url);
		if (pending) return pending;
		if (typeof Image === "undefined") return null;
		const promise = new Promise((resolve) => {
			const img = new Image();
			img.crossOrigin = "anonymous";
			img.decoding = "async";
			img.onload = () => {
				this.inflight.delete(url);
				this.setCached(url, img);
				resolve(img);
			};
			img.onerror = () => {
				this.inflight.delete(url);
				resolve(null);
			};
			img.src = url;
		});
		this.inflight.set(url, promise);
		return promise;
	}
	evict(url) {
		const img = this.entries.get(url);
		if (img) {
			img.src = "";
			this.entries.delete(url);
		}
	}
	dispose() {
		for (const img of this.entries.values()) try {
			img.src = "";
		} catch {}
		this.entries.clear();
		this.inflight.clear();
	}
	size() {
		return this.entries.size;
	}
};
/**
* Computes optional harmonious strip paper colors when a cute frame is selected.
* Returns null for 'none' so Original mode preserves exact Phase 5 / v1.3.1 paper styling.
*/
function computeFrameStripTheme(frameId, darkroomStyle) {
	const frame = getBoothFrame(frameId);
	if (frame.id === "none") return null;
	const { palette } = frame;
	if (darkroomStyle && frame.id !== "kuromi") return {
		backgroundColor: "#17151A",
		slotBackgroundColor: "#232028",
		borderColor: palette.outerBorder,
		inkColor: palette.innerTrim,
		footerSuffix: frame.footerTag ? ` · ${frame.footerTag}` : ""
	};
	return {
		backgroundColor: palette.stripBg,
		slotBackgroundColor: palette.secondary,
		borderColor: palette.stripBorder,
		inkColor: palette.stripInk,
		footerSuffix: frame.footerTag ? ` · ${frame.footerTag}` : ""
	};
}
function traceRoundedRect(ctx, x, y, w, h, r) {
	const radius = Math.max(0, Math.min(r, w / 2, h / 2));
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.lineTo(x + w - radius, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
	ctx.lineTo(x + w, y + h - radius);
	ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
	ctx.lineTo(x + radius, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
	ctx.lineTo(x, y + radius);
	ctx.quadraticCurveTo(x, y, x + radius, y);
	ctx.closePath();
}
/**
* Fills the outer frame band while keeping the inner rounded window 100% transparent via even-odd rule.
*/
function fillOuterBorderBand(ctx, dx, dy, dw, dh, band, innerRadius, fillStyle) {
	ctx.save();
	ctx.fillStyle = fillStyle;
	ctx.beginPath();
	ctx.rect(dx, dy, dw, dh);
	const ix = dx + band;
	const iy = dy + band;
	const iw = Math.max(1, dw - band * 2);
	const ih = Math.max(1, dh - band * 2);
	const r = Math.max(0, Math.min(innerRadius, iw / 2, ih / 2));
	ctx.moveTo(ix + r, iy);
	ctx.lineTo(ix + iw - r, iy);
	ctx.quadraticCurveTo(ix + iw, iy, ix + iw, iy + r);
	ctx.lineTo(ix + iw, iy + ih - r);
	ctx.quadraticCurveTo(ix + iw, iy + ih, ix + iw - r, iy + ih);
	ctx.lineTo(ix + r, iy + ih);
	ctx.quadraticCurveTo(ix, iy + ih, ix, iy + ih - r);
	ctx.lineTo(ix, iy + r);
	ctx.quadraticCurveTo(ix, iy, ix + r, iy);
	ctx.closePath();
	ctx.fill("evenodd");
	ctx.restore();
}
function drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, color, dotRadius, spacing) {
	ctx.save();
	ctx.fillStyle = color;
	const inset = band * .52;
	const margin = band * 1.5;
	const availW = Math.max(0, dw - margin * 2);
	const countX = Math.max(2, Math.floor(availW / spacing));
	const stepX = countX > 1 ? availW / (countX - 1) : 0;
	for (let i = 0; i < countX; i += 1) {
		const x = dx + margin + i * stepX;
		ctx.beginPath();
		ctx.arc(x, dy + inset, dotRadius, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(x, dy + dh - inset, dotRadius, 0, Math.PI * 2);
		ctx.fill();
	}
	const availH = Math.max(0, dh - margin * 2);
	const countY = Math.max(2, Math.floor(availH / spacing));
	const stepY = countY > 1 ? availH / (countY - 1) : 0;
	for (let i = 0; i < countY; i += 1) {
		const y = dy + margin + i * stepY;
		ctx.beginPath();
		ctx.arc(dx + inset, y, dotRadius, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(dx + dw - inset, y, dotRadius, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}
function drawRibbonBow(ctx, cx, cy, size, angleRad, fillColor, strokeColor, knotColor) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(angleRad);
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	ctx.strokeStyle = strokeColor;
	ctx.lineWidth = Math.max(1.2, size * .08);
	ctx.fillStyle = fillColor;
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.bezierCurveTo(-size * .45, -size * .55, -size * 1, -size * .28, -size * .85, size * .14);
	ctx.bezierCurveTo(-size * .72, size * .46, -size * .25, size * .34, 0, 0);
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.bezierCurveTo(size * .45, -size * .55, size * 1, -size * .28, size * .85, size * .14);
	ctx.bezierCurveTo(size * .72, size * .46, size * .25, size * .34, 0, 0);
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = knotColor;
	ctx.beginPath();
	ctx.arc(0, 0, size * .22, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.restore();
}
function drawFivePetalBlossom(ctx, cx, cy, radius, petalColor, centerColor, outlineColor) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = petalColor;
	ctx.strokeStyle = outlineColor;
	ctx.lineWidth = Math.max(1, radius * .1);
	for (let i = 0; i < 5; i += 1) {
		const a = i * Math.PI * 2 / 5 - Math.PI / 2;
		const px = Math.cos(a) * radius * .48;
		const py = Math.sin(a) * radius * .48;
		ctx.beginPath();
		ctx.arc(px, py, radius * .36, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
	ctx.fillStyle = centerColor;
	ctx.beginPath();
	ctx.arc(0, 0, radius * .24, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}
function drawFourPointSparkle$1(ctx, cx, cy, radius, fillColor, strokeColor) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = fillColor;
	ctx.beginPath();
	ctx.moveTo(0, -radius);
	ctx.quadraticCurveTo(radius * .18, -radius * .18, radius, 0);
	ctx.quadraticCurveTo(radius * .18, radius * .18, 0, radius);
	ctx.quadraticCurveTo(-radius * .18, radius * .18, -radius, 0);
	ctx.quadraticCurveTo(-radius * .18, -radius * .18, 0, -radius);
	ctx.closePath();
	ctx.fill();
	if (strokeColor) {
		ctx.strokeStyle = strokeColor;
		ctx.lineWidth = Math.max(1, radius * .09);
		ctx.stroke();
	}
	ctx.restore();
}
function drawSmallHeart(ctx, cx, cy, size, fillColor, strokeColor) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = fillColor;
	ctx.beginPath();
	ctx.moveTo(0, size * .45);
	ctx.bezierCurveTo(-size * .9, -size * .05, -size * .72, -size * .85, 0, -size * .28);
	ctx.bezierCurveTo(size * .72, -size * .85, size * .9, -size * .05, 0, size * .45);
	ctx.closePath();
	ctx.fill();
	if (strokeColor) {
		ctx.strokeStyle = strokeColor;
		ctx.lineWidth = Math.max(1, size * .1);
		ctx.stroke();
	}
	ctx.restore();
}
function drawCloudPuff(ctx, cx, cy, size, fillColor, strokeColor) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = fillColor;
	ctx.strokeStyle = strokeColor;
	ctx.lineWidth = Math.max(1.2, size * .08);
	ctx.beginPath();
	ctx.arc(-size * .42, size * .08, size * .34, Math.PI * .5, Math.PI * 1.65);
	ctx.arc(-size * .08, -size * .22, size * .4, Math.PI * 1.05, Math.PI * 1.95);
	ctx.arc(size * .36, -size * .04, size * .34, Math.PI * 1.35, Math.PI * .5);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.restore();
}
function drawCloverLeaf(ctx, cx, cy, radius, fillColor, strokeColor) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = fillColor;
	ctx.strokeStyle = strokeColor;
	ctx.lineWidth = Math.max(1, radius * .1);
	for (let i = 0; i < 4; i += 1) {
		const a = i * Math.PI / 2 + Math.PI / 4;
		ctx.beginPath();
		ctx.arc(Math.cos(a) * radius * .36, Math.sin(a) * radius * .36, radius * .34, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
	ctx.restore();
}
function drawCrescentMoon(ctx, cx, cy, radius, fillColor) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(-.35);
	ctx.fillStyle = fillColor;
	ctx.beginPath();
	ctx.arc(0, 0, radius, -Math.PI * .38, Math.PI * .38, true);
	const endX = Math.cos(Math.PI * .38) * radius;
	const endY = Math.sin(Math.PI * .38) * radius;
	ctx.quadraticCurveTo(-radius * .12, 0, endX, -endY);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}
function drawCheckeredCornerTag(ctx, x, y, size, colorA, colorB) {
	const cells = 3;
	const cell = size / cells;
	ctx.save();
	for (let r = 0; r < cells; r += 1) for (let c = 0; c < cells; c += 1) {
		ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
		ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
	}
	ctx.restore();
}
/**
* Draws the original cute placeholder decorative frame directly onto a 2D canvas context
* at `(dx, dy, dw, dh)` with a completely transparent center window.
* Shared identically by Live Camera Preview, Individual Shot Capture, and Multi-Photo Strip Composition.
*/
function drawPlaceholderBoothFrame(ctx, frameId, dx, dy, dw, dh) {
	const frame = getBoothFrame(frameId);
	if (frame.id === "none" || dw <= 2 || dh <= 2) return;
	const { bandPx: band, cornerRadiusPx: innerR, ornamentRadiusPx: orn } = computeBoothFrameGeometry(dw, dh, frame.id);
	const { palette } = frame;
	ctx.save();
	ctx.beginPath();
	ctx.rect(dx, dy, dw, dh);
	ctx.clip();
	fillOuterBorderBand(ctx, dx, dy, dw, dh, band, innerR, palette.outerBorder);
	const trimInset = band + Math.max(1, band * .08);
	traceRoundedRect(ctx, dx + trimInset, dy + trimInset, Math.max(1, dw - trimInset * 2), Math.max(1, dh - trimInset * 2), Math.max(4, innerR - 1));
	ctx.strokeStyle = palette.innerTrim;
	ctx.lineWidth = Math.max(1.5, band * .22);
	ctx.stroke();
	const midInset = band * .48;
	traceRoundedRect(ctx, dx + midInset, dy + midInset, Math.max(1, dw - midInset * 2), Math.max(1, dh - midInset * 2), Math.max(5, innerR + band * .32));
	ctx.save();
	ctx.strokeStyle = palette.innerTrim;
	ctx.globalAlpha = frame.id === "kuromi" ? .55 : .72;
	ctx.lineWidth = Math.max(1, band * .08);
	if (frame.id === "cinnamoroll" || frame.id === "pochacco") ctx.setLineDash([Math.max(4, band * .45), Math.max(3, band * .35)]);
	ctx.stroke();
	ctx.restore();
	const cInset = band * 1.15;
	const dotR = Math.max(1.8, band * .16);
	const spacing = Math.max(16, band * 1.8);
	if (frame.id === "hello_kitty") {
		drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR, spacing);
		drawRibbonBow(ctx, dx + cInset * 1.15, dy + cInset * 1.05, orn * .85, -.38, palette.outerBorder, palette.innerTrim, palette.highlight);
		drawRibbonBow(ctx, dx + dw - cInset * 1.15, dy + dh - cInset * 1.05, orn * .85, -.38, palette.outerBorder, palette.innerTrim, palette.highlight);
		drawSmallHeart(ctx, dx + dw - cInset * 1.05, dy + cInset * 1.05, orn * .5, palette.accent, palette.innerTrim);
		drawSmallHeart(ctx, dx + cInset * 1.05, dy + dh - cInset * 1.05, orn * .5, palette.accent, palette.innerTrim);
	} else if (frame.id === "my_melody") {
		drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR * 1.15, spacing * .9);
		drawFivePetalBlossom(ctx, dx + cInset * 1.1, dy + cInset * 1.1, orn * .68, palette.innerTrim, palette.accent, palette.accent);
		drawFivePetalBlossom(ctx, dx + dw - cInset * 1.1, dy + dh - cInset * 1.1, orn * .68, palette.innerTrim, palette.accent, palette.accent);
		drawFivePetalBlossom(ctx, dx + dw - cInset * 1.05, dy + cInset * 1.05, orn * .5, palette.secondary, palette.highlight, palette.accent);
		drawSmallHeart(ctx, dx + cInset * 1.05, dy + dh - cInset * 1.05, orn * .48, palette.accent, palette.innerTrim);
	} else if (frame.id === "kuromi") {
		drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR * .95, spacing);
		drawRibbonBow(ctx, dx + cInset * 1.15, dy + cInset * 1.05, orn * .8, -.35, palette.accent, palette.highlight, palette.innerTrim);
		drawCrescentMoon(ctx, dx + dw - cInset * 1.1, dy + cInset * 1.05, orn * .46, palette.innerTrim);
		drawFourPointSparkle$1(ctx, dx + cInset * 1.05, dy + dh - cInset * 1.05, orn * .55, palette.innerTrim, palette.outerBorder);
		drawFourPointSparkle$1(ctx, dx + dw - cInset * 1.1, dy + dh - cInset * 1.05, orn * .62, palette.accent, palette.highlight);
	} else if (frame.id === "cinnamoroll") {
		drawCloudPuff(ctx, dx + cInset * 1.25, dy + cInset * 1.05, orn * .78, palette.innerTrim, palette.accent);
		drawCloudPuff(ctx, dx + dw - cInset * 1.25, dy + dh - cInset * 1.05, orn * .78, palette.innerTrim, palette.accent);
		drawFourPointSparkle$1(ctx, dx + dw - cInset * 1.05, dy + cInset * 1.05, orn * .56, palette.highlight, palette.accent);
		drawFourPointSparkle$1(ctx, dx + cInset * 1.05, dy + dh - cInset * 1.05, orn * .52, palette.highlight, palette.accent);
		drawSmallHeart(ctx, dx + dw / 2, dy + band * .5, Math.max(4, band * .34), palette.innerTrim);
	} else if (frame.id === "pompompurin") {
		drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.accent, dotR * .9, spacing * 1.15);
		drawCloverLeaf(ctx, dx + cInset * 1.1, dy + cInset * 1.08, orn * .62, palette.highlight, palette.accent);
		drawCloverLeaf(ctx, dx + dw - cInset * 1.1, dy + dh - cInset * 1.08, orn * .62, palette.highlight, palette.accent);
		drawFourPointSparkle$1(ctx, dx + dw - cInset * 1.05, dy + cInset * 1.05, orn * .52, palette.innerTrim, palette.accent);
		drawSmallHeart(ctx, dx + cInset * 1.05, dy + dh - cInset * 1.05, orn * .48, palette.accent, palette.innerTrim);
	} else if (frame.id === "pochacco") {
		const tagSize = Math.max(12, band * 1.15);
		drawCheckeredCornerTag(ctx, dx + band * .25, dy + band * .25, tagSize, palette.highlight, palette.innerTrim);
		drawCheckeredCornerTag(ctx, dx + dw - band * .25 - tagSize, dy + dh - band * .25 - tagSize, tagSize, palette.highlight, palette.innerTrim);
		drawFourPointSparkle$1(ctx, dx + dw - cInset * 1.05, dy + cInset * 1.05, orn * .56, palette.accent, palette.innerTrim);
		drawFourPointSparkle$1(ctx, dx + cInset * 1.05, dy + dh - cInset * 1.05, orn * .56, palette.accent, palette.innerTrim);
		drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR * .85, spacing * 1.25);
	}
	ctx.restore();
}
/**
* Places a whole transparent-center character frame inside `(dx, dy, dw, dh)` without ever
* slicing off corner characters:
* - For normal aspect differences (ratio <= 1.65), fills the slot edge-to-edge cleanly.
* - For extreme aspect mismatches (e.g. a tall portrait frame on a wide 16:9 desktop webcam),
*   caps distortion at 1.45x from the frame's natural aspect and centers it so characters stay crisp.
*/
function computeAspectSafeFramePlacement(assetWidth, assetHeight, targetX, targetY, targetWidth, targetHeight) {
	const safeAW = Math.max(1, assetWidth);
	const safeAH = Math.max(1, assetHeight);
	const safeTW = Math.max(1, targetWidth);
	const safeTH = Math.max(1, targetHeight);
	const assetRatio = safeAW / safeAH;
	const targetRatio = safeTW / safeTH;
	if (Math.max(assetRatio / targetRatio, targetRatio / assetRatio) <= 1.14) return {
		dx: targetX,
		dy: targetY,
		dw: safeTW,
		dh: safeTH,
		hasOuterMargins: false
	};
	const maxStretch = 1.08;
	if (targetRatio > assetRatio) {
		const fittedW = Math.min(safeTW, safeTH * assetRatio * maxStretch);
		return {
			dx: targetX + (safeTW - fittedW) / 2,
			dy: targetY,
			dw: fittedW,
			dh: safeTH,
			hasOuterMargins: fittedW < safeTW - 1
		};
	} else {
		const fittedH = Math.min(safeTH, safeTW / assetRatio * maxStretch);
		return {
			dx: targetX,
			dy: targetY + (safeTH - fittedH) / 2,
			dw: safeTW,
			dh: fittedH,
			hasOuterMargins: fittedH < safeTH - 1
		};
	}
}
var sharedBrowserFrameCache = null;
function getDefaultBrowserFrameCache() {
	if (typeof Image === "undefined") return null;
	if (!sharedBrowserFrameCache) sharedBrowserFrameCache = new FrameAssetCache(12);
	return sharedBrowserFrameCache;
}
/**
* Resolves the aspect-true placement of a licensed Sanrio frame AND its inner photo aperture
* inside a layout slot `(dx, dy, dw, dh)`. Fitting the photo inside `photoRect` eliminates
* letterbox/pillarbox bars and outer photo bleed while keeping every character 100% unstretched.
*/
async function resolveSanrioFramedSlotLayout(frameId, dx, dy, dw, dh, assetCache) {
	const frame = getBoothFrame(frameId);
	if (frame.id === "none" || dw <= 0 || dh <= 0) return null;
	const licensedUrl = resolveLicensedFrameAssetUrl(frame, dw, dh);
	const resolvedCache = assetCache ?? getDefaultBrowserFrameCache();
	if (!licensedUrl || !resolvedCache) return null;
	const img = await resolvedCache.load(licensedUrl);
	if (!img || !(img.naturalWidth > 0 || img.width > 0)) return null;
	const natW = img.naturalWidth || img.width;
	const natH = img.naturalHeight || img.height;
	const placement = computeAspectSafeFramePlacement(natW, natH, dx, dy, dw, dh);
	const inset = frame.photoInset ?? {
		top: .012,
		right: .012,
		bottom: .012,
		left: .012
	};
	const fDx = Math.round(placement.dx);
	const fDy = Math.round(placement.dy);
	const fDw = Math.max(8, Math.round(placement.dw));
	const fDh = Math.max(8, Math.round(placement.dh));
	const pLeft = Math.round(fDw * inset.left);
	const pRight = Math.round(fDw * inset.right);
	const pTop = Math.round(fDh * inset.top);
	const pBottom = Math.round(fDh * inset.bottom);
	return {
		frame,
		image: img,
		natW,
		natH,
		frameRect: {
			dx: fDx,
			dy: fDy,
			dw: fDw,
			dh: fDh
		},
		photoRect: {
			dx: fDx + pLeft,
			dy: fDy + pTop,
			dw: Math.max(8, fDw - pLeft - pRight),
			dh: Math.max(8, fDh - pTop - pBottom)
		}
	};
}
/**
* Renders the selected Sanrio character frame onto a 2D canvas rectangle `(dx, dy, dw, dh)`.
* - Preserves true character proportions (no squishing/warping) across all 14 layouts.
* - When a slot's aspect ratio differs from the frame artwork, fills the outer letterbox/pillarbox
*   regions with a cohesive character-matched pastel studio mat and hairline trim so zero raw
*   photo pixels bleed awkwardly past the frame border.
*/
async function renderBoothFrameOnCanvas(ctx, frameId, dx, dy, dw, dh, assetCache) {
	const frame = getBoothFrame(frameId);
	if (frame.id === "none" || dw <= 0 || dh <= 0) return;
	const licensedUrl = resolveLicensedFrameAssetUrl(frame, dw, dh);
	const resolvedCache = assetCache ?? getDefaultBrowserFrameCache();
	if (licensedUrl && resolvedCache) {
		const img = await resolvedCache.load(licensedUrl);
		if (img && (img.naturalWidth > 0 || img.width > 0)) {
			const natW = img.naturalWidth || img.width;
			const natH = img.naturalHeight || img.height;
			const placement = computeAspectSafeFramePlacement(natW, natH, dx, dy, dw, dh);
			const minSide = Math.min(dw, dh);
			const hair = Math.max(1, minSide * .004);
			ctx.save();
			ctx.beginPath();
			ctx.rect(dx, dy, dw, dh);
			ctx.clip();
			if (placement.hasOuterMargins) {
				const leftGap = Math.max(0, placement.dx - dx);
				const rightGap = Math.max(0, dx + dw - (placement.dx + placement.dw));
				const topGap = Math.max(0, placement.dy - dy);
				const bottomGap = Math.max(0, dy + dh - (placement.dy + placement.dh));
				ctx.fillStyle = frame.palette.stripBg;
				if (leftGap > 0) ctx.fillRect(dx, dy, leftGap + 1, dh);
				if (rightGap > 0) ctx.fillRect(placement.dx + placement.dw - 1, dy, rightGap + 1, dh);
				if (topGap > 0) ctx.fillRect(dx, dy, dw, topGap + 1);
				if (bottomGap > 0) ctx.fillRect(dx, placement.dy + placement.dh - 1, dw, bottomGap + 1);
				const trimW = Math.max(3, Math.round(minSide * .022));
				ctx.fillStyle = frame.palette.outerBorder;
				ctx.globalAlpha = .85;
				ctx.fillRect(dx, dy, dw, trimW);
				ctx.fillRect(dx, dy + dh - trimW, dw, trimW);
				ctx.fillRect(dx, dy, trimW, dh);
				ctx.fillRect(dx + dw - trimW, dy, trimW, dh);
				ctx.globalAlpha = 1;
				ctx.strokeStyle = frame.palette.outerBorder;
				ctx.lineWidth = hair * 1.3;
				ctx.strokeRect(placement.dx, placement.dy, placement.dw, placement.dh);
			} else if (!frame.hasSolidOuterBorder) {
				ctx.strokeStyle = frame.palette.stripBorder;
				ctx.globalAlpha = .72;
				ctx.lineWidth = Math.max(2, minSide * .012);
				ctx.strokeRect(dx + ctx.lineWidth / 2, dy + ctx.lineWidth / 2, dw - ctx.lineWidth, dh - ctx.lineWidth);
				ctx.globalAlpha = 1;
			}
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			ctx.drawImage(img, 0, 0, natW, natH, placement.dx, placement.dy, placement.dw, placement.dh);
			ctx.restore();
			return;
		}
	}
	drawPlaceholderBoothFrame(ctx, frame.id, dx, dy, dw, dh);
}
// src/lib/virtual-studio/renderer.ts
/**
* Pure helper for PhotoCompositionService: harmonizes photobooth strip backdrop, border,
* and footer mark with the active Virtual Studio environment while preserving contrast.
*/
function computeStudioStripTheme(config, darkroomStyle, fallback) {
	if (!config || !config.enabled) return {
		backgroundColor: darkroomStyle ? "#16181D" : fallback.backgroundColor,
		slotBackgroundColor: darkroomStyle ? "#1E2027" : fallback.slotBackgroundColor,
		borderColor: darkroomStyle ? "#2E313B" : fallback.borderColor,
		inkColor: darkroomStyle ? "#A1A1AA" : "#57534E",
		footerSuffix: ""
	};
	const env = getVirtualEnvironment(config.environmentId);
	const palette = getEffectiveEnvironmentPalette(config.environmentId, config.seasonalVariant);
	const seasonLabel = env.id === "seasonal_studio" ? ` · ${getSeasonalVariant(config.seasonalVariant).label}` : "";
	return {
		backgroundColor: palette.backdropA,
		slotBackgroundColor: palette.backdropB,
		borderColor: palette.border,
		inkColor: palette.frameInk,
		footerSuffix: ` · ${env.name.toUpperCase()}${seasonLabel.toUpperCase()}`
	};
}
/**
* Stable fingerprint used by PhotoboothCapturePanel to trigger strip recomposition
* only when Virtual Studio environment/lighting/caption/props actually change.
*/
function buildVirtualStudioFingerprint(config) {
	if (!config || !config.enabled) return "vs:off";
	return JSON.stringify({
		e: config.environmentId,
		sv: config.seasonalVariant,
		l: config.lighting,
		p: config.props,
		c: config.caption
	});
}
function drawRoundedRectPath(ctx, x, y, w, h, r) {
	const radius = Math.max(0, Math.min(r, w / 2, h / 2));
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.lineTo(x + w - radius, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
	ctx.lineTo(x + w, y + h - radius);
	ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
	ctx.lineTo(x + radius, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
	ctx.lineTo(x, y + radius);
	ctx.quadraticCurveTo(x, y, x + radius, y);
	ctx.closePath();
}
function drawFivePointStar(ctx, cx, cy, outerR, innerR) {
	ctx.beginPath();
	for (let i = 0; i < 10; i += 1) {
		const r = i % 2 === 0 ? outerR : innerR;
		const angle = Math.PI / 5 * i - Math.PI / 2;
		const x = cx + Math.cos(angle) * r;
		const y = cy + Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(x, y);
		else ctx.lineTo(x, y);
	}
	ctx.closePath();
}
function drawFourPointSparkle(ctx, cx, cy, r) {
	ctx.beginPath();
	ctx.moveTo(cx, cy - r);
	ctx.quadraticCurveTo(cx + r * .14, cy - r * .14, cx + r, cy);
	ctx.quadraticCurveTo(cx + r * .14, cy + r * .14, cx, cy + r);
	ctx.quadraticCurveTo(cx - r * .14, cy + r * .14, cx - r, cy);
	ctx.quadraticCurveTo(cx - r * .14, cy - r * .14, cx, cy - r);
	ctx.closePath();
}
function drawHeart(ctx, cx, cy, size) {
	ctx.beginPath();
	const topCurveHeight = size * .3;
	ctx.moveTo(cx, cy + topCurveHeight);
	ctx.bezierCurveTo(cx, cy, cx - size / 2, cy, cx - size / 2, cy + topCurveHeight);
	ctx.bezierCurveTo(cx - size / 2, cy + (size + topCurveHeight) / 2, cx, cy + (size + topCurveHeight) * .72, cx, cy + size);
	ctx.bezierCurveTo(cx, cy + (size + topCurveHeight) * .72, cx + size / 2, cy + (size + topCurveHeight) / 2, cx + size / 2, cy + topCurveHeight);
	ctx.bezierCurveTo(cx + size / 2, cy, cx, cy, cx, cy + topCurveHeight);
	ctx.closePath();
}
/**
* Draws one curated vector prop onto a 2D canvas, matching StudioPropArt SVG geometry
* so live previews and final captured photos stay visually consistent.
*/
function drawStudioPropCanvas(ctx, placement, canvasWidth, canvasHeight, seasonalAccent) {
	const def = getStudioPropDefinition(placement.propId);
	const cx = placement.x / 100 * canvasWidth;
	const cy = placement.y / 100 * canvasHeight;
	const baseSize = Math.min(canvasWidth, canvasHeight) * .16 * placement.scale;
	const half = baseSize / 2;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(placement.rotation * Math.PI / 180);
	ctx.globalAlpha = Math.max(.2, Math.min(1, placement.opacity));
	switch (placement.propId) {
		case "floating_hearts":
			ctx.fillStyle = "#FB7185";
			drawHeart(ctx, -half * .25, -half * .45, baseSize * .52);
			ctx.fill();
			ctx.fillStyle = "#FDA4AF";
			drawHeart(ctx, half * .34, -half * .1, baseSize * .36);
			ctx.fill();
			ctx.fillStyle = "#FFE4E6";
			drawHeart(ctx, -half * .05, half * .12, baseSize * .26);
			ctx.fill();
			break;
		case "star_cluster":
			ctx.fillStyle = "#FBBF24";
			drawFivePointStar(ctx, -half * .18, -half * .12, baseSize * .28, baseSize * .12);
			ctx.fill();
			ctx.fillStyle = "#FDE68A";
			drawFivePointStar(ctx, half * .38, -half * .32, baseSize * .17, baseSize * .075);
			ctx.fill();
			ctx.fillStyle = "#FFFBEB";
			drawFivePointStar(ctx, half * .24, half * .32, baseSize * .14, baseSize * .06);
			ctx.fill();
			break;
		case "sparkle_burst":
			ctx.fillStyle = "#FEF08A";
			drawFourPointSparkle(ctx, 0, 0, baseSize * .42);
			ctx.fill();
			ctx.fillStyle = "#FFFFFF";
			drawFourPointSparkle(ctx, half * .56, -half * .46, baseSize * .2);
			ctx.fill();
			drawFourPointSparkle(ctx, -half * .54, half * .42, baseSize * .16);
			ctx.fill();
			break;
		case "film_sprockets": {
			const stripW = baseSize * 1.15;
			const stripH = baseSize * .42;
			ctx.fillStyle = "rgba(20, 18, 17, 0.85)";
			drawRoundedRectPath(ctx, -stripW / 2, -stripH / 2, stripW, stripH, baseSize * .05);
			ctx.fill();
			ctx.strokeStyle = "rgba(245, 240, 232, 0.55)";
			ctx.lineWidth = Math.max(1.5, baseSize * .02);
			ctx.stroke();
			ctx.fillStyle = "rgba(255, 250, 240, 0.9)";
			const holeCount = 6;
			const holeW = stripW / 12;
			const holeH = stripH * .26;
			for (let i = 0; i < holeCount; i += 1) {
				const hx = -stripW / 2 + holeW * .5 + i * holeW * 2;
				ctx.fillRect(hx, -stripH * .36, holeW, holeH);
				ctx.fillRect(hx, stripH * .1, holeW, holeH);
			}
			break;
		}
		case "seasonal_blossom":
			ctx.fillStyle = seasonalAccent ?? def.accentColor;
			for (let i = 0; i < 5; i += 1) {
				const angle = i * Math.PI * 2 / 5 - Math.PI / 2;
				ctx.save();
				ctx.rotate(angle);
				ctx.beginPath();
				ctx.ellipse(0, -baseSize * .24, baseSize * .15, baseSize * .22, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			}
			ctx.fillStyle = "#FEF3C7";
			ctx.beginPath();
			ctx.arc(0, 0, baseSize * .12, 0, Math.PI * 2);
			ctx.fill();
			break;
		case "neon_ring":
			ctx.shadowColor = "#22D3EE";
			ctx.shadowBlur = baseSize * .18;
			ctx.strokeStyle = "#67E8F9";
			ctx.lineWidth = Math.max(2.5, baseSize * .055);
			ctx.beginPath();
			ctx.ellipse(0, 0, half * .85, half * .44, -.18, 0, Math.PI * 2);
			ctx.stroke();
			ctx.shadowColor = "#EC4899";
			ctx.strokeStyle = "#F472B6";
			ctx.lineWidth = Math.max(1.5, baseSize * .025);
			ctx.beginPath();
			ctx.ellipse(0, 0, half * .72, half * .34, -.18, 0, Math.PI * 2);
			ctx.stroke();
			break;
		case "neon_bolt":
			ctx.shadowColor = "#E879F9";
			ctx.shadowBlur = baseSize * .16;
			ctx.fillStyle = "#F0ABFC";
			ctx.strokeStyle = "#FFFFFF";
			ctx.lineWidth = Math.max(1.5, baseSize * .025);
			ctx.beginPath();
			ctx.moveTo(baseSize * .08, -half * .85);
			ctx.lineTo(-half * .46, baseSize * .05);
			ctx.lineTo(-baseSize * .02, baseSize * .05);
			ctx.lineTo(-baseSize * .14, half * .85);
			ctx.lineTo(half * .48, -baseSize * .06);
			ctx.lineTo(baseSize * .04, -baseSize * .06);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			break;
		case "camera_rec_hud": {
			const boxW = baseSize * 1.15;
			const boxH = baseSize * .44;
			ctx.fillStyle = "rgba(15, 17, 22, 0.74)";
			drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, baseSize * .08);
			ctx.fill();
			ctx.strokeStyle = "rgba(255,255,255,0.28)";
			ctx.lineWidth = Math.max(1.2, baseSize * .018);
			ctx.stroke();
			ctx.fillStyle = "#EF4444";
			ctx.beginPath();
			ctx.arc(-boxW * .3, 0, baseSize * .085, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#FFFFFF";
			ctx.font = `700 ${Math.max(11, Math.round(baseSize * .22))}px "JetBrains Mono", monospace`;
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.fillText("REC", -boxW * .14, 1);
			break;
		}
		case "focus_reticle": {
			const r = half * .82;
			const leg = r * .42;
			ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
			ctx.lineWidth = Math.max(2, baseSize * .032);
			ctx.lineCap = "square";
			const corners = [
				[
					-r,
					-r,
					1,
					1
				],
				[
					r,
					-r,
					-1,
					1
				],
				[
					-r,
					r,
					1,
					-1
				],
				[
					r,
					r,
					-1,
					-1
				]
			];
			for (const [x, y, dx, dy] of corners) {
				ctx.beginPath();
				ctx.moveTo(x, y + dy * leg);
				ctx.lineTo(x, y);
				ctx.lineTo(x + dx * leg, y);
				ctx.stroke();
			}
			ctx.beginPath();
			ctx.moveTo(-baseSize * .1, 0);
			ctx.lineTo(baseSize * .1, 0);
			ctx.moveTo(0, -baseSize * .1);
			ctx.lineTo(0, baseSize * .1);
			ctx.stroke();
			break;
		}
		case "polaroid_tape": {
			const tapeW = baseSize * 1.15;
			const tapeH = baseSize * .34;
			ctx.fillStyle = "rgba(247, 224, 192, 0.82)";
			ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
			ctx.strokeStyle = "rgba(180, 142, 102, 0.45)";
			ctx.lineWidth = Math.max(1, baseSize * .015);
			ctx.strokeRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
			break;
		}
		case "rainbow_prism": {
			const grad = ctx.createLinearGradient(-half, -half * .5, half, half * .5);
			grad.addColorStop(0, "rgba(244, 114, 182, 0.55)");
			grad.addColorStop(.35, "rgba(251, 191, 36, 0.52)");
			grad.addColorStop(.7, "rgba(56, 189, 248, 0.55)");
			grad.addColorStop(1, "rgba(192, 132, 252, 0.55)");
			ctx.fillStyle = grad;
			ctx.beginPath();
			ctx.ellipse(0, 0, half * .96, half * .32, -.32, 0, Math.PI * 2);
			ctx.fill();
			break;
		}
		case "vintage_stamp": {
			const stampW = baseSize * 1.24;
			const stampH = baseSize * .46;
			ctx.strokeStyle = "rgba(251, 191, 36, 0.92)";
			ctx.lineWidth = Math.max(2, baseSize * .028);
			drawRoundedRectPath(ctx, -stampW / 2, -stampH / 2, stampW, stampH, baseSize * .06);
			ctx.stroke();
			ctx.fillStyle = "rgba(24, 20, 17, 0.58)";
			ctx.fill();
			ctx.fillStyle = "#FDE68A";
			ctx.font = `700 ${Math.max(10, Math.round(baseSize * .17))}px "JetBrains Mono", monospace`;
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText("DUET STUDIO", 0, 1);
			break;
		}
	}
	ctx.restore();
}
/**
* Draws environment-specific optical atmosphere, rim lighting, subtle framing, and vignette
* onto a 2D canvas without obscuring the subject in the center of the camera frame.
*/
function renderEnvironmentFrameCanvas(ctx, width, height, config) {
	const env = getVirtualEnvironment(config.environmentId);
	const palette = getEffectiveEnvironmentPalette(config.environmentId, config.seasonalVariant);
	const envScale = Math.max(0, Math.min(1, config.lighting.environmentIntensity / 100));
	const glowScale = Math.max(0, Math.min(1, config.lighting.ambientGlow / 100));
	const vignetteScale = Math.max(0, Math.min(1, config.lighting.vignette / 100));
	const softScale = Math.max(0, Math.min(1, config.lighting.softEffect / 100));
	if (glowScale > .02 && envScale > .02) {
		ctx.save();
		ctx.globalAlpha = Math.min(.85, glowScale * envScale * .95);
		const radius = Math.max(width, height) * .72;
		const gradA = ctx.createRadialGradient(width * .08, height * .1, 0, width * .08, height * .1, radius);
		gradA.addColorStop(0, palette.glowPrimary);
		gradA.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = gradA;
		ctx.fillRect(0, 0, width, height);
		const gradB = ctx.createRadialGradient(width * .92, height * .88, 0, width * .92, height * .88, radius);
		gradB.addColorStop(0, palette.glowSecondary);
		gradB.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = gradB;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
	}
	if (Math.abs(config.lighting.warmth) > 2 || Math.abs(config.lighting.colorTint) > 2) {
		ctx.save();
		const warmStrength = config.lighting.warmth / 50;
		if (warmStrength > 0) {
			ctx.fillStyle = `rgba(255, 178, 96, ${(warmStrength * .14).toFixed(3)})`;
			ctx.fillRect(0, 0, width, height);
		} else if (warmStrength < 0) {
			ctx.fillStyle = `rgba(96, 175, 255, ${(Math.abs(warmStrength) * .14).toFixed(3)})`;
			ctx.fillRect(0, 0, width, height);
		}
		const tintStrength = config.lighting.colorTint / 50;
		if (tintStrength > 0) {
			ctx.fillStyle = `rgba(244, 114, 182, ${(tintStrength * .1).toFixed(3)})`;
			ctx.fillRect(0, 0, width, height);
		} else if (tintStrength < 0) {
			ctx.fillStyle = `rgba(139, 92, 246, ${(Math.abs(tintStrength) * .1).toFixed(3)})`;
			ctx.fillRect(0, 0, width, height);
		}
		ctx.restore();
	}
	if (softScale > .15) {
		ctx.save();
		const softGrad = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * .25, width / 2, height / 2, Math.max(width, height) * .78);
		softGrad.addColorStop(0, `rgba(255, 255, 255, ${(softScale * .09).toFixed(3)})`);
		softGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
		ctx.fillStyle = softGrad;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
	}
	if (envScale > .05) {
		ctx.save();
		ctx.globalAlpha = Math.min(.95, .35 + envScale * .6);
		const pad = Math.round(Math.min(width, height) * .028);
		if (env.frameStyle === "neon_rim") {
			ctx.strokeStyle = palette.accent;
			ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * .006));
			ctx.shadowColor = palette.accent;
			ctx.shadowBlur = 18;
			drawRoundedRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 16);
			ctx.stroke();
		} else if (env.frameStyle === "film_gate") {
			const bandH = Math.max(10, Math.round(height * .035));
			ctx.fillStyle = "rgba(18, 15, 13, 0.65)";
			ctx.fillRect(0, 0, width, bandH);
			ctx.fillRect(0, height - bandH, width, bandH);
			ctx.fillStyle = "rgba(246, 232, 213, 0.72)";
			const notchCount = 12;
			const notchW = width / (notchCount * 2.1);
			for (let i = 0; i < notchCount; i += 1) {
				const nx = (i + .5) * (width / notchCount) - notchW / 2;
				ctx.fillRect(nx, bandH * .25, notchW, bandH * .5);
				ctx.fillRect(nx, height - bandH * .75, notchW, bandH * .5);
			}
		} else if (env.frameStyle === "arcade_crt") {
			ctx.fillStyle = "rgba(14, 18, 38, 0.18)";
			const step = Math.max(4, Math.round(height / 90));
			for (let y = 0; y < height; y += step * 2) ctx.fillRect(0, y, width, 1.5);
			ctx.strokeStyle = palette.accent;
			ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * .0045));
			const cornerLen = Math.round(Math.min(width, height) * .075);
			const corners = [
				[
					pad,
					pad,
					1,
					1
				],
				[
					width - pad,
					pad,
					-1,
					1
				],
				[
					pad,
					height - pad,
					1,
					-1
				],
				[
					width - pad,
					height - pad,
					-1,
					-1
				]
			];
			for (const [x, y, dx, dy] of corners) {
				ctx.beginPath();
				ctx.moveTo(x, y + dy * cornerLen);
				ctx.lineTo(x, y);
				ctx.lineTo(x + dx * cornerLen, y);
				ctx.stroke();
			}
		} else if (env.frameStyle === "editorial_hairline") {
			ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
			ctx.lineWidth = Math.max(1.5, Math.round(Math.min(width, height) * .0025));
			ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
		} else {
			ctx.strokeStyle = palette.accent;
			ctx.globalAlpha = Math.min(.65, envScale * .55);
			ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * .004));
			drawRoundedRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 14);
			ctx.stroke();
		}
		ctx.restore();
	}
	if (vignetteScale > .02) {
		ctx.save();
		const vig = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * .34, width / 2, height / 2, Math.max(width, height) * .72);
		vig.addColorStop(0, "rgba(0,0,0,0)");
		vig.addColorStop(1, `rgba(10, 10, 14, ${(vignetteScale * .62).toFixed(3)})`);
		ctx.fillStyle = vig;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
	}
}
/**
* Renders the optional user-provided plain-text decorative caption onto the captured canvas.
* Safe text-only Canvas fillText (no HTML parsing or script execution).
*/
function renderStudioCaptionCanvas(ctx, width, height, caption, accentColor) {
	const text = caption.text.trim();
	if (!text) return;
	ctx.save();
	const fontSize = Math.max(16, Math.round(Math.min(width, height) * .042));
	const y = caption.position === "top" ? Math.round(height * .095) : Math.round(height * .905);
	if (caption.style === "neon") {
		ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
		ctx.shadowColor = accentColor;
		ctx.shadowBlur = 16;
		ctx.fillStyle = "#FFFFFF";
	} else if (caption.style === "film") {
		ctx.font = `600 ${Math.round(fontSize * .86)}px "JetBrains Mono", monospace`;
		ctx.fillStyle = "#FDE68A";
	} else if (caption.style === "handwritten") {
		ctx.font = `italic 600 ${Math.round(fontSize * 1.08)}px Georgia, serif`;
		ctx.fillStyle = "#FFFFFF";
	} else {
		ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
		ctx.fillStyle = "#FFFFFF";
	}
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	const metrics = ctx.measureText(text);
	const pillPadX = Math.round(fontSize * .72);
	const pillPadY = Math.round(fontSize * .36);
	const boxW = Math.min(width * .88, metrics.width + pillPadX * 2);
	const boxH = fontSize + pillPadY * 2;
	ctx.save();
	ctx.shadowBlur = 0;
	ctx.fillStyle = "rgba(15, 17, 22, 0.56)";
	drawRoundedRectPath(ctx, width / 2 - boxW / 2, y - boxH / 2, boxW, boxH, boxH / 2);
	ctx.fill();
	ctx.restore();
	ctx.fillText(text, width / 2, y, width * .84);
	ctx.restore();
}
/**
* Full unified Virtual Photo Studio rendering pass onto a target 2D canvas.
* Bakes:
*   1. Mirrored / aspect-correct camera video frame with lighting filter pass
*   2. Environment ambient glow, warmth/tint wash, diffusion, edge framing, and vignette
*   3. All placed curated vector props sorted strictly by zIndex
*   4. Optional plain-text decorative caption
*/
function renderVirtualStudioFrame(params) {
	const { ctx, source, width, height, mirrored, config } = params;
	const active = Boolean(config && config.enabled);
	ctx.save();
	if (active && config) {
		const cssFilter = buildLivePreviewCssFilter(config);
		if (cssFilter !== "none" && "filter" in ctx) ctx.filter = cssFilter;
	}
	if (mirrored) {
		ctx.translate(width, 0);
		ctx.scale(-1, 1);
	}
	ctx.drawImage(source, 0, 0, width, height);
	ctx.restore();
	if (!active || !config) return;
	renderEnvironmentFrameCanvas(ctx, width, height, config);
	const palette = getEffectiveEnvironmentPalette(config.environmentId, config.seasonalVariant);
	const sortedProps = [...config.props].sort((a, b) => a.zIndex - b.zIndex);
	for (const prop of sortedProps) drawStudioPropCanvas(ctx, prop, width, height, palette.accent);
	if (config.caption.text.trim()) renderStudioCaptionCanvas(ctx, width, height, config.caption, palette.accent);
}
// src/lib/photobooth/composition.ts
/**
* Pure aspect-preserving center-crop ("cover") calculator.
* Guarantees captured photos NEVER stretch or distort regardless of webcam vs. slot aspect ratio.
*/
function computeCoverCropRect(sourceWidth, sourceHeight, targetWidth, targetHeight) {
	if (sourceWidth <= 0 || sourceHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) return {
		sx: 0,
		sy: 0,
		sw: Math.max(1, sourceWidth),
		sh: Math.max(1, sourceHeight)
	};
	const sourceRatio = sourceWidth / sourceHeight;
	const targetRatio = targetWidth / targetHeight;
	if (Math.abs(sourceRatio - targetRatio) < 1e-4) return {
		sx: 0,
		sy: 0,
		sw: sourceWidth,
		sh: sourceHeight
	};
	if (sourceRatio > targetRatio) {
		const sw = sourceHeight * targetRatio;
		return {
			sx: (sourceWidth - sw) / 2,
			sy: 0,
			sw,
			sh: sourceHeight
		};
	}
	const sh = sourceWidth / targetRatio;
	return {
		sx: 0,
		sy: (sourceHeight - sh) / 2,
		sw: sourceWidth,
		sh
	};
}
function aspectRetentionScore(sourceAspect, targetAspect) {
	if (sourceAspect <= 0 || targetAspect <= 0) return 0;
	return Math.min(sourceAspect / targetAspect, targetAspect / sourceAspect);
}
/**
* Picks the dual-participant slot split orientation ('side_by_side' or 'stacked').
* In 'auto' mode, compares how much of both participants' camera frames is preserved
* without cropping so landscape webcams in square/portrait slots are not sliced into
* narrow vertical slits, while portrait mobile cameras keep side-by-side naturally.
*/
function resolveDualSlotSplit(slotWidth, slotHeight, localAspect, remoteAspect, preference = "auto") {
	if (preference === "side_by_side" || preference === "stacked") return preference;
	if (slotWidth <= 0 || slotHeight <= 0) return "side_by_side";
	const safeLocal = localAspect > 0 ? localAspect : 16 / 9;
	const safeRemote = remoteAspect > 0 ? remoteAspect : safeLocal;
	const sideTargetAspect = slotWidth / 2 / slotHeight;
	const stackedTargetAspect = slotWidth / (slotHeight / 2);
	const sideScore = (aspectRetentionScore(safeLocal, sideTargetAspect) + aspectRetentionScore(safeRemote, sideTargetAspect)) / 2;
	return (aspectRetentionScore(safeLocal, stackedTargetAspect) + aspectRetentionScore(safeRemote, stackedTargetAspect)) / 2 > sideScore + .08 ? "stacked" : "side_by_side";
}
/**
* Computes the exact center crop window inside the live camera preview tile so
* participants see the true safe framing area before the shutter fires.
*/
function computePreviewCropGuide(params) {
	const previewAspect = params.previewAspect > 0 ? params.previewAspect : 16 / 9;
	const slotW = params.slotWidth > 0 ? params.slotWidth : 4;
	const slotH = params.slotHeight > 0 ? params.slotHeight : 3;
	let resolvedSplit = "single";
	let targetAspect = slotW / slotH;
	if (params.mode === "dual") {
		resolvedSplit = resolveDualSlotSplit(slotW, slotH, previewAspect, params.peerAspect && params.peerAspect > 0 ? params.peerAspect : previewAspect, params.dualSplit ?? "auto");
		targetAspect = resolvedSplit === "stacked" ? slotW / (slotH / 2) : slotW / 2 / slotH;
	}
	let widthPct = 100;
	let heightPct = 100;
	if (previewAspect > targetAspect) widthPct = Math.max(12, Math.min(100, targetAspect / previewAspect * 100));
	else if (targetAspect > previewAspect) heightPct = Math.max(12, Math.min(100, previewAspect / targetAspect * 100));
	return {
		leftPct: (100 - widthPct) / 2,
		topPct: (100 - heightPct) / 2,
		widthPct,
		heightPct,
		targetAspect,
		resolvedSplit
	};
}
/**
* Pure deterministic slot placement plan (unit-testable without DOM Canvas).
*/
function buildCompositionPlan(layoutId, shots) {
	const layout = getPhotoboothLayout(layoutId);
	const byIndex = /* @__PURE__ */ new Map();
	for (const s of shots) byIndex.set(s.shotIndex, s);
	const plans = [];
	const missingSlotIndices = [];
	let populatedSlotCount = 0;
	let includesRemoteFrames = false;
	for (const slotSpec of layout.slots) {
		const shot = byIndex.get(slotSpec.index);
		const hasLocal = Boolean(shot?.localFrame);
		const hasRemote = Boolean(shot?.remotePreviewFrame);
		if (hasRemote) includesRemoteFrames = true;
		const status = hasLocal && hasRemote ? "dual" : hasLocal ? "local_only" : hasRemote ? "remote_only" : "missing";
		if (status === "missing") missingSlotIndices.push(slotSpec.index);
		else populatedSlotCount += 1;
		plans.push({
			slotIndex: slotSpec.index,
			label: slotSpec.label,
			dx: Math.round(slotSpec.x * layout.canvasWidth),
			dy: Math.round(slotSpec.y * layout.canvasHeight),
			dw: Math.round(slotSpec.w * layout.canvasWidth),
			dh: Math.round(slotSpec.h * layout.canvasHeight),
			hasLocal,
			hasRemote,
			status
		});
	}
	return {
		layout,
		plans,
		populatedSlotCount,
		missingSlotIndices,
		includesRemoteFrames
	};
}
function loadImageFromUrl(url) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => reject(/* @__PURE__ */ new Error("Failed to decode captured image frame."));
		img.src = url;
	});
}
async function loadCapturedFrameImage(frame, preferUnframed) {
	if (preferUnframed && frame.unframedBlob && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
		const tempUrl = URL.createObjectURL(frame.unframedBlob);
		try {
			return await loadImageFromUrl(tempUrl);
		} finally {
			URL.revokeObjectURL(tempUrl);
		}
	}
	return loadImageFromUrl(frame.objectUrl);
}
function drawCoverImage(ctx, img, dx, dy, dw, dh) {
	const crop = computeCoverCropRect(img.naturalWidth || img.width, img.naturalHeight || img.height, dw, dh);
	ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
}
/**
* PhotoCompositionService — Phase 5 clean layout composition engine.
* - Composes real captured images into any of the 8 approved layouts.
* - Preserves slot order and aspect ratios without stretching.
* - Handles dual (local + remote stream) or local-only slots cleanly.
* - Renders clean neutral placeholders for missing/failed slots without crashing.
* - Strictly Phase 5: zero filters, stickers, decorative frames, or Phase 6 editing sliders.
*/
var PhotoCompositionService = class {
	constructor(registry) {
		this.registry = registry;
	}
	async compose(params) {
		const { layout, plans, populatedSlotCount, missingSlotIndices, includesRemoteFrames } = buildCompositionPlan(params.layoutId, params.shots);
		if (typeof document === "undefined") throw new Error("PhotoCompositionService.compose requires a browser canvas environment.");
		const activeFrame = getBoothFrame(params.boothFrameId);
		const hasFrame = activeFrame.id !== "none";
		const canvas = document.createElement("canvas");
		canvas.width = layout.canvasWidth;
		canvas.height = layout.canvasHeight;
		try {
			const ctx = canvas.getContext("2d");
			if (!ctx) throw new Error("Unable to acquire 2D canvas context for layout composition.");
			const studioStripTheme = computeStudioStripTheme(params.virtualStudio, Boolean(params.darkroomStyle), {
				backgroundColor: layout.backgroundColor,
				slotBackgroundColor: layout.slotBackgroundColor,
				borderColor: layout.borderColor
			});
			const stripTheme = computeFrameStripTheme(activeFrame.id, Boolean(params.darkroomStyle)) ?? studioStripTheme;
			const bgColor = stripTheme.backgroundColor;
			const slotBg = stripTheme.slotBackgroundColor;
			const borderColor = stripTheme.borderColor;
			const inkColor = stripTheme.inkColor;
			ctx.fillStyle = bgColor;
			ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);
			ctx.strokeStyle = borderColor;
			ctx.lineWidth = 2;
			ctx.strokeRect(1, 1, layout.canvasWidth - 2, layout.canvasHeight - 2);
			const shotMap = /* @__PURE__ */ new Map();
			for (const s of params.shots) shotMap.set(s.shotIndex, s);
			for (const slotPlan of plans) {
				const { dx, dy, dw, dh } = slotPlan;
				const shot = shotMap.get(slotPlan.slotIndex);
				ctx.fillStyle = slotBg;
				ctx.fillRect(dx, dy, dw, dh);
				if (slotPlan.status === "dual" && shot?.localFrame && shot.remotePreviewFrame) {
					const seam = 4;
					try {
						const [localImg, remoteImg] = await Promise.all([loadCapturedFrameImage(shot.localFrame, hasFrame), loadCapturedFrameImage(shot.remotePreviewFrame, hasFrame)]);
						if (resolveDualSlotSplit(dw, dh, (localImg.naturalWidth || localImg.width || 16) / Math.max(1, localImg.naturalHeight || localImg.height || 9), (remoteImg.naturalWidth || remoteImg.width || 16) / Math.max(1, remoteImg.naturalHeight || remoteImg.height || 9), params.dualSplit ?? "auto") === "stacked") {
							const halfH = Math.floor((dh - seam) / 2);
							drawCoverImage(ctx, localImg, dx, dy, dw, halfH);
							drawCoverImage(ctx, remoteImg, dx, dy + halfH + seam, dw, dh - halfH - seam);
							ctx.fillStyle = bgColor;
							ctx.fillRect(dx, dy + halfH, dw, seam);
						} else {
							const halfW = Math.floor((dw - seam) / 2);
							drawCoverImage(ctx, localImg, dx, dy, halfW, dh);
							drawCoverImage(ctx, remoteImg, dx + halfW + seam, dy, dw - halfW - seam, dh);
							ctx.fillStyle = bgColor;
							ctx.fillRect(dx + halfW, dy, seam, dh);
						}
						if (hasFrame) await renderBoothFrameOnCanvas(ctx, activeFrame.id, dx, dy, dw, dh, params.frameAssetCache);
					} catch {
						this.drawMissingSlot(ctx, dx, dy, dw, dh, slotPlan.slotIndex, "Frame decode failed", inkColor);
					}
				} else if (slotPlan.status === "local_only" && shot?.localFrame) try {
					drawCoverImage(ctx, await loadCapturedFrameImage(shot.localFrame, hasFrame), dx, dy, dw, dh);
					if (hasFrame) await renderBoothFrameOnCanvas(ctx, activeFrame.id, dx, dy, dw, dh, params.frameAssetCache);
				} catch {
					this.drawMissingSlot(ctx, dx, dy, dw, dh, slotPlan.slotIndex, "Frame decode failed", inkColor);
				}
				else if (slotPlan.status === "remote_only" && shot?.remotePreviewFrame) try {
					drawCoverImage(ctx, await loadCapturedFrameImage(shot.remotePreviewFrame, hasFrame), dx, dy, dw, dh);
					if (hasFrame) await renderBoothFrameOnCanvas(ctx, activeFrame.id, dx, dy, dw, dh, params.frameAssetCache);
				} catch {
					this.drawMissingSlot(ctx, dx, dy, dw, dh, slotPlan.slotIndex, "Frame decode failed", inkColor);
				}
				else this.drawMissingSlot(ctx, dx, dy, dw, dh, slotPlan.slotIndex, shot?.error ? "Shot failed — retake available" : "Shot pending", inkColor);
				ctx.strokeStyle = borderColor;
				ctx.lineWidth = 2;
				ctx.strokeRect(dx, dy, dw, dh);
			}
			ctx.fillStyle = inkColor;
			ctx.font = "600 18px \"JetBrains Mono\", monospace";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(`${layout.footerLabel}${stripTheme.footerSuffix}`, layout.canvasWidth / 2, layout.canvasHeight - 36);
			const { blob, mimeType } = await new Promise((resolve, reject) => {
				canvas.toBlob((b) => {
					if (b && b.size > 0) resolve({
						blob: b,
						mimeType: b.type || "image/webp"
					});
					else canvas.toBlob((fallback) => {
						if (fallback && fallback.size > 0) resolve({
							blob: fallback,
							mimeType: fallback.type || "image/png"
						});
						else reject(/* @__PURE__ */ new Error("Failed to encode composed photobooth image."));
					}, "image/png");
				}, "image/webp", .92);
			});
			const objectUrl = this.registry.register(URL.createObjectURL(blob));
			return {
				layoutId: params.layoutId,
				blob,
				objectUrl,
				mimeType,
				width: layout.canvasWidth,
				height: layout.canvasHeight,
				populatedSlotCount,
				totalSlotCount: layout.shotCount,
				missingSlotIndices,
				includesRemoteFrames,
				boothFrameId: activeFrame.id,
				generatedAtMs: Date.now()
			};
		} finally {
			canvas.width = 0;
			canvas.height = 0;
		}
	}
	drawMissingSlot(ctx, dx, dy, dw, dh, slotIndex, caption, inkColor) {
		ctx.save();
		ctx.fillStyle = inkColor;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.font = "600 22px \"Plus Jakarta Sans\", sans-serif";
		ctx.fillText(`Shot ${slotIndex + 1}`, dx + dw / 2, dy + dh / 2 - 14);
		ctx.font = "400 15px \"Plus Jakarta Sans\", sans-serif";
		ctx.fillText(caption, dx + dw / 2, dy + dh / 2 + 16);
		ctx.restore();
	}
};
// src/components/photobooth/LayoutPreviewGraphic.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* Architectural SVG schematic driven directly by PhotoboothLayoutDefinition.slots.
* Guarantees UI layout selectors always match the exact geometry of PhotoCompositionService.
*/
function LayoutPreviewGraphic({ layout, selected = false, className = "h-16 w-auto" }) {
	const vbW = 100;
	const vbH = Math.max(40, Math.round(layout.canvasHeight / layout.canvasWidth * vbW));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: `0 0 ${vbW} ${vbH}`,
		className,
		role: "img",
		"aria-label": `${layout.name} layout diagram with ${layout.shotCount} slots`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: "1",
			y: "1",
			width: 98,
			height: vbH - 2,
			rx: "4",
			fill: "var(--color-surface)",
			stroke: selected ? "var(--color-shutter)" : "var(--color-hairline-strong)",
			strokeWidth: selected ? 2.2 : 1.3
		}), layout.slots.map((slot) => {
			const sx = slot.x * vbW;
			const sy = slot.y * vbH;
			const sw = slot.w * vbW;
			const sh = slot.h * vbH;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: sx,
				y: sy,
				width: sw,
				height: sh,
				rx: "2.5",
				fill: selected ? "var(--color-shutter-tint)" : "var(--color-subtle)",
				stroke: selected ? "var(--color-shutter)" : "var(--color-hairline-strong)",
				strokeWidth: selected ? 1.1 : .9
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: sx + sw / 2,
				y: sy + sh / 2 + 2.8,
				textAnchor: "middle",
				fontSize: "8",
				fontWeight: "600",
				fontFamily: "var(--font-mono)",
				fill: selected ? "var(--color-shutter)" : "var(--color-ink-secondary)",
				children: slot.index + 1
			})] }, slot.index);
		})]
	});
}
// src/components/gallery/SaveToGalleryModal.tsx
var import_react = require_react();
var PRESET_COLLECTIONS = [
	"Unsorted",
	"Photobooth Strips",
	"Dual Sessions",
	"Creative Edits",
	"Favorites"
];
function SaveToGalleryModal({ open, payload, onClose, onSaved }) {
	const { navigate } = useRouter();
	const { pushToast } = useToast();
	const { firebaseUser } = useAuth();
	const [title, setTitle] = (0, import_react.useState)("");
	const [caption, setCaption] = (0, import_react.useState)("");
	const [collectionName, setCollectionName] = (0, import_react.useState)("Photobooth Strips");
	const [confirmSaveConsent, setConfirmSaveConsent] = (0, import_react.useState)(true);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [progress, setProgress] = (0, import_react.useState)(0);
	const [phaseLabel, setPhaseLabel] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)(null);
	const [savedPhoto, setSavedPhoto] = (0, import_react.useState)(null);
	const [previewSizeBytes, setPreviewSizeBytes] = (0, import_react.useState)(null);
	const idempotencyKeyRef = (0, import_react.useRef)(generateUploadIdempotencyKey());
	const cachedPrimaryBlobRef = (0, import_react.useRef)(null);
	const cachedThumbBlobRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!open || !payload) return;
		idempotencyKeyRef.current = generateUploadIdempotencyKey();
		cachedPrimaryBlobRef.current = null;
		cachedThumbBlobRef.current = null;
		setTitle(payload.defaultTitle ?? (payload.peerDisplayName ? `Session with ${payload.peerDisplayName}` : payload.mediaCategory === "edited_composition" ? "Studio Edit" : "Photobooth Strip"));
		setCaption("");
		setCollectionName(payload.captureMode === "dual" ? "Dual Sessions" : payload.mediaCategory === "edited_composition" ? "Creative Edits" : "Photobooth Strips");
		setConfirmSaveConsent(true);
		setUploading(false);
		setProgress(0);
		setPhaseLabel("");
		setError(null);
		setSavedPhoto(null);
		setPreviewSizeBytes(null);
	}, [open, payload]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape" && !uploading) onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		open,
		uploading,
		onClose
	]);
	if (!open || !payload) return null;
	const isDualCapture = payload.captureMode === "dual";
	const handleSave = async () => {
		if (!confirmSaveConsent) {
			setError({
				code: "CONSENT_REQUIRED",
				message: "Confirm that you want to save this photo to your private gallery."
			});
			return;
		}
		setUploading(true);
		setError(null);
		setProgress(5);
		try {
			let primaryBlob = cachedPrimaryBlobRef.current;
			if (!primaryBlob) {
				setPhaseLabel("Rendering full-resolution composition...");
				primaryBlob = await payload.getPrimaryBlob();
				cachedPrimaryBlobRef.current = primaryBlob;
				setPreviewSizeBytes(primaryBlob.size);
			}
			let thumbBlob = cachedThumbBlobRef.current;
			if (!thumbBlob) {
				setPhaseLabel("Creating private thumbnail...");
				setProgress(15);
				thumbBlob = await createThumbnailBlob(primaryBlob, 440);
				cachedThumbBlobRef.current = thumbBlob;
			}
			setPhaseLabel("Uploading to private storage...");
			const response = await uploadPhotoWithProgress({
				primaryBlob,
				thumbnailBlob: thumbBlob,
				sourceBlobs: payload.sourceBlobs,
				idempotencyKey: idempotencyKeyRef.current,
				metadata: {
					title: title.trim(),
					caption: caption.trim(),
					collectionName: collectionName.trim() || "Unsorted",
					layoutId: payload.layoutId,
					captureMode: payload.captureMode,
					mediaCategory: payload.mediaCategory,
					sessionId: payload.sessionId ?? null,
					coParticipantUserId: payload.coParticipantUserId ?? null,
					editRecipe: payload.editRecipe ?? null,
					confirmSaveConsent: true
				},
				onProgress: (pct) => {
					setProgress(Math.max(20, pct));
				}
			});
			const uid = firebaseUser?.uid;
			if (uid) {
				if (response.photo.thumbnailAssetId && thumbBlob) primeCachedMediaBlob(uid, response.photo.thumbnailAssetId, thumbBlob);
				primeCachedMediaBlob(uid, response.photo.primaryAsset.id, primaryBlob);
			}
			invalidateQueryPrefix("/api/photos");
			setSavedPhoto(response.photo);
			setPhaseLabel("Saved to private gallery");
			onSaved?.(response.photo);
			pushToast({
				tone: "success",
				title: response.deduplicated ? "Photo already saved" : "Saved to Private Gallery",
				description: "Your photo is stored privately and visible only to you unless you share it."
			});
		} catch (err) {
			if (err instanceof GalleryUploadError) setError({
				code: err.code,
				message: err.message
			});
			else setError({
				code: "UPLOAD_FAILED",
				message: err instanceof Error ? err.message : "Unable to save photo right now."
			});
		} finally {
			setUploading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "save-gallery-modal-title",
		"data-testid": "save-to-gallery-modal",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg rounded-2xl bg-surface border border-hairline shadow-xl overflow-hidden",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-6 py-4 border-b border-hairline flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-mono text-shutter uppercase tracking-wide",
						children: "Private Gallery Save · Owner Only"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "save-gallery-modal-title",
						className: "font-display text-lg font-semibold text-ink",
						children: "Save to My Private Gallery"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: uploading,
					onClick: onClose,
					"aria-label": "Close save dialog",
					className: "p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer disabled:opacity-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "w-4 h-4",
						"aria-hidden": "true"
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-6 space-y-5 max-h-[78vh] overflow-y-auto",
				children: savedPhoto ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Alert, {
							tone: "success",
							title: "Photo saved securely",
							children: [
								"Stored in private object storage (",
								savedPhoto.primaryAsset.width,
								"×",
								savedPhoto.primaryAsset.height,
								"px ·",
								" ",
								formatPhotoBytes(savedPhoto.primaryAsset.byteSize),
								"). Only you can access this photo unless you explicitly share it with an accepted connection."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-subtle border border-hairline p-4 space-y-1.5 text-xs text-ink-secondary",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-ink",
										children: "Title:"
									}),
									" ",
									savedPhoto.title || "Untitled"
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-ink",
										children: "Collection:"
									}),
									" ",
									savedPhoto.collectionName
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-ink",
									children: "Privacy:"
								}), " Private · Zero public listing"] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								onClick: onClose,
								children: "Keep Editing"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, { className: "w-4 h-4" }),
								onClick: () => {
									onClose();
									navigate("/gallery");
								},
								"data-testid": "save-modal-open-gallery-btn",
								children: "Open My Gallery"
							})]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-subtle border border-hairline p-3.5 text-xs text-ink-secondary flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
							className: "w-4 h-4 text-shutter shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-medium text-ink",
								children: "Private by default"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "leading-relaxed",
								children: ["Saved photos live in private object storage and are never posted publicly.", isDualCapture ? " Because this is a two-person capture, sharing it later with another connection requires explicit approval from both participants." : " You stay in complete control to download, edit, share with connections, or permanently delete at any time."]
							})]
						})]
					}),
					error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: error.code === "STORAGE_NOT_CONFIGURED" ? "Private storage not configured" : "Could not save photo",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: error.message }), error.code === "STORAGE_NOT_CONFIGURED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs opacity-90",
								children: [
									"Configure ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "font-mono",
										children: "SUPABASE_URL"
									}),
									",",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "font-mono",
										children: "SUPABASE_STORAGE_BUCKET"
									}),
									", and",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "font-mono",
										children: "SUPABASE_SERVICE_ROLE_KEY"
									}),
									" in your server environment secrets to enable cloud saves."
								]
							}) : null]
						})
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "gallery-save-title",
									className: "block text-xs font-medium text-ink",
									children: "Title"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "gallery-save-title",
									type: "text",
									maxLength: 80,
									value: title,
									disabled: uploading,
									onChange: (e) => setTitle(e.target.value),
									placeholder: "e.g. Golden Hour Strip",
									className: "w-full h-10 rounded-xl bg-subtle border border-hairline px-3 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									htmlFor: "gallery-save-caption",
									className: "block text-xs font-medium text-ink",
									children: ["Caption ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted font-normal",
										children: "(optional)"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									id: "gallery-save-caption",
									rows: 2,
									maxLength: 280,
									value: caption,
									disabled: uploading,
									onChange: (e) => setCaption(e.target.value),
									placeholder: "Add a short note or memory...",
									className: "w-full rounded-xl bg-subtle border border-hairline px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter resize-none"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: "gallery-save-collection",
										className: "block text-xs font-medium text-ink",
										children: "Collection"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "gallery-save-collection",
										type: "text",
										maxLength: 48,
										value: collectionName,
										disabled: uploading,
										onChange: (e) => setCollectionName(e.target.value),
										className: "w-full h-10 rounded-xl bg-subtle border border-hairline px-3 text-sm text-ink focus:outline-none focus:border-shutter"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap gap-1.5",
										children: PRESET_COLLECTIONS.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: uploading,
											onClick: () => setCollectionName(preset),
											className: ["px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer", collectionName === preset ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-muted border-hairline hover:text-ink hover:border-hairline-strong"].join(" "),
											children: preset
										}, preset))
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-2.5 rounded-xl bg-subtle border border-hairline p-3 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: confirmSaveConsent,
									disabled: uploading,
									onChange: (e) => setConfirmSaveConsent(e.target.checked),
									className: "mt-0.5 h-4 w-4 rounded border-hairline text-shutter focus:ring-shutter",
									"data-testid": "save-gallery-consent-checkbox"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-ink-secondary leading-relaxed",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-ink",
										children: "Explicit Save Consent:"
									}), " I confirm I want to store this photo in my private DuetBooth gallery under my retention settings."]
								})]
							}),
							uploading || progress > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								role: "status",
								"aria-live": "polite",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-xs font-mono text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: phaseLabel || "Uploading..." }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										progress,
										"%",
										previewSizeBytes ? ` · ${formatPhotoBytes(previewSizeBytes)}` : ""
									] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-2 w-full rounded-full bg-subtle overflow-hidden border border-hairline",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-shutter transition-all duration-150",
										style: { width: `${progress}%` }
									})
								})]
							}) : null
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 text-xs text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "w-3.5 h-3.5 text-success",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Magic-byte verified · Max 10 MB" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								disabled: uploading,
								onClick: onClose,
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "primary",
								loading: uploading,
								disabled: !confirmSaveConsent,
								icon: error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, { className: "w-4 h-4" }),
								onClick: () => void handleSave(),
								"data-testid": "save-gallery-submit-btn",
								children: error ? "Retry Save" : "Save Privately"
							})]
						})]
					})
				] })
			})]
		})
	});
}
// src/lib/studio/frames.ts
var FRAME_CATEGORIES = [
	{
		id: "all",
		label: "All"
	},
	{
		id: "studio",
		label: "Studio & Film"
	},
	{
		id: "cute",
		label: "Cute & Pattern"
	},
	{
		id: "editorial",
		label: "Editorial"
	}
];
var FRAME_PRESETS = [
	{
		id: "none",
		category: "studio",
		name: "Clean Studio",
		description: "Minimal borderless print with crisp subtle gutters.",
		backgroundHex: "#F7F5F0",
		accentHex: "#DCD6CB",
		textHex: "#5A5550",
		slotBorderHex: "rgba(20, 20, 22, 0.08)",
		defaultThickness: 8,
		supportsCaption: false,
		previewBg: "#F7F5F0",
		previewBorder: "#DCD6CB"
	},
	{
		id: "classic_matte",
		category: "studio",
		name: "Paper Matte",
		description: "Archival warm cotton paper border with gallery spacing.",
		backgroundHex: "#F9F6F0",
		accentHex: "#D8CFC2",
		textHex: "#635C53",
		slotBorderHex: "rgba(65, 58, 49, 0.16)",
		defaultThickness: 22,
		supportsCaption: true,
		previewBg: "#F9F6F0",
		previewBorder: "#CFC4B4"
	},
	{
		id: "darkroom_obsidian",
		category: "studio",
		name: "Darkroom Mount",
		description: "Deep matte obsidian mount with subtle museum bevel.",
		backgroundHex: "#121114",
		accentHex: "#35323B",
		textHex: "#B7B2BE",
		slotBorderHex: "rgba(255, 255, 255, 0.14)",
		defaultThickness: 22,
		supportsCaption: true,
		previewBg: "#121114",
		previewBorder: "#3A3742"
	},
	{
		id: "polaroid_print",
		category: "studio",
		name: "Instant Print",
		description: "Classic instant-photo card with generous caption margin.",
		backgroundHex: "#FCFAF5",
		accentHex: "#E5DFD5",
		textHex: "#3D3935",
		slotBorderHex: "rgba(30, 27, 24, 0.14)",
		defaultThickness: 20,
		supportsCaption: true,
		previewBg: "#FCFAF5",
		previewBorder: "#DDD5C9"
	},
	{
		id: "film_sprocket",
		category: "studio",
		name: "35mm Film Strip",
		description: "Black cinema film edge with sprocket perforations.",
		backgroundHex: "#101012",
		accentHex: "#E09A43",
		textHex: "#E09A43",
		slotBorderHex: "rgba(255, 255, 255, 0.18)",
		defaultThickness: 28,
		supportsCaption: false,
		previewBg: "#101012",
		previewBorder: "#E09A43",
		previewPattern: "repeating-linear-gradient(180deg, rgba(224,154,67,0.38) 0 4px, transparent 4px 10px)"
	},
	{
		id: "editorial_hairline",
		category: "editorial",
		name: "Editorial Rule",
		description: "Warm ivory mount with double terracotta registration rules.",
		backgroundHex: "#F4EFE6",
		accentHex: "#C2593F",
		textHex: "#7A4234",
		slotBorderHex: "rgba(194, 89, 63, 0.25)",
		defaultThickness: 24,
		supportsCaption: true,
		previewBg: "#F4EFE6",
		previewBorder: "#C2593F"
	},
	{
		id: "blush_paper",
		category: "editorial",
		name: "Terracotta Blush",
		description: "Soft blush paper stock with warm terracotta fillet.",
		backgroundHex: "#F4E5DF",
		accentHex: "#C96F56",
		textHex: "#7C4334",
		slotBorderHex: "rgba(165, 86, 65, 0.2)",
		defaultThickness: 22,
		supportsCaption: true,
		previewBg: "#F4E5DF",
		previewBorder: "#C96F56"
	},
	{
		id: "sage_gallery",
		category: "editorial",
		name: "Sage Archival",
		description: "Botanical sage museum mat with deep pine hairline.",
		backgroundHex: "#E5ECE6",
		accentHex: "#4F6E59",
		textHex: "#364F3E",
		slotBorderHex: "rgba(54, 79, 62, 0.2)",
		defaultThickness: 22,
		supportsCaption: true,
		previewBg: "#E5ECE6",
		previewBorder: "#4F6E59"
	},
	{
		id: "vintage_postcard",
		category: "editorial",
		name: "Air Mail Card",
		description: "Cream par-avion postcard trim with red and navy stripes.",
		backgroundHex: "#FAF4E8",
		accentHex: "#C84B47",
		textHex: "#2B4263",
		slotBorderHex: "rgba(43, 66, 99, 0.24)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#FAF4E8",
		previewBorder: "#C84B47",
		previewPattern: "repeating-linear-gradient(135deg, rgba(200,75,71,0.32) 0 6px, transparent 6px 12px, rgba(43,66,99,0.28) 12px 18px, transparent 18px 24px)"
	},
	{
		id: "velvet_burgundy",
		category: "editorial",
		name: "Velvet Noir",
		description: "Deep museum burgundy mat with champagne gold double fillet.",
		backgroundHex: "#34131E",
		accentHex: "#E2C382",
		textHex: "#F2DEC0",
		slotBorderHex: "rgba(226, 195, 130, 0.34)",
		defaultThickness: 24,
		supportsCaption: true,
		previewBg: "#34131E",
		previewBorder: "#E2C382",
		previewPattern: "linear-gradient(145deg, #431928 0%, #2B0F19 55%, #3B1522 100%)"
	},
	{
		id: "pastel_gingham",
		category: "cute",
		name: "Pastel Gingham",
		description: "Woven strawberry-milk gingham picnic border with cream trim.",
		backgroundHex: "#FFF5F8",
		accentHex: "#F39DB8",
		textHex: "#9C3B5C",
		slotBorderHex: "rgba(219, 108, 145, 0.35)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#FFF5F8",
		previewBorder: "#F39DB8",
		previewPattern: "repeating-linear-gradient(0deg, rgba(243,157,184,0.36) 0 6px, transparent 6px 12px), repeating-linear-gradient(90deg, rgba(243,157,184,0.36) 0 6px, transparent 6px 12px)"
	},
	{
		id: "strawberry_polka",
		category: "cute",
		name: "Strawberry Dots",
		description: "Creamy milk-pink border with berry polka dots and stitch.",
		backgroundHex: "#FFF2F6",
		accentHex: "#E7688E",
		textHex: "#9A2E51",
		slotBorderHex: "rgba(231, 104, 142, 0.32)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#FFF2F6",
		previewBorder: "#E7688E",
		previewPattern: "radial-gradient(circle, rgba(231,104,142,0.52) 2px, transparent 2.5px)",
		previewPatternSize: "12px 12px"
	},
	{
		id: "matcha_grid",
		category: "cute",
		name: "Matcha Grid",
		description: "Soft Japanese matcha paper with crisp stationery graph grid.",
		backgroundHex: "#F1F7EC",
		accentHex: "#7DA86C",
		textHex: "#3F6235",
		slotBorderHex: "rgba(92, 136, 77, 0.28)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#F1F7EC",
		previewBorder: "#7DA86C",
		previewPattern: "linear-gradient(to right, rgba(125,168,108,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(125,168,108,0.28) 1px, transparent 1px)",
		previewPatternSize: "10px 10px"
	},
	{
		id: "kawaii_checker",
		category: "cute",
		name: "Lilac Checker",
		description: "Playful lavender and vanilla checkerboard strip border.",
		backgroundHex: "#F6F1FF",
		accentHex: "#B695F5",
		textHex: "#593A8E",
		slotBorderHex: "rgba(135, 96, 206, 0.32)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#F6F1FF",
		previewBorder: "#B695F5",
		previewPattern: "conic-gradient(#D9C7FC 90deg, #FBF8FF 90deg 180deg, #D9C7FC 180deg 270deg, #FBF8FF 270deg)",
		previewPatternSize: "12px 12px"
	},
	{
		id: "dreamy_cloud",
		category: "cute",
		name: "Dreamy Sky",
		description: "Powder-blue sky mat dotted with fluffy clouds and stars.",
		backgroundHex: "#EBF6FF",
		accentHex: "#7CB6E8",
		textHex: "#356691",
		slotBorderHex: "rgba(102, 161, 214, 0.34)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#EBF6FF",
		previewBorder: "#7CB6E8",
		previewPattern: "linear-gradient(180deg, #D9EEFF 0%, #F2F9FF 60%, #E2F1FF 100%)"
	},
	{
		id: "prism_foil",
		category: "cute",
		name: "Prism Holo",
		description: "Iridescent holographic pastel foil sheen with glossy bevel.",
		backgroundHex: "#F4F0FA",
		accentHex: "#B292E6",
		textHex: "#4E3E72",
		slotBorderHex: "rgba(146, 118, 204, 0.34)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#F4F0FA",
		previewBorder: "#B292E6",
		previewPattern: "linear-gradient(125deg, #FFD6EA 0%, #FFF3C7 28%, #D3FAEA 55%, #D5E8FF 78%, #EED6FF 100%)"
	},
	{
		id: "y2k_sparkle",
		category: "cute",
		name: "Y2K Chrome",
		description: "Glossy metallic silver mat accented with 4-point cyber stars.",
		backgroundHex: "#E6EAF2",
		accentHex: "#7A89A8",
		textHex: "#3A4660",
		slotBorderHex: "rgba(98, 114, 146, 0.38)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#E6EAF2",
		previewBorder: "#8D9BB8",
		previewPattern: "linear-gradient(135deg, #FFFFFF 0%, #D4DCEB 38%, #F8FAFF 58%, #B9C5DC 100%)"
	},
	{
		id: "scrapbook_lace",
		category: "cute",
		name: "Scrapbook Lace",
		description: "Cozy cream paper mount with scalloped lace and stitched rule.",
		backgroundHex: "#FFF9F0",
		accentHex: "#D8A688",
		textHex: "#7B543E",
		slotBorderHex: "rgba(181, 126, 95, 0.3)",
		defaultThickness: 28,
		supportsCaption: true,
		previewBg: "#FFF9F0",
		previewBorder: "#D8A688",
		previewPattern: "radial-gradient(circle at 6px 4px, rgba(216,166,136,0.45) 0 2px, transparent 2.5px), radial-gradient(circle at 6px calc(100% - 4px), rgba(216,166,136,0.45) 0 2px, transparent 2.5px)"
	},
	{
		id: "cherry_blossom",
		category: "cute",
		name: "Sakura Bloom",
		description: "Cherry-blossom blush border dusted with spring petals.",
		backgroundHex: "#FFF0F5",
		accentHex: "#EA84A5",
		textHex: "#8E3856",
		slotBorderHex: "rgba(222, 114, 150, 0.28)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#FFF0F5",
		previewBorder: "#EA84A5",
		previewPattern: "radial-gradient(circle at 18% 25%, rgba(244,160,188,0.5) 0 18%, transparent 20%), radial-gradient(circle at 82% 78%, rgba(244,160,188,0.5) 0 18%, transparent 20%)"
	},
	{
		id: "starry_midnight",
		category: "editorial",
		name: "Starry Night",
		description: "Deep twilight indigo print mat illuminated with gold starlight.",
		backgroundHex: "#151A30",
		accentHex: "#F3CF7A",
		textHex: "#F5DFAA",
		slotBorderHex: "rgba(243, 207, 122, 0.36)",
		defaultThickness: 26,
		supportsCaption: true,
		previewBg: "#151A30",
		previewBorder: "#F3CF7A",
		previewPattern: "radial-gradient(circle at 22% 28%, rgba(243,207,122,0.85) 0 1.5px, transparent 2px), radial-gradient(circle at 78% 72%, rgba(243,207,122,0.85) 0 1.5px, transparent 2px)"
	}
];
function getFramePreset(id) {
	return FRAME_PRESETS.find((f) => f.id === id) ?? FRAME_PRESETS[0];
}
/**
* Computes deterministic frame insets in pixels proportional to canvas size
* so preview-resolution and full-resolution export render identically.
*/
function computeFrameInsets(canvasWidth, canvasHeight, frameId, thickness) {
	const clamped = Math.max(0, Math.min(40, thickness));
	const minEdge = Math.min(canvasWidth, canvasHeight);
	const unitPad = clamped / 40 * minEdge * .11;
	if (frameId === "none") {
		const subtle = clamped > 0 ? unitPad * .45 : 0;
		return {
			top: subtle,
			right: subtle,
			bottom: subtle,
			left: subtle
		};
	}
	if (frameId === "polaroid_print") {
		const sidePad = Math.max(minEdge * .035, unitPad);
		return {
			top: sidePad,
			right: sidePad,
			bottom: Math.max(canvasHeight * .13, sidePad * 2.5),
			left: sidePad
		};
	}
	if (frameId === "film_sprocket") {
		const sidePad = Math.max(minEdge * .075, unitPad * 1.15);
		const tbPad = Math.max(minEdge * .03, unitPad * .65);
		return {
			top: tbPad,
			right: sidePad,
			bottom: tbPad,
			left: sidePad
		};
	}
	const pad = Math.max(minEdge * .025, unitPad);
	return {
		top: pad,
		right: pad,
		bottom: getFramePreset(frameId).supportsCaption ? Math.max(pad * 1.38, canvasHeight * .058) : pad,
		left: pad
	};
}
// src/lib/studio/stickers.ts
var STICKER_CATEGORIES = [
	{
		id: "cute",
		label: "Cute & Ribbons"
	},
	{
		id: "studio",
		label: "Studio & Film"
	},
	{
		id: "sparks",
		label: "Sparks & Shapes"
	},
	{
		id: "tape",
		label: "Tape & Stamps"
	},
	{
		id: "emoji",
		label: "Mood & Emoji"
	}
];
var STICKER_CATALOG = [
	{
		id: "vec-ribbon-bow",
		category: "cute",
		label: "Satin Bow",
		vectorId: "ribbon_bow"
	},
	{
		id: "vec-puffy-cloud",
		category: "cute",
		label: "Puffy Cloud",
		vectorId: "puffy_cloud"
	},
	{
		id: "vec-daisy-blossom",
		category: "cute",
		label: "Daisy Flower",
		vectorId: "daisy_blossom"
	},
	{
		id: "vec-sweet-strawberry",
		category: "cute",
		label: "Strawberry",
		vectorId: "sweet_strawberry"
	},
	{
		id: "vec-pastel-butterfly",
		category: "cute",
		label: "Butterfly",
		vectorId: "pastel_butterfly"
	},
	{
		id: "vec-pixel-heart",
		category: "cute",
		label: "Pixel Heart",
		vectorId: "pixel_heart"
	},
	{
		id: "vec-sparkle-crown",
		category: "cute",
		label: "Mini Crown",
		vectorId: "sparkle_crown"
	},
	{
		id: "vec-happy-smiley",
		category: "cute",
		label: "Retro Smiley",
		vectorId: "happy_smiley"
	},
	{
		id: "vec-paw-stamp",
		category: "cute",
		label: "Cute Paw",
		vectorId: "paw_stamp"
	},
	{
		id: "vec-cherry-pair",
		category: "cute",
		label: "Twin Cherries",
		vectorId: "cherry_pair"
	},
	{
		id: "vec-shutter-badge",
		category: "studio",
		label: "Shutter Mark",
		vectorId: "shutter_badge"
	},
	{
		id: "vec-film-frame",
		category: "studio",
		label: "35mm Badge",
		vectorId: "film_frame"
	},
	{
		id: "vec-rec-dot",
		category: "studio",
		label: "Live REC",
		vectorId: "rec_dot"
	},
	{
		id: "vec-duet-spark",
		category: "studio",
		label: "Duet Spark",
		vectorId: "duet_spark"
	},
	{
		id: "vec-retro-camera",
		category: "studio",
		label: "Retro Camera",
		vectorId: "retro_camera"
	},
	{
		id: "vec-cinema-ticket",
		category: "studio",
		label: "Booth Ticket",
		vectorId: "cinema_ticket"
	},
	{
		id: "vec-four-star",
		category: "sparks",
		label: "Four-Point Star",
		vectorId: "four_point_star"
	},
	{
		id: "vec-burst-sun",
		category: "sparks",
		label: "Studio Sun",
		vectorId: "burst_sun"
	},
	{
		id: "vec-heart-outline",
		category: "sparks",
		label: "Ink Heart",
		vectorId: "heart_outline"
	},
	{
		id: "vec-double-ring",
		category: "sparks",
		label: "Double Ring",
		vectorId: "double_ring"
	},
	{
		id: "vec-star-cluster",
		category: "sparks",
		label: "Star Cluster",
		vectorId: "star_cluster"
	},
	{
		id: "vec-glitter-halo",
		category: "sparks",
		label: "Glitter Halo",
		vectorId: "glitter_halo"
	},
	{
		id: "vec-washi-warm",
		category: "tape",
		label: "Warm Tape",
		vectorId: "washi_tape_warm"
	},
	{
		id: "vec-washi-sage",
		category: "tape",
		label: "Sage Tape",
		vectorId: "washi_tape_sage"
	},
	{
		id: "vec-washi-blush",
		category: "tape",
		label: "Blush Tape",
		vectorId: "washi_tape_blush"
	},
	{
		id: "vec-verified-moment",
		category: "tape",
		label: "Moment Stamp",
		vectorId: "verified_moment"
	},
	{
		id: "vec-corner-bracket",
		category: "tape",
		label: "Viewfinder",
		vectorId: "corner_bracket"
	},
	{
		id: "vec-scallop-seal",
		category: "tape",
		label: "Scallop Seal",
		vectorId: "scallop_seal"
	},
	{
		id: "emoji-sparkles",
		category: "emoji",
		label: "Sparkles",
		emoji: "✨"
	},
	{
		id: "emoji-camera",
		category: "emoji",
		label: "Camera",
		emoji: "📸"
	},
	{
		id: "emoji-film",
		category: "emoji",
		label: "Film Strip",
		emoji: "🎞️"
	},
	{
		id: "emoji-heart",
		category: "emoji",
		label: "White Heart",
		emoji: "🤍"
	},
	{
		id: "emoji-fire",
		category: "emoji",
		label: "Fire",
		emoji: "🔥"
	},
	{
		id: "emoji-moon",
		category: "emoji",
		label: "Crescent Moon",
		emoji: "🌙"
	},
	{
		id: "emoji-sun",
		category: "emoji",
		label: "Sun",
		emoji: "☀️"
	},
	{
		id: "emoji-ribbon",
		category: "emoji",
		label: "Ribbon",
		emoji: "🎀"
	},
	{
		id: "emoji-hands",
		category: "emoji",
		label: "Heart Hands",
		emoji: "🫶"
	},
	{
		id: "emoji-cheers",
		category: "emoji",
		label: "Cheers",
		emoji: "🥂"
	},
	{
		id: "emoji-leaf",
		category: "emoji",
		label: "Botanical",
		emoji: "🌿"
	},
	{
		id: "emoji-dizzy",
		category: "emoji",
		label: "Shooting Star",
		emoji: "💫"
	},
	{
		id: "emoji-disco",
		category: "emoji",
		label: "Disco Ball",
		emoji: "🪩"
	},
	{
		id: "emoji-cherry",
		category: "emoji",
		label: "Cherries",
		emoji: "🍒"
	},
	{
		id: "emoji-bolt",
		category: "emoji",
		label: "Spark Bolt",
		emoji: "⚡"
	},
	{
		id: "emoji-music",
		category: "emoji",
		label: "Music Notes",
		emoji: "🎵"
	},
	{
		id: "emoji-butterfly",
		category: "emoji",
		label: "Butterfly",
		emoji: "🦋"
	},
	{
		id: "emoji-strawberry",
		category: "emoji",
		label: "Strawberry",
		emoji: "🍓"
	},
	{
		id: "emoji-cloud",
		category: "emoji",
		label: "Cloud",
		emoji: "☁️"
	},
	{
		id: "emoji-crown",
		category: "emoji",
		label: "Crown",
		emoji: "👑"
	},
	{
		id: "emoji-love-letter",
		category: "emoji",
		label: "Love Letter",
		emoji: "💌"
	},
	{
		id: "emoji-teddy",
		category: "emoji",
		label: "Teddy Bear",
		emoji: "🧸"
	},
	{
		id: "emoji-bubbles",
		category: "emoji",
		label: "Bubbles",
		emoji: "🫧"
	},
	{
		id: "emoji-blossom",
		category: "emoji",
		label: "Cherry Blossom",
		emoji: "🌸"
	}
];
var STUDIO_FONTS = [
	{
		id: "outfit",
		label: "Outfit Display",
		cssFamily: "\"Outfit\", system-ui, sans-serif",
		weight: "600"
	},
	{
		id: "jakarta",
		label: "Plus Jakarta",
		cssFamily: "\"Plus Jakarta Sans\", system-ui, sans-serif",
		weight: "600"
	},
	{
		id: "mono",
		label: "JetBrains Mono",
		cssFamily: "\"JetBrains Mono\", ui-monospace, monospace",
		weight: "600"
	},
	{
		id: "serif",
		label: "Editorial Serif",
		cssFamily: "Georgia, \"Times New Roman\", serif",
		weight: "600"
	}
];
function getStudioFont(id) {
	return STUDIO_FONTS.find((f) => f.id === id) ?? STUDIO_FONTS[0];
}
var TEXT_COLOR_SWATCHES = [
	{
		label: "Studio Ink",
		hex: "#1A191B"
	},
	{
		label: "Paper White",
		hex: "#FAF8F4"
	},
	{
		label: "Shutter Coral",
		hex: "#E0533C"
	},
	{
		label: "Quartz Amber",
		hex: "#F39C38"
	},
	{
		label: "Cobalt Blue",
		hex: "#2E63C6"
	},
	{
		label: "Sage Green",
		hex: "#2E7D5B"
	},
	{
		label: "Rose Blush",
		hex: "#D45B7A"
	},
	{
		label: "Warm Gold",
		hex: "#C89B3C"
	}
];
var DATE_STAMP_FORMATS = [
	{
		id: "film_quartz",
		label: "35mm Quartz",
		example: "'26 11 27"
	},
	{
		id: "mmm_dd_yyyy",
		label: "Editorial",
		example: "NOV 27, 2026"
	},
	{
		id: "yyyy_dot_mm_dd",
		label: "Numeric Dot",
		example: "2026.11.27"
	},
	{
		id: "dd_slash_mm_yyyy",
		label: "Day / Month",
		example: "27/11/2026"
	},
	{
		id: "iso_time",
		label: "Timestamp",
		example: "2026-11-27 · 14:30"
	}
];
var MONTHS_SHORT = [
	"JAN",
	"FEB",
	"MAR",
	"APR",
	"MAY",
	"JUN",
	"JUL",
	"AUG",
	"SEP",
	"OCT",
	"NOV",
	"DEC"
];
function pad2(n) {
	return n < 10 ? `0${n}` : `${n}`;
}
function formatDateStamp(isoOrDate, format) {
	const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
	const safe = Number.isNaN(date.getTime()) ? /* @__PURE__ */ new Date() : date;
	const yyyy = safe.getFullYear();
	const yy = String(yyyy).slice(-2);
	const mm = pad2(safe.getMonth() + 1);
	const dd = pad2(safe.getDate());
	const hh = pad2(safe.getHours());
	const min = pad2(safe.getMinutes());
	switch (format) {
		case "film_quartz": return `'${yy} ${mm} ${dd}`;
		case "mmm_dd_yyyy": return `${MONTHS_SHORT[safe.getMonth()]} ${dd}, ${yyyy}`;
		case "yyyy_dot_mm_dd": return `${yyyy}.${mm}.${dd}`;
		case "dd_slash_mm_yyyy": return `${dd}/${mm}/${yyyy}`;
		case "iso_time": return `${yyyy}-${mm}-${dd} · ${hh}:${min}`;
	}
}
/**
* Draws an original built-in vector sticker centered at (0, 0) within a [-50..50] local box.
* Used identically by both preview and export canvases (plus crisp SVG thumbnails).
*/
function drawVectorStickerOnCanvas(ctx, vectorId) {
	ctx.save();
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	switch (vectorId) {
		case "shutter_badge":
			ctx.fillStyle = "#E0533C";
			ctx.beginPath();
			ctx.arc(0, 0, 40, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = "#FAF8F4";
			ctx.lineWidth = 3.5;
			ctx.beginPath();
			ctx.arc(0, 0, 29, 0, Math.PI * 2);
			ctx.stroke();
			for (let i = 0; i < 6; i++) {
				const a = i * Math.PI / 3;
				ctx.beginPath();
				ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
				ctx.lineTo(Math.cos(a + .55) * 26, Math.sin(a + .55) * 26);
				ctx.stroke();
			}
			ctx.fillStyle = "#FAF8F4";
			ctx.beginPath();
			ctx.arc(0, 0, 7, 0, Math.PI * 2);
			ctx.fill();
			break;
		case "film_frame":
			ctx.fillStyle = "#151418";
			ctx.beginPath();
			ctx.roundRect(-46, -24, 92, 48, 8);
			ctx.fill();
			ctx.strokeStyle = "#F39C38";
			ctx.lineWidth = 2.5;
			ctx.stroke();
			ctx.fillStyle = "#F39C38";
			for (let i = -34; i <= 34; i += 17) {
				ctx.fillRect(i - 4, -20, 8, 5);
				ctx.fillRect(i - 4, 15, 8, 5);
			}
			ctx.font = "700 16px \"JetBrains Mono\", monospace";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillStyle = "#FAF8F4";
			ctx.fillText("35MM", 0, 1);
			break;
		case "rec_dot":
			ctx.fillStyle = "rgba(18, 17, 20, 0.88)";
			ctx.beginPath();
			ctx.roundRect(-44, -18, 88, 36, 18);
			ctx.fill();
			ctx.strokeStyle = "rgba(255,255,255,0.22)";
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.fillStyle = "#EF4444";
			ctx.beginPath();
			ctx.arc(-22, 0, 7.5, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#FFFFFF";
			ctx.font = "700 16px \"JetBrains Mono\", monospace";
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.fillText("REC", -8, 1);
			break;
		case "duet_spark":
			ctx.fillStyle = "#FAF8F4";
			ctx.strokeStyle = "#1A191B";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.roundRect(-46, -20, 92, 40, 10);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#E0533C";
			ctx.beginPath();
			ctx.arc(-28, 0, 7, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#1A191B";
			ctx.font = "700 15px \"Outfit\", sans-serif";
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.fillText("DUET", -14, 1);
			break;
		case "four_point_star":
			ctx.fillStyle = "#F6C75B";
			ctx.strokeStyle = "#1A191B";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.moveTo(0, -44);
			ctx.quadraticCurveTo(6, -6, 44, 0);
			ctx.quadraticCurveTo(6, 6, 0, 44);
			ctx.quadraticCurveTo(-6, 6, -44, 0);
			ctx.quadraticCurveTo(-6, -6, 0, -44);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			break;
		case "burst_sun":
			ctx.strokeStyle = "#F39C38";
			ctx.lineWidth = 4;
			for (let i = 0; i < 12; i++) {
				const a = i * Math.PI / 6;
				ctx.beginPath();
				ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
				ctx.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
				ctx.stroke();
			}
			ctx.fillStyle = "#FBD277";
			ctx.beginPath();
			ctx.arc(0, 0, 18, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			break;
		case "heart_outline":
			ctx.fillStyle = "rgba(224, 83, 60, 0.92)";
			ctx.strokeStyle = "#FAF8F4";
			ctx.lineWidth = 3.5;
			ctx.beginPath();
			ctx.moveTo(0, 34);
			ctx.bezierCurveTo(-48, 4, -46, -34, -18, -34);
			ctx.bezierCurveTo(-6, -34, 0, -22, 0, -16);
			ctx.bezierCurveTo(0, -22, 6, -34, 18, -34);
			ctx.bezierCurveTo(46, -34, 48, 4, 0, 34);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			break;
		case "double_ring":
			ctx.strokeStyle = "#FAF8F4";
			ctx.lineWidth = 4;
			ctx.beginPath();
			ctx.arc(-14, 0, 24, 0, Math.PI * 2);
			ctx.stroke();
			ctx.strokeStyle = "#E0533C";
			ctx.beginPath();
			ctx.arc(14, 0, 24, 0, Math.PI * 2);
			ctx.stroke();
			break;
		case "washi_tape_warm":
			ctx.fillStyle = "rgba(237, 198, 152, 0.86)";
			ctx.strokeStyle = "rgba(180, 126, 74, 0.55)";
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(-48, -14);
			ctx.lineTo(48, -14);
			ctx.lineTo(43, -4);
			ctx.lineTo(48, 5);
			ctx.lineTo(44, 14);
			ctx.lineTo(-48, 14);
			ctx.lineTo(-43, 4);
			ctx.lineTo(-48, -5);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			break;
		case "washi_tape_sage":
			ctx.fillStyle = "rgba(167, 199, 174, 0.86)";
			ctx.strokeStyle = "rgba(84, 122, 92, 0.5)";
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(-48, -14);
			ctx.lineTo(48, -14);
			ctx.lineTo(44, -4);
			ctx.lineTo(48, 5);
			ctx.lineTo(43, 14);
			ctx.lineTo(-48, 14);
			ctx.lineTo(-44, 4);
			ctx.lineTo(-48, -5);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			break;
		case "verified_moment":
			ctx.strokeStyle = "#E0533C";
			ctx.fillStyle = "rgba(250, 248, 244, 0.9)";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.arc(0, 0, 40, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.setLineDash([4, 4]);
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.arc(0, 0, 32, 0, Math.PI * 2);
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.fillStyle = "#E0533C";
			ctx.font = "700 11px \"JetBrains Mono\", monospace";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText("CAPTURED", 0, -6);
			ctx.fillText("TOGETHER", 0, 9);
			break;
		case "corner_bracket": {
			ctx.strokeStyle = "#FAF8F4";
			ctx.lineWidth = 4;
			const b = 34;
			ctx.beginPath();
			ctx.moveTo(-34, -20);
			ctx.lineTo(-34, -34);
			ctx.lineTo(-20, -34);
			ctx.moveTo(20, -34);
			ctx.lineTo(b, -34);
			ctx.lineTo(b, -20);
			ctx.moveTo(-34, 20);
			ctx.lineTo(-34, b);
			ctx.lineTo(-20, b);
			ctx.moveTo(20, b);
			ctx.lineTo(b, b);
			ctx.lineTo(b, 20);
			ctx.stroke();
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(-7, 0);
			ctx.lineTo(7, 0);
			ctx.moveTo(0, -7);
			ctx.lineTo(0, 7);
			ctx.stroke();
			break;
		}
		case "washi_tape_blush":
			ctx.fillStyle = "rgba(247, 179, 202, 0.88)";
			ctx.strokeStyle = "rgba(216, 108, 146, 0.58)";
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(-48, -14);
			ctx.lineTo(48, -14);
			ctx.lineTo(43, -4);
			ctx.lineTo(48, 5);
			ctx.lineTo(44, 14);
			ctx.lineTo(-48, 14);
			ctx.lineTo(-43, 4);
			ctx.lineTo(-48, -5);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
			ctx.lineWidth = 2;
			for (let x = -34; x <= 34; x += 14) {
				ctx.beginPath();
				ctx.moveTo(x - 6, -12);
				ctx.lineTo(x + 6, 12);
				ctx.stroke();
			}
			break;
		case "scallop_seal": {
			const petals = 14;
			ctx.fillStyle = "#FAF5E8";
			ctx.strokeStyle = "#C88E55";
			ctx.lineWidth = 2.6;
			ctx.beginPath();
			for (let i = 0; i <= 28; i++) {
				const a = i * Math.PI / petals;
				const r = i % 2 === 0 ? 41 : 35;
				const px = Math.cos(a) * r;
				const py = Math.sin(a) * r;
				if (i === 0) ctx.moveTo(px, py);
				else ctx.lineTo(px, py);
			}
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#C88E55";
			ctx.font = "700 11px \"Outfit\", sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText("SOUVENIR", 0, -5);
			ctx.font = "600 10px \"JetBrains Mono\", monospace";
			ctx.fillText("★ ★ ★", 0, 10);
			break;
		}
		case "retro_camera":
			ctx.fillStyle = "#FAF8F4";
			ctx.strokeStyle = "#1E1D21";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.roundRect(-42, -22, 84, 52, 10);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#E0533C";
			ctx.beginPath();
			ctx.roundRect(-24, -32, 26, 12, 5);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#2B2B33";
			ctx.beginPath();
			ctx.arc(4, 4, 18, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = "#FAF8F4";
			ctx.lineWidth = 2.5;
			ctx.beginPath();
			ctx.arc(4, 4, 11, 0, Math.PI * 2);
			ctx.stroke();
			ctx.fillStyle = "#93C5FD";
			ctx.beginPath();
			ctx.arc(-1, -1, 3.5, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#F6C75B";
			ctx.beginPath();
			ctx.arc(-26, -10, 4.5, 0, Math.PI * 2);
			ctx.fill();
			break;
		case "cinema_ticket":
			ctx.fillStyle = "#FDE7B2";
			ctx.strokeStyle = "#9E6225";
			ctx.lineWidth = 2.6;
			ctx.beginPath();
			ctx.roundRect(-46, -24, 92, 48, 7);
			ctx.fill();
			ctx.stroke();
			ctx.setLineDash([4, 3]);
			ctx.beginPath();
			ctx.moveTo(20, -22);
			ctx.lineTo(20, 22);
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.fillStyle = "#7A4315";
			ctx.font = "700 12px \"JetBrains Mono\", monospace";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText("ADMIT 2", -13, -5);
			ctx.font = "600 9px \"JetBrains Mono\", monospace";
			ctx.fillText("PHOTO BOOTH", -13, 10);
			ctx.fillText("★", 33, 1);
			break;
		case "star_cluster": {
			const drawTinyStar = (cx, cy, r, fill) => {
				ctx.fillStyle = fill;
				ctx.strokeStyle = "#2C2438";
				ctx.lineWidth = 2.2;
				ctx.beginPath();
				ctx.moveTo(cx, cy - r);
				ctx.quadraticCurveTo(cx + r * .18, cy - r * .18, cx + r, cy);
				ctx.quadraticCurveTo(cx + r * .18, cy + r * .18, cx, cy + r);
				ctx.quadraticCurveTo(cx - r * .18, cy + r * .18, cx - r, cy);
				ctx.quadraticCurveTo(cx - r * .18, cy - r * .18, cx, cy - r);
				ctx.closePath();
				ctx.fill();
				ctx.stroke();
			};
			drawTinyStar(-12, -8, 26, "#FFE082");
			drawTinyStar(22, 12, 18, "#F9A8D4");
			drawTinyStar(20, -22, 12, "#A5F3FC");
			break;
		}
		case "glitter_halo":
			ctx.strokeStyle = "#FDE047";
			ctx.lineWidth = 5;
			ctx.beginPath();
			ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
			ctx.stroke();
			ctx.strokeStyle = "#FFFFFF";
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
			ctx.stroke();
			ctx.fillStyle = "#FFFFFF";
			for (const [sx, sy] of [
				[-34, -10],
				[32, -8],
				[0, -17],
				[18, 14]
			]) {
				ctx.beginPath();
				ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
				ctx.fill();
			}
			break;
		case "ribbon_bow":
			ctx.fillStyle = "#F78EB4";
			ctx.strokeStyle = "#8C2D53";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.moveTo(-6, -2);
			ctx.bezierCurveTo(-44, -34, -48, 22, -6, 6);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.moveTo(6, -2);
			ctx.bezierCurveTo(44, -34, 48, 22, 6, 6);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.moveTo(-5, 6);
			ctx.lineTo(-24, 38);
			ctx.lineTo(-10, 32);
			ctx.lineTo(-2, 10);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.moveTo(5, 6);
			ctx.lineTo(24, 38);
			ctx.lineTo(10, 32);
			ctx.lineTo(2, 10);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#FFB5D0";
			ctx.beginPath();
			ctx.roundRect(-10, -10, 20, 20, 8);
			ctx.fill();
			ctx.stroke();
			break;
		case "puffy_cloud":
			ctx.fillStyle = "#FFFFFF";
			ctx.strokeStyle = "#7AAAD8";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.arc(-22, 8, 16, Math.PI * .5, Math.PI * 1.5);
			ctx.arc(-8, -8, 20, Math.PI, Math.PI * 1.9);
			ctx.arc(16, -4, 18, Math.PI * 1.15, Math.PI * 2.05);
			ctx.arc(24, 10, 14, Math.PI * 1.5, Math.PI * .5);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#F9A8C9";
			ctx.beginPath();
			ctx.arc(-12, 10, 4, 0, Math.PI * 2);
			ctx.arc(14, 10, 4, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#475569";
			ctx.beginPath();
			ctx.arc(-7, 5, 2.3, 0, Math.PI * 2);
			ctx.arc(9, 5, 2.3, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = "#475569";
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(1, 7, 4.5, .15 * Math.PI, .85 * Math.PI);
			ctx.stroke();
			break;
		case "daisy_blossom": {
			const petals = 8;
			ctx.fillStyle = "#FFFFFF";
			ctx.strokeStyle = "#D1A054";
			ctx.lineWidth = 2.4;
			for (let i = 0; i < petals; i++) {
				ctx.save();
				ctx.rotate(i * Math.PI * 2 / petals);
				ctx.beginPath();
				ctx.ellipse(0, -24, 11, 17, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
				ctx.restore();
			}
			ctx.fillStyle = "#FCD34D";
			ctx.beginPath();
			ctx.arc(0, 0, 14, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			break;
		}
		case "sweet_strawberry":
			ctx.fillStyle = "#F25C78";
			ctx.strokeStyle = "#8F243B";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.moveTo(0, 38);
			ctx.bezierCurveTo(-34, 20, -34, -18, 0, -18);
			ctx.bezierCurveTo(34, -18, 34, 20, 0, 38);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#68B96F";
			ctx.strokeStyle = "#2F6E37";
			ctx.lineWidth = 2.4;
			ctx.beginPath();
			ctx.moveTo(0, -14);
			ctx.lineTo(-22, -26);
			ctx.lineTo(-8, -28);
			ctx.lineTo(0, -38);
			ctx.lineTo(8, -28);
			ctx.lineTo(22, -26);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#FDE68A";
			for (const [sx, sy] of [
				[-12, -2],
				[0, -4],
				[12, -2],
				[-8, 12],
				[8, 12],
				[0, 23]
			]) {
				ctx.beginPath();
				ctx.ellipse(sx, sy, 2, 3.2, 0, 0, Math.PI * 2);
				ctx.fill();
			}
			break;
		case "pastel_butterfly":
			ctx.strokeStyle = "#6B4C9A";
			ctx.lineWidth = 2.6;
			ctx.fillStyle = "#D8B4FE";
			ctx.beginPath();
			ctx.ellipse(-20, -12, 22, 16, -.45, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.ellipse(20, -12, 22, 16, .45, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#FBCFE8";
			ctx.beginPath();
			ctx.ellipse(-15, 14, 15, 12, .4, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.ellipse(15, 14, 15, 12, -.4, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#5B3E87";
			ctx.beginPath();
			ctx.roundRect(-4, -22, 8, 44, 4);
			ctx.fill();
			break;
		case "pixel_heart": {
			const u = 11;
			const grid = [
				[
					0,
					1,
					1,
					0,
					1,
					1,
					0
				],
				[
					1,
					1,
					1,
					1,
					1,
					1,
					1
				],
				[
					1,
					1,
					1,
					1,
					1,
					1,
					1
				],
				[
					0,
					1,
					1,
					1,
					1,
					1,
					0
				],
				[
					0,
					0,
					1,
					1,
					1,
					0,
					0
				],
				[
					0,
					0,
					0,
					1,
					0,
					0,
					0
				]
			];
			const ox = -3.5 * u;
			const oy = -33;
			ctx.fillStyle = "#F43F5E";
			ctx.strokeStyle = "#881337";
			ctx.lineWidth = 1.6;
			for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[r].length; c++) if (grid[r][c]) {
				ctx.fillRect(ox + c * u, oy + r * u, u, u);
				ctx.strokeRect(ox + c * u, oy + r * u, u, u);
			}
			ctx.fillStyle = "#FDA4AF";
			ctx.fillRect(-27.5, -22, u, u);
			break;
		}
		case "sparkle_crown":
			ctx.fillStyle = "#FCD34D";
			ctx.strokeStyle = "#925B0B";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.moveTo(-36, 22);
			ctx.lineTo(-40, -16);
			ctx.lineTo(-16, 4);
			ctx.lineTo(0, -26);
			ctx.lineTo(16, 4);
			ctx.lineTo(40, -16);
			ctx.lineTo(36, 22);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#F472B6";
			ctx.beginPath();
			ctx.arc(0, 10, 5, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#60A5FA";
			ctx.beginPath();
			ctx.arc(-18, 12, 3.8, 0, Math.PI * 2);
			ctx.arc(18, 12, 3.8, 0, Math.PI * 2);
			ctx.fill();
			break;
		case "happy_smiley":
			ctx.fillStyle = "#FDE047";
			ctx.strokeStyle = "#1E1D21";
			ctx.lineWidth = 3.2;
			ctx.beginPath();
			ctx.arc(0, 0, 38, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#1E1D21";
			ctx.beginPath();
			ctx.ellipse(-12, -9, 4.2, 6.5, 0, 0, Math.PI * 2);
			ctx.ellipse(12, -9, 4.2, 6.5, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = "#1E1D21";
			ctx.lineWidth = 3.2;
			ctx.beginPath();
			ctx.arc(0, 2, 18, .15 * Math.PI, .85 * Math.PI);
			ctx.stroke();
			break;
		case "paw_stamp":
			ctx.fillStyle = "#F9A8C9";
			ctx.strokeStyle = "#9D3A65";
			ctx.lineWidth = 2.6;
			ctx.beginPath();
			ctx.ellipse(0, 14, 21, 16, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			for (const [tx, ty, rot] of [
				[
					-24,
					-6,
					-.3
				],
				[
					-9,
					-18,
					-.1
				],
				[
					9,
					-18,
					.1
				],
				[
					24,
					-6,
					.3
				]
			]) {
				ctx.beginPath();
				ctx.ellipse(tx, ty, 8.5, 11, rot, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
			}
			break;
		case "cherry_pair":
			ctx.strokeStyle = "#3F7D47";
			ctx.lineWidth = 3.2;
			ctx.beginPath();
			ctx.moveTo(-16, 12);
			ctx.quadraticCurveTo(-8, -22, 6, -34);
			ctx.quadraticCurveTo(14, -14, 18, 16);
			ctx.stroke();
			ctx.fillStyle = "#68B96F";
			ctx.beginPath();
			ctx.ellipse(16, -28, 13, 6.5, -.35, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "#E11D48";
			ctx.strokeStyle = "#881337";
			ctx.lineWidth = 2.6;
			ctx.beginPath();
			ctx.arc(-18, 18, 16, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(16, 22, 16, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = "rgba(255,255,255,0.75)";
			ctx.beginPath();
			ctx.arc(-23, 12, 4, 0, Math.PI * 2);
			ctx.arc(11, 16, 4, 0, Math.PI * 2);
			ctx.fill();
	}
	ctx.restore();
}
// src/lib/studio/recipe.ts
var DEFAULT_CROP_TRANSFORM = {
	x: 0,
	y: 0,
	w: 1,
	h: 1,
	rotationDeg: 0,
	aspectRatio: "original"
};
var layerCounter = 1;
function nextLayerId(prefix) {
	layerCounter += 1;
	return `${prefix}_${Date.now().toString(36)}_${layerCounter}`;
}
function clamp(value, min, max) {
	return Math.max(min, Math.min(max, value));
}
function createInitialRecipe(layoutId, darkroomDefault = false) {
	const defaultFrame = darkroomDefault ? "darkroom_obsidian" : "classic_matte";
	const preset = getFramePreset(defaultFrame);
	return {
		version: 1,
		layoutId,
		filterId: "original",
		filterIntensity: 100,
		adjustments: { ...DEFAULT_ADJUSTMENTS },
		frameId: defaultFrame,
		frameThickness: preset.defaultThickness,
		frameCaption: "",
		compositionCrop: { ...DEFAULT_CROP_TRANSFORM },
		slotTransforms: {},
		layers: [],
		boothFrameId: "none"
	};
}
function areRecipesEqual(a, b) {
	return JSON.stringify(a) === JSON.stringify(b);
}
function applyFilterPreset(recipe, filterId, filterIntensity) {
	return {
		...recipe,
		filterId,
		filterIntensity: clamp(filterIntensity ?? (filterId === "original" ? 100 : recipe.filterIntensity || 100), 0, 100)
	};
}
function setFilterIntensity(recipe, intensity) {
	return {
		...recipe,
		filterIntensity: Math.round(clamp(intensity, 0, 100))
	};
}
function updateAdjustment(recipe, key, value) {
	return {
		...recipe,
		adjustments: {
			...recipe.adjustments,
			[key]: Math.round(clamp(value, -100, 100))
		}
	};
}
function resetAllAdjustments(recipe) {
	return {
		...recipe,
		adjustments: { ...DEFAULT_ADJUSTMENTS }
	};
}
function updateFrameStyle(recipe, frameId) {
	const preset = getFramePreset(frameId);
	return {
		...recipe,
		frameId,
		frameThickness: preset.defaultThickness
	};
}
function updateFrameThickness(recipe, thickness) {
	return {
		...recipe,
		frameThickness: Math.round(clamp(thickness, 0, 40))
	};
}
function updateFrameCaption(recipe, caption) {
	return {
		...recipe,
		frameCaption: caption.slice(0, 64)
	};
}
function updateBoothFrame(recipe, boothFrameId) {
	return {
		...recipe,
		boothFrameId: isValidBoothFrameId(boothFrameId) ? boothFrameId : "none"
	};
}
function clampCropTransform(crop) {
	const w = clamp(Number.isFinite(crop.w) ? crop.w : 1, .15, 1);
	const h = clamp(Number.isFinite(crop.h) ? crop.h : 1, .15, 1);
	const x = clamp(Number.isFinite(crop.x) ? crop.x : 0, 0, 1 - w);
	const y = clamp(Number.isFinite(crop.y) ? crop.y : 0, 0, 1 - h);
	const rotNorm = (crop.rotationDeg % 360 + 360) % 360;
	const safeRot = rotNorm === 90 || rotNorm === 180 || rotNorm === 270 ? rotNorm : 0;
	return {
		x: Math.round(x * 1e4) / 1e4,
		y: Math.round(y * 1e4) / 1e4,
		w: Math.round(w * 1e4) / 1e4,
		h: Math.round(h * 1e4) / 1e4,
		rotationDeg: safeRot,
		aspectRatio: crop.aspectRatio
	};
}
function computeCropForAspectRatio(current, aspectRatio, canvasWidth, canvasHeight) {
	if (aspectRatio === "original") return clampCropTransform({
		...current,
		x: 0,
		y: 0,
		w: 1,
		h: 1,
		aspectRatio: "original"
	});
	if (aspectRatio === "free") return clampCropTransform({
		...current,
		aspectRatio: "free"
	});
	const targetRatio = {
		"1:1": 1,
		"4:5": .8,
		"4:3": 4 / 3,
		"16:9": 16 / 9
	}[aspectRatio];
	const effW = current.rotationDeg === 90 || current.rotationDeg === 270 ? canvasHeight : canvasWidth;
	const effH = current.rotationDeg === 90 || current.rotationDeg === 270 ? canvasWidth : canvasHeight;
	const canvasRatio = effW / Math.max(1, effH);
	let w = 1;
	let h = 1;
	if (targetRatio > canvasRatio) {
		w = 1;
		h = canvasRatio / targetRatio;
	} else {
		h = 1;
		w = targetRatio / canvasRatio;
	}
	const x = (1 - w) / 2;
	const y = (1 - h) / 2;
	return clampCropTransform({
		...current,
		x,
		y,
		w,
		h,
		aspectRatio
	});
}
function getActiveCropTransform(recipe, target) {
	if (target === "composition") return recipe.compositionCrop;
	return recipe.slotTransforms[target] ?? { ...DEFAULT_CROP_TRANSFORM };
}
function updateCropTransform(recipe, target, nextCrop) {
	const clamped = clampCropTransform(nextCrop);
	if (target === "composition") return {
		...recipe,
		compositionCrop: clamped
	};
	return {
		...recipe,
		slotTransforms: {
			...recipe.slotTransforms,
			[target]: clamped
		}
	};
}
function rotateTargetBy90(recipe, target, direction) {
	const current = getActiveCropTransform(recipe, target);
	const delta = direction === "cw" ? 90 : 270;
	const nextRot = (current.rotationDeg + delta) % 360;
	return updateCropTransform(recipe, target, {
		...current,
		rotationDeg: nextRot
	});
}
function resetCropTransform(recipe, target) {
	if (target === "composition") return {
		...recipe,
		compositionCrop: { ...DEFAULT_CROP_TRANSFORM }
	};
	const nextSlots = { ...recipe.slotTransforms };
	delete nextSlots[target];
	return {
		...recipe,
		slotTransforms: nextSlots
	};
}
function nextMaxZIndex(layers) {
	if (layers.length === 0) return 1;
	return Math.max(...layers.map((l) => l.zIndex)) + 1;
}
function addStickerLayer(recipe, item) {
	const offset = recipe.layers.length % 5 * .04;
	const layer = {
		id: nextLayerId("stk"),
		kind: "sticker",
		stickerId: item.id,
		label: item.label,
		emoji: item.emoji,
		vectorId: item.vectorId,
		x: clamp(.5 + offset - .06, .12, .88),
		y: clamp(.5 + offset - .06, .12, .88),
		scale: 1,
		rotationDeg: 0,
		opacity: 1,
		zIndex: nextMaxZIndex(recipe.layers)
	};
	return {
		recipe: {
			...recipe,
			layers: [...recipe.layers, layer]
		},
		layerId: layer.id
	};
}
function addTextLayer(recipe, options) {
	const layer = {
		id: nextLayerId("txt"),
		kind: "text",
		text: options?.text ?? "Captured together",
		fontFamily: options?.fontFamily ?? "outfit",
		fontSize: 44,
		color: options?.color ?? "#FAF8F4",
		align: "center",
		backing: options?.backing ?? "darkroom",
		x: .5,
		y: .84,
		scale: 1,
		rotationDeg: 0,
		opacity: 1,
		zIndex: nextMaxZIndex(recipe.layers)
	};
	return {
		recipe: {
			...recipe,
			layers: [...recipe.layers, layer]
		},
		layerId: layer.id
	};
}
function addDateStampLayer(recipe, format = "film_quartz", isoDate) {
	const stampIso = isoDate ?? (/* @__PURE__ */ new Date()).toISOString();
	const formatted = formatDateStamp(stampIso, format);
	const layer = {
		id: nextLayerId("date"),
		kind: "text",
		text: formatted,
		fontFamily: "mono",
		fontSize: 34,
		color: "#F39C38",
		align: "right",
		backing: "none",
		isDateStamp: true,
		dateStampFormat: format,
		dateStampIso: stampIso,
		x: .78,
		y: .91,
		scale: 1,
		rotationDeg: 0,
		opacity: .95,
		zIndex: nextMaxZIndex(recipe.layers)
	};
	return {
		recipe: {
			...recipe,
			layers: [...recipe.layers, layer]
		},
		layerId: layer.id
	};
}
function updateLayer(recipe, layerId, patch) {
	return {
		...recipe,
		layers: recipe.layers.map((layer) => {
			if (layer.id !== layerId) return layer;
			const clampedCommon = {
				x: patch.x !== void 0 ? clamp(patch.x, .03, .97) : layer.x,
				y: patch.y !== void 0 ? clamp(patch.y, .03, .97) : layer.y,
				scale: patch.scale !== void 0 ? clamp(patch.scale, .25, 3.5) : layer.scale,
				rotationDeg: patch.rotationDeg !== void 0 ? clamp(Math.round(patch.rotationDeg), -180, 180) : layer.rotationDeg,
				opacity: patch.opacity !== void 0 ? clamp(patch.opacity, .1, 1) : layer.opacity
			};
			if (layer.kind === "sticker") {
				const stickerPatch = patch;
				return {
					...layer,
					...stickerPatch,
					...clampedCommon
				};
			}
			const textPatch = patch;
			let nextText = textPatch.text !== void 0 ? textPatch.text.slice(0, 120) : layer.text;
			const nextFormat = textPatch.dateStampFormat ?? layer.dateStampFormat;
			const nextIso = textPatch.dateStampIso ?? layer.dateStampIso;
			if (layer.isDateStamp && textPatch.dateStampFormat && nextIso) nextText = formatDateStamp(nextIso, nextFormat);
			return {
				...layer,
				...textPatch,
				...clampedCommon,
				fontSize: textPatch.fontSize !== void 0 ? Math.round(clamp(textPatch.fontSize, 18, 110)) : layer.fontSize,
				text: nextText
			};
		})
	};
}
function deleteLayer(recipe, layerId) {
	return {
		...recipe,
		layers: recipe.layers.filter((l) => l.id !== layerId)
	};
}
function duplicateLayer(recipe, layerId) {
	const source = recipe.layers.find((l) => l.id === layerId);
	if (!source) return {
		recipe,
		newLayerId: null
	};
	const newId = nextLayerId(source.kind === "sticker" ? "stk" : source.isDateStamp ? "date" : "txt");
	const copy = {
		...source,
		id: newId,
		x: clamp(source.x + .04, .08, .92),
		y: clamp(source.y + .04, .08, .92),
		zIndex: nextMaxZIndex(recipe.layers)
	};
	return {
		recipe: {
			...recipe,
			layers: [...recipe.layers, copy]
		},
		newLayerId: newId
	};
}
function reorderLayer(recipe, layerId, direction) {
	const sorted = [...recipe.layers].sort((a, b) => a.zIndex - b.zIndex);
	const idx = sorted.findIndex((l) => l.id === layerId);
	if (idx === -1) return recipe;
	const [item] = sorted.splice(idx, 1);
	if (direction === "forward") sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
	else if (direction === "backward") sorted.splice(Math.max(0, idx - 1), 0, item);
	else if (direction === "front") sorted.push(item);
	else sorted.unshift(item);
	const normalized = sorted.map((l, i) => ({
		...l,
		zIndex: i + 1
	}));
	return {
		...recipe,
		layers: normalized
	};
}
/**
* Non-destructively switches the photobooth layout without deleting any original captured shots.
* Re-clamps overlays into safe bounds and returns an explicit notice when slot counts or crop change.
*/
function switchStudioLayout(recipe, targetLayoutId, availableShotCount) {
	const target = getPhotoboothLayout(targetLayoutId);
	const notices = [];
	if (availableShotCount < target.shotCount) {
		const missing = target.shotCount - availableShotCount;
		notices.push(`${target.name} uses ${target.shotCount} slots (${availableShotCount} captured shots placed, ${missing} open placeholder${missing === 1 ? "" : "s"}).`);
	} else if (availableShotCount > target.shotCount) {
		const extra = availableShotCount - target.shotCount;
		notices.push(`Showing the first ${target.shotCount} of ${availableShotCount} captured shots. Your ${extra} extra shot${extra === 1 ? "" : "s"} remain preserved in memory if you switch back.`);
	}
	let nextCompositionCrop = recipe.compositionCrop;
	if (recipe.compositionCrop.x !== 0 || recipe.compositionCrop.y !== 0 || recipe.compositionCrop.w !== 1 || recipe.compositionCrop.h !== 1) {
		nextCompositionCrop = computeCropForAspectRatio({
			...recipe.compositionCrop,
			x: 0,
			y: 0,
			w: 1,
			h: 1
		}, recipe.compositionCrop.aspectRatio, target.canvasWidth, target.canvasHeight);
		notices.push("Composition crop was re-fit to the new layout aspect ratio.");
	}
	let clampedAnyOverlay = false;
	const nextLayers = recipe.layers.map((layer) => {
		const nx = clamp(layer.x, .08, .92);
		const ny = clamp(layer.y, .08, .92);
		if (nx !== layer.x || ny !== layer.y) clampedAnyOverlay = true;
		return {
			...layer,
			x: nx,
			y: ny
		};
	});
	if (clampedAnyOverlay) notices.push("Overlays near the edge were re-centered inside the new layout frame.");
	return {
		recipe: {
			...recipe,
			layoutId: target.id,
			compositionCrop: nextCompositionCrop,
			layers: nextLayers
		},
		warning: notices.length > 0 ? notices.join(" ") : null,
		preservedShotCount: availableShotCount,
		targetSlotCount: target.shotCount
	};
}
// src/lib/studio/handoff-store.ts
/**
* In-memory temporary handoff store between Phase 5 Photobooth Capture and Phase 6 Creative Studio.
* Stores immutable source Blob references (NOT Phase 5 objectUrls, which get revoked when leaving
* the booth page) so Studio can create and revoke its own independent decoded bitmaps cleanly.
*
* Strictly temporary in browser memory — persistent private gallery storage arrives in Phase 7.
*/
var sessionStore = /* @__PURE__ */ new Map();
function saveStudioHandoffSession(payload) {
	if (sessionStore.size >= 4 && !sessionStore.has(payload.photoSessionId)) {
		const oldestKey = sessionStore.keys().next().value;
		if (oldestKey) sessionStore.delete(oldestKey);
	}
	sessionStore.set(payload.photoSessionId, payload);
	return payload.photoSessionId;
}
function getStudioHandoffSession(photoSessionId) {
	return sessionStore.get(photoSessionId) ?? null;
}
function getLatestStudioHandoffSession() {
	let latest = null;
	for (const session of sessionStore.values()) latest = session;
	return latest;
}
/**
* Converts actual Phase 5 captured ShotSlotState items into an immutable StudioSessionPayload.
* Extracts raw Blobs directly so revoking Phase 5 Object URLs never breaks Studio rendering.
*/
function buildStudioPayloadFromCapture(params) {
	const validShots = [];
	for (const shot of params.shots) {
		if (!shot.localFrame && !shot.remotePreviewFrame) continue;
		const tsMs = shot.localFrame?.capturedAtLocalMs ?? shot.remotePreviewFrame?.capturedAtLocalMs ?? Date.now();
		validShots.push({
			shotId: `${shot.shotId}_att${shot.attempt}`,
			shotIndex: shot.shotIndex,
			capturedAt: new Date(tsMs).toISOString(),
			localBlob: shot.localFrame?.unframedBlob ?? shot.localFrame?.blob ?? null,
			remoteBlob: params.mode === "dual" ? shot.remotePreviewFrame?.unframedBlob ?? shot.remotePreviewFrame?.blob ?? null : null,
			localWidth: shot.localFrame?.width ?? shot.remotePreviewFrame?.width ?? 1280,
			localHeight: shot.localFrame?.height ?? shot.remotePreviewFrame?.height ?? 720,
			mirrored: shot.localFrame?.mirrored ?? false,
			sourceLabel: `Shot ${shot.shotIndex + 1}`
		});
	}
	if (validShots.length === 0) return null;
	return {
		photoSessionId: params.sequenceId ? `booth-${params.sequenceId}` : `booth-${Date.now().toString(36)}`,
		mode: params.mode,
		sourceOrigin: params.mode === "dual" ? "phase5_dual_session" : "phase5_solo_booth",
		initialLayoutId: params.layoutId,
		peerDisplayName: params.peerDisplayName,
		sessionId: params.sessionId,
		coParticipantUserId: params.coParticipantUserId,
		createdAt: (/* @__PURE__ */ new Date()).toISOString(),
		darkroomDefault: params.darkroomDefault,
		boothFilterId: params.boothFilterId,
		boothFrameId: params.boothFrameId,
		shots: validShots
	};
}
/**
* Creates a StudioSessionPayload from user-selected local image files (PNG/JPEG/WebP).
*/
async function createStudioPayloadFromFiles(files, layoutId, darkroomDefault) {
	const imageFiles = files.filter((f) => f.type.startsWith("image/")).slice(0, 6);
	if (imageFiles.length === 0) throw new Error("Please choose at least one PNG, JPEG, or WebP photo.");
	const shots = await Promise.all(imageFiles.map(async (file, idx) => {
		const dims = await measureImageBlob(file);
		return {
			shotId: `upload_${Date.now().toString(36)}_${idx}`,
			shotIndex: idx,
			capturedAt: new Date(file.lastModified || Date.now()).toISOString(),
			localBlob: file,
			remoteBlob: null,
			localWidth: dims.width,
			localHeight: dims.height,
			mirrored: false,
			sourceLabel: file.name
		};
	}));
	const chosenLayout = shots.length <= 2 ? "two_photo_horizontal" : shots.length === 3 ? "three_photo_vertical" : shots.length >= 5 ? "premium_six_story" : layoutId;
	const payload = {
		photoSessionId: `upload-${Date.now().toString(36)}`,
		mode: "upload",
		sourceOrigin: "local_upload",
		initialLayoutId: chosenLayout,
		createdAt: (/* @__PURE__ */ new Date()).toISOString(),
		darkroomDefault,
		shots
	};
	saveStudioHandoffSession(payload);
	return payload;
}
function measureImageBlob(blob) {
	return new Promise((resolve) => {
		const url = URL.createObjectURL(blob);
		const img = new Image();
		img.onload = () => {
			const w = img.naturalWidth || 1200;
			const h = img.naturalHeight || 900;
			URL.revokeObjectURL(url);
			resolve({
				width: w,
				height: h
			});
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			resolve({
				width: 1200,
				height: 900
			});
		};
		img.src = url;
	});
}
/**
* Generates a real 4-shot Studio Sample Contact Sheet as authentic PNG Blobs in-browser.
* Clearly labeled in the UI as local sample frames (never presented as a live booth capture)
* so users opening /studio/preview directly can test every editing tool immediately.
*/
async function createLocalSampleStudioSession(darkroomDefault) {
	const shots = await Promise.all([
		{
			bgA: "#F1D4BA",
			bgB: "#C76D4D",
			accent: "#2D4263",
			highlight: "#FFF6E8",
			title: "STUDIO 01",
			subtitle: "WARM DAYLIGHT"
		},
		{
			bgA: "#CADCEB",
			bgB: "#496E96",
			accent: "#E0533C",
			highlight: "#F6FAFF",
			title: "STUDIO 02",
			subtitle: "COOL KEYLIGHT"
		},
		{
			bgA: "#D9E5D6",
			bgB: "#5B7D63",
			accent: "#E29E48",
			highlight: "#FAFDF8",
			title: "STUDIO 03",
			subtitle: "BOTANICAL BACKDROP"
		},
		{
			bgA: "#E8CDD6",
			bgB: "#8E5A6C",
			accent: "#F5C469",
			highlight: "#FFF5F8",
			title: "STUDIO 04",
			subtitle: "GOLDEN RIM"
		}
	].map(async (scene, idx) => {
		const canvas = document.createElement("canvas");
		canvas.width = 960;
		canvas.height = 720;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("2D canvas unavailable for sample studio frames.");
		const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
		grad.addColorStop(0, scene.bgA);
		grad.addColorStop(1, scene.bgB);
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		const rad = ctx.createRadialGradient(canvas.width * (.3 + idx * .12), canvas.height * .28, 24, canvas.width * (.3 + idx * .12), canvas.height * .28, 420);
		rad.addColorStop(0, scene.highlight);
		rad.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = rad;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = "rgba(22, 20, 26, 0.78)";
		ctx.beginPath();
		ctx.arc(canvas.width * .5, canvas.height * .78, 220, Math.PI, 0);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = scene.accent;
		ctx.beginPath();
		ctx.arc(canvas.width * .5, canvas.height * .42, 118, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = scene.highlight;
		ctx.lineWidth = 6;
		ctx.beginPath();
		ctx.arc(canvas.width * .5, canvas.height * .42, 146, .25, Math.PI * 1.45);
		ctx.stroke();
		[
			"#18171C",
			"#6B6770",
			"#E0533C",
			"#E8A84C",
			"#3A7D5C",
			"#3B6CB8",
			"#FAF7F2"
		].forEach((hex, sIdx) => {
			ctx.fillStyle = hex;
			ctx.fillRect(42 + sIdx * 34, canvas.height - 62, 28, 22);
		});
		ctx.fillStyle = "rgba(255,255,255,0.92)";
		ctx.font = "700 24px \"JetBrains Mono\", monospace";
		ctx.fillText(scene.title, 42, 62);
		ctx.font = "500 18px \"JetBrains Mono\", monospace";
		ctx.fillStyle = "rgba(255,255,255,0.78)";
		ctx.fillText(scene.subtitle, 42, 92);
		const blob = await new Promise((resolve, reject) => {
			canvas.toBlob((b) => b ? resolve(b) : reject(/* @__PURE__ */ new Error("Sample frame encoding failed.")), "image/png");
		});
		return {
			shotId: `sample_shot_${idx + 1}`,
			shotIndex: idx,
			capturedAt: (/* @__PURE__ */ new Date()).toISOString(),
			localBlob: blob,
			remoteBlob: null,
			localWidth: canvas.width,
			localHeight: canvas.height,
			mirrored: false,
			sourceLabel: `Sample Frame ${idx + 1}`
		};
	}));
	const payload = {
		photoSessionId: "preview",
		mode: "sample",
		sourceOrigin: "sample_sheet",
		initialLayoutId: "four_photo_grid",
		createdAt: (/* @__PURE__ */ new Date()).toISOString(),
		darkroomDefault,
		shots
	};
	saveStudioHandoffSession(payload);
	return payload;
}
export { renderBoothFrameOnCanvas as $, updateFrameThickness as A, FRAME_PRESETS as B, setFilterIntensity as C, updateCropTransform as D, updateBoothFrame as E, STUDIO_FONTS as F, PhotoCompositionService as G, getFramePreset as H, TEXT_COLOR_SWATCHES as I, buildVirtualStudioFingerprint as J, computePreviewCropGuide as K, drawVectorStickerOnCanvas as L, DATE_STAMP_FORMATS as M, STICKER_CATALOG as N, updateFrameCaption as O, STICKER_CATEGORIES as P, getBoothFrame as Q, getStudioFont as R, rotateTargetBy90 as S, updateAdjustment as T, SaveToGalleryModal as U, computeFrameInsets as V, LayoutPreviewGraphic as W, BOOTH_FRAMES as X, renderVirtualStudioFrame as Y, FrameAssetCache as Z, duplicateLayer as _, getStudioHandoffSession as a, FILTER_PRESETS as at, resetAllAdjustments as b, addDateStampLayer as c, applyFilterPreset as d, resolveSanrioFramedSlotLayout as et, areRecipesEqual as f, deleteLayer as g, createInitialRecipe as h, getLatestStudioHandoffSession as i, DEFAULT_ADJUSTMENTS as it, updateLayer as j, updateFrameStyle as k, addStickerLayer as l, computeCropForAspectRatio as m, createLocalSampleStudioSession as n, applyFilterProfileToRgba as nt, saveStudioHandoffSession as o, getFilterPreset as ot, clampCropTransform as p, resolveDualSlotSplit as q, createStudioPayloadFromFiles as r, ADJUSTMENT_DEFINITIONS as rt, DEFAULT_CROP_TRANSFORM as s, hasNonDefaultAdjustments as st, buildStudioPayloadFromCapture as t, applyColorAndFilterPipeline as tt, addTextLayer as u, getActiveCropTransform as v, switchStudioLayout as w, resetCropTransform as x, reorderLayer as y, FRAME_CATEGORIES as z };

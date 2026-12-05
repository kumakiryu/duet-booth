// src/lib/messaging.ts
/**
* Pure Phase 11 Social Messaging Domain Logic:
* - Canonical 1:1 conversation pair ordering (prevents duplicate threads)
* - Strict text, request, reaction, theme, and idempotency key validation
* - Edit window & deletion eligibility rules
* - Deterministic cursor pagination codec
* - Privacy-preserving projections (read receipts, typing, previews, online status)
* - 6 accessible conversation themes tuned for Warm Studio Light & Darkroom Capture Mode
*/
var MAX_MESSAGE_LENGTH = 2e3;
var TYPING_INDICATOR_TTL_MS = 5e3;
var VALID_MESSAGE_REACTIONS = [
	"❤️",
	"😂",
	"😮",
	"😢",
	"🔥",
	"👍",
	"👎"
];
var VALID_CONVERSATION_THEMES = [
	"warm_studio",
	"darkroom",
	"lavender",
	"midnight",
	"soft_peach",
	"minimal"
];
/**
* Six curated DuetBooth conversation themes with verified WCAG AA text contrast
* in both Warm Studio Light and Darkroom Capture Mode (.dark).
*/
var CONVERSATION_THEMES = {
	warm_studio: {
		id: "warm_studio",
		label: "Warm Studio",
		description: "Paper-warm canvas with DuetBooth shutter crimson accents.",
		swatchSurface: "#F8F7F4",
		swatchBubble: "#E11D48",
		threadSurfaceClass: "bg-canvas dark:bg-[#111216]",
		ownBubbleClass: "bg-[#BE123C] text-white dark:bg-[#E11D48] dark:text-white",
		peerBubbleClass: "bg-surface text-ink border border-hairline dark:bg-[#1D2028] dark:text-[#F4F4F5] dark:border-[#2D313D]",
		headerAccentClass: "border-b-hairline",
		ownQuoteClass: "bg-black/15 border-white/60 text-white/95",
		peerQuoteClass: "bg-subtle border-shutter/60 text-ink-secondary"
	},
	darkroom: {
		id: "darkroom",
		label: "Darkroom",
		description: "Low-glare charcoal studio surfaces with crisp crimson highlights.",
		swatchSurface: "#14161B",
		swatchBubble: "#E11D48",
		threadSurfaceClass: "bg-[#13151A] text-[#F4F4F5]",
		ownBubbleClass: "bg-[#E11D48] text-white",
		peerBubbleClass: "bg-[#20232C] text-[#F4F4F5] border border-[#313542]",
		headerAccentClass: "border-b-shutter/30",
		ownQuoteClass: "bg-black/25 border-white/60 text-white/95",
		peerQuoteClass: "bg-[#16181F] border-shutter/70 text-[#D4D4D8]"
	},
	lavender: {
		id: "lavender",
		label: "Lavender",
		description: "Soft studio violet wash with deep plum contrast bubbles.",
		swatchSurface: "#F4F1FA",
		swatchBubble: "#6D28D9",
		threadSurfaceClass: "bg-[#F5F2FB] dark:bg-[#161320]",
		ownBubbleClass: "bg-[#6D28D9] text-white dark:bg-[#7C3AED] dark:text-white",
		peerBubbleClass: "bg-white text-[#1E1633] border border-[#DDD4F2] dark:bg-[#231D33] dark:text-[#F3EEFF] dark:border-[#392F52]",
		headerAccentClass: "border-b-[#C4B5FD]/60 dark:border-b-[#5B21B6]/50",
		ownQuoteClass: "bg-black/15 border-white/65 text-white/95",
		peerQuoteClass: "bg-[#EFEAF9] border-[#7C3AED] text-[#3B2E5A] dark:bg-[#1A1527] dark:text-[#DDD6FE]"
	},
	midnight: {
		id: "midnight",
		label: "Midnight",
		description: "Deep twilight slate paired with cobalt focus highlights.",
		swatchSurface: "#0F172A",
		swatchBubble: "#1D4ED8",
		threadSurfaceClass: "bg-[#0F172A] text-[#F1F5F9]",
		ownBubbleClass: "bg-[#1D4ED8] text-white",
		peerBubbleClass: "bg-[#1E293B] text-[#F1F5F9] border border-[#334155]",
		headerAccentClass: "border-b-[#3B82F6]/35",
		ownQuoteClass: "bg-black/20 border-white/60 text-white/95",
		peerQuoteClass: "bg-[#0F172A]/80 border-[#60A5FA] text-[#CBD5E1]"
	},
	soft_peach: {
		id: "soft_peach",
		label: "Soft Peach",
		description: "Sunlit apricot tones with warm terracotta ink contrast.",
		swatchSurface: "#FFF5EE",
		swatchBubble: "#C2410C",
		threadSurfaceClass: "bg-[#FFF7F2] dark:bg-[#1D1512]",
		ownBubbleClass: "bg-[#C2410C] text-white dark:bg-[#EA580C] dark:text-white",
		peerBubbleClass: "bg-white text-[#291811] border border-[#F5D6C6] dark:bg-[#2A1E19] dark:text-[#FFF1E8] dark:border-[#4A3229]",
		headerAccentClass: "border-b-[#FDBA74]/60 dark:border-b-[#9A3412]/50",
		ownQuoteClass: "bg-black/15 border-white/65 text-white/95",
		peerQuoteClass: "bg-[#FEF0E6] border-[#C2410C] text-[#5C2D1B] dark:bg-[#1F1511] dark:text-[#FED7AA]"
	},
	minimal: {
		id: "minimal",
		label: "Minimal",
		description: "High-clarity monochrome graphite and paper restraint.",
		swatchSurface: "#FAFAFA",
		swatchBubble: "#18181B",
		threadSurfaceClass: "bg-[#FAFAFA] dark:bg-[#121214]",
		ownBubbleClass: "bg-[#18181B] text-white dark:bg-[#F4F4F5] dark:text-[#111113]",
		peerBubbleClass: "bg-white text-[#18181B] border border-[#E4E4E7] dark:bg-[#222226] dark:text-[#F4F4F5] dark:border-[#34343A]",
		headerAccentClass: "border-b-hairline",
		ownQuoteClass: "bg-white/15 border-white/60 text-white/95 dark:bg-black/10 dark:border-black/50 dark:text-[#18181B]",
		peerQuoteClass: "bg-[#F4F4F5] border-[#52525B] text-[#3F3F46] dark:bg-[#18181B] dark:text-[#D4D4D8]"
	}
};
var CONVERSATION_THEME_LIST = VALID_CONVERSATION_THEMES.map((id) => CONVERSATION_THEMES[id]);
new Set(VALID_MESSAGE_REACTIONS);
new Set(VALID_CONVERSATION_THEMES);
/**
* Evaluates whether a user is allowed to edit a specific message.
* Only own non-deleted text messages within MESSAGE_EDIT_WINDOW_MS (15m) can be edited.
*/
function evaluateMessageEditEligibility(input) {
	if (!input.senderId || input.senderId !== input.actorUserId) return {
		allowed: false,
		code: "FORBIDDEN_EDIT",
		error: "You can only edit your own messages."
	};
	if (input.messageType !== "text") return {
		allowed: false,
		code: "MESSAGE_NOT_EDITABLE",
		error: "Only text messages can be edited."
	};
	if (input.deletedForEveryoneAt) return {
		allowed: false,
		code: "MESSAGE_DELETED",
		error: "Deleted messages cannot be edited."
	};
	const createdMs = input.createdAt instanceof Date ? input.createdAt.getTime() : new Date(input.createdAt).getTime();
	const nowMs = (input.now ?? /* @__PURE__ */ new Date()).getTime();
	if (Number.isNaN(createdMs) || nowMs - createdMs > 9e5) return {
		allowed: false,
		code: "EDIT_WINDOW_EXPIRED",
		error: "Messages can only be edited within 15 minutes of sending."
	};
	return { allowed: true };
}
export { VALID_MESSAGE_REACTIONS as a, TYPING_INDICATOR_TTL_MS as i, CONVERSATION_THEME_LIST as n, evaluateMessageEditEligibility as o, MAX_MESSAGE_LENGTH as r, CONVERSATION_THEMES as t };

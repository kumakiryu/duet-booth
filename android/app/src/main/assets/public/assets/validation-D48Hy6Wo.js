// src/lib/validation.ts
/**
* Shared pure validation, 18+ age verification, username rules, and data sanitization.
* Used on both server (authoritative enforcement) and client (instant UX feedback).
*/
var RESERVED_USERNAMES = /* @__PURE__ */ new Set([
	"admin",
	"administrator",
	"api",
	"auth",
	"booth",
	"connections",
	"discover",
	"duetbooth",
	"gallery",
	"help",
	"home",
	"login",
	"me",
	"mod",
	"moderator",
	"onboarding",
	"privacy",
	"profile",
	"register",
	"safety",
	"session",
	"settings",
	"studio",
	"support",
	"system"
]);
var VALID_BOOTH_MODES = [
	"classic_two_panel",
	"vertical_split",
	"horizontal_split",
	"four_frame_strip",
	"polaroid",
	"collage",
	"minimalist_studio",
	"custom_creative"
];
var VALID_CONNECTION_INTENTS = [
	"creative_hangout",
	"make_friends",
	"photo_buddies",
	"shared_hobbies"
];
var VALID_AVAILABILITY_STATUSES = [
	"online",
	"in_booth",
	"away",
	"offline"
];
var VALID_PROFILE_VISIBILITIES = [
	"eligible_discovery",
	"connections_only",
	"hidden"
];
var DEFAULT_PROFILE_VISIBILITY = "eligible_discovery";
function resolveDefaultProfileVisibility(raw) {
	if (typeof raw === "string" && VALID_PROFILE_VISIBILITIES.includes(raw)) return raw;
	return DEFAULT_PROFILE_VISIBILITY;
}
var ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
/**
* Authoritative 18+ age evaluation using calendar dates in UTC to avoid timezone drift.
*/
function evaluateAgeEligibility(rawDob, referenceDate = /* @__PURE__ */ new Date()) {
	if (typeof rawDob !== "string") return {
		valid: false,
		eligible18Plus: false,
		ageYears: null,
		normalizedDob: null,
		error: "Date of birth must be provided as YYYY-MM-DD."
	};
	const trimmed = rawDob.trim();
	const match = ISO_DATE_RE.exec(trimmed);
	if (!match) return {
		valid: false,
		eligible18Plus: false,
		ageYears: null,
		normalizedDob: null,
		error: "Enter a valid date of birth in YYYY-MM-DD format."
	};
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const parsed = new Date(Date.UTC(year, month - 1, day));
	if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return {
		valid: false,
		eligible18Plus: false,
		ageYears: null,
		normalizedDob: null,
		error: "That calendar date does not exist."
	};
	const refYear = referenceDate.getUTCFullYear();
	const refMonth = referenceDate.getUTCMonth() + 1;
	const refDay = referenceDate.getUTCDate();
	if (year > refYear || year === refYear && month > refMonth || year === refYear && month === refMonth && day > refDay) return {
		valid: false,
		eligible18Plus: false,
		ageYears: null,
		normalizedDob: null,
		error: "Date of birth cannot be in the future."
	};
	let age = refYear - year;
	if (refMonth < month || refMonth === month && refDay < day) age -= 1;
	if (age > 120) return {
		valid: false,
		eligible18Plus: false,
		ageYears: null,
		normalizedDob: null,
		error: "Enter a valid date of birth."
	};
	return {
		valid: true,
		eligible18Plus: age >= 18,
		ageYears: age,
		normalizedDob: trimmed,
		error: age < 18 ? "This account does not meet the age eligibility requirement." : void 0
	};
}
var USERNAME_RE = /^[a-z0-9_]{3,24}$/;
function validateUsername(raw) {
	if (typeof raw !== "string") return {
		valid: false,
		normalized: "",
		error: "Username is required."
	};
	const normalized = raw.trim().toLowerCase().replace(/^@+/, "");
	if (normalized.length < 3 || normalized.length > 24) return {
		valid: false,
		normalized,
		error: "Username must be between 3 and 24 characters."
	};
	if (!USERNAME_RE.test(normalized)) return {
		valid: false,
		normalized,
		error: "Use only lowercase letters, numbers, and underscores."
	};
	if (normalized.startsWith("_") || normalized.endsWith("_") || normalized.includes("__")) return {
		valid: false,
		normalized,
		error: "Username cannot start, end, or repeat underscores."
	};
	if (RESERVED_USERNAMES.has(normalized)) return {
		valid: false,
		normalized,
		error: "This username is reserved. Please choose another."
	};
	return {
		valid: true,
		normalized
	};
}
function validateDisplayName(raw) {
	if (typeof raw !== "string") return {
		valid: false,
		value: "",
		error: "Display name is required."
	};
	const value = raw.trim().replace(/\s+/g, " ");
	if (value.length < 1 || value.length > 50) return {
		valid: false,
		value,
		error: "Display name must be 1 to 50 characters."
	};
	return {
		valid: true,
		value
	};
}
function validateBio(raw) {
	if (raw === void 0 || raw === null) return {
		valid: true,
		value: ""
	};
	if (typeof raw !== "string") return {
		valid: false,
		value: "",
		error: "Bio must be text."
	};
	const value = raw.trim();
	if (value.length > 280) return {
		valid: false,
		value,
		error: "Bio must be 280 characters or fewer."
	};
	return {
		valid: true,
		value
	};
}
function validateAvatarUrl(raw) {
	if (raw === void 0 || raw === null || raw === "") return {
		valid: true,
		value: null
	};
	if (typeof raw !== "string") return {
		valid: false,
		value: null,
		error: "Profile picture URL must be a string."
	};
	const trimmed = raw.trim();
	if (trimmed.length > 500) return {
		valid: false,
		value: null,
		error: "Profile picture URL is too long."
	};
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "https:") return {
			valid: false,
			value: null,
			error: "Profile picture URL must use https://."
		};
		return {
			valid: true,
			value: parsed.toString()
		};
	} catch {
		return {
			valid: false,
			value: null,
			error: "Enter a valid https:// image URL."
		};
	}
}
export { evaluateAgeEligibility as a, validateBio as c, VALID_CONNECTION_INTENTS as i, validateDisplayName as l, VALID_AVAILABILITY_STATUSES as n, resolveDefaultProfileVisibility as o, VALID_BOOTH_MODES as r, validateAvatarUrl as s, DEFAULT_PROFILE_VISIBILITY as t, validateUsername as u };

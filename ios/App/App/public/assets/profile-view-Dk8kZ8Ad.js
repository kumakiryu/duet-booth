// src/lib/profile-view.ts
function buildUserProfilePath(username) {
	const cleaned = username.trim().toLowerCase().replace(/^@+/, "");
	return `/u/${encodeURIComponent(cleaned)}`;
}
function getProfileInitials(displayName, fallback = "DB") {
	const cleaned = displayName.trim();
	if (!cleaned) return fallback;
	return cleaned.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || fallback;
}
var HIGHLIGHTS_COLLECTION_NAME = "Highlights";
function isHighlightPhoto(photo) {
	return (photo.collectionName ?? "").trim().toLowerCase() === HIGHLIGHTS_COLLECTION_NAME.toLowerCase();
}
function formatHighlightLabel(title, fallback = "Highlight") {
	const cleaned = (title ?? "").trim().replace(/\s+/g, " ");
	if (!cleaned) return fallback;
	return cleaned.length > 20 ? `${cleaned.slice(0, 19).trimEnd()}…` : cleaned;
}
function selectOwnHighlightPhotos(ownedPhotos, maxCount = 12) {
	return ownedPhotos.filter((photo) => isHighlightPhoto(photo)).slice(0, Math.max(0, maxCount)).map((photo) => ({
		photoId: photo.id,
		assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
		title: photo.title,
		caption: photo.caption,
		layoutId: photo.layoutId,
		captureMode: photo.captureMode,
		isFavorite: photo.isFavorite,
		createdAt: photo.createdAt,
		moderationStatus: photo.moderationStatus
	}));
}
function formatProfileStatCount(value) {
	if (!Number.isFinite(value) || value < 0) return "0";
	const rounded = Math.floor(value);
	if (rounded >= 1e4) return `${(rounded / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
	return rounded.toLocaleString();
}
/**
* Selects only photos that are actively shared between the signed-in viewer
* and `otherUserId` (either shared by them to the viewer, or actively shared
* by the viewer to them). Never includes private unshared photos or
* pending/declined/revoked shares.
*/
function selectSharedPhotosBetweenUsers(params) {
	const { otherUserId, sharedWithMe, ownedPhotos, outgoingShares } = params;
	const byPhotoId = /* @__PURE__ */ new Map();
	for (const item of sharedWithMe) {
		if (item.status !== "active") continue;
		if (!(item.owner.userId === otherUserId || item.coParticipant?.userId === otherUserId)) continue;
		byPhotoId.set(item.photo.id, {
			photoId: item.photo.id,
			assetId: item.photo.thumbnailAssetId || item.photo.primaryAsset.id,
			title: item.photo.title,
			caption: item.photo.caption,
			layoutId: item.photo.layoutId,
			captureMode: item.photo.captureMode,
			isFavorite: false,
			createdAt: item.sharedAt || item.photo.createdAt,
			sharedDirection: "received"
		});
	}
	const ownedById = /* @__PURE__ */ new Map();
	for (const photo of ownedPhotos) ownedById.set(photo.id, photo);
	for (const share of outgoingShares) {
		if (share.status !== "active") continue;
		if (share.recipient.userId !== otherUserId) continue;
		if (byPhotoId.has(share.photoId)) continue;
		const owned = ownedById.get(share.photoId);
		if (!owned) continue;
		byPhotoId.set(owned.id, {
			photoId: owned.id,
			assetId: owned.thumbnailAssetId || owned.primaryAsset.id,
			title: owned.title,
			caption: owned.caption,
			layoutId: owned.layoutId,
			captureMode: owned.captureMode,
			isFavorite: owned.isFavorite,
			createdAt: share.sharedAt || owned.createdAt,
			sharedDirection: "sent",
			moderationStatus: owned.moderationStatus
		});
	}
	return Array.from(byPhotoId.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
export { getProfileInitials as a, selectSharedPhotosBetweenUsers as c, formatProfileStatCount as i, buildUserProfilePath as n, isHighlightPhoto as o, formatHighlightLabel as r, selectOwnHighlightPhotos as s, HIGHLIGHTS_COLLECTION_NAME as t };

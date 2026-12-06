import { b as initializeApp, d as initializeAuth, i as browserSessionPersistence, l as inMemoryPersistence, n as browserLocalPersistence, r as browserPopupRedirectResolver, s as getAuth, t as GoogleAuthProvider, u as indexedDBLocalPersistence, y as getApps } from "./vendor-firebase-DizeW23y.js";
import { i as resolveFirebaseAuthDomain } from "./runtime-config-CkkcPJBG.js";
var firebase_applet_config_default = {
	projectId: "oval-graph-w40px",
	appId: "1:286613490797:web:0a1c508ea2b6180a8a0364",
	apiKey: "AIzaSyDuP2XMiIC8DtYgFOEIdHS8YAsJJVOHrCA",
	authDomain: "oval-graph-w40px.firebaseapp.com",
	storageBucket: "oval-graph-w40px.firebasestorage.app",
	messagingSenderId: "286613490797",
	measurementId: "",
	oAuthClientId: "286613490797-2561sburhs1stp6c33pd765mqrh23g69.apps.googleusercontent.com",
	recaptchaSiteKey: ""
};
// src/lib/firebase.ts
var effectiveAuthDomain = resolveFirebaseAuthDomain(firebase_applet_config_default.authDomain);
var isSameOriginAuthDomain = typeof window !== "undefined" && Boolean(window.location?.host) && effectiveAuthDomain.toLowerCase() === window.location.host.toLowerCase();
var isEmbeddedIframe = (() => {
	if (typeof window === "undefined") return false;
	try {
		return window.self !== window.top;
	} catch {
		return true;
	}
})();
var app = getApps().length ? getApps()[0] : initializeApp({
	...firebase_applet_config_default,
	authDomain: effectiveAuthDomain
});
function createResilientAuth() {
	try {
		return initializeAuth(app, {
			persistence: isEmbeddedIframe ? [
				browserLocalPersistence,
				browserSessionPersistence,
				inMemoryPersistence
			] : [
				indexedDBLocalPersistence,
				browserLocalPersistence,
				browserSessionPersistence,
				inMemoryPersistence
			],
			popupRedirectResolver: browserPopupRedirectResolver
		});
	} catch {
		return getAuth(app);
	}
}
var auth = createResilientAuth();
var googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: "select_account" });
/**
* Translates Firebase Auth error codes into clear, actionable studio messages
* without exposing raw internal stack traces.
*/
function formatFirebaseAuthError(error) {
	switch (error?.code ?? "") {
		case "auth/popup-closed-by-user": return "Sign-in popup was closed before finishing. Try again when ready.";
		case "auth/cancelled-popup-request": return "Another sign-in window is already open. Finish that prompt or try again.";
		case "auth/popup-blocked": return "Your browser blocked the Google sign-in window. Allow popups in Chrome/Safari or sign in with Email & Password.";
		case "auth/redirect-cancelled-by-user": return "Google sign-in was canceled before finishing. Try again when ready.";
		case "auth/missing-initial-state": return "Your browser cleared temporary sign-in storage. Retry in a standard Chrome or Safari tab (outside Incognito or in-app browsers).";
		case "auth/operation-not-supported-in-this-environment": return "This browser environment restricts sign-in windows. Open DuetBooth directly in Chrome or Safari and try again.";
		case "auth/invalid-credential":
		case "auth/wrong-password":
		case "auth/user-not-found": return "Email or password is incorrect. Check your credentials or reset your password.";
		case "auth/email-already-in-use": return "An account with this email already exists. Try signing in instead.";
		case "auth/weak-password": return "Choose a stronger password (at least 8 characters with letters and numbers).";
		case "auth/invalid-email": return "Enter a valid email address.";
		case "auth/too-many-requests": return "Too many attempts. Wait a few minutes before trying again.";
		case "auth/operation-not-allowed": return "Email/Password sign-in is not yet enabled in the Firebase Console for this project. Enable Email/Password in Firebase Auth settings, or sign in with Google.";
		case "auth/unauthorized-domain": return `Google Sign-In is blocked because "${typeof window !== "undefined" && window.location?.hostname ? window.location.hostname : "this domain"}" is not in Firebase Authentication → Settings → Authorized domains for project "${firebase_applet_config_default.projectId}". Add this domain in the Firebase Console and retry.`;
		case "auth/expired-action-code": return "This password reset link has expired. Request a fresh link from the sign-in screen.";
		case "auth/invalid-action-code": return "This password reset link is invalid or has already been used. Request a fresh link to continue.";
		case "auth/network-request-failed": return "Network error while reaching authentication servers. Check your connection and retry.";
		default: return error instanceof Error && error.message ? error.message : "Unable to complete authentication right now. Please try again.";
	}
}
export { isSameOriginAuthDomain as i, formatFirebaseAuthError as n, googleAuthProvider as r, auth as t };

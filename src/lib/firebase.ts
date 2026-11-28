import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { getToken, initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from "firebase/app-check";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

// Firebase web config is publishable (not a secret); access is enforced by Firebase Security Rules.
export const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env["VITE_FIREBASE_API_KEY"],
  authDomain: import.meta.env["VITE_FIREBASE_AUTH_DOMAIN"],
  projectId: import.meta.env["VITE_FIREBASE_PROJECT_ID"],
  storageBucket: import.meta.env["VITE_FIREBASE_STORAGE_BUCKET"],
  messagingSenderId: import.meta.env["VITE_FIREBASE_MESSAGING_SENDER_ID"],
  appId: import.meta.env["VITE_FIREBASE_APP_ID"],
};

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

/** Lazily initialize once. Call from effects/handlers (browser), never at module scope. */
export function getFirebaseApp(): FirebaseApp {
  if (typeof window === "undefined") throw new Error("Firebase services must be initialized in the browser.");
  if (!isFirebaseConfigured()) throw new Error("Firebase environment variables are missing.");
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  initAppCheck(app);
  return app;
}
let appCheck: AppCheck | undefined;
/** App Check (reCAPTCHA Enterprise) is required when enforcement is enabled for Firebase AI Logic. Site keys are public. */
function initAppCheck(app: FirebaseApp) {
  if (appCheck) return;
  const siteKey = import.meta.env["VITE_RECAPTCHA_ENTERPRISE_SITE_KEY"]?.trim();
  if (!siteKey) throw new Error("App Check requires VITE_RECAPTCHA_ENTERPRISE_SITE_KEY. Firebase services were not started.");
  try {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (cause) {
    throw new Error("App Check initialization failed. Firebase services were not started.", { cause });
  }
}

/** Browser-only diagnostic. Returns verification metadata, never the token itself. */
export async function verifyFirebaseAppCheck() {
  getFirebaseApp();
  if (!appCheck) throw new Error("App Check is not initialized.");
  try {
    const result = await getToken(appCheck, true);
    if (!result.token) throw new Error("No App Check token was returned.");
    return { verified: true as const };
  } catch (cause) {
    throw new Error("App Check token verification failed. Check the site's allowed domains, Firebase App Check registration, and browser connectivity.", { cause });
  }
}
export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}
export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp());
}
// AI Logic uses this same initialized app through getFirebaseApp().

import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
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
  if (!isFirebaseConfigured()) throw new Error("Firebase environment variables are missing.");
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}
export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}
export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp());
}
// Firebase AI Logic (hybrid inference) will be added via "firebase/ai" using getFirebaseApp();
// it routes through Firebase, so no Gemini API key is ever used in this app.

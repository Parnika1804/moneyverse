import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const REQUIRED_KEYS = [
  ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
  ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
  ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
  ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
];

export const missingFirebaseEnvVars = REQUIRED_KEYS.filter(
  ([, value]) => !value || String(value).trim() === '' || String(value).startsWith('your-'),
).map(([key]) => key);

// Development-only design preview: a stand-in signed-in student, paired with a
// server started with MONEYVERSE_PREVIEW=1. Never active in production builds.
export const isPreviewMode = import.meta.env.DEV && import.meta.env.VITE_MONEYVERSE_PREVIEW === '1';

export const previewUser = isPreviewMode
  ? {
      uid: 'preview-student',
      email: 'aarav@example.com',
      displayName: 'Aarav Mehta',
      getIdToken: async () => 'moneyverse-preview',
    }
  : null;

export const isFirebaseConfigured = !isPreviewMode && missingFirebaseEnvVars.length === 0;

let firebaseApp = null;
let auth = null;

if (isFirebaseConfigured) {
  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
}

export { firebaseApp, auth };

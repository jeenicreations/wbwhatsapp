import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const forceDemo = import.meta.env.VITE_FORCE_DEMO_MODE === 'true';
const hasValidConfig =
  !forceDemo &&
  Boolean(firebaseConfig.apiKey) &&
  firebaseConfig.apiKey !== 'your_firebase_api_key' &&
  Boolean(firebaseConfig.projectId) &&
  firebaseConfig.projectId !== 'your_project_id';

export const isFirebaseConfigured = hasValidConfig;

let app = null;
let auth = null;
let db = null;
let storage = null;
let functions = null;
let analytics = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  functions = getFunctions(app, 'asia-south1');
  if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
    isAnalyticsSupported()
      .then((yes) => {
        if (yes) analytics = getAnalytics(app);
      })
      .catch(() => {});
  }
}

export { app, auth, db, storage, functions, analytics };

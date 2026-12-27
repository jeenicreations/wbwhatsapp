import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';

// Public Firebase Web App config (protected by Firestore Security Rules)
// Env vars override these defaults whenever set in Vercel or local .env.
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyDZeJUibOX7PjhSXSfz8DUKrKa7Q_H2G1M',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'whatsapp-2f0b2.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'whatsapp-2f0b2',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'whatsapp-2f0b2.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '327335901025',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:327335901025:web:91b923c9dec76906db3720',
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-NLXPFX5MD0',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app = null;
let auth = null;
let db = null;
let storage = null;
let functions = null;
let analytics = null;

if (isFirebaseConfigured) {
  try {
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
  } catch (err) {
    console.error('Firebase initialization failed:', err);
  }
}

export { app, auth, db, storage, functions, analytics };

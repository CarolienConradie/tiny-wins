import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAuth, getAuth, browserLocalPersistence, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isFirebaseConfigured } from './demoMode';

// isFirebaseConfigured() guards this block, so these fall back to '' rather
// than assert with `!` — same runtime shape, no non-null-assertion lint hit.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// When Firebase env vars are unset we run in demo mode. Do not call
// initializeApp with undefined values — it throws synchronously and crashes
// the JS bundle before React can mount. Export unusable stubs instead; every
// service that touches Firebase is either gated on isFirebaseConfigured() or
// its call sites already .catch() network errors, so the stubs are never
// actually invoked.
const stub = new Proxy({} as any, {
  get() {
    throw new Error('Firebase is not configured — running in demo mode');
  },
});

let app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

if (isFirebaseConfigured()) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

  // initializeAuth must only run once. Fast Refresh re-evaluates this module,
  // so we catch the "already-initialized" error and fall back to getAuth().
  const getOrInitAuth = (): Auth => {
    if (Platform.OS === 'web') {
      try {
        return initializeAuth(app as FirebaseApp, { persistence: browserLocalPersistence });
      } catch (e: any) {
        if (e?.code === 'auth/already-initialized') return getAuth(app as FirebaseApp);
        throw e;
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { getReactNativePersistence } = require('@firebase/auth') as {
      getReactNativePersistence: (storage: typeof AsyncStorage) => unknown;
    };
    try {
      return initializeAuth(app as FirebaseApp, {
        persistence: getReactNativePersistence(AsyncStorage) as any,
      });
    } catch (e: any) {
      if (e?.code === 'auth/already-initialized') return getAuth(app as FirebaseApp);
      throw e;
    }
  };

  _auth = getOrInitAuth();
  _db = getFirestore(app);
}

export const auth: Auth = _auth ?? (stub as Auth);
export const db: Firestore = _db ?? (stub as Firestore);
export default app;

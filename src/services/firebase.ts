import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAuth, getAuth, browserLocalPersistence, Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore, Firestore } from 'firebase/firestore';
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

const isWeb = Platform.OS === 'web';

let app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

// initializeAuth must only run once. Fast Refresh re-evaluates this module,
// so we catch the "already-initialized" error and fall back to getAuth().
const getOrInitAuth = (instance: FirebaseApp): Auth => {
  if (isWeb) {
    try {
      return initializeAuth(instance, { persistence: browserLocalPersistence });
    } catch (e: any) {
      if (e?.code === 'auth/already-initialized') return getAuth(instance);
      throw e;
    }
  }

  // `getReactNativePersistence` only exists on the SDK's react-native build,
  // which Metro picks via the "react-native" condition on @firebase/auth. The
  // umbrella `firebase/auth` entry is `export * from '@firebase/auth'`, so this
  // is the same module instance the static imports above resolve to — not a
  // second copy of the auth SDK.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { getReactNativePersistence } = require('@firebase/auth') as {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => unknown;
  };

  try {
    // Without a persistence layer the session lives in memory only and is gone
    // on every cold start. If the SDK ever drops this export, fall through to
    // an in-memory auth rather than taking the whole bundle down with us.
    if (!getReactNativePersistence) return initializeAuth(instance);
    return initializeAuth(instance, {
      persistence: getReactNativePersistence(AsyncStorage) as any,
    });
  } catch (e: any) {
    if (e?.code === 'auth/already-initialized') return getAuth(instance);
    throw e;
  }
};

/**
 * Firestore's default transport is WebChannel, which depends on browser
 * streaming semantics that React Native's networking stack does not provide.
 * On a device the stream opens and then never delivers — every getDoc/setDoc
 * promise hangs forever instead of rejecting. That is invisible on web and
 * fatal on a phone: sign-in resolved, then `getUserProfile` never settled, so
 * `setLoading(false)` never ran and the app sat on the spinner; sign-up hung
 * on the profile write with the button stuck mid-spin.
 *
 * Forcing long polling on native swaps that stream for ordinary HTTP requests,
 * which RN handles fine. Web keeps WebChannel — it is faster there and works.
 */
const getOrInitDb = (instance: FirebaseApp): Firestore => {
  if (isWeb) return getFirestore(instance);
  try {
    return initializeFirestore(instance, { experimentalForceLongPolling: true });
  } catch {
    // Already started (Fast Refresh re-evaluated this module) — the existing
    // instance already carries the settings from the first call.
    return getFirestore(instance);
  }
};

if (isFirebaseConfigured()) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  _auth = getOrInitAuth(app);
  _db = getOrInitDb(app);
}

export const auth: Auth = _auth ?? (stub as Auth);
export const db: Firestore = _db ?? (stub as Firestore);
export default app;

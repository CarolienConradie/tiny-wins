import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY!,
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID!,
  measurementId:     process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// initializeAuth must only run once. Fast Refresh re-evaluates this module,
// so we catch the "already-initialized" error and fall back to getAuth().
function getOrInitAuth() {
  // On web there is no React Native AsyncStorage persistence — use the
  // browser's localStorage-backed persistence instead.
  if (Platform.OS === 'web') {
    try {
      return initializeAuth(app, { persistence: browserLocalPersistence });
    } catch (e: any) {
      if (e?.code === 'auth/already-initialized') return getAuth(app);
      throw e;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { getReactNativePersistence } = require('@firebase/auth') as {
    getReactNativePersistence: (storage: typeof AsyncStorage) => unknown;
  };
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage) as any,
    });
  } catch (e: any) {
    if (e?.code === 'auth/already-initialized') return getAuth(app);
    throw e;
  }
}

export const auth = getOrInitAuth();
export const db   = getFirestore(app);
export default app;

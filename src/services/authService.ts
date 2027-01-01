import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  deleteUser,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, Category } from '../types';
import { deleteAllUserData } from './dataExportService';
import { savePreferences } from './preferencesService';
import {
  isFirebaseConfigured,
  isDemoCredentials,
  signInAsDemo,
  DEMO_UID,
  DEMO_PROFILE,
} from './demoMode';
import { useAppStore } from '../store/useAppStore';
import { captureError } from './errorReporting';
import { assertWritable } from './publicDemo';

export const signUp = async (
  email: string,
  password: string,
  displayName: string,
): Promise<User | null> => {
  assertWritable('signUp');
  // Demo mode — signing up with the demo email is treated as demo login.
  if (!isFirebaseConfigured() || isDemoCredentials(email, password)) {
    signInAsDemo();
    return null;
  }

  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName });

  // Deliberately omit `email` — it already lives on the Firebase Auth user
  // and doesn't belong in the Firestore doc, which any signed-in user can
  // read. See [[tinywins-firestore-rules-findings]].
  const profile: Omit<UserProfile, 'email'> = {
    uid: credential.user.uid,
    displayName,
    preferredCategories: [],
    createdAt: new Date().toISOString(),
    totalCompleted: 0,
    totalPoints: 0,
  };

  // The account now exists in Firebase Auth, so this write must not be able to
  // fail the sign-up: throwing here surfaced "Sign up failed" for an account
  // that had in fact been created, and every retry then hit
  // "email-already-in-use" with no way forward. The auth listener backfills a
  // minimal profile when the doc is missing, so a failed write degrades to a
  // blank profile rather than a dead end.
  try {
    await setDoc(doc(db, 'users', credential.user.uid), profile);
  } catch (e) {
    captureError(e, { stage: 'signUp:writeProfile', uid: credential.user.uid });
  }
  return credential.user;
};

export const signIn = async (email: string, password: string): Promise<User | null> => {
  assertWritable('signIn');
  // Demo mode — either Firebase isn't wired up or the user typed the demo creds.
  if (!isFirebaseConfigured()) {
    if (isDemoCredentials(email, password)) {
      signInAsDemo();
      return null;
    }
    throw new Error(
      "Firebase isn't configured. Sign in as demo@example.com / password to try the demo.",
    );
  }
  if (isDemoCredentials(email, password)) {
    signInAsDemo();
    return null;
  }

  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
};

export const signOut = async (): Promise<void> => {
  assertWritable('signOut');
  const currentUid = useAppStore.getState().user?.uid;
  if (currentUid === DEMO_UID || !isFirebaseConfigured()) {
    useAppStore.getState().signOut();
    return;
  }
  await firebaseSignOut(auth);
};

/** Firebase only deletes an account that signed in within about five minutes. */
const RECENT_SIGN_IN_MS = 4 * 60 * 1000;

export class RecentSignInRequiredError extends Error {}

/**
 * Deletes the user's data and then the account itself. Checks the sign-in age
 * first, because finding out afterwards would leave an account with no data.
 */
export const deleteAccount = async (uid: string): Promise<void> => {
  assertWritable('deleteAccount');
  if (uid !== DEMO_UID && isFirebaseConfigured()) {
    const account = auth.currentUser;
    const signedInAt = Date.parse(account?.metadata.lastSignInTime ?? '');
    if (!account || !(Date.now() - signedInAt < RECENT_SIGN_IN_MS)) {
      throw new RecentSignInRequiredError('Sign in again before deleting the account.');
    }
    await deleteAllUserData(uid);
    await deleteUser(account);
  }
  useAppStore.getState().signOut();
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  if (uid === DEMO_UID) return DEMO_PROFILE;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
};

export const updateUserPreferences = async (uid: string, categories: Category[]): Promise<void> => {
  assertWritable('updateUserPreferences');
  if (uid === DEMO_UID || !isFirebaseConfigured()) return;
  // Write to both users doc (for quick reads) and preferences doc (for engine)
  await Promise.all([
    setDoc(doc(db, 'users', uid), { preferredCategories: categories }, { merge: true }),
    savePreferences(uid, categories),
  ]);
};

export const subscribeToAuthState = (callback: (user: User | null) => void) => {
  // No Firebase — the persisted authStore is the source of truth. Return a no-op
  // unsubscribe so useAuthListener's cleanup path still works.
  if (!isFirebaseConfigured()) return () => {};
  return onAuthStateChanged(auth, callback);
};

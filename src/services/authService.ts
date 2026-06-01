import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, Category } from '../types';
import { savePreferences } from './preferencesService';

export const signUp = async (
  email: string,
  password: string,
  displayName: string
): Promise<User> => {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName });

  const profile: UserProfile = {
    uid: credential.user.uid,
    email,
    displayName,
    preferredCategories: [],
    createdAt: new Date().toISOString(),
    totalCompleted: 0,
    totalPoints: 0,
  };

  await setDoc(doc(db, 'users', credential.user.uid), profile);
  return credential.user;
};

export const signIn = async (email: string, password: string): Promise<User> => {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
};

export const signOut = async (): Promise<void> => {
  await firebaseSignOut(auth);
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
};

export const updateUserPreferences = async (
  uid: string,
  categories: Category[]
): Promise<void> => {
  // Write to both users doc (for quick reads) and preferences doc (for engine)
  await Promise.all([
    setDoc(doc(db, 'users', uid), { preferredCategories: categories }, { merge: true }),
    savePreferences(uid, categories),
  ]);
};

export const subscribeToAuthState = (
  callback: (user: User | null) => void
) => onAuthStateChanged(auth, callback);

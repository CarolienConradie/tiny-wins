import { doc, getDoc, setDoc } from 'firebase/firestore';
import { assertWritable } from './publicDemo';
import { db } from './firebase';
import { categoryRecord } from '../constants/categories';
import { Category, UserPreferences } from '../types';
import { isDemoUid, isFirebaseConfigured, DEMO_PROFILE } from './demoMode';

const buildPrefs = (uid: string, categories: Category[]): UserPreferences => {
  const weights = categoryRecord(1);
  categories.forEach((c) => {
    weights[c] = 3;
  });
  return {
    uid,
    preferredCategories: categories,
    categoryWeights: weights,
    updatedAt: new Date().toISOString(),
  };
};

export const getPreferences = async (uid: string): Promise<UserPreferences | null> => {
  if (isDemoUid(uid)) return buildPrefs(uid, DEMO_PROFILE.preferredCategories);
  if (!isFirebaseConfigured()) return null;
  const snap = await getDoc(doc(db, 'preferences', uid));
  return snap.exists() ? (snap.data() as UserPreferences) : null;
};

export const savePreferences = async (
  uid: string,
  preferredCategories: Category[],
): Promise<UserPreferences> => {
  assertWritable('savePreferences');
  const prefs = buildPrefs(uid, preferredCategories);
  if (isDemoUid(uid) || !isFirebaseConfigured()) return prefs;
  await setDoc(doc(db, 'preferences', uid), prefs);
  return prefs;
};

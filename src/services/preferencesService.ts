import { doc, getDoc, setDoc } from 'firebase/firestore';
import { assertWritable } from './publicDemo';
import { db } from './firebase';
import { Category, UserPreferences } from '../types';
import { isDemoUid, isFirebaseConfigured, DEMO_PROFILE } from './demoMode';

const ALL_CATEGORIES: Category[] = [
  'health',
  'social',
  'mindfulness',
  'productivity',
  'environment',
];

const defaultWeights = (): Record<Category, number> =>
  Object.fromEntries(ALL_CATEGORIES.map((c) => [c, 1])) as Record<Category, number>;

const buildPrefs = (uid: string, categories: Category[]): UserPreferences => {
  const weights = defaultWeights();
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

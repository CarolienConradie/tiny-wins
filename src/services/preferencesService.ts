import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { Category, UserPreferences } from '../types';

const ALL_CATEGORIES: Category[] = [
  'health', 'social', 'mindfulness', 'productivity', 'environment',
];

const defaultWeights = (): Record<Category, number> =>
  Object.fromEntries(ALL_CATEGORIES.map(c => [c, 1])) as Record<Category, number>;

export const getPreferences = async (uid: string): Promise<UserPreferences | null> => {
  const snap = await getDoc(doc(db, 'preferences', uid));
  return snap.exists() ? (snap.data() as UserPreferences) : null;
};

export const savePreferences = async (
  uid: string,
  preferredCategories: Category[]
): Promise<UserPreferences> => {
  const weights = defaultWeights();
  // Boost preferred categories to weight 3
  preferredCategories.forEach(c => { weights[c] = 3; });

  const prefs: UserPreferences = {
    uid,
    preferredCategories,
    categoryWeights: weights,
    updatedAt: new Date().toISOString(),
  };

  await setDoc(doc(db, 'preferences', uid), prefs);
  return prefs;
};

import { doc, getDoc, collection, getDocs, writeBatch, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoUid, isFirebaseConfigured } from './demoMode';
import { assertWritable } from './publicDemo';

interface ExportData {
  exportedAt: string;
  profile: Record<string, unknown> | null;
  completions: Record<string, unknown>[];
  streak: Record<string, unknown> | null;
  achievements: Record<string, unknown> | null;
  preferences: Record<string, unknown> | null;
}

export const exportUserData = async (uid: string): Promise<ExportData> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) {
    return {
      exportedAt: new Date().toISOString(),
      profile: null,
      completions: [],
      streak: null,
      achievements: null,
      preferences: null,
    };
  }

  const [profileSnap, streakSnap, achievementSnap, prefsSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDoc(doc(db, 'streaks', uid)),
    getDoc(doc(db, 'achievements', uid)),
    getDoc(doc(db, 'preferences', uid)),
  ]);

  const historySnap = await getDocs(
    query(collection(db, 'challengeHistory'), where('uid', '==', uid)),
  );
  const completions = historySnap.docs
    .filter((d) => (d.data() as any).uid === uid)
    .map((d) => ({ id: d.id, ...d.data() }));

  return {
    exportedAt: new Date().toISOString(),
    profile: profileSnap.exists() ? { id: profileSnap.id, ...profileSnap.data() } : null,
    completions,
    streak: streakSnap.exists() ? { id: streakSnap.id, ...streakSnap.data() } : null,
    achievements: achievementSnap.exists()
      ? { id: achievementSnap.id, ...achievementSnap.data() }
      : null,
    preferences: prefsSnap.exists() ? { id: prefsSnap.id, ...prefsSnap.data() } : null,
  };
};

export const deleteAllUserData = async (uid: string): Promise<void> => {
  assertWritable('deleteAllUserData');
  if (isDemoUid(uid) || !isFirebaseConfigured()) return;

  const batch = writeBatch(db);

  const historySnap = await getDocs(
    query(collection(db, 'challengeHistory'), where('uid', '==', uid)),
  );
  historySnap.docs.filter((d) => (d.data() as any).uid === uid).forEach((d) => batch.delete(d.ref));

  const friendSnap = await getDocs(collection(db, 'users', uid, 'friends'));
  friendSnap.docs.forEach((d) => batch.delete(d.ref));

  batch.delete(doc(db, 'users', uid));
  batch.delete(doc(db, 'streaks', uid));
  batch.delete(doc(db, 'achievements', uid));
  batch.delete(doc(db, 'preferences', uid));

  await batch.commit();
};

export const shareExport = async (uid: string): Promise<string> => {
  const data = await exportUserData(uid);
  return JSON.stringify(data, null, 2);
};

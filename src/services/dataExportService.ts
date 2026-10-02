import { doc, getDoc, collection, getDocs, deleteDoc, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoUid, isFirebaseConfigured } from './demoMode';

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
  if (isDemoUid(uid) || !isFirebaseConfigured()) return;

  const collections = ['challengeHistory'];

  for (const col of collections) {
    // Must scope the query to the owner or the read is rejected outright —
    // challengeHistory reads are `uid == request.auth.uid` in the rules.
    const snap = await getDocs(query(collection(db, col), where('uid', '==', uid)));
    const toDelete = snap.docs.filter((d) => (d.data() as any).uid === uid);
    await Promise.all(toDelete.map((d) => deleteDoc(d.ref)));
  }

  const friendSnap = await getDocs(collection(db, 'users', uid, 'friends'));
  await Promise.all(friendSnap.docs.map((d) => deleteDoc(d.ref)));

  await Promise.all([
    deleteDoc(doc(db, 'users', uid)),
    deleteDoc(doc(db, 'streaks', uid)),
    deleteDoc(doc(db, 'achievements', uid)),
    deleteDoc(doc(db, 'preferences', uid)),
  ]);
};

export const shareExport = async (uid: string): Promise<string> => {
  const data = await exportUserData(uid);
  return JSON.stringify(data, null, 2);
};

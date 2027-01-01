import { doc, getDoc, collection, getDocs, writeBatch, query, where } from 'firebase/firestore';
import { useAppStore } from '../store/useAppStore';
import { todayStr } from '../utils/date';
import { shareTextFile } from '../utils/shareFile';
import { db } from './firebase';
import { isDemoUid, isFirebaseConfigured } from './demoMode';
import { assertWritable } from './publicDemo';

interface ExportData {
  exportedAt: string;
  profile: unknown;
  completions: unknown[];
  streak: unknown;
  achievements: unknown;
  preferences: unknown;
  friends: unknown[];
  coachMessages: unknown[];
}

const ownedDocs = (name: 'challengeHistory' | 'dailyChallenges', uid: string) =>
  getDocs(query(collection(db, name), where('uid', '==', uid)));
const friendDocs = (uid: string) => getDocs(collection(db, 'users', uid, 'friends'));
const coachDocs = (uid: string) => getDocs(collection(db, 'coachConversations', uid, 'messages'));

export const exportUserData = async (uid: string): Promise<ExportData> => {
  const exportedAt = new Date().toISOString();

  if (isDemoUid(uid) || !isFirebaseConfigured()) {
    const { profile, allCompletions, streak, messages } = useAppStore.getState();
    return {
      exportedAt,
      profile,
      completions: allCompletions,
      streak,
      achievements: null,
      preferences: null,
      friends: [],
      coachMessages: messages,
    };
  }

  const single = async (name: string) => {
    const snap = await getDoc(doc(db, name, uid));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  };
  const list = async (docs: ReturnType<typeof getDocs>) =>
    (await docs).docs.map((d) => ({ id: d.id, ...(d.data() as object) }));

  const [profile, streak, achievements, preferences, completions, friends, coachMessages] =
    await Promise.all([
      single('users'),
      single('streaks'),
      single('achievements'),
      single('preferences'),
      list(ownedDocs('challengeHistory', uid)),
      list(friendDocs(uid)),
      list(coachDocs(uid)),
    ]);

  return {
    exportedAt,
    profile,
    completions,
    streak,
    achievements,
    preferences,
    friends,
    coachMessages,
  };
};

/** Deletes everything stored for a user, including their entry in friends' lists. */
export const deleteAllUserData = async (uid: string): Promise<void> => {
  assertWritable('deleteAllUserData');
  if (isDemoUid(uid) || !isFirebaseConfigured()) return;

  const [profile, history, assignments, friends, coachMessages] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    ownedDocs('challengeHistory', uid),
    ownedDocs('dailyChallenges', uid),
    friendDocs(uid),
    coachDocs(uid),
  ]);

  // One batch: the rules only let history go together with the profile.
  const batch = writeBatch(db);
  for (const snap of [history, assignments, friends, coachMessages]) {
    snap.docs.forEach((d) => batch.delete(d.ref));
  }
  friends.docs.forEach((d) => batch.delete(doc(db, 'users', d.id, 'friends', uid)));

  const friendCode = profile.exists() ? profile.data().friendCode : undefined;
  if (friendCode) batch.delete(doc(db, 'friendCodes', friendCode));

  for (const name of ['users', 'streaks', 'achievements', 'preferences']) {
    batch.delete(doc(db, name, uid));
  }

  await batch.commit();
};

/** Gives the user a JSON copy of their data. */
export const shareExport = async (uid: string): Promise<void> => {
  const data = await exportUserData(uid);
  await shareTextFile(`tinywins-${todayStr()}.json`, JSON.stringify(data, null, 2));
};

import { doc, setDoc, deleteDoc, collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { CoachMessage } from '../types';
import { isDemoUid, isFirebaseConfigured } from './demoMode';
import { assertWritable } from './publicDemo';

const collectionPath = (uid: string) => `coachConversations/${uid}/messages`;

export const saveCoachMessage = async (uid: string, message: CoachMessage): Promise<void> => {
  assertWritable('saveCoachMessage');
  if (isDemoUid(uid) || !isFirebaseConfigured()) return;
  const ref = doc(db, collectionPath(uid), message.id);
  await setDoc(ref, message);
};

export const saveCoachMessages = async (uid: string, messages: CoachMessage[]): Promise<void> => {
  assertWritable('saveCoachMessages');
  if (isDemoUid(uid) || !isFirebaseConfigured()) return;
  await Promise.all(messages.map((m) => saveCoachMessage(uid, m)));
};

export const loadCoachConversation = async (uid: string): Promise<CoachMessage[]> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return [];
  const q = query(collection(db, collectionPath(uid)), orderBy('createdAt', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as CoachMessage);
};

export const clearCoachConversation = async (uid: string): Promise<void> => {
  assertWritable('clearCoachConversation');
  if (isDemoUid(uid) || !isFirebaseConfigured()) return;
  const q = query(collection(db, collectionPath(uid)));
  const snap = await getDocs(q);
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
};

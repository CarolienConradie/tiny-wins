import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  runTransaction,
} from 'firebase/firestore';
import { db } from '../services/firebase';
import { Friend } from '../types';
import { IFriendRepository } from './interfaces';
import { isDemoUid, isFirebaseConfigured } from '../services/demoMode';
import { assertWritable } from '../services/publicDemo';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

const randomCode = (): string => {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
};

export class FirestoreFriendRepository implements IFriendRepository {
  async getCode(uid: string): Promise<string | null> {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? ((snap.data() as any).friendCode ?? null) : null;
  }

  async saveCode(code: string, uid: string): Promise<string> {
    assertWritable('FirestoreFriendRepository.saveCode');
    const userRef = doc(db, 'users', uid);

    for (let attempt = 0; attempt < 5; attempt++) {
      const codeRef = doc(db, 'friendCodes', code);
      try {
        await runTransaction(db, async (transaction) => {
          const snap = await transaction.get(codeRef);
          if (snap.exists()) throw new Error('CODE_TAKEN');
          transaction.set(codeRef, { uid });
          transaction.set(userRef, { friendCode: code }, { merge: true });
        });
        return code;
      } catch (e: any) {
        if (e?.message !== 'CODE_TAKEN') throw e;
        code = randomCode();
      }
    }

    throw new Error('Could not generate unique friend code');
  }

  async addFriend(myUid: string, friendUid: string, displayName: string): Promise<void> {
    assertWritable('FirestoreFriendRepository.addFriend');
    const since = new Date().toISOString();
    await Promise.all([
      setDoc(doc(db, 'users', myUid, 'friends', friendUid), {
        uid: friendUid,
        displayName,
        since,
      } as Friend),
      setDoc(doc(db, 'users', friendUid, 'friends', myUid), {
        uid: myUid,
        displayName,
        since,
      } as Friend),
    ]);
  }

  async removeFriend(myUid: string, friendUid: string): Promise<void> {
    assertWritable('FirestoreFriendRepository.removeFriend');
    await Promise.all([
      deleteDoc(doc(db, 'users', myUid, 'friends', friendUid)),
      deleteDoc(doc(db, 'users', friendUid, 'friends', myUid)),
    ]);
  }

  async getFriends(uid: string): Promise<Friend[]> {
    const snap = await getDocs(collection(db, 'users', uid, 'friends'));
    return snap.docs.map((d) => d.data() as Friend);
  }

  async resolveCode(code: string): Promise<string | null> {
    const snap = await getDoc(doc(db, 'friendCodes', code));
    return snap.exists() ? (snap.data() as { uid: string }).uid : null;
  }
}

export class DemoFriendRepository implements IFriendRepository {
  async getCode(): Promise<string | null> {
    return 'DEM042';
  }
  async saveCode(): Promise<string> {
    return 'DEM042';
  }
  async addFriend(): Promise<void> {}
  async removeFriend(): Promise<void> {}
  async getFriends(): Promise<Friend[]> {
    return [];
  }
  async resolveCode(): Promise<string | null> {
    return null;
  }
}

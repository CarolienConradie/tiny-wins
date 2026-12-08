import { doc, getDoc, setDoc } from 'firebase/firestore';
import { assertWritable } from '../services/publicDemo';
import { db } from '../services/firebase';
import { AchievementRecord } from '../types';
import { IAchievementRepository } from './interfaces';
import { isDemoUid, isFirebaseConfigured } from '../services/demoMode';

export class FirestoreAchievementRepository implements IAchievementRepository {
  async get(uid: string): Promise<AchievementRecord> {
    const snap = await getDoc(doc(db, 'achievements', uid));
    if (snap.exists()) return snap.data() as AchievementRecord;
    return { uid, unlocked: {}, updatedAt: new Date().toISOString() };
  }

  async save(record: AchievementRecord): Promise<void> {
    assertWritable('FirestoreAchievementRepository.save');
    await setDoc(doc(db, 'achievements', record.uid), record);
  }
}

export class DemoAchievementRepository implements IAchievementRepository {
  async get(): Promise<AchievementRecord> {
    return { uid: 'demo-user', unlocked: {}, updatedAt: new Date().toISOString() };
  }
  async save(): Promise<void> {}
}

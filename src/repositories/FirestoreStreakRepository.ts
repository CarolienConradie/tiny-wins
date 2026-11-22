import { doc, getDoc, setDoc } from 'firebase/firestore';
import { assertWritable } from '../services/publicDemo';
import { db } from '../services/firebase';
import { StreakRecord } from '../types';
import { IStreakRepository } from './interfaces';
import { isDemoUid, isFirebaseConfigured } from '../services/demoMode';

export class FirestoreStreakRepository implements IStreakRepository {
  async get(uid: string): Promise<StreakRecord | null> {
    if (isDemoUid(uid) || !isFirebaseConfigured()) return null;
    const snap = await getDoc(doc(db, 'streaks', uid));
    return snap.exists() ? (snap.data() as StreakRecord) : null;
  }

  async update(record: StreakRecord): Promise<void> {
    assertWritable('FirestoreStreakRepository.update');
    await setDoc(doc(db, 'streaks', record.uid), record);
  }
}

export class DemoStreakRepository implements IStreakRepository {
  async get(): Promise<StreakRecord | null> {
    return {
      uid: 'demo-user',
      current: 12,
      longest: 18,
      lastCompletedDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
      totalDays: 40,
      graceDayActive: false,
      updatedAt: new Date().toISOString(),
    };
  }
  async update(): Promise<void> {}
}

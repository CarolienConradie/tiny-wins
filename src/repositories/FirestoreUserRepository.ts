import { doc, getDoc, setDoc } from 'firebase/firestore';
import { assertWritable } from '../services/publicDemo';
import { db } from '../services/firebase';
import { UserProfile } from '../types';
import { IUserRepository } from './interfaces';
import { isDemoUid, isFirebaseConfigured, DEMO_PROFILE } from '../services/demoMode';

export class FirestoreUserRepository implements IUserRepository {
  async getProfile(uid: string): Promise<UserProfile | null> {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  }

  async updateProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
    assertWritable('FirestoreUserRepository.updateProfile');
    await setDoc(doc(db, 'users', uid), data, { merge: true });
  }
}

export class DemoUserRepository implements IUserRepository {
  async getProfile(): Promise<UserProfile | null> {
    return DEMO_PROFILE;
  }
  async updateProfile(): Promise<void> {}
}

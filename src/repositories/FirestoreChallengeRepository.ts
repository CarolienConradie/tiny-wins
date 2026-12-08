import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { assertWritable } from '../services/publicDemo';
import { db } from '../services/firebase';
import { CHALLENGES } from '../constants/challenges';
import { Challenge, DailyChallenge, CompletedChallenge } from '../types';
import { IChallengeRepository, ICompletionRepository } from './interfaces';
import { isDemoUid, isFirebaseConfigured } from '../services/demoMode';

const dateKey = (uid: string, date: string) => `${uid}_${date}`;

export class FirestoreChallengeRepository implements IChallengeRepository {
  async getToday(uid: string, date: string): Promise<Challenge | null> {
    if (isDemoUid(uid) || !isFirebaseConfigured()) return null;

    const snap = await getDoc(doc(db, 'dailyChallenges', dateKey(uid, date)));
    if (!snap.exists()) return null;

    const data = snap.data() as DailyChallenge;
    return CHALLENGES.find((c) => c.id === data.challengeId) ?? null;
  }

  async assign(uid: string, date: string, challenge: Challenge): Promise<void> {
    assertWritable('FirestoreChallengeRepository.assign');
    const assignment: DailyChallenge = {
      uid,
      date,
      challengeId: challenge.id,
      assignedAt: new Date().toISOString(),
      completed: false,
    };
    await setDoc(doc(db, 'dailyChallenges', dateKey(uid, date)), assignment);
  }

  async complete(
    uid: string,
    date: string,
    challengeId: string,
    completedAt: string,
  ): Promise<void> {
    assertWritable('FirestoreChallengeRepository.complete');
    await setDoc(
      doc(db, 'dailyChallenges', dateKey(uid, date)),
      { completed: true, completedAt },
      { merge: true },
    );
  }

  async getRecentIds(uid: string, date: string, days: number): Promise<Set<string>> {
    if (isDemoUid(uid) || !isFirebaseConfigured()) return new Set();

    const ids = new Set<string>();
    const base = new Date(date + 'T00:00:00');
    const dates: string[] = [];

    for (let i = 1; i <= days; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    await Promise.all(
      dates.map(async (d) => {
        const snap = await getDoc(doc(db, 'dailyChallenges', dateKey(uid, d)));
        if (snap.exists()) ids.add(snap.data().challengeId as string);
      }),
    );

    return ids;
  }
}

export class FirestoreCompletionRepository implements ICompletionRepository {
  async save(entry: CompletedChallenge): Promise<void> {
    assertWritable('FirestoreCompletionRepository.save');
    await setDoc(doc(db, 'challengeHistory', `${entry.date}_${entry.challengeId}`), {
      uid: '',
      date: entry.date,
      challengeId: entry.challengeId,
      completedAt: entry.completedAt,
      note: entry.note,
      pointsEarned: entry.pointsEarned,
      bonusPoints: entry.bonusPoints,
      streakAtCompletion: 0,
    });
  }

  async getToday(uid: string, date: string): Promise<CompletedChallenge | null> {
    if (isDemoUid(uid) || !isFirebaseConfigured()) return null;
    const snap = await getDoc(doc(db, 'challengeHistory', `${uid}_${date}`));
    if (!snap.exists()) return null;
    const d = snap.data() as any;
    return {
      challengeId: d.challengeId,
      completedAt: d.completedAt,
      date: d.date,
      note: d.note,
      pointsEarned: d.pointsEarned,
      bonusPoints: d.bonusPoints,
    };
  }

  async getWeek(uid: string, fromDate: string): Promise<CompletedChallenge[]> {
    if (isDemoUid(uid) || !isFirebaseConfigured()) return [];
    const q = query(
      collection(db, 'challengeHistory'),
      where('uid', '==', uid),
      where('date', '>=', fromDate),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        challengeId: data.challengeId,
        completedAt: data.completedAt,
        date: data.date,
        note: data.note,
        pointsEarned: data.pointsEarned,
        bonusPoints: data.bonusPoints,
      };
    });
  }

  async getAll(uid: string): Promise<CompletedChallenge[]> {
    if (isDemoUid(uid) || !isFirebaseConfigured()) return [];
    const q = query(collection(db, 'challengeHistory'), where('uid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        challengeId: data.challengeId,
        completedAt: data.completedAt,
        date: data.date,
        note: data.note,
        pointsEarned: data.pointsEarned,
        bonusPoints: data.bonusPoints,
      };
    });
  }
}

export class DemoChallengeRepository implements IChallengeRepository {
  async getToday(): Promise<Challenge | null> {
    return (
      CHALLENGES.find((c) => c.category === 'mindfulness' && c.difficulty === 'easy') ??
      CHALLENGES[0]
    );
  }
  async assign(): Promise<void> {}
  async complete(): Promise<void> {}
  async getRecentIds(): Promise<Set<string>> {
    return new Set();
  }
}

export class DemoCompletionRepository implements ICompletionRepository {
  async save(): Promise<void> {}
  async getToday(): Promise<CompletedChallenge | null> {
    return null;
  }
  async getWeek(): Promise<CompletedChallenge[]> {
    return [];
  }
  async getAll(): Promise<CompletedChallenge[]> {
    return [];
  }
}

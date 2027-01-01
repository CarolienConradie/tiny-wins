import { doc, collection, query, where, getDocs, runTransaction } from 'firebase/firestore';
import { assertWritable } from './publicDemo';
import { db } from './firebase';
import {
  AchievementRecord,
  ChallengeHistoryEntry,
  CompletedChallenge,
  PointsAward,
  StreakRecord,
} from '../types';
import { getChallengeById } from '../constants/challenges';
import { completionFromEntry, planCompletion } from './completionPlan';
import { isDemoUid, isFirebaseConfigured } from './demoMode';
import { toDateKey } from '../utils/date';

// ─── Complete a challenge ─────────────────────────────────────────────────

/**
 * Saves a completion. Returns the award that was recorded, or null for a local
 * session, where nothing is saved and the caller's own plan stands.
 */
export const completeChallenge = async (
  uid: string,
  challengeId: string,
  note?: string,
): Promise<PointsAward | null> => {
  assertWritable('completeChallenge');

  const challenge = getChallengeById(challengeId);
  if (!challenge) throw new Error(`Challenge ${challengeId} not found`);

  if (isDemoUid(uid) || !isFirebaseConfigured()) return null;

  const now = new Date();
  const dayId = `${uid}_${toDateKey(now)}`;
  const history = await getAllCompletions(uid);

  return runTransaction(db, async (tx) => {
    const [historySnap, streakSnap, achievementSnap] = await Promise.all([
      tx.get(doc(db, 'challengeHistory', dayId)),
      tx.get(doc(db, 'streaks', uid)),
      tx.get(doc(db, 'achievements', uid)),
    ]);

    const streak = streakSnap.exists() ? (streakSnap.data() as StreakRecord) : null;

    if (historySnap.exists()) {
      const existing = historySnap.data() as ChallengeHistoryEntry;
      return {
        base: existing.pointsEarned,
        bonus: existing.bonusPoints,
        total: existing.pointsEarned + existing.bonusPoints,
        streakMilestone: undefined,
        isStreakRestored: false,
        newStreak: streak?.current ?? 0,
        newlyUnlockedAchievements: [],
      };
    }

    const plan = planCompletion({
      uid,
      challenge,
      note,
      now,
      streak,
      history,
      achievements: achievementSnap.exists()
        ? (achievementSnap.data() as AchievementRecord)
        : { uid, unlocked: {}, updatedAt: now.toISOString() },
    });

    tx.set(doc(db, 'challengeHistory', dayId), plan.entry);
    tx.set(doc(db, 'streaks', uid), plan.streak);
    // Carries the identifying fields too, because this creates the document
    // when the assignment itself never reached Firestore.
    tx.set(
      doc(db, 'dailyChallenges', dayId),
      {
        uid,
        date: plan.entry.date,
        challengeId,
        completed: true,
        completedAt: plan.entry.completedAt,
      },
      { merge: true },
    );
    if (plan.award.newlyUnlockedAchievements.length > 0) {
      tx.set(doc(db, 'achievements', uid), plan.achievements);
    }

    return plan.award;
  });
};

// ─── Read all completions ─────────────────────────────────────────────────

export const getAllCompletions = async (uid: string): Promise<CompletedChallenge[]> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return [];
  // No orderBy — avoids composite Firestore index requirement. Sort client-side.
  const q = query(collection(db, 'challengeHistory'), where('uid', '==', uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => completionFromEntry(d.data() as ChallengeHistoryEntry))
    .sort((a, b) => b.date.localeCompare(a.date));
};

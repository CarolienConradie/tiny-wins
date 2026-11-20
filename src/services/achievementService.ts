import { doc, getDoc, setDoc, increment } from 'firebase/firestore';
import { db } from './firebase';
import { AchievementRecord, Category, CompletedChallenge, StreakRecord } from '../types';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '../constants/achievements';
import { CHALLENGES } from '../constants/challenges';

// ─── Firestore read/write ─────────────────────────────────────────────────

export const getAchievementRecord = async (uid: string): Promise<AchievementRecord> => {
  const snap = await getDoc(doc(db, 'achievements', uid));
  if (snap.exists()) return snap.data() as AchievementRecord;
  return { uid, unlocked: {}, updatedAt: new Date().toISOString() };
};

const saveAchievementRecord = async (record: AchievementRecord): Promise<void> => {
  await setDoc(doc(db, 'achievements', record.uid), record);
};

// ─── Condition checker ────────────────────────────────────────────────────

interface CheckInput {
  uid: string;
  allCompletions: CompletedChallenge[];
  streak: StreakRecord;
  totalPoints: number;
}

/** Returns ids of achievements whose conditions are NOW met. */
export const getEarnedIds = (input: CheckInput): Set<string> => {
  const { allCompletions, streak, totalPoints } = input;
  const earned = new Set<string>();

  const total = allCompletions.length;

  // Category counts
  const catCounts: Partial<Record<Category, number>> = {};
  for (const c of allCompletions) {
    const ch = CHALLENGES.find((x) => x.id === c.challengeId);
    if (ch) catCounts[ch.category] = (catCounts[ch.category] ?? 0) + 1;
  }

  // Milestones
  if (total >= 1) earned.add('first_win');
  if (total >= 10) earned.add('wins_10');
  if (total >= 25) earned.add('wins_25');
  if (total >= 50) earned.add('wins_50');

  // Streaks (use the all-time longest so the badge sticks after a reset)
  if (streak.longest >= 3) earned.add('streak_3');
  if (streak.longest >= 7) earned.add('streak_7');
  if (streak.longest >= 14) earned.add('streak_14');
  if (streak.longest >= 30) earned.add('streak_30');

  // Category milestones
  if ((catCounts.health ?? 0) >= 5) earned.add('health_5');
  if ((catCounts.social ?? 0) >= 5) earned.add('social_5');
  if ((catCounts.mindfulness ?? 0) >= 5) earned.add('mindfulness_5');
  if ((catCounts.productivity ?? 0) >= 5) earned.add('productivity_5');
  if ((catCounts.environment ?? 0) >= 5) earned.add('environment_5');

  // XP thresholds
  if (totalPoints >= 100) earned.add('xp_100');
  if (totalPoints >= 500) earned.add('xp_500');

  return earned;
};

// ─── Public API ───────────────────────────────────────────────────────────

export interface AchievementCheckResult {
  record: AchievementRecord;
  /** Ids that were just unlocked (not previously in Firestore) */
  newlyUnlocked: string[];
  /** Total bonus XP from newly unlocked achievements */
  bonusXP: number;
}

/**
 * Check all achievement conditions, persist any newly earned ones, and
 * award bonus XP on the user document. Returns the full record + new unlocks.
 */
export const calculateAchievementUnlock = (
  record: AchievementRecord,
  input: CheckInput,
  now: string,
): AchievementCheckResult => {
  const unlocked = { ...record.unlocked };
  const newlyUnlocked: string[] = [];
  let bonusXP = 0;

  for (const id of getEarnedIds(input)) {
    if (!unlocked[id]) {
      unlocked[id] = now;
      newlyUnlocked.push(id);
      const def = ACHIEVEMENT_MAP[id];
      if (def) bonusXP += def.xpBonus;
    }
  }

  const updated: AchievementRecord = {
    ...record,
    unlocked,
    updatedAt: newlyUnlocked.length > 0 ? now : record.updatedAt,
  };

  return { record: updated, newlyUnlocked, bonusXP };
};

export const checkAndUnlockAchievements = async (
  input: CheckInput,
): Promise<AchievementCheckResult> => {
  const { uid } = input;
  const record = await getAchievementRecord(uid);
  const result = calculateAchievementUnlock(record, input, new Date().toISOString());

  if (result.newlyUnlocked.length > 0) {
    await saveAchievementRecord(result.record);

    if (result.bonusXP > 0) {
      await setDoc(
        doc(db, 'users', uid),
        { totalPoints: increment(result.bonusXP) },
        { merge: true },
      );
    }
  }

  return result;
};

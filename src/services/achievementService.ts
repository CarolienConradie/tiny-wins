import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { AchievementRecord, Category, CompletedChallenge, StreakRecord } from '../types';
import { ACHIEVEMENT_MAP } from '../constants/achievements';
import { getChallengeById } from '../constants/challenges';

// ─── Read ─────────────────────────────────────────────────

export const getAchievementRecord = async (uid: string): Promise<AchievementRecord> => {
  const snap = await getDoc(doc(db, 'achievements', uid));
  if (snap.exists()) return snap.data() as AchievementRecord;
  return { uid, unlocked: {}, updatedAt: new Date().toISOString() };
};

// ─── Condition checker ────────────────────────────────────────────────────

interface CheckInput {
  allCompletions: CompletedChallenge[];
  streak: StreakRecord | null;
  /** XP from wins alone. Badge XP is added here, because it counts towards the XP badges too. */
  totalPoints: number;
}

/** XP that a set of badges is worth. */
export const badgeXP = (ids: Iterable<string>): number =>
  [...ids].reduce((sum, id) => sum + (ACHIEVEMENT_MAP[id]?.xpBonus ?? 0), 0);

/** Returns ids of achievements whose conditions are NOW met. */
export const getEarnedIds = (input: CheckInput): Set<string> => {
  const { allCompletions, streak, totalPoints } = input;
  const longest = streak?.longest ?? 0;
  const earned = new Set<string>();

  const total = allCompletions.length;

  // Category counts
  const catCounts: Partial<Record<Category, number>> = {};
  for (const c of allCompletions) {
    const ch = getChallengeById(c.challengeId);
    if (ch) catCounts[ch.category] = (catCounts[ch.category] ?? 0) + 1;
  }

  // Milestones
  if (total >= 1) earned.add('first_win');
  if (total >= 10) earned.add('wins_10');
  if (total >= 25) earned.add('wins_25');
  if (total >= 50) earned.add('wins_50');

  // Streaks (use the all-time longest so the badge sticks after a reset)
  if (longest >= 3) earned.add('streak_3');
  if (longest >= 7) earned.add('streak_7');
  if (longest >= 14) earned.add('streak_14');
  if (longest >= 30) earned.add('streak_30');

  // Category milestones
  if ((catCounts.health ?? 0) >= 5) earned.add('health_5');
  if ((catCounts.social ?? 0) >= 5) earned.add('social_5');
  if ((catCounts.mindfulness ?? 0) >= 5) earned.add('mindfulness_5');
  if ((catCounts.productivity ?? 0) >= 5) earned.add('productivity_5');
  if ((catCounts.environment ?? 0) >= 5) earned.add('environment_5');

  // XP thresholds, lowest first: the XP from one badge can be what earns the next
  if (totalPoints + badgeXP(earned) >= 100) earned.add('xp_100');
  if (totalPoints + badgeXP(earned) >= 500) earned.add('xp_500');

  return earned;
};

// ─── Public API ───────────────────────────────────────────────────────────

export interface AchievementCheckResult {
  record: AchievementRecord;
  /** Ids that were just unlocked (not previously in Firestore) */
  newlyUnlocked: string[];
}

/**
 * Check all achievement conditions. Returns the full record + new unlocks.
 * Their XP is not stored: summarizeProgress works it out with the total.
 */
export const calculateAchievementUnlock = (
  record: AchievementRecord,
  input: CheckInput,
  now: string,
): AchievementCheckResult => {
  const unlocked = { ...record.unlocked };
  const newlyUnlocked: string[] = [];

  for (const id of getEarnedIds(input)) {
    if (!unlocked[id]) {
      unlocked[id] = now;
      newlyUnlocked.push(id);
    }
  }

  const updated: AchievementRecord = {
    ...record,
    unlocked,
    updatedAt: newlyUnlocked.length > 0 ? now : record.updatedAt,
  };

  return { record: updated, newlyUnlocked };
};

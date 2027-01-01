/**
 * Completion plan — pure, no Firestore and no store.
 *
 * Works out everything that follows from finishing a challenge: the history
 * entry, the new streak, the points and any achievements. The screen applies a
 * plan to local state straight away and completeChallenge writes one inside a
 * transaction, so what the user sees and what is saved follow the same rules.
 */

import {
  AchievementRecord,
  Challenge,
  ChallengeHistoryEntry,
  CompletedChallenge,
  PointsAward,
  StreakRecord,
} from '../types';
import { toDateKey } from '../utils/date';
import { calculateAchievementUnlock } from './achievementService';
import { getPersonalization, getXpMultiplier } from './personalizationService';
import { summarizeCompletions, summarizeProgress } from './progressService';
import { calculateStreakUpdate } from './streakService';

/** firestore.rules rejects a longer note. */
export const MAX_NOTE_LENGTH = 500;

export interface CompletionInput {
  uid: string;
  challenge: Challenge;
  note?: string;
  now: Date;
  streak: StreakRecord | null;
  history: CompletedChallenge[];
  /** Leave out when unknown: whatever `history` already earns counts as unlocked. */
  achievements?: AchievementRecord;
}

export interface CompletionPlan {
  entry: ChallengeHistoryEntry;
  completion: CompletedChallenge;
  streak: StreakRecord;
  achievements: AchievementRecord;
  award: PointsAward;
}

export const completionFromEntry = (entry: ChallengeHistoryEntry): CompletedChallenge => ({
  challengeId: entry.challengeId,
  completedAt: entry.completedAt,
  date: entry.date,
  note: entry.note,
  pointsEarned: entry.pointsEarned,
  bonusPoints: entry.bonusPoints,
});

const alreadyEarned = ({ uid, streak, history, now }: CompletionInput): AchievementRecord => {
  const at = now.toISOString();
  const earned = summarizeProgress(history, streak).badges;
  return { uid, unlocked: Object.fromEntries([...earned].map((id) => [id, at])), updatedAt: at };
};

export const planCompletion = (input: CompletionInput): CompletionPlan => {
  const { uid, challenge, now, streak } = input;
  const date = toDateKey(now);
  const completedAt = now.toISOString();
  const history = input.history.filter((c) => c.date !== date);

  const streakResult = calculateStreakUpdate(uid, streak, date, completedAt);
  const personalization = getPersonalization(history);
  const base = challenge.points * getXpMultiplier(personalization, now);
  const bonus = streakResult.milestoneBonus;
  const note = input.note?.trim().slice(0, MAX_NOTE_LENGTH);

  const entry: ChallengeHistoryEntry = {
    uid,
    date,
    challengeId: challenge.id,
    completedAt,
    // Firestore rejects a field that is present but undefined.
    ...(note ? { note } : {}),
    pointsEarned: base,
    streakAtCompletion: streakResult.record.current,
    bonusPoints: bonus,
  };
  const completion = completionFromEntry(entry);
  const allCompletions = [completion, ...history];

  const achievementResult = calculateAchievementUnlock(
    input.achievements ?? alreadyEarned({ ...input, history }),
    {
      allCompletions,
      streak: streakResult.record,
      totalPoints: summarizeCompletions(allCompletions).totalPoints,
    },
    completedAt,
  );

  return {
    entry,
    completion,
    streak: streakResult.record,
    achievements: achievementResult.record,
    award: {
      base,
      bonus,
      total: base + bonus,
      streakMilestone: streakResult.milestone,
      isStreakRestored: streakResult.wasReset,
      newStreak: streakResult.record.current,
      newlyUnlockedAchievements: achievementResult.newlyUnlocked,
    },
  };
};

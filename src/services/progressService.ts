import type { CompletedChallenge, StreakRecord } from '../types';
import { offsetDateKey } from '../utils/date';
import { badgeXP, getEarnedIds } from './achievementService';

export interface ProgressTotals {
  totalCompleted: number;
  totalPoints: number;
}

/** Wins and the XP they earned, without badges. For a total to show, use summarizeProgress. */
export const summarizeCompletions = (completions: CompletedChallenge[]): ProgressTotals => ({
  totalCompleted: completions.length,
  totalPoints: completions.reduce(
    (sum, completion) => sum + (completion.pointsEarned ?? 0) + (completion.bonusPoints ?? 0),
    0,
  ),
});

export interface ProgressSummary extends ProgressTotals {
  /** Ids of every badge earned; their XP is part of `totalPoints`. */
  badges: Set<string>;
}

/** The totals to show: XP from wins, streak milestones and badges. */
export const summarizeProgress = (
  completions: CompletedChallenge[],
  streak: StreakRecord | null,
): ProgressSummary => {
  const wins = summarizeCompletions(completions);
  const badges = getEarnedIds({
    allCompletions: completions,
    streak,
    totalPoints: wins.totalPoints,
  });
  return { ...wins, totalPoints: wins.totalPoints + badgeXP(badges), badges };
};

/** Completions from the seven calendar days ending today. */
export const weekOf = (completions: CompletedChallenge[], today: string): CompletedChallenge[] => {
  const from = offsetDateKey(today, -6);
  return completions.filter((c) => c.date >= from);
};

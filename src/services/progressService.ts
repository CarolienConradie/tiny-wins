import type { CompletedChallenge } from '../types';

export interface ProgressTotals {
  totalCompleted: number;
  totalPoints: number;
}

export const summarizeCompletions = (completions: CompletedChallenge[]): ProgressTotals => ({
  totalCompleted: completions.length,
  totalPoints: completions.reduce(
    (sum, completion) => sum + (completion.pointsEarned ?? 0) + (completion.bonusPoints ?? 0),
    0,
  ),
});

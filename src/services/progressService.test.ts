import { summarizeCompletions } from './progressService';
import { CompletedChallenge } from '../types';

const completion = (pointsEarned: number, bonusPoints: number): CompletedChallenge => ({
  challengeId: 'h1',
  date: '2026-11-20',
  completedAt: '2026-11-20T10:00:00.000Z',
  pointsEarned,
  bonusPoints,
});

describe('summarizeCompletions', () => {
  it('sums wins and points from completion events', () => {
    expect(summarizeCompletions([completion(15, 0), completion(10, 15)])).toEqual({
      totalCompleted: 2,
      totalPoints: 40,
    });
  });

  it('returns zero totals for no completions', () => {
    expect(summarizeCompletions([])).toEqual({ totalCompleted: 0, totalPoints: 0 });
  });
});

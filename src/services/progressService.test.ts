import { summarizeCompletions, summarizeProgress, weekOf } from './progressService';
import { CompletedChallenge, StreakRecord } from '../types';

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

describe('weekOf', () => {
  it('covers today and the six days before it', () => {
    const on = (date: string) => ({ ...completion(10, 0), date });
    const history = ['2026-11-20', '2026-11-14', '2026-11-13'].map(on);
    expect(weekOf(history, '2026-11-20').map((c) => c.date)).toEqual(['2026-11-20', '2026-11-14']);
  });
});

describe('summarizeProgress', () => {
  const wins = (count: number, points: number) =>
    Array.from({ length: count }, () => ({ ...completion(points, 0), challengeId: 'unknown' }));
  const streakOf = (longest: number): StreakRecord => ({
    uid: 'u',
    current: 1,
    longest,
    lastCompletedDate: '2026-11-20',
    totalDays: longest,
    graceDayActive: false,
    updatedAt: '2026-11-20',
  });

  it('adds the XP shown on each badge to the total', () => {
    // 10 for the win, 20 for First Step, 15 for On a Roll.
    const { totalPoints, badges } = summarizeProgress(wins(1, 10), streakOf(3));
    expect([...badges]).toEqual(['first_win', 'streak_3']);
    expect(totalPoints).toBe(45);
  });

  it('counts badge XP towards the XP badges, so 100 XP on screen means the badge is earned', () => {
    // 70 + First Step (20) is 90; On a Roll (15) takes it past 100, which adds 20 more.
    expect(summarizeProgress(wins(1, 70), streakOf(1)).badges.has('xp_100')).toBe(false);
    const { totalPoints, badges } = summarizeProgress(wins(1, 70), streakOf(3));
    expect(badges.has('xp_100')).toBe(true);
    expect(totalPoints).toBe(125);
  });

  it('works before the streak has loaded, and is zero with no history', () => {
    expect(summarizeProgress(wins(1, 10), null).totalPoints).toBe(30);
    expect(summarizeProgress([], null).totalPoints).toBe(0);
  });
});

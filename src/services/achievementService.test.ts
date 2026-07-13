import { getEarnedIds } from './achievementService';
import { CompletedChallenge, StreakRecord } from '../types';

const makeCompletion = (challengeId: string): CompletedChallenge => ({
  challengeId,
  date: '2026-07-13',
  completedAt: '2026-07-13T12:00:00.000Z',
  pointsEarned: 10,
  bonusPoints: 0,
});

const streak = (current: number, longest: number): StreakRecord => ({
  uid: 'test',
  current,
  longest,
  lastCompletedDate: '2026-07-13',
  totalDays: current,
  graceDayActive: false,
  updatedAt: '2026-07-13T12:00:00.000Z',
});

describe('getEarnedIds', () => {
  it('returns first_win for first completion', () => {
    const earned = getEarnedIds({
      uid: 'test',
      allCompletions: [makeCompletion('h1')],
      streak: streak(1, 1),
      totalPoints: 10,
    });
    expect(earned.has('first_win')).toBe(true);
    expect(earned.has('wins_10')).toBe(false);
  });

  it('returns milestone achievements at thresholds', () => {
    const completions = Array.from({ length: 10 }, (_, i) =>
      makeCompletion(`h${(i % 5) + 1}`)
    );
    const earned = getEarnedIds({
      uid: 'test',
      allCompletions: completions,
      streak: streak(5, 5),
      totalPoints: 100,
    });
    expect(earned.has('first_win')).toBe(true);
    expect(earned.has('wins_10')).toBe(true);
    expect(earned.has('wins_25')).toBe(false);
  });

  it('returns streak achievements based on longest streak', () => {
    const earned = getEarnedIds({
      uid: 'test',
      allCompletions: [makeCompletion('h1')],
      streak: streak(1, 14),
      totalPoints: 10,
    });
    expect(earned.has('streak_3')).toBe(true);
    expect(earned.has('streak_7')).toBe(true);
    expect(earned.has('streak_14')).toBe(true);
    expect(earned.has('streak_30')).toBe(false);
  });

  it('returns category achievements at 5 completions per category', () => {
    const completions = Array.from({ length: 5 }, () => makeCompletion('h1'));
    const earned = getEarnedIds({
      uid: 'test',
      allCompletions: completions,
      streak: streak(1, 1),
      totalPoints: 50,
    });
    expect(earned.has('health_5')).toBe(true);
    expect(earned.has('social_5')).toBe(false);
  });

  it('returns XP achievements at thresholds', () => {
    const earned = getEarnedIds({
      uid: 'test',
      allCompletions: [makeCompletion('h1')],
      streak: streak(1, 1),
      totalPoints: 500,
    });
    expect(earned.has('xp_100')).toBe(true);
    expect(earned.has('xp_500')).toBe(true);
  });
});

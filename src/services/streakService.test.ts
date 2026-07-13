import { getGraceDayStatus } from './streakService';
import { StreakRecord } from '../types';

const makeStreak = (lastCompletedDate: string): StreakRecord => ({
  uid: 'test',
  current: 5,
  longest: 10,
  lastCompletedDate,
  totalDays: 20,
  graceDayActive: false,
  updatedAt: '2026-07-13T00:00:00.000Z',
});

describe('getGraceDayStatus', () => {
  it('returns "safe" when completed today', () => {
    expect(getGraceDayStatus(makeStreak('2026-07-13'), '2026-07-13')).toBe('safe');
  });

  it('returns "safe" when completed yesterday', () => {
    expect(getGraceDayStatus(makeStreak('2026-07-12'), '2026-07-13')).toBe('safe');
  });

  it('returns "at_risk" when last completed 2 days ago', () => {
    expect(getGraceDayStatus(makeStreak('2026-07-11'), '2026-07-13')).toBe('at_risk');
  });

  it('returns "lost" when last completed 3+ days ago', () => {
    expect(getGraceDayStatus(makeStreak('2026-07-10'), '2026-07-13')).toBe('lost');
  });

  it('returns "safe" for null streak', () => {
    expect(getGraceDayStatus(null, '2026-07-13')).toBe('safe');
  });
});

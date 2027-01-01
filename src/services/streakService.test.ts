jest.mock('./firebase', () => ({ db: {} }));

import { calculateStreakUpdate, getCurrentStreak, getGraceDayStatus } from './streakService';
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

  it('returns "lost" after a missed day when the grace day is already used', () => {
    const used = { ...makeStreak('2026-07-11'), graceDayActive: true };
    expect(getGraceDayStatus(used, '2026-07-13')).toBe('lost');
    expect(getCurrentStreak(used, '2026-07-13')).toBe(0);
  });

  it('returns "lost" when last completed 3+ days ago', () => {
    expect(getGraceDayStatus(makeStreak('2026-07-10'), '2026-07-13')).toBe('lost');
  });

  it('returns "safe" for null streak', () => {
    expect(getGraceDayStatus(null, '2026-07-13')).toBe('safe');
  });

  // ── Regression: timezone off-by-one ─────────────────────────────────────
  // Previously offsetDate used `new Date('YYYY-MM-DDT00:00:00')` which
  // parses as local-midnight, then `.toISOString()` shifts to UTC. For any
  // negative UTC offset that flipped the calendar day and grace-day
  // windows never matched at month/year boundaries. Fix uses Date.UTC.
  //
  // These tests exercise the boundaries most likely to surface the bug —
  // they pass in the current fixed implementation in every timezone, and
  // would fail with the old implementation in any TZ west of UTC.
  describe('regression: month/year boundary correctness', () => {
    it('recognises yesterday across the March 1 boundary', () => {
      expect(getGraceDayStatus(makeStreak('2026-02-28'), '2026-03-01')).toBe('safe');
    });

    it('recognises 2-days-ago across the March 1 boundary', () => {
      expect(getGraceDayStatus(makeStreak('2026-02-27'), '2026-03-01')).toBe('at_risk');
    });

    it('recognises yesterday across the New Year boundary', () => {
      expect(getGraceDayStatus(makeStreak('2025-12-31'), '2026-01-01')).toBe('safe');
    });

    it('recognises 2-days-ago across the New Year boundary', () => {
      expect(getGraceDayStatus(makeStreak('2025-12-30'), '2026-01-01')).toBe('at_risk');
    });

    it('recognises yesterday across US DST spring-forward (2026-03-08)', () => {
      // DST doesn't shift calendar days, but the old parse-local impl was
      // affected by the hour offset anyway. Keeping this test as a canary.
      expect(getGraceDayStatus(makeStreak('2026-03-07'), '2026-03-08')).toBe('safe');
    });

    it('handles a leap-year Feb 29', () => {
      expect(getGraceDayStatus(makeStreak('2028-02-29'), '2028-03-01')).toBe('safe');
      expect(getGraceDayStatus(makeStreak('2028-02-28'), '2028-03-01')).toBe('at_risk');
    });
  });
});

describe('getCurrentStreak', () => {
  it('counts a streak that is safe or on its grace day', () => {
    expect(getCurrentStreak(makeStreak('2026-07-12'), '2026-07-13')).toBe(5);
    expect(getCurrentStreak(makeStreak('2026-07-11'), '2026-07-13')).toBe(5);
  });

  it('is zero once the streak has lapsed or never started', () => {
    expect(getCurrentStreak(makeStreak('2026-07-10'), '2026-07-13')).toBe(0);
    expect(getCurrentStreak(null, '2026-07-13')).toBe(0);
  });
});

describe('one grace day per streak', () => {
  /** Plays a run of wins, given as days of July 2026. */
  const play = (...days: number[]) =>
    days.reduce<StreakRecord | null>((streak, day) => {
      const date = `2026-07-${String(day).padStart(2, '0')}`;
      return calculateStreakUpdate('u', streak, date, `${date}T12:00:00.000Z`).record;
    }, null);

  it('forgives the first missed day and remembers it was used', () => {
    expect(play(1, 2, 4)).toMatchObject({ current: 3, graceDayActive: true });
    expect(play(1, 2, 4, 5, 6)).toMatchObject({ current: 5, graceDayActive: true });
  });

  it('resets on a second missed day, however much later it comes', () => {
    expect(play(1, 3, 5)).toMatchObject({ current: 1, longest: 2 });
    expect(play(1, 2, 4, 5, 6, 7, 8, 10)).toMatchObject({ current: 1, longest: 7, totalDays: 8 });
  });

  it('gives the next streak its own grace day', () => {
    expect(play(1, 3, 5)).toMatchObject({ graceDayActive: false });
    expect(play(1, 3, 5, 7)).toMatchObject({ current: 2, graceDayActive: true });
  });
});

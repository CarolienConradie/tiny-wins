const mockGetDoc = jest.fn();
const mockSetDoc = jest.fn();

jest.mock('./firebase', () => ({ db: {} }));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db: unknown, ...parts: string[]) => parts.join('/')),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
}));

import { getGraceDayStatus, refreshGraceDayFlag } from './streakService';
import { StreakRecord } from '../types';

beforeEach(() => {
  jest.clearAllMocks();
  mockSetDoc.mockResolvedValue(undefined);
});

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

describe('refreshGraceDayFlag', () => {
  it('returns null when no streak record exists', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => false });

    expect(await refreshGraceDayFlag('test', '2026-07-13')).toBeNull();
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('does not write when the grace-day flag is already correct', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => makeStreak('2026-07-12'),
    });

    await refreshGraceDayFlag('test', '2026-07-13');

    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('persists the flag when a streak becomes at risk', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => makeStreak('2026-07-11'),
    });

    const result = await refreshGraceDayFlag('test', '2026-07-13');

    expect(result?.graceDayActive).toBe(true);
    expect(mockSetDoc).toHaveBeenCalledWith(
      'streaks/test',
      expect.objectContaining({ graceDayActive: true }),
    );
  });
});

import { completeChallenge, getTodayCompletion } from './challengeService';
import { getChallengeById } from '../constants/challenges';
import { isDemoUid, isFirebaseConfigured } from './demoMode';

jest.mock('./demoMode', () => ({
  isDemoUid: jest.fn(() => false),
  isFirebaseConfigured: jest.fn(() => true),
  DEMO_UID: 'demo-user',
}));

jest.mock('./firebase', () => ({ db: {} }));

const mockGetDoc = jest.fn();
const mockGetDocs = jest.fn();
const mockRunTransaction = jest.fn();
const mockTxGet = jest.fn();
const mockTxSet = jest.fn();
const mockCalculateStreakUpdate = jest.fn();
const mockCalculateAchievementUnlock = jest.fn();

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db: unknown, ...parts: string[]) => parts.join('/')),
  collection: jest.fn(() => 'mock-collection'),
  query: jest.fn(() => 'mock-query'),
  where: jest.fn(() => 'mock-where'),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  setDoc: jest.fn(),
  increment: jest.fn((n: number) => n),
  runTransaction: (...args: unknown[]) => mockRunTransaction(...args),
}));

jest.mock('./streakService', () => ({
  updateStreak: jest.fn(),
  calculateStreakUpdate: (...args: unknown[]) => mockCalculateStreakUpdate(...args),
}));

jest.mock('./achievementService', () => ({
  checkAndUnlockAchievements: jest.fn(),
  calculateAchievementUnlock: (...args: unknown[]) => mockCalculateAchievementUnlock(...args),
}));

jest.mock('./challengeEngine', () => ({
  markDailyChallengeCompleted: jest.fn(() => Promise.resolve()),
}));

jest.mock('../constants/challenges', () => {
  const actual = jest.requireActual('../constants/challenges');
  return { ...actual, getChallengeById: jest.fn() };
});

const TEST_UID = 'test-uid';
const DAY = '2026-07-13';

const streakRecord = {
  uid: TEST_UID,
  current: 5,
  longest: 7,
  lastCompletedDate: '2026-07-12',
  totalDays: 20,
  graceDayActive: false,
  updatedAt: '2026-07-13T00:00:00.000Z',
};

const snap = (data: unknown) => ({ exists: () => true, data: () => data });
const missing = () => ({ exists: () => false, data: () => undefined });

const setTransactionData = (historyExists = false) => {
  mockTxGet.mockImplementation((ref: string) => {
    if (ref === `challengeHistory/${TEST_UID}_${DAY}`) {
      return historyExists
        ? snap({ challengeId: 'h1', pointsEarned: 15, bonusPoints: 0 })
        : missing();
    }
    if (ref === `streaks/${TEST_UID}`) return snap(streakRecord);
    if (ref === `achievements/${TEST_UID}`) {
      return snap({ uid: TEST_UID, unlocked: {}, updatedAt: DAY });
    }
    return { docs: [] };
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date('2026-07-13T12:00:00.000Z') });
  (isDemoUid as jest.Mock).mockReturnValue(false);
  (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
  (getChallengeById as jest.Mock).mockReturnValue({
    id: 'h1',
    title: 'Take a 10-minute walk',
    points: 15,
    category: 'health',
    difficulty: 'easy',
    duration: 10,
  });
  mockRunTransaction.mockImplementation(async (_db: unknown, cb: (tx: unknown) => unknown) =>
    cb({ get: mockTxGet, set: mockTxSet, update: jest.fn(), delete: jest.fn() }),
  );
  mockTxSet.mockResolvedValue(undefined);
  mockCalculateStreakUpdate.mockImplementation(() => ({
    record: streakRecord,
    milestoneBonus: 0,
    wasReset: false,
    alreadyCounted: false,
  }));
  mockCalculateAchievementUnlock.mockReturnValue({
    record: { uid: TEST_UID, unlocked: {}, updatedAt: DAY },
    newlyUnlocked: [],
    bonusXP: 0,
  });
  mockGetDocs.mockResolvedValue({ docs: [], empty: true });
  setTransactionData();
});

afterEach(() => jest.useRealTimers());

describe('completeChallenge', () => {
  it('returns points award for a completed challenge', async () => {
    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.base).toBe(15);
    expect(result.bonus).toBe(0);
    expect(result.total).toBe(15);
    expect(result.newStreak).toBe(5);
  });

  it('includes milestone bonus when streak milestone is hit', async () => {
    mockCalculateStreakUpdate.mockImplementation(() => ({
      record: { ...streakRecord, current: 7, longest: 7 },
      milestoneBonus: 50,
      milestone: 7,
      wasReset: false,
      alreadyCounted: false,
    }));

    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.bonus).toBe(50);
    expect(result.total).toBe(65);
    expect(result.streakMilestone).toBe(7);
  });

  it('handles already-counted (idempotent) completion', async () => {
    setTransactionData(true);

    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.total).toBe(15);
    expect(mockTxSet).not.toHaveBeenCalled();
  });

  it('returns newly unlocked achievements', async () => {
    mockCalculateAchievementUnlock.mockReturnValue({
      record: { uid: TEST_UID, unlocked: { first_win: DAY }, updatedAt: DAY },
      newlyUnlocked: ['first_win'],
      bonusXP: 25,
    });

    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.newlyUnlockedAchievements).toContain('first_win');
  });

  it('writes history, streak and daily flag without client-owned totals', async () => {
    await completeChallenge(TEST_UID, 'h1');

    expect(mockTxSet).toHaveBeenCalledTimes(3);
    expect(mockTxSet.mock.calls.map(([ref]) => ref)).not.toContain(`users/${TEST_UID}`);
    expect(mockTxGet.mock.calls.map(([ref]) => ref)).not.toContain(`users/${TEST_UID}`);
  });

  it('throws for unknown challenge id', async () => {
    (getChallengeById as jest.Mock).mockReturnValue(undefined);

    await expect(completeChallenge(TEST_UID, 'nonexistent')).rejects.toThrow('not found');
  });

  it('handles demo mode gracefully', async () => {
    (isDemoUid as jest.Mock).mockReturnValue(true);

    const result = await completeChallenge('demo-user', 'h1');

    expect(result.base).toBe(15);
    expect(result.total).toBe(15);
    expect(result.newlyUnlockedAchievements).toEqual([]);
    expect(mockTxSet).not.toHaveBeenCalled();
  });
});

describe('getTodayCompletion', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (isDemoUid as jest.Mock).mockReturnValue(false);
    (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
  });

  it('returns null when no completion exists', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => false });

    expect(await getTodayCompletion(TEST_UID)).toBeNull();
  });

  it('returns completion data when exists', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        challengeId: 'h1',
        completedAt: '2026-07-13T08:00:00.000Z',
        date: '2026-07-13',
        note: 'Walked in the park',
        pointsEarned: 15,
        bonusPoints: 0,
      }),
    });

    const result = await getTodayCompletion(TEST_UID);
    expect(result?.challengeId).toBe('h1');
    expect(result?.note).toBe('Walked in the park');
    expect(result?.pointsEarned).toBe(15);
  });
});

jest.mock('./demoMode', () => ({
  isDemoUid: jest.fn(() => false),
  isFirebaseConfigured: jest.fn(() => true),
  DEMO_UID: 'demo-user',
}));

jest.mock('./firebase', () => ({ db: {} }));

const mockRunTransaction = jest.fn();
const mockTxGet = jest.fn();
const mockTxSet = jest.fn();
const mockGetDocs = jest.fn();
const mockCalculateStreakUpdate = jest.fn();
const mockCalculateAchievementUnlock = jest.fn();

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db: unknown, ...parts: string[]) => parts.join('/')),
  collection: jest.fn(() => 'challengeHistory'),
  query: jest.fn(() => 'history-query'),
  where: jest.fn(() => 'history-where'),
  getDoc: jest.fn(),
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

import { completeChallenge } from './challengeService';
import { getChallengeById } from '../constants/challenges';

const UID = 'user-1';
const DAY = '2026-07-13';

const snap = (data: unknown) => ({ exists: () => true, data: () => data });
const missing = () => ({ exists: () => false, data: () => undefined });

const streakRecord = {
  uid: UID,
  current: 2,
  longest: 2,
  lastCompletedDate: '2026-07-12',
  totalDays: 2,
  graceDayActive: false,
  updatedAt: '2026-07-12T10:00:00.000Z',
};

const setTransactionData = (historyExists: boolean) => {
  mockTxGet.mockImplementation((ref: string) => {
    if (ref === `challengeHistory/${UID}_${DAY}`) {
      return historyExists
        ? snap({ challengeId: 'h1', pointsEarned: 15, bonusPoints: 0 })
        : missing();
    }
    if (ref === `streaks/${UID}`) return snap(streakRecord);
    if (ref === `users/${UID}`) return snap({ totalPoints: 40 });
    if (ref === `achievements/${UID}`) return snap({ uid: UID, unlocked: {}, updatedAt: DAY });
    return { docs: [] };
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date('2026-07-13T12:00:00.000Z') });
  mockTxSet.mockResolvedValue(undefined);
  mockGetDocs.mockResolvedValue({ docs: [], empty: true });
  mockRunTransaction.mockImplementation(async (_db: unknown, cb: (tx: unknown) => unknown) =>
    cb({ get: mockTxGet, set: mockTxSet, update: jest.fn(), delete: jest.fn() }),
  );
  (getChallengeById as jest.Mock).mockReturnValue({
    id: 'h1',
    title: 'Walk',
    description: 'Walk outside',
    points: 15,
    category: 'health',
    difficulty: 'easy',
    duration: 10,
  });
  mockCalculateStreakUpdate.mockImplementation(() => ({
    record: streakRecord,
    milestoneBonus: 0,
    wasReset: false,
    alreadyCounted: false,
  }));
  mockCalculateAchievementUnlock.mockReturnValue({
    record: { uid: UID, unlocked: {}, updatedAt: DAY },
    newlyUnlocked: [],
    bonusXP: 0,
  });
  setTransactionData(false);
});

afterEach(() => jest.useRealTimers());

describe('completeChallenge transaction', () => {
  it('performs the completion inside a Firestore transaction', async () => {
    await completeChallenge(UID, 'h1');

    expect(mockRunTransaction).toHaveBeenCalledTimes(1);
  });

  it('does not write anything when today’s history entry already exists', async () => {
    setTransactionData(true);

    await completeChallenge(UID, 'h1');

    expect(mockTxSet).not.toHaveBeenCalled();
  });

  it('evaluates achievements with the current completion included', async () => {
    await completeChallenge(UID, 'h1');

    const input = mockCalculateAchievementUnlock.mock.calls[0]?.[1] as {
      allCompletions: Array<{ challengeId: string }>;
    };
    expect(input.allCompletions.some((c) => c.challengeId === 'h1')).toBe(true);
  });
});

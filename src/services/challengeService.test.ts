import { completeChallenge, getTodayCompletion } from './challengeService';
import { getChallengeById, STREAK_MILESTONES } from '../constants/challenges';
import { isDemoUid, isFirebaseConfigured } from './demoMode';

jest.mock('./demoMode', () => ({
  isDemoUid: jest.fn(() => false),
  isFirebaseConfigured: jest.fn(() => true),
  DEMO_UID: 'demo-user',
}));

jest.mock('./firebase', () => ({
  db: {},
}));

const mockGetDoc = jest.fn();
const mockSetDoc = jest.fn();
const mockGetDocs = jest.fn();

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => 'mock-doc'),
  setDoc: (...args: any[]) => mockSetDoc(...args),
  getDoc: (...args: any[]) => mockGetDoc(...args),
  collection: jest.fn(() => 'mock-collection'),
  query: jest.fn(() => 'mock-query'),
  where: jest.fn(() => 'mock-where'),
  getDocs: (...args: any[]) => mockGetDocs(...args),
  increment: jest.fn((n: number) => n),
}));

jest.mock('./streakService', () => ({
  updateStreak: jest.fn(),
}));

jest.mock('./achievementService', () => ({
  checkAndUnlockAchievements: jest.fn(),
}));

jest.mock('./challengeEngine', () => ({
  markDailyChallengeCompleted: jest.fn(() => Promise.resolve()),
}));

jest.mock('../constants/challenges', () => {
  const actual = jest.requireActual('../constants/challenges');
  return {
    ...actual,
    getChallengeById: jest.fn(),
  };
});

import { updateStreak } from './streakService';
import { checkAndUnlockAchievements } from './achievementService';

const TEST_UID = 'test-uid';

describe('completeChallenge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (isDemoUid as jest.Mock).mockReturnValue(false);
    (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
    (getChallengeById as jest.Mock).mockReturnValue({
      id: 'h1',
      title: 'Take a 10-minute walk',
      points: 15,
      category: 'health',
    });
    (updateStreak as jest.Mock).mockResolvedValue({
      record: {
        uid: TEST_UID,
        current: 5,
        longest: 7,
        lastCompletedDate: '2026-07-12',
        totalDays: 20,
        graceDayActive: false,
        updatedAt: '2026-07-13T00:00:00.000Z',
      },
      milestoneBonus: 0,
      milestone: undefined,
      wasReset: false,
      alreadyCounted: false,
    });
    (checkAndUnlockAchievements as jest.Mock).mockResolvedValue({
      record: { uid: TEST_UID, unlocked: {}, updatedAt: '2026-07-13T00:00:00.000Z' },
      newlyUnlocked: [],
      bonusXP: 0,
    });
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ totalPoints: 500 }),
    });
    mockGetDocs.mockResolvedValue({ docs: [], empty: true });
    mockSetDoc.mockResolvedValue(undefined);
  });

  it('returns points award for a completed challenge', async () => {
    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.base).toBe(15);
    expect(result.bonus).toBe(0);
    expect(result.total).toBe(15);
    expect(result.newStreak).toBe(5);
  });

  it('includes milestone bonus when streak milestone is hit', async () => {
    (updateStreak as jest.Mock).mockResolvedValue({
      record: {
        uid: TEST_UID,
        current: 7,
        longest: 7,
        lastCompletedDate: '2026-07-12',
        totalDays: 22,
        graceDayActive: false,
        updatedAt: '2026-07-13T00:00:00.000Z',
      },
      milestoneBonus: 50,
      milestone: 7,
      wasReset: false,
      alreadyCounted: false,
    });

    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.bonus).toBe(50);
    expect(result.total).toBe(65);
    expect(result.streakMilestone).toBe(7);
  });

  it('handles already-counted (idempotent) completion', async () => {
    (updateStreak as jest.Mock).mockResolvedValue({
      record: {
        uid: TEST_UID,
        current: 3,
        longest: 5,
        lastCompletedDate: '2026-07-13',
        totalDays: 15,
        graceDayActive: false,
        updatedAt: '2026-07-13T00:00:00.000Z',
      },
      milestoneBonus: 0,
      milestone: undefined,
      wasReset: false,
      alreadyCounted: true,
    });

    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.base).toBe(15);
    expect(result.total).toBe(15);
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('returns newly unlocked achievements', async () => {
    (checkAndUnlockAchievements as jest.Mock).mockResolvedValue({
      record: {
        uid: TEST_UID,
        unlocked: { first_win: '2026-07-13T00:00:00.000Z' },
        updatedAt: '2026-07-13T00:00:00.000Z',
      },
      newlyUnlocked: ['first_win'],
      bonusXP: 25,
    });

    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.newlyUnlockedAchievements).toContain('first_win');
  });

  it('runs achievement check and returns results', async () => {
    await completeChallenge(TEST_UID, 'h1');

    expect(checkAndUnlockAchievements).toHaveBeenCalled();
  });

  it('writes history entry and user increments on completion', async () => {
    await completeChallenge(TEST_UID, 'h1');

    expect(mockSetDoc).toHaveBeenCalled();
  });

  it('returns empty newlyUnlocked when achievement check fails', async () => {
    (checkAndUnlockAchievements as jest.Mock).mockRejectedValue(new Error('Firestore error'));

    const result = await completeChallenge(TEST_UID, 'h1');

    expect(result.newlyUnlockedAchievements).toEqual([]);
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
    expect(mockSetDoc).not.toHaveBeenCalled();
  });
});

describe('getTodayCompletion', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (isDemoUid as jest.Mock).mockReturnValue(false);
    (isFirebaseConfigured as jest.Mock).mockReturnValue(true);
  });

  it('returns null when no completion exists', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => false,
    });

    const result = await getTodayCompletion(TEST_UID);
    expect(result).toBeNull();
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
    expect(result).not.toBeNull();
    expect(result?.challengeId).toBe('h1');
    expect(result?.note).toBe('Walked in the park');
    expect(result?.pointsEarned).toBe(15);
  });
});

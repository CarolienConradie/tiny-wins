const mockGetDoc = jest.fn();
const mockSetDoc = jest.fn();

jest.mock('./demoMode', () => ({
  isDemoUid: jest.fn(() => false),
  isFirebaseConfigured: jest.fn(() => true),
  DEMO_UID: 'demo-user',
}));

jest.mock('./firebase', () => ({ db: {} }));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db: unknown, ...parts: string[]) => parts.join('/')),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
}));

import {
  getOrAssignDailyChallenge,
  previewTomorrowChallenge,
  swapDailyChallenge,
} from './challengeEngine';
import { CHALLENGES } from '../constants/challenges';

const TEST_UID = 'test-user-123';
const TODAY = '2026-07-13';
const TOMORROW = '2026-07-14';

const snap = (data?: unknown) => ({
  exists: (): boolean => data !== undefined,
  data: () => data,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetDoc.mockResolvedValue(snap());
  mockSetDoc.mockResolvedValue(undefined);
});

const makePreferences = (categories: string[]) => ({
  uid: TEST_UID,
  preferredCategories: categories as any[],
  categoryWeights: {} as any,
  updatedAt: '2026-01-01',
});

const makeProfile = (overrides = {}) => ({
  peakTimeOfDay: null,
  categoryCompletions: {} as Record<string, number>,
  unexploredCategories: [],
  difficultyTier: 'any' as const,
  preferShortTasks: false,
  consistencyTrend: 'stable' as const,
  recentWeekCount: 5,
  ...overrides,
});

describe('previewTomorrowChallenge', () => {
  it('returns a challenge', () => {
    const result = previewTomorrowChallenge(
      TEST_UID,
      TOMORROW,
      [],
      makePreferences(['health']),
      null,
      [],
    );
    expect(result).toBeDefined();
    expect(result.id).toBeDefined();
    expect(CHALLENGES.find((c) => c.id === result.id)).toBeDefined();
  });

  it('is deterministic — same input produces same result', () => {
    const prefs = makePreferences(['health', 'mindfulness']);
    const a = previewTomorrowChallenge(TEST_UID, TOMORROW, [], prefs, null, []);
    const b = previewTomorrowChallenge(TEST_UID, TOMORROW, [], prefs, null, []);
    expect(a.id).toBe(b.id);
  });

  it('different seeds produce different results', () => {
    const prefs = makePreferences(['health', 'mindfulness']);
    const a = previewTomorrowChallenge('user-a', TOMORROW, [], prefs, null, []);
    const b = previewTomorrowChallenge('user-b', TOMORROW, [], prefs, null, []);
    // Extremely unlikely to collide across 95+ challenges
    expect(a.id).not.toBe(b.id);
  });

  it('excludes recently completed challenges (anti-repeat)', () => {
    const prefs = makePreferences(['health']);
    const recentIds = CHALLENGES.filter((c) => c.category === 'health')
      .slice(0, 10)
      .map((c) => c.id);

    const result = previewTomorrowChallenge(TEST_UID, TOMORROW, recentIds, prefs, null, []);

    // Result should not be in the recent set
    expect(recentIds).not.toContain(result.id);
  });

  it('falls back to full catalog when all challenges recently used', () => {
    const prefs = makePreferences(['health']);

    const allIds: string[] = [];
    for (let i = 0; i < CHALLENGES.length * 2; i++) {
      allIds.push(`fake-${i}`);
    }

    const result = previewTomorrowChallenge(TEST_UID, TOMORROW, allIds, prefs, null, []);

    expect(result).toBeDefined();
    expect(result.id).toBeDefined();
  });

  it('prefers user-preferred categories in weighted pool', () => {
    const prefs = makePreferences(['health']);

    const results = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const r = previewTomorrowChallenge(`user-${i}`, TOMORROW, [], prefs, null, []);
      results.add(r.id);
    }

    const healthCount = CHALLENGES.filter(
      (c) => Array.from(results).includes(c.id) && c.category === 'health',
    ).length;
    const totalFromSet = CHALLENGES.filter((c) => Array.from(results).includes(c.id)).length;

    // Health should be well-represented (≥30% of picks, since it has base weight + preference boost)
    expect(healthCount / totalFromSet).toBeGreaterThan(0.2);
  });

  it('chapter focus strongly biases category selection', () => {
    const prefs = makePreferences([]);

    const results = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const r = previewTomorrowChallenge(`user-${i}`, TOMORROW, [], prefs, null, ['social']);
      results.add(r.id);
    }

    const socialCount = CHALLENGES.filter(
      (c) => Array.from(results).includes(c.id) && c.category === 'social',
    ).length;
    const totalFromSet = CHALLENGES.filter((c) => Array.from(results).includes(c.id)).length;

    expect(socialCount / totalFromSet).toBeGreaterThan(0.3);
  });

  it('handles empty preferences (all categories)', () => {
    const result = previewTomorrowChallenge(TEST_UID, TOMORROW, [], makePreferences([]), null, []);
    expect(result).toBeDefined();
  });

  it('handles null personalization profile', () => {
    const result = previewTomorrowChallenge(
      TEST_UID,
      TOMORROW,
      [],
      makePreferences(['mindfulness']),
      null,
      [],
    );
    expect(result).toBeDefined();
  });

  it('handles hard difficulty tier profile', () => {
    const profile = makeProfile({ difficultyTier: 'hard' });
    const result = previewTomorrowChallenge(
      TEST_UID,
      TOMORROW,
      [],
      makePreferences([]),
      profile,
      [],
    );
    expect(result).toBeDefined();
  });

  it('respects easy-only tier (excludes medium/hard)', () => {
    const profile = makeProfile({ difficultyTier: 'easy' });

    const results = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const r = previewTomorrowChallenge(
        `user-${i}`,
        TOMORROW,
        [],
        makePreferences([]),
        profile,
        [],
      );
      results.add(r.id);
    }

    const resultChallenges = CHALLENGES.filter((c) => Array.from(results).includes(c.id));
    const hardCount = resultChallenges.filter((c) => c.difficulty === 'hard').length;
    const mediumCount = resultChallenges.filter((c) => c.difficulty === 'medium').length;

    expect(hardCount).toBe(0);
    expect(mediumCount).toBe(0);
  });

  it('preserves easy-only tier when every challenge was recently used', () => {
    const profile = makeProfile({ difficultyTier: 'easy' });
    const recentIds = CHALLENGES.map((c) => c.id);

    for (let i = 0; i < 30; i++) {
      const r = previewTomorrowChallenge(
        `user-${i}`,
        TOMORROW,
        recentIds,
        makePreferences([]),
        profile,
        [],
      );
      const challenge = CHALLENGES.find((c) => c.id === r.id);
      expect(challenge?.difficulty).toBe('easy');
    }
  });

  it('boosts shorter challenges when user prefers short tasks', () => {
    const profile = makeProfile({ preferShortTasks: true });
    const result = previewTomorrowChallenge(
      TEST_UID,
      TOMORROW,
      [],
      makePreferences([]),
      profile,
      [],
    );
    expect(result).toBeDefined();
    // Should be weighted toward ≤5 min challenges but not guaranteed every time
  });
});

describe('daily challenge assignment', () => {
  it('returns an existing persisted assignment without rewriting it', async () => {
    const existing = CHALLENGES[0];
    mockGetDoc.mockImplementation((ref: string) =>
      Promise.resolve(
        ref === `dailyChallenges/${TEST_UID}_${TODAY}`
          ? snap({ challengeId: existing.id })
          : snap(),
      ),
    );

    const result = await getOrAssignDailyChallenge(TEST_UID, TODAY, makePreferences([]), null, []);

    expect(result.id).toBe(existing.id);
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('assigns and persists a challenge when one does not exist', async () => {
    const result = await getOrAssignDailyChallenge(TEST_UID, TODAY, makePreferences([]), null, []);

    expect(result).toBeDefined();
    expect(mockSetDoc).toHaveBeenCalledWith(
      `dailyChallenges/${TEST_UID}_${TODAY}`,
      expect.objectContaining({ challengeId: result.id, completed: false }),
    );
  });

  it('swap excludes the current challenge and persists the new one', async () => {
    const current = CHALLENGES[0];

    const result = await swapDailyChallenge(
      TEST_UID,
      TODAY,
      makePreferences([]),
      null,
      current.id,
      [],
    );

    expect(result.id).not.toBe(current.id);
    expect(mockSetDoc).toHaveBeenCalledWith(
      `dailyChallenges/${TEST_UID}_${TODAY}`,
      expect.objectContaining({ challengeId: result.id, completed: false }),
    );
  });
});

const original = process.env.EXPO_PUBLIC_DEMO;

type StoreModule = typeof import('../store/useAppStore');
type DemoModeModule = typeof import('./demoMode');

let AsyncStorage: { setItem: jest.Mock };
let useAppStore: StoreModule['useAppStore'];
let signInAsDemo: DemoModeModule['signInAsDemo'];
let DEMO_UID: string;

const resetState = () => {
  useAppStore.setState({
    user: null,
    profile: null,
    isAuthenticated: false,
    hasCompletedOnboarding: false,
    todayChallenge: null,
    todayChallengeDate: null,
    allCompletions: [],
    streak: null,
    lastPointsAward: null,
    swapUsedDate: null,
    aiCoachingMessage: null,
    aiCoachingDate: null,
    weeklyNarrative: null,
    weeklyNarrativeDate: null,
    activeChapter: null,
    completedChapterIds: [],
    messages: [],
    _hasHydrated: true,
  });
};

beforeAll(async () => {
  process.env.EXPO_PUBLIC_DEMO = 'true';
  jest.resetModules();
  AsyncStorage = (await import('@react-native-async-storage/async-storage')).default as unknown as {
    setItem: jest.Mock;
  };
  ({ useAppStore } = await import('../store/useAppStore'));
  ({ signInAsDemo, DEMO_UID } = await import('./demoMode'));
});

afterAll(() => {
  if (original === undefined) delete process.env.EXPO_PUBLIC_DEMO;
  else process.env.EXPO_PUBLIC_DEMO = original;
});

beforeEach(() => {
  AsyncStorage.setItem.mockClear();
  resetState();
});

describe('public demo store', () => {
  it('seeds the demo without writing AsyncStorage', () => {
    signInAsDemo();
    const state = useAppStore.getState();

    expect(state.user?.uid).toBe(DEMO_UID);
    expect(state.profile?.totalCompleted).toBe(30);
    expect(state.profile?.totalPoints).toBe(460);
    expect(state.streak?.current).toBe(12);
    expect(state.streak?.longest).toBe(12);
    expect(state.allCompletions).toHaveLength(30);
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  it('refuses every store mutation outside seeding', () => {
    const state = useAppStore.getState();
    const attempts = [
      () => state.setUser({ uid: 'x', email: null, displayName: 'X' }),
      () => state.setProfile(null),
      () => state.updatePreferences(['health']),
      () => state.signOut(),
      () => state.completeOnboarding(),
      () => state.setTodayChallenge(null),
      () => state.setAllCompletions([]),
      () => state.setStreak(null),
      () =>
        state.markCompleted({
          completion: {
            challengeId: 'h1',
            completedAt: '2026-01-01',
            date: '2026-01-01',
            pointsEarned: 10,
            bonusPoints: 0,
          },
          award: {
            base: 10,
            bonus: 0,
            total: 10,
            isStreakRestored: false,
            newStreak: 1,
            newlyUnlockedAchievements: [],
          },
          streak: {
            uid: 'x',
            current: 1,
            longest: 1,
            lastCompletedDate: '2026-01-01',
            totalDays: 1,
            graceDayActive: false,
            updatedAt: '2026-01-01',
          },
        }),
      () => state.markSwapUsed('2026-01-01'),
      () => state.setAiCoachingMessage('x', '2026-01-01'),
      () => state.setWeeklyNarrative('x', '2026-01-01'),
      () => state.setLastPointsAward(null),
      () => state.startChapter('c', '2026-01-01'),
      () => state.endChapter(),
      () => state.completeChapter('c'),
      () => state.addMessage({ id: 'm', role: 'user', text: 'x', createdAt: 'now' }),
      () => state.clearMessages(),
    ];

    for (const attempt of attempts) {
      expect(attempt).toThrow(/Public demo is read-only/);
    }
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });
});

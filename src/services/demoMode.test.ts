import {
  isDemoUid,
  isDemoCredentials,
  DEMO_UID,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_PROFILE,
  signInAsDemo,
} from './demoMode';
import { selectTodayCompletion } from '../store/challengeStore';
import { useAppStore } from '../store/useAppStore';
import { todayStr } from '../utils/date';
import { summarizeProgress, weekOf } from './progressService';

beforeEach(() => {
  useAppStore.setState({
    user: null,
    profile: null,
    isAuthenticated: false,
    todayChallenge: null,
    allCompletions: [],
    streak: null,
    activeChapter: null,
    completedChapterIds: [],
  });
});

describe('isDemoUid', () => {
  it('returns true for demo UID', () => {
    expect(isDemoUid(DEMO_UID)).toBe(true);
  });

  it('returns false for other UIDs', () => {
    expect(isDemoUid('real-user-123')).toBe(false);
  });

  it('returns false for null/undefined', () => {
    expect(isDemoUid(null)).toBe(false);
    expect(isDemoUid(undefined)).toBe(false);
  });
});

describe('isDemoCredentials', () => {
  it('returns true for demo email and password', () => {
    expect(isDemoCredentials(DEMO_EMAIL, DEMO_PASSWORD)).toBe(true);
  });

  it('is case-insensitive for email', () => {
    expect(isDemoCredentials('DEMO@EXAMPLE.COM', DEMO_PASSWORD)).toBe(true);
  });

  it('returns false for wrong password', () => {
    expect(isDemoCredentials(DEMO_EMAIL, 'wrong')).toBe(false);
  });

  it('returns false for unknown email', () => {
    expect(isDemoCredentials('other@example.com', DEMO_PASSWORD)).toBe(false);
  });
});

describe('DEMO_PROFILE', () => {
  it('has the expected structure', () => {
    expect(DEMO_PROFILE.uid).toBe(DEMO_UID);
    expect(DEMO_PROFILE.email).toBe(DEMO_EMAIL);
    expect(DEMO_PROFILE.displayName).toBe('Alex');
    expect(DEMO_PROFILE.preferredCategories).toContain('health');
    expect(DEMO_PROFILE.totalCompleted).toBeGreaterThan(0);
  });
});

describe('signInAsDemo', () => {
  it('sets auth store with demo user and profile', () => {
    signInAsDemo();

    const state = useAppStore.getState();
    expect(state.user?.uid).toBe(DEMO_UID);
    expect(state.profile?.displayName).toBe('Alex');
    expect(state.profile?.totalCompleted).toBeGreaterThan(0);
  });

  it('seeds challenge store with completions and streak', () => {
    signInAsDemo();

    const state = useAppStore.getState();
    expect(state.allCompletions).toHaveLength(30);
    expect(state.profile?.totalCompleted).toBe(30);
    expect(state.profile?.totalPoints).toBe(460);
    // 460 from wins, plus what its ten badges are worth.
    expect(summarizeProgress(state.allCompletions, state.streak).totalPoints).toBe(755);
    expect(weekOf(state.allCompletions, todayStr())).toHaveLength(6);
    expect(state.streak?.current).toBe(12);
    expect(state.streak?.longest).toBe(12);
    expect(state.todayChallenge).not.toBeNull();
  });

  it('starts an active chapter', () => {
    signInAsDemo();

    const state = useAppStore.getState();
    expect(state.activeChapter).not.toBeNull();
  });

  it('leaves today open to complete', () => {
    signInAsDemo();

    const state = useAppStore.getState();
    expect(selectTodayCompletion(state)).toBeNull();
  });
});

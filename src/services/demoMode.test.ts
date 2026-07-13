import {
  isDemoUid,
  isDemoCredentials,
  DEMO_UID,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_PROFILE,
  signInAsDemo,
} from './demoMode';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { useChapterStore } from '../store/chapterStore';

beforeEach(() => {
  useAuthStore.setState({ user: null, profile: null });
  useChallengeStore.setState({
    todayChallenge: null,
    todayCompletion: null,
    weekCompletions: [],
    allCompletions: [],
    streak: null,
  });
  useChapterStore.setState({ activeChapter: null, completedChapterIds: [] });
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

    const auth = useAuthStore.getState();
    expect(auth.user?.uid).toBe(DEMO_UID);
    expect(auth.profile?.displayName).toBe('Alex');
    expect(auth.profile?.totalCompleted).toBeGreaterThan(0);
  });

  it('seeds challenge store with completions and streak', () => {
    signInAsDemo();

    const cs = useChallengeStore.getState();
    expect(cs.allCompletions.length).toBeGreaterThanOrEqual(30);
    expect(cs.weekCompletions.length).toBeGreaterThan(0);
    expect(cs.streak?.current).toBe(12);
    expect(cs.todayChallenge).not.toBeNull();
  });

  it('starts an active chapter', () => {
    signInAsDemo();

    const chapter = useChapterStore.getState();
    expect(chapter.activeChapter).not.toBeNull();
  });

  it('sets todayCompletion to null (fresh day)', () => {
    signInAsDemo();

    const cs = useChallengeStore.getState();
    expect(cs.todayCompletion).toBeNull();
  });
});

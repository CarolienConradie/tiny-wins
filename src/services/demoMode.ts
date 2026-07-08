import { UserProfile, CompletedChallenge, StreakRecord } from '../types';
import { CHALLENGES } from '../constants/challenges';
import { LIFE_CHAPTERS } from '../constants/chapters';
import { useAuthStore } from '../store/authStore';
import { useChallengeStore } from '../store/challengeStore';
import { useChapterStore } from '../store/chapterStore';

export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'password';
export const DEMO_UID = 'demo-user';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** True when the required Firebase env vars are populated. */
export const isFirebaseConfigured = (): boolean =>
  !!(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

/** True when the current signed-in user is the local demo account. */
export const isDemoUid = (uid: string | null | undefined): boolean => uid === DEMO_UID;

// ─── Demo user profile ────────────────────────────────────────────────────

const daysAgo = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
};

const isoAt = (dayOffset: number, hour: number, minute = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() - dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const DEMO_NOTES: Record<string, string> = {
  h1: 'Walked the loop by the park — spotted a heron.',
  h3: 'Neck felt tight after yesterday. Better after.',
  m1: 'Ten breaths at the desk. Reset.',
  m2: 'Wrote three things — coffee, sun, quiet.',
  p1: 'Cleared the desk. Inbox next.',
  s1: 'Called mum. She was in the garden.',
  e1: 'Refilled the bottle instead of a new one.',
};

const CATEGORY_ROTATION = ['health', 'mindfulness', 'productivity', 'social', 'health', 'environment', 'mindfulness'] as const;

/** Pseudo-random but stable pick from the challenge catalog for a given date. */
const pickChallenge = (dayOffset: number): (typeof CHALLENGES)[number] => {
  const cat = CATEGORY_ROTATION[dayOffset % CATEGORY_ROTATION.length];
  const inCat = CHALLENGES.filter(c => c.category === cat && c.difficulty !== 'hard');
  return inCat[dayOffset % inCat.length];
};

/**
 * Build ~55 days of realistic completion history:
 *  - Recent 12 days: solid daily completions (active streak of 12)
 *  - Day 13: gap (grace day burned)
 *  - Days 14–20: another 5-day run
 *  - Days 21–55: sparse but present, ~3-4 per week
 * Total ~40 completions — enough to unlock insights, personalization, and
 * make Progress screen feel alive.
 */
const buildDemoCompletions = (): CompletedChallenge[] => {
  const out: CompletedChallenge[] = [];
  const push = (dayOffset: number, hour: number) => {
    const ch = pickChallenge(dayOffset);
    const streakAt = dayOffset < 12 ? 12 - dayOffset : 0;
    const bonus = streakAt > 0 && streakAt % 7 === 0 ? 50 : 0;
    out.push({
      challengeId: ch.id,
      completedAt: isoAt(dayOffset, hour),
      date: daysAgo(dayOffset),
      note: DEMO_NOTES[ch.id],
      pointsEarned: ch.points,
      bonusPoints: bonus,
    });
  };

  // Recent 12-day streak (skipping today so the user can complete it fresh)
  for (let d = 1; d <= 12; d++) push(d, 8 + (d % 4));

  // Days 14–20: another run of 5 (13 is the gap)
  for (let d = 14; d <= 18; d++) push(d, 20 - (d % 3));

  // Sparse background
  const sparse = [22, 24, 25, 28, 31, 33, 36, 39, 42, 45, 48, 51, 54];
  for (const d of sparse) push(d, 9 + (d % 6));

  return out.sort((a, b) => b.date.localeCompare(a.date));
};

export const DEMO_PROFILE: UserProfile = {
  uid: DEMO_UID,
  email: DEMO_EMAIL,
  displayName: 'Alex',
  preferredCategories: ['health', 'mindfulness', 'productivity'],
  createdAt: new Date(Date.now() - 60 * 86400e3).toISOString(),
  totalCompleted: 40,
  totalPoints: 780,
};

/**
 * Sign the user in as the local demo account.
 * Seeds auth, challenge, and chapter stores with rich data so every screen
 * has something to show. Never touches Firebase.
 */
export const signInAsDemo = (): void => {
  const completions = buildDemoCompletions();
  const totalPoints = completions.reduce((s, c) => s + c.pointsEarned + c.bonusPoints, 0);
  const totalCompleted = completions.length;

  // Auth store
  const auth = useAuthStore.getState();
  auth.setUser({ uid: DEMO_UID, email: DEMO_EMAIL, displayName: DEMO_PROFILE.displayName });
  auth.setProfile({
    ...DEMO_PROFILE,
    totalCompleted,
    totalPoints,
  });

  // Challenge store
  const streak: StreakRecord = {
    uid: DEMO_UID,
    current: 12,
    longest: 18,
    lastCompletedDate: daysAgo(1),
    totalDays: totalCompleted,
    graceDayActive: false,
    updatedAt: new Date().toISOString(),
  };

  const weekCutoff = daysAgo(7);
  const week = completions.filter(c => c.date >= weekCutoff);

  const cs = useChallengeStore.getState();
  cs.setAllCompletions(completions);
  cs.setWeekCompletions(week);
  cs.setStreak(streak);
  cs.setTodayCompletion(null);
  // Today's challenge — pick a fresh one from a preferred category
  const todaysPick = CHALLENGES.find(c => c.category === 'mindfulness' && c.difficulty === 'easy')
    ?? CHALLENGES[0];
  cs.setTodayChallenge(todaysPick);

  // Chapter store — active chapter, started 4 days ago so progress shows
  const chapter = LIFE_CHAPTERS[0];
  if (chapter) {
    useChapterStore.getState().startChapter(chapter.id, daysAgo(4));
  }
};

/**
 * True when the given email/password matches the demo account.
 * Password check is case-sensitive; email is normalized before compare.
 */
export const isDemoCredentials = (email: string, password: string): boolean =>
  email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD;

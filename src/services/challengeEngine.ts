/**
 * Challenge Engine
 *
 * Assigns one challenge per user per day with:
 * - Category weighting from user preferences (manual, set during onboarding)
 * - Adaptive weighting from PersonalizationProfile (data-driven)
 *   · difficulty tier  — easy-only pool when user is struggling (< 4 / 14 days)
 *   · short-task boost — extra weight for ≤5 min challenges when preferred
 *   · unexplored nudge — gentle boost for categories not yet tried
 * - Anti-repeat window (7 days)
 * - Deterministic fallback via date+uid seed (consistent across devices)
 * - Firestore persistence so all devices see the same daily challenge
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { CHALLENGES } from '../constants/challenges';
import { isDemoUid, isFirebaseConfigured } from './demoMode';
import { assertWritable } from './publicDemo';
import {
  Category,
  Challenge,
  DailyChallenge,
  PersonalizationProfile,
  UserPreferences,
} from '../types';
import { previousDateKeys } from '../utils/date';

const ANTI_REPEAT_DAYS = 7;

// ─── Helpers ──────────────────────────────────────────────────────────────

const dateKey = (uid: string, date: string) => `${uid}_${date}`;

/** Numeric seed from a string — deterministic, device-consistent */
const strSeed = (s: string): number =>
  s.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) >>> 0, 0);

// ─── Fetch recent used challenge IDs ──────────────────────────────────────

const getRecentChallengeIds = async (uid: string, date: string): Promise<Set<string>> => {
  if (isDemoUid(uid) || !isFirebaseConfigured()) return new Set();

  const dates = previousDateKeys(date, ANTI_REPEAT_DAYS);
  const ids = new Set<string>();

  await Promise.all(
    dates.map(async (d) => {
      const snap = await getDoc(doc(db, 'dailyChallenges', dateKey(uid, d)));
      if (snap.exists()) ids.add(snap.data().challengeId as string);
    }),
  );

  return ids;
};

// ─── Compute per-challenge weight ─────────────────────────────────────────

const challengeWeight = (
  challenge: Challenge,
  preferred: Set<Category>,
  profile: PersonalizationProfile | null,
  chapterFocus: Set<Category>,
): number => {
  let w = 1;

  // User-set category preference (highest signal — explicit choice)
  if (preferred.size === 0 || preferred.has(challenge.category)) w += 2;

  // Active Life Chapter — strongly bias toward the chapter's theme.
  // An empty focus set means a balanced chapter, so it adds no bias.
  if (chapterFocus.size > 0 && chapterFocus.has(challenge.category)) w += 5;

  if (profile) {
    if (profile.difficultyTier === 'easy') {
      // Struggling: exclude medium and hard
      if (challenge.difficulty === 'medium') return 0;
      if (challenge.difficulty === 'hard') return 0;
    } else if (profile.difficultyTier === 'any') {
      // Normal: exclude hard challenges — not yet earned
      if (challenge.difficulty === 'hard') return 0;
    } else if (profile.difficultyTier === 'hard') {
      // Experienced: boost hard challenges, keep all difficulties available
      if (challenge.difficulty === 'hard') w += 2;
    }

    // Short-task affinity: boost tasks ≤5 min when the user tends to complete shorter ones
    if (profile.preferShortTasks && challenge.durationMinutes <= 5) w += 1;

    // Discovery nudge: gently surface unexplored categories
    if (profile.unexploredCategories.includes(challenge.category)) w += 1;
  } else {
    // No profile yet — never surface hard challenges to new users
    if (challenge.difficulty === 'hard') return 0;
  }

  return Math.max(w, 1);
};

// ─── Build weighted pool ───────────────────────────────────────────────────

const buildPool = (
  recentIds: Set<string>,
  preferredCategories: Category[],
  profile: PersonalizationProfile | null,
  chapterFocus: Category[] = [],
): Challenge[] => {
  const preferred = new Set(preferredCategories);
  const focus = new Set(chapterFocus);

  const weightedPool = (challenges: Challenge[]): Challenge[] => {
    const pool: Challenge[] = [];
    for (const challenge of challenges) {
      const w = challengeWeight(challenge, preferred, profile, focus);
      for (let i = 0; i < w; i++) pool.push(challenge);
    }
    return pool;
  };

  const unseen = weightedPool(CHALLENGES.filter((c) => !recentIds.has(c.id)));
  if (unseen.length > 0) return unseen;

  const relaxed = weightedPool(CHALLENGES);
  return relaxed.length > 0 ? relaxed : [...CHALLENGES];
};

// ─── Public API ───────────────────────────────────────────────────────────

/**
 * Returns today's challenge for a user.
 * - Reads Firestore first so all devices agree.
 * - If not yet assigned, generates one using the weighted pool, persists it.
 */
export const getOrAssignDailyChallenge = async (
  uid: string,
  date: string,
  preferences: UserPreferences | null,
  personalization?: PersonalizationProfile | null,
  chapterFocus: Category[] = [],
): Promise<Challenge> => {
  assertWritable('getOrAssignDailyChallenge');
  const localOnly = isDemoUid(uid) || !isFirebaseConfigured();

  if (!localOnly) {
    const ref = doc(db, 'dailyChallenges', dateKey(uid, date));
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as DailyChallenge;
      const challenge = CHALLENGES.find((c) => c.id === data.challengeId);
      if (challenge) return challenge;
    }
  }

  const preferredCategories = preferences?.preferredCategories ?? [];
  const recentIds = await getRecentChallengeIds(uid, date);
  const pool = buildPool(recentIds, preferredCategories, personalization ?? null, chapterFocus);

  // Deterministic pick: same seed on every device for the same user+date
  const seed = strSeed(uid + date);
  const selected = pool[seed % pool.length];

  if (localOnly) return selected;

  const assignment: DailyChallenge = {
    uid,
    date,
    challengeId: selected.id,
    assignedAt: new Date().toISOString(),
    completed: false,
  };
  await setDoc(doc(db, 'dailyChallenges', dateKey(uid, date)), assignment);
  return selected;
};

/**
 * Swaps today's challenge for a different one (one-time daily re-roll).
 * Picks from the same weighted pool but excludes the current challenge.
 * Overwrites the dailyChallenges Firestore doc.
 */
export const swapDailyChallenge = async (
  uid: string,
  date: string,
  preferences: UserPreferences | null,
  personalization: PersonalizationProfile | null,
  currentChallengeId: string,
  chapterFocus: Category[] = [],
): Promise<Challenge> => {
  assertWritable('swapDailyChallenge');
  const preferredCategories = preferences?.preferredCategories ?? [];
  const recentIds = await getRecentChallengeIds(uid, date);
  // Also exclude the current challenge so the swap always gives something different
  recentIds.add(currentChallengeId);

  const pool = buildPool(recentIds, preferredCategories, personalization, chapterFocus);
  const seed = strSeed(uid + date + 'swap');
  const selected = pool[seed % pool.length];

  if (isDemoUid(uid) || !isFirebaseConfigured()) return selected;

  const assignment: DailyChallenge = {
    uid,
    date,
    challengeId: selected.id,
    assignedAt: new Date().toISOString(),
    completed: false,
  };
  await setDoc(doc(db, 'dailyChallenges', dateKey(uid, date)), assignment);
  return selected;
};

/**
 * Peeks at tomorrow's challenge without writing to Firestore.
 * Uses local completion history for anti-repeat — may differ slightly
 * from the real assignment, but accurate enough for a preview.
 */
export const previewTomorrowChallenge = (
  uid: string,
  tomorrowDate: string,
  recentCompletedIds: string[],
  preferences: UserPreferences | null,
  personalization: PersonalizationProfile | null,
  chapterFocus: Category[] = [],
): Challenge => {
  const recentIds = new Set(recentCompletedIds);
  const preferredCategories = preferences?.preferredCategories ?? [];
  const pool = buildPool(recentIds, preferredCategories, personalization, chapterFocus);
  const seed = strSeed(uid + tomorrowDate);
  return pool[seed % pool.length];
};

/**
 * Marks the daily challenge document as completed (lightweight flag).
 * The canonical completion record lives in challengeHistory.
 */
export const markDailyChallengeCompleted = async (
  uid: string,
  date: string,
  completedAt: string,
): Promise<void> => {
  assertWritable('markDailyChallengeCompleted');
  if (isDemoUid(uid) || !isFirebaseConfigured()) return;
  await setDoc(
    doc(db, 'dailyChallenges', dateKey(uid, date)),
    { completed: true, completedAt },
    { merge: true },
  );
};

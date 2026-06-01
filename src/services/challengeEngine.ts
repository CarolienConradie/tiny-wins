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
import {
  Category,
  Challenge,
  DailyChallenge,
  PersonalizationProfile,
  UserPreferences,
} from '../types';

const ANTI_REPEAT_DAYS = 7;

// ─── Helpers ──────────────────────────────────────────────────────────────

const dateKey = (uid: string, date: string) => `${uid}_${date}`;

/** Numeric seed from a string — deterministic, device-consistent */
const strSeed = (s: string): number =>
  s.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) >>> 0, 0);

/** Last N calendar date strings (not including date itself) */
const previousDates = (date: string, n: number): string[] => {
  const result: string[] = [];
  const base = new Date(date + 'T00:00:00');
  for (let i = 1; i <= n; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    result.push(d.toISOString().split('T')[0]);
  }
  return result;
};

// ─── Fetch recent used challenge IDs ──────────────────────────────────────

const getRecentChallengeIds = async (
  uid: string,
  date: string
): Promise<Set<string>> => {
  const dates = previousDates(date, ANTI_REPEAT_DAYS);
  const ids = new Set<string>();

  await Promise.all(
    dates.map(async (d) => {
      const snap = await getDoc(doc(db, 'dailyChallenges', dateKey(uid, d)));
      if (snap.exists()) ids.add(snap.data().challengeId as string);
    })
  );

  return ids;
};

// ─── Compute per-challenge weight ─────────────────────────────────────────

const challengeWeight = (
  challenge: Challenge,
  preferred: Set<Category>,
  profile: PersonalizationProfile | null
): number => {
  let w = 1;

  // User-set category preference (highest signal — explicit choice)
  if (preferred.size === 0 || preferred.has(challenge.category)) w += 2;

  if (profile) {
    // Adaptive difficulty: de-weight medium challenges when user is struggling
    if (profile.difficultyTier === 'easy' && challenge.difficulty === 'medium') {
      w = Math.max(w - 2, 1);
    }

    // Short-task affinity: boost tasks ≤5 min when the user tends to complete shorter ones
    if (profile.preferShortTasks && challenge.durationMinutes <= 5) w += 1;

    // Discovery nudge: gently surface unexplored categories (not zero-weight — user may simply
    // not have picked them yet, not dislike them)
    if (profile.unexploredCategories.includes(challenge.category)) w += 1;
  }

  return Math.max(w, 1);
};

// ─── Build weighted pool ───────────────────────────────────────────────────

const buildPool = (
  recentIds: Set<string>,
  preferredCategories: Category[],
  profile: PersonalizationProfile | null
): Challenge[] => {
  const pool: Challenge[] = [];
  const preferred = new Set(preferredCategories);

  for (const challenge of CHALLENGES) {
    if (recentIds.has(challenge.id)) continue;
    const w = challengeWeight(challenge, preferred, profile);
    for (let i = 0; i < w; i++) pool.push(challenge);
  }

  // If everything was recently used, fall back to full catalog
  return pool.length > 0 ? pool : [...CHALLENGES];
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
  personalization?: PersonalizationProfile | null
): Promise<Challenge> => {
  const ref = doc(db, 'dailyChallenges', dateKey(uid, date));
  const snap = await getDoc(ref);

  if (snap.exists()) {
    const data = snap.data() as DailyChallenge;
    const challenge = CHALLENGES.find(c => c.id === data.challengeId);
    if (challenge) return challenge;
  }

  const preferredCategories = preferences?.preferredCategories ?? [];
  const recentIds = await getRecentChallengeIds(uid, date);
  const pool = buildPool(recentIds, preferredCategories, personalization ?? null);

  // Deterministic pick: same seed on every device for the same user+date
  const seed = strSeed(uid + date);
  const selected = pool[seed % pool.length];

  const assignment: DailyChallenge = {
    uid,
    date,
    challengeId: selected.id,
    assignedAt: new Date().toISOString(),
    completed: false,
  };

  await setDoc(ref, assignment);
  return selected;
};

/**
 * Marks the daily challenge document as completed (lightweight flag).
 * The canonical completion record lives in challengeHistory.
 */
export const markDailyChallengeCompleted = async (
  uid: string,
  date: string,
  completedAt: string
): Promise<void> => {
  await setDoc(
    doc(db, 'dailyChallenges', dateKey(uid, date)),
    { completed: true, completedAt },
    { merge: true }
  );
};

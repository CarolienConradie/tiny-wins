/**
 * Personalization Service — pure function, no Firestore.
 *
 * Derives a PersonalizationProfile from the user's full completion history.
 * Called once after history is loaded; result drives adaptive challenge
 * pool weighting and smart insight generation.
 */

import { Category, CompletedChallenge, PersonalizationProfile, TimeOfDay } from '../types';
import { CHALLENGES } from '../constants/challenges';
import { toDateKey } from '../utils/date';

const ALL_CATEGORIES: Category[] = [
  'health',
  'social',
  'mindfulness',
  'productivity',
  'environment',
];

// ─── Time-of-day helpers ──────────────────────────────────────────────────

const classifyTimeOfDay = (hour: number): TimeOfDay => {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 13) return 'midday';
  if (hour >= 13 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};

const dateNDaysAgo = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toDateKey(d);
};

// ─── XP multiplier ─────────────────────────────────────────────────────────

const PEAK_WINDOWS: Record<TimeOfDay, { start: number; end: number }> = {
  morning: { start: 5, end: 11 },
  midday: { start: 11, end: 13 },
  afternoon: { start: 13, end: 17 },
  evening: { start: 17, end: 21 },
  night: { start: 21, end: 5 },
};

export const getXpMultiplier = (profile: PersonalizationProfile | null): number => {
  if (!profile?.peakTimeOfDay) return 1;
  const window = PEAK_WINDOWS[profile.peakTimeOfDay];
  if (!window) return 1;
  const currentHour = new Date().getHours();
  if (window.start <= window.end) {
    return currentHour >= window.start && currentHour < window.end ? 2 : 1;
  }
  return currentHour >= window.start || currentHour < window.end ? 2 : 1;
};

// ─── Public API ───────────────────────────────────────────────────────────

export const buildPersonalizationProfile = (
  completions: CompletedChallenge[],
): PersonalizationProfile => {
  // ── Time-of-day distribution ───────────────────────────────────────────
  const timeCounts: Record<TimeOfDay, number> = {
    morning: 0,
    midday: 0,
    afternoon: 0,
    evening: 0,
    night: 0,
  };
  for (const c of completions) {
    const hour = new Date(c.completedAt).getHours();
    timeCounts[classifyTimeOfDay(hour)]++;
  }

  // Only surface peak time after enough data; ties go to whichever sorts first
  const peakTimeOfDay: TimeOfDay | null =
    completions.length >= 5
      ? (Object.entries(timeCounts).sort((a, b) => b[1] - a[1])[0][0] as TimeOfDay)
      : null;

  // ── Category breakdown (all time) ─────────────────────────────────────
  const categoryCompletions: Record<Category, number> = Object.fromEntries(
    ALL_CATEGORIES.map((c) => [c, 0]),
  ) as Record<Category, number>;

  for (const comp of completions) {
    const ch = CHALLENGES.find((x) => x.id === comp.challengeId);
    if (ch) categoryCompletions[ch.category]++;
  }

  const unexploredCategories = ALL_CATEGORIES.filter((c) => categoryCompletions[c] === 0);

  // ── Short-task affinity (last 14 days) ────────────────────────────────
  const cutoff14 = dateNDaysAgo(14);
  const recent14 = completions.filter((c) => c.date >= cutoff14);

  let avgDuration = 10; // default assumption
  if (recent14.length > 0) {
    const totalMin = recent14.reduce((sum, c) => {
      const ch = CHALLENGES.find((x) => x.id === c.challengeId);
      return sum + (ch?.durationMinutes ?? 10);
    }, 0);
    avgDuration = totalMin / recent14.length;
  }
  const preferShortTasks = recent14.length >= 3 && avgDuration < 7;

  // ── Difficulty tier (based on recent frequency) ───────────────────────
  // < 4/14d → struggling → easy only
  // > 5/7d  → experienced → include hard challenges
  const cutoff7b = dateNDaysAgo(7);
  const last7b = completions.filter((c) => c.date >= cutoff7b).length;
  const difficultyTier: 'easy' | 'any' | 'hard' =
    recent14.length < 4 ? 'easy' : last7b >= 5 ? 'hard' : 'any';

  // ── Consistency trend (last 7 vs prior 7) ────────────────────────────
  const cutoff7 = dateNDaysAgo(7);
  const last7Count = completions.filter((c) => c.date >= cutoff7).length;
  const prev7Count = recent14.filter((c) => c.date < cutoff7).length;

  let consistencyTrend: 'improving' | 'stable' | 'declining' = 'stable';
  if (completions.length >= 4) {
    if (last7Count > prev7Count + 1) consistencyTrend = 'improving';
    else if (last7Count < prev7Count - 1) consistencyTrend = 'declining';
  }

  return {
    peakTimeOfDay,
    categoryCompletions,
    unexploredCategories,
    difficultyTier,
    preferShortTasks,
    consistencyTrend,
    recentWeekCount: last7Count,
  };
};

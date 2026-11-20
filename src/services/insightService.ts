/**
 * Insight Service — pure function, no Firestore.
 *
 * Generates up to 3 personalised insight messages ranked by relevance.
 * Accepts an optional PersonalizationProfile for data-driven insights;
 * falls back to pattern-based insights when the profile is absent.
 */

import {
  Category,
  CompletedChallenge,
  InsightMessage,
  PersonalizationProfile,
  StreakRecord,
  TimeOfDay,
} from '../types';
import { CHALLENGES } from '../constants/challenges';
import { toDateKey } from '../utils/date';

const ALL_CATEGORIES: Category[] = [
  'health',
  'social',
  'mindfulness',
  'productivity',
  'environment',
];

const CATEGORY_LABELS: Record<Category, string> = {
  health: 'health',
  social: 'social',
  mindfulness: 'mindfulness',
  productivity: 'productivity',
  environment: 'environment',
};

const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'mornings',
  midday: 'midday',
  afternoon: 'afternoons',
  evening: 'evenings',
  night: 'late at night',
};

// ─── Helpers ──────────────────────────────────────────────────────────────

const categoryCounts = (completions: CompletedChallenge[]): Record<Category, number> => {
  const counts = Object.fromEntries(ALL_CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
  for (const c of completions) {
    const ch = CHALLENGES.find((x) => x.id === c.challengeId);
    if (ch) counts[ch.category]++;
  }
  return counts;
};

const recentCompletions = (completions: CompletedChallenge[], days: number) => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = toDateKey(cutoff);
  return completions.filter((c) => c.date >= cutoffStr);
};

const sorted = (counts: Record<Category, number>): [Category, number][] =>
  (Object.entries(counts) as [Category, number][]).sort((a, b) => b[1] - a[1]);

// ─── Insight builders ─────────────────────────────────────────────────────

const buildPersonalizationInsights = (
  profile: PersonalizationProfile,
  total: number,
): InsightMessage[] => {
  const insights: InsightMessage[] = [];

  // Peak time-of-day — only surface after ≥7 completions to be meaningful
  if (profile.peakTimeOfDay && total >= 7) {
    const label = TIME_LABELS[profile.peakTimeOfDay];
    insights.push({
      id: 'peak_time',
      text: `Your challenges get done most often in the ${label}. That's your power window — use it.`,
      icon: '⏰',
    });
  }

  // Consistency trend
  if (profile.consistencyTrend === 'improving' && total >= 5) {
    insights.push({
      id: 'trending_up',
      text: `You've been more consistent lately — more wins this week than last. That momentum is real.`,
      icon: '📈',
    });
  } else if (profile.consistencyTrend === 'declining' && total >= 5) {
    insights.push({
      id: 'trending_down',
      text: "It's been a quieter week. One small action today is all it takes to turn it around.",
      icon: '🌿',
    });
  }

  // Short-task affinity — "Quick wins are your thing"
  if (profile.preferShortTasks && total >= 5) {
    insights.push({
      id: 'short_tasks',
      text: "Short challenges have your best completion rate. Quick wins are your thing — that's a real strength.",
      icon: '⚡',
    });
  }

  // Struggling — adaptive difficulty explanation
  if (profile.difficultyTier === 'easy' && total >= 3 && profile.recentWeekCount < 3) {
    insights.push({
      id: 'easy_mode',
      text: "You're getting gentler challenges right now. Smaller actions still count — and they add up.",
      icon: '🧩',
    });
  }

  // Discovery nudge — surface an unexplored category with context
  if (profile.unexploredCategories.length > 0 && total >= 5) {
    const target = profile.unexploredCategories[0];
    insights.push({
      id: 'explore_new',
      text: `You haven't tried a ${CATEGORY_LABELS[target]} challenge yet. A fresh category can reinvigorate your routine.`,
      category: target,
      icon: '🔍',
    });
  }

  return insights;
};

// ─── Public API ───────────────────────────────────────────────────────────

export const generateInsights = (
  completions: CompletedChallenge[],
  streak: StreakRecord | null,
  personalization?: PersonalizationProfile | null,
): InsightMessage[] => {
  const insights: InsightMessage[] = [];
  const total = completions.length;

  // ── Empty state ─────────────────────────────────────────────────────────
  if (total === 0) {
    return [
      {
        id: 'empty',
        text: 'Your journey starts today. Every big change is just small steps repeated.',
        icon: '🌱',
      },
    ];
  }

  const counts = categoryCounts(completions);
  const sortedCats = sorted(counts);
  const topCat = sortedCats[0];
  const recent14 = recentCompletions(completions, 14);
  const recentCounts = categoryCounts(recent14);
  const recentSorted = sorted(recentCounts);

  // ── Personalization insights (highest priority — most specific) ─────────
  if (personalization) {
    const personalInsights = buildPersonalizationInsights(personalization, total);
    insights.push(...personalInsights);
  }

  // ── Pattern-based insights (fill remaining slots) ───────────────────────

  // Strength — top all-time category
  if (topCat[1] > 0 && !insights.some((i) => i.id === 'short_tasks')) {
    insights.push({
      id: 'strength',
      text: `You're strongest in ${CATEGORY_LABELS[topCat[0]]} — ${topCat[1]} ${topCat[1] === 1 ? 'win' : 'wins'} and counting. Keep that energy going.`,
      category: topCat[0],
      icon: '💪',
    });
  }

  // Growth — rising category in last 14 days (different from all-time top)
  const growingCat = recentSorted.find(([cat]) => cat !== topCat[0] && recentCounts[cat] > 0);
  if (growingCat) {
    const name = CATEGORY_LABELS[growingCat[0]];
    insights.push({
      id: 'growth',
      text: `${name.charAt(0).toUpperCase() + name.slice(1)} challenges have been boosting your consistency lately. That's worth noticing.`,
      category: growingCat[0],
      icon: '📈',
    });
  }

  // Balance — active across many categories
  const activeCats = sortedCats.filter(([, n]) => n > 0).length;
  if (activeCats >= 4) {
    insights.push({
      id: 'balance',
      text: "You're showing up across multiple areas of life. That kind of balance is rare — and powerful.",
      icon: '⚖️',
    });
  } else if (activeCats === 1 && !personalization) {
    // Only show the generic explore nudge when no personalization profile
    const unusedCat = sortedCats.find(([, n]) => n === 0);
    if (unusedCat) {
      insights.push({
        id: 'explore',
        text: `A ${CATEGORY_LABELS[unusedCat[0]]} challenge might bring a fresh perspective to your day.`,
        category: unusedCat[0],
        icon: '🔍',
      });
    }
  }

  // Streak insights
  if ((streak?.current ?? 0) >= 7) {
    insights.push({
      id: 'momentum',
      text: `${streak?.current ?? 0} days in a row — you've turned intention into routine. That's the real win.`,
      icon: '🔥',
    });
  } else if ((streak?.current ?? 0) >= 3) {
    insights.push({
      id: 'building',
      text: `A ${streak?.current ?? 0}-day streak is no accident. You're building something real.`,
      icon: '🌿',
    });
  }

  // Grace day warning — urgent, always surfaces if active
  if (streak?.graceDayActive) {
    insights.push({
      id: 'grace',
      text: 'Your streak is at risk — one more missed day and it resets. Today is a good day to show up.',
      icon: '⚠️',
    });
  }

  // Volume milestone
  if (total >= 30 && total < 31) {
    insights.push({
      id: 'thirty',
      text: "30 challenges done. You've built a real habit. Most people stop before this point.",
      icon: '🏆',
    });
  }

  // Return max 3, deduplicating by id (personalization insights take priority)
  const seen = new Set<string>();
  const deduped = insights.filter((i) => {
    if (seen.has(i.id)) return false;
    seen.add(i.id);
    return true;
  });

  return deduped.slice(0, 3);
};

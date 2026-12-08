/**
 * Insight Service — pure function, no Firestore.
 *
 * Generates evidence-backed personalised insight messages ranked by relevance.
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

const dateNDaysAgo = (days: number, now: Date): string => {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);
  return toDateKey(cutoff);
};

const recentCompletions = (completions: CompletedChallenge[], days: number, now: Date) => {
  const cutoffStr = dateNDaysAgo(days, now);
  return completions.filter((c) => c.date >= cutoffStr);
};

const countInWindow = (
  completions: CompletedChallenge[],
  days: number,
  now: Date,
): { recent: number; prior: number } => {
  const cutoff = dateNDaysAgo(days, now);
  const priorCutoff = dateNDaysAgo(days * 2, now);
  return {
    recent: completions.filter((c) => c.date >= cutoff).length,
    prior: completions.filter((c) => c.date >= priorCutoff && c.date < cutoff).length,
  };
};

const classifyTimeOfDay = (hour: number): TimeOfDay => {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 13) return 'midday';
  if (hour >= 13 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};

const timeOfDayCounts = (completions: CompletedChallenge[]): Record<TimeOfDay, number> => {
  const counts: Record<TimeOfDay, number> = {
    morning: 0,
    midday: 0,
    afternoon: 0,
    evening: 0,
    night: 0,
  };
  for (const c of completions) {
    counts[classifyTimeOfDay(new Date(c.completedAt).getHours())]++;
  }
  return counts;
};

const averageRecentDuration = (
  completions: CompletedChallenge[],
  days: number,
  now: Date,
): number => {
  const recent = recentCompletions(completions, days, now);
  if (recent.length === 0) return 0;
  const minutes = recent.reduce((sum, c) => {
    const challenge = CHALLENGES.find((x) => x.id === c.challengeId);
    return sum + (challenge?.durationMinutes ?? 10);
  }, 0);
  return minutes / recent.length;
};

const sorted = (counts: Record<Category, number>): [Category, number][] =>
  (Object.entries(counts) as [Category, number][]).sort((a, b) => b[1] - a[1]);

// ─── Insight builders ─────────────────────────────────────────────────────

const buildPersonalizationInsights = (
  profile: PersonalizationProfile,
  completions: CompletedChallenge[],
  now: Date,
): InsightMessage[] => {
  const insights: InsightMessage[] = [];
  const total = completions.length;
  const weekCounts = countInWindow(completions, 7, now);

  if (profile.peakTimeOfDay && total >= 7) {
    const label = TIME_LABELS[profile.peakTimeOfDay];
    const count = timeOfDayCounts(completions)[profile.peakTimeOfDay];
    insights.push({
      id: 'peak_time',
      text: `Your challenges get done most often during ${label}. That's your power window — use it.`,
      evidence: `${count} of ${total} wins logged in ${label}`,
      icon: '⏰',
    });
  }

  if (profile.consistencyTrend === 'improving' && total >= 5) {
    insights.push({
      id: 'trending_up',
      text: `You've been more consistent lately — more wins this week than last. That momentum is real.`,
      evidence: `${weekCounts.recent} wins in the last 7 days vs ${weekCounts.prior} in the previous 7`,
      icon: '📈',
    });
  } else if (profile.consistencyTrend === 'declining' && total >= 5) {
    insights.push({
      id: 'trending_down',
      text: "It's been a quieter week. One small action today is all it takes to turn it around.",
      evidence: `${weekCounts.recent} wins in the last 7 days vs ${weekCounts.prior} in the previous 7`,
      icon: '🌿',
    });
  }

  if (profile.preferShortTasks && total >= 5) {
    const recent14 = recentCompletions(completions, 14, now).length;
    insights.push({
      id: 'short_tasks',
      text: "Short challenges have your best completion rate. Quick wins are your thing — that's a real strength.",
      evidence: `${recent14} wins in the last 14 days, averaging ${averageRecentDuration(completions, 14, now).toFixed(1)} minutes`,
      icon: '⚡',
    });
  }

  if (profile.difficultyTier === 'easy' && total >= 3 && profile.recentWeekCount < 3) {
    insights.push({
      id: 'easy_mode',
      text: "You're getting gentler challenges right now. Smaller actions still count — and they add up.",
      evidence: `${weekCounts.recent} wins in the last 7 days across ${total} total wins`,
      icon: '🧩',
    });
  }

  if (profile.unexploredCategories.length > 0 && total >= 5) {
    const target = profile.unexploredCategories[0];
    insights.push({
      id: 'explore_new',
      text: `You haven't tried a ${CATEGORY_LABELS[target]} challenge yet. A fresh category can reinvigorate your routine.`,
      evidence: `${profile.categoryCompletions[target] ?? 0} ${target} wins logged`,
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
  now: Date = new Date(),
): InsightMessage[] => {
  const insights: InsightMessage[] = [];
  const total = completions.length;

  if (total === 0) {
    return [
      {
        id: 'empty',
        text: 'Your journey starts today. Every big change is just small steps repeated.',
        evidence: '0 wins logged',
        icon: '🌱',
      },
    ];
  }

  const counts = categoryCounts(completions);
  const sortedCats = sorted(counts);
  const topCat = sortedCats[0];
  const recent14 = recentCompletions(completions, 14, now);
  const recentCounts = categoryCounts(recent14);
  const recentSorted = sorted(recentCounts);

  if (personalization) {
    insights.push(...buildPersonalizationInsights(personalization, completions, now));
  }

  if (topCat[1] > 0 && !insights.some((i) => i.id === 'short_tasks')) {
    insights.push({
      id: 'strength',
      text: `You're strongest in ${CATEGORY_LABELS[topCat[0]]} — ${topCat[1]} ${topCat[1] === 1 ? 'win' : 'wins'} and counting. Keep that energy going.`,
      evidence: `${topCat[1]} of ${total} wins in ${CATEGORY_LABELS[topCat[0]]}`,
      category: topCat[0],
      icon: '💪',
    });
  }

  const growingCat = recentSorted.find(([cat]) => cat !== topCat[0] && recentCounts[cat] > 0);
  if (growingCat) {
    const name = CATEGORY_LABELS[growingCat[0]];
    insights.push({
      id: 'growth',
      text: `${name.charAt(0).toUpperCase() + name.slice(1)} challenges have been boosting your consistency lately. That's worth noticing.`,
      evidence: `${recentCounts[growingCat[0]]} ${name} wins in the last 14 days`,
      category: growingCat[0],
      icon: '📈',
    });
  }

  const activeCats = sortedCats.filter(([, n]) => n > 0).length;
  if (activeCats >= 4) {
    insights.push({
      id: 'balance',
      text: "You're showing up across multiple areas of life. That kind of balance is rare — and powerful.",
      evidence: `${activeCats} of ${ALL_CATEGORIES.length} categories represented`,
      icon: '⚖️',
    });
  } else if (activeCats === 1 && !personalization) {
    const unusedCat = sortedCats.find(([, n]) => n === 0);
    if (unusedCat) {
      insights.push({
        id: 'explore',
        text: `A ${CATEGORY_LABELS[unusedCat[0]]} challenge might bring a fresh perspective to your day.`,
        evidence: `${unusedCat[1]} ${unusedCat[0]} wins logged`,
        category: unusedCat[0],
        icon: '🔍',
      });
    }
  }

  if ((streak?.current ?? 0) >= 7) {
    insights.push({
      id: 'momentum',
      text: `${streak?.current ?? 0} days in a row — you've turned intention into routine. That's the real win.`,
      evidence: `${streak?.current ?? 0}-day current streak`,
      icon: '🔥',
    });
  } else if ((streak?.current ?? 0) >= 3) {
    insights.push({
      id: 'building',
      text: `A ${streak?.current ?? 0}-day streak is no accident. You're building something real.`,
      evidence: `${streak?.current ?? 0}-day current streak`,
      icon: '🌿',
    });
  }

  if (streak?.graceDayActive) {
    insights.push({
      id: 'grace',
      text: 'Your streak is at risk — one more missed day and it resets. Today is a good day to show up.',
      evidence: `Grace day active after ${streak.lastCompletedDate}`,
      icon: '⚠️',
    });
  }

  if (total >= 30) {
    insights.push({
      id: 'thirty',
      text: "30 challenges done. You've built a real habit. Most people stop before this point.",
      evidence: `${total} wins logged`,
      icon: '🏆',
    });
  }

  const seen = new Set<string>();
  return insights.filter((i) => {
    if (seen.has(i.id)) return false;
    seen.add(i.id);
    return true;
  });
};

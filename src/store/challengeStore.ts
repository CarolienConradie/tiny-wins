import { useShallow } from 'zustand/shallow';
import { useAppStore } from './useAppStore';
import { getCurrentStreak } from '../services/streakService';
import { todayStr } from '../utils/date';
import type { AppStore } from './useAppStore';
import type { Challenge, CompletedChallenge, PointsAward, StreakRecord } from '../types';

interface ChallengeStoreHook {
  todayChallenge: Challenge | null;
  todayCompletion: CompletedChallenge | null;
  allCompletions: CompletedChallenge[];
  /** The stored record. Show `currentStreak`, which is 0 once a streak has lapsed. */
  streak: StreakRecord | null;
  currentStreak: number;
  lastPointsAward: PointsAward | null;
  isLoading: boolean;
  swapUsedDate: string | null;
  aiCoachingMessage: string | null;
  aiCoachingDate: string | null;
  weeklyNarrative: string | null;
  weeklyNarrativeDate: string | null;
  setTodayChallenge: AppStore['setTodayChallenge'];
  markCompleted: AppStore['markCompleted'];
  markSwapUsed: (date: string) => void;
  setAiCoachingMessage: (message: string, date: string) => void;
  setWeeklyNarrative: (narrative: string, date: string) => void;
  setLastPointsAward: (award: PointsAward | null) => void;
}

/** Today's challenge, or null while the stored one is left over from another day. */
export const selectTodayChallenge = (s: AppStore): Challenge | null =>
  s.todayChallengeDate === todayStr() ? s.todayChallenge : null;

export const selectTodayCompletion = (s: AppStore): CompletedChallenge | null => {
  const today = todayStr();
  return s.allCompletions.find((c) => c.date === today) ?? null;
};

// See [[authStore.ts]] — useShallow prevents the fresh-object-per-call
// selector from tripping useSyncExternalStore into an infinite re-render.
export const useChallengeStore = (): ChallengeStoreHook =>
  useAppStore(
    useShallow((s) => ({
      todayChallenge: selectTodayChallenge(s),
      todayCompletion: selectTodayCompletion(s),
      allCompletions: s.allCompletions,
      streak: s.streak,
      currentStreak: getCurrentStreak(s.streak, todayStr()),
      lastPointsAward: s.lastPointsAward,
      isLoading: s.isLoadingDay,
      swapUsedDate: s.swapUsedDate,
      aiCoachingMessage: s.aiCoachingMessage,
      aiCoachingDate: s.aiCoachingDate,
      weeklyNarrative: s.weeklyNarrative,
      weeklyNarrativeDate: s.weeklyNarrativeDate,
      setTodayChallenge: s.setTodayChallenge,
      markCompleted: s.markCompleted,
      markSwapUsed: s.markSwapUsed,
      setAiCoachingMessage: s.setAiCoachingMessage,
      setWeeklyNarrative: s.setWeeklyNarrative,
      setLastPointsAward: s.setLastPointsAward,
    })),
  );

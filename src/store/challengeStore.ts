import { useShallow } from 'zustand/shallow';
import { useAppStore } from './useAppStore';
import type { Challenge, CompletedChallenge, PointsAward, StreakRecord } from '../types';

interface ChallengeStoreHook {
  todayChallenge: Challenge | null;
  todayCompletion: CompletedChallenge | null;
  weekCompletions: CompletedChallenge[];
  allCompletions: CompletedChallenge[];
  streak: StreakRecord | null;
  lastPointsAward: PointsAward | null;
  isLoading: boolean;
  swapUsedDate: string | null;
  aiCoachingMessage: string | null;
  aiCoachingDate: string | null;
  weeklyNarrative: string | null;
  weeklyNarrativeDate: string | null;
  setTodayChallenge: (challenge: Challenge | null) => void;
  setTodayCompletion: (completion: CompletedChallenge | null) => void;
  setWeekCompletions: (completions: CompletedChallenge[]) => void;
  setAllCompletions: (completions: CompletedChallenge[]) => void;
  setStreak: (streak: StreakRecord | null) => void;
  setLoading: (loading: boolean) => void;
  markCompleted: (completion: CompletedChallenge, award: PointsAward) => void;
  markSwapUsed: (date: string) => void;
  setAiCoachingMessage: (message: string, date: string) => void;
  setWeeklyNarrative: (narrative: string, date: string) => void;
  setLastPointsAward: (award: PointsAward | null) => void;
}

// See [[authStore.ts]] — useShallow prevents the fresh-object-per-call
// selector from tripping useSyncExternalStore into an infinite re-render.
export const useChallengeStore = (): ChallengeStoreHook =>
  useAppStore(
    useShallow((s) => ({
      todayChallenge: s.todayChallenge,
      todayCompletion: s.todayCompletion,
      weekCompletions: s.weekCompletions,
      allCompletions: s.allCompletions,
      streak: s.streak,
      lastPointsAward: s.lastPointsAward,
      isLoading: s.isLoading,
      swapUsedDate: s.swapUsedDate,
      aiCoachingMessage: s.aiCoachingMessage,
      aiCoachingDate: s.aiCoachingDate,
      weeklyNarrative: s.weeklyNarrative,
      weeklyNarrativeDate: s.weeklyNarrativeDate,
      setTodayChallenge: s.setTodayChallenge,
      setTodayCompletion: s.setTodayCompletion,
      setWeekCompletions: s.setWeekCompletions,
      setAllCompletions: s.setAllCompletions,
      setStreak: s.setStreak,
      setLoading: s.setLoading,
      markCompleted: s.markCompleted,
      markSwapUsed: s.markSwapUsed,
      setAiCoachingMessage: s.setAiCoachingMessage,
      setWeeklyNarrative: s.setWeeklyNarrative,
      setLastPointsAward: s.setLastPointsAward,
    })),
  );

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Challenge, CompletedChallenge, PointsAward, StreakRecord } from '../types';

interface ChallengeState {
  todayChallenge: Challenge | null;
  todayCompletion: CompletedChallenge | null;
  weekCompletions: CompletedChallenge[];
  allCompletions: CompletedChallenge[];
  streak: StreakRecord | null;
  lastPointsAward: PointsAward | null;
  isLoading: boolean;
  /** Date string of last swap — if equal to today, swap is used up */
  swapUsedDate: string | null;

  setTodayChallenge: (challenge: Challenge) => void;
  setTodayCompletion: (completion: CompletedChallenge | null) => void;
  setWeekCompletions: (completions: CompletedChallenge[]) => void;
  setAllCompletions: (completions: CompletedChallenge[]) => void;
  setStreak: (streak: StreakRecord | null) => void;
  setLoading: (loading: boolean) => void;
  markCompleted: (completion: CompletedChallenge, award: PointsAward) => void;
  markSwapUsed: (date: string) => void;
}

export const useChallengeStore = create<ChallengeState>()(
  persist(
    (set) => ({
      todayChallenge: null,
      todayCompletion: null,
      weekCompletions: [],
      allCompletions: [],
      streak: null,
      lastPointsAward: null,
      isLoading: false,
      swapUsedDate: null,

      setTodayChallenge: (todayChallenge) => set({ todayChallenge }),
      setTodayCompletion: (todayCompletion) => set({ todayCompletion }),
      setWeekCompletions: (weekCompletions) => set({ weekCompletions }),
      setAllCompletions: (allCompletions) => set({ allCompletions }),
      setStreak: (streak) => set({ streak }),
      setLoading: (isLoading) => set({ isLoading }),

      markSwapUsed: (date) => set({ swapUsedDate: date }),

      markCompleted: (completion, award) =>
        set((state) => ({
          todayCompletion: completion,
          lastPointsAward: award,
          streak: state.streak
            ? {
                ...state.streak,
                current: award.newStreak,
                longest: Math.max(state.streak.longest, award.newStreak),
                lastCompletedDate: completion.date,
                totalDays: state.streak.totalDays + (state.streak.lastCompletedDate === completion.date ? 0 : 1),
              }
            : null,
          weekCompletions: [
            completion,
            ...state.weekCompletions.filter(c => c.date !== completion.date),
          ],
          allCompletions: [
            completion,
            ...state.allCompletions.filter(c => c.date !== completion.date),
          ],
        })),
    }),
    {
      name: 'tinywins-challenge',
      storage: createJSONStorage(() => AsyncStorage),
      // Don't persist ephemeral UI state
      partialize: (state) => ({
        todayChallenge: state.todayChallenge,
        todayCompletion: state.todayCompletion,
        weekCompletions: state.weekCompletions,
        allCompletions: state.allCompletions,
        streak: state.streak,
        lastPointsAward: state.lastPointsAward,
        swapUsedDate: state.swapUsedDate,
      }),
    }
  )
);

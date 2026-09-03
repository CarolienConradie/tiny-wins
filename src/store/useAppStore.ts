import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { shallow } from 'zustand/shallow';
import {
  Challenge,
  CompletedChallenge,
  PointsAward,
  StreakRecord,
  UserProfile,
  Category,
  ActiveChapter,
  CoachMessage,
} from '../types';

// ─── Auth Slice ────────────────────────────────────────────────────────────

interface AuthSlice {
  user: { uid: string; email: string | null; displayName: string | null } | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;

  setUser: (user: AuthSlice['user']) => void;
  setProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  updatePreferences: (categories: Category[]) => void;
  addPoints: (points: number) => void;
  incrementCompleted: () => void;
  signOut: () => void;
  completeOnboarding: () => void;
}

// ─── Challenge Slice ───────────────────────────────────────────────────────

interface ChallengeSlice {
  todayChallenge: Challenge | null;
  todayCompletion: CompletedChallenge | null;
  weekCompletions: CompletedChallenge[];
  allCompletions: CompletedChallenge[];
  streak: StreakRecord | null;
  lastPointsAward: PointsAward | null;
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
  markCompleted: (completion: CompletedChallenge, award: PointsAward) => void;
  markSwapUsed: (date: string) => void;
  setAiCoachingMessage: (message: string, date: string) => void;
  setWeeklyNarrative: (narrative: string, date: string) => void;
  setLastPointsAward: (award: PointsAward | null) => void;
}

// ─── Chapter Slice ─────────────────────────────────────────────────────────

interface ChapterSlice {
  activeChapter: ActiveChapter | null;
  completedChapterIds: string[];

  startChapter: (chapterId: string, startDate: string) => void;
  endChapter: () => void;
  completeChapter: (chapterId: string) => void;
}

// ─── Coach Slice ───────────────────────────────────────────────────────────

interface CoachSlice {
  messages: CoachMessage[];
  addMessage: (msg: CoachMessage) => void;
  clearMessages: () => void;
}

// ─── Combined Store ────────────────────────────────────────────────────────

export type AppStore = AuthSlice &
  ChallengeSlice &
  ChapterSlice &
  CoachSlice & {
    _hasHydrated: boolean;
    setHydrated: () => void;
  };

const initialAuth: AuthSlice = {
  user: null,
  profile: null,
  isLoading: false,
  isAuthenticated: false,
  hasCompletedOnboarding: false,
  setUser: () => {},
  setProfile: () => {},
  setLoading: () => {},
  updatePreferences: () => {},
  addPoints: () => {},
  incrementCompleted: () => {},
  signOut: () => {},
  completeOnboarding: () => {},
};

const initialChallenge: ChallengeSlice = {
  todayChallenge: null,
  todayCompletion: null,
  weekCompletions: [],
  allCompletions: [],
  streak: null,
  lastPointsAward: null,
  swapUsedDate: null,
  aiCoachingMessage: null,
  aiCoachingDate: null,
  weeklyNarrative: null,
  weeklyNarrativeDate: null,
  setTodayChallenge: () => {},
  setTodayCompletion: () => {},
  setWeekCompletions: () => {},
  setAllCompletions: () => {},
  setStreak: () => {},
  markCompleted: () => {},
  markSwapUsed: () => {},
  setAiCoachingMessage: () => {},
  setWeeklyNarrative: () => {},
  setLastPointsAward: () => {},
};

const initialChapter: ChapterSlice = {
  activeChapter: null,
  completedChapterIds: [],
  startChapter: () => {},
  endChapter: () => {},
  completeChapter: () => {},
};

const initialCoach: CoachSlice = {
  messages: [],
  addMessage: () => {},
  clearMessages: () => {},
};

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      ...initialAuth,
      ...initialChallenge,
      ...initialChapter,
      ...initialCoach,
      _hasHydrated: false,
      setHydrated: () => set({ _hasHydrated: true }),

      // Auth actions
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setProfile: (profile) =>
        set((state) => ({
          profile,
          hasCompletedOnboarding:
            state.hasCompletedOnboarding || (!!profile && profile.preferredCategories.length > 0),
        })),
      setLoading: (isLoading) => set({ isLoading }),
      updatePreferences: (preferredCategories) =>
        set((s) => ({
          profile: s.profile ? { ...s.profile, preferredCategories } : s.profile,
        })),
      addPoints: (points) =>
        set((s) => ({
          profile: s.profile
            ? { ...s.profile, totalPoints: (s.profile.totalPoints ?? 0) + points }
            : s.profile,
        })),
      incrementCompleted: () =>
        set((s) => ({
          profile: s.profile
            ? { ...s.profile, totalCompleted: (s.profile.totalCompleted ?? 0) + 1 }
            : s.profile,
        })),
      // Sign-out clears every user-scoped slice, not just auth. Otherwise a
      // demo user who signs out and then signs in again (or the next real
      // account on the same device) inherits the previous user's streak,
      // completions, chapter progress and coach messages from persisted state.
      signOut: () =>
        set({
          user: null,
          profile: null,
          isAuthenticated: false,
          hasCompletedOnboarding: false,
          todayChallenge: null,
          todayCompletion: null,
          weekCompletions: [],
          allCompletions: [],
          streak: null,
          lastPointsAward: null,
          swapUsedDate: null,
          aiCoachingMessage: null,
          aiCoachingDate: null,
          weeklyNarrative: null,
          weeklyNarrativeDate: null,
          activeChapter: null,
          completedChapterIds: [],
          messages: [],
        }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),

      // Challenge actions
      setTodayChallenge: (todayChallenge) => set({ todayChallenge }),
      setTodayCompletion: (todayCompletion) => set({ todayCompletion }),
      setWeekCompletions: (weekCompletions) => set({ weekCompletions }),
      setAllCompletions: (allCompletions) => set({ allCompletions }),
      setStreak: (streak) => set({ streak }),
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
                totalDays:
                  state.streak.totalDays +
                  (state.streak.lastCompletedDate === completion.date ? 0 : 1),
              }
            : null,
          weekCompletions: [
            completion,
            ...state.weekCompletions.filter((c) => c.date !== completion.date),
          ],
          allCompletions: [
            completion,
            ...state.allCompletions.filter((c) => c.date !== completion.date),
          ],
        })),
      markSwapUsed: (swapUsedDate) => set({ swapUsedDate }),
      setAiCoachingMessage: (aiCoachingMessage, aiCoachingDate) =>
        set({ aiCoachingMessage, aiCoachingDate }),
      setWeeklyNarrative: (weeklyNarrative, weeklyNarrativeDate) =>
        set({ weeklyNarrative, weeklyNarrativeDate }),
      setLastPointsAward: (lastPointsAward) => set({ lastPointsAward }),

      // Chapter actions
      startChapter: (chapterId, startDate) => set({ activeChapter: { chapterId, startDate } }),
      endChapter: () => set({ activeChapter: null }),
      completeChapter: (chapterId) =>
        set((s) => ({
          completedChapterIds: s.completedChapterIds.includes(chapterId)
            ? s.completedChapterIds
            : [...s.completedChapterIds, chapterId],
        })),

      // Coach actions
      addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
      clearMessages: () => set({ messages: [] }),
    }),
    {
      name: 'tinywins-app',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        profile: state.profile,
        isAuthenticated: state.isAuthenticated,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        todayChallenge: state.todayChallenge,
        todayCompletion: state.todayCompletion,
        weekCompletions: state.weekCompletions,
        allCompletions: state.allCompletions,
        streak: state.streak,
        lastPointsAward: state.lastPointsAward,
        swapUsedDate: state.swapUsedDate,
        aiCoachingMessage: state.aiCoachingMessage,
        aiCoachingDate: state.aiCoachingDate,
        weeklyNarrative: state.weeklyNarrative,
        weeklyNarrativeDate: state.weeklyNarrativeDate,
        activeChapter: state.activeChapter,
        completedChapterIds: state.completedChapterIds,
        messages: state.messages,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.isLoading = false;
          state.setHydrated();
        }
      },
    },
  ),
);

// Re-export shallow for selective subscriptions
export { shallow };

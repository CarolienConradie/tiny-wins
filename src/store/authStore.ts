import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, Category } from '../types';

interface AuthState {
  user: { uid: string; email: string; displayName: string } | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;

  setUser: (user: AuthState['user']) => void;
  setProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  updatePreferences: (categories: Category[]) => void;
  addPoints: (points: number) => void;
  incrementCompleted: () => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      profile: null,
      isLoading: true,
      isAuthenticated: false,
      hasCompletedOnboarding: false,

      setUser: (user) =>
        set({ user, isAuthenticated: !!user, isLoading: false }),

      setProfile: (profile) =>
        set((state) => ({
          profile,
          hasCompletedOnboarding: state.hasCompletedOnboarding
            || (!!profile && profile.preferredCategories.length > 0),
        })),

      setLoading: (isLoading) => set({ isLoading }),

      updatePreferences: (categories) =>
        set((state) => ({
          profile: state.profile
            ? { ...state.profile, preferredCategories: categories }
            : null,
          hasCompletedOnboarding: true,
        })),

      addPoints: (points) =>
        set((state) => ({
          profile: state.profile
            ? { ...state.profile, totalPoints: (state.profile.totalPoints ?? 0) + points }
            : null,
        })),

      incrementCompleted: () =>
        set((state) => ({
          profile: state.profile
            ? { ...state.profile, totalCompleted: (state.profile.totalCompleted ?? 0) + 1 }
            : null,
        })),

      signOut: () =>
        set({
          user: null,
          profile: null,
          isAuthenticated: false,
          hasCompletedOnboarding: false,
        }),
    }),
    {
      name: 'tinywins-auth',
      storage: createJSONStorage(() => AsyncStorage),
      // Never persist loading state — always start fresh
      partialize: (state) => ({
        user: state.user,
        profile: state.profile,
        isAuthenticated: state.isAuthenticated,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      onRehydrateStorage: () => (state) => {
        // After rehydration, set isLoading to false so we don't show the spinner
        // if persisted auth is valid. The auth listener will re-validate with Firebase.
        if (state) state.isLoading = false;
      },
    }
  )
);

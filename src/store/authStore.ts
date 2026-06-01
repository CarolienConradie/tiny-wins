import { create } from 'zustand';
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

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isLoading: true,
  isAuthenticated: false,
  hasCompletedOnboarding: false,

  setUser: (user) =>
    set({ user, isAuthenticated: !!user, isLoading: false }),

  setProfile: (profile) =>
    set({
      profile,
      hasCompletedOnboarding: !!profile && profile.preferredCategories.length > 0,
    }),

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
}));

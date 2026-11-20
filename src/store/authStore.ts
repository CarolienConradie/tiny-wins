import { useShallow } from 'zustand/shallow';
import { useAppStore } from './useAppStore';

interface AuthStoreHook {
  user: { uid: string; email: string | null; displayName: string | null } | null;
  profile: import('../types').UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  setUser: (user: AuthStoreHook['user']) => void;
  setProfile: (profile: import('../types').UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  updatePreferences: (categories: import('../types').Category[]) => void;
  addPoints: (points: number) => void;
  incrementCompleted: () => void;
  completeOnboarding: () => void;
  signOut: () => void;
}

// Wrap the selector in useShallow — without it the fresh object literal on
// every store update makes useSyncExternalStore's snapshot compare see
// "changed" every render and re-render forever.
export const useAuthStore = (): AuthStoreHook =>
  useAppStore(
    useShallow((s) => ({
      user: s.user,
      profile: s.profile,
      isLoading: s.isLoading,
      isAuthenticated: s.isAuthenticated,
      hasCompletedOnboarding: s.hasCompletedOnboarding,
      setUser: s.setUser,
      setProfile: s.setProfile,
      setLoading: s.setLoading,
      updatePreferences: s.updatePreferences,
      addPoints: s.addPoints,
      incrementCompleted: s.incrementCompleted,
      completeOnboarding: s.completeOnboarding,
      signOut: s.signOut,
    })),
  );

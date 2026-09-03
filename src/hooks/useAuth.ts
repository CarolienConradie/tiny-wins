import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { subscribeToAuthState, getUserProfile } from '../services/authService';
import { useAppStore } from '../store/useAppStore';
import { isFirebaseConfigured, isDemoUid } from '../services/demoMode';
import { identifyUser } from '../services/errorReporting';
import { UserProfile } from '../types';

/**
 * Should the Firebase auth listener be skipped this mount?
 *
 * Two independent reasons to skip, both of which prevent an unwanted
 * `setUser(null)` on cold-boot:
 *
 *  1. Firebase isn't configured at all — nothing to listen to, and the
 *     store's persisted state is the source of truth.
 *  2. A demo user is already rehydrated. Firebase Auth's very first
 *     `onAuthStateChanged` fires with `null` (there's no real Firebase user
 *     for the fake `demo-user` uid), and would wipe the demo session.
 *
 * Extracted from the hook so it can be unit-tested. Regression: the second
 * branch went missing before this — see
 * [[../../../.claude/projects/-Users-carolienconradie-Documents-vibe-projects/memory/tinywins_demo_mode.md]].
 */
export const shouldSkipFirebaseAuthListener = (persistedUid: string | undefined): boolean =>
  !isFirebaseConfigured() || isDemoUid(persistedUid);

export const useAuthListener = () => {
  const { setUser, setProfile, setLoading } = useAuthStore();

  useEffect(() => {
    const persistedUid = useAppStore.getState().user?.uid;
    if (shouldSkipFirebaseAuthListener(persistedUid)) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? '',
        });
        identifyUser({ uid: firebaseUser.uid, email: firebaseUser.email ?? undefined });
        let profile = await getUserProfile(firebaseUser.uid);
        if (!profile) {
          // Race condition: onAuthStateChanged fires before signUp writes the doc.
          // Create a minimal profile so onboarding works. `email` intentionally
          // stays on the Firebase Auth user only — see
          // [[tinywins-firestore-rules-findings]].
          profile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email ?? '',
            displayName: firebaseUser.displayName ?? '',
            preferredCategories: [],
            createdAt: new Date().toISOString(),
            totalCompleted: 0,
            totalPoints: 0,
          };
        }
        setProfile(profile);
      } else {
        setUser(null);
        setProfile(null);
        identifyUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);
};

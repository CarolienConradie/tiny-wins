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
  const { setUser, setProfile, setLoading, signOut } = useAuthStore();
  // The skip decision above reads the persisted uid, so it is only meaningful
  // once the store has actually rehydrated. On web that is free — localStorage
  // is synchronous, so the uid is already there on first render. On native the
  // backing store is AsyncStorage, which resolves a tick or two later: the
  // effect used to run while `user` was still null, conclude there was nothing
  // to preserve, attach the listener, take its opening `null` event and wipe
  // the session that was moments away from being restored. Waiting for the
  // hydration flag is what makes this hook behave the same on a phone.
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const uid = useAppStore((s) => s.user?.uid);

  useEffect(() => {
    if (!hasHydrated) return;

    if (shouldSkipFirebaseAuthListener(uid)) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      // `isLoading` gates the whole navigator, so it has to be cleared on every
      // path out of here — including a profile read that rejects. Leaving it
      // true strands the app on the spinner with no way back.
      try {
        if (!firebaseUser) {
          // Clears the whole session, so the next account on this device does
          // not inherit this one's history, chapter or coach chat.
          signOut();
          identifyUser(null);
          return;
        }

        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? '',
        });
        identifyUser({ uid: firebaseUser.uid, email: firebaseUser.email ?? undefined });

        let profile: UserProfile | null = null;
        try {
          profile = await getUserProfile(firebaseUser.uid);
        } catch {
          // Offline, or rules rejected the read. Fall through to the minimal
          // profile below so the user still gets into the app.
        }
        if (!profile) {
          // Race condition: onAuthStateChanged fires before signUp writes the
          // doc. Create a minimal profile so onboarding works. `email`
          // intentionally stays on the Firebase Auth user only — see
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
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [hasHydrated, uid, setUser, setProfile, setLoading, signOut]);
};

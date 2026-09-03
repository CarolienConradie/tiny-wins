import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { subscribeToAuthState, getUserProfile } from '../services/authService';
import { useAppStore } from '../store/useAppStore';
import { isFirebaseConfigured, isDemoUid } from '../services/demoMode';
import { identifyUser } from '../services/errorReporting';
import { UserProfile } from '../types';

export const useAuthListener = () => {
  const { setUser, setProfile, setLoading } = useAuthStore();

  useEffect(() => {
    // Demo mode — the persisted authStore is the source of truth. Just clear
    // the loading flag so RootNavigator can render whatever state is already
    // in the store (either signed-out or the seeded demo user).
    if (!isFirebaseConfigured()) {
      setLoading(false);
      return;
    }

    // If a demo user is already rehydrated from persisted storage, keep them
    // signed in and skip the Firebase listener entirely — otherwise the very
    // first `onAuthStateChanged` fires with `null` (there's no real Firebase
    // user for the demo uid) and wipes the demo session on every reload.
    const persistedUid = useAppStore.getState().user?.uid;
    if (isDemoUid(persistedUid)) {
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

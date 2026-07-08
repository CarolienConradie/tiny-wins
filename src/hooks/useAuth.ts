import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { subscribeToAuthState, getUserProfile } from '../services/authService';
import { isFirebaseConfigured } from '../services/demoMode';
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

    setLoading(true);
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? '',
        });
        let profile = await getUserProfile(firebaseUser.uid);
        if (!profile) {
          // Race condition: onAuthStateChanged fires before signUp writes the doc.
          // Create a minimal profile so onboarding works.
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
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);
};

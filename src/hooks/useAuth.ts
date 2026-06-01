import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { subscribeToAuthState, getUserProfile } from '../services/authService';

export const useAuthListener = () => {
  const { setUser, setProfile, setLoading } = useAuthStore();

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? '',
        });
        const profile = await getUserProfile(firebaseUser.uid);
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

import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { refreshDailyState } from '../services/dailyState';
import { signInAsDemo } from '../services/demoMode';
import { isPublicDemo } from '../services/publicDemo';
import { useAppStore } from '../store/useAppStore';
import { todayStr } from '../utils/date';

const isStale = (): boolean => useAppStore.getState().todayChallengeDate !== todayStr();

/** Loads today's state on mount, and again when the app returns on a new day. */
export const useDailyState = (): { refresh: () => Promise<void> } => {
  const uid = useAppStore((s) => s.user?.uid);
  const setLoadingDay = useAppStore((s) => s.setLoadingDay);

  const refresh = useCallback(async () => {
    if (!uid) return;
    if (isPublicDemo()) {
      // Read-only and seeded relative to today, so a new day means a new seed.
      if (isStale()) signInAsDemo();
      return;
    }
    setLoadingDay(true);
    try {
      await refreshDailyState(uid);
    } finally {
      setLoadingDay(false);
    }
  }, [uid, setLoadingDay]);

  useEffect(() => {
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && isStale()) refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  return { refresh };
};

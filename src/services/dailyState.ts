import { useAppStore } from '../store/useAppStore';
import { todayStr } from '../utils/date';
import { getOrAssignDailyChallenge, previewTomorrowChallenge } from './challengeEngine';
import { completeChallenge, getAllCompletions } from './challengeService';
import { getChapterFocus } from './chapterService';
import { isDemoUid, isFirebaseConfigured } from './demoMode';
import { getPersonalization } from './personalizationService';
import { getPreferences } from './preferencesService';
import { getStreakRecord } from './streakService';

const orUndefined = <T>(promise: Promise<T>): Promise<T | undefined> =>
  promise.catch(() => undefined);

/**
 * Brings the store up to date with Firestore and makes sure there is a
 * challenge for today. Never rejects: a part that cannot be fetched keeps its
 * last known value, so a network blip does not blank the screen.
 *
 * A local session has nothing to fetch, so only the challenge is filled in.
 */
export const refreshDailyState = async (uid: string): Promise<void> => {
  const date = todayStr();
  const localOnly = isDemoUid(uid) || !isFirebaseConfigured();

  const [preferences, remoteStreak, remoteHistory] = await Promise.all([
    orUndefined(getPreferences(uid)),
    localOnly ? undefined : orUndefined(getStreakRecord(uid)),
    localOnly ? undefined : orUndefined(getAllCompletions(uid)),
  ]);

  // Read after the fetch: the user may have finished today's challenge, or
  // signed out, while it was in flight.
  const store = useAppStore.getState();
  if (store.user?.uid !== uid) return;

  // A win from today that the server has not seen is one whose save failed.
  // Keep it and try again rather than overwrite it with the older history.
  const unsaved =
    remoteHistory && !remoteHistory.some((c) => c.date === date)
      ? store.allCompletions.find((c) => c.date === date)
      : undefined;

  if (remoteHistory) store.setAllCompletions(unsaved ? [unsaved, ...remoteHistory] : remoteHistory);
  if (remoteStreak !== undefined && !unsaved) store.setStreak(remoteStreak);
  if (unsaved) {
    completeChallenge(uid, unsaved.challengeId, unsaved.note).catch((e) =>
      console.warn('Could not save today’s completion yet:', e),
    );
  }

  const assigned = store.todayChallengeDate === date ? store.todayChallenge : null;
  if (localOnly && assigned) return;

  const { allCompletions, activeChapter } = useAppStore.getState();
  const personalization = getPersonalization(allCompletions);
  const focus = getChapterFocus(activeChapter);

  const challenge = await getOrAssignDailyChallenge(
    uid,
    date,
    preferences ?? null,
    personalization,
    focus,
  ).catch(
    () =>
      // Offline: keep what is on screen, or make the same pick without saving it.
      assigned ??
      previewTomorrowChallenge(
        uid,
        date,
        allCompletions.slice(0, 7).map((c) => c.challengeId),
        preferences ?? null,
        personalization,
        focus,
      ),
  );

  if (useAppStore.getState().user?.uid === uid) {
    useAppStore.getState().setTodayChallenge(challenge, date);
  }
};

import { useEffect, useState } from 'react';
import { Challenge, CompletedChallenge, ActiveChapter } from '../types';
import { previewTomorrowChallenge } from '../services/challengeEngine';
import { getPersonalization } from '../services/personalizationService';
import { getPreferences } from '../services/preferencesService';
import { getChapterFocus } from '../services/chapterService';
import { offsetDateKey, todayStr } from '../utils/date';

const RECENT_WINDOW_DAYS = 7;

/**
 * Locally computes tomorrow's challenge preview from the user's history so
 * it can be shown right after a completion without another Firestore write.
 * Recomputes when history, chapter, or user changes.
 */
export const useTomorrowPreview = (
  uid: string | undefined,
  allCompletions: CompletedChallenge[],
  activeChapter: ActiveChapter | null,
): Challenge | null => {
  const [preview, setPreview] = useState<Challenge | null>(null);

  useEffect(() => {
    if (!uid) return;
    const today = todayStr();
    const cutoffStr = offsetDateKey(today, -RECENT_WINDOW_DAYS);

    const recentIds = allCompletions.filter((c) => c.date >= cutoffStr).map((c) => c.challengeId);

    getPreferences(uid)
      .catch(() => null)
      .then((prefs) => {
        setPreview(
          previewTomorrowChallenge(
            uid,
            offsetDateKey(today, 1),
            recentIds,
            prefs,
            getPersonalization(allCompletions),
            getChapterFocus(activeChapter),
          ),
        );
      });
  }, [uid, allCompletions, activeChapter?.chapterId]);

  return preview;
};

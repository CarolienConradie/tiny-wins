import { useEffect, useState } from 'react';
import { Challenge, CompletedChallenge, ActiveChapter } from '../types';
import { previewTomorrowChallenge } from '../services/challengeEngine';
import { buildPersonalizationProfile } from '../services/personalizationService';
import { getPreferences } from '../services/preferencesService';
import { CHAPTER_MAP } from '../constants/chapters';
import { toDateKey } from '../utils/date';

const tomorrowDate = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toDateKey(d);
};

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
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - RECENT_WINDOW_DAYS);
    const cutoffStr = toDateKey(cutoff);

    const recentIds = allCompletions.filter((c) => c.date >= cutoffStr).map((c) => c.challengeId);

    const personalization =
      allCompletions.length > 0 ? buildPersonalizationProfile(allCompletions) : null;

    const chapterFocus = activeChapter
      ? (CHAPTER_MAP[activeChapter.chapterId]?.focusCategories ?? [])
      : [];

    getPreferences(uid)
      .catch(() => null)
      .then((prefs) => {
        setPreview(
          previewTomorrowChallenge(
            uid,
            tomorrowDate(),
            recentIds,
            prefs,
            personalization,
            chapterFocus,
          ),
        );
      });
  }, [uid, allCompletions, activeChapter?.chapterId]);

  return preview;
};

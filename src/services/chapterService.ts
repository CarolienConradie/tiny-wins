/**
 * Chapter Service — pure functions, no Firestore.
 *
 * Derives chapter progress from the user's completion history. Progress is
 * computed from data rather than tracked separately, so it stays correct even
 * if completions sync in late or out of order.
 */

import { CHAPTER_MAP } from '../constants/chapters';
import {
  ActiveChapter,
  Category,
  ChapterProgress,
  CompletedChallenge,
  LifeChapter,
} from '../types';
import { offsetDateKey } from '../utils/date';

/** Inclusive list of YYYY-MM-DD date strings the chapter window spans. */
const chapterWindowDates = (startDate: string, durationDays: number): string[] =>
  Array.from({ length: durationDays }, (_, i) => offsetDateKey(startDate, i));

/** Whole days elapsed since startDate (0 on the start day itself). */
const daysSince = (startDate: string, today: string): number => {
  const a = new Date(startDate + 'T00:00:00').getTime();
  const b = new Date(today + 'T00:00:00').getTime();
  return Math.max(0, Math.round((b - a) / 86_400_000));
};

/** Categories the daily challenge should lean toward; empty when nothing is active. */
export const getChapterFocus = (active: ActiveChapter | null): Category[] =>
  active ? (CHAPTER_MAP[active.chapterId]?.focusCategories ?? []) : [];

export const getChapterProgress = (
  active: ActiveChapter,
  chapter: LifeChapter,
  today: string,
  completions: CompletedChallenge[],
): ChapterProgress => {
  const window = new Set(chapterWindowDates(active.startDate, chapter.durationDays));
  const completedCount = new Set(completions.filter((c) => window.has(c.date)).map((c) => c.date))
    .size;

  const elapsed = daysSince(active.startDate, today);
  const dayIndex = Math.min(elapsed + 1, chapter.durationDays);
  const windowElapsed = elapsed >= chapter.durationDays;
  const fraction = Math.min(completedCount / chapter.durationDays, 1);
  const isComplete = completedCount >= chapter.durationDays || windowElapsed;

  return {
    dayIndex,
    totalDays: chapter.durationDays,
    completedCount,
    fraction,
    isComplete,
    windowElapsed,
  };
};

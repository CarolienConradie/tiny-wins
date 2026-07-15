import { useAppStore } from './useAppStore';
import type { ActiveChapter } from '../types';

interface ChapterStoreHook {
  activeChapter: ActiveChapter | null;
  completedChapterIds: string[];
  startChapter: (chapterId: string, startDate: string) => void;
  endChapter: () => void;
  completeChapter: (chapterId: string) => void;
}

export const useChapterStore = (): ChapterStoreHook =>
  useAppStore((s) => ({
    activeChapter: s.activeChapter,
    completedChapterIds: s.completedChapterIds,
    startChapter: s.startChapter,
    endChapter: s.endChapter,
    completeChapter: s.completeChapter,
  }));

import { useShallow } from 'zustand/shallow';
import { useAppStore } from './useAppStore';
import type { ActiveChapter } from '../types';

interface ChapterStoreHook {
  activeChapter: ActiveChapter | null;
  completedChapterIds: string[];
  startChapter: (chapterId: string, startDate: string) => void;
  endChapter: () => void;
  completeChapter: (chapterId: string) => void;
}

// See [[authStore.ts]] — useShallow prevents the fresh-object-per-call
// selector from tripping useSyncExternalStore into an infinite re-render.
export const useChapterStore = (): ChapterStoreHook =>
  useAppStore(
    useShallow((s) => ({
      activeChapter: s.activeChapter,
      completedChapterIds: s.completedChapterIds,
      startChapter: s.startChapter,
      endChapter: s.endChapter,
      completeChapter: s.completeChapter,
    })),
  );

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActiveChapter } from '../types';

interface ChapterState {
  activeChapter: ActiveChapter | null;
  /** Chapter ids the user has finished — used to show a "completed" badge */
  completedChapterIds: string[];

  startChapter: (chapterId: string, startDate: string) => void;
  endChapter: () => void;
  completeChapter: (chapterId: string) => void;
}

export const useChapterStore = create<ChapterState>()(
  persist(
    (set) => ({
      activeChapter: null,
      completedChapterIds: [],

      startChapter: (chapterId, startDate) =>
        set({ activeChapter: { chapterId, startDate } }),

      endChapter: () => set({ activeChapter: null }),

      completeChapter: (chapterId) =>
        set((state) => ({
          activeChapter: null,
          completedChapterIds: state.completedChapterIds.includes(chapterId)
            ? state.completedChapterIds
            : [...state.completedChapterIds, chapterId],
        })),
    }),
    {
      name: 'tinywins-chapters',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

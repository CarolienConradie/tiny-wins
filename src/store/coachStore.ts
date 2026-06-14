import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CoachMessage } from '../types';

interface CoachState {
  messages: CoachMessage[];
  addMessage: (message: CoachMessage) => void;
  clear: () => void;
}

export const useCoachStore = create<CoachState>()(
  persist(
    (set) => ({
      messages: [],
      addMessage: (message) =>
        set((state) => ({ messages: [...state.messages, message] })),
      clear: () => set({ messages: [] }),
    }),
    {
      name: 'tinywins-coach',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

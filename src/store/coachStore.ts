import { useShallow } from 'zustand/shallow';
import { useAppStore } from './useAppStore';
import type { CoachMessage } from '../types';

interface CoachStoreHook {
  messages: CoachMessage[];
  addMessage: (message: CoachMessage) => void;
  clear: () => void;
}

// See [[authStore.ts]] — useShallow prevents the fresh-object-per-call
// selector from tripping useSyncExternalStore into an infinite re-render.
export const useCoachStore = (): CoachStoreHook =>
  useAppStore(
    useShallow((s) => ({
      messages: s.messages,
      addMessage: s.addMessage,
      clear: s.clearMessages,
    })),
  );

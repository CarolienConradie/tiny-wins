import { useAppStore } from './useAppStore';
import type { CoachMessage } from '../types';

interface CoachStoreHook {
  messages: CoachMessage[];
  addMessage: (message: CoachMessage) => void;
  clear: () => void;
}

export const useCoachStore = (): CoachStoreHook =>
  useAppStore((s) => ({
    messages: s.messages,
    addMessage: s.addMessage,
    clear: s.clearMessages,
  }));

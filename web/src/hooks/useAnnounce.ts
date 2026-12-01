import { create } from 'zustand';

interface LiveState {
  message: string;
  tick: number;
  announce(message: string): void;
}

export const useLiveStore = create<LiveState>((set) => ({
  message: '',
  tick: 0,
  announce: (message) => set((s) => ({ message, tick: s.tick + 1 })),
}));

export function useAnnounce(): (message: string) => void {
  return useLiveStore((s) => s.announce);
}

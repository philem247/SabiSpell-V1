import { create } from 'zustand';

interface LiveState {
  message: string;
  tick: number;
  result: string;
  resultTick: number;
  announce(message: string): void;
  /** Answer and round outcomes only, so they are never overwritten by letter echoes. */
  announceResult(message: string): void;
}

export const useLiveStore = create<LiveState>((set) => ({
  message: '',
  tick: 0,
  result: '',
  resultTick: 0,
  announce: (message) => set((s) => ({ message, tick: s.tick + 1 })),
  announceResult: (result) => set((s) => ({ result, resultTick: s.resultTick + 1 })),
}));

export function useAnnounce(): (message: string) => void {
  return useLiveStore((s) => s.announce);
}

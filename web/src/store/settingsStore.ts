import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Config } from '../config';
import { safeStorage } from './safeStorage';

interface SettingsState {
  reduceMotion: boolean;
  setReduceMotion(value: boolean): void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      reduceMotion: false,
      setReduceMotion: (value) => set({ reduceMotion: value }),
    }),
    {
      name: Config.STORAGE_KEYS.SETTINGS,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
    },
  ),
);

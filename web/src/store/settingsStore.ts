import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Config } from '../config';
import { safeStorage } from './safeStorage';

const DEFAULTS = {
  reduceMotion: false,
  /** Correct and wrong sounds only. Word audio cannot be muted in a round. */
  soundEffects: true,
  accessibleInput: false,
  wordClue: false,
  wordTimer: true,
};

export type SettingKey = keyof typeof DEFAULTS;

type SettingsState = Record<SettingKey, boolean> & {
  setReduceMotion(value: boolean): void;
  setSetting(key: SettingKey, value: boolean): void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setReduceMotion: (value) => set({ reduceMotion: value }),
      setSetting: (key, value) => set({ [key]: value }),
    }),
    {
      name: Config.STORAGE_KEYS.SETTINGS,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
    },
  ),
);

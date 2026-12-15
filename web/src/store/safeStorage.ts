import type { StateStorage } from 'zustand/middleware';

// Last raw string this tab read or successfully wrote, per key. Used to spot writes from other tabs.
const lastRaw = new Map<string, string | null>();

export const safeStorage: StateStorage = {
  getItem: (key) => {
    try {
      const raw = localStorage.getItem(key);
      lastRaw.set(key, raw);
      return raw;
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
      lastRaw.set(key, value);
    } catch (error) {
      // QuotaExceededError or blocked storage: keep playing with in-memory state.
      console.warn('SabiSpell could not save progress to this device.', error);
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
      lastRaw.set(key, null);
    } catch {
      // ignore
    }
  },
};

/** True when the stored value differs from what this tab last saw, meaning another tab wrote it. */
export function storageChangedElsewhere(key: string): boolean {
  try {
    return lastRaw.has(key) && localStorage.getItem(key) !== lastRaw.get(key);
  } catch {
    return false;
  }
}

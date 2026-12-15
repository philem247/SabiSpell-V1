import { Config } from '../config';
import { useProfileStore } from './profileStore';
import { useSettingsStore } from './settingsStore';

/** Keeps this tab's stores in step with writes from other tabs. Returns an uninstall function. */
export function installCrossTabSync(): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === Config.STORAGE_KEYS.PROFILE) void useProfileStore.persist.rehydrate();
    if (e.key === Config.STORAGE_KEYS.SETTINGS) void useSettingsStore.persist.rehydrate();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

import { Config } from '../config';
import { useProfileStore } from './profileStore';
import { storageChangedElsewhere } from './safeStorage';
import { useSettingsStore } from './settingsStore';

/** Keeps this tab's stores in step with writes from other tabs. Returns an uninstall function. */
export function installCrossTabSync(): () => void {
  const onStorage = (e: StorageEvent) => {
    // key === null means storage was cleared.
    if (e.key === null || e.key === Config.STORAGE_KEYS.PROFILE) void useProfileStore.persist.rehydrate();
    if (e.key === null || e.key === Config.STORAGE_KEYS.SETTINGS) void useSettingsStore.persist.rehydrate();
  };
  // A restored (bfcache) or re-shown tab may have missed events.
  const resync = () => {
    if (storageChangedElsewhere(Config.STORAGE_KEYS.PROFILE)) void useProfileStore.persist.rehydrate();
    if (storageChangedElsewhere(Config.STORAGE_KEYS.SETTINGS)) void useSettingsStore.persist.rehydrate();
  };
  const onPageShow = (e: PageTransitionEvent) => e.persisted && resync();
  const onVisible = () => document.visibilityState === 'visible' && resync();
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onPageShow);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

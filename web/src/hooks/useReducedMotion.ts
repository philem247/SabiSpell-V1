import { useEffect, useSyncExternalStore } from 'react';
import { useSettingsStore } from '../store/settingsStore';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const mql = window.matchMedia(QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

const osPrefersReduced = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches;

/** True when the OS or the in-app "Reduce motion" setting asks for less motion. Also mirrors the result onto <html data-reduce-motion>. */
export function useReducedMotion(): boolean {
  const os = useSyncExternalStore(subscribe, osPrefersReduced, () => false);
  const flag = useSettingsStore((s) => s.reduceMotion);
  const reduce = os || flag;
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = String(reduce);
  }, [reduce]);
  return reduce;
}

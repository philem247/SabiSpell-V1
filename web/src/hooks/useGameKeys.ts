import { useEffect, useLayoutEffect, useRef } from 'react';
import { isDialogOpen } from '../lib/dialog';

/** Page-wide key handler for the round. Skips anything that belongs to a field, a focused control, a dialog or the browser. */
export function useGameKeys(onKey: (e: KeyboardEvent) => void): void {
  const latest = useRef(onKey);
  useLayoutEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // defaultPrevented: Modal already used this Esc to close itself.
      // AltGr (Windows) arrives as ctrl+alt with AltGraph set; it types characters, so let it through.
      const altGr = e.ctrlKey && e.altKey && e.getModifierState('AltGraph');
      if (e.defaultPrevented || e.isComposing || ((e.ctrlKey || e.altKey || e.metaKey) && !altGr) || isDialogOpen()) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.repeat || target?.closest('button, a, summary')) return;
      }
      latest.current(e);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

const INTERACTION_EVENTS = ['keydown', 'pointerdown', 'touchstart'] as const;

/**
 * After a user-driven navigation, move focus to the new screen's h1 (or #main when there is none)
 * so keyboard and screen-reader users land at the top. Skips the initial render, cold-load redirects
 * (no user interaction yet), and any open dialog.
 * Scroll is not reset on route change; revisit when real long screens exist. Do not call window.scrollTo here (jsdom noise).
 */
export function useRouteFocus(): void {
  const { pathname } = useLocation();
  const lastPath = useRef(pathname);
  const interacted = useRef(false);

  useEffect(() => {
    const mark = () => {
      interacted.current = true;
    };
    const options = { capture: true, passive: true };
    for (const type of INTERACTION_EVENTS) document.addEventListener(type, mark, options);
    return () => {
      for (const type of INTERACTION_EVENTS) document.removeEventListener(type, mark, options);
    };
  }, []);

  useEffect(() => {
    const changed = lastPath.current !== pathname;
    lastPath.current = pathname;
    if (!changed || !interacted.current) return;
    if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
    const heading = document.querySelector<HTMLElement>('main h1');
    const target = heading ?? document.getElementById('main');
    if (!target) return;
    if (heading) heading.tabIndex = -1;
    target.focus();
  }, [pathname]);
}

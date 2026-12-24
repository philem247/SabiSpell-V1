import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

/**
 * Holds back Back (or any navigation to another screen) while `busy()` is true and calls `ask` instead.
 * Call the returned function just before leaving on purpose.
 */
export function useLeaveGuard(busy: () => boolean, ask: () => void): () => void {
  const leaving = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation: from, nextLocation: to }) =>
      !leaving.current && (from.pathname !== to.pathname || from.search !== to.search) && busy(),
  );
  // Reset at once: the dialog's own state remembers the question, and Leave navigates afresh.
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    blocker.reset();
    ask();
  }, [blocker, ask]);
  return () => {
    leaving.current = true;
  };
}

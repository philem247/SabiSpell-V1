import { useEffect, useState } from 'react';

// Shell's useReducedMotion mirrors the OS and in-app settings onto <html>.
const reduced = () => document.documentElement.dataset.reduceMotion === 'true';

/** Animates a number from 0 to target. Show it aria-hidden and give screen readers the final value. */
export function useCountUp(target: number, ms = 600): number {
  const [value, setValue] = useState(() => (reduced() ? target : 0));
  useEffect(() => {
    if (reduced()) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step() {
      const t = Math.min(1, (performance.now() - start) / ms);
      setValue(Math.round(target * t));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

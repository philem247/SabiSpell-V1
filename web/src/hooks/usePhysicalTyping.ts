import { useEffect, useState } from 'react';

/** Letters may be typed on a physical keyboard only on mouse devices, and only until the screen is touched. */
export function usePhysicalTyping(): boolean {
  const [allowed, setAllowed] = useState(
    () => window.matchMedia('(pointer: fine)').matches && window.matchMedia('(hover: hover)').matches,
  );
  useEffect(() => {
    const off = () => setAllowed(false);
    document.addEventListener('touchstart', off, { once: true, passive: true });
    return () => document.removeEventListener('touchstart', off);
  }, []);
  return allowed;
}

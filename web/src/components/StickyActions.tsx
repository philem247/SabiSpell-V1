import type { ReactNode } from 'react';

/** Bottom button block of a full-height screen. Sticky only on screens tall enough that it cannot cover the focused heading (WCAG 2.4.11). */
export default function StickyActions({ children }: { children: ReactNode }) {
  return (
    <div className="bottom-0 mt-auto flex w-full flex-col gap-3 bg-background pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] [@media(min-height:32rem)]:sticky">
      {children}
    </div>
  );
}

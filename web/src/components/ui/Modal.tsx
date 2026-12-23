import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  /** Run on Esc. Must be the non-destructive choice, for example "Keep playing". */
  onSafeAction(): void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Focus target on close. Defaults to the element focused when the modal opened. */
  returnFocusRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

const FOCUSABLE = 'button, [href], input:not([type="hidden"]), select, textarea, summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

function visible(el: HTMLElement, root: HTMLElement): boolean {
  // getClientRects is empty for everything in jsdom, so test computed styles up to the panel.
  for (let n: HTMLElement | null = el; n && n !== root.parentElement; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (n.hidden || s.display === 'none' || s.visibility === 'hidden') return false;
  }
  return true;
}

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.matches(':disabled') && !el.closest('[inert]') && visible(el, root),
  );
}

// Refcounts so stacked modals and strict-mode double effects restore exactly once.
// Known limitation: body children added after a modal opens are not made inert.
const inertHolds = new Map<Element, number>();
const stack: Element[] = [];
let scrollHolds = 0;
let prevOverflow = '';

function lockPage(host: Element): () => void {
  const held = [...document.body.children].filter(
    (el) =>
      el !== host && !el.hasAttribute('data-live-region') && (inertHolds.has(el) || !el.hasAttribute('inert')),
  );
  held.forEach((el) => {
    const n = inertHolds.get(el) ?? 0;
    if (n === 0) el.setAttribute('inert', '');
    inertHolds.set(el, n + 1);
  });
  if (scrollHolds++ === 0) {
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  return () => {
    held.forEach((el) => {
      const n = (inertHolds.get(el) ?? 1) - 1;
      if (n > 0) inertHolds.set(el, n);
      else {
        inertHolds.delete(el);
        el.removeAttribute('inert');
      }
    });
    if (--scrollHolds === 0) document.body.style.overflow = prevOverflow;
  };
}

export default function Modal({
  open,
  title,
  description,
  onSafeAction,
  initialFocusRef,
  returnFocusRef,
  children,
}: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const safeRef = useRef(onSafeAction);
  useEffect(() => {
    safeRef.current = onSafeAction;
  });

  useLayoutEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const host = hostRef.current;
    const panel = panelRef.current;
    if (!host || !panel) return;
    const unlock = lockPage(host);
    stack.push(host);
    const top = () => stack[stack.length - 1] === host;
    const first = () => focusables(panel)[0] ?? panel;
    const recover = () => {
      if (top() && !panel.contains(document.activeElement)) first().focus();
    };
    (initialFocusRef?.current ?? first()).focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (!top()) return;
      if (e.key === 'Escape') {
        // defaultPrevented: this Esc was already used, for example by the field that just opened this modal.
        if (e.isComposing || e.defaultPrevented) return;
        e.preventDefault();
        safeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables(panel);
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const active = document.activeElement;
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (!panel.contains(active) || active === panel || active === edge) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', recover);
    // The focused child can unmount, which drops focus to body without a focusin.
    const mo = new MutationObserver(recover);
    mo.observe(panel, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', recover);
      stack.splice(stack.indexOf(host), 1);
      unlock();
      const target = returnFocusRef?.current ?? opener;
      if (target && target.isConnected && target !== document.body) target.focus?.();
    };
  }, [open, initialFocusRef, returnFocusRef]);

  if (!open) return null;

  return createPortal(
    <div
      ref={hostRef}
      className="fixed inset-0 z-50 grid grid-rows-[minmax(0,1fr)] place-items-center overscroll-contain bg-ink/50 p-4"
      // Backdrop click keeps focus where it is and never closes.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className="max-h-full w-full max-w-sm overflow-y-auto rounded-lg bg-surface p-6 shadow-chunky outline-none"
      >
        <h2 id={titleId} className="text-xl font-extrabold">
          {title}
        </h2>
        {description && (
          <p id={descId} className="mt-2 text-base text-muted">
            {description}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-3">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

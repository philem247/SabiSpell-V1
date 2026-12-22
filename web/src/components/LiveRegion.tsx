import { createPortal } from 'react-dom';
import { useLiveStore } from '../hooks/useAnnounce';

// Portaled to <body> with data-live-region: Modal makes the React root inert but skips these.
function Region({ id, message, tick }: { id?: string; message: string; tick: number }) {
  return createPortal(
    <div id={id} data-live-region="" role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
      {/* Zero-width space on odd ticks so an identical message still changes the text node. */}
      {tick % 2 === 1 ? '\u200B' : ''}
    </div>,
    document.body,
  );
}

/** Mount once in the shell. Must stay in the DOM so screen readers register it before the first message. */
export default function LiveRegion() {
  const message = useLiveStore((s) => s.message);
  const tick = useLiveStore((s) => s.tick);
  return <Region message={message} tick={tick} />;
}

/** Second persistent announcer, only for answer and round results (announceResult). */
export function ResultStatus() {
  const result = useLiveStore((s) => s.result);
  const tick = useLiveStore((s) => s.resultTick);
  return <Region id="result-status" message={result} tick={tick} />;
}

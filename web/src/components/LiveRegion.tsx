import { useLiveStore } from '../hooks/useAnnounce';

/** Mount once in the shell. Must stay in the DOM so screen readers register it before the first message. */
export default function LiveRegion() {
  const message = useLiveStore((s) => s.message);
  const tick = useLiveStore((s) => s.tick);
  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
      {/* Zero-width space on odd ticks so an identical message still changes the text node. */}
      {tick % 2 === 1 ? '\u200B' : ''}
    </div>
  );
}

/** Second persistent announcer, only for round and result messages. Pair with id="result-status" writes. */
export function ResultStatus() {
  return <div id="result-status" role="status" aria-live="polite" aria-atomic="true" className="sr-only" />;
}

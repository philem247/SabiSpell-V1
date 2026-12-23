import { useCallback, useEffect, useRef, useState } from 'react';
import { playWord, stopWord } from '../services/wordAudio';
import type { Word } from '../types';
import { useAnnounce } from './useAnnounce';

export function useWordAudio() {
  const announce = useAnnounce();
  const [failed, setFailed] = useState(false);
  // Bumped by every play() and on unmount, so only the latest live call may set state.
  const latest = useRef(0);
  useEffect(
    () => () => {
      latest.current++;
      stopWord();
    },
    [],
  );

  /** Call straight from a click or key handler. quiet: first play of a word, where focus already announces the word number. */
  const play = useCallback(
    async (word: Word, quiet = false) => {
      const id = ++latest.current;
      if (!quiet) announce('Playing');
      const ok = await playWord(word);
      if (id !== latest.current) return;
      setFailed(!ok);
      if (!ok) announce('Cannot play the sound.');
    },
    [announce],
  );
  return { failed, play };
}

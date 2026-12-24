import { useState } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import Button from '../ui/Button';
import Icon from '../ui/Icon';

interface SpeakerPanelProps {
  failed: boolean;
  onReplay(): void;
  /** The definition of the word. */
  clue: string;
}

/** Give it key={word.id} so an opened clue closes with the next word. */
export default function SpeakerPanel({ failed, onReplay, clue }: SpeakerPanelProps) {
  const alwaysClue = useSettingsStore((s) => s.wordClue);
  const [opened, setOpened] = useState(false);
  const showClue = alwaysClue || opened;
  return (
    <div className="flex flex-col items-center">
      {failed && <p className="text-base font-bold text-danger-text">Cannot play the sound.</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {/* One button for both states, so focus stays when Retry works. No focus on mouse press: see SpellingKeyboard. */}
        <button
          type="button"
          onClick={onReplay}
          onMouseDown={(e) => e.preventDefault()}
          className="play-replay group flex min-w-20 flex-col items-center gap-0.5 rounded-lg text-sm font-bold text-muted"
        >
          <span className="play-speaker grid size-18 place-items-center rounded-full bg-brand-600 text-white shadow-chunky transition-transform duration-100 group-active:translate-y-0.5">
            <Icon name="speaker" size={36} />
          </span>
          {failed ? 'Retry' : 'Play word again'}
        </button>
        {failed && !showClue && (
          <Button variant="secondary" className="self-center" onClick={() => setOpened(true)}>
            Show clue
          </Button>
        )}
      </div>
      {/* Always mounted, so opening the clue is announced. */}
      <p role="status" className="text-center text-base">
        {showClue && (
          <>
            <span className="font-extrabold">Clue: </span>
            <span>{clue}</span>
          </>
        )}
      </p>
    </div>
  );
}

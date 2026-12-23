import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useGameKeys } from '../../hooks/useGameKeys';
import { usePhysicalTyping } from '../../hooks/usePhysicalTyping';
import { addLetter, applyTone, cleanTyped, deleteLast, letterName, splitLetters, type Tone } from '../../services/letters';
import { useSettingsStore } from '../../store/settingsStore';
import type { Word } from '../../types';
import { getProverbForWord } from '../../services/wordbank';
import Button from '../ui/Button';
import Card from '../ui/Card';
import AnswerSlots from './AnswerSlots';
import MaskedSentence, { MaskedText } from './MaskedSentence';
import SpeakerPanel from './SpeakerPanel';
import SpellingKeyboard, { keyboardLetters } from './SpellingKeyboard';

interface SpellingPadProps {
  word: Word;
  value: string;
  onChange(value: string): void;
  /** Called only when every slot is filled. */
  onSubmit(): void;
  onReplay(): void;
  audioFailed: boolean;
  onLeave?(): void;
  hint?: ReactNode;
  /** Id of the text that says which word this is, for the accessible field. */
  describedBy?: string;
}

const LIT_MS = 120;

export default function SpellingPad({
  word,
  value,
  onChange,
  onSubmit,
  onReplay,
  audioFailed,
  onLeave,
  hint,
  describedBy,
}: SpellingPadProps) {
  const announce = useAnnounce();
  const accessible = useSettingsStore((s) => s.accessibleInput);
  const canType = usePhysicalTyping();
  const [note, setNote] = useState('');
  const [lit, setLit] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  // The warning belongs to one value; a hint changes the value without going through this component's keys.
  const [noteValue, setNoteValue] = useState(value);
  if (noteValue !== value) {
    setNoteValue(value);
    setNote('');
  }
  const yoruba = word.language === 'yo';
  const length = splitLetters(word.text).length;
  const proverb = getProverbForWord(word.id);
  const typed = splitLetters(value);

  useEffect(() => {
    if (accessible) inputRef.current?.focus();
  }, [accessible]);

  useEffect(() => {
    if (!lit) return;
    const id = setTimeout(() => setLit(undefined), LIT_MS);
    return () => clearTimeout(id);
  }, [lit]);

  const warn = (text: string) => {
    setNote(text);
    announce(text);
  };
  const press = (letter: string) => {
    if (typed.length >= length) return warn('All letters are filled');
    onChange(addLetter(value, letter, length));
    announce(letterName(letter));
  };
  const remove = () => {
    if (typed.length === 0) return;
    onChange(deleteLast(value));
    announce(`deleted ${letterName(typed[typed.length - 1])}`);
  };
  const mark = (tone: Tone) => {
    const next = applyTone(value, tone);
    if (next === null) return warn('No vowel to mark');
    onChange(next);
    announce(letterName(splitLetters(next).find((l, i) => l !== typed[i])!));
  };
  const submit = () => {
    const missing = length - typed.length;
    if (missing > 0) return warn(`${missing} ${missing === 1 ? 'letter' : 'letters'} to go`);
    onSubmit();
  };

  useGameKeys((e) => {
    const letter = e.key.toLowerCase().normalize('NFC');
    const command = { Enter: submit, ' ': onReplay, Backspace: remove, Escape: onLeave }[e.key];
    if (command) {
      e.preventDefault();
      if (e.key === 'Backspace') setLit('delete');
      command();
    } else if (canType && !accessible && keyboardLetters(yoruba).includes(letter)) {
      e.preventDefault();
      setLit(letter);
      press(letter);
    }
  });

  return (
    <div className="flex flex-1 flex-col">
    <div className="flex flex-1 flex-col gap-1.5 lg:grid lg:flex-none lg:grid-cols-2 lg:gap-6">
      <div className="flex flex-col gap-1.5 md:gap-3 lg:justify-center lg:rounded-2xl lg:border-2 lg:border-border lg:bg-surface lg:p-8">
        <SpeakerPanel failed={audioFailed} onReplay={onReplay} clue={word.definition} />
        <Card className="px-3 py-2 md:py-5 md:text-center md:text-xl">
          <MaskedSentence word={word} />
        </Card>
        <div>
        {/* The field is visually hidden, so the slots are its click target. */}
        <div
          onClick={() => inputRef.current?.focus()}
          className="rounded-lg outline-offset-4 outline-ink has-[input:focus-visible]:outline-3"
        >
          {accessible && (
            <input
              ref={inputRef}
              type="text"
              aria-label="Type the word you heard"
              aria-describedby={describedBy}
              lang={word.language}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              value={value}
              onChange={(e) => onChange(cleanTyped(e.target.value, length))}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter') {
                  // Or the same press clicks whatever submit moves focus to.
                  e.preventDefault();
                  if (!e.repeat) submit();
                }
                if (e.key === ' ') {
                  e.preventDefault();
                  if (!e.repeat) onReplay();
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  onLeave?.();
                }
              }}
              className="sr-only"
            />
          )}
          <AnswerSlots value={value} length={length} lang={word.language} />
        </div>
          {/* Spoken through the live region; min height keeps the keyboard from jumping. */}
          <p className="min-h-4 text-center text-sm leading-4 font-bold text-muted">{note}</p>
        </div>
        {proverb && (
          <Card className="border-2 border-gold-600 bg-gold-100 px-3 py-2">
            <h2 className="text-base leading-5 font-extrabold">Proverb hint</h2>
            <p lang={proverb.language} className="text-sm leading-5">
              <MaskedText text={proverb.original} word={word.text} />
            </p>
          </Card>
        )}
        {hint}
      </div>
      {/* A white panel: bleeding over the page padding on phones, a rounded card from md up. */}
      <div className="-mx-4 mt-auto flex flex-col gap-1.5 border-t border-border bg-surface px-1 pt-1.5 md:mx-auto md:w-full md:max-w-[35rem] md:rounded-2xl md:border-2 md:p-2 lg:mx-0 lg:mt-0 lg:max-w-none lg:justify-center">
        <SpellingKeyboard
          yoruba={yoruba}
          onLetter={press}
          onTone={mark}
          onDelete={remove}
          lit={lit}
          hiddenFromAT={accessible}
        />
        <Button className="mx-2 md:mx-0" aria-label="Check answer" onClick={submit} onMouseDown={(e) => e.preventDefault()}>
          Check
        </Button>
      </div>
    </div>
      {canType && (
        <p className="mt-auto hidden pt-4 text-center text-sm font-bold text-muted lg:block">
          Enter to check, Space to replay, Esc to leave
        </p>
      )}
    </div>
  );
}

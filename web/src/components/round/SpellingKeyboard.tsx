import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { letterName, type Tone } from '../../services/letters';
import Icon from '../ui/Icon';

const LATIN = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => [...row]);
const DOTTED = ['ẹ', 'ọ', 'ṣ'];
const TONES: Tone[] = ['grave', 'acute'];
const TONE_FACE: Record<string, string> = { grave: '\u25CC\u0300', acute: '\u25CC\u0301' };

const isTone = (key: string): key is Tone => key in TONE_FACE;

export function keyboardLetters(yoruba: boolean): string[] {
  return [...LATIN.flat(), ...(yoruba ? DOTTED : [])];
}

interface SpellingKeyboardProps {
  yoruba: boolean;
  onLetter(letter: string): void;
  onTone(tone: Tone): void;
  onDelete(): void;
  /** Key to light up while the matching physical key is pressed: a letter or "delete". */
  lit?: string;
  /** Accessible input mode: a text field replaces the keyboard for assistive technology. */
  hiddenFromAT?: boolean;
}

export default function SpellingKeyboard({ yoruba, onLetter, onTone, onDelete, lit, hiddenFromAT }: SpellingKeyboardProps) {
  const rows: string[][] = yoruba ? [[...DOTTED, ...TONES], ...LATIN] : LATIN;
  const [tabKey, setTabKey] = useState(rows[0][0]);
  const groupRef = useRef<HTMLDivElement>(null);

  const moveFocus = (e: KeyboardEvent) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key;
    const r = rows.findIndex((row) => row.includes(key ?? ''));
    if (r < 0) return; // delete is its own tab stop
    const c = rows[r].indexOf(key!);
    const clampTo = (row: string[], i: number) => row[Math.min(row.length - 1, Math.max(0, i))];
    const targets: Record<string, () => string> = {
      ArrowLeft: () => clampTo(rows[r], c - 1),
      ArrowRight: () => clampTo(rows[r], c + 1),
      ArrowUp: () => clampTo(rows[Math.max(0, r - 1)], c),
      ArrowDown: () => clampTo(rows[Math.min(rows.length - 1, r + 1)], c),
      Home: () => rows[r][0],
      End: () => rows[r][rows[r].length - 1],
    };
    if (!Object.hasOwn(targets, e.key)) return;
    e.preventDefault();
    const next = targets[e.key]();
    setTabKey(next);
    groupRef.current?.querySelector<HTMLElement>(`[data-key="${next}"]`)?.focus();
  };

  const renderKey = (key: string, label: string, face: ReactNode, onPress: () => void, tabbable: boolean) => (
    // The button is wider than its face, so the gaps between faces are part of the hit area.
    <button
      key={key}
      type="button"
      data-key={key}
      data-lit={lit === key || undefined}
      aria-label={label}
      tabIndex={tabbable && !hiddenFromAT ? 0 : -1}
      onFocus={() => key !== 'delete' && setTabKey(key)}
      onClick={onPress}
      className="group flex min-w-6 flex-1 touch-manipulation px-0.5 py-1 max-[359px]:min-w-11"
    >
      <span
        className={cx(
          'grid min-h-13 w-full place-items-center rounded-md border-2 border-border-strong text-xl font-extrabold uppercase shadow-[0_3px_0_var(--color-border-strong)] transition-transform duration-60 group-active:translate-y-0.5 group-data-lit:translate-y-0.5 group-data-lit:bg-brand-100',
          isTone(key) || DOTTED.includes(key) ? 'bg-brand-50 text-brand-700' : 'bg-surface text-ink',
        )}
      >
        {face}
      </span>
    </button>
  );

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Spelling keyboard"
      aria-hidden={hiddenFromAT || undefined}
      onKeyDown={moveFocus}
      // Keep focus where it is on mouse press, so a later physical Enter still means Check.
      onMouseDown={(e) => e.preventDefault()}
      className="mx-auto w-full max-w-xl select-none"
    >
      {rows.map((row, r) => (
        <div key={r} className="flex flex-wrap justify-center">
          {row.map((key) =>
            isTone(key)
              ? renderKey(key, `${key} tone mark`, TONE_FACE[key], () => onTone(key), key === tabKey)
              : renderKey(key, letterName(key), key, () => onLetter(key), key === tabKey),
          )}
          {r === rows.length - 1 &&
            renderKey('delete', 'Delete last letter', <Icon name="backspace" size={24} />, onDelete, true)}
        </div>
      ))}
    </div>
  );
}

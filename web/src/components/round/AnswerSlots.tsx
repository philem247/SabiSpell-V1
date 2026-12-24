import { cx } from '../../lib/cx';
import { splitLetters } from '../../services/letters';

const TONE = {
  typing: 'border-brand-600 bg-surface text-ink',
  correct: 'border-success-text bg-success-50 text-success-text',
  wrong: 'border-danger-text bg-danger-50 text-danger-text',
};

interface AnswerSlotsProps {
  value: string;
  length: number;
  lang: string;
  state?: keyof typeof TONE;
  /** Group name, when the letters are not the player's answer. */
  label?: string;
}

export default function AnswerSlots({ value, length, lang, state = 'typing', label }: AnswerSlotsProps) {
  const letters = splitLetters(value);
  return (
    <div role="group" aria-label={label ?? `Your answer, ${length} letters`} lang={lang}>
      <span className="sr-only">{value || 'empty'}</span>
      <span aria-hidden="true" className={cx('play-slots flex flex-wrap justify-center gap-1.5', state === 'wrong' && 'anim-shake')}>
        {Array.from({ length }, (_, i) => {
          const letter = letters[i];
          return (
            <span
              // The letter is in the key so a newly filled slot remounts and plays its pop.
              key={`${i}${letter ?? ''}`}
              data-slot={letter ? 'filled' : 'empty'}
              style={state === 'correct' ? { animationDelay: `${i * 40}ms` } : undefined}
              className={cx(
                'play-slot grid min-h-12 min-w-7 max-w-12 flex-1 place-items-center rounded-md border-2 text-2xl font-extrabold',
                letter ? TONE[state] : 'border-border-strong bg-surface',
                letter && state === 'typing' && 'anim-pop',
                state === 'correct' && 'anim-flip',
              )}
            >
              {letter}
            </span>
          );
        })}
      </span>
    </div>
  );
}

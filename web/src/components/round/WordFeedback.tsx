import { useEffect, useRef } from 'react';
import { useLiveStore } from '../../hooks/useAnnounce';
import { useGameKeys } from '../../hooks/useGameKeys';
import { cx } from '../../lib/cx';
import { splitLetters } from '../../services/letters';
import { getProverbForWord } from '../../services/wordbank';
import type { SessionHistoryItem } from '../../store/gameStore';
import Mascot from '../Mascot';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Icon from '../ui/Icon';
import AnswerSlots from './AnswerSlots';

interface WordFeedbackProps {
  item: SessionHistoryItem;
  /** Skill level after this answer. */
  skill: number;
  practice: boolean;
  isLast: boolean;
  /** Correct answers in a row, this one included. */
  spellStreak: number;
  onNext(): void;
  onEnd(): void;
}

export default function WordFeedback({ item, skill, practice, isLast, spellStreak, onNext, onEnd }: WordFeedbackProps) {
  const { word, isCorrect, delta, reward, streakBonus } = item;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const announceResult = useLiveStore((s) => s.announceResult);
  const title = isCorrect ? 'Correct!' : item.timedOut ? "Time's up" : 'Not quite, good try!';
  const change = delta === 0 ? 'unchanged' : `${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)}`;
  const noPay = practice ? 'Practice only: no XP or coins.' : 'No XP or coins this time.';
  const paid = reward.xp > 0 || reward.coins > 0;
  const coins = `${reward.coins} ${reward.coins === 1 ? 'coin' : 'coins'}`;
  const proverb = getProverbForWord(word.id);
  const spoken = [
    !isCorrect && `The word is ${word.text}.`,
    paid ? `${reward.xp} XP and ${coins}.` : noPay,
    !practice && `Skill level ${change}${delta === 0 ? ' at' : ' to'} ${skill}.`,
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    headingRef.current?.focus();
    announceResult(spoken);
  }, [announceResult, spoken]);

  useGameKeys((e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    onNext();
  });

  const skillLine = !practice && (
    <p>
      {`Skill level ${skill} `}
      <span aria-hidden="true">{`(${delta >= 0 ? '+' : ''}${delta})`}</span>
      <span className="sr-only">{change}</span>
    </p>
  );

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6rem)] w-full max-w-xl flex-col items-center gap-3 text-center">
      <Mascot pose={isCorrect ? 'happy' : 'sad'} size={144} decorative />
      <h2
        ref={headingRef}
        tabIndex={-1}
        className={cx('flex items-center justify-center gap-2 text-3xl font-extrabold', isCorrect && 'text-success-text')}
      >
        {isCorrect && <Icon name="check" size={32} />}
        {title}
      </h2>
      {!isCorrect && (
        <>
          <p className="text-base text-muted">Every miss helps you remember it next time.</p>
          <Card className="anim-reveal flex w-full flex-col gap-3">
            {/* The tiles carry this as their group name. */}
            <p aria-hidden="true" className="flex items-center justify-center gap-1.5 font-bold text-muted">
              <Icon name="check" size={20} className="text-success-text" />
              Correct spelling
            </p>
            <AnswerSlots
              label="Correct spelling"
              value={word.text}
              length={splitLetters(word.text).length}
              lang={word.language}
              state="correct"
            />
            {item.userInput && (
              <p className="flex items-center justify-center gap-2 font-bold text-danger-text">
                <Icon name="cross" size={18} />
                <span>
                  Not quite: you typed <span lang={word.language}>{item.userInput}</span>
                </span>
              </p>
            )}
          </Card>
        </>
      )}
      {paid ? (
        <div className="grid w-full grid-cols-2 gap-3 font-bold">
          <p className="rounded-lg border-2 border-brand-600 bg-brand-50 py-3 text-brand-800">
            <span className="block text-4xl font-extrabold">{`+${reward.xp}`}</span> XP
          </p>
          <p className="rounded-lg border-2 border-gold-600 bg-gold-100 py-3 text-text-gold">
            <span className="block text-4xl font-extrabold">{`+${reward.coins}`}</span>{' '}
            {reward.coins === 1 ? 'coin' : 'coins'}
          </p>
        </div>
      ) : (
        <p className="font-bold text-muted">{noPay}</p>
      )}
      {streakBonus > 1 && (
        <p className="flex items-center gap-2 rounded-full border-2 border-streak bg-streak-50 px-4 py-1 text-sm font-bold">
          <Icon name="flame" size={18} className="text-streak" />
          {`Streak bonus x${streakBonus}: ${spellStreak} in a row!`}
        </p>
      )}
      <Card className="w-full">
        {isCorrect && (
          <p lang={word.language} className="text-2xl font-extrabold">
            {word.text}
          </p>
        )}
        <p className="text-base text-muted">{word.phonetic}</p>
        <p className="mt-2 text-base">{word.definition}</p>
        {word.tone_guide && <p className="mt-2 text-base text-muted">{word.tone_guide}</p>}
        {proverb && (
          <blockquote className="mt-3 border-t border-border pt-3 text-base">
            <p lang={proverb.language} className="font-bold">
              {proverb.original}
            </p>
            <p>{proverb.translation}</p>
          </blockquote>
        )}
      </Card>
      <div className="text-base font-bold text-muted">{skillLine}</div>
      {/* Sticky only on screens tall enough that it cannot cover the focused heading (WCAG 2.4.11). */}
      <div className="bottom-0 mt-auto flex w-full flex-col gap-3 bg-background pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] [@media(min-height:32rem)]:sticky">
        <Button onClick={onNext}>{isLast ? 'See results' : 'Next word'}</Button>
        {!isLast && (
          <Button variant="secondary" onClick={onEnd}>
            End session
          </Button>
        )}
      </div>
    </div>
  );
}

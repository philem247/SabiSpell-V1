import { useEffect, useRef } from 'react';
import { useLiveStore } from '../../hooks/useAnnounce';
import { useGameKeys } from '../../hooks/useGameKeys';
import { cx } from '../../lib/cx';
import { splitLetters } from '../../services/letters';
import { getProverbForWord } from '../../services/wordbank';
import type { SessionHistoryItem } from '../../store/gameStore';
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
  onNext(): void;
}

export default function WordFeedback({ item, skill, practice, isLast, onNext }: WordFeedbackProps) {
  const { word, isCorrect, delta, reward } = item;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const announceResult = useLiveStore((s) => s.announceResult);
  const title = isCorrect ? 'Correct!' : item.timedOut ? "Time's up" : 'Not quite';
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

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className={cx(
          'flex items-center justify-center gap-2 text-3xl font-extrabold',
          isCorrect ? 'text-success-text' : 'text-danger-text',
        )}
      >
        <Icon name={isCorrect ? 'check' : 'cross'} size={32} />
        {title}
      </h2>
      {item.userInput && (
        <AnswerSlots
          value={item.userInput}
          length={splitLetters(word.text).length}
          lang={word.language}
          state={isCorrect ? 'correct' : 'wrong'}
        />
      )}
      <Card className={cx('text-center', !isCorrect && 'anim-reveal')}>
        {!isCorrect && <p className="text-sm font-bold text-muted">The word is</p>}
        <p lang={word.language} className="text-2xl font-extrabold">
          {word.text}
        </p>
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
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-base font-bold">
        {paid ? (
          <>
            <span className="text-text-gold">{`+${reward.xp} XP`}</span>
            <span className="text-text-gold">{`+${coins}`}</span>
          </>
        ) : (
          <span className="text-muted">{noPay}</span>
        )}
        {!practice && (
          <span>
            {`Skill level ${skill} `}
            <span aria-hidden="true">{`(${delta >= 0 ? '+' : ''}${delta})`}</span>
            <span className="sr-only">{change}</span>
          </span>
        )}
      </div>
      <Button onClick={onNext}>{isLast ? 'See results' : 'Next word'}</Button>
    </div>
  );
}

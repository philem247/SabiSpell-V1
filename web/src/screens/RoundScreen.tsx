import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import OutOfEnergy from '../components/round/OutOfEnergy';
import RoundStart from '../components/round/RoundStart';
import SpellingPad from '../components/round/SpellingPad';
import WordFeedback from '../components/round/WordFeedback';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import Modal from '../components/ui/Modal';
import { useAnnounce } from '../hooks/useAnnounce';
import { useLeaveGuard } from '../hooks/useLeaveGuard';
import { useWordAudio } from '../hooks/useWordAudio';
import { isDialogOpen } from '../lib/dialog';
import { progressStyle } from '../lib/progress';
import { playEffect } from '../services/effects';
import { letterName, splitLetters } from '../services/letters';
import { stopWord } from '../services/wordAudio';
import { isRoundFinished, useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { beginRound, hintProblem, nextWord, submitAnswer, takeHint } from '../store/roundActions';
import { useSettingsStore } from '../store/settingsStore';
import type { CollectionId } from '../types';

const WARN_AT_SECONDS = 10;
const roundInProgress = () => useGameStore.getState().phase !== 'idle';
const askToLeave = () => useGameStore.getState().setLeaveOpen(true);

export default function RoundScreen({ collection, practice }: { collection: CollectionId; practice: boolean }) {
  const navigate = useNavigate();
  const announce = useAnnounce();
  const g = useGameStore();
  const skill = useProfileStore((s) => s.ssr[collection]);
  const coins = useProfileStore((s) => s.coins);
  const accessible = useSettingsStore((s) => s.accessibleInput);
  const timed = useSettingsStore((s) => s.wordTimer);
  const { failed, play } = useWordAudio();
  const [noEnergy, setNoEnergy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // True until the current word's first playback has started or failed. playWord has timeouts, so it always settles.
  const [loading, setLoading] = useState(false);
  const attempt = useRef(0);
  const word = g.currentWord;
  const allowLeave = useLeaveGuard(roundInProgress, askToLeave);

  // Leaving the screen ends the round: finished rounds stay readable on /result, unfinished ones are dropped.
  useEffect(
    () => () => {
      const s = useGameStore.getState();
      if (s.phase === 'idle') return;
      if (isRoundFinished(s)) s.endSession();
      // Practice never touches the streak; only an abandoned scored round loses it.
      else s.startNewSession({ spellStreak: s.practice ? s.spellStreak : 0 });
    },
    [],
  );

  // The Start or Next button just disappeared: move focus to the new word's heading. SpellingPad focuses its own field.
  useEffect(() => {
    if (g.phase === 'playing' && !accessible) headingRef.current?.focus();
  }, [g.phase, word?.id, accessible]);

  // Audio starts inside the click or key handler, never in an effect: iOS blocks it otherwise.
  const playCurrent = () => {
    const id = ++attempt.current;
    setLoading(true);
    void play(useGameStore.getState().currentWord!, true).finally(() => {
      if (id === attempt.current) setLoading(false);
    });
  };
  const start = (practiceRound: boolean) => {
    const result = beginRound(collection, { practice: practiceRound });
    setNoEnergy(result === 'no-energy');
    if (result === 'started') playCurrent();
  };
  const submit = (timedOut = false) => {
    const item = submitAnswer({ timedOut });
    if (!item) return;
    stopWord();
    playEffect(item.isCorrect, collection);
  };
  const next = () => {
    if (nextWord()) playCurrent();
    // Also reached when the pool runs out early: keep what was answered.
    else end();
  };
  const end = () => {
    stopWord();
    useGameStore.getState().endSession();
    navigate('/result');
  };
  const hint = () => {
    const problem = hintProblem();
    if (problem || !takeHint()) return announce(problem ?? 'The hint did not work. Try again.');
    announce(`Hint: ${letterName(splitLetters(useGameStore.getState().input).at(-1)!)}`);
  };

  const leave = () => {
    // End a finished round first, so the result screen renders its heading straight away.
    if (isRoundFinished(g)) return end();
    allowLeave();
    navigate('/collections');
  };

  const ticking = g.phase === 'playing' && timed && !failed && !loading;
  useEffect(() => {
    if (!ticking) return;
    // ponytail: setInterval drifts a little; switch to timestamps when the server validates time (Phase 2).
    const id = setInterval(() => {
      if (document.hidden || isDialogOpen()) return;
      useGameStore.getState().tick();
      const { secondsLeft } = useGameStore.getState();
      if (secondsLeft === WARN_AT_SECONDS) announce(`${WARN_AT_SECONDS} seconds left`);
      if (secondsLeft === 0) submit(true);
    }, 1000);
    return () => clearInterval(id);
  }, [ticking, word?.id]);

  if (g.phase === 'idle' || !word) {
    return (
      <>
        <RoundStart collection={collection} practice={practice} onStart={() => start(practice)} />
        <OutOfEnergy
          open={noEnergy}
          collection={collection}
          onClose={() => setNoEnergy(false)}
          onPractice={() => start(true)}
        />
      </>
    );
  }

  const number = g.sessionWords.length;
  const problem = g.phase === 'playing' ? hintProblem() : null;
  return (
    <section className="flex flex-col gap-1.5 py-1 md:mx-auto md:w-full md:max-w-[44rem] md:flex-1">
      <h1 id="word-heading" ref={headingRef} tabIndex={-1} className="sr-only">
        {`${g.practice ? 'Practice' : 'Spelling round'}, word ${number} of ${g.total}`}
      </h1>
      {g.phase === 'playing' && (
        <>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-base font-bold">
          <span aria-hidden="true">{`Word ${number} of ${g.total}`}</span>
          {timed && (
            // role="timer" is silent by default; only the 10 second warning is announced.
            <span role="timer" aria-label={`${g.secondsLeft} seconds left`} className={g.secondsLeft <= WARN_AT_SECONDS ? 'text-danger-text' : 'text-muted'}>
              {`${g.secondsLeft}s`}
            </span>
          )}
          {!g.practice && <Chip variant="coins" value={coins} className="md:hidden" />}
        </div>
        <div
          role="progressbar"
          aria-label="Round progress"
          aria-valuemin={0}
          aria-valuemax={g.total}
          aria-valuenow={number}
          className="h-2 overflow-hidden rounded-full border border-border-strong bg-surface"
        >
          <div className="progress-fill h-full rounded-full bg-brand-600" style={progressStyle(number, g.total)} />
        </div>
        </>
      )}

      {g.phase === 'playing' ? (
        <SpellingPad
          key={word.id}
          word={word}
          describedBy="word-heading"
          value={g.input}
          onChange={g.setInput}
          onSubmit={() => submit()}
          onReplay={() => void play(word)}
          audioFailed={failed}
          onLeave={() => g.setLeaveOpen(true)}
          hint={
            !g.practice && (
              <div className="flex flex-col gap-1">
                {/* aria-disabled, not disabled: the button keeps focus and explains itself. */}
                <Button
                  variant="hint"
                  className="play-action"
                  skill={skill}
                  aria-disabled={problem ? true : undefined}
                  aria-describedby={problem ? 'hint-problem' : undefined}
                  onClick={hint}
                  onMouseDown={(e) => e.preventDefault()}
                />
                {problem && (
                  <p id="hint-problem" className="text-center text-sm font-bold text-muted">
                    {problem}
                  </p>
                )}
              </div>
            )
          }
        />
      ) : (
        <WordFeedback
          key={word.id}
          item={g.sessionHistory[g.sessionHistory.length - 1]}
          skill={skill}
          practice={g.practice}
          isLast={isRoundFinished(g)}
          spellStreak={g.spellStreak}
          onNext={next}
          onEnd={end}
          onLeave={() => g.setLeaveOpen(true)}
        />
      )}

      <Modal
        open={g.leaveOpen}
        title="Leave this round?"
        description={
          g.practice
            ? 'Words you already checked are saved.'
            : 'You will not get your energy back. Words you already checked still count.'
        }
        onSafeAction={() => g.setLeaveOpen(false)}
      >
        <Button onClick={() => g.setLeaveOpen(false)}>Keep playing</Button>
        <Button variant="secondary" onClick={leave}>
          Leave round
        </Button>
      </Modal>
    </section>
  );
}

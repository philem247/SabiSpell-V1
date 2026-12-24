import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import Mascot from '../components/Mascot';
import PlaySettings from '../components/PlaySettings';
import SpellingPad from '../components/round/SpellingPad';
import StickyActions from '../components/StickyActions';
import Button from '../components/ui/Button';
import IconButton from '../components/ui/IconButton';
import Modal from '../components/ui/Modal';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { useLeaveGuard } from '../hooks/useLeaveGuard';
import { useWordAudio } from '../hooks/useWordAudio';
import { progressStyle } from '../lib/progress';
import { isSameSpelling } from '../services/letters';
import { computePlacementSSR, nextPlacementWord, type PlacementAnswer } from '../services/placement';
import { getRank } from '../services/titles';
import { usernameError } from '../services/username';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import type { Word } from '../types';

const { words: WORDS, startSSR } = COLLECTIONS.classic;
// The Shell header is hidden here, so each view owns its safe areas.
const SCREEN =
  'mx-auto flex min-h-dvh w-full flex-col pt-[max(0.75rem,env(safe-area-inset-top))] text-center';

function readName(state: unknown): string {
  const name = (state as { username?: unknown } | null)?.username;
  return typeof name === 'string' && !usernameError(name) ? name.trim() : '';
}

export default function PlacementScreen() {
  const navigate = useNavigate();
  const name = readName(useLocation().state);
  // Read once: finishing the test sets hasOnboarded, and the summary must stay on screen.
  const [wasOnboarded] = useState(() => useProfileStore.getState().hasOnboarded);
  const accessible = useSettingsStore((s) => s.accessibleInput);
  const { failed, play } = useWordAudio();
  const [used, setUsed] = useState<Word[]>([]);
  const [answers, setAnswers] = useState<PlacementAnswer[]>([]);
  const [value, setValue] = useState('');
  const [skill, setSkill] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const word = used.at(-1);
  const allowLeave = useLeaveGuard(
    () => word !== undefined && skill === null,
    () => setLeaving(true),
  );

  useEffect(() => {
    if (skill !== null || (word && !accessible)) headingRef.current?.focus();
  }, [word, skill, accessible]);

  if (wasOnboarded) return <Navigate to="/dashboard" replace />;
  if (!name) return <Navigate to="/onboarding" replace />;

  const advance = (given: PlacementAnswer[]) => {
    const level = computePlacementSSR(given, startSSR);
    const next =
      given.length < Config.PLACEMENT_WORDS ? nextPlacementWord(level, WORDS, used.map((w) => w.id)) : null;
    if (!next) {
      useProfileStore.getState().completeOnboarding(name, level);
      setSkill(level);
      return;
    }
    setUsed([...used, next]);
    setValue('');
    void play(next, true); // still inside the click or key handler
  };
  const submit = () => {
    const given = [...answers, { wordSSR: word!.ssr, isCorrect: isSameSpelling(value, word!.text) }];
    setAnswers(given);
    advance(given);
  };

  if (skill !== null) {
    const correct = answers.filter((a) => a.isCorrect).length;
    return (
      <section className={`${SCREEN} max-w-md items-center gap-3`}>
        <h1 ref={headingRef} tabIndex={-1} className="sr-only">{`You are ready, ${name}`}</h1>
        <Mascot pose="happy" decorative size={208} className="mt-8" />
        <p className="mt-6 text-xl font-extrabold text-muted">Your starting skill level</p>
        <p className="text-8xl leading-none font-extrabold text-brand-600">{skill}</p>
        <p className="text-base text-muted">Your skill level goes up when you spell harder words.</p>
        <p className="rounded-full border-2 border-gold-400 bg-gold-100 px-4 py-1 text-base font-extrabold">
          {`Rank: ${getRank(skill)}`}
        </p>
        <p className="text-lg text-muted">
          {`You spelled ${correct} of ${answers.length} words. ${correct >= 4 ? 'Great' : 'Good'} start!`}
        </p>
        <StickyActions>
          <Link
            to="/collections"
            className="inline-flex min-h-14 items-center justify-center rounded-lg bg-brand-600 px-5 py-2 text-lg font-extrabold text-white shadow-chunky"
          >
            Continue
          </Link>
        </StickyActions>
      </section>
    );
  }

  if (!word) {
    return (
      <section className={`${SCREEN} max-w-md items-center gap-5`}>
        <h1 className="mt-10 text-3xl font-extrabold">Placement test</h1>
        <p className="text-lg text-muted">
          {`Spell ${Config.PLACEMENT_WORDS} words so we can find your Skill level. No timer. Guess if you are not sure.`}
        </p>
        <details className="w-full text-left">
          <summary className="min-h-11 cursor-pointer py-2 text-base font-bold text-brand-700">
            Sound and accessibility
          </summary>
          <PlaySettings />
        </details>
        <StickyActions>
          <Button onClick={() => advance([])} className="w-full">
            Start
          </Button>
        </StickyActions>
      </section>
    );
  }

  const total = Config.PLACEMENT_WORDS;
  return (
    <section data-still="" className={`${SCREEN} max-w-xl gap-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:max-w-[44rem]`}>
      <div className="flex items-center gap-3">
        <IconButton icon="close" label="Close" onClick={() => setLeaving(true)} />
        <div
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={used.length}
          className="h-4 flex-1 overflow-hidden rounded-full bg-border"
        >
          {/* The key restarts the fill animation for each word. */}
          <div key={used.length} className="progress-fill h-full rounded-full bg-brand-600" style={progressStyle(used.length, total)} />
        </div>
      </div>
      <h1 id="word-heading" ref={headingRef} tabIndex={-1} className="sr-only">{`Placement test, word ${used.length} of ${total}`}</h1>
      <p aria-hidden="true" className="text-xl font-extrabold">{`Word ${used.length} of ${total}`}</p>
      <SpellingPad
        key={word.id}
        word={word}
        describedBy="word-heading"
        value={value}
        onChange={setValue}
        onSubmit={submit}
        onReplay={() => void play(word)}
        audioFailed={failed}
        onLeave={() => setLeaving(true)}
      />
      <Modal
        open={leaving}
        title="Leave the test?"
        description="Your progress will not be saved."
        onSafeAction={() => setLeaving(false)}
      >
        <Button onClick={() => setLeaving(false)}>Keep going</Button>
        <Button
          variant="secondary"
          onClick={() => {
            allowLeave();
            navigate('/onboarding', { replace: true });
          }}
        >
          Leave
        </Button>
      </Modal>
    </section>
  );
}

import { useEffect } from 'react';
import { Link } from 'react-router';
import Mascot, { type MascotPose } from '../components/Mascot';
import StickyActions from '../components/StickyActions';
import Card from '../components/ui/Card';
import Icon from '../components/ui/Icon';
import XPBar from '../components/ui/XPBar';
import { useLiveStore } from '../hooks/useAnnounce';
import { useCountUp } from '../hooks/useCountUp';
import { cx } from '../lib/cx';
import { getXPTitle } from '../services/titles';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';

export function resultPose(score: number, total: number): MascotPose {
  const share = score / total;
  if (share >= 1) return 'streak';
  if (share >= 0.6) return 'happy';
  return share >= 0.4 ? 'standard' : 'sad';
}

const LINK = 'inline-flex min-h-12 items-center justify-center rounded-lg px-5 py-2 text-base font-extrabold';
const PRIMARY = `${LINK} bg-brand-600 text-white shadow-chunky`;
const SECONDARY = `${LINK} border-2 border-border-strong bg-surface text-brand-700 shadow-[0_4px_0_var(--color-border-strong)]`;

const TONES = {
  plain: 'border-border bg-surface',
  xp: 'border-brand-600 bg-brand-50 text-brand-800',
  coins: 'border-gold-600 bg-gold-100 text-text-gold',
};

function Tile({
  label,
  value,
  prefix = '',
  suffix = '',
  tone = 'plain',
}: {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  tone?: keyof typeof TONES;
}) {
  const shown = useCountUp(value);
  return (
    <p className={cx('rounded-lg border-2 py-2', TONES[tone])}>
      <span className="sr-only">{`${label}: ${prefix}${value}${suffix}`}</span>
      <span aria-hidden="true" className="block text-4xl font-extrabold">{`${prefix}${shown}${suffix}`}</span>
      <span aria-hidden="true" className="block text-sm font-bold">
        {label}
      </span>
    </p>
  );
}

export default function ResultScreen() {
  const g = useGameStore();
  const xp = useProfileStore((s) => s.xp);
  const skill = useProfileStore((s) => (g.collection ? s.ssr[g.collection] : 0));
  const hasMissed = useProfileStore((s) => (g.collection ? s.missed_words[g.collection].length > 0 : false));
  const announceResult = useLiveStore((s) => s.announceResult);
  // isComplete, not "all words answered": End session stops early, and that still has a result.
  const shown = g.isComplete && g.sessionHistory.length > 0 && g.collection !== null;
  const title = getXPTitle(xp);
  const newTitle = shown && !g.practice && title !== getXPTitle(g.xpAtStart) ? `New title: ${title}` : '';

  useEffect(() => {
    if (newTitle) announceResult(newTitle);
  }, [newTitle, announceResult]);

  if (!shown) {
    return (
      <section className="flex flex-col items-center gap-4 py-6 text-center">
        <h1 className="text-3xl font-extrabold">Round result</h1>
        <p className="text-base">No round to show yet.</p>
        <Link to="/collections" className={PRIMARY}>
          Choose a collection
        </Link>
      </section>
    );
  }

  const attempted = g.sessionHistory.length;
  const sum = (pick: (h: (typeof g.sessionHistory)[number]) => number) =>
    g.sessionHistory.reduce((total, h) => total + pick(h), 0);
  const delta = sum((h) => h.delta);
  const change = delta === 0 ? 'unchanged' : `${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)}`;
  const missed = g.sessionHistory.filter((h) => !h.isCorrect);

  const practise = hasMissed && (
    <Link to={`/play/${g.collection}?practise=1`} className={SECONDARY}>
      Practise missed words
    </Link>
  );

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-6rem)] w-full max-w-xl flex-col gap-3 text-center">
      <div className="flex flex-col items-center gap-2">
        <Mascot pose={resultPose(g.sessionScore, attempted)} decorative size={160} className="anim-fade" />
        <h1 className="text-3xl font-extrabold">{g.sessionScore / attempted >= 0.6 ? 'Great session!' : 'Session done'}</h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Tile label="Words attempted" value={attempted} />
        <Tile label="Correct" value={Math.round((g.sessionScore / attempted) * 100)} suffix="%" />
        {!g.practice && (
          <>
            <Tile label="XP earned" value={sum((h) => h.reward.xp)} prefix="+" tone="xp" />
            <Tile label="Coins earned" value={sum((h) => h.reward.coins)} prefix="+" tone="coins" />
          </>
        )}
      </div>
      {g.practice && <p className="font-bold text-muted">Practice only: no XP or coins.</p>}
      {!g.practice && g.spellStreak >= 2 && (
        <p className="anim-flame flex items-center gap-2 self-center rounded-full border-2 border-streak bg-streak-50 px-4 py-1 text-sm font-bold">
          <Icon name="flame" size={18} className="text-streak" />
          {`Streak: ${g.spellStreak} in a row`}
        </p>
      )}

      {newTitle && (
        <p className="anim-promote rounded-xl bg-gold-100 px-5 py-2 text-xl font-extrabold text-text-gold">{newTitle}</p>
      )}
      {!g.practice && (
        <>
          <p className="text-base font-bold text-muted">
            {`Skill level ${skill} `}
            <span aria-hidden="true">{`(${delta >= 0 ? '+' : ''}${delta})`}</span>
            <span className="sr-only">{`Skill level ${skill}, ${change}`}</span>
          </p>
          <XPBar xp={xp} />
        </>
      )}
      {missed.length > 0 && (
        <Card as="section" className="text-left">
          <h2 className="text-lg font-extrabold">Words to practise</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {missed.map(({ word }) => (
              <li key={word.id}>
                <span lang={word.language} className="text-base font-bold">
                  {word.text}
                </span>
                <span className="block text-base text-muted">{word.definition}</span>
              </li>
            ))}
          </ul>
          {practise && <div className="mt-3 flex justify-center">{practise}</div>}
        </Card>
      )}
      {missed.length === 0 && practise}

      <StickyActions>
        <Link to="/dashboard" className={PRIMARY}>
          Back to home
        </Link>
        <Link to={`/play/${g.collection}`} className={SECONDARY}>
          Play again
        </Link>
      </StickyActions>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Config } from '../../config';
import { COLLECTIONS } from '../../data/collections';
import { canClaimDaily } from '../../services/economy';
import { calculateEnergyRefill } from '../../services/energy';
import { todayISO } from '../../services/streak';
import { useProfileStore } from '../../store/profileStore';
import type { CollectionId } from '../../types';
import PlaySettings from '../PlaySettings';
import Button from '../ui/Button';
import EnergyPips from '../ui/EnergyPips';

interface RoundStartProps {
  collection: CollectionId;
  practice: boolean;
  onStart(): void;
}

export default function RoundStart({ collection, practice, onStart }: RoundStartProps) {
  const { name, energyCost } = COLLECTIONS[collection];
  const energy = useProfileStore((s) => s.energy);
  const refillTs = useProfileStore((s) => s.last_energy_refill_ts);
  const lastDaily = useProfileStore((s) => s.last_daily_date);
  const missed = useProfileStore((s) => s.missed_words[collection].length);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const words = practice ? Math.min(missed, Config.WORDS_PER_ROUND) : Config.WORDS_PER_ROUND;

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 py-6 text-center">
      <h1 className="text-3xl font-extrabold">{practice ? 'Practise missed words' : 'Spelling round'}</h1>
      {practice && missed === 0 ? (
        <>
          <p className="text-base">You have no missed words in {name}. Well done.</p>
          <Link to="/collections" className="min-h-11 py-2 text-base font-bold text-brand-700 underline underline-offset-4">
            Choose a collection
          </Link>
        </>
      ) : (
        <>
          <p className="text-lg font-bold">
            {`${name} · ${words} ${words === 1 ? 'word' : 'words'} · ${practice ? 'free' : `costs ${energyCost} energy`}`}
          </p>
          {practice ? (
            <p className="text-base text-muted">No XP or coins. A word leaves the list when you spell it right.</p>
          ) : (
            <EnergyPips energy={calculateEnergyRefill(energy, refillTs, now).energy} />
          )}
          {!practice && canClaimDaily(lastDaily, todayISO()) && (
            <p className="text-base font-bold text-text-gold">Daily challenge: your first round today pays extra.</p>
          )}
          <Button onClick={onStart} className="w-full max-w-xs">
            {practice ? 'Start practice' : 'Start round'}
          </Button>
          <details className="w-full text-left">
            <summary className="min-h-11 cursor-pointer py-2 text-base font-bold text-brand-700">
              Sound and accessibility
            </summary>
            <PlaySettings />
          </details>
        </>
      )}
    </section>
  );
}

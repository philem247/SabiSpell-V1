import { useEffect, useRef, useState } from 'react';
import { Config } from '../../config';
import { COLLECTIONS } from '../../data/collections';
import { useAnnounce } from '../../hooks/useAnnounce';
import { refillPrice } from '../../services/economy';
import { calculateEnergyRefill } from '../../services/energy';
import { laterDate, todayISO } from '../../services/streak';
import { useProfileStore } from '../../store/profileStore';
import type { CollectionId } from '../../types';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface OutOfEnergyProps {
  open: boolean;
  collection: CollectionId;
  onClose(): void;
  onPractice(): void;
}

export default function OutOfEnergy({ open, collection, onClose, onPractice }: OutOfEnergyProps) {
  const p = useProfileStore();
  const announce = useAnnounce();
  // The alert is only true for the balance it was raised against.
  const [problem, setProblem] = useState({ text: '', at: '' });
  const notNowRef = useRef<HTMLButtonElement>(null);
  // Highest skill across collections, so a refill is not cheaper from a collection the player is new to.
  const skill = Math.max(...Object.values(p.ssr));
  const price = refillPrice(skill);
  const { energy, lastRefillTs } = calculateEnergyRefill(p.energy, p.last_energy_refill_ts, Date.now());
  const canPlay = energy >= COLLECTIONS[collection].energyCost;
  const alert = problem.at === `${p.coins}:${p.energy}` ? problem.text : '';
  const minutes = Math.max(1, Math.ceil((lastRefillTs + Config.ENERGY_REFILL_INTERVAL_MS - Date.now()) / 60_000));

  const close = () => {
    setProblem({ text: '', at: '' });
    onClose();
  };
  // Closes after a refill here or in another tab, so refill() does not close by itself.
  useEffect(() => {
    if (open && canPlay) close();
  }, [open, canPlay]);
  const refill = () => {
    if (p.refillWithCoins(skill)) {
      announce('Energy is back');
      return;
    }
    const s = useProfileStore.getState();
    // Same day rule as refillWithCoins: a clock rewind counts as the same day.
    const usedUp = laterDate(s.refill_date, todayISO()) === s.refill_date && s.refill_count >= Config.REFILL_MAX_PER_DAY;
    setProblem({
      text:
        !usedUp && s.coins < price
          ? `You need ${price} coins. You have ${s.coins}.`
          : `You can refill twice a day, when energy is ${Config.REFILL_MAX_ENERGY} or less.`,
      at: `${s.coins}:${s.energy}`,
    });
  };

  return (
    <Modal
      open={open}
      title="Out of energy"
      description={`Next energy in about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`}
      onSafeAction={close}
      initialFocusRef={notNowRef}
    >
      {p.missed_words[collection].length > 0 && <Button onClick={onPractice}>Practise missed words</Button>}
      <Button variant="secondary" onClick={refill}>{`Refill · ${price} coins`}</Button>
      {alert && (
        <p role="alert" className="text-base font-bold text-danger-text">
          {alert}
        </p>
      )}
      <Button ref={notNowRef} variant="secondary" onClick={close}>
        Not now
      </Button>
    </Modal>
  );
}

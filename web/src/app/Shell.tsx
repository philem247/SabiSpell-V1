import { useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import LiveRegion, { ResultStatus } from '../components/LiveRegion';
import MainNav from '../components/nav/MainNav';
import SkipLink from '../components/SkipLink';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import EnergyPips from '../components/ui/EnergyPips';
import IconButton from '../components/ui/IconButton';
import Modal from '../components/ui/Modal';
import Wordmark from '../components/Wordmark';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useRouteFocus } from '../hooks/useRouteFocus';
import { calculateEnergyRefill } from '../services/energy';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';

export default function Shell() {
  useReducedMotion(); // the single call site: sets html[data-reduce-motion]
  useRouteFocus();
  const [helpOpen, setHelpOpen] = useState(false);
  const helpRef = useRef<HTMLButtonElement>(null);
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  const energy = useProfileStore((s) => s.energy);
  const refillTs = useProfileStore((s) => s.last_energy_refill_ts);
  const dayStreak = useProfileStore((s) => s.daily_streak);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const inRound = pathname.startsWith('/play/');
  // The round and the placement test use the whole window from tablet up.
  const wide = inRound || pathname === '/placement';
  const coins = useProfileStore((s) => s.coins);
  const scoring = useGameStore((s) => s.phase === 'playing' && !s.practice);
  const bare = pathname === '/onboarding' || pathname === '/placement'; // full-screen flows: no header
  const showNav = hasOnboarded && !inRound && pathname !== '/result' && pathname !== '/onboarding' && pathname !== '/placement';
  const close = () => setHelpOpen(false);
  const leave = () => {
    const { phase, setLeaveOpen } = useGameStore.getState();
    if (phase === 'idle') navigate('/collections');
    else setLeaveOpen(true); // RoundScreen owns the dialog
  };
  return (
    <div data-wide={wide || undefined} className={`min-h-dvh md:bg-page-tint ${wide ? 'md:!bg-brand-50 md:[--color-background:var(--color-brand-50)]' : ''}`}>
      <SkipLink />
      <div className={`mx-auto grid min-h-dvh max-w-md ${bare ? 'grid-rows-[1fr]' : 'grid-rows-[auto_1fr]'} bg-background ${wide ? 'md:max-w-none' : 'md:max-w-2xl lg:max-w-6xl'} ${showNav ? 'lg:grid-cols-[14rem_1fr]' : 'lg:grid-cols-1'}`}>
        {!bare && <header className={`flex items-center justify-between ${inRound ? 'gap-2 pb-1 pt-2 md:bg-surface md:py-[clamp(0.25rem,2dvh-0.5rem,0.875rem)] md:!px-[max(1rem,calc((100%-44rem)/2))]' : 'pb-2 pt-3'} pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] ${showNav ? 'lg:col-span-2' : ''} [@media(display-mode:standalone)]:pt-[max(2.75rem,env(safe-area-inset-top))]`}>
          {inRound ? <IconButton icon="close" label="Close" onClick={leave} /> : <Wordmark size={28} />}
          {/* ponytail: refill is read at render, no ticking clock; add one if the header must count up live. */}
          {inRound && <EnergyPips compact energy={calculateEnergyRefill(energy, refillTs, Date.now()).energy} />}
          <IconButton ref={helpRef} icon="help" label="Help" onClick={() => setHelpOpen(true)} />
          {/* Tablet and up; on phones the round's progress row shows it. */}
          {inRound && scoring && <Chip variant="coins" value={coins} className="max-md:hidden" />}
          {inRound && <Chip variant="streak" value={dayStreak} />}
        </header>}
        {showNav && <MainNav />}
        <main
          id="main"
          tabIndex={-1}
          className={`px-4 outline-none ${showNav ? 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:col-start-2 lg:row-start-2 lg:pb-8' : inRound ? 'pb-3 md:flex md:flex-col' : bare ? '' : 'pb-8'}`}
        >
          <div key={pathname} className={inRound ? 'anim-slide md:flex md:flex-1 md:flex-col' : pathname === '/result' ? 'anim-slide' : 'anim-fade'}>
            <Outlet />
          </div>
        </main>
      </div>
      <Modal
        open={helpOpen}
        title="How to play"
        description="Listen to the word, then spell it with the on-screen keys. Replay the sound any time."
        onSafeAction={close}
        returnFocusRef={helpRef}
      >
        <ul className="list-disc space-y-1 pl-5 text-base">
          <li>A hint costs coins.</li>
          <li>Wrong answers pay no XP or coins.</li>
          <li>Energy refills over time.</li>
          <li>Your Skill level grows as you play.</li>
        </ul>
        <Button onClick={close}>Got it</Button>
      </Modal>
      <LiveRegion />
      <ResultStatus />
    </div>
  );
}

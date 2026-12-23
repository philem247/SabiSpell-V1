import { useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import LiveRegion, { ResultStatus } from '../components/LiveRegion';
import MainNav from '../components/nav/MainNav';
import SkipLink from '../components/SkipLink';
import Button from '../components/ui/Button';
import IconButton from '../components/ui/IconButton';
import Modal from '../components/ui/Modal';
import Wordmark from '../components/Wordmark';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useRouteFocus } from '../hooks/useRouteFocus';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';

export default function Shell() {
  useReducedMotion(); // the single call site: sets html[data-reduce-motion]
  useRouteFocus();
  const [helpOpen, setHelpOpen] = useState(false);
  const helpRef = useRef<HTMLButtonElement>(null);
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const inRound = pathname.startsWith('/play/');
  const showNav = hasOnboarded && !inRound && pathname !== '/onboarding' && pathname !== '/placement';
  const close = () => setHelpOpen(false);
  const leave = () => {
    const { phase, setLeaveOpen } = useGameStore.getState();
    if (phase === 'idle') navigate('/collections');
    else setLeaveOpen(true); // RoundScreen owns the dialog
  };
  return (
    <div className="min-h-dvh md:bg-page-tint">
      <SkipLink />
      <div className={`mx-auto grid min-h-dvh max-w-md grid-rows-[auto_1fr] bg-background md:max-w-2xl lg:max-w-6xl ${showNav ? 'lg:grid-cols-[14rem_1fr]' : 'lg:grid-cols-1'}`}>
        <header className={`flex items-center justify-between pb-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-3 ${showNav ? 'lg:col-span-2' : ''} [@media(display-mode:standalone)]:pt-[max(2.75rem,env(safe-area-inset-top))]`}>
          {inRound ? <IconButton icon="close" label="Close" onClick={leave} /> : <Wordmark size={28} />}
          <IconButton ref={helpRef} icon="help" label="Help" onClick={() => setHelpOpen(true)} />
        </header>
        {showNav && <MainNav />}
        <main
          id="main"
          tabIndex={-1}
          className={`px-4 outline-none ${showNav ? 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:col-start-2 lg:row-start-2 lg:pb-8' : 'pb-8'}`}
        >
          <div key={pathname} className={inRound || pathname === '/result' ? 'anim-slide' : 'anim-fade'}>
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

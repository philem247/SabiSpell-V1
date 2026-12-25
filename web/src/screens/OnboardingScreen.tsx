import { useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import Mascot from '../components/Mascot';
import StickyActions from '../components/StickyActions';
import Button from '../components/ui/Button';
import UsernameInput from '../components/ui/UsernameInput';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { usernameError } from '../services/username';
import { useProfileStore } from '../store/profileStore';

export default function OnboardingScreen() {
  const navigate = useNavigate();
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  if (hasOnboarded) return <Navigate to="/dashboard" replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = usernameError(name);
    setError(problem);
    if (problem) formRef.current?.querySelector('input')?.focus();
    else navigate('/placement', { state: { username: name.trim() } });
  };

  return (
    <section className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 pt-[max(clamp(1rem,6dvh,4rem),env(safe-area-inset-top))] pb-2">
      <div className="flex flex-col items-center gap-3 text-center">
        {/* Shrinks on short screens so the form never needs scrolling. */}
        <Mascot decorative size={256} className="size-[clamp(7rem,100dvh-35rem,16rem)]" />
        <h1 className="text-4xl leading-tight font-extrabold">
          <span className="block">Spell better.</span> <span className="block">Level up.</span>
        </h1>
        <p className="text-lg leading-snug text-muted">{`Master English${COLLECTIONS.yoruba.comingSoon ? '' : ' and Yoruba'} spelling, one word at a time.`}</p>
      </div>
      {/* The field sits in the sticky block too, so the button can never cover it. */}
      <StickyActions>
        <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-3">
          <UsernameInput
            label="Your username"
            placeholder="Pick a username"
            value={name}
            onChange={(value) => {
              setName(value);
              setError('');
            }}
            error={error || undefined}
          />
          <Button type="submit" disabled={name.trim() === ''} className="mt-2 w-full">
            Start
          </Button>
          <p className="text-center text-sm text-muted">{`Next: ${Config.PLACEMENT_WORDS} words to find your Skill level.`}</p>
        </form>
      </StickyActions>
    </section>
  );
}

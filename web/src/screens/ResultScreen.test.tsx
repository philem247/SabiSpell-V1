import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import AppRoutes from '../app/AppRoutes';
import { COLLECTIONS } from '../data/collections';
import { useLiveStore } from '../hooks/useAnnounce';
import { useCountUp } from '../hooks/useCountUp';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { resultPose } from './ResultScreen';
import { MemoryRouter } from '../test-router';

const [first, second] = COLLECTIONS.classic.words;

function finishRound({ practice = false, xpAtStart = 0, total = 2, answers = [true, false], end = true } = {}) {
  const g = useGameStore.getState();
  g.startNewSession({ collection: 'classic', total, practice, xpAtStart });
  answers.forEach((right, i) => {
    const word = i % 2 ? second : first;
    g.setCurrentWord(word);
    g.recordAnswer(right, right ? word.text : 'x', right ? { delta: 9, reward: { xp: 20, coins: 10 } } : { delta: -4 });
  });
  if (end) g.endSession();
}
const renderResult = () =>
  render(
    <MemoryRouter initialEntries={['/result']}>
      <AppRoutes />
    </MemoryRouter>,
  );
const h1 = (name: string) => screen.getByRole('heading', { level: 1, name });

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
  useProfileStore.setState({ hasOnboarded: true, xp: 20, ssr: { classic: 1105, yoruba: 100 } });
  useGameStore.getState().startNewSession();
  useLiveStore.setState({ result: '' });
});

describe('ResultScreen', () => {
  it('sums up the round', () => {
    finishRound();
    renderResult();
    expect(h1('Session done')).toBeInTheDocument();
    for (const spoken of ['Words attempted: 2', 'Correct: 50%', 'XP earned: +20', 'Coins earned: +10', 'Skill level 1105, up 5']) {
      expect(screen.getByText(spoken)).toHaveClass('sr-only');
    }
    expect(screen.getByRole('progressbar', { name: 'XP progress' })).toBeInTheDocument();
    expect(screen.getByText(second.text)).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/dashboard');
  });

  it('a session ended early counts only the answered words', () => {
    finishRound({ total: 5, answers: [true] });
    renderResult();
    expect(h1('Great session!')).toBeInTheDocument();
    expect(screen.getByText('Words attempted: 1')).toBeInTheDocument();
    expect(screen.getByText('Correct: 100%')).toBeInTheDocument();
    expect(screen.queryByText('No round to show yet.')).toBeNull();
  });

  it('says great from 60% correct', () => {
    finishRound({ total: 5, answers: [true, true, true, false, false] });
    renderResult();
    expect(h1('Great session!')).toBeInTheDocument();
  });

  it('shows the answer streak from 2 in a row', () => {
    finishRound({ answers: [true, true] });
    renderResult();
    expect(screen.getByText('Streak: 2 in a row')).toBeInTheDocument();
  });

  it('shows no streak below 2', () => {
    finishRound({ answers: [false, true] });
    renderResult();
    expect(screen.queryByText(/in a row/)).toBeNull();
  });

  it('celebrates a new title once, in text and speech', () => {
    useProfileStore.setState({ xp: 2510 });
    finishRound({ xpAtStart: 2490 });
    renderResult();
    expect(screen.getByText('New title: Cadet')).toBeInTheDocument();
    expect(useLiveStore.getState().result).toBe('New title: Cadet');
  });

  it('shows no title line when the title is unchanged', () => {
    finishRound();
    renderResult();
    expect(screen.queryByText(/New title/)).toBeNull();
  });

  it('plays again, or practises the missed words', async () => {
    const user = userEvent.setup();
    useProfileStore.getState().updateMissed('classic', second.id, true);
    finishRound();
    const { unmount } = renderResult();
    await user.click(screen.getByRole('link', { name: 'Play again' }));
    expect(h1('Spelling round')).toHaveFocus();
    unmount();
    finishRound();
    renderResult();
    await user.click(screen.getByRole('link', { name: 'Practise missed words' }));
    expect(h1('Practise missed words')).toBeInTheDocument();
  });

  it('offers practice for words missed in earlier rounds, above the main buttons', () => {
    useProfileStore.getState().updateMissed('classic', second.id, true);
    finishRound({ answers: [true] });
    renderResult();
    expect(screen.queryByRole('heading', { name: 'Words to practise' })).toBeNull();
    const practise = screen.getByRole('link', { name: 'Practise missed words' });
    const home = screen.getByRole('link', { name: 'Back to home' });
    expect(practise.compareDocumentPosition(home)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(home.parentElement).not.toContainElement(practise);
  });

  it('practice shows the score but no earnings or streak', () => {
    finishRound({ practice: true, answers: [true, true] });
    renderResult();
    expect(screen.getByText('Words attempted: 2')).toBeInTheDocument();
    expect(screen.getByText('Practice only: no XP or coins.')).toBeInTheDocument();
    expect(screen.queryByText(/earned|in a row|Skill level/)).toBeNull();
    expect(screen.queryByRole('progressbar', { name: 'XP progress' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Play again' })).toBeInTheDocument();
  });

  it.each([
    ['after a reload', () => {}],
    ['for an abandoned session', () => finishRound({ total: 5, answers: [true], end: false })],
  ])('has an empty state %s', (_, arrange) => {
    arrange();
    renderResult();
    expect(h1('Round result')).toBeInTheDocument();
    expect(screen.getByText('No round to show yet.')).toBeInTheDocument();
  });

  it('picks the mascot pose from the score', () => {
    expect([5, 3, 2, 1].map((score) => resultPose(score, 5))).toEqual(['streak', 'happy', 'standard', 'sad']);
  });
});

describe('useCountUp', () => {
  it('ends on the target, and jumps there when motion is reduced', async () => {
    document.documentElement.dataset.reduceMotion = 'false';
    const { result, unmount } = renderHook(() => useCountUp(20, 50));
    expect(result.current).toBeLessThan(20);
    await waitFor(() => expect(result.current).toBe(20));
    unmount();
    document.documentElement.dataset.reduceMotion = 'true';
    const reduced = renderHook(() => useCountUp(20));
    act(() => {});
    expect(reduced.result.current).toBe(20);
  });
});

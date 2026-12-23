import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import { useLiveStore } from '../../hooks/useAnnounce';
import type { SessionHistoryItem } from '../../store/gameStore';
import WordFeedback from './WordFeedback';

const word = COLLECTIONS.classic.words[0];
const right: SessionHistoryItem = {
  word, isCorrect: true, userInput: 'aberration', wasHinted: false, timedOut: false, delta: 9, reward: { xp: 20, coins: 10 }, streakBonus: 1,
};
const wrong: SessionHistoryItem = { ...right, isCorrect: false, userInput: 'aberation', delta: -9, reward: { xp: 0, coins: 0 } };
const props = { skill: 1109, practice: false, isLast: false, spellStreak: 1, onNext: vi.fn(), onEnd: vi.fn() };
const tile = (text: string) => screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === text);
const spoken = () => useLiveStore.getState().result;

beforeEach(() => vi.clearAllMocks());

describe('WordFeedback', () => {
  it('correct: focuses the heading and announces only the details', () => {
    render(<WordFeedback item={right} {...props} />);
    expect(screen.getByRole('heading', { name: 'Correct!' })).toHaveFocus();
    expect(spoken()).toBe('20 XP and 10 coins. Skill level up 9 to 1109.');
    expect(spoken()).not.toContain('Correct');
    expect(tile('+20 XP')).toBeInTheDocument();
    expect(tile('+10 coins')).toBeInTheDocument();
  });

  it('wrong: shows the word as one string and says no pay', () => {
    render(<WordFeedback item={wrong} {...props} skill={1091} />);
    expect(screen.getByRole('heading', { name: 'Not quite, good try!' })).toHaveFocus();
    expect(screen.getByText('Every miss helps you remember it next time.')).toBeInTheDocument();
    const tiles = screen.getByRole('group', { name: 'Correct spelling' });
    expect(tiles).toHaveTextContent('aberration');
    expect(screen.queryByRole('group', { name: /Your answer/ })).toBeNull();
    expect(screen.getByText(/Not quite: you typed/)).toHaveTextContent('Not quite: you typed aberation');
    expect(screen.getByText('No XP or coins this time.')).toBeInTheDocument();
    expect(spoken()).toBe('The word is aberration. No XP or coins this time. Skill level down 9 to 1091.');
    expect(screen.getByText('down 9')).toHaveClass('sr-only');
    expect(screen.getByText('(-9)')).toHaveAttribute('aria-hidden', 'true');
  });

  it('says "1 coin", not "1 coins"', () => {
    render(<WordFeedback item={{ ...right, reward: { xp: 2, coins: 1 } }} {...props} />);
    expect(tile('+1 coin')).toBeInTheDocument();
    expect(spoken()).toBe('2 XP and 1 coin. Skill level up 9 to 1109.');
  });

  it('says when time ran out', () => {
    render(<WordFeedback item={{ ...wrong, timedOut: true, userInput: '' }} {...props} />);
    expect(screen.getByRole('heading', { name: "Time's up" })).toBeInTheDocument();
    expect(screen.queryByText(/you typed/)).toBeNull();
    expect(screen.getByRole('group', { name: 'Correct spelling' })).toBeInTheDocument();
  });

  it('shows a decorative mascot: happy when right, sad when not', () => {
    const { container, rerender } = render(<WordFeedback item={right} {...props} />);
    const img = () => container.querySelector('img')!;
    expect(img()).toHaveAttribute('alt', '');
    expect(img().getAttribute('src')).toContain('happy');
    rerender(<WordFeedback item={wrong} {...props} />);
    expect(img().getAttribute('src')).toContain('sad');
  });

  it('shows the streak bonus only when the item says the streak paid', () => {
    const { rerender } = render(<WordFeedback item={{ ...right, streakBonus: 1.25 }} {...props} spellStreak={6} />);
    expect(screen.getByText('Streak bonus x1.25: 6 in a row!')).toBeInTheDocument();
    rerender(<WordFeedback item={right} {...props} spellStreak={6} />);
    expect(screen.queryByText(/Streak bonus/)).toBeNull();
  });

  it('keeps the buttons stuck to the bottom of tall enough screens', () => {
    render(<WordFeedback item={wrong} {...props} />);
    const block = screen.getByRole('button', { name: 'Next word' }).parentElement!;
    expect(block.className).toContain('[@media(min-height:32rem)]:sticky');
    expect(block.className).toContain('bottom-0');
    expect(block.className).toContain('bg-background');
    expect(block.className).toContain('safe-area-inset-bottom');
  });

  it('can end the session, by click or by Enter on that button, without going on', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<WordFeedback item={right} {...props} />);
    const end = screen.getByRole('button', { name: 'End session' });
    end.focus();
    await user.keyboard('{Enter}');
    expect(props.onEnd).toHaveBeenCalledTimes(1);
    expect(props.onNext).not.toHaveBeenCalled();
    await user.click(end);
    expect(props.onEnd).toHaveBeenCalledTimes(2);
    rerender(<WordFeedback item={right} {...props} isLast />);
    expect(screen.queryByRole('button', { name: 'End session' })).toBeNull();
  });

  it('practice shows no skill change', () => {
    render(<WordFeedback item={{ ...right, delta: 0, reward: { xp: 0, coins: 0 } }} {...props} practice />);
    expect(screen.queryByText(/Skill level/)).toBeNull();
    expect(spoken()).toBe('Practice only: no XP or coins.');
  });

  it('shows the meaning, and the proverb behind a Yoruba word', () => {
    const imo = COLLECTIONS.yoruba.words.find((w) => w.id === 'yw_012')!;
    render(<WordFeedback item={{ ...right, word: imo, userInput: imo.text }} {...props} />);
    expect(screen.getByText(imo.definition)).toBeInTheDocument();
    expect(screen.getByText(/Knowledge does not go to the farm/)).toBeInTheDocument();
  });

  it('continues with the button or with Enter', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<WordFeedback item={right} {...props} />);
    await user.keyboard('{Enter}');
    expect(props.onNext).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Next word' }));
    expect(props.onNext).toHaveBeenCalledTimes(2);
    rerender(<WordFeedback item={right} {...props} isLast />);
    expect(screen.getByRole('button', { name: 'See results' })).toBeInTheDocument();
  });
});

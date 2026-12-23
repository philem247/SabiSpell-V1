import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS } from '../../data/collections';
import { useLiveStore } from '../../hooks/useAnnounce';
import type { SessionHistoryItem } from '../../store/gameStore';
import WordFeedback from './WordFeedback';

const word = COLLECTIONS.classic.words[0];
const right: SessionHistoryItem = {
  word, isCorrect: true, userInput: 'aberration', wasHinted: false, timedOut: false, delta: 9, reward: { xp: 20, coins: 10 },
};
const wrong: SessionHistoryItem = { ...right, isCorrect: false, userInput: 'aberation', delta: -9, reward: { xp: 0, coins: 0 } };
const props = { skill: 1109, practice: false, isLast: false, onNext: vi.fn() };
const spoken = () => useLiveStore.getState().result;

beforeEach(() => vi.clearAllMocks());

describe('WordFeedback', () => {
  it('correct: focuses the heading and announces only the details', () => {
    render(<WordFeedback item={right} {...props} />);
    expect(screen.getByRole('heading', { name: 'Correct!' })).toHaveFocus();
    expect(spoken()).toBe('20 XP and 10 coins. Skill level up 9 to 1109.');
    expect(spoken()).not.toContain('Correct');
    expect(screen.getByText('+20 XP')).toBeInTheDocument();
    expect(screen.getByText('+10 coins')).toBeInTheDocument();
  });

  it('wrong: shows the word as one string and says no pay', () => {
    render(<WordFeedback item={wrong} {...props} skill={1091} />);
    expect(screen.getByRole('heading', { name: 'Not quite' })).toHaveFocus();
    expect(screen.getByText('aberration')).toBeInTheDocument();
    expect(screen.getByText('No XP or coins this time.')).toBeInTheDocument();
    expect(spoken()).toBe('The word is aberration. No XP or coins this time. Skill level down 9 to 1091.');
    expect(screen.getByText('down 9')).toHaveClass('sr-only');
    expect(screen.getByText('(-9)')).toHaveAttribute('aria-hidden', 'true');
  });

  it('says "1 coin", not "1 coins"', () => {
    render(<WordFeedback item={{ ...right, reward: { xp: 2, coins: 1 } }} {...props} />);
    expect(screen.getByText('+1 coin')).toBeInTheDocument();
    expect(spoken()).toBe('2 XP and 1 coin. Skill level up 9 to 1109.');
  });

  it('says when time ran out', () => {
    render(<WordFeedback item={{ ...wrong, timedOut: true, userInput: '' }} {...props} />);
    expect(screen.getByRole('heading', { name: "Time's up" })).toBeInTheDocument();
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

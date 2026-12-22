import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SpellingKeyboard from './SpellingKeyboard';

function setup(props: { yoruba?: boolean; hiddenFromAT?: boolean; lit?: string } = {}) {
  const on = { onLetter: vi.fn(), onTone: vi.fn(), onDelete: vi.fn() };
  render(<SpellingKeyboard yoruba={false} {...on} {...props} />);
  return { ...on, user: userEvent.setup() };
}

describe('SpellingKeyboard', () => {
  it('is a named group of 26 letter buttons plus delete', async () => {
    const { user, onLetter, onDelete } = setup();
    const group = screen.getByRole('group', { name: 'Spelling keyboard' });
    expect(within(group).getAllByRole('button')).toHaveLength(27);
    await user.click(screen.getByRole('button', { name: 'q' }));
    expect(onLetter).toHaveBeenCalledWith('q');
    await user.click(screen.getByRole('button', { name: 'Delete last letter' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('adds dotted letters and tone keys for Yoruba', async () => {
    const { user, onLetter, onTone } = setup({ yoruba: true });
    for (const [name, letter] of [['dot below e', 'ẹ'], ['dot below o', 'ọ'], ['dot below s', 'ṣ']]) {
      await user.click(screen.getByRole('button', { name }));
      expect(onLetter).toHaveBeenLastCalledWith(letter);
    }
    await user.click(screen.getByRole('button', { name: 'grave tone mark' }));
    await user.click(screen.getByRole('button', { name: 'acute tone mark' }));
    expect(onTone.mock.calls).toEqual([['grave'], ['acute']]);
  });

  it('has no Yoruba keys in English', () => {
    setup();
    expect(screen.queryByRole('button', { name: /tone mark|dot below/ })).toBeNull();
  });

  it('is one tab stop with arrow, Home and End keys, then delete', async () => {
    const { user, onLetter } = setup();
    await user.tab();
    expect(screen.getByRole('button', { name: 'q' })).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('button', { name: 'e' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'd' })).toHaveFocus();
    await user.keyboard('{End}{ArrowDown}');
    expect(screen.getByRole('button', { name: 'm' })).toHaveFocus();
    await user.keyboard('{Home}{ArrowLeft}');
    expect(screen.getByRole('button', { name: 'z' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onLetter).toHaveBeenCalledWith('z');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Delete last letter' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'z' })).toHaveFocus();
  });

  it('does not take focus on mouse press', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'a' }));
    expect(document.body).toHaveFocus();
  });

  it('lights up the pressed physical key', () => {
    setup({ lit: 'k' });
    expect(screen.getByRole('button', { name: 'k' })).toHaveAttribute('data-lit', 'true');
    expect(screen.getByRole('button', { name: 'j' })).not.toHaveAttribute('data-lit');
  });

  it('can be hidden from assistive technology and the tab order', async () => {
    const { user } = setup({ hiddenFromAT: true });
    expect(screen.queryByRole('group')).toBeNull();
    await user.tab();
    expect(document.body).toHaveFocus();
  });
});

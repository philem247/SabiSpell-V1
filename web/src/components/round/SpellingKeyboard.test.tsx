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

  it('shows lowercase letter faces', () => {
    setup();
    expect(screen.getByRole('button', { name: 'q' }).querySelector('span')!.className).not.toContain('uppercase');
  });

  it('puts the Yoruba keys in the bottom row and keeps delete after m', () => {
    setup({ yoruba: true });
    const group = screen.getByRole('group', { name: 'Spelling keyboard' });
    const rows = [...group.children].map((row) => [...row.querySelectorAll<HTMLElement>('[data-key]')].map((b) => b.dataset.key));
    expect(rows).toHaveLength(4);
    expect(rows[0][0]).toBe('q');
    expect(rows[2].slice(-2)).toEqual(['m', 'delete']);
    expect(rows[3]).toEqual(['ẹ', 'ọ', 'ṣ', 'grave', 'acute']);
    expect(screen.getByRole('button', { name: 'dot below e' }).querySelector('span')!.className).toContain('bg-gold-100');
    expect(screen.getByRole('button', { name: 'Delete last letter' }).querySelector('span')!.className).toContain('bg-border ');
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

  it('keeps only the five Yoruba keys exposed when hidden from assistive technology', () => {
    setup({ yoruba: true, hiddenFromAT: true });
    const group = screen.getByRole('group', { name: 'Spelling keyboard' });
    expect(within(group).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'dot below e',
      'dot below o',
      'dot below s',
      'grave tone mark',
      'acute tone mark',
    ]);
    expect(group.querySelectorAll('[data-key][tabindex="0"]')).toHaveLength(1);
  });

  it('lets keyboard users reach and press the exposed Yoruba keys without leaving that row', async () => {
    const { user, onLetter, onTone, onDelete } = setup({ yoruba: true, hiddenFromAT: true });
    const key = (name: string) => screen.getByRole('button', { name });
    await user.tab();
    expect(key('dot below e')).toHaveFocus();
    await user.keyboard('{Enter}{ArrowDown}{ArrowUp}{ArrowLeft}');
    expect(onLetter).toHaveBeenCalledWith('ẹ');
    expect(key('dot below e')).toHaveFocus();
    await user.keyboard('{End}{ArrowRight}{ArrowDown}');
    expect(key('acute tone mark')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onTone).toHaveBeenCalledWith('acute');
    await user.keyboard('{ArrowLeft}');
    expect(key('grave tone mark')).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
    await user.tab({ shift: true });
    expect(key('grave tone mark')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(key('dot below e')).toHaveFocus();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('keeps an exposed tab stop when accessible input turns on after using another key', async () => {
    const props = { yoruba: true, onLetter: vi.fn(), onTone: vi.fn(), onDelete: vi.fn() };
    const { rerender } = render(<SpellingKeyboard {...props} />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'a' })).toHaveFocus();
    rerender(<SpellingKeyboard {...props} hiddenFromAT />);
    expect(screen.getByRole('button', { name: 'dot below e' })).toHaveAttribute('tabindex', '0');
  });
});

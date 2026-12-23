import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COLLECTIONS, PROVERBS } from '../../data/collections';
import { useLiveStore } from '../../hooks/useAnnounce';
import { useSettingsStore } from '../../store/settingsStore';
import type { Word } from '../../types';
import Modal from '../ui/Modal';
import SpellingPad from './SpellingPad';

const omi = COLLECTIONS.yoruba.words[0];
const banal = COLLECTIONS.classic.words.find((w) => w.text === 'banal')!;
const on = { onSubmit: vi.fn(), onReplay: vi.fn(), onLeave: vi.fn() };

function Harness({ word }: { word: Word }) {
  const [value, setValue] = useState('');
  return <SpellingPad key={word.id} word={word} value={value} onChange={setValue} audioFailed={false} {...on} />;
}

const mouseDevice = () =>
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ matches: true, media }) as MediaQueryList);
const said = () => useLiveStore.getState().message;
const answer = () => screen.getByRole('group', { name: /Your answer/ });

beforeEach(() => {
  vi.clearAllMocks();
  useSettingsStore.setState({ accessibleInput: false, wordClue: false });
});
afterEach(() => vi.restoreAllMocks());

describe('SpellingPad', () => {
  it('shows the keyboard shortcut line only with physical typing', () => {
    const { unmount } = render(<Harness word={omi} />);
    expect(screen.queryByText(/Enter to check/)).toBeNull();
    unmount();
    mouseDevice();
    render(<Harness word={omi} />);
    expect(screen.getByText('Enter to check, Space to replay, Esc to leave')).toBeInTheDocument();
  });

  it('spells by tapping, echoes letters, and submits a full answer', async () => {
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    await user.click(screen.getByRole('button', { name: 'o' }));
    expect(said()).toBe('o');
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(on.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('2 letters to go')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete last letter' }));
    expect(said()).toBe('deleted o');
    for (const l of 'omi') await user.click(screen.getByRole('button', { name: l }));
    expect(answer()).toHaveTextContent('omi');
    await user.click(screen.getByRole('button', { name: 'a' }));
    expect(said()).toBe('All letters are filled');
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('applies tone keys to the last vowel', async () => {
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    await user.click(screen.getByRole('button', { name: 'acute tone mark' }));
    expect(said()).toBe('No vowel to mark');
    await user.click(screen.getByRole('button', { name: 'dot below o' }));
    await user.click(screen.getByRole('button', { name: 'm' }));
    await user.click(screen.getByRole('button', { name: 'acute tone mark' }));
    expect(said()).toBe('dot below o acute');
    expect(answer()).toHaveTextContent('ọ́m');
  });

  it('types on a physical keyboard on mouse devices', async () => {
    mouseDevice();
    const user = userEvent.setup();
    render(<Harness word={banal} />);
    await user.keyboard('bax{Backspace}Nal');
    expect(answer()).toHaveTextContent('banal');
    expect(screen.getByRole('button', { name: 'l' })).toHaveAttribute('data-lit', 'true');
    await user.keyboard(' ');
    expect(on.onReplay).toHaveBeenCalledTimes(1);
    await user.keyboard('{Enter}');
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
    await user.keyboard('{Escape}');
    expect(on.onLeave).toHaveBeenCalledTimes(1);
  });

  it('Enter checks after a key was clicked with the mouse', async () => {
    mouseDevice();
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    await user.keyboard('om');
    await user.click(screen.getByRole('button', { name: 'i' }));
    await user.keyboard('{Enter}');
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('ignores physical letters on touch devices but keeps the command keys', async () => {
    const user = userEvent.setup();
    render(<Harness word={banal} />);
    await user.keyboard('b ');
    expect(answer()).toHaveTextContent('empty');
    expect(on.onReplay).toHaveBeenCalledTimes(1);
  });

  it('blocks Backspace and Space page defaults', () => {
    render(<Harness word={banal} />);
    expect(fireEvent.keyDown(document.body, { key: 'Backspace' })).toBe(false);
    expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(false);
  });

  it('tab order: replay, keyboard, delete, check', async () => {
    const user = userEvent.setup();
    render(<Harness word={banal} />);
    const names = [];
    for (let i = 0; i < 4; i++) {
      await user.tab();
      names.push((document.activeElement as HTMLElement).getAttribute('aria-label') ?? document.activeElement!.textContent);
    }
    expect(names).toEqual(['Play word again', 'q', 'Delete last letter', 'Check answer']);
  });

  it('accessible input: a focused text field, no pasted junk, Enter and Esc work', async () => {
    useSettingsStore.setState({ accessibleInput: true });
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    const field = screen.getByRole('textbox', { name: 'Type the word you heard' });
    expect(field).toHaveFocus();
    for (const [name, value] of [['autocomplete', 'off'], ['autocorrect', 'off'], ['spellcheck', 'false'], ['autocapitalize', 'off']]) {
      expect(field).toHaveAttribute(name, value);
    }
    // Yoruba word: only the five keys the field cannot type stay exposed.
    expect(screen.queryByRole('button', { name: 'm' })).toBeNull();
    expect(screen.getByRole('button', { name: 'dot below o' })).toBeInTheDocument();
    await user.type(field, 'O m1ix');
    expect(field).toHaveValue('omi');
    await user.keyboard('{Enter}{Escape}');
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
    expect(on.onLeave).toHaveBeenCalledTimes(1);
  });

  it('accessible input: Esc leaves the leave dialog open', () => {
    useSettingsStore.setState({ accessibleInput: true });
    const onSafeAction = vi.fn();
    function Leaving() {
      const [open, setOpen] = useState(false);
      return (
        <>
          {/* flushSync: a browser renders between the root and document listeners, act() would not. */}
          <SpellingPad word={omi} value="" onChange={vi.fn()} audioFailed={false} {...on} onLeave={() => flushSync(() => setOpen(true))} />
          <Modal open={open} title="Leave?" onSafeAction={onSafeAction}>
            <button>Keep playing</button>
          </Modal>
        </>
      );
    }
    render(<Leaving />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onSafeAction).not.toHaveBeenCalled();
  });

  it('accessible input: Space replays without typing and ignores key repeat', () => {
    useSettingsStore.setState({ accessibleInput: true });
    render(<SpellingPad word={omi} value="" onChange={vi.fn()} audioFailed={false} {...on} />);
    const field = screen.getByRole('textbox');
    expect(fireEvent.keyDown(field, { key: ' ' })).toBe(false);
    expect(fireEvent.keyDown(field, { key: ' ', repeat: true })).toBe(false);
    expect(on.onReplay).toHaveBeenCalledTimes(1);
  });

  it('accessible input: Enter blocks the default and ignores key repeat', () => {
    useSettingsStore.setState({ accessibleInput: true });
    render(<SpellingPad word={omi} value="omi" onChange={vi.fn()} audioFailed={false} {...on} />);
    const field = screen.getByRole('textbox');
    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(field, { key: 'Enter', repeat: true })).toBe(false);
    expect(on.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('drops the warning when the value changes from outside', async () => {
    const user = userEvent.setup();
    const pad = (value: string) => <SpellingPad word={omi} value={value} onChange={vi.fn()} audioFailed={false} {...on} />;
    const { rerender } = render(pad('o'));
    await user.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByText('2 letters to go')).toBeInTheDocument();
    rerender(pad('omi'));
    expect(screen.queryByText('2 letters to go')).toBeNull();
  });

  it('accessible input: clicking the answer slots focuses the field', async () => {
    useSettingsStore.setState({ accessibleInput: true });
    const user = userEvent.setup();
    render(<Harness word={omi} />);
    const field = screen.getByRole('textbox');
    field.blur();
    await user.click(answer());
    expect(field).toHaveFocus();
  });
});

describe('proverb hint', () => {
  const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

  it.each(PROVERBS.map((p) => [p.word_id, p] as const))('%s: never shows the answer', (id, proverb) => {
    const word = COLLECTIONS.yoruba.words.find((w) => w.id === id)!;
    render(<Harness word={word} />);
    const card = screen.getByRole('heading', { name: 'Proverb hint' }).parentElement!;
    expect(fold(card.textContent!)).not.toContain(fold(word.text));
    expect(card.querySelector('p[lang="yo"]')).not.toBeNull();
    expect(card).not.toHaveTextContent(proverb.translation);
    const gaps = within(card).getAllByText('blank');
    expect(gaps[0]).toHaveClass('sr-only');
  });

  it('sits between the slots and the hint button, and only for words with a proverb', () => {
    const imo = COLLECTIONS.yoruba.words.find((w) => w.id === PROVERBS[0].word_id)!;
    const pad = (word: Word) => (
      <SpellingPad key={word.id} word={word} value="" onChange={vi.fn()} audioFailed={false} {...on} hint={<button>Buy</button>} />
    );
    const { rerender } = render(pad(imo));
    const card = screen.getByRole('heading', { name: 'Proverb hint' });
    expect(answer().compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(card.compareDocumentPosition(screen.getByRole('button', { name: 'Buy' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    rerender(pad(omi));
    expect(screen.queryByRole('heading', { name: 'Proverb hint' })).toBeNull();
  });
});

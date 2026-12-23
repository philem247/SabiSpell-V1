import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Modal from '../components/ui/Modal';
import { useGameKeys } from './useGameKeys';
import { usePhysicalTyping } from './usePhysicalTyping';

afterEach(() => vi.restoreAllMocks());

function Harness({ onKey, dialog = false }: { onKey(key: string): void; dialog?: boolean }) {
  useGameKeys((e) => onKey(e.key));
  return (
    <>
      <button type="button">Replay</button>
      <input aria-label="field" />
      <Modal open={dialog} title="Leave this round?" onSafeAction={() => {}}>
        <button type="button">Keep playing</button>
      </Modal>
    </>
  );
}

describe('useGameKeys', () => {
  it('passes letters and commands typed on the page', async () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} />);
    await userEvent.setup().keyboard('a{Enter} {Backspace}');
    expect(onKey.mock.calls.flat()).toEqual(['a', 'Enter', ' ', 'Backspace']);
  });

  it('leaves Enter and Space to a focused button but still takes letters', async () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} />);
    screen.getByRole('button', { name: 'Replay' }).focus();
    await userEvent.setup().keyboard('{Enter} b');
    expect(onKey.mock.calls.flat()).toEqual(['b']);
  });

  it('ignores fields, modifiers, composition, handled events and held Enter', async () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} />);
    await userEvent.setup().type(screen.getByLabelText('field'), 'a');
    fireEvent.keyDown(document.body, { key: 'r', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: 'r', altKey: true });
    fireEvent.keyDown(document.body, { key: 'r', metaKey: true });
    fireEvent.keyDown(document.body, { key: 'a', isComposing: true });
    fireEvent.keyDown(document.body, { key: 'Enter', repeat: true });
    const handled = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    handled.preventDefault();
    document.body.dispatchEvent(handled);
    expect(onKey).not.toHaveBeenCalled();
  });

  it('passes AltGr characters but still skips Ctrl+Alt without AltGraph', () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} />);
    const altGr = new KeyboardEvent('keydown', { key: '@', ctrlKey: true, altKey: true, bubbles: true });
    vi.spyOn(altGr, 'getModifierState').mockImplementation((k) => k === 'AltGraph');
    document.body.dispatchEvent(altGr);
    const ctrlAlt = new KeyboardEvent('keydown', { key: 'r', ctrlKey: true, altKey: true, bubbles: true });
    vi.spyOn(ctrlAlt, 'getModifierState').mockReturnValue(false);
    document.body.dispatchEvent(ctrlAlt);
    expect(onKey.mock.calls.flat()).toEqual(['@']);
  });

  it('ignores everything while a dialog is open', () => {
    const onKey = vi.fn();
    render(<Harness onKey={onKey} dialog />);
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(onKey).not.toHaveBeenCalled();
  });
});

describe('usePhysicalTyping', () => {
  const pointer = (matches: boolean) =>
    vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ matches, media }) as MediaQueryList);

  it('is off on touch devices', () => {
    pointer(false);
    expect(renderHook(() => usePhysicalTyping()).result.current).toBe(false);
  });

  it('is on with a mouse, and switches off at the first touch', () => {
    pointer(true);
    const { result } = renderHook(() => usePhysicalTyping());
    expect(result.current).toBe(true);
    act(() => void document.dispatchEvent(new Event('touchstart')));
    expect(result.current).toBe(false);
  });
});

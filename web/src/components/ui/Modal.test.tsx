import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { describe, expect, it } from 'vitest';
import Modal from './Modal';

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Modal open={open} title="Leave this round?" description="Your progress will be lost." onSafeAction={() => setOpen(false)}>
        <button type="button" onClick={() => setOpen(false)}>
          Keep playing
        </button>
        <button type="button">Leave</button>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(<Harness />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is a labelled, described, modal dialog with focus on the first action', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('dialog', { name: 'Leave this round?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('Your progress will be lost.');
    expect(screen.getByRole('button', { name: 'Keep playing' })).toHaveFocus();
  });

  it('traps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.tab();
    expect(screen.getByRole('button', { name: 'Leave' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Keep playing' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Leave' })).toHaveFocus();
  });

  it('makes the rest of the page inert while open and restores it after', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(container).toHaveAttribute('inert');
    await user.keyboard('{Escape}');
    expect(container).not.toHaveAttribute('inert');
  });

  it('Esc runs the safe action and returns focus to the opener', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('locks scroll, and stacked modals leave the page clean after both close', async () => {
    const user = userEvent.setup();
    function Stack() {
      const [a, setA] = useState(false);
      const [b, setB] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setA(true)}>
            OpenA
          </button>
          <Modal open={a} title="A" onSafeAction={() => setA(false)}>
            <button type="button" onClick={() => setB(true)}>
              OpenB
            </button>
            <button type="button" onClick={() => setA(false)}>
              CloseA
            </button>
          </Modal>
          <Modal open={b} title="B" onSafeAction={() => setB(false)}>
            <button type="button" onClick={() => setB(false)}>
              CloseB
            </button>
          </Modal>
        </>
      );
    }
    const { container } = render(<Stack />);
    await user.click(screen.getByRole('button', { name: 'OpenA' }));
    expect(document.body.style.overflow).toBe('hidden');
    await user.click(screen.getByRole('button', { name: 'OpenB' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'A' })).toBeInTheDocument();
    expect(container).toHaveAttribute('inert');
    await user.keyboard('{Escape}');
    expect(container).not.toHaveAttribute('inert');
    expect(document.body.style.overflow).toBe('');
  });

  it('backdrop click keeps Esc and the Tab trap working and does not close', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    const host = screen.getByRole('dialog').parentElement as HTMLElement;
    const focused = document.activeElement;
    await user.pointer({ keys: '[MouseLeft]', target: host });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(document.activeElement).toBe(focused);
    expect(focused).toBe(screen.getByRole('button', { name: 'Keep playing' }));
    (document.activeElement as HTMLElement).blur();
    await user.tab();
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    (document.activeElement as HTMLElement).blur();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps a pre-inert sibling inert after close', async () => {
    const user = userEvent.setup();
    const pre = document.createElement('div');
    pre.setAttribute('inert', '');
    document.body.appendChild(pre);
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.keyboard('{Escape}');
    expect(pre).toHaveAttribute('inert');
    pre.remove();
  });

  it('does not throw when the opener is removed while open', async () => {
    const user = userEvent.setup();
    function Gone() {
      const [open, setOpen] = useState(false);
      const [shown, setShown] = useState(true);
      return (
        <>
          {shown && (
            <button type="button" onClick={() => setOpen(true)}>
              Open
            </button>
          )}
          <Modal
            open={open}
            title="G"
            onSafeAction={() => {
              setShown(false);
              setOpen(false);
            }}
          >
            <button type="button">x</button>
          </Modal>
        </>
      );
    }
    render(<Gone />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });


  it('non-LIFO stacked close restores the page when the last closes', async () => {
    const user = userEvent.setup();
    function Two() {
      const [a, setA] = useState(true);
      const [b, setB] = useState(true);
      return (
        <>
          <Modal open={a} title="A" onSafeAction={() => setA(false)}>
            <button type="button" onClick={() => setA(false)}>
              CloseA
            </button>
          </Modal>
          <Modal open={b} title="B" onSafeAction={() => setB(false)}>
            <button type="button" onClick={() => setB(false)}>
              CloseB
            </button>
          </Modal>
        </>
      );
    }
    const { container } = render(<Two />);
    fireEvent.click(screen.getByRole('button', { name: 'CloseA', hidden: true }));
    expect(document.body.style.overflow).toBe('hidden');
    await user.click(screen.getByRole('button', { name: 'CloseB' }));
    expect(container).not.toHaveAttribute('inert');
    expect(document.body.style.overflow).toBe('');
  });

  it('StrictMode leaves inert and scroll lock restored after unmount', () => {
    const { container, unmount } = render(
      <StrictMode>
        <Modal open title="S" onSafeAction={() => {}}>
          <button type="button">x</button>
        </Modal>
      </StrictMode>,
    );
    expect(container).toHaveAttribute('inert');
    unmount();
    expect(container).not.toHaveAttribute('inert');
    expect(document.body.style.overflow).toBe('');
  });

  it('ignores Esc during IME composition', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape', isComposing: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

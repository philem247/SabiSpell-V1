import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate, type NavigateFunction } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useRouteFocus } from '../hooks/useRouteFocus';
import { useProfileStore } from '../store/profileStore';
import AppRoutes from './AppRoutes';

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset(0);
  useProfileStore.setState({ hasOnboarded: true });
});

let navigateTo: NavigateFunction | undefined;
function GrabNavigate() {
  navigateTo = useNavigate();
  return null;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <GrabNavigate />
      <AppRoutes />
    </MemoryRouter>,
  );
}

function Home() {
  const go = useNavigate();
  return <button onClick={() => go('/plain')}>Go plain</button>;
}

// A route whose main has no h1: the hook must fall back to focusing #main.
function Harness() {
  useRouteFocus();
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route
        path="/plain"
        element={
          <main id="main" tabIndex={-1}>
            <p>Plain</p>
          </main>
        }
      />
    </Routes>
  );
}

describe('focus management', () => {
  it('does not steal focus on first load', () => {
    renderAt('/dashboard');
    expect(document.body).toHaveFocus();
  });

  it('does not steal focus on a cold-load redirect from /', () => {
    useProfileStore.setState({ hasOnboarded: false });
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Spell better. Level up.' })).toBeInTheDocument();
    expect(document.activeElement).toBe(document.body);
  });

  it('does not steal focus on a cold-load redirect from / when onboarded', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(document.activeElement).toBe(document.body);
  });

  it('does not steal focus on a cold-load redirect from a bad /play id', () => {
    renderAt('/play/bogus');
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
    expect(document.activeElement).toBe(document.body);
  });

  it('keeps the skip link as the first tab stop after a cold-load redirect', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus();
  });

  it('moves focus to the new screen heading after navigation', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');
    await user.click(screen.getByRole('link', { name: 'Collections' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toHaveFocus();
  });

  it('falls back to focusing #main when the new screen has no h1', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Harness />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: 'Go plain' }));
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('has a skip link as the first tab stop that focuses main', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');
    await user.tab();
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skip).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('places the skip link before the header in DOM order and outside nav', () => {
    renderAt('/dashboard');
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    const header = screen.getByRole('banner');
    expect(skip.compareDocumentPosition(header) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', { name: 'Skip to main content' })).toBeNull();
  });

  it('does not move focus when a route change happens while Help is open', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');
    await user.click(screen.getByRole('button', { name: 'Help' }));
    const dialog = screen.getByRole('dialog', { name: 'How to play' });
    const focused: Element[] = [];
    const record = (e: FocusEvent) => focused.push(e.target as Element);
    document.addEventListener('focusin', record);
    act(() => navigateTo!('/collections'));
    document.removeEventListener('focusin', record);
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
    expect(focused.some((el) => el.tagName === 'H1')).toBe(false);
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });
});

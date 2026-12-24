import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useProfileStore } from '../store/profileStore';
import { useSettingsStore } from '../store/settingsStore';
import AppRoutes from './AppRoutes';
import { MemoryRouter } from '../test-router';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset(0);
  useProfileStore.setState({ hasOnboarded: true });
});

describe('Shell', () => {
  it('has header, navigation, main and a live region', () => {
    renderAt('/collections');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(document.getElementById('result-status')).toHaveAttribute('role', 'status');
  });

  it('nav has Home, Collections, Profile and marks the current page', () => {
    renderAt('/collections');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual(['Home', 'Collections', 'Profile']);
    expect(within(nav).getByRole('link', { name: 'Collections' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('nav items meet the 44px target', () => {
    renderAt('/profile');
    for (const link of within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link')) {
      expect(link.className).toContain('min-h-14');
    }
  });

  it('puts the header before the nav before main in DOM order', () => {
    renderAt('/profile');
    const header = screen.getByRole('banner');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const main = screen.getByRole('main');
    expect(header.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(nav.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('Help opens a dialog; Esc closes it and returns focus to Help', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');
    const help = screen.getByRole('button', { name: 'Help' });
    await user.click(help);
    expect(screen.getByRole('dialog', { name: 'How to play' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(help).toHaveFocus();
  });

  it('applies page-tint gutters from tablet width up', () => {
    const { container } = renderAt('/dashboard');
    expect(container.firstElementChild!.className).toContain('md:bg-page-tint');
  });

  it('Help copy uses Skill level and Got it is the only action', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');
    await user.click(screen.getByRole('button', { name: 'Help' }));
    const dlg = screen.getByRole('dialog', { name: 'How to play' });
    expect(within(dlg).getAllByRole('button').map((b) => b.textContent)).toEqual(['Got it']);
    expect(dlg.textContent).not.toMatch(/SSR/);
    await user.click(within(dlg).getByRole('button', { name: 'Got it' }));
    expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();
  });

  it('mirrors the reduce-motion setting onto <html>', () => {
    useSettingsStore.setState({ reduceMotion: false });
    renderAt('/dashboard');
    expect(document.documentElement.dataset.reduceMotion).toBe('false');
    act(() => useSettingsStore.setState({ reduceMotion: true }));
    expect(document.documentElement.dataset.reduceMotion).toBe('true');
  });

  it('/placement has no header or nav but keeps the skip link and status regions', () => {
    useProfileStore.setState({ hasOnboarded: false });
    render(
      <MemoryRouter initialEntries={[{ pathname: '/placement', state: { username: 'Ade' } }]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getByRole('main').className).not.toContain('lg:col-start-2');
    expect(screen.getByRole('main').parentElement!.className).not.toContain('14rem');
  });

  it('/onboarding has no header or nav but keeps the skip link and status regions', () => {
    useProfileStore.setState({ hasOnboarded: false });
    renderAt('/onboarding');
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getByRole('main').parentElement!.className).not.toContain('grid-rows-[auto_1fr]');
  });

  it('/play has no nav, and Close comes before Help', () => {
    renderAt('/play/classic');
    expect(screen.queryByRole('navigation')).toBeNull();
    const names = within(screen.getByRole('banner')).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Close', 'Help']);
  });

  it('/play shows energy and day streak in the header; other pages do not', () => {
    useProfileStore.setState({ energy: 2, last_energy_refill_ts: Date.now(), daily_streak: 5 });
    const { unmount } = renderAt('/play/classic');
    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('img', { name: 'Energy 2 of 5' })).toBeInTheDocument();
    expect(header.getByTestId('chip')).toHaveTextContent('Day streak: 5');
    unmount();
    renderAt('/dashboard');
    expect(within(screen.getByRole('banner')).queryByRole('img', { name: /Energy/ })).toBeNull();
  });

  it('Close leaves at once before a round, and asks during one', async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt('/play/classic');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
    unmount();
    renderAt('/play/classic');
    await user.click(screen.getByRole('button', { name: 'Start round' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('dialog', { name: 'Leave this round?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Keep playing' }));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('slides into the round and result, fades elsewhere', () => {
    const wrapper = () => screen.getByRole('main').firstElementChild!.className;
    const { unmount } = renderAt('/play/classic');
    expect(wrapper()).toContain('anim-slide');
    unmount();
    renderAt('/collections');
    expect(wrapper()).toContain('anim-fade');
  });

  it('shows the nav when onboarded', () => {
    renderAt('/dashboard');
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('returns focus to Help after Got it', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');
    await user.click(screen.getByRole('button', { name: 'Help' }));
    await user.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();
  });
});

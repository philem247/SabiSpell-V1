import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useProfileStore } from '../store/profileStore';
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
});

describe('route guard', () => {
  it('sends a new player from / to onboarding', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Spell better. Level up.' })).toBeInTheDocument();
  });

  it('sends an onboarded player from / to the dashboard', () => {
    useProfileStore.setState({ hasOnboarded: true });
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
  });

  it('keeps a new player out of guarded routes', () => {
    renderAt('/collections');
    expect(screen.getByRole('heading', { level: 1, name: 'Spell better. Level up.' })).toBeInTheDocument();
  });

  it('lets a new player with a name reach placement', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/placement', state: { username: 'Ade' } }]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Placement test' })).toBeInTheDocument();
  });
});

describe('screens', () => {
  it.each([
    ['/collections', 'Collections'],
    ['/play/classic', 'Spelling round'],
    ['/result', 'Round result'],
    ['/dashboard', 'Home'],
    ['/profile', 'Profile'],
    ['/settings', 'Settings'],
    ['/graduation', 'Graduation'],
  ])('%s has an h1 "%s" inside main', (path, title) => {
    useProfileStore.setState({ hasOnboarded: true });
    renderAt(path);
    const main = screen.getByRole('main');
    expect(main).toContainElement(screen.getByRole('heading', { level: 1, name: title }));
  });

  it('redirects an unknown collection to the collection list', () => {
    useProfileStore.setState({ hasOnboarded: true });
    renderAt('/play/bogus');
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
  });

  it.each(['constructor', '__proto__'])('redirects inherited key /play/%s to the collection list', (id) => {
    useProfileStore.setState({ hasOnboarded: true });
    renderAt(`/play/${id}`);
    expect(screen.getByRole('heading', { level: 1, name: 'Collections' })).toBeInTheDocument();
  });

  it('redirects unknown paths to /', () => {
    useProfileStore.setState({ hasOnboarded: true });
    renderAt('/nope');
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
  });
});

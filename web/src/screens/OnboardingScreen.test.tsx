import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Config } from '../config';
import { COLLECTIONS } from '../data/collections';
import { usernameError } from '../services/username';
import { useProfileStore } from '../store/profileStore';
import OnboardingScreen from './OnboardingScreen';

function Placement() {
  return <p>placement for {(useLocation().state as { username: string }).username}</p>;
}
const renderScreen = () =>
  render(
    <MemoryRouter initialEntries={['/onboarding']}>
      <Routes>
        <Route path="/onboarding" element={<OnboardingScreen />} />
        <Route path="/placement" element={<Placement />} />
        <Route path="/dashboard" element={<p>dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  useProfileStore.getState().reset();
});

describe('usernameError', () => {
  it.each(['Ade', 'Ọláyínká', "Mary-Jane O'Neil", 'spell_er.9'])('accepts %s', (name) => {
    expect(usernameError(name)).toBe('');
  });
  it.each(['', ' a ', 'x'.repeat(21), '<b>hi</b>', 'a\nb'])('rejects %j', (name) => {
    expect(usernameError(name)).not.toBe('');
  });
});

describe('OnboardingScreen', () => {
  it('sends a trimmed name to the placement test without saving a profile', async () => {
    const user = userEvent.setup();
    renderScreen();
    expect(screen.getByRole('heading', { level: 1, name: 'Spell better. Level up.' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Your username'), '  Ade {Enter}');
    expect(screen.getByText('placement for Ade')).toBeInTheDocument();
    expect(useProfileStore.getState().hasOnboarded).toBe(false);
  });

  it('shows the subtitle, placeholder, decorative mascot and what comes next', () => {
    const { container } = renderScreen();
    expect(screen.getByText('Master English spelling, one word at a time.')).toBeInTheDocument();
    expect(screen.getByLabelText('Your username')).toHaveAttribute('placeholder', 'Pick a username');
    expect(screen.getByText(`Next: ${Config.PLACEMENT_WORDS} words to find your Skill level.`)).toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('mentions Yoruba again once it is off hold', () => {
    COLLECTIONS.yoruba.comingSoon = false;
    renderScreen();
    expect(screen.getByText('Master English and Yoruba spelling, one word at a time.')).toBeInTheDocument();
    COLLECTIONS.yoruba.comingSoon = Config.YORUBA_ON_HOLD;
  });

  it('keeps Start disabled while empty', async () => {
    const user = userEvent.setup();
    renderScreen();
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
    await user.type(screen.getByLabelText('Your username'), 'Ade');
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled();
  });

  it('shows an inline error, returns focus to the field, and clears the error on edit', async () => {
    const user = userEvent.setup();
    renderScreen();
    const field = screen.getByLabelText('Your username');
    await user.type(field, 'a');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Use 2 to 20 characters.');
    expect(field).toHaveFocus();
    await user.type(field, 'b');
    expect(field).not.toHaveAttribute('aria-invalid');
  });

  it('sends an existing player home', () => {
    useProfileStore.setState({ hasOnboarded: true });
    renderScreen();
    expect(screen.getByText('dashboard')).toBeInTheDocument();
  });
});

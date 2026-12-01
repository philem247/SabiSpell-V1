import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Banner from './Banner';

describe('Banner', () => {
  it('offline banner is a polite status', () => {
    render(<Banner variant="offline">You are offline. Progress saves on this device.</Banner>);
    expect(screen.getByRole('status')).toHaveTextContent('You are offline');
  });
  it('error banner is an alert and shows its action', () => {
    render(
      <Banner variant="error" action={<button type="button">Retry</button>}>
        Cannot play the sound.
      </Banner>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot play the sound.');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});

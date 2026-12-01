import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import Toggle from './Toggle';

function Harness({ initial = false }: { initial?: boolean }) {
  const [on, setOn] = useState(initial);
  return <Toggle label="Reduce motion" description="Fewer animations" checked={on} onChange={setOn} />;
}

describe('Toggle', () => {
  it('is a switch named by its label', () => {
    render(<Harness />);
    expect(screen.getByRole('switch', { name: 'Reduce motion' })).not.toBeChecked();
    expect(screen.getByText('Off')).toBeInTheDocument();
  });

  it('describes the switch by its description', () => {
    render(<Harness />);
    expect(screen.getByRole('switch', { name: 'Reduce motion' })).toHaveAccessibleDescription('Fewer animations');
  });

  it('toggles when the label text (the whole row) is clicked', async () => {
    render(<Harness />);
    await userEvent.setup().click(screen.getByText('Fewer animations'));
    expect(screen.getByRole('switch', { name: 'Reduce motion' })).toBeChecked();
    expect(screen.getByText('On')).toBeInTheDocument();
  });

  it('toggles with the Space key', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    expect(screen.getByRole('switch')).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('has a 44px minimum row height', () => {
    const { container } = render(<Harness />);
    expect(container.querySelector('label')!.className).toContain('min-h-11');
  });
});

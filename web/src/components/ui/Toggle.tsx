import { useId } from 'react';
import { cx } from '../../lib/cx';

interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange(checked: boolean): void;
}

export default function Toggle({ label, description, checked, onChange }: ToggleProps) {
  const labelId = useId();
  const descriptionId = useId();
  return (
    <label className="relative flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-xl py-2">
      <span className="flex flex-col">
        <span id={labelId} className="text-base font-bold">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="text-sm text-muted">
            {description}
          </span>
        )}
      </span>
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className="text-sm font-bold">
          {checked ? 'On' : 'Off'}
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-labelledby={labelId}
          aria-describedby={description ? descriptionId : undefined}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cx(
            'relative h-7 w-12 shrink-0 rounded-full border-2',
            checked ? 'border-brand-600 bg-brand-600' : 'border-border-strong bg-surface',
            'peer-focus-visible:[outline:3px_solid_var(--color-ink)] peer-focus-visible:outline-offset-2 peer-focus-visible:shadow-[0_0_0_2px_var(--color-surface)]',
          )}
        >
          <span
            className={cx(
              'absolute top-0.5 size-5 rounded-full',
              checked ? 'left-6 bg-surface' : 'left-0.5 bg-border-strong',
            )}
          />
        </span>
      </span>
    </label>
  );
}

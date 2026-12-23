import { useId } from 'react';
import { cx } from '../../lib/cx';
import Icon from './Icon';

interface UsernameInputProps {
  value: string;
  onChange(value: string): void;
  error?: string;
  label?: string;
  placeholder?: string;
}

export default function UsernameInput({ value, onChange, error, label = 'Username', placeholder }: UsernameInputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-bold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="go"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cx(
          'min-h-14 rounded-lg border-2 border-b-4 bg-surface px-4 text-base text-ink placeholder:text-muted',
          error ? 'border-danger-text' : 'border-border-strong',
        )}
      />
      {error && (
        <p id={errorId} role="alert" className="flex items-start gap-1 text-sm font-bold text-danger-text">
          <Icon name="cross" size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

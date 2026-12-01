import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import Icon from './Icon';

export default function Banner({
  variant,
  children,
  action,
}: {
  variant: 'offline' | 'error';
  children: ReactNode;
  action?: ReactNode;
}) {
  const isError = variant === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cx(
        'flex flex-wrap items-center gap-3 rounded-xl border-2 px-4 py-3 text-base font-bold',
        isError ? 'border-danger-text bg-danger-50 text-danger-text' : 'border-border-strong bg-brand-50 text-ink',
      )}
    >
      {isError && <Icon name="cross" size={20} className="shrink-0" />}
      <span className="min-w-0 flex-1">{children}</span>
      {action}
    </div>
  );
}

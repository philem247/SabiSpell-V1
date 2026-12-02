import type { ButtonHTMLAttributes, Ref } from 'react';
import { cx } from '../../lib/cx';
import Icon, { type IconName } from './Icon';

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  icon: IconName;
  label: string;
  ref?: Ref<HTMLButtonElement>;
}

export default function IconButton({ icon, label, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(
        'inline-grid size-11 place-items-center rounded-full text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:bg-border disabled:text-muted disabled:shadow-none',
        className,
      )}
      {...rest}
    >
      <Icon name={icon} size={24} />
    </button>
  );
}

import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

export default function TextButton({ className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cx('inline-flex min-h-11 items-center px-2 text-base font-bold text-brand-700 underline underline-offset-4 disabled:cursor-not-allowed disabled:text-muted', className)}
      {...rest}
    />
  );
}

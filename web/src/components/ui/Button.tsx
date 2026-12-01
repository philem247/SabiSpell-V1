import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../../lib/cx';
import Icon from './Icon';

type BaseProps = ButtonHTMLAttributes<HTMLButtonElement>;
export type ButtonProps =
  | (BaseProps & { variant?: 'primary' | 'secondary' })
  | (Omit<BaseProps, 'children'> & { variant: 'hint'; price: number });

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2 text-base font-extrabold transition-transform duration-100 active:translate-y-0.5 disabled:cursor-not-allowed disabled:border-border disabled:bg-border disabled:text-muted disabled:shadow-none';

const VARIANT = {
  primary: 'bg-brand-600 text-white shadow-chunky',
  secondary: 'border-2 border-border-strong bg-surface text-brand-700 shadow-[0_4px_0_var(--color-border-strong)]',
  hint: 'border-2 border-gold-600 bg-gold-100 text-text-gold shadow-[0_4px_0_var(--color-gold-600)]',
} as const;

export default function Button(props: ButtonProps) {
  const { variant = 'primary', className, type = 'button', ...rest } = props as BaseProps & {
    variant?: keyof typeof VARIANT;
    price?: number;
  };
  const { price, children, ...domProps } = rest as BaseProps & { price?: number };
  return (
    <button type={type} className={cx(BASE, VARIANT[variant], className)} {...domProps}>
      {variant === 'hint' ? (
        <>
          <Icon name="coin" size={18} />
          {`Hint · ${price} coins`}
        </>
      ) : (
        children
      )}
    </button>
  );
}

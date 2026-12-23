import type { ComponentPropsWithRef } from 'react';
import { cx } from '../../lib/cx';
import { hintPrice } from '../../services/economy';
import Icon from './Icon';

type BaseProps = ComponentPropsWithRef<'button'>;
export type ButtonProps =
  | (BaseProps & { variant?: 'primary' | 'secondary' })
  // Takes the skill level, not a price: the label and buyHint(skill) then share hintPrice.
  | (Omit<BaseProps, 'children'> & { variant: 'hint'; skill: number });

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2 text-base font-extrabold transition-transform duration-100 active:translate-y-0.5 disabled:cursor-not-allowed disabled:border-border disabled:bg-border disabled:text-muted disabled:shadow-none aria-disabled:cursor-not-allowed aria-disabled:border-border aria-disabled:bg-border aria-disabled:text-muted aria-disabled:shadow-none';

const VARIANT = {
  primary: 'bg-brand-600 text-white shadow-chunky',
  secondary: 'border-2 border-border-strong bg-surface text-brand-700 shadow-[0_4px_0_var(--color-border-strong)]',
  hint: 'border-2 border-border bg-surface text-brand-700 shadow-[0_4px_0_var(--color-border)]',
} as const;

export default function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    className,
    type = 'button',
    skill = 0,
    children,
    ...domProps
  } = props as BaseProps & { variant?: keyof typeof VARIANT; skill?: number };
  return (
    <button type={type} className={cx(BASE, VARIANT[variant], className)} {...domProps}>
      {variant === 'hint' ? (
        <>
          <Icon name="coin" size={18} className="text-gold-600" />
          {`Hint · ${hintPrice(skill)} coins`}
        </>
      ) : (
        children
      )}
    </button>
  );
}

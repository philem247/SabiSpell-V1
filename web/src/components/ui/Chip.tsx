import { cx } from '../../lib/cx';
import Icon, { type IconName } from './Icon';

export type ChipVariant = 'coins' | 'xp' | 'streak' | 'energy' | 'skill' | 'streak-risk';

const CHIPS: Record<ChipVariant, { label: string; icon?: IconName; tone: string; iconTone: string }> = {
  coins: { label: 'Coins', icon: 'coin', tone: 'bg-gold-100 text-text-gold', iconTone: 'text-text-gold' },
  xp: { label: 'XP', icon: 'star', tone: 'bg-gold-100 text-text-gold', iconTone: 'text-text-gold' },
  streak: { label: 'Day streak', icon: 'flame', tone: 'bg-streak-50 text-ink', iconTone: 'text-streak' },
  energy: { label: 'Energy', icon: 'bolt', tone: 'bg-brand-50 text-ink', iconTone: 'text-brand-700' },
  skill: { label: 'Skill level', tone: 'bg-brand-50 text-brand-700', iconTone: '' },
  'streak-risk': { label: 'Streak at risk', icon: 'flame', tone: 'bg-danger-50 text-danger-text', iconTone: 'text-danger-text' },
};

export default function Chip({
  variant,
  value,
  className,
}: {
  variant: ChipVariant;
  value: string | number;
  className?: string;
}) {
  const c = CHIPS[variant];
  return (
    <span
      data-testid="chip"
      className={cx('inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold', c.tone, className)}
    >
      {c.icon && <Icon name={c.icon} size={16} className={c.iconTone} />}
      <span className="sr-only">{c.label}: </span>
      {value}
    </span>
  );
}

import { cx } from '../../lib/cx';

const BADGES = {
  'free-starter': { text: 'Free starter', tone: 'bg-success-50 text-success-text' },
  pro: { text: 'Pro', tone: 'bg-gold-100 text-text-gold' },
} as const;

export default function Badge({ kind }: { kind: keyof typeof BADGES }) {
  const b = BADGES[kind];
  return <span className={cx('inline-flex rounded-full px-2.5 py-0.5 text-xs font-extrabold', b.tone)}>{b.text}</span>;
}

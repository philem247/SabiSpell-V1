import { Config } from '../../config';
import { cx } from '../../lib/cx';
import Icon from './Icon';

export default function EnergyPips({ energy, cap = Config.ENERGY_CAP, compact }: { energy: number; cap?: number; compact?: boolean }) {
  const n = Math.max(0, Math.min(cap, Number.isNaN(energy) ? 0 : Math.floor(energy)));
  const size = compact ? 'size-4 min-[360px]:size-5' : 'size-6';
  return (
    <span className={cx('inline-flex items-center', compact ? 'gap-1' : 'gap-2')}>
      <span role="img" aria-label={`Energy ${n} of ${cap}`} className={cx('flex', compact ? 'gap-0.5' : 'gap-1')}>
        {Array.from({ length: cap }, (_, i) =>
          i < n ? (
            <span key={i} data-pip="full" className={cx('grid place-items-center rounded-full bg-gold-400 text-ink', size)}>
              <Icon name="bolt" size={14} />
            </span>
          ) : (
            <span key={i} data-pip="empty" className={cx('rounded-full border-2 border-border-strong bg-transparent', size)} />
          ),
        )}
      </span>
      <span aria-hidden="true" className="text-sm font-bold">
        {n}/{cap}
      </span>
    </span>
  );
}

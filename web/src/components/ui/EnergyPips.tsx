import { Config } from '../../config';
import Icon from './Icon';

export default function EnergyPips({ energy, cap = Config.ENERGY_CAP }: { energy: number; cap?: number }) {
  const n = Math.max(0, Math.min(cap, Number.isNaN(energy) ? 0 : Math.floor(energy)));
  return (
    <span className="inline-flex items-center gap-2">
      <span role="img" aria-label={`Energy ${n} of ${cap}`} className="flex gap-1">
        {Array.from({ length: cap }, (_, i) =>
          i < n ? (
            <span key={i} data-pip="full" className="grid size-6 place-items-center rounded-full bg-gold-400 text-ink">
              <Icon name="bolt" size={14} />
            </span>
          ) : (
            <span key={i} data-pip="empty" className="size-6 rounded-full border-2 border-border-strong bg-transparent" />
          ),
        )}
      </span>
      <span aria-hidden="true" className="text-sm font-bold">
        {n}/{cap}
      </span>
    </span>
  );
}

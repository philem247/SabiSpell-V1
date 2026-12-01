import { getTitleProgress } from '../../services/titles';

const fmt = (n: number) => n.toLocaleString('en-US');

export default function XPBar({ xp }: { xp: number }) {
  const p = getTitleProgress(xp);
  const pct = Math.round(p.fraction * 1000) / 10;
  const text = p.nextTitle ? `${fmt(p.current)} / ${fmt(p.span)} XP to ${p.nextTitle}` : 'Top title reached';
  // Top title has no span: report a complete 1-of-1 bar so valuenow never exceeds valuemax.
  const done = p.nextTitle === null;
  return (
    <div>
      <div
        role="progressbar"
        aria-label="XP progress"
        aria-valuetext={text}
        aria-valuemin={0}
        aria-valuemax={done ? 1 : p.span}
        aria-valuenow={done ? 1 : p.current}
        className="h-3 overflow-hidden rounded-full border border-border-strong bg-surface"
      >
        <div data-testid="xp-fill" className="h-full rounded-full bg-gold-600 transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-sm font-bold text-muted">{text}</p>
    </div>
  );
}

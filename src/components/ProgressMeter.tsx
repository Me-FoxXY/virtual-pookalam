import { useCarpetStore } from "../lib/carpetStore";

export function ProgressMeter() {
  const painted = useCarpetStore((s) => s.painted);
  const total = useCarpetStore((s) => s.total);
  const precision = total > 100 ? 10 : 1;
  const pct = total ? Math.round((painted / total) * 100 * precision) / precision : 0;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-forest-700">Pookkalam progress</h3>
        <span className="text-sm font-bold text-forest-900">{pct}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-forest-950/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-onam-gold via-onam-orange to-mint-500 transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1 text-xs font-semibold text-ink-soft/80">
        {painted} of {total.toLocaleString("en-US")} areas coloured together
      </p>
    </div>
  );
}

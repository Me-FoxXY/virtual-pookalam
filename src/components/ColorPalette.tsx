import { PALETTE, PALETTE_ORDER, type PaletteColor } from "../lib/palette";

interface Props {
  selected: PaletteColor;
  onSelect: (c: PaletteColor) => void;
  variant?: "grid" | "horizontal";
}

export function ColorPalette({ selected, onSelect, variant = "grid" }: Props) {
  if (variant === "horizontal") {
    return (
      <div className="w-full overflow-x-auto scroll-slim py-1">
        <div className="flex items-center gap-2 min-w-max px-1">
          {PALETTE_ORDER.map((c) => {
            const p = PALETTE[c];
            const active = c === selected;
            return (
              <button
                key={c}
                title={p.flower}
                aria-label={p.flower}
                aria-pressed={active}
                onClick={() => onSelect(c)}
                className={`group relative flex items-center gap-2 rounded-full px-3 py-1.5 border transition-all cursor-pointer select-none active:scale-95 ${
                  active
                    ? "bg-forest-950 text-white border-forest-900 ring-2 ring-emerald-400 shadow-md scale-105"
                    : "bg-white/80 text-forest-950 border-forest-950/15 hover:bg-white hover:border-forest-400"
                }`}
              >
                <span
                  className="size-4 shrink-0 rounded-full ring-1 ring-black/20 shadow-inner"
                  style={{ backgroundColor: p.hex }}
                />
                <span className="text-xs font-bold whitespace-nowrap">{p.flower}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700">Your flower</h3>
      <div className="grid grid-cols-5 gap-2">
        {PALETTE_ORDER.map((c) => {
          const p = PALETTE[c];
          const active = c === selected;
          return (
            <button
              key={c}
              title={p.flower}
              aria-label={p.flower}
              aria-pressed={active}
              onClick={() => onSelect(c)}
              className={`group relative aspect-square rounded-xl border transition-all cursor-pointer active:scale-95 ${
                active
                  ? "scale-105 border-forest-900 ring-2 ring-forest-500 shadow-sm"
                  : "border-forest-950/10 hover:scale-105 hover:border-forest-300"
              }`}
              style={{ backgroundColor: p.hex }}
            >
              {active && <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-black/10" />}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-sm font-semibold text-forest-900">
        <span
          className="mr-2 inline-block size-3 rounded-full align-middle ring-1 ring-forest-950/10"
          style={{ backgroundColor: PALETTE[selected].hex }}
        />
        {PALETTE[selected].flower}
      </p>
    </div>
  );
}

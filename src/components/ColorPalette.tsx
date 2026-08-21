import { PALETTE, PALETTE_ORDER, type PaletteColor } from "../lib/palette";

interface Props {
  selected: PaletteColor;
  onSelect: (c: PaletteColor) => void;
}

export function ColorPalette({ selected, onSelect }: Props) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700">
        Your flower
      </h3>
      <div className="grid grid-cols-5 gap-2">
        {PALETTE_ORDER.map((c) => {
          const p = PALETTE[c];
          const active = c === selected;
          return (
            <button
              key={c}
              title={p.flower}
              onClick={() => onSelect(c)}
              className={`group relative aspect-square rounded-xl border transition-all cursor-pointer ${
                active
                  ? "scale-105 border-forest-900 ring-2 ring-forest-500 shadow-sm"
                  : "border-forest-950/10 hover:scale-105 hover:border-forest-300"
              }`}
              style={{ backgroundColor: p.hex }}
            >
              {active && (
                <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-black/10" />
              )}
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

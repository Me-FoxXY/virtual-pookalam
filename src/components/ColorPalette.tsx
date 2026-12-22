import { Check } from "lucide-react";
import { swatchStyle } from "../lib/flowerImages";
import { PALETTE, PALETTE_ORDER, type PaletteColor } from "../lib/palette";

interface Props {
  selected: PaletteColor;
  onSelect: (c: PaletteColor) => void;
  compact?: boolean;
}

export function ColorPalette({ selected, onSelect, compact }: Props) {
  return (
    <div>
      {!compact && (
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700">Your flower</h3>
      )}
      <div
        role="group"
        aria-label="Choose a flower"
        className={compact ? "compact-colours" : "grid grid-cols-5 gap-2"}
      >
        {PALETTE_ORDER.map((c) => {
          const p = PALETTE[c];
          const active = c === selected;
          return (
            <button
              key={c}
              aria-label={p.flower}
              aria-pressed={active}
              onClick={() => onSelect(c)}
              className="flex items-center justify-center rounded-full cursor-pointer active:scale-95"
            >
              <span
                className={`flex items-center justify-center aspect-square rounded-full border border-black/15 transition-transform ${compact ? "size-8" : "w-full"} ${active ? "ring-2 ring-offset-2 ring-forest-800" : "hover:scale-105"}`}
                style={{ backgroundColor: p.hex, ...swatchStyle(c) }}
              >
                {active && (
                  <Check
                    aria-hidden
                    className="size-5 rounded-full p-0.5 text-white bg-forest-950/75"
                    strokeWidth={3}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
      {!compact && <p className="mt-3 text-sm font-semibold text-forest-900">{PALETTE[selected].flower}</p>}
    </div>
  );
}

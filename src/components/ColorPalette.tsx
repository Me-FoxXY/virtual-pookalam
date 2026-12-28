import { Check, Flower2 } from "lucide-react";
import { swatchStyle } from "../lib/flowerImages";
import { PALETTE, PALETTE_ORDER, type PaletteColor } from "../lib/palette";

interface Props {
  selected: PaletteColor | null;
  onSelect: (c: PaletteColor | null) => void;
  progress?: string;
}

export function ColorPalette({ selected, onSelect, progress }: Props) {
  const compact = !!progress;
  return (
    <div>
      <div className="brush-controls">
        <button
          type="button"
          className="match-design"
          aria-pressed={selected === null}
          onClick={() => onSelect(null)}
        >
          <Flower2 size={16} /> Match design
        </button>
        <span aria-live="polite">
          {selected ? PALETTE[selected].flower : "Tap to fill"}
          {progress && <small>{progress}</small>}
        </span>
      </div>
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
              title={p.flower}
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
    </div>
  );
}

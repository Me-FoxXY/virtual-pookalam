import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { PALETTE, PALETTE_ORDER } from "../lib/palette";

/** Collapsible colour key so members know which flower each colour represents. */
export function FlowerLegend() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wider text-forest-700 cursor-pointer"
      >
        Flower colour key
        <ChevronDown className={`size-3.5 text-forest-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-forest-100/50 pt-2.5">
          {PALETTE_ORDER.map((c) => (
            <li key={c} className="flex items-center gap-2 text-xs text-ink-soft">
              <span className="size-3 shrink-0 rounded-full ring-1 ring-forest-950/10" style={{ backgroundColor: PALETTE[c].hex }} />
              <span className="truncate">{PALETTE[c].flower}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

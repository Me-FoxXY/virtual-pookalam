import { PALETTE } from "../lib/palette";
import type { Section } from "../lib/types";
import { useCarpetStore } from "../lib/carpetStore";

interface Props {
  section: Section | null;
}

/** Shows the hinted flower for the hovered section (colour-by-number guide). */
export function SectionHint({ section }: Props) {
  const cell = useCarpetStore((s) => (section ? s.cells.get(section.id) : undefined));

  if (!section) {
    return (
      <div className="rounded-xl border border-dashed border-forest-200/60 px-3.5 py-3 text-sm text-ink-soft/70">
        Tap an area to match the design, or pick a flower to use your own colour.
      </div>
    );
  }

  const hint = PALETTE[section.correctColor];
  const painted = cell ? PALETTE[cell.color] : null;

  return (
    <div className="rounded-xl border border-forest-100 bg-forest-50/40 px-3.5 py-3 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold text-forest-600">
        <span className="rounded bg-forest-100 px-1.5 py-0.5 font-mono text-[10px] text-forest-800">
          {section.code}
        </span>
        <span>suggested flower</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span
          className="size-4 rounded-full ring-1 ring-forest-950/10"
          style={{ backgroundColor: hint.hex }}
        />
        <span className="text-sm font-bold text-forest-900">{hint.flower}</span>
      </div>
      {painted && (
        <div className="mt-2 flex items-center gap-2 text-xs text-ink-soft border-t border-forest-100/50 pt-2">
          <span
            className="size-3 rounded-full ring-1 ring-forest-950/10"
            style={{ backgroundColor: painted.hex }}
          />
          <span>
            painted by{" "}
            <span className="font-semibold text-forest-900">{cell?.filledByName ?? "someone"}</span>
          </span>
        </div>
      )}
    </div>
  );
}

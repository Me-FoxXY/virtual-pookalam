import type { ViewPreset } from "../three/boardCamera";

const OPTIONS: { key: ViewPreset; label: string }[] = [
  { key: "top", label: "Top" },
  { key: "tilted", label: "3D" },
  { key: "angled", label: "Angled" },
];

interface Props {
  view: ViewPreset;
  onChange: (v: ViewPreset) => void;
}

export function ViewPresets({ view, onChange }: Props) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-700">View</h3>
      <div className="flex gap-1 rounded-xl border border-forest-100 bg-forest-50/40 p-1">
        {OPTIONS.map((o) => (
          <button
            key={o.key}
            aria-pressed={view === o.key}
            onClick={() => onChange(o.key)}
            className={`flex-1 rounded-lg px-2 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
              view === o.key
                ? "bg-forest-grad text-white shadow-soft"
                : "text-ink-soft hover:bg-forest-100/50 hover:text-forest-900"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs font-semibold text-ink-soft/70">
        Scroll to zoom · choose Move or Rotate to drag
      </p>
    </div>
  );
}

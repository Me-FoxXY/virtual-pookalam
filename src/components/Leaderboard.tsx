import { Trophy } from "lucide-react";
import { useLeaderboard } from "../hooks/useLeaderboard";

interface Props {
  meId: string | null;
}

export function Leaderboard({ meId }: Props) {
  const rows = useLeaderboard();

  return (
    <div>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest-700">
        <Trophy className="size-3.5 text-onam-gold" /> Top contributors
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-soft">No petals yet — be the first! 🌸</p>
      ) : (
        <ol className="space-y-1">
          {rows.slice(0, 8).map((r, i) => {
            const me = r.filled_by === meId;
            return (
              <li
                key={r.filled_by}
                className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-sm ${
                  me ? "bg-mint-100/70 border border-mint-200/50 text-forest-950 font-medium" : "text-ink-soft"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className="w-5 text-center text-xs font-semibold text-forest-500">{i + 1}</span>
                  <span className="truncate">{r.filled_by_name}</span>
                  {me && <span className="text-[10px] uppercase font-bold text-mint-700">(you)</span>}
                </span>
                <span className="font-semibold tabular-nums text-forest-900">{r.sections}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

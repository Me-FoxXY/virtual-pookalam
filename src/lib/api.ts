import type { PaletteColor } from "./palette";

export interface CellRecord {
  section_id: string;
  color: PaletteColor;
  version: number;
  filled_by_name: string | null;
}

export interface LeaderRow {
  filled_by: string;
  filled_by_name: string;
  sections: number;
}

/** GET the full painted snapshot. Returns [] on any failure (graceful degrade). */
export async function fetchCarpet(): Promise<CellRecord[]> {
  try {
    const r = await fetch("/api/carpet", { headers: { Accept: "application/json" } });
    if (!r.ok) return [];
    return (await r.json()) as CellRecord[];
  } catch {
    return [];
  }
}

export async function fetchLeaderboard(): Promise<LeaderRow[]> {
  try {
    const r = await fetch("/api/leaderboard");
    if (!r.ok) return [];
    return (await r.json()) as LeaderRow[];
  } catch {
    return [];
  }
}

export interface PaintResponse {
  ok: boolean;
  status: number;
  row?: { color: PaletteColor; version: number; filled_by_name: string | null };
  error?: string;
}

export async function paintSection(sectionId: string, color: PaletteColor): Promise<PaintResponse> {
  try {
    const r = await fetch("/api/paint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId, color }),
    });
    if (r.ok) return { ok: true, status: r.status, row: await r.json() };
    const body = (await r.json().catch(() => ({}))) as { error?: string };
    return { ok: false, status: r.status, error: body.error };
  } catch {
    return { ok: false, status: 0, error: "network" };
  }
}

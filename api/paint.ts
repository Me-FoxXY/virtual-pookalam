import { prisma } from "./_lib/prisma.js";
import { getUser } from "./_lib/auth.js";
import { readBody, json, type Req, type Res } from "./_lib/http.js";
import { PALETTE_COLORS, type PaletteColor } from "../src/lib/palette.js";
import { notifyCompletion } from "./_lib/discord.js";
import { SECTIONS } from "../src/generated/pookkalam.geometry.js";

// Validate against the generated design — no DB round-trip needed.
const VALID_IDS = new Set(SECTIONS.map((s) => s.id));
const VALID_COLORS = new Set<string>(PALETTE_COLORS);

/**
 * POST /api/paint { sectionId, color } — the single validated write path.
 * Requires a session, validates section + colour, rate-limits, then upserts
 * (last-write-wins with a monotonic version bump).
 */
export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== "POST") {
    json(res, 405, { error: "method not allowed" });
    return;
  }
  const user = await getUser(req);
  if (!user) {
    json(res, 401, { error: "auth required" });
    return;
  }

  const body = await readBody(req);
  const sectionId = String(body.sectionId ?? "");
  const color = String(body.color ?? "");
  if (!VALID_IDS.has(sectionId)) {
    json(res, 400, { error: "unknown section" });
    return;
  }
  if (!VALID_COLORS.has(color)) {
    json(res, 400, { error: "bad color" });
    return;
  }

  try {
    const recent = await prisma.cell.count({
      where: { filledBy: user.id, filledAt: { gt: new Date(Date.now() - 10_000) } },
    });
    if (recent > 15) {
      json(res, 429, { error: "slow down" });
      return;
    }

    const cellExists = await prisma.cell.findUnique({
      where: { sectionId },
    });
    const isLastCell = !cellExists && (await prisma.cell.count()) === SECTIONS.length - 1;

    const row = await prisma.cell.upsert({
      where: { sectionId },
      create: { sectionId, color: color as PaletteColor, filledBy: user.id, filledByName: user.name },
      update: {
        color: color as PaletteColor,
        filledBy: user.id,
        filledByName: user.name,
        filledAt: new Date(),
        version: { increment: 1 },
      },
    });

    await prisma.profile
      .update({ where: { id: user.id }, data: { paintCount: { increment: 1 }, lastActionAt: new Date() } })
      .catch(() => undefined);

    if (isLastCell) {
      notifyCompletion().catch((e) => console.error("Discord notify failed:", e));
    }

    json(res, 200, { color: row.color, version: row.version, filled_by_name: row.filledByName });
  } catch {
    json(res, 500, { error: "server error" });
  }
}

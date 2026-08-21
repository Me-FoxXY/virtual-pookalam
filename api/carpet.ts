import { prisma } from "./_lib/prisma.js";
import { json, type Req, type Res } from "./_lib/http.js";

/** GET /api/carpet — full painted snapshot (polled by every client). */
export default async function handler(_req: Req, res: Res): Promise<void> {
  try {
    const cells = await prisma.cell.findMany({
      select: { sectionId: true, color: true, version: true, filledByName: true },
    });
    json(
      res,
      200,
      cells.map((c) => ({
        section_id: c.sectionId,
        color: c.color,
        version: c.version,
        filled_by_name: c.filledByName,
      })),
    );
  } catch {
    // Degrade gracefully — the client keeps its current state.
    json(res, 200, []);
  }
}

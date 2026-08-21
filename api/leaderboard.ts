import { prisma } from "./_lib/prisma.js";
import { json, type Req, type Res } from "./_lib/http.js";

/** GET /api/leaderboard — top contributors by petals painted. */
export default async function handler(_req: Req, res: Res): Promise<void> {
  try {
    const rows = await prisma.cell.groupBy({
      by: ["filledBy", "filledByName"],
      _count: { sectionId: true },
      orderBy: { _count: { sectionId: "desc" } },
      take: 50,
    });
    json(
      res,
      200,
      rows.map((r) => ({
        filled_by: r.filledBy,
        filled_by_name: r.filledByName,
        sections: r._count.sectionId,
      })),
    );
  } catch {
    json(res, 200, []);
  }
}

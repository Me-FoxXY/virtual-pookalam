import { createHash } from "node:crypto";
import { type Req, type Res, Problem, json, readBody } from "./_lib/http.js";
import { createCode, guestName, issueSession, remember, sessionDigest } from "./_lib/guest.js";
import { prisma } from "./_lib/prisma.js";
import { designs, getDesign } from "../src/lib/designs.js";
import { PALETTE_COLORS, type PaletteColor } from "../src/lib/palette.js";
import type { Snapshot } from "../src/lib/room.js";

function validCode(input: unknown) {
  const code = String(input ?? "")
    .trim()
    .toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) throw new Problem(400, "Check the six-character room code.");
  return code;
}

async function limitEntry(req: Req) {
  const ip = process.env.VERCEL ? req.headers["x-vercel-forwarded-for"] : req.socket.remoteAddress;
  const minute = Math.floor(Date.now() / 60000);
  const key = createHash("sha256")
    .update(String(ip) + ":" + minute)
    .digest("hex");
  const bucket = await prisma.entryLimit.upsert({
    where: { key },
    create: { key, expires: new Date((minute + 1) * 60000) },
    update: { attempts: { increment: 1 } },
  });
  if (bucket.attempts === 1) await prisma.entryLimit.deleteMany({ where: { expires: { lt: new Date() } } });
  if (bucket.attempts > 30) throw new Problem(429, "Too many attempts. Try again in a minute.");
}

async function snapshot(req: Req, code: string, since: number): Promise<Snapshot | { unchanged: true }> {
  const digest = sessionDigest(req, code);
  if (!digest) throw new Problem(401, "Join this room to start painting.");
  // Revalidate the requesting guest even when the client already has this revision.
  if (Number.isInteger(since) && since >= 0 && since <= 2147483647) {
    const current = await prisma.room.findFirst({
      where: {
        code,
        revision: since,
        closed: false,
        members: { some: { digest, active: true, removed: false } },
      },
      select: { revision: true },
    });
    if (current) return { unchanged: true };
  }
  const [room] = await prisma.$transaction(
    [
      prisma.room.findFirst({
        where: { code, members: { some: { digest, active: true, removed: false } } },
        select: {
          code: true,
          designId: true,
          locked: true,
          closed: true,
          generation: true,
          revision: true,
          members: {
            select: { id: true, name: true, host: true, active: true, digest: true },
            orderBy: { id: "asc" },
          },
          cells: { select: { sectionId: true, color: true, filledBy: true, version: true } },
        },
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  if (!room) throw new Problem(401, "Your session ended. Join again to continue.");
  if (room.closed) throw new Problem(410, "The host has closed this room.");
  const me = room.members.find((m) => m.digest === digest && m.active);
  if (!me) throw new Problem(401, "Your session ended.");
  return {
    code,
    designId: room.designId,
    locked: room.locked,
    generation: room.generation,
    revision: room.revision,
    me: me.id,
    members: room.members.map(({ id, name, active, host }) => ({ id, name, active, host })),
    cells: room.cells,
  };
}

async function create(name: string, designId: string) {
  if (!designs.some((d) => d.id === designId)) throw new Problem(400, "Choose a design.");
  const { secret, digest } = issueSession();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = createCode();
    try {
      await prisma.room.create({
        data: {
          code,
          designId,
          members: { create: { name, nameKey: name.toLowerCase(), digest, host: true } },
        },
      });
      return { code, secret };
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e;
    }
  }
  throw new Problem(503, "Could not assign a code. Please retry.");
}

const areaIds = new Map<string, Set<string>>();
function hasSection(designId: string, sectionId: string) {
  if (!areaIds.has(designId)) {
    const design = getDesign(designId);
    if (!design) return false;
    areaIds.set(designId, new Set(design.sections.map((s) => s.id)));
  }
  return areaIds.get(designId)!.has(sectionId);
}

async function change(req: Req, code: string, body: Record<string, unknown>, name: string) {
  const digest = sessionDigest(req, code);
  const action = body.action;
  if (!digest && action !== "join") throw new Problem(401, "Join first.");
  return prisma.$transaction(async (tx) => {
    // Serialize writes to a single room, including joins, resets and removals.
    const found = await tx.$queryRaw`SELECT "code" FROM "Room" WHERE "code" = ${code} FOR UPDATE`;
    if (!Array.isArray(found) || !found.length) throw new Problem(404, "Room not found. Check the code.");
    const room = await tx.room.findUniqueOrThrow({ where: { code } });
    if (room.closed) throw new Problem(410, "This room has closed.");
    const me = digest ? await tx.participant.findFirst({ where: { roomCode: code, digest } }) : null;
    if (me?.removed) throw new Problem(403, "You were removed from this room.");
    let secret: string | undefined;
    const update = {
      revision: { increment: 1 },
      locked: room.locked,
      closed: false,
      generation: room.generation,
    };
    if (action === "join") {
      if (room.locked && !me?.host && !me?.active) throw new Problem(403, "This room is locked.");
      if (me) {
        await tx.participant.update({ where: { id: me.id }, data: { active: true } });
      } else {
        const nameKey = name.toLowerCase();
        if (await tx.participant.findFirst({ where: { roomCode: code, nameKey } }))
          throw new Problem(409, "That name is taken in this room.");
        const session = issueSession();
        secret = session.secret;
        await tx.participant.create({ data: { roomCode: code, name, nameKey, digest: session.digest } });
      }
    } else {
      if (!me?.active) throw new Problem(401, "Join first.");
      if (action === "leave") {
        await tx.participant.update({ where: { id: me.id }, data: { active: false } });
      } else if (action === "paint") {
        if (body.generation !== room.generation)
          throw new Problem(409, "The host reset the design. Please try again.");
        const sectionId = String(body.sectionId);
        const color = body.color as PaletteColor;
        if (!PALETTE_COLORS.includes(color) || !hasSection(room.designId, sectionId))
          throw new Problem(400, "Unknown petal or colour.");
        // Compare under the room lock so simultaneous taps cannot silently
        // replace another player's flowers. Older clients omit expectedVersion.
        if (body.expectedVersion !== undefined) {
          const cell = await tx.roomCell.findUnique({
            where: { roomCode_sectionId: { roomCode: code, sectionId } },
            select: { version: true },
          });
          if (body.expectedVersion !== (cell?.version ?? 0))
            throw new Problem(409, "This area just changed. Tap again to repaint.");
        }
        if (me.lastPaint && Date.now() - me.lastPaint.getTime() < 200)
          throw new Problem(429, "Please slow down.");
        await tx.participant.update({ where: { id: me.id }, data: { lastPaint: new Date() } });
        await tx.roomCell.upsert({
          where: { roomCode_sectionId: { roomCode: code, sectionId } },
          create: { roomCode: code, sectionId, color, filledBy: me.id },
          update: { color, filledBy: me.id, version: { increment: 1 } },
        });
      } else {
        if (!me.host) throw new Problem(403, "Only the host can do that.");
        switch (action) {
          case "lock":
          case "unlock":
            update.locked = action === "lock";
            break;
          case "reset":
            await tx.roomCell.deleteMany({ where: { roomCode: code } });
            update.generation++;
            break;
          case "close":
            update.closed = true;
            break;
          case "remove": {
            const result = await tx.participant.updateMany({
              where: { roomCode: code, id: String(body.memberId), host: false, active: true },
              data: { active: false, removed: true },
            });
            if (!result.count) throw new Problem(404, "Participant not found.");
            break;
          }
          default:
            throw new Problem(400, "Unknown action.");
        }
      }
    }
    await tx.room.update({ where: { code }, data: update });
    return secret;
  });
}

export default async function handler(req: Req, res: Res) {
  try {
    if (req.method === "GET") {
      const params = new URL(req.url ?? "/", "http://local").searchParams;
      const code = validCode(params.get("code"));
      return json(res, 200, await snapshot(req, code, Number(params.get("since") ?? -1)));
    }
    if (req.method !== "POST") throw new Problem(405, "Method not allowed.");
    const body = await readBody(req);
    const name = guestName(body.name);
    if (body.action === "create" || body.action === "join") {
      await limitEntry(req);
      if (!name) throw new Problem(400, "Enter a name up to 32 characters.");
    }
    if (body.action === "create") {
      const { code, secret } = await create(name, String(body.designId));
      remember(res, code, secret);
      return json(res, 201, { code });
    }
    const code = validCode(body.code);
    const secret = await change(req, code, body, name);
    if (secret) remember(res, code, secret);
    return json(res, 200, { code });
  } catch (e) {
    if (e instanceof Problem) return json(res, e.status, { error: e.message });
    console.error("Room request failed", (e as { code?: string }).code);
    json(res, 503, { error: "Room service unavailable. Please try again." });
  }
}

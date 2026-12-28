import assert from "node:assert/strict";
import type { Snapshot } from "../src/lib/room";
import { designs } from "../src/lib/designs.js";

const url = "http://127.0.0.1:5189/api/room";
function browser() {
  const cookies = new Map<string, string>();
  return async (code: string, action = "", data: Record<string, unknown> = {}, expected = 200) => {
    const response = await fetch(
      url + "?code=" + code + (data.since === undefined ? "" : "&since=" + data.since),
      {
        method: action ? "POST" : "GET",
        headers: { "Content-Type": "application/json", cookie: cookies.get(code) ?? "" },
        body: action ? JSON.stringify({ action, code, ...data }) : undefined,
      },
    );
    const result = await response.json();
    assert.equal(response.status, expected, action + " " + JSON.stringify(result));
    const cookie = response.headers.get("set-cookie");
    if (cookie) cookies.set(result.code, cookie.split(";")[0]);
    assert(!("members" in result) || !JSON.stringify(result.members).includes("digest"));
    return result as Snapshot;
  };
}
for (const d of designs) {
  assert.equal(new Set(d.sections.map((s) => s.id)).size, d.sections.length);
  assert(d.sections.every((s) => s.shape.length >= 3 && s.shape.flat().every(Number.isFinite)));
}
const host = browser(),
  guest = browser(),
  outsider = browser();
const create = { designId: "lotus-v2", name: "Tester" };
const { code: a } = await host("", "create", create, 201);
const { code: b } = await host("", "create", create, 201);
assert.match(a, /^[A-HJ-NP-Z2-9]{6}$/);
assert.notEqual(a, b);
await guest(a, "", {}, 401);
await guest(a, "join", { name: "tester" }, 409);
await guest(a, "join", { name: "Guest" });
const detailed = designs.find((d) => d.id === "lotus-garland")!;
const { code: c } = await host("", "create", { ...create, designId: detailed.id }, 201);
await guest(c, "join", { name: "Guest" });
const borderPaint = {
  sectionId: detailed.sections[detailed.sections.length - 1].id,
  color: "yellow",
  generation: 0,
};
await guest(c, "paint", borderPaint);
const painted = await host(c);
assert.equal(painted.designId, detailed.id);
assert.equal(painted.cells[0].sectionId, borderPaint.sectionId);
await guest(a, "paint", borderPaint, 400);
await host(c, "close");
const largest = designs.find((d) => d.id === "festival-sun")!;
const { code: festival } = await host("", "create", { designId: largest.id, name: "Host" }, 201);
const guests = Array.from({ length: 6 }, () => browser());
await Promise.all(guests.map((g, i) => g(festival, "join", { name: "Friend " + i })));
const before = await host(festival);
assert.deepEqual(await host(festival, "", { since: before.revision }), { unchanged: true });
await outsider(festival, "", { since: before.revision }, 401);
await Promise.all(
  guests.map((g, i) =>
    g(festival, "paint", {
      expectedVersion: 0,
      generation: 0,
      sectionId: largest.sections[largest.sections.length - 1 - i].id,
      color: "white",
    }),
  ),
);
const after = await host(festival, "", { since: before.revision });
assert.equal(after.cells.length, guests.length);
assert.equal(new Set(after.cells.map((cell) => cell.filledBy)).size, guests.length);
const replace = { generation: 0, sectionId: after.cells[0].sectionId, color: "red" };
await host(festival, "paint", { ...replace, expectedVersion: 0 }, 409);
await host(festival, "paint", { ...replace, expectedVersion: 1 });
await guests[0](festival, "paint", { ...replace, color: "pink", expectedVersion: 1 }, 409);
const repainted = await guests[0](festival);
assert.equal(repainted.cells.length, guests.length);
assert.equal(repainted.cells.find((c) => c.sectionId === after.cells[0].sectionId)?.color, "red");
await host(festival, "reset");
assert.equal((await guests[1](festival, "", { since: repainted.revision })).cells.length, 0);
await host(festival, "close");
console.log("Passed festival room, concurrent guests, revision polling and repaint.");
const paint = { sectionId: "lotus-v2-1", color: "red", generation: 0 };
await guest(b, "paint", paint, 401);
await guest(a, "paint", { ...paint, sectionId: "royal-v2-1" }, 400);
await guest(a, "paint", { ...paint, color: "blue" }, 400);
await guest(a, "reset", {}, 403);
await guest(a, "close", {}, 403);
await Promise.all([guest(a, "paint", paint), host(a, "paint", { ...paint, color: "orange" })]);
const board = await guest(a);
assert.equal(board.cells.length, 1);
assert.equal(board.cells[0].version, 2);
assert.equal((await host(b)).cells.length, 0);
assert.equal((await host(a)).members.length, 2);
await host(a, "lock");
await outsider(a, "join", { name: "Other" }, 403);
await host(a, "reset");
assert.equal((await guest(a)).cells.length, 0);
await guest(a, "paint", paint, 409);
await host(a, "remove", { memberId: board.me });
await guest(a, "", {}, 401);
await host(a, "unlock");
await guest(a, "join", { name: "Guest" }, 403);
await host(a, "leave");
await host(a, "", {}, 401);
await host(a, "join", { name: "Tester" });
assert((await host(a)).members.find((m) => m.host)?.active);
await host(a, "close");
await outsider(a, "join", { name: "New" }, 410);
await host(a, "", {}, 410);
await host(b, "close");
console.log(
  "Passed: design IDs, sessions, concurrent painting, room isolation, host permissions, reset and close.",
);

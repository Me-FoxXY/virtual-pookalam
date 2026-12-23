import assert from "node:assert/strict";
import { designs, patterns } from "../src/lib/designs.js";
import { buildTileGeometry } from "../src/three/tileGeometry.js";
type Loop = [number, number][];
function area(loop: Loop) {
  return (
    Math.abs(
      loop.reduce((acc, [x, y], i) => {
        const [a, b] = loop[(i + 1) % loop.length];
        return acc + x * b - y * a;
      }, 0),
    ) / 2
  );
}
for (const { classic, detailed } of patterns) {
  assert(detailed.sections.length >= 150 && detailed.sections.length > classic.sections.length * 3);
  assert.notEqual(classic.id, detailed.id);
}
// Any cutout outside its parent, crossed boundary or overlapping inlay
// leaves the top triangles with a different area from the intended region.
for (const design of designs) {
  let sum = 0;
  let petals = 0;
  for (const section of design.sections) {
    const target = area(section.shape) - (section.holes ?? []).reduce((a, l) => a + area(l), 0);
    const geo = buildTileGeometry(section);
    const vertices = geo.getAttribute("position");
    const faces = geo.groups[0];
    const indices = geo.getIndex()!;
    const normals = geo.getAttribute("normal");
    petals += geo.groups[2].count / 18;
    for (let i = 0; i < vertices.count; i++) {
      assert.ok(Number.isFinite(vertices.getZ(i)) && Number.isFinite(normals.getZ(i)));
    }
    let actual = 0;
    for (let i = 0; i < faces.count; i += 3) {
      actual += area(
        [i, i + 1, i + 2].map((k) => {
          const n = indices.getX(k);
          return [vertices.getX(n), vertices.getY(n)];
        }),
      );
    }
    geo.dispose();
    sum += target;
    if (Math.abs(target - actual) > target * 0.0002 || target < 100 || !Number.isFinite(actual)) {
      console.error(section.id, section.correctColor, Math.round(target), Math.round(actual));
      process.exitCode = 1;
    }
  }
  assert(Math.abs(sum - Math.PI * 500 ** 2) < 250);
  assert(petals > 4500 && petals < 5500);
  console.log(design.id, design.sections.length, "areas,", petals, "loose petals");
}

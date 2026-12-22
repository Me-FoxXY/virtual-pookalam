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
  for (const section of design.sections) {
    const target = area(section.shape) - (section.holes ?? []).reduce((a, l) => a + area(l), 0);
    const geo = buildTileGeometry(section);
    const vertices = geo.getAttribute("position");
    const faces = geo.groups[0];
    let actual = 0;
    for (let i = 0; i < faces.count; i += 3) {
      if (vertices.getZ(i) <= 0) continue;
      actual += area([i, i + 1, i + 2].map((k) => [vertices.getX(k), vertices.getY(k)]));
    }
    geo.dispose();
    sum += target;
    if (Math.abs(target - actual) > target * 0.0002 || target < 100 || !Number.isFinite(actual)) {
      console.error(section.id, section.correctColor, Math.round(target), Math.round(actual));
      process.exitCode = 1;
    }
  }
  assert(Math.abs(sum - Math.PI * 500 ** 2) < 250);
  console.log(design.id, design.sections.length);
}

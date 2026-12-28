import * as THREE from "three";
import { buildBoard, surfaces } from "../src/three/boardGeometry.js";
import { festivals } from "../src/lib/festivals.js";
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

// Sample an interior triangle from each bed. The ray must identify the same
// section after a material change rearranges the index buffer.
for (const design of festivals) {
  const start = performance.now();
  const board = buildBoard(design.sections);
  const materials = surfaces.map(() => new THREE.MeshBasicMaterial());
  const mesh = new THREE.Mesh(board.geometry, materials);
  mesh.raycast = board.raycast;
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1));
  const { geometry, tiles } = board;
  const positions = geometry.getAttribute("position");
  const index = geometry.getIndex()!;
  const samples = tiles.map((tile) => {
    let best = 0,
      point = new THREE.Vector3();
    for (let i = 0; i < tile.solid; i += 3) {
      const triangle = [0, 1, 2].map((d) =>
        new THREE.Vector3().fromBufferAttribute(positions, index.getX(tile.start + i + d)),
      );
      const value = area(triangle.map((p) => [p.x, p.y]));
      if (value > best) {
        best = value;
        point = triangle[0].add(triangle[1]).add(triangle[2]).divideScalar(3);
        point.z = 100;
      }
    }
    assert(best > 0);
    return point;
  });
  const buildTime = performance.now() - start;
  function pick(i: number) {
    ray.ray.origin.copy(samples[i]);
    const hit = ray.intersectObject(mesh, false)[0];
    assert.equal(hit?.instanceId, i, tiles[i].section.id);
  }
  assert(tiles.length > 500);
  assert(geometry.groups.length <= 4);
  tiles.forEach((_, i) => pick(i));
  tiles[0].surface = tiles[0].surface === "leaves" ? "rose" : "leaves";
  board.regroup();
  const original = positions.array.slice();
  const red = new THREE.Color("red");
  const fill = board.startFill(0, samples[0], new THREE.Color("blue"), red);
  const colours = geometry.getAttribute("color");
  fill(0);
  assert.equal(colours.getX(0), 0);
  fill(0.48);
  assert(
    positions.array.some((z, i) => z > original[i]),
    "loose petals must lift",
  );
  assert.deepEqual(positions.array.slice(tiles[1].first * 3), original.slice(tiles[1].first * 3));
  pick(0);
  fill(1);
  assert.deepEqual(positions.array, original, "all petals should settle back into place");
  const painted = colours.array.slice();
  board.tint(0, red);
  assert.deepEqual(colours.array, painted, "the animated fill must end in the actual paint colour");
  pick(0);
  pick(tiles.length - 1);
  // Compare angled views against Three's exhaustive raycast on the same
  // solid faces, using a scaled and rotated mesh just like the room.
  const reference = new THREE.Mesh(geometry, materials);
  const savedGroups = geometry.groups;
  const solids = tiles.map((tile, i) => ({
    start: tile.start,
    count: tile.solid,
    materialIndex: i % materials.length,
  }));
  mesh.rotation.x = reference.rotation.x = -Math.PI / 2;
  mesh.scale.setScalar(0.018);
  reference.scale.copy(mesh.scale);
  mesh.updateMatrixWorld();
  reference.updateMatrixWorld();
  ray.ray.origin.set(0, 13, 12);
  geometry.groups = solids;
  for (let i = 0; i < 16; i++) {
    ray.ray.direction.set(((i % 4) - 1.5) * 3, -12.5, (Math.floor(i / 4) - 1.5) * 3 - 12).normalize();
    const expected = ray.intersectObject(reference, false)[0];
    const actual = ray.intersectObject(mesh, false)[0];
    assert(expected && actual);
    assert(actual.point.distanceTo(expected.point) < 1e-5, design.name + " angled selection");
    const face = expected.faceIndex! * 3;
    assert.equal(
      actual.instanceId,
      tiles.findIndex((t) => face >= t.start && face < t.start + t.solid),
    );
  }
  geometry.groups = savedGroups;
  console.log(
    design.name,
    tiles.length,
    "hits passed,",
    geometry.groups.length,
    "material groups,",
    Math.round(buildTime),
    "ms build and sampling",
  );
  geometry.dispose();
  materials.forEach((m) => m.dispose());
}

import * as THREE from "three";
import type { Section } from "../lib/types";

type Point = [number, number];

// A fan is safe only if the centre can see every edge. Keep the triangulated
// outline for swept petals, concave borders and sections with inlays.
function canDome(section: Section) {
  if (section.holes?.length) return false;
  const [cx, cy] = section.centroid;
  let sign = 0;
  for (let i = 0; i < section.shape.length; i++) {
    const [x, y] = section.shape[i],
      [u, v] = section.shape[(i + 1) % section.shape.length];
    const side = Math.sign((x - cx) * (v - cy) - (y - cy) * (u - cx));
    if (sign && side !== sign) return false;
    sign = side;
  }
  return !!sign;
}

export function buildTileGeometry(section: Section): THREE.BufferGeometry {
  const positions: number[] = [],
    colors: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  let seed = section.id.split("").reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 0);
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const angle = random() * Math.PI * 2,
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  const depth = 10 + Math.min(8, section.ring) * 4.5;
  const height = (x: number, y: number) =>
    depth + 1.2 * Math.sin(x * 0.18 + y * 0.08) + 0.8 * Math.cos(y * 0.27 - x * 0.13);
  function vertex(x: number, y: number, z: number, light: number) {
    uvs.push(x * cos - y * sin + z * 0.25, x * sin + y * cos + z * 0.25);
    colors.push(light, light, light);
    return positions.push(x, y, z) / 3 - 1;
  }
  // Counterclockwise top faces. Reverse the inner loops so walls face into the holes.
  function orient(points: Point[], hole: boolean) {
    const loop = points.map(([x, y]) => new THREE.Vector2(x, y));
    if (THREE.ShapeUtils.isClockWise(loop) !== hole) loop.reverse();
    return loop;
  }
  const outer = orient(section.shape, false);
  const holes = (section.holes ?? []).map((loop) => orient(loop, true));
  if (canDome(section)) {
    const [cx, cy] = section.centroid;
    const rise = Math.min(12, Math.sqrt(Math.abs(THREE.ShapeUtils.area(outer))) * 0.24);
    const centre = vertex(cx, cy, depth + rise, 1.12);
    for (const p of outer) {
      const x = THREE.MathUtils.lerp(cx, p.x, 0.72),
        y = THREE.MathUtils.lerp(cy, p.y, 0.72);
      vertex(x, y, height(x, y) + rise * 0.62, 1);
      vertex(p.x, p.y, height(p.x, p.y), 0.78);
    }
    for (let i = 0; i < outer.length; i++) {
      const a = 1 + 2 * i,
        b = 1 + 2 * ((i + 1) % outer.length);
      indices.push(centre, a, b, a, a + 1, b + 1, a, b + 1, b);
    }
  } else {
    const faces = THREE.ShapeUtils.triangulateShape(outer, holes);
    for (const loop of [outer, ...holes]) {
      for (const { x, y } of loop) vertex(x, y, height(x, y), 1);
    }
    for (const [a, b, c] of faces) indices.push(a, b, c);
  }
  const cap = indices.length;
  for (const loop of [outer, ...holes]) {
    const base = positions.length / 3;
    for (const { x, y } of loop) {
      vertex(x, y, 0, 0.32);
      vertex(x, y, height(x, y), 0.8);
    }
    for (let i = 0; i < loop.length; i++) {
      const a = base + 2 * i,
        b = base + 2 * ((i + 1) % loop.length);
      indices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const walls = indices.length;

  // Scatter cupped petals by surface area, independent of triangle density.
  // Bake them into each coloured section so paint and animation use one draw call.
  let remaining = random() * 155;
  for (let i = 0; i < cap; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const dx = positions[b] - positions[a],
      dy = positions[b + 1] - positions[a + 1];
    const ex = positions[c] - positions[a],
      ey = positions[c + 1] - positions[a + 1];
    remaining -= Math.abs(dx * ey - dy * ex) * 0.5;
    while (remaining < 0) {
      remaining += 155;
      const u = Math.sqrt(random()),
        v = u * random();
      const x = positions[a] + (u - v) * dx + v * ex,
        y = positions[a + 1] + (u - v) * dy + v * ey;
      const z = (1 - u) * positions[a + 2] + (u - v) * positions[b + 2] + v * positions[c + 2];
      const theta = random() * Math.PI * 2,
        size = 7 + random() * 8;
      const along = Math.cos(theta) * size,
        across = Math.sin(theta) * size;
      const lift = 1 + random() * 3,
        width = 0.14 + random() * 0.14;
      function petal(t: number, w: number, h: number, light: number) {
        return vertex(x + along * t - across * w * width, y + across * t + along * w * width, z + h, light);
      }
      const root = petal(-0.48, 0, -0.4, 0.53);
      petal(-0.1, -0.8, lift * 0.55, 0.98);
      petal(0.26, -1, lift, 1.14);
      petal(0.5, 0, lift * 0.86, 1.18);
      petal(0.23, 1, lift + 0.4, 1.1);
      petal(-0.16, 0.65, lift * 0.6, 1);
      const fold = petal(0.1, 0, lift * 0.36, 0.81);
      for (let j = 0; j < 6; j++) indices.push(fold, root + j, root + ((j + 1) % 6));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.addGroup(0, cap);
  geo.addGroup(cap, walls - cap);
  geo.addGroup(walls, indices.length - walls);
  geo.computeVertexNormals();
  return geo;
}

export function buildAllGeometries(sections: Section[]) {
  return new Map(sections.map((s) => [s.id, buildTileGeometry(s)]));
}

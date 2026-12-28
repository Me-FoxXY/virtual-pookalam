import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Section } from "../lib/types";
import { surfaceOf, type Surface } from "../lib/surfaces";
import { buildTileGeometry } from "./tileGeometry";

export const surfaces: Surface[] = ["marigolds", "rose", "jasmine", "leaves"];

// Vertex ranges stay fixed throughout play. Only the index order changes
// when a player swaps to a different flower texture.
export function buildBoard(sections: Section[]) {
  const parts = sections.map(buildTileGeometry);
  const geometry = mergeGeometries(parts);
  const index = geometry.getIndex()!;
  const position = geometry.getAttribute("position") as THREE.BufferAttribute;
  const color = geometry.getAttribute("color") as THREE.BufferAttribute;
  color.setUsage(THREE.DynamicDrawUsage);
  position.setUsage(THREE.DynamicDrawUsage);
  // WebGL uploads every vertex on the first frame. Discard any initial ranges
  // so the first paint only uploads the vertices that changed.
  for (const attr of [color, position]) attr.onUpload(() => attr.clearUpdateRanges());
  const shade = new Float32Array(position.count),
    height = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    shade[i] = color.getX(i);
    height[i] = position.getZ(i);
  }
  let start = 0,
    first = 0;
  // Ring outlines span the entire board. Bound small runs of faces separately
  // to avoid testing every triangle of every ring on each pointer movement.
  const vertex = new THREE.Vector3();
  const tiles = parts.map((part, i) => {
    const count = part.getIndex()!.count;
    part.computeBoundingBox();
    const box = part.boundingBox!;
    const section = sections[i];
    const solid = part.groups[2].start;
    const blocks = [];
    const stride = solid > 384 ? 3 * 32 : solid;
    for (let offset = 0; offset < solid; offset += stride) {
      const stop = Math.min(offset + stride, solid);
      const bounds = stride === solid ? box : new THREE.Box3();
      if (bounds !== box) {
        for (let k = offset; k < stop; k++)
          bounds.expandByPoint(vertex.fromBufferAttribute(position, index.getX(start + k)));
      }
      blocks.push({ offset, stop, bounds });
    }
    const tile = {
      section,
      box,
      first,
      petalStart: part.userData.petalStart as number,
      vertices: part.getAttribute("position").count,
      indices: index.array.slice(start, start + count),
      start,
      // Loose petals can hang over their neighbour. Pick only the solid bed.
      solid,
      blocks,
      surface: surfaceOf[section.correctColor],
    };
    first += tile.vertices;
    start += count;
    part.dispose();
    return tile;
  });
  function regroup() {
    geometry.clearGroups();
    let cursor = 0;
    surfaces.forEach((surface, material) => {
      const begin = cursor;
      for (const tile of tiles) {
        if (tile.surface !== surface) continue;
        tile.start = cursor;
        index.array.set(tile.indices, cursor);
        cursor += tile.indices.length;
      }
      if (cursor > begin) geometry.addGroup(begin, cursor - begin, material);
    });
    index.needsUpdate = true;
  }
  regroup();

  // Reject distant beds before triangle testing, even on a 1,000-area board.
  const inverse = new THREE.Matrix4(),
    ray = new THREE.Ray();
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    hit = new THREE.Vector3();
  function raycast(this: THREE.Mesh, caster: THREE.Raycaster, hits: THREE.Intersection[]) {
    ray.copy(caster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert());
    let nearest = caster.far,
      selected = -1;
    const point = new THREE.Vector3();
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      if (!ray.intersectsBox(tile.box)) continue;
      for (const { offset, stop, bounds } of tile.blocks) {
        if (bounds !== tile.box && !ray.intersectsBox(bounds)) continue;
        for (let j = offset; j < stop; j += 3) {
          a.fromBufferAttribute(position, tile.indices[j]);
          b.fromBufferAttribute(position, tile.indices[j + 1]);
          c.fromBufferAttribute(position, tile.indices[j + 2]);
          if (!ray.intersectTriangle(a, b, c, true, hit)) continue;
          hit.applyMatrix4(this.matrixWorld);
          const distance = hit.distanceTo(caster.ray.origin);
          if (distance < caster.near || distance >= nearest) continue;
          selected = i;
          nearest = distance;
          point.copy(hit);
        }
      }
    }
    if (selected >= 0) hits.push({ object: this, instanceId: selected, distance: nearest, point });
  }

  function tint(i: number, tone: THREE.Color) {
    const tile = tiles[i];
    const { first, vertices } = tile;
    for (let v = first; v < first + vertices; v++) {
      color.setXYZ(v, tone.r * shade[v], tone.g * shade[v], tone.b * shade[v]);
    }
    color.addUpdateRange(first * 3, vertices * 3);
    color.needsUpdate = true;
  }
  // Store timing only for active fills. A loose petal's seven vertices travel
  // together, so the petal settles as one piece instead of stretching.
  function startFill(i: number, origin: { x: number; y: number }, from: THREE.Color, to: THREE.Color) {
    const { first, vertices, petalStart } = tiles[i];
    const delay = new Float32Array(vertices);
    let farthest = 1;
    for (let k = 0; k < vertices; k++) {
      const v = first + k;
      const distance = Math.hypot(position.getX(v) - origin.x, position.getY(v) - origin.y);
      delay[k] = distance;
      farthest = Math.max(farthest, distance);
    }
    for (let k = 0; k < vertices; k++) {
      const loose = k >= petalStart;
      if (loose && (k - petalStart) % 7 !== 0) delay[k] = delay[k - 1];
      else delay[k] = (0.56 * delay[k]) / farthest + (loose ? 0.1 * (0.5 + 0.5 * Math.sin(k * 39.3)) : 0);
    }
    const source = from;
    const tone = new THREE.Color();
    return (t: number) => {
      for (let k = 0; k < vertices; k++) {
        const v = first + k;
        const p = THREE.MathUtils.smoothstep(t - delay[k], 0, 0.34);
        tone.copy(source).lerp(to, p);
        const settle = 4 * p * (1 - p);
        const light = shade[v] * (1 + 0.16 * settle);
        color.setXYZ(v, tone.r * light, tone.g * light, tone.b * light);
        if (k >= petalStart)
          position.setZ(v, height[v] + settle * (5 + 3 * Math.sin(Math.floor((k - petalStart) / 7))));
      }
      color.addUpdateRange(first * 3, vertices * 3);
      color.needsUpdate = true;
      if (vertices > petalStart) {
        position.addUpdateRange((first + petalStart) * 3, (vertices - petalStart) * 3);
        position.needsUpdate = true;
      }
    };
  }
  return { geometry, tiles, regroup, raycast, tint, startFill };
}

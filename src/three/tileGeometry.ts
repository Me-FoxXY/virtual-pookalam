import * as THREE from "three";
import type { Section } from "../lib/types";

/** Extrude depth in design units. Preserve flush edges around nested petals. */
const DEPTH = 16;
const DOME = 3; // extra rise at the centre of each tile -> rounded flower mound

/**
 * Build a rounded, domed "flower-mound" geometry from a section's 2D polygon.
 * The top face is pushed up in the middle so each tile reads as a soft heap of
 * petals rather than a flat tile. Stays in place (not centred).
 */
export function buildTileGeometry(section: Section): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const pts = section.shape;
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  for (const loop of section.holes ?? []) {
    const points = loop.map(([x, y]) => new THREE.Vector2(x, y));
    if (THREE.ShapeUtils.isClockWise(points)) points.reverse();
    shape.holes.push(new THREE.Path(points));
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: false,
    steps: 1,
  });

  // Vary the grain across neighbouring sections while keeping it stable for all players.
  const angle = section.id.split("").reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) >>> 0, 0);
  const uv = geo.attributes.uv;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i),
      y = uv.getY(i);
    uv.setXY(i, x * cos - y * sin, x * sin + y * cos);
  }
  domeTop(geo);
  geo.computeVertexNormals();
  return geo;
}

/** Raise the top face into a smooth dome centred on the tile. */
function domeTop(geo: THREE.ExtrudeGeometry): void {
  const pos = geo.attributes.position;
  let zMax = -Infinity;
  for (let i = 0; i < pos.count; i++) zMax = Math.max(zMax, pos.getZ(i));

  const eps = 0.6;
  let cx = 0;
  let cy = 0;
  let n = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) >= zMax - eps) {
      cx += pos.getX(i);
      cy += pos.getY(i);
      n++;
    }
  }
  if (!n) return;
  cx /= n;
  cy /= n;

  let rMax = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) >= zMax - eps) {
      rMax = Math.max(rMax, Math.hypot(pos.getX(i) - cx, pos.getY(i) - cy));
    }
  }
  if (rMax <= 0) return;

  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) >= zMax - eps) {
      const d = Math.hypot(pos.getX(i) - cx, pos.getY(i) - cy) / rMax;
      const f = 1 - d * d; // smooth dome, 1 at centre -> 0 at edge
      pos.setZ(i, pos.getZ(i) + DOME * Math.max(0, f));
    }
  }
  pos.needsUpdate = true;
}

/** Build a geometry for every section. */
export function buildAllGeometries(sections: Section[]): Map<string, THREE.ExtrudeGeometry> {
  const map = new Map<string, THREE.ExtrudeGeometry>();
  for (const s of sections) map.set(s.id, buildTileGeometry(s));
  return map;
}

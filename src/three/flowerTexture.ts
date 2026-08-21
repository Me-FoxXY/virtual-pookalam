import * as THREE from "three";

/**
 * Procedurally paints a tileable grayscale "petal cluster" bump map on a canvas
 * (no external assets → CSP-safe, offline-safe). Shared by every tile so the
 * whole carpet reads as one continuous bed of tightly-packed flower petals.
 */
export function createFlowerBumpTexture(): THREE.Texture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;

  // mid-grey base = neutral height
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  // scatter soft blobs (raised petal centres) with wrap-around for tiling
  const blobs = 220;
  for (let i = 0; i < blobs; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 5 + Math.random() * 12;
    const bright = Math.random() > 0.5;
    for (const [dx, dy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      const peak = bright ? "rgba(235,235,235,0.9)" : "rgba(40,40,40,0.8)";
      g.addColorStop(0, peak);
      g.addColorStop(1, "rgba(128,128,128,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  // ExtrudeGeometry maps top-face UVs to raw design coords; repeat so the
  // grain lands roughly every ~14 design units.
  tex.repeat.set(0.07, 0.07);
  tex.needsUpdate = true;
  return tex;
}

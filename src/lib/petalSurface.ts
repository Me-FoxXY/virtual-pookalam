let surface: HTMLCanvasElement | undefined;
// A shared relief of loose petals for the gallery and the 3D board.
export function petalSurface() {
  if (surface) return surface;
  const canvas = document.createElement("canvas");
  const size = 512;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#555";
  ctx.fillRect(0, 0, size, size);
  let seed = 297;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 5400; i++) {
    const x = rand() * size,
      y = rand() * size,
      a = rand() * Math.PI * 2;
    const length = 6 + rand() * 11,
      width = 2 + rand() * 5,
      v = 135 + Math.round(rand() * 110);
    for (const dx of [0, x < 20 ? size : -size])
      for (const dy of [0, y < 20 ? size : -size]) {
        if (x + dx < -20 || x + dx > size + 20 || y + dy < -20 || y + dy > size + 20) continue;
        ctx.save();
        ctx.translate(x + dx, y + dy);
        ctx.rotate(a);
        ctx.scale(length, width);
        const shade = ctx.createLinearGradient(0, -1, 0, 1);
        shade.addColorStop(0, "#383838");
        shade.addColorStop(0.45, "rgb(" + v + "," + v + "," + v + ")");
        shade.addColorStop(1, "#686868");
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(-1, 0);
        ctx.bezierCurveTo(0.2, -1.4, 1, -1.25, 1, -0.2);
        ctx.bezierCurveTo(0.8, 0.75, 0.1, 1.3, -1, 0);
        ctx.fill();
        ctx.restore();
      }
  }
  surface = canvas;
  return canvas;
}

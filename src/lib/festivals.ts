import type { Design } from "./designs.js";
import { codeFor, type PaletteColor as Color } from "./palette.js";
import type { Section } from "./types.js";

type Point = [number, number];
const tau = 2 * Math.PI;
const polar = (r: number, a: number): Point => [r * Math.cos(a), r * Math.sin(a)];
const loop = (n: number, point: (a: number) => Point) =>
  Array.from({ length: n }, (_, i) => point((tau * i) / n));
const circle = (r: number) => loop(r > 250 ? 192 : r > 60 ? 96 : 20, (a) => polar(r, a));

// A petal follows a curved radial spine. Keeping its taper and bend in polar
// coordinates leaves a clean seam between neighbours even in a spiral.
function blade(lo: number, hi: number, axis: number, width: number, bend = 0, steps = 10) {
  const edge = (t: number, side: number) =>
    polar(lo + (hi - lo) * t, axis + bend * t + side * width * Math.sin(Math.PI * t) ** 0.63);
  return Array.from({ length: steps * 2 }, (_, i) =>
    i <= steps ? edge(i / steps, 1) : edge(2 - i / steps, -1),
  );
}

function garden(id: string) {
  const sections: Section[] = [];
  function plant(parent: Section | null, shape: Point[], color: Color) {
    const ring = parent ? parent.ring + 1 : 0;
    const index = sections.length;
    const centroid = shape.reduce<Point>(
      ([x, y], [a, b]) => [x + a / shape.length, y + b / shape.length],
      [0, 0],
    );
    const item: Section = {
      id: id + "-" + index,
      band: id,
      ring,
      centroid,
      correctColor: color,
      code: codeFor(color, index + 1),
      shape,
      holes: [],
    };
    parent?.holes!.push(shape);
    sections.push(item);
    return item;
  }
  function bands(base: Section | null, ...layers: [number, Color][]) {
    for (const [radius, color] of layers) base = plant(base, circle(radius), color);
    return base!;
  }
  function spray(
    base: Section,
    n: number,
    lo: number,
    hi: number,
    colors: Color[],
    bend = 0,
    offset = 0,
    vein?: Color,
  ) {
    for (let i = 0; i < n; i++) {
      const axis = ((i + offset) * tau) / n;
      const width = (0.92 * Math.PI) / n;
      const leaf = plant(base, blade(lo, hi, axis, width, bend), colors[i % colors.length]);
      if (vein) {
        const margin = (hi - lo) * 0.18;
        plant(leaf, blade(lo + margin, hi - margin, axis + 0.18 * bend, width * 0.48, bend * 0.64, 8), vein);
      }
    }
  }
  // Each flower has a separate centre and plucked petals. Slight differences
  // in size and turn are repeatable so guests always see identical hit areas.
  function garland(
    base: Section,
    count: number,
    radius: number,
    size: number,
    petals: number,
    ground: Color,
    colors: Color[],
    heart: Color,
    offset = 0,
  ) {
    for (let i = 0; i < count; i++) {
      const a = (tau * (i + offset)) / count;
      const [cx, cy] = polar(radius, a);
      const at = (shape: Point[]) => shape.map<Point>(([x, y]) => [cx + x, cy + y]);
      const blossom = plant(base, at(circle(size)), ground);
      plant(blossom, at(circle(Math.max(6, size * 0.23))), heart);
      for (let j = 0; j < petals; j++) {
        const angle = a + (j * tau) / petals + 0.17 * Math.sin(i * 7.3);
        const length = size * (0.911 + 0.032 * Math.sin(3 * i + 5 * j));
        plant(
          blossom,
          at(blade(size * 0.27, length, angle, (0.93 * Math.PI) / petals, 0.11, 7)),
          colors[i % colors.length],
        );
      }
    }
  }
  function star(base: Section, n: number, radius: number, depth: number, color: Color) {
    return plant(
      base,
      loop(n * 16, (a) => polar(radius + depth * (1 - (2 * Math.acos(Math.cos(n * a))) / Math.PI), a)),
      color,
    );
  }
  return { sections, plant, bands, spray, garland, star };
}

// Defer the thousands of outlines until a player opens this collection.
function festival(key: string, name: string, draw: (kit: ReturnType<typeof garden>) => void): Design {
  const id = "festival-" + key;
  let sections: Section[] | undefined;
  return {
    id,
    name,
    difficulty: "Festival",
    get sections() {
      if (!sections) {
        const kit = garden(id);
        draw(kit);
        sections = kit.sections;
      }
      return sections;
    },
  };
}

export const festivals = [
  festival("jasmine", "Jasmine Courtyard", ({ bands, garland, spray, star }) => {
    const edge = bands(null, [500, "maroon"], [487, "yellow"], [473, "green"]);
    garland(edge, 30, 428, 42, 6, "maroon", ["white"], "yellow");
    const ribbon = bands(edge, [382, "yellow"], [370, "red"]);
    spray(ribbon, 60, 334, 366, ["orange", "yellow"], 0.05);
    const bed = bands(ribbon, [330, "green"]);
    garland(bed, 24, 292, 35, 6, "maroon", ["yellow", "orange"], "red", 0.5);
    const sun = star(bands(bed, [253, "yellow"]), 8, 207, 39, "maroon");
    const glow = star(sun, 8, 186, 39, "orange");
    spray(glow, 8, 82, 192, ["white"], 0, 0, "red");
    const heart = bands(glow, [78, "maroon"], [68, "yellow"]);
    spray(heart, 10, 22, 64, ["red", "pink"], 0.24);
    bands(heart, [19, "white"]);
  }),
  festival("lotus", "Lotus Lake", ({ bands, spray, garland }) => {
    const edge = bands(null, [500, "green"], [486, "maroon"]);
    spray(edge, 72, 445, 482, ["yellow", "white"], -0.042);
    const vine = bands(edge, [441, "yellow"], [432, "green"]);
    garland(vine, 34, 394, 35, 7, "maroon", ["pink", "white"], "yellow", 0.5);
    const pool = bands(vine, [355, "maroon"], [346, "purple"]);
    spray(pool, 16, 232, 341, ["pink", "white"], 0, 0, "red");
    const inner = bands(pool, [229, "yellow"], [220, "green"]);
    garland(inner, 20, 188, 29, 6, "maroon", ["white"], "orange");
    const bud = bands(inner, [156, "maroon"]);
    spray(bud, 12, 62, 150, ["pink"], 0.29, 0.5, "lavender");
    const core = bands(bud, [59, "yellow"]);
    spray(core, 9, 18, 55, ["orange"], -0.26);
    bands(core, [15, "red"]);
  }),
  festival("plumes", "Peacock Garden", ({ bands, spray, plant, garland }) => {
    const trim = bands(null, [500, "purple"], [490, "maroon"]);
    spray(trim, 96, 459, 486, ["yellow", "white"], 0.04);
    const rim = bands(trim, [455, "yellow"], [447, "green"]);
    for (let i = 0; i < 24; i++) {
      const axis = (tau * i) / 24;
      let plume = rim;
      for (const [t, width, color] of [
        [0, 0.12, "maroon"],
        [0.085, 0.093, "yellow"],
        [0.17, 0.069, "purple"],
        [0.28, 0.043, "lavender"],
      ] as const) {
        plume = plant(
          plume,
          blade(336 + t * 106, 442 - t * 106, axis + 0.145 * t, width, 0.145 * (1 - 2 * t), 14),
          color,
        );
      }
    }
    const vine = bands(rim, [331, "yellow"], [323, "maroon"]);
    garland(vine, 32, 292, 27, 7, "green", ["white", "yellow"], "pink");
    const wreath = bands(vine, [261, "orange"], [253, "green"]);
    garland(wreath, 24, 222, 27, 6, "purple", ["lavender", "white"], "yellow", 0.5);
    const pool = bands(wreath, [191, "yellow"], [182, "purple"]);
    spray(pool, 40, 143, 178, ["white", "pink"], 0.093);
    const swirl = bands(pool, [139, "maroon"]);
    spray(swirl, 10, 36, 134, ["green", "lavender"], 0.68, 0, "yellow");
    bands(swirl, [32, "yellow"], [20, "purple"]);
  }),
  festival("sun", "Temple Sun", ({ bands, spray, garland, star }) => {
    const rim = bands(null, [500, "maroon"], [490, "orange"], [478, "green"]);
    garland(rim, 46, 446, 28, 8, "maroon", ["yellow", "orange"], "white");
    const stripe = bands(rim, [414, "yellow"], [405, "red"]);
    spray(stripe, 84, 371, 401, ["white", "yellow"], -0.035);
    const bed = bands(stripe, [367, "green"]);
    garland(bed, 36, 334, 29, 7, "maroon", ["white"], "orange", 0.5);
    const rays = star(bands(bed, [301, "yellow"]), 12, 263, 32, "red");
    const middle = star(rays, 12, 245, 32, "maroon");
    spray(middle, 12, 154, 253, ["orange", "yellow"], 0, 0, "white");
    const halo = bands(middle, [149, "orange"], [141, "green"]);
    garland(halo, 14, 114, 24, 5, "red", ["yellow"], "maroon");
    const heart = bands(halo, [86, "maroon"]);
    spray(heart, 12, 30, 81, ["yellow", "white"], -0.19);
    bands(heart, [27, "yellow"], [15, "red"]);
  }),
];

import { festivals } from "./festivals.js";
import { codeFor, type PaletteColor as Color } from "./palette.js";
import type { Section } from "./types.js";
import { getDesign as previousDesign } from "./previousDesigns.js";

type Point = [number, number];
type Outline = Point[];
export interface Design {
  id: string;
  name: string;
  difficulty: string;
  sections: Section[];
}
const turn = 2 * Math.PI;
const polar = (r: number, a: number): Point => [r * Math.cos(a), r * Math.sin(a)];
function curve(fn: (angle: number) => Point, count = 96): Outline {
  return Array.from({ length: count }, (_, i) => fn((turn * i) / count));
}
function oval(x: number, y: number, w: number, h = w): Outline {
  return curve((a) => [x + w * Math.cos(a), y + h * Math.sin(a)], w > 220 ? 160 : 48);
}
function scallop(r: number, depth: number, n: number, sharp = false): Outline {
  return curve(
    (a) => polar(r + depth * (sharp ? 1 - (2 * Math.acos(Math.cos(n * a))) / Math.PI : Math.cos(n * a)), a),
    n * 24,
  );
}

// Measure petal width as an angle. Even the swept petals stay in their own
// arc because the rotation varies continuously with the distance from centre.
function leaf(lo: number, hi: number, axis: number, width: number, sweep = 0, roundness = 0.8) {
  const edge = (i: number, sign: number) => {
    const t = i / 32,
      r = lo + (hi - lo) * t;
    return polar(r, axis + sweep * (r / 500) + sign * width * Math.sin(Math.PI * t) ** roundness);
  };
  return [
    ...Array.from({ length: 33 }, (_, i) => edge(i, 1)),
    ...Array.from({ length: 31 }, (_, i) => edge(31 - i, -1)),
  ];
}

interface Garland {
  flowers: number;
  lobes: number;
  ground: Color;
  petals: Color[];
  centres: Color[];
  leaf: Color;
  twist: number;
}
const garlands: Record<string, Garland> = {
  traditional: {
    flowers: 18,
    lobes: 6,
    ground: "maroon",
    petals: ["white", "yellow"],
    centres: ["orange", "red"],
    leaf: "green",
    twist: 0,
  },
  lotus: {
    flowers: 16,
    lobes: 5,
    ground: "green",
    petals: ["white", "pink"],
    centres: ["yellow"],
    leaf: "yellow",
    twist: 0.18,
  },
  marigold: {
    flowers: 14,
    lobes: 5,
    ground: "green",
    petals: ["orange", "yellow"],
    centres: ["maroon"],
    leaf: "white",
    twist: 0.6,
  },
  star: {
    flowers: 20,
    lobes: 5,
    ground: "maroon",
    petals: ["yellow", "white"],
    centres: ["red"],
    leaf: "orange",
    twist: 0,
  },
  sunflower: {
    flowers: 14,
    lobes: 6,
    ground: "green",
    petals: ["yellow"],
    centres: ["maroon"],
    leaf: "orange",
    twist: -0.2,
  },
  peacock: {
    flowers: 20,
    lobes: 6,
    ground: "purple",
    petals: ["lavender", "white"],
    centres: ["pink", "yellow"],
    leaf: "green",
    twist: 0.52,
  },
  royal: {
    flowers: 20,
    lobes: 7,
    ground: "maroon",
    petals: ["pink", "yellow"],
    centres: ["white", "purple"],
    leaf: "white",
    twist: -0.26,
  },
  mahabali: {
    flowers: 22,
    lobes: 7,
    ground: "green",
    petals: ["yellow", "white"],
    centres: ["red", "orange"],
    leaf: "saffron",
    twist: 0.16,
  },
};

function create(
  key: string,
  name: string,
  difficulty: string,
  draw: (kit: ReturnType<typeof tools>) => void,
): { classic: Design; detailed: Design } {
  const id = key + "-v2";
  const sections: Section[] = [];
  const kit = tools(id, sections);
  draw(kit);
  const classic = { id, name, difficulty, sections };
  const detailedId = key + "-garland";
  const detailedSections: Section[] = [];
  const detail = tools(detailedId, detailedSections);
  draw(detail);
  detail.decorate(garlands[key]);
  return { classic, detailed: { id: detailedId, name, difficulty, sections: detailedSections } };
}

// Each inlay is cut out of its parent. This keeps one continuous paintable
// border around a motif and makes the SVG and 3D hit areas agree.
function tools(id: string, sections: Section[]) {
  function inset(parent: Section | null, shape: Outline, color: Color) {
    const ring = parent ? parent.ring + 1 : 0;
    const centroid = shape.reduce<Point>(
      ([x, y], [a, b]) => [x + a / shape.length, y + b / shape.length],
      [0, 0],
    );
    const section: Section = {
      id: id + "-" + sections.length,
      ring,
      band: id,
      code: codeFor(color, (ring % 7) + 1),
      correctColor: color,
      shape,
      holes: [],
      centroid,
    };
    parent?.holes?.push(shape);
    sections.push(section);
    return section;
  }
  function rings(base: Section | null, ...bands: [number, Color][]) {
    for (const [r, color] of bands) base = inset(base, oval(0, 0, r), color);
    return base!;
  }
  const accents: Array<() => void> = [];
  function petals(
    base: Section,
    count: number,
    lo: number,
    hi: number,
    colors: Color[],
    width = 0.92,
    sweep = 0,
    offset = 0,
    roundness = 0.8,
  ) {
    return Array.from({ length: count }, (_, i) => {
      const axis = (turn * (i + offset)) / count;
      const halfWidth = (Math.PI * width) / count;
      const petal = inset(base, leaf(lo, hi, axis, halfWidth, sweep, roundness), colors[i % colors.length]);
      // Wait for the main motif to finish before adding veins to its blank leaves.
      const span = hi - lo;
      if (span > 110)
        accents.push(() => {
          if (petal.holes?.length) return;
          const vein = inset(
            petal,
            leaf(lo + span * 0.18, hi - span * 0.16, axis, halfWidth * 0.53, sweep, roundness),
            petal.correctColor === "white" ? "yellow" : petal.correctColor === "pink" ? "white" : "red",
          );
          if (span > 210)
            inset(
              vein,
              leaf(lo + span * 0.34, hi - span * 0.29, axis, halfWidth * 0.26, sweep, roundness),
              "orange",
            );
        });
      return petal;
    });
  }
  function beads(base: Section, n: number, r: number, size: number, colors: Color[], offset = 0) {
    for (let i = 0; i < n; i++) {
      const [x, y] = polar(r, (turn * (i + offset)) / n);
      inset(base, oval(x, y, size), colors[i % colors.length]);
    }
  }
  function decorate(style: Garland) {
    for (const add of accents) add();
    // Holes reference the same outlines as their children. Scale each only once.
    const centre = sections[0];
    const scale = 0.724;
    for (const section of sections) {
      for (const pt of section.shape) {
        pt[0] *= scale;
        pt[1] *= scale;
      }
      section.centroid = [section.centroid[0] * scale, section.centroid[1] * scale];
    }
    const { flowers, lobes, ground, petals: colors, centres, twist } = style;
    const border = rings(null, [500, ground === "green" ? "maroon" : "green"], [481, ground]);
    border.holes!.push(centre.shape);
    for (let i = 0; i < flowers; i++) {
      const angle = (turn * i) / flowers;
      const [cx, cy] = polar(421.5, angle);
      const local = (points: Outline): Outline => points.map(([x, y]) => [x + cx, y + cy]);
      // Separate flower centres and rounded petals, with paired leaves in the gaps.
      const colour = colors[i % colors.length];
      inset(
        border,
        curve((a) => [cx + 13 * Math.cos(a), cy + 13 * Math.sin(a)], 20),
        centres[i % centres.length],
      );
      for (let j = 0; j < lobes; j++) {
        const axis = angle + (turn * j) / lobes;
        const shape = leaf(16, flowers > 20 ? 51 : 55, axis, (0.92 * Math.PI) / lobes, twist * 8, 0.54);
        inset(border, local(shape.filter((_, k) => k % 2 === 0)), colour);
      }
      const seam = angle + Math.PI / flowers;
      const width = flowers === 22 ? 0.029 : flowers === 20 ? 0.035 : flowers === 18 ? 0.049 : 0.06;
      for (const start of [369, 433]) {
        const blade = leaf(start, start + 40, seam, width, 0, 0.81);
        inset(
          border,
          blade.filter((_, k) => k % 2 === 0),
          style.leaf,
        );
      }
    }
  }
  return { inset, rings, petals, beads, decorate };
}

export const patterns = [
  create("traditional", "Traditional Athapookalam", "Medium", ({ rings, petals, inset }) => {
    const bed = rings(null, [500, "green"], [478, "maroon"], [454, "yellow"], [428, "orange"]);
    const flower = inset(bed, scallop(365, 53, 12, true), "maroon");
    petals(flower, 12, 147, 397, ["white", "yellow"], 0.94).forEach((p, i) => {
      inset(p, leaf(184, 340, (i * turn) / 12, 0.126), i % 2 ? "red" : "green");
    });
    const middle = rings(flower, [137, "yellow"], [113, "red"]);
    petals(middle, 8, 36, 106, ["orange", "white"], 0.9, 0.85);
    rings(middle, [30, "yellow"]);
  }),
  create("lotus", "Lotus Bloom", "Easy", ({ rings, petals, inset }) => {
    const bed = rings(null, [500, "maroon"], [476, "yellow"], [450, "green"]);
    petals(bed, 8, 337, 439, ["white"], 0.49, 0, 0.5);
    const blossom = inset(bed, scallop(362, 72, 8), "maroon");
    petals(blossom, 8, 214, 408, ["pink"], 0.57, 0, 0, 0.65);
    const heart = inset(blossom, scallop(177, 27, 8), "white");
    petals(heart, 8, 63, 191, ["pink", "red"], 0.92);
    rings(heart, [55, "orange"], [32, "yellow"]);
  }),
  create("marigold", "Marigold Swirl", "Easy", ({ rings, petals }) => {
    const bed = rings(null, [500, "maroon"], [470, "orange"], [438, "yellow"], [408, "red"]);
    petals(bed, 8, 116, 398, ["white", "yellow"], 0.96, 1.45, 0, 0.45);
    const core = rings(bed, [106, "orange"], [83, "green"]);
    petals(core, 6, 24, 75, ["yellow"], 0.94, -1.4);
    rings(core, [19, "maroon"]);
  }),
  create("star", "Kerala Star", "Medium", ({ rings, inset, petals, beads }) => {
    const bed = rings(null, [500, "green"], [475, "maroon"]);
    beads(bed, 10, 422, 27, ["yellow"], 0.5);
    let field = bed;
    for (const [r, c] of [
      [410, "red"],
      [366, "orange"],
      [322, "yellow"],
      [278, "white"],
      [234, "green"],
    ] as const)
      field = inset(field, scallop(r, 52, 10, true), c);
    petals(field, 10, 72, 255, ["yellow", "orange"], 0.78);
    rings(field, [63, "maroon"], [38, "white"]);
  }),
  create("sunflower", "Sunflower", "Easy", ({ rings, petals, inset, beads }) => {
    const bed = rings(null, [500, "yellow"], [472, "green"]);
    petals(bed, 14, 166, 457, ["yellow", "orange"], 0.99, 0.17, 0, 0.52).forEach((p, i) => {
      inset(p, leaf(205, 383, (i * turn) / 14, 0.105, 0.17), i % 2 ? "saffron" : "orange");
    });
    const heart = rings(bed, [157, "orange"], [130, "maroon"]);
    beads(heart, 10, 91, 19, ["yellow"]);
    rings(heart, [56, "red"], [31, "yellow"]);
  }),
  create("peacock", "Peacock Feathers", "Hard", ({ rings, petals, inset }) => {
    const bed = rings(null, [500, "purple"], [476, "yellow"], [453, "green"]);
    petals(bed, 10, 127, 442, ["maroon"], 0.96, 0.56, 0, 0.55).forEach((p, i) => {
      const axis = (i * turn) / 10;
      const eye = inset(p, leaf(163, 414, axis, 0.228, 0.56, 0.59), "yellow");
      const violet = inset(eye, leaf(204, 385, axis, 0.162, 0.56, 0.62), "purple");
      inset(violet, leaf(261, 358, axis, 0.085, 0.56, 0.54), "lavender");
    });
    const heart = rings(bed, [116, "white"], [93, "purple"]);
    petals(heart, 8, 30, 84, ["pink", "yellow"], 0.92, -0.8);
    rings(heart, [24, "yellow"]);
  }),
  create("royal", "Royal Mandala", "Hard", ({ rings, petals, beads, inset }) => {
    const bed = rings(null, [500, "maroon"], [474, "pink"]);
    beads(bed, 16, 432, 24, ["yellow", "white"], 0.5);
    const outer = inset(bed, scallop(385, 64, 16), "purple");
    petals(outer, 16, 262, 425, ["lavender", "white"], 0.64);
    const inner = rings(outer, [251, "yellow"], [222, "maroon"]);
    petals(inner, 12, 82, 214, ["pink", "orange"], 0.96, 0.6);
    const heart = rings(inner, [74, "white"], [56, "red"]);
    rings(heart, [30, "yellow"]);
  }),
  create("mahabali", "Mahabali", "Expert", ({ rings, inset, petals }) => {
    const border = rings(null, [500, "maroon"], [478, "orange"]);
    petals(border, 24, 391, 468, ["white", "yellow"], 0.92, 0.55);
    const bed = rings(border, [380, "yellow"], [356, "green"]);
    const hair = inset(bed, oval(0, 0, 281, 339), "maroon");
    const face = inset(hair, oval(0, -111, 183, 188), "orange");
    // A curved crown, a tilak, almond-shaped eyes and a curled moustache.
    const crown = inset(
      hair,
      curve((a) => [
        209 * Math.cos(a),
        133 + Math.sin(a) * (Math.sin(a) < 0 ? 40 : 156 + 28 * Math.cos(6 * a)),
      ]),
      "yellow",
    );
    const gold = inset(crown, oval(0, 161, 178, 54), "maroon");
    for (const side of [-1, 1]) {
      inset(gold, oval(side * 119, 157, 22), "yellow");
      const earring = inset(hair, oval(side * 212, -112, 20, 42), "yellow");
      inset(earring, oval(side * 213, -114, 10, 19), "pink");
      inset(
        face,
        curve((a) => [side * (77 + 54 * Math.cos(a)), 18 + 14 * Math.sin(a) - 18 * Math.cos(a) ** 2]),
        "maroon",
      );
      const eye = inset(
        face,
        curve((a) => [
          side * (80 + 51 * Math.cos(a)),
          -36 + 23 * Math.sin(a) * Math.abs(Math.sin(a)) ** 0.45,
        ]),
        "white",
      );
      inset(eye, oval(side * 72, -36, 15, 18), "maroon");
    }
    const jewel = inset(gold, oval(0, 161, 42, 45), "red");
    inset(jewel, oval(0, 161, 20, 25), "white");
    inset(face, oval(0, 38, 14, 28), "red");
    inset(
      face,
      curve((a) => {
        const x = Math.cos(a);
        return [142 * x, -117 + 28 * Math.sin(a) + 49 * x ** 6 - 24 * Math.sin(Math.PI * x) ** 2];
      }),
      "maroon",
    );
    inset(
      face,
      curve((a) => [78 * Math.cos(a), -206 + 15 * Math.sin(a) + 25 * Math.cos(a) ** 2]),
      "white",
    );
    inset(hair, oval(0, -316, 57, 10), "yellow");
  }),
];

export const designs = [...patterns.flatMap((p) => [p.detailed, p.classic]), ...festivals];
export const getDesign = (id: string) => designs.find((d) => d.id === id) ?? previousDesign(id);

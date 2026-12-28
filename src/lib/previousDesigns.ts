// Compatibility only. Existing rooms must retain their original section IDs.
import { SECTIONS } from "../generated/pookkalam.geometry.js";
import { codeFor, type PaletteColor as Color } from "./palette.js";
import type { Section } from "./types.js";

type Point = [number, number];
type Edge = (angle: number) => number;
const circle =
  (r: number): Edge =>
  () =>
    r;
const wave =
  (r: number, depth: number, n: number, offset = 0): Edge =>
  (a) =>
    r + depth * Math.cos(n * a + offset);
const star =
  (r: number, depth: number, n: number): Edge =>
  (a) =>
    r + depth * (1 - (2 * Math.acos(Math.cos(n * a))) / Math.PI);
const turn = Math.PI * 2;
const point = (r: number, a: number): Point => [r * Math.cos(a), r * Math.sin(a)];

function pattern(id: string) {
  const sections: Section[] = [];
  let ring = 0;
  let inner = circle(0);
  function add(shape: Point[], color: Color) {
    const centroid = shape.reduce<Point>(
      ([x, y], [a, b]) => [x + a / shape.length, y + b / shape.length],
      [0, 0],
    );
    sections.push({
      id: id + "-" + sections.length,
      ring,
      band: id,
      shape,
      centroid,
      code: codeFor(color, 1 + (ring % 7)),
      correctColor: color,
    });
  }
  // Sample both boundaries in polar coordinates. Shared contours keep the
  // points of each petal aligned with the neighbouring band.
  function band(count: number, outer: Edge, colors: Color[], offset = 0) {
    const steps = Math.max(6, Math.ceil(288 / count));
    for (let i = 0; i < count; i++) {
      const angles = Array.from(
        { length: steps + 1 },
        (_, j) => (turn * (i + offset + (j / steps - 0.5) * 0.98)) / count,
      );
      const shape = angles.map((a) => point(outer(a) - 3, a));
      if (ring) shape.push(...angles.reverse().map((a) => point(inner(a) + 3, a)));
      else shape.push([0, 0]);
      add(shape, colors[i % colors.length]);
    }
    inner = outer;
    ring++;
  }
  if (id === "lotus") {
    band(8, circle(75), ["yellow", "orange"]);
    band(8, wave(152, 53, 8), ["pink"]);
    band(8, wave(268, 53, 8, Math.PI), ["lavender", "white"], 0.5);
    band(8, wave(390, 59, 8), ["pink", "red"]);
    band(16, circle(465), ["green", "yellow"], 0.5);
    band(24, circle(500), ["maroon"]);
  } else if (id === "marigold") {
    band(6, circle(70), ["maroon"]);
    band(12, wave(141, 38, 12), ["yellow"]);
    band(12, circle(205), ["orange"], 0.5);
    band(12, wave(295, 60, 12), ["white", "yellow"]);
    band(12, circle(380), ["red"], 0.5);
    band(24, circle(440), ["saffron", "orange"]);
    band(24, circle(500), ["green", "yellow"]);
  } else if (id === "star") {
    band(8, star(95, 45, 8), ["yellow"]);
    band(16, star(163, 45, 8), ["maroon", "red"], 0.5);
    band(16, star(259, 90, 8), ["white", "yellow"], 0.5);
    band(16, star(320, 90, 8), ["orange", "saffron"], 0.5);
    band(16, star(365, 90, 8), ["maroon"], 0.5);
    band(16, circle(465), ["green"], 0.5);
    band(48, circle(500), ["yellow", "white", "orange"]);
  } else if (id === "sunflower") {
    band(6, circle(68), ["maroon", "red"]);
    band(12, circle(130), ["maroon"], 0.5);
    band(16, wave(235, 82, 16), ["yellow"]);
    band(16, wave(390, 61, 16, Math.PI), ["orange"], 0.5);
    band(32, circle(500), ["green"], 0.5);
  } else if (id === "peacock") {
    band(12, wave(80, 22, 12), ["yellow"]);
    band(24, circle(152), ["green", "white"], 0.5);
    band(12, wave(241, 61, 12), ["purple"]);
    band(24, wave(279, 61, 12), ["lavender", "pink"], 0.5);
    band(24, wave(315, 61, 12), ["yellow"], 0.5);
    band(24, wave(356, 61, 12), ["green"], 0.5);
    band(24, wave(391, 61, 12), ["white"], 0.5);
    band(24, circle(468), ["purple", "green"], 0.5);
    band(48, circle(500), ["green", "yellow"]);
  } else if (id === "royal") {
    band(10, star(64, 26, 10), ["yellow"]);
    band(20, star(109, 26, 10), ["red", "maroon"], 0.5);
    band(20, circle(150), ["white", "pink"], 0.5);
    band(20, wave(219, 53, 20), ["purple", "lavender"]);
    band(40, wave(249, 53, 20), ["yellow"], 0.5);
    band(40, circle(323), ["red", "maroon"], 0.5);
    band(40, star(387, 49, 20), ["orange", "yellow"], 0.5);
    band(40, star(420, 49, 20), ["white"], 0.5);
    band(40, circle(478), ["pink", "purple"], 0.5);
    band(60, circle(500), ["maroon", "yellow", "maroon"]);
  } else if (id === "mahabali") {
    // A crowned Mahabali in flower mosaic, framed with a circular garland.
    const key: Record<string, Color> = {
      Y: "yellow",
      W: "white",
      M: "maroon",
      R: "red",
      O: "orange",
      G: "green",
    };
    const rows = [
      "GGGGGGGYGGGGGGG",
      "GGGGGGYRYGGGGGG",
      "GGYGGYYWYYGGYGG",
      "GGYYYYYYYYYYYGG",
      "GGYRYGYRYGYRYGG",
      "GGYYYYYYYYYYYGG",
      "GGMOOOWWWOOOMGG",
      "GYMOOOOROOOOMYG",
      "GYOOMMOOOMMOOYG",
      "GYOOWMOOOMWOOYG",
      "GGMOOOOOOOOOMGG",
      "GYMOMOMMMOMOMYG",
      "GYMOOMMRMMOOMYG",
      "GGMOOOOWOOOOMGG",
      "GGGMMOOOOOMMGGG",
      "GGWWYMMMMMYWWGG",
      "GWRWWYYRYYWWRWG",
    ];
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        const x = (i - 7) * 38,
          y = (8 - j) * 38;
        if (Math.hypot(x, y) < 367)
          add(
            [
              [x - 16, y - 16],
              [x + 16, y - 16],
              [x + 16, y + 16],
              [x - 16, y + 16],
            ],
            key[c],
          );
      }),
    );
    ring++;
    inner = circle(390);
    band(32, circle(431), ["yellow", "white"]);
    band(32, circle(465), ["orange", "red"]);
    band(32, circle(500), ["maroon"]);
  } else throw new Error("Unknown design");
  return sections;
}

export const designs = [
  { id: "traditional", name: "Traditional Athapookalam", difficulty: "Medium", sections: SECTIONS },
  { id: "lotus", name: "Lotus Bloom", difficulty: "Easy", sections: pattern("lotus") },
  { id: "marigold", name: "Marigold Mandala", difficulty: "Easy", sections: pattern("marigold") },
  { id: "star", name: "Kerala Star", difficulty: "Medium", sections: pattern("star") },
  { id: "sunflower", name: "Sunflower", difficulty: "Easy", sections: pattern("sunflower") },
  { id: "peacock", name: "Peacock Elegance", difficulty: "Hard", sections: pattern("peacock") },
  { id: "royal", name: "Royal Mandala", difficulty: "Hard", sections: pattern("royal") },
  { id: "mahabali", name: "Mahabali", difficulty: "Expert", sections: pattern("mahabali") },
];
export type Design = (typeof designs)[number];
export const getDesign = (id: string) => designs.find((d) => d.id === id);

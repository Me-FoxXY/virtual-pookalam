import type { PaletteColor } from "./palette";
export type Surface = "jasmine" | "rose" | "marigolds" | "leaves";

// Group the ten colours by petal shape to keep texture memory low on phones.
export const surfaceOf: Record<PaletteColor, Surface> = {
  orange: "marigolds",
  saffron: "marigolds",
  yellow: "marigolds",
  maroon: "rose",
  red: "rose",
  pink: "rose",
  white: "jasmine",
  lavender: "jasmine",
  purple: "jasmine",
  green: "leaves",
};

import marigolds from "../flowers/marigolds.webp";
import rose from "../flowers/rose.webp";
import jasmine from "../flowers/jasmine.webp";
import leaves from "../flowers/leaves.webp";
import type { PaletteColor } from "./palette";

export const flowerImages = { marigolds, rose, jasmine, leaves };
export type Surface = keyof typeof flowerImages;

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

export function swatchStyle(color: PaletteColor) {
  return {
    backgroundImage: "url(" + flowerImages[surfaceOf[color]] + ")",
    backgroundSize: "385%",
    backgroundPosition: "center",
    backgroundBlendMode: "multiply",
  };
}

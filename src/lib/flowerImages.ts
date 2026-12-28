import { surfaceOf } from "./surfaces";
import marigolds from "../flowers/marigolds.webp";
import rose from "../flowers/rose.webp";
import jasmine from "../flowers/jasmine.webp";
import leaves from "../flowers/leaves.webp";
import type { PaletteColor } from "./palette";

export const flowerImages = { marigolds, rose, jasmine, leaves };
export function swatchStyle(color: PaletteColor) {
  return {
    backgroundImage: "url(" + flowerImages[surfaceOf[color]] + ")",
    backgroundSize: "385%",
    backgroundPosition: "center",
    backgroundBlendMode: "multiply",
  };
}

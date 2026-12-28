import type { PaletteColor } from "./palette";
export interface Member {
  id: string;
  name: string;
  host: boolean;
  active: boolean;
}
export interface PaintedCell {
  sectionId: string;
  color: PaletteColor;
  filledBy: string;
  version: number;
}
export interface Snapshot {
  code: string;
  designId: string;
  locked: boolean;
  generation: number;
  revision: number;
  me: string;
  members: Member[];
  cells: PaintedCell[];
}
export type RoomAction =
  "create" | "join" | "leave" | "lock" | "unlock" | "close" | "remove" | "reset" | "paint";

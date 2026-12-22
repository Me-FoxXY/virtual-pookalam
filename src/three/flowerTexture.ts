import * as THREE from "three";
import { petalSurface } from "../lib/petalSurface";

export function createFlowerBumpTexture() {
  const texture = new THREE.CanvasTexture(petalSurface());
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 236, 1 / 236);
  return texture;
}

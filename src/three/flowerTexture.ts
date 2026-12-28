import * as THREE from "three";
import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import type { Surface } from "../lib/surfaces";
import { flowerImages } from "../lib/flowerImages";

// Physical widths in design coordinates. One full marigold is about 3% of the board.
const widths: Record<Surface, number> = { marigolds: 182, jasmine: 149, rose: 178, leaves: 146 };
const surfaces = Object.keys(flowerImages) as Surface[];

function makeTexture(surface: Surface) {
  // Start with a neutral surface so play doesn't depend on network or image decoding.
  const placeholder = document.createElement("canvas");
  placeholder.width = placeholder.height = 1;
  const ctx = placeholder.getContext("2d")!;
  ctx.fillStyle = "#d8d8d8";
  ctx.fillRect(0, 0, 1, 1);
  const texture = new THREE.Texture(placeholder);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
  texture.repeat.setScalar(1 / widths[surface]);
  texture.offset.set(0.43, 0.56);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function useFlowerTextures() {
  const invalidate = useThree((s) => s.invalidate);
  const textures = useMemo(
    () => Object.fromEntries(surfaces.map((s) => [s, makeTexture(s)])) as Record<Surface, THREE.Texture>,
    [],
  );
  useEffect(() => {
    const images = surfaces.map((surface) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        const texture = textures[surface];
        // WebGL allocates immutable storage for the placeholder on its first frame.
        texture.dispose();
        texture.image = image;
        texture.needsUpdate = true;
        invalidate();
      };
      image.src = flowerImages[surface];
      return image;
    });
    return () => {
      images.forEach((image) => {
        image.onload = null;
      });
      surfaces.forEach((s) => textures[s].dispose());
    };
  }, [textures, invalidate]);
  return textures;
}

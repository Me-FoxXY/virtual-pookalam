import { MathUtils, MOUSE, TOUCH, Vector3 } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

export type ViewPreset = "top" | "tilted" | "angled";
export type DragMode = "move" | "rotate";
export type BoardZoom = "fit" | "close" | "max";

// Orbit the top of the petals so the selected detail stays under the camera.
export const BOARD_CENTRE = new Vector3(0, 0.49, 0);
const directions = {
  top: new Vector3(0, 17, 0.01),
  tilted: new Vector3(0, 13, 12),
  angled: new Vector3(12, 8.5, 12),
};

export function boardZoom(orbit: OrbitControls): BoardZoom {
  const distance = orbit.getDistance();
  if (distance <= orbit.minDistance + 0.01) return "max";
  return distance < orbit.maxDistance - 0.02 ? "close" : "fit";
}

export function setBoardDrag(orbit: OrbitControls, zoom: BoardZoom, mode: DragMode) {
  const moving = zoom !== "fit" && mode === "move";
  orbit.mouseButtons.LEFT = moving ? MOUSE.PAN : MOUSE.ROTATE;
  orbit.mouseButtons.RIGHT = moving || zoom === "fit" ? MOUSE.ROTATE : MOUSE.PAN;
  orbit.touches.ONE = moving ? TOUCH.PAN : TOUCH.ROTATE;
  orbit.touches.TWO = TOUCH.DOLLY_PAN;
  // Keep panning enabled throughout a pinch. Constrain the target instead.
  orbit.maxTargetRadius = zoom === "fit" ? 0 : Math.min(9, (orbit.maxDistance - orbit.getDistance()) * 1.5);
}

export function cameraGoal(
  orbit: OrbitControls,
  preset: ViewPreset,
  mult: number,
  compact: boolean,
  reset: boolean,
  dense = false,
) {
  const fit = reset || boardZoom(orbit) === "fit";
  const minDistance = mult * (dense ? 1.7 : compact ? 2.1 : 2.65);
  // Preserve the current magnification across viewport changes and view presets.
  const maxDistance = directions[preset].length() * mult;
  const distance = fit ? maxDistance : (orbit.getDistance() * minDistance) / orbit.minDistance;
  // A shallower view can have a shorter fit distance. Keep enough room for
  // the current pan so changing angle never collapses back to Fit.
  const limit = fit ? maxDistance : maxDistance - Math.max(0.1, orbit.target.distanceTo(BOARD_CENTRE) / 1.5);
  orbit.minDistance = minDistance;
  orbit.maxDistance = maxDistance;
  return {
    target: fit ? BOARD_CENTRE.clone() : orbit.target.clone(),
    offset: directions[preset].clone().setLength(MathUtils.clamp(distance, minDistance, limit)),
  };
}

export function moveCamera(orbit: OrbitControls, goal: ReturnType<typeof cameraGoal>, step: number) {
  // Interpolate direction separately so an angle change never dips in towards the board.
  const position = orbit.object.position;
  const offset = position.clone().sub(orbit.target);
  const radius =
    offset.length() > orbit.maxDistance
      ? goal.offset.length()
      : MathUtils.lerp(offset.length(), goal.offset.length(), step);
  offset.lerp(goal.offset, step).setLength(radius);
  orbit.target.lerp(goal.target, step);
  const done = offset.distanceTo(goal.offset) < 0.005 && orbit.target.distanceTo(goal.target) < 0.005;
  if (done) {
    orbit.target.copy(goal.target);
    offset.copy(goal.offset);
  }
  position.copy(orbit.target).add(offset);
  return done;
}

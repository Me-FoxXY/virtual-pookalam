import assert from "node:assert/strict";
import { PerspectiveCamera } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  BOARD_CENTRE,
  boardZoom,
  cameraGoal,
  moveCamera,
  setBoardDrag,
  type DragMode,
  type ViewPreset,
} from "../src/three/boardCamera.js";

// Exercise the actual Three.js controller with pointer sequences and no GPU.
const doc = new EventTarget();
const canvas = Object.assign(new EventTarget(), {
  ownerDocument: doc,
  getRootNode: () => doc,
  style: {},
  clientWidth: 390,
  clientHeight: 610,
  setPointerCapture() {},
  releasePointerCapture() {},
});
function touch(action: "down" | "move" | "up", pointerId: number, pageX: number, pageY: number) {
  const receiver = action === "down" ? canvas : doc;
  receiver.dispatchEvent(
    Object.assign(new Event("pointer" + action), { pointerType: "touch", pointerId, pageX, pageY }),
  );
}

const camera = new PerspectiveCamera(50, 390 / 610);
camera.position.set(0, 28, 0.01);
const orbit = new OrbitControls(camera, canvas as unknown as HTMLElement);
orbit.screenSpacePanning = false;
orbit.cursor.copy(BOARD_CENTRE);
let mode: DragMode = "move";
const bindDrag = () => setBoardDrag(orbit, boardZoom(orbit), mode);
orbit.addEventListener("change", bindDrag);
function view(preset: ViewPreset, reset = false) {
  const goal = cameraGoal(orbit, preset, 2, true, reset);
  moveCamera(orbit, goal, 1);
  orbit.update();
}
view("top", true);
assert.equal(boardZoom(orbit), "fit");
touch("down", 1, 130, 300);
touch("down", 2, 220, 300);
touch("move", 2, 330, 300);
assert.equal(boardZoom(orbit), "close");
touch("up", 2, 330, 300);
const start = orbit.target.clone();
touch("move", 1, 170, 350);
touch("up", 1, 170, 350);
assert.ok(orbit.target.distanceTo(start) > 0.1, "remaining finger must pan after pinch");

mode = "rotate";
bindDrag();
const focus = orbit.target.clone();
const rotation = camera.quaternion.clone();
const distance = orbit.getDistance();
touch("down", 3, 140, 300);
touch("move", 3, 220, 230);
touch("up", 3, 220, 230);
assert.ok(rotation.angleTo(camera.quaternion) > 0.1);
for (const preset of ["angled", "tilted", "top"] as const) {
  view(preset);
  assert.ok(orbit.target.distanceTo(focus) < 1e-6);
  assert.ok(Math.abs(orbit.getDistance() - distance) < 1e-6);
}
camera.position.copy(focus).addScalar(0.1);
orbit.update();
view("angled");
assert.equal(boardZoom(orbit), "max");
assert.ok(orbit.target.distanceTo(focus) < 1e-6);
view("top", true);
assert.equal(boardZoom(orbit), "fit");
assert.ok(orbit.target.distanceTo(BOARD_CENTRE) < 1e-6);
view("angled", true);
camera.position.lerp(orbit.target, 0.03);
orbit.update();
assert.equal(boardZoom(orbit), "close");
view("top");
assert.equal(boardZoom(orbit), "close", "switching angles at low zoom must not force Fit");
const standardMin = orbit.minDistance;
moveCamera(orbit, cameraGoal(orbit, "top", 2, true, true, true), 1);
orbit.update();
assert(orbit.minDistance < standardMin && orbit.maxDistance / orbit.minDistance >= 10);
camera.position.copy(orbit.target).addScalar(0.1);
orbit.update();
assert.equal(boardZoom(orbit), "max");
mode = "move";
bindDrag();
const beforePan = orbit.target.clone();
touch("down", 4, 125, 310);
touch("move", 4, 230, 240);
touch("up", 4, 230, 240);
assert.ok(orbit.target.distanceTo(beforePan) > 0.1, "Festival boards must pan at maximum zoom");
orbit.dispose();
console.log("Passed pinch-to-pan, close-up rotation, angle changes, maximum zoom and fit.");

/**
 * Orbit kamera kontrolcüsü (FR-CAM-001): sağ tuş döndürme, orta/Shift pan,
 * tekerlek zoom, WASD/ok pan; yumuşak sönümleme; takılmayan kamera tahkimi.
 * Matematik orbitMath.ts'de testlidir; burada yalnız girdi bağlanır.
 */

import { PerspectiveCamera, Vector3 } from "three";
import {
  computeEye,
  makeOrbitView,
  panOrbit,
  rotateOrbit,
  zoomOrbit,
  type OrbitView
} from "./orbitMath";

const PAN_KEY_FACTOR = 0.55; // pan hızı × mesafe, saniye başına
const ROTATE_DAMPING = 14;
const TAU = Math.PI * 2;

export interface CameraController {
  update(elapsedMs: number): void;
  dispose(): void;
}

export function createCameraController(
  dom: HTMLElement,
  camera: PerspectiveCamera,
  tiles: number
): CameraController {
  const startDistance = Math.max(36, tiles * 1.625);
  let desired = makeOrbitView({ x: 0, y: 0, z: 0 }, -Math.PI / 4, 0.85, startDistance);
  const current = makeOrbitView({ x: 0, y: 0, z: 0 }, -Math.PI / 4, 0.85, startDistance);
  let dragMode: "none" | "rotate" | "pan" = "none";
  let lastX = 0;
  let lastY = 0;
  const heldKeys = new Set<string>();
  const clampTargetSpan = tiles * 0.75;
  const eye = new Vector3();

  const onPointerDown = (event: PointerEvent): void => {
    if (event.button === 2) {
      dragMode = "rotate";
    } else if (event.button === 1 || (event.button === 0 && event.shiftKey)) {
      dragMode = "pan";
    } else {
      return;
    }
    lastX = event.clientX;
    lastY = event.clientY;
    dom.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (dragMode === "none") return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    if (dragMode === "rotate") {
      desired = rotateOrbit(desired, -dx * 0.0052, -dy * 0.0042);
      desired.theta = wrapAngle(desired.theta);
    } else {
      const scale = current.distance * 0.0016;
      desired = panOrbit(desired, dy * scale, -dx * scale);
      clampTargets(desired, clampTargetSpan);
    }
  };

  const onPointerUp = (event: PointerEvent): void => {
    dragMode = "none";
    if (dom.hasPointerCapture(event.pointerId)) {
      dom.releasePointerCapture(event.pointerId);
    }
  };

  const onWheel = (event: WheelEvent): void => {
    const scale = Math.exp(event.deltaY * 0.0012);
    desired = zoomOrbit(desired, scale);
    event.preventDefault();
  };

  const onContext = (event: MouseEvent): void => event.preventDefault();

  const onKeyDown = (event: KeyboardEvent): void => {
    heldKeys.add(event.code);
  };
  const onKeyUp = (event: KeyboardEvent): void => {
    heldKeys.delete(event.code);
  };
  const onBlur = (): void => {
    heldKeys.clear();
  };

  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerUp);
  dom.addEventListener("wheel", onWheel, { passive: false });
  dom.addEventListener("contextmenu", onContext);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return {
    update(elapsedMs: number): void {
      const dt = Math.min(elapsedMs, 120) / 1000;

      if (heldKeys.size > 0) {
        const scale = current.distance * PAN_KEY_FACTOR * dt;
        let forward = 0;
        let right = 0;
        if (heldKeys.has("KeyW") || heldKeys.has("ArrowUp")) forward += 1;
        if (heldKeys.has("KeyS") || heldKeys.has("ArrowDown")) forward -= 1;
        if (heldKeys.has("KeyD") || heldKeys.has("ArrowRight")) right += 1;
        if (heldKeys.has("KeyA") || heldKeys.has("ArrowLeft")) right -= 1;
        if (forward !== 0 || right !== 0) {
          desired = panOrbit(desired, forward * scale, right * scale);
          clampTargets(desired, clampTargetSpan);
        }
      }

      const alpha = 1 - Math.exp(-ROTATE_DAMPING * dt);
      current.theta += shortestAngle(current.theta, desired.theta) * alpha;
      current.phi += (desired.phi - current.phi) * alpha;
      current.distance += (desired.distance - current.distance) * alpha;
      current.target.x += (desired.target.x - current.target.x) * alpha;
      current.target.z += (desired.target.z - current.target.z) * alpha;

      const eyePoint = computeEye(current);
      eye.set(eyePoint.x, eyePoint.y, eyePoint.z);
      camera.position.copy(eye);
      camera.lookAt(current.target.x, current.target.y, current.target.z);
    },
    dispose(): void {
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("contextmenu", onContext);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    }
  };
}

function clampTargets(view: OrbitView, span: number): void {
  view.target.x = Math.max(-span, Math.min(span, view.target.x));
  view.target.z = Math.max(-span, Math.min(span, view.target.z));
}

function wrapAngle(angle: number): number {
  const wrapped = angle % TAU;
  return wrapped > Math.PI ? wrapped - TAU : wrapped < -Math.PI ? wrapped + TAU : wrapped;
}

function shortestAngle(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

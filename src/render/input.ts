import { Plane, Raycaster, Vector2, Vector3, type Camera, type Mesh, type Object3D } from 'three';
import type { Move } from '../core';

/** Pure drag resolution — see plan for the derivation; tests pin the signs. */
export function resolveDrag(
  cubie: [number, number, number],
  normal: [number, number, number],
  drag: [number, number, number],
): Move | null {
  const d = new Vector3(...drag);
  const n = new Vector3(...normal);
  const v = new Vector3().crossVectors(d, n);
  const abs = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)];
  const axis = abs.indexOf(Math.max(...abs)) as 0 | 1 | 2;
  if (abs[axis] < 1e-6) return null;
  const layer = cubie[axis];
  if (layer === 0) return null;
  const FACES: [string, string][] = [['R', 'L'], ['U', 'D'], ['F', 'B']];
  const face = (layer > 0 ? FACES[axis][0] : FACES[axis][1]) as Move['face'];
  const sameSign = Math.sign(v.getComponent(axis)) === Math.sign(layer);
  return { face, turns: sameSign ? 1 : 3 };
}

export interface PointerDeps {
  canvas: HTMLCanvasElement;
  camera: Camera;
  cubies: Mesh[];
  isBusy(): boolean;
  setOrbitEnabled(enabled: boolean): void;
  onMove(move: Move): void;
  getArrowTargets(): Object3D[];
  onArrowTap(): void;
}

const DRAG_THRESHOLD = 0.35;

export function attachPointerInput(deps: PointerDeps): () => void {
  const raycaster = new Raycaster();
  let gesture: {
    cubie: [number, number, number];
    normal: [number, number, number];
    plane: Plane;
    start: Vector3;
    fired: boolean;
  } | null = null;

  const ndc = (e: PointerEvent): Vector2 => {
    const rect = deps.canvas.getBoundingClientRect();
    return new Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
  };

  const onDown = (e: PointerEvent) => {
    if (deps.isBusy()) return;
    raycaster.setFromCamera(ndc(e), deps.camera);
    const arrows = deps.getArrowTargets();
    if (arrows.length > 0) {
      const hit = raycaster.intersectObjects(arrows, true)[0];
      if (hit) { deps.onArrowTap(); return; }
    }
    const hit = raycaster.intersectObjects(deps.cubies, false)[0];
    if (!hit || !hit.face) { deps.setOrbitEnabled(true); return; }
    deps.setOrbitEnabled(false);
    const normal = hit.face.normal; // meshes are axis-aligned at rest
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal.clone(), hit.point);
    gesture = {
      cubie: hit.object.userData.home as [number, number, number],
      normal: [normal.x, normal.y, normal.z],
      plane,
      start: hit.point.clone(),
      fired: false,
    };
  };

  const onMovePtr = (e: PointerEvent) => {
    if (!gesture || gesture.fired) return;
    raycaster.setFromCamera(ndc(e), deps.camera);
    const point = new Vector3();
    if (!raycaster.ray.intersectPlane(gesture.plane, point)) return;
    const d = point.sub(gesture.start);
    if (d.length() < DRAG_THRESHOLD) return;
    gesture.fired = true;
    const move = resolveDrag(gesture.cubie, gesture.normal, [d.x, d.y, d.z]);
    if (move) deps.onMove(move);
  };

  const onUp = () => { gesture = null; deps.setOrbitEnabled(true); };

  deps.canvas.addEventListener('pointerdown', onDown);
  deps.canvas.addEventListener('pointermove', onMovePtr);
  window.addEventListener('pointerup', onUp);
  return () => {
    deps.canvas.removeEventListener('pointerdown', onDown);
    deps.canvas.removeEventListener('pointermove', onMovePtr);
    window.removeEventListener('pointerup', onUp);
  };
}

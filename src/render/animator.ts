import { Vector3, type Mesh } from 'three';
import type { CubeState, Move } from '../core';
import { faceAxis } from './geometry';
import type { CubeMeshes } from './cubeView';

export interface Animator {
  enqueue(move: Move, after: CubeState): void;
  tick(dtMs: number): void;
  isBusy(): boolean;
  clear(): void;
}

interface Job { move: Move; after: CubeState }

const QUARTER_MS = 160;
const HALF_MS = 260;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export function createAnimator(view: CubeMeshes): Animator {
  const queue: Job[] = [];
  let current: {
    job: Job;
    meshes: Mesh[];
    axisVec: Vector3;
    totalAngle: number;
    duration: number;
    elapsed: number;
  } | null = null;

  function start(job: Job): void {
    const { axis, sign } = faceAxis(job.move.face);
    const axisVec = new Vector3(); axisVec.setComponent(axis, sign);
    const meshes = [...view.byKey.values()].filter(
      (m) => (m.userData.home as number[])[axis] === sign);
    // clockwise (viewed from outside) = negative rotation about the outward normal
    const totalAngle = job.move.turns === 3 ? Math.PI / 2 : -(Math.PI / 2) * job.move.turns;
    const duration = job.move.turns === 2 ? HALF_MS : QUARTER_MS;
    current = { job, meshes, axisVec, totalAngle, duration, elapsed: 0 };
  }

  return {
    enqueue(move, after) {
      queue.push({ move, after });
      if (!current) start(queue.shift()!);
    },
    isBusy: () => current !== null,
    clear() {
      current = null;
      queue.length = 0;
    },
    tick(dtMs) {
      if (!current) return;
      current.elapsed += dtMs;
      const t = Math.min(1, current.elapsed / current.duration);
      const angle = current.totalAngle * easeOutCubic(t);
      for (const mesh of current.meshes) {
        const [hx, hy, hz] = mesh.userData.home as [number, number, number];
        mesh.position.set(hx, hy, hz).applyAxisAngle(current.axisVec, angle);
        mesh.setRotationFromAxisAngle(current.axisVec, angle);
      }
      if (t >= 1) {
        view.snap();
        view.paint(current.job.after);
        current = null;
        if (queue.length > 0) start(queue.shift()!);
      }
    },
  };
}

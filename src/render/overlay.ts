import {
  ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry,
  TorusGeometry, Vector3,
} from 'three';
import type { CubeState, Move, PieceRef, Step } from '../core';
import { cornerFacelet, edgeFacelet } from '../core';
import { FACELET_INFO, faceAxis } from './geometry';

export function faceletsOfPieces(state: CubeState, refs: PieceRef[]): number[] {
  return refs.flatMap((ref) =>
    ref.kind === 'edge'
      ? [...edgeFacelet[state.ep.indexOf(ref.piece)]]
      : [...cornerFacelet[state.cp.indexOf(ref.piece)]],
  );
}

export function buildHighlights(facelets: number[], accentHex: number, opacity = 0.45): Group {
  const group = new Group();
  for (const i of facelets) {
    const { cubie, normal } = FACELET_INFO[i];
    const quad = new Mesh(
      new PlaneGeometry(0.86, 0.86),
      new MeshBasicMaterial({ color: accentHex, transparent: true, opacity }),
    );
    quad.position.set(...cubie).addScaledVector(new Vector3(...normal), 0.51);
    quad.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...normal));
    group.add(quad);
  }
  return group;
}

/** destinationFacelets: a piece's home-slot facelets — piece id === its solved slot. */
export function destinationFacelets(refs: PieceRef[]): number[] {
  return refs.flatMap((ref) =>
    ref.kind === 'edge' ? [...edgeFacelet[ref.piece]] : [...cornerFacelet[ref.piece]]);
}

export function buildArrow(move: Move, accentHex: number): Group {
  const group = new Group();
  const arc = move.turns === 2 ? Math.PI : Math.PI / 2;
  const material = new MeshBasicMaterial({ color: accentHex });
  const R = 1.05;
  group.add(new Mesh(new TorusGeometry(R, 0.05, 8, 48, arc), material));
  const head = new Mesh(new ConeGeometry(0.13, 0.3, 12), material);
  head.position.set(R * Math.cos(arc), R * Math.sin(arc), 0);
  head.rotation.z = arc; // cone default +y aligns with the CCW tangent at angle `arc`
  group.add(head);

  const { axis, sign } = faceAxis(move.face);
  const normal = new Vector3(); normal.setComponent(axis, sign);
  group.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), normal);
  group.position.copy(normal).multiplyScalar(1.75);
  // default arc runs counterclockwise (turns: 3); mirror for clockwise turns
  if (move.turns !== 3) group.scale.x = -1;
  return group;
}

export function buildGuide(
  step: Step, state: CubeState, mode: 'full' | 'targets', accentHex: number,
): Group {
  const group = new Group();
  const current = faceletsOfPieces(state, step.targetPieces);
  group.add(buildHighlights(current, accentHex));
  if (mode === 'full') {
    const arrow = buildArrow(step.move, accentHex);
    arrow.userData.isArrow = true;
    group.add(arrow);
  } else {
    const destinations = destinationFacelets(step.targetPieces).filter((f) => !current.includes(f));
    if (destinations.length > 0) group.add(buildHighlights(destinations, accentHex, 0.2));
  }
  return group;
}

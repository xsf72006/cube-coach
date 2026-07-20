import type { Face } from '../core';

export interface FaceletInfo {
  cubie: [number, number, number];
  normal: [number, number, number];
  materialIndex: number; // BoxGeometry order: [+x, -x, +y, -y, +z, -z]
}

type Formula = (r: number, c: number) => [number, number, number];

const FACE_ORDER: Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];

const FORMULAS: Record<Face, { pos: Formula; normal: [number, number, number] }> = {
  U: { pos: (r, c) => [c - 1, 1, r - 1], normal: [0, 1, 0] },
  R: { pos: (r, c) => [1, 1 - r, 1 - c], normal: [1, 0, 0] },
  F: { pos: (r, c) => [c - 1, 1 - r, 1], normal: [0, 0, 1] },
  D: { pos: (r, c) => [c - 1, -1, 1 - r], normal: [0, -1, 0] },
  L: { pos: (r, c) => [-1, 1 - r, c - 1], normal: [-1, 0, 0] },
  B: { pos: (r, c) => [1 - c, 1 - r, -1], normal: [0, 0, -1] },
};

function materialIndexFor(normal: [number, number, number]): number {
  const [x, y, z] = normal;
  if (x === 1) return 0;
  if (x === -1) return 1;
  if (y === 1) return 2;
  if (y === -1) return 3;
  if (z === 1) return 4;
  return 5;
}

export const FACELET_INFO: FaceletInfo[] = FACE_ORDER.flatMap((face) => {
  const { pos, normal } = FORMULAS[face];
  return Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3), c = i % 3;
    return { cubie: pos(r, c), normal, materialIndex: materialIndexFor(normal) };
  });
});

export function cubieKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export const CUBIE_POSITIONS: [number, number, number][] = [];
for (let x = -1; x <= 1; x++)
  for (let y = -1; y <= 1; y++)
    for (let z = -1; z <= 1; z++)
      if (x !== 0 || y !== 0 || z !== 0) CUBIE_POSITIONS.push([x, y, z]);

export function faceAxis(face: Face): { axis: 0 | 1 | 2; sign: 1 | -1 } {
  switch (face) {
    case 'R': return { axis: 0, sign: 1 };
    case 'L': return { axis: 0, sign: -1 };
    case 'U': return { axis: 1, sign: 1 };
    case 'D': return { axis: 1, sign: -1 };
    case 'F': return { axis: 2, sign: 1 };
    case 'B': return { axis: 2, sign: -1 };
  }
}

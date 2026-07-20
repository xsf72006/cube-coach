import { describe, expect, it } from 'vitest';
import { Mesh, MeshLambertMaterial } from 'three';
import { alg, applyMoves, solvedState } from '../core';
import { STICKER_HEX, PLASTIC_HEX } from './colors';
import { FACELET_INFO, cubieKey } from './geometry';
import { buildCubeMeshes } from './cubeView';

const matColor = (mesh: Mesh, index: number) =>
  ((mesh.material as MeshLambertMaterial[])[index]).color.getHex();

describe('cubeView', () => {
  it('builds 26 cubies keyed by grid position', () => {
    const { group, byKey } = buildCubeMeshes();
    expect(group.children.length).toBe(26);
    expect(byKey.size).toBe(26);
    expect(byKey.get(cubieKey(1, 1, 1))).toBeDefined();
    expect(byKey.get(cubieKey(0, 0, 0))).toBeUndefined();
  });

  it('paints the solved state: every facelet shows its face color, hidden faces stay plastic', () => {
    const view = buildCubeMeshes();
    view.paint(solvedState());
    FACELET_INFO.forEach((info, i) => {
      const mesh = view.byKey.get(cubieKey(...info.cubie))!;
      const face = (['U', 'R', 'F', 'D', 'L', 'B'] as const)[Math.floor(i / 9)];
      expect(matColor(mesh, info.materialIndex)).toBe(STICKER_HEX[face]);
    });
    // an inward face of a corner cubie stays plastic: URF cubie's -x face
    const urf = view.byKey.get(cubieKey(1, 1, 1))!;
    expect(matColor(urf, 1)).toBe(PLASTIC_HEX);
  });

  it('repainting after a move changes exactly the stickers the move changes', () => {
    const view = buildCubeMeshes();
    view.paint(solvedState());
    const before = FACELET_INFO.map((info, i) =>
      matColor(view.byKey.get(cubieKey(...info.cubie))!, info.materialIndex));
    view.paint(applyMoves(solvedState(), alg('F')));
    const after = FACELET_INFO.map((info, i) =>
      matColor(view.byKey.get(cubieKey(...info.cubie))!, info.materialIndex));
    const changed = before.filter((c, i) => c !== after[i]).length;
    expect(changed).toBe(12); // 4 stickers per ring face x 3 rings move; F face itself permutes same-colored stickers
  });

  it('snap restores grid transforms after meshes are disturbed', () => {
    const view = buildCubeMeshes();
    const mesh = view.byKey.get(cubieKey(1, 1, 1))!;
    mesh.position.set(9, 9, 9);
    mesh.rotation.set(1, 1, 1);
    view.snap();
    expect(mesh.position.toArray()).toEqual([1, 1, 1]);
    expect(mesh.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
  });
});

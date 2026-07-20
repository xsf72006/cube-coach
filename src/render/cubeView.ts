import { BoxGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import type { CubeState } from '../core';
import { toStickers } from '../core';
import { PLASTIC_HEX, STICKER_HEX } from './colors';
import { CUBIE_POSITIONS, FACELET_INFO, cubieKey } from './geometry';

export interface CubeMeshes {
  group: Group;
  byKey: Map<string, Mesh>;
  paint(state: CubeState): void;
  snap(): void;
}

const CUBIE_SIZE = 0.94;

export function buildCubeMeshes(): CubeMeshes {
  const group = new Group();
  const byKey = new Map<string, Mesh>();
  const geometry = new BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE);

  for (const [x, y, z] of CUBIE_POSITIONS) {
    const materials = Array.from({ length: 6 }, () =>
      new MeshLambertMaterial({ color: PLASTIC_HEX }));
    const mesh = new Mesh(geometry, materials);
    mesh.position.set(x, y, z);
    mesh.name = cubieKey(x, y, z);
    mesh.userData.home = [x, y, z];
    byKey.set(mesh.name, mesh);
    group.add(mesh);
  }

  function paint(state: CubeState): void {
    for (const mesh of byKey.values()) {
      for (const material of mesh.material as MeshLambertMaterial[]) {
        material.color.setHex(PLASTIC_HEX);
      }
    }
    const stickers = toStickers(state);
    FACELET_INFO.forEach((info, i) => {
      const mesh = byKey.get(cubieKey(...info.cubie))!;
      (mesh.material as MeshLambertMaterial[])[info.materialIndex]
        .color.setHex(STICKER_HEX[stickers[i]]);
    });
  }

  function snap(): void {
    for (const mesh of byKey.values()) {
      const [x, y, z] = mesh.userData.home as [number, number, number];
      mesh.position.set(x, y, z);
      mesh.rotation.set(0, 0, 0);
      mesh.updateMatrix();
    }
  }

  return { group, byKey, paint, snap };
}

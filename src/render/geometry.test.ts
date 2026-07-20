import { describe, expect, it } from 'vitest';
import { cornerFacelet, edgeFacelet } from '../core';
import { CUBIE_POSITIONS, FACELET_INFO, cubieKey, faceAxis } from './geometry';

describe('geometry', () => {
  it('maps the URF corner facelets (U9,R1,F3) to cubie (1,1,1) with face normals', () => {
    const [u9, r1, f3] = cornerFacelet[0];
    expect(FACELET_INFO[u9]).toEqual({ cubie: [1, 1, 1], normal: [0, 1, 0], materialIndex: 2 });
    expect(FACELET_INFO[r1]).toEqual({ cubie: [1, 1, 1], normal: [1, 0, 0], materialIndex: 0 });
    expect(FACELET_INFO[f3]).toEqual({ cubie: [1, 1, 1], normal: [0, 0, 1], materialIndex: 4 });
  });

  it('every corner/edge slot maps its facelets to one shared cubie', () => {
    for (const triple of cornerFacelet) {
      const keys = new Set(triple.map((i) => cubieKey(...FACELET_INFO[i].cubie)));
      expect(keys.size).toBe(1);
    }
    for (const pair of edgeFacelet) {
      const keys = new Set(pair.map((i) => cubieKey(...FACELET_INFO[i].cubie)));
      expect(keys.size).toBe(1);
    }
  });

  it('face blocks share a normal and fixed coordinate; (cubie,normal) pairs are unique', () => {
    const seen = new Set<string>();
    for (let f = 0; f < 6; f++) {
      const block = FACELET_INFO.slice(f * 9, f * 9 + 9);
      const n = JSON.stringify(block[0].normal);
      for (const info of block) {
        expect(JSON.stringify(info.normal)).toBe(n);
        expect(info.cubie.every((c) => c >= -1 && c <= 1)).toBe(true);
        const key = `${cubieKey(...info.cubie)}|${n}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
    expect(seen.size).toBe(54);
  });

  it('has 26 cubie positions (no hidden core cubie)', () => {
    expect(CUBIE_POSITIONS.length).toBe(26);
    expect(CUBIE_POSITIONS.some(([x, y, z]) => x === 0 && y === 0 && z === 0)).toBe(false);
  });

  it('faceAxis matches the coordinate frame', () => {
    expect(faceAxis('U')).toEqual({ axis: 1, sign: 1 });
    expect(faceAxis('D')).toEqual({ axis: 1, sign: -1 });
    expect(faceAxis('R')).toEqual({ axis: 0, sign: 1 });
    expect(faceAxis('L')).toEqual({ axis: 0, sign: -1 });
    expect(faceAxis('F')).toEqual({ axis: 2, sign: 1 });
    expect(faceAxis('B')).toEqual({ axis: 2, sign: -1 });
  });
});

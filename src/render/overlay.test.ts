import { describe, expect, it } from 'vitest';
import { Group, Mesh } from 'three';
import { alg, applyMoves, edgeFacelet, solvedState } from '../core';
import { buildArrow, buildHighlights, faceletsOfPieces } from './overlay';

describe('overlay', () => {
  it('faceletsOfPieces finds the DF edge at home on a solved cube', () => {
    const facelets = faceletsOfPieces(solvedState(), [{ kind: 'edge', piece: 5 }]);
    expect(facelets).toEqual([...edgeFacelet[5]]);
  });

  it('tracks a piece after it moves', () => {
    const s = applyMoves(solvedState(), alg('F')); // F sends DF -> FL slot (9)
    const facelets = faceletsOfPieces(s, [{ kind: 'edge', piece: 5 }]);
    expect(facelets).toEqual([...edgeFacelet[9]]);
  });

  it('corner refs produce three facelets', () => {
    expect(faceletsOfPieces(solvedState(), [{ kind: 'corner', piece: 4 }]).length).toBe(3);
  });

  it('buildHighlights makes one quad per facelet offset along its normal', () => {
    const group = buildHighlights([8, 9, 20], 0x9c4631);
    expect(group.children.length).toBe(3);
    const first = group.children[0] as Mesh;
    // facelet 8 = U9 at cubie (1,1,1), normal +y: sits above the sticker
    expect(first.position.y).toBeCloseTo(1.51);
  });

  it('buildArrow returns an arc + head positioned off the turning face', () => {
    const arrow = buildArrow({ face: 'U', turns: 1 }, 0x9c4631);
    expect(arrow).toBeInstanceOf(Group);
    expect(arrow.children.length).toBe(2);
    expect(arrow.position.y).toBeCloseTo(1.75);
    const flipped = buildArrow({ face: 'U', turns: 3 }, 0x9c4631);
    expect(flipped.scale.x * arrow.scale.x).toBeLessThan(0); // mirrored directions
  });
});

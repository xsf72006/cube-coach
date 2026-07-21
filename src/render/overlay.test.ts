import { describe, expect, it } from 'vitest';
import { Group, Mesh } from 'three';
import { alg, applyMoves, edgeFacelet, solvedState, type Step } from '../core';
import { buildArrow, buildGuide, buildHighlights, destinationFacelets, faceletsOfPieces } from './overlay';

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

  it('buildGuide includes the arrow only in full mode', () => {
    const step: Step = {
      move: { face: 'U', turns: 1 },
      reasonKey: 'cross.align',
      caseKey: 'cross.petal',
      targetPieces: [{ kind: 'edge', piece: 5 }],
    };
    const full = buildGuide(step, solvedState(), 'full', 0x9c4631);
    const targets = buildGuide(step, solvedState(), 'targets', 0x9c4631);
    expect(full.children.length).toBe(2);    // highlights group + arrow group
    expect(targets.children.length).toBe(1); // highlights only (piece already at home, no destination gap)
  });

  it('buildGuide tags the arrow subgroup so targets-mode has no tappable arrow', () => {
    const step: Step = {
      move: { face: 'U', turns: 1 },
      reasonKey: 'cross.align',
      caseKey: 'cross.petal',
      targetPieces: [{ kind: 'edge', piece: 5 }],
    };
    const full = buildGuide(step, solvedState(), 'full', 0x9c4631);
    const arrow = full.children.find((c) => c.userData.isArrow);
    expect(arrow).toBeDefined();
    const targets = buildGuide(step, solvedState(), 'targets', 0x9c4631);
    expect(targets.children.some((c) => c.userData.isArrow)).toBe(false);
  });

  it('destinationFacelets returns a piece\'s home-slot facelets', () => {
    expect(destinationFacelets([{ kind: 'edge', piece: 5 }])).toEqual([...edgeFacelet[5]]);
  });

  it('targets mode adds a dim destination highlight when the piece is away from home', () => {
    const step: Step = {
      move: { face: 'U', turns: 1 },
      reasonKey: 'cross.align',
      caseKey: 'cross.petal',
      targetPieces: [{ kind: 'edge', piece: 5 }],
    };
    const moved = applyMoves(solvedState(), alg('F')); // F sends DF (piece 5) -> FL slot (9)
    const targets = buildGuide(step, moved, 'targets', 0x9c4631);
    expect(targets.children.length).toBe(2); // current-position highlights + destination highlights
  });
});

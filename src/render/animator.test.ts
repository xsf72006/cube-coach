import { describe, expect, it } from 'vitest';
import { MeshLambertMaterial, type Mesh } from 'three';
import { alg, applyMoves, solvedState } from '../core';
import { buildCubeMeshes } from './cubeView';
import { createAnimator } from './animator';
import { cubieKey } from './geometry';
import { STICKER_HEX } from './colors';

const matColor = (mesh: Mesh, index: number) =>
  ((mesh.material as MeshLambertMaterial[])[index]).color.getHex();

describe('animator', () => {
  it('animates a queued move then snaps and repaints', () => {
    const view = buildCubeMeshes();
    view.paint(solvedState());
    const anim = createAnimator(view);
    const after = applyMoves(solvedState(), alg('F'));
    anim.enqueue({ face: 'F', turns: 1 }, after);
    expect(anim.isBusy()).toBe(true);

    anim.tick(80); // mid-animation: layer meshes have left their grid transforms
    const urf = view.byKey.get(cubieKey(1, 1, 1))!;
    expect(urf.position.toArray()).not.toEqual([1, 1, 1]);

    anim.tick(200); // past 160ms total: complete
    expect(anim.isBusy()).toBe(false);
    expect(urf.position.toArray()).toEqual([1, 1, 1]); // snapped back
    // repainted from `after`: U bottom row now shows L color (orange)
    const uBottom = view.byKey.get(cubieKey(0, 1, 1))!;
    expect(matColor(uBottom, 2)).toBe(STICKER_HEX.L);
  });

  it('runs queued moves in order and only touches the moving layer', () => {
    const view = buildCubeMeshes();
    view.paint(solvedState());
    const anim = createAnimator(view);
    const s1 = applyMoves(solvedState(), alg('R'));
    const s2 = applyMoves(solvedState(), alg('R U'));
    anim.enqueue({ face: 'R', turns: 1 }, s1);
    anim.enqueue({ face: 'U', turns: 1 }, s2);

    anim.tick(80); // during R: a non-R cubie must be untouched
    const dbl = view.byKey.get(cubieKey(-1, -1, -1))!;
    expect(dbl.position.toArray()).toEqual([-1, -1, -1]);

    anim.tick(1000); // finish R, start+finish is NOT automatic: tick again
    anim.tick(1000);
    expect(anim.isBusy()).toBe(false);
  });

  it('tick with an empty queue is a no-op', () => {
    const view = buildCubeMeshes();
    const anim = createAnimator(view);
    expect(() => anim.tick(16)).not.toThrow();
    expect(anim.isBusy()).toBe(false);
  });

  it('clear cancels the in-flight job and drops the queue', () => {
    const view = buildCubeMeshes();
    view.paint(solvedState());
    const anim = createAnimator(view);
    anim.enqueue({ face: 'F', turns: 1 }, applyMoves(solvedState(), alg('F')));
    anim.enqueue({ face: 'U', turns: 1 }, applyMoves(solvedState(), alg('F U')));
    anim.tick(80);
    anim.clear();
    expect(anim.isBusy()).toBe(false);
    const urf = view.byKey.get(cubieKey(1, 1, 1))!;
    const frozen = urf.position.toArray();
    anim.tick(500); // no-op after clear: nothing moves, nothing repaints
    expect(urf.position.toArray()).toEqual(frozen);
  });
});

import { describe, expect, it } from 'vitest';
import { resolveDrag } from './input';

describe('resolveDrag', () => {
  const F: [number, number, number] = [0, 0, 1];
  const U: [number, number, number] = [0, 1, 0];
  const R: [number, number, number] = [1, 0, 0];
  it('front face, top-right cubie, drag up -> R', () => {
    expect(resolveDrag([1, 1, 1], F, [0, 1, 0])).toEqual({ face: 'R', turns: 1 });
  });
  it('front face, top-left cubie, drag up -> L counterclockwise', () => {
    expect(resolveDrag([-1, 1, 1], F, [0, 1, 0])).toEqual({ face: 'L', turns: 3 });
  });
  it('front face, top row, drag right -> U counterclockwise', () => {
    expect(resolveDrag([0, 1, 1], F, [1, 0, 0])).toEqual({ face: 'U', turns: 3 });
  });
  it('front face, bottom row, drag left -> D counterclockwise', () => {
    expect(resolveDrag([0, -1, 1], F, [-1, 0, 0])).toEqual({ face: 'D', turns: 3 });
  });
  it('top face, right column, drag toward viewer -> R counterclockwise', () => {
    expect(resolveDrag([1, 1, 0], U, [0, 0, 1])).toEqual({ face: 'R', turns: 3 });
  });
  it('right face, drag up along back column -> B clockwise', () => {
    expect(resolveDrag([1, 1, -1], R, [0, 1, 0])).toEqual({ face: 'B', turns: 1 });
  });
  it('middle-slice drags return null', () => {
    expect(resolveDrag([0, 0, 1], F, [0, 1, 0])).toBeNull(); // front center, vertical drag
    expect(resolveDrag([0, 1, 1], F, [0, 1, 0])).toBeNull(); // top-middle, vertical -> M slice
  });
  it('degenerate drag (parallel to normal) returns null', () => {
    expect(resolveDrag([1, 1, 1], F, [0, 0, 1])).toBeNull();
  });
});

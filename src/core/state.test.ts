import { describe, expect, it } from 'vitest';
import { cloneState, isSolved, solvedState, statesEqual } from './state';

describe('state', () => {
  it('solved state is the identity arrangement', () => {
    const s = solvedState();
    expect(s.cp).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(s.co).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(s.ep).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(s.eo).toEqual(new Array(12).fill(0));
    expect(isSolved(s)).toBe(true);
  });

  it('clone is deep and equality works', () => {
    const a = solvedState();
    const b = cloneState(a);
    b.cp[0] = 3;
    expect(a.cp[0]).toBe(0);
    expect(statesEqual(a, solvedState())).toBe(true);
    expect(statesEqual(a, b)).toBe(false);
    expect(isSolved(b)).toBe(false);
  });
});

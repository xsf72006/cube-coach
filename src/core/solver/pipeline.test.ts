import { describe, expect, it } from 'vitest';
import { isSolved, solvedState } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { STAGES, hintSession, nextStep, solve } from './index';

describe('solver pipeline', () => {
  it('solves 1000 random scrambles, honoring every stage goal at its boundary', () => {
    for (const start of randomStates(1000, 10000)) {
      let state = start;
      const solution = solve(start);
      expect(solution.length).toBe(STAGES.length);
      solution.forEach((stage, i) => {
        state = applyMoves(state, stage.steps.map((st) => st.move));
        expect(STAGES[i].goal(state), `${STAGES[i].key} boundary`).toBe(true);
      });
      expect(isSolved(state)).toBe(true);
    }
  });

  it('nextStep returns null on solved and a first step from any scramble', () => {
    expect(nextStep(solvedState())).toBeNull();
    const [start] = randomStates(1, 99);
    const step = nextStep(start);
    expect(step).not.toBeNull();
    // Following hints one at a time must eventually solve the cube.
    let s = start;
    for (let i = 0; i < 500; i++) {
      const st = nextStep(s);
      if (st === null) break;
      s = applyMoves(s, [st.move]);
    }
    expect(isSolved(s)).toBe(true);
  });

  it('interleaved hintSession instances solve independently without clobbering each other', () => {
    // Regression test: the shared-global cache previously used by nextStep
    // let two concurrently-progressing solves stomp on each other's cached
    // plan, degrading to re-derivation-from-scratch every call — which can
    // fail to terminate (see yellowCornersOrient.ts / index.ts commit
    // history). Drive two independent scrambles through two independent
    // sessions, advancing them in strict alternation, and confirm both
    // still reach solved.
    const [a] = randomStates(1, 99);
    const [b] = randomStates(1, 12345);
    const sessionA = hintSession();
    const sessionB = hintSession();
    let stateA = a;
    let stateB = b;
    let doneA = false;
    let doneB = false;
    for (let i = 0; i < 500; i++) {
      if (!doneA) {
        const st = sessionA.next(stateA);
        if (st === null) doneA = true;
        else stateA = applyMoves(stateA, [st.move]);
      }
      if (!doneB) {
        const st = sessionB.next(stateB);
        if (st === null) doneB = true;
        else stateB = applyMoves(stateB, [st.move]);
      }
      if (doneA && doneB) break;
    }
    expect(isSolved(stateA)).toBe(true);
    expect(isSolved(stateB)).toBe(true);
  });
});

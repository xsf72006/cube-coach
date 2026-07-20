import { describe, expect, it } from 'vitest';
import { isSolved, solvedState } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { STAGES, nextStep, solve } from './index';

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
});

import { describe, expect, it } from 'vitest';
import { CASE_KEYS, CASE_RECIPES } from '../types';
import { solvedState } from '../state';
import { applyMoves, alg } from '../moves';
import { randomStates } from '../testing/random';
import { solve } from './index';

describe('case tagging', () => {
  it('every recipe is a non-empty list of reason keys', () => {
    for (const key of CASE_KEYS) {
      expect(CASE_RECIPES[key].length, key).toBeGreaterThan(0);
    }
  });

  it('every emitted step carries a case whose recipe contains its reason', () => {
    for (const start of randomStates(200, 4000)) {
      for (const stage of solve(start)) {
        for (const step of stage.steps) {
          expect(CASE_KEYS).toContain(step.caseKey);
          expect(CASE_RECIPES[step.caseKey], step.caseKey).toContain(step.reasonKey);
        }
      }
    }
  });

  it('a deterministic scramble set reaches all 20 cases', () => {
    const seen = new Set<string>();
    for (const start of randomStates(400, 5000)) {
      for (const stage of solve(start)) {
        for (const step of stage.steps) seen.add(step.caseKey);
      }
    }
    expect([...seen].sort()).toEqual([...CASE_KEYS].sort());
  });

  it('a white edge parked on top with white up is tagged as a petal', () => {
    // F2 from solved swaps DF <-> UF without flipping orientation: the white
    // edge sits at UF, white facing up, directly above its home. Only step
    // needed: drop it.
    const state = applyMoves(solvedState(), alg('F2'));
    const { steps } = solve(state)[0];
    expect(steps.length).toBe(1);
    expect(steps[0].caseKey).toBe('cross.petal');
    expect(steps[0].reasonKey).toBe('cross.drop');
  });
});

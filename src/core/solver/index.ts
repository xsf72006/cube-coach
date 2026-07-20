import type { CubeState, Step } from '../types';
import { isSolved, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { crossSolved, f2lSolved, firstLayerSolved, yellowCornersPlaced, yellowCrossSolved, yellowEdgesSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';
import { yellowEdges } from './yellowEdges';
import { yellowCornersPos } from './yellowCornersPos';
import { yellowCornersOrient } from './yellowCornersOrient';
import type { StageResult } from './whiteCross';

export type StageKey =
  | 'whiteCross' | 'whiteCorners' | 'middleEdges' | 'yellowCross'
  | 'yellowEdges' | 'yellowCornersPos' | 'yellowCornersOrient';

export interface Stage {
  key: StageKey;
  solve: (s: CubeState) => StageResult;
  goal: (s: CubeState) => boolean;
}

export const STAGES: Stage[] = [
  { key: 'whiteCross', solve: whiteCross, goal: crossSolved },
  { key: 'whiteCorners', solve: whiteCorners, goal: firstLayerSolved },
  { key: 'middleEdges', solve: middleEdges, goal: f2lSolved },
  { key: 'yellowCross', solve: yellowCross, goal: yellowCrossSolved },
  { key: 'yellowEdges', solve: yellowEdges, goal: yellowEdgesSolved },
  { key: 'yellowCornersPos', solve: yellowCornersPos, goal: yellowCornersPlaced },
  { key: 'yellowCornersOrient', solve: yellowCornersOrient, goal: isSolved },
];

/** Full layer-by-layer solution from any legal state, grouped by stage. */
export function solve(start: CubeState): { key: StageKey; steps: Step[] }[] {
  let state = start;
  return STAGES.map((stage) => {
    const result = stage.solve(state);
    state = result.state;
    if (!stage.goal(state)) throw new Error(`stage ${stage.key} missed its goal`);
    return { key: stage.key, steps: result.steps };
  });
}

// A stage's move list is only a *valid* solution when its steps are applied
// in full, back to back: several stages use conjugate-style algorithms
// (e.g. whiteCross's LIFT, yellowCornersOrient's TWIST) whose intermediate
// moves transiently disturb other already-solved pieces of the same stage
// and only self-restore once the whole block has run. If the hint walker
// re-derived a fresh plan from scratch after every single returned move, it
// could catch its own algorithm mid-disturbance and "fix" the wrong piece
// next — for at least one real scramble this produces an exact repeating
// cycle that never reaches solved. So each session instead remembers the
// plan it handed out and walks it one step at a time, only re-deriving when
// the caller's state no longer matches where that plan expected to be (a
// fresh scramble, or a stage boundary once the cached plan runs out).
export interface HintSession { next(state: CubeState): Step | null }

/** Create an isolated hint-walking session (its own cached plan, not shared
 *  with any other session). Use one per cube being solved. */
export function hintSession(): HintSession {
  let cachedPlan: { afterState: CubeState; remaining: Step[] } | null = null;
  return {
    next(state: CubeState): Step | null {
      if (cachedPlan && statesEqual(cachedPlan.afterState, state) && cachedPlan.remaining.length > 0) {
        const [next, ...rest] = cachedPlan.remaining;
        cachedPlan = { afterState: applyMoves(state, [next.move]), remaining: rest };
        return next;
      }
      cachedPlan = null;
      for (const stage of STAGES) {
        if (stage.goal(state)) continue;
        const { steps } = stage.solve(state);
        if (steps.length > 0) {
          const [next, ...rest] = steps;
          cachedPlan = { afterState: applyMoves(state, [next.move]), remaining: rest };
          return next;
        }
      }
      return null;
    },
  };
}

/** Convenience single-session wrapper. Single sequential session ONLY —
 *  interleaving two solves through this default session degrades to
 *  re-derivation and can fail to terminate. Use hintSession() per cube. */
const defaultSession = hintSession();
export function nextStep(state: CubeState): Step | null { return defaultSession.next(state); }

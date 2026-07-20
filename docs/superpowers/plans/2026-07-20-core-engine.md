# Cube Coach Core Engine Implementation Plan (Plan 1 of 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `src/core/` — the pure-TypeScript cube model, move engine, scrambler, and layer-by-layer teaching solver that powers tutorial guidance and exercise hints.

**Architecture:** Cubie-based state (8 corners with 3 orientations, 12 edges with 2 orientations, fixed centers) with Kociemba-style permutation move tables. The solver is a pipeline of 7 stage functions, each emitting `Step = { move, reasonKey, targetPieces }` and each verified by property tests over seeded random scrambles. No rendering, no React — this plan produces a fully tested headless library.

**Tech Stack:** TypeScript (strict), vitest. Zero runtime dependencies in `src/core/`.

**Sequencing:** This is Plan 1 of 3 for the spec at `docs/superpowers/specs/2026-07-20-cube-coach-design.md`. Plan 2 (render layer + exercise mode shell) and Plan 3 (tutorial mode, i18n, polish, deploy) follow after this plan completes.

## Global Constraints

- `src/core/` has **zero runtime dependencies** and never imports from `render/` or `app/`.
- TypeScript `strict: true`; no `any` outside test helpers.
- Move notation strings ("R U R' U'") appear ONLY inside core internals and tests — never in UI copy (spec: notation is never shown to learners).
- The word "Rubik" must not appear in any product-facing string, file name, or package name.
- Frame convention (fixed centers): **U=yellow, D=white, F=green, B=blue, R=red, L=orange**. Colors are named by their home face (`Face` doubles as color id).
- Piece numbering: a piece's id = its solved slot index. Corners `URF=0, UFL=1, ULB=2, UBR=3, DFR=4, DLF=5, DBL=6, DRB=7`. Edges `UR=0, UF=1, UL=2, UB=3, DR=4, DF=5, DL=6, DB=7, FR=8, FL=9, BL=10, BR=11`.
- All solver inputs are legal states (reachable from solved). Stage solvers throw `Error` on guard exhaustion rather than looping forever.
- Tests must be deterministic: random states always come from the seeded RNG helper, never `Math.random`.
- Commit after every task (messages given per task).

---

## File Structure

```
cube-coach/
  package.json            # private, type: module, scripts: test / test:watch
  tsconfig.json           # strict, ES2022, bundler resolution
  vitest.config.ts
  .gitignore
  src/core/
    types.ts              # Face, Move, CubeState, Step, PieceRef, slot name tables
    state.ts              # solvedState, cloneState, statesEqual, isSolved
    moves.ts              # base move tables, applyMove, applyMoves, invertMoves, alg()
    stickers.ts           # cubie state -> 54 stickers and back (facelet tables)
    scramble.ts           # random-move scrambler (rng injected, no repeated face)
    testing/seededRng.ts  # mulberry32 (used by tests only)
    testing/random.ts     # randomStates(count, seed) via scramble (tests only)
    solver/steps.ts       # Ctx, push, findEdge, findCorner, uTurns
    solver/goals.ts       # stage goal predicates (crossSolved ... isSolved chain)
    solver/whiteCross.ts
    solver/whiteCorners.ts
    solver/middleEdges.ts
    solver/yellowCross.ts
    solver/yellowEdges.ts
    solver/yellowCornersPos.ts
    solver/yellowCornersOrient.ts
    solver/index.ts       # STAGES pipeline, solve(), nextStep()
  src/core/**/*.test.ts   # colocated vitest tests
```

Each stage solver is one file with one exported function — small enough to hold in context, testable alone, and later mapped 1:1 to tutorial curriculum stages.

---

### Task 1: Scaffold, types, and solved state

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`
- Create: `src/core/types.ts`, `src/core/state.ts`
- Test: `src/core/state.test.ts`

**Interfaces:**
- Produces: `Face`, `Move`, `CubeState`, `PieceRef`, `Step`, `CORNERS`, `EDGES` (types.ts); `solvedState(): CubeState`, `cloneState(s)`, `statesEqual(a,b)`, `isSolved(s)` (state.ts). All later tasks consume these.

- [ ] **Step 1: Scaffold the project**

```bash
cd /Users/sefer/projects/cube-coach
npm init -y
npm pkg set type=module private=true name=cube-coach version=0.1.0
npm pkg set scripts.test="vitest run" scripts.test:watch="vitest"
npm i -D typescript vitest
printf 'node_modules/\ndist/\n' > .gitignore
```

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": false,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['src/**/*.test.ts'] } });
```

- [ ] **Step 2: Write the failing test**

`src/core/state.test.ts`:

```ts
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
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/core/state.test.ts`
Expected: FAIL — cannot resolve `./state`.

- [ ] **Step 4: Implement types and state**

`src/core/types.ts`:

```ts
export type Face = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';

/** turns = clockwise quarter turns (3 === counterclockwise). */
export interface Move { face: Face; turns: 1 | 2 | 3 }

export const CORNERS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
export const EDGES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'] as const;

/**
 * cp[slot] = corner piece occupying that slot; co[slot] = its twist (0..2).
 * ep/eo the same for edges (eo 0..1). Piece id = its solved slot index.
 * Centers are fixed: U=yellow, D=white, F=green, B=blue, R=red, L=orange.
 */
export interface CubeState { cp: number[]; co: number[]; ep: number[]; eo: number[] }

export interface PieceRef { kind: 'edge' | 'corner'; piece: number }

/** One solver move plus what the UI needs to teach it. */
export interface Step { move: Move; reasonKey: string; targetPieces: PieceRef[] }
```

`src/core/state.ts`:

```ts
import type { CubeState } from './types';

export function solvedState(): CubeState {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: new Array(12).fill(0),
  };
}

export function cloneState(s: CubeState): CubeState {
  return { cp: [...s.cp], co: [...s.co], ep: [...s.ep], eo: [...s.eo] };
}

export function statesEqual(a: CubeState, b: CubeState): boolean {
  const eq = (x: number[], y: number[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  return eq(a.cp, b.cp) && eq(a.co, b.co) && eq(a.ep, b.ep) && eq(a.eo, b.eo);
}

export function isSolved(s: CubeState): boolean {
  return statesEqual(s, solvedState());
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/core/state.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(core): scaffold project, cube types and solved state"
```

---

### Task 2: Move engine

**Files:**
- Create: `src/core/moves.ts`
- Test: `src/core/moves.test.ts`

**Interfaces:**
- Consumes: `CubeState`, `Move`, `Face` (Task 1).
- Produces: `applyMove(s, m): CubeState`, `applyMoves(s, ms): CubeState`, `invertMoves(ms): Move[]`, `alg(str): Move[]` (parses `"R U2 F'"`), `moveToString(m)/movesToString(ms)`. Every later task consumes `applyMove`/`applyMoves`/`alg`.

- [ ] **Step 1: Write the failing test**

`src/core/moves.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isSolved, solvedState, statesEqual } from './state';
import { alg, applyMoves, invertMoves, movesToString } from './moves';
import type { Face } from './types';

const FACES: Face[] = ['U', 'D', 'F', 'B', 'R', 'L'];

describe('moves', () => {
  it('any face applied four times is identity', () => {
    for (const face of FACES) {
      const s = applyMoves(solvedState(), alg(`${face} ${face} ${face} ${face}`));
      expect(isSolved(s), `${face}x4`).toBe(true);
    }
  });

  it('half turn equals two quarter turns', () => {
    for (const face of FACES) {
      const a = applyMoves(solvedState(), alg(`${face}2`));
      const b = applyMoves(solvedState(), alg(`${face} ${face}`));
      expect(statesEqual(a, b), face).toBe(true);
    }
  });

  it('sexy move has order 6', () => {
    let s = solvedState();
    for (let i = 0; i < 6; i++) s = applyMoves(s, alg("R U R' U'"));
    expect(isSolved(s)).toBe(true);
    s = applyMoves(solvedState(), alg("R U R' U'"));
    expect(isSolved(s)).toBe(false);
  });

  it('a sequence composed with its inverse is identity', () => {
    const seq = alg("R U2 F' D L2 B U' R2");
    const s = applyMoves(applyMoves(solvedState(), seq), invertMoves(seq));
    expect(isSolved(s)).toBe(true);
  });

  it('alg round-trips through movesToString', () => {
    const seq = alg("R U2 F' D");
    expect(movesToString(seq)).toBe("R U2 F' D");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/moves.test.ts`
Expected: FAIL — cannot resolve `./moves`.

- [ ] **Step 3: Implement the move engine**

`src/core/moves.ts` — the six base tables are the standard cubie permutation definitions (Kociemba convention: `new[i] = old[table[i]]`, orientation added modulo 3/2):

```ts
import type { CubeState, Face, Move } from './types';
import { cloneState } from './state';

interface MoveDef { cp: number[]; co: number[]; ep: number[]; eo: number[] }

const DEFS: Record<Face, MoveDef> = {
  U: {
    cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: new Array(12).fill(0),
  },
  D: {
    cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: new Array(12).fill(0),
  },
  R: {
    cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2],
    ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: new Array(12).fill(0),
  },
  L: {
    cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0],
    ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: new Array(12).fill(0),
  },
  F: {
    cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0],
    ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  },
  B: {
    cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1],
    ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
  },
};

function applyQuarter(s: CubeState, d: MoveDef): CubeState {
  const n = cloneState(s);
  for (let i = 0; i < 8; i++) {
    n.cp[i] = s.cp[d.cp[i]];
    n.co[i] = (s.co[d.cp[i]] + d.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    n.ep[i] = s.ep[d.ep[i]];
    n.eo[i] = (s.eo[d.ep[i]] + d.eo[i]) % 2;
  }
  return n;
}

export function applyMove(s: CubeState, m: Move): CubeState {
  let out = s;
  for (let i = 0; i < m.turns; i++) out = applyQuarter(out, DEFS[m.face]);
  return out;
}

export function applyMoves(s: CubeState, ms: Move[]): CubeState {
  return ms.reduce(applyMove, s);
}

export function invertMoves(ms: Move[]): Move[] {
  return [...ms].reverse().map((m) => ({ face: m.face, turns: (4 - m.turns) as 1 | 2 | 3 }));
}

/** Parse internal notation, e.g. "R U2 F'". Never shown in UI. */
export function alg(str: string): Move[] {
  return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
    const face = tok[0] as Face;
    if (!'UDFBRL'.includes(face)) throw new Error(`bad move token: ${tok}`);
    const suffix = tok.slice(1);
    const turns = suffix === '' ? 1 : suffix === '2' ? 2 : suffix === "'" ? 3 : null;
    if (turns === null) throw new Error(`bad move token: ${tok}`);
    return { face, turns };
  });
}

export function moveToString(m: Move): string {
  return m.face + (m.turns === 1 ? '' : m.turns === 2 ? '2' : "'");
}

export function movesToString(ms: Move[]): string {
  return ms.map(moveToString).join(' ');
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/moves.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): move engine with permutation tables and alg parser"
```

---

### Task 3: Sticker view

**Files:**
- Create: `src/core/stickers.ts`
- Test: `src/core/stickers.test.ts`

**Interfaces:**
- Consumes: `CubeState`, `Face` (Task 1), `applyMoves`/`alg` (Task 2).
- Produces: `toStickers(s): Face[]` (54 entries, face order U,R,F,D,L,B, row-major 9 per face; values are home-face color ids), `fromStickers(st): CubeState`, `cornerColor`/`edgeColor` tables (consumed by the solver for piece-color lookups), `EDGE_COLORS` alias. Plan 2's renderer consumes `toStickers`.

- [ ] **Step 1: Write the failing test**

`src/core/stickers.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from './state';
import { alg, applyMoves } from './moves';
import { fromStickers, toStickers } from './stickers';

describe('stickers', () => {
  it('solved cube shows nine of each color in face blocks', () => {
    const st = toStickers(solvedState());
    expect(st.length).toBe(54);
    const order = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
    order.forEach((face, fi) => {
      for (let i = 0; i < 9; i++) expect(st[fi * 9 + i]).toBe(face);
    });
  });

  it('after F: U bottom row shows L color, D top row shows R color', () => {
    const st = toStickers(applyMoves(solvedState(), alg('F')));
    expect(st.slice(6, 9)).toEqual(['L', 'L', 'L']);
    expect(st.slice(27, 30)).toEqual(['R', 'R', 'R']);
  });

  it('round-trips cubie state through stickers on random-ish sequences', () => {
    const s = applyMoves(solvedState(), alg("R U2 F' L D B2 U R' F D2 L' B"));
    expect(statesEqual(fromStickers(toStickers(s)), s)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/stickers.test.ts`
Expected: FAIL — cannot resolve `./stickers`.

- [ ] **Step 3: Implement sticker mapping**

`src/core/stickers.ts` — facelet indices use face offsets U=0, R=9, F=18, D=27, L=36, B=45 (row-major within each face):

```ts
import type { CubeState, Face } from './types';

/** cornerColor[piece] = the piece's sticker colors in orientation order. */
export const cornerColor: [Face, Face, Face][] = [
  ['U', 'R', 'F'], ['U', 'F', 'L'], ['U', 'L', 'B'], ['U', 'B', 'R'],
  ['D', 'F', 'R'], ['D', 'L', 'F'], ['D', 'B', 'L'], ['D', 'R', 'B'],
];
export const edgeColor: [Face, Face][] = [
  ['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'],
  ['D', 'R'], ['D', 'F'], ['D', 'L'], ['D', 'B'],
  ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R'],
];
export const EDGE_COLORS = edgeColor;

/** cornerFacelet[slot] = the 3 absolute sticker indices of that slot. */
const cornerFacelet: [number, number, number][] = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const edgeFacelet: [number, number][] = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CENTERS: [number, Face][] = [[4, 'U'], [13, 'R'], [22, 'F'], [31, 'D'], [40, 'L'], [49, 'B']];

export function toStickers(s: CubeState): Face[] {
  const st = new Array<Face>(54);
  for (const [idx, face] of CENTERS) st[idx] = face;
  for (let slot = 0; slot < 8; slot++) {
    const piece = s.cp[slot], ori = s.co[slot];
    for (let n = 0; n < 3; n++) st[cornerFacelet[slot][(n + ori) % 3]] = cornerColor[piece][n];
  }
  for (let slot = 0; slot < 12; slot++) {
    const piece = s.ep[slot], ori = s.eo[slot];
    for (let n = 0; n < 2; n++) st[edgeFacelet[slot][(n + ori) % 2]] = edgeColor[piece][n];
  }
  return st;
}

export function fromStickers(st: Face[]): CubeState {
  const cp = new Array(8).fill(-1), co = new Array(8).fill(0);
  const ep = new Array(12).fill(-1), eo = new Array(12).fill(0);
  for (let slot = 0; slot < 8; slot++) {
    const got = cornerFacelet[slot].map((i) => st[i]);
    outer: for (let piece = 0; piece < 8; piece++) {
      for (let ori = 0; ori < 3; ori++) {
        if (cornerColor[piece].every((c, n) => got[(n + ori) % 3] === c)) {
          cp[slot] = piece; co[slot] = ori; break outer;
        }
      }
    }
    if (cp[slot] < 0) throw new Error(`unrecognized corner at slot ${slot}`);
  }
  for (let slot = 0; slot < 12; slot++) {
    const got = edgeFacelet[slot].map((i) => st[i]);
    outer: for (let piece = 0; piece < 12; piece++) {
      for (let ori = 0; ori < 2; ori++) {
        if (edgeColor[piece].every((c, n) => got[(n + ori) % 2] === c)) {
          ep[slot] = piece; eo[slot] = ori; break outer;
        }
      }
    }
    if (ep[slot] < 0) throw new Error(`unrecognized edge at slot ${slot}`);
  }
  return { cp, co, ep, eo };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/stickers.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): sticker view with facelet mapping and round-trip"
```

---

### Task 4: Scrambler and seeded test RNG

**Files:**
- Create: `src/core/scramble.ts`, `src/core/testing/seededRng.ts`, `src/core/testing/random.ts`
- Test: `src/core/scramble.test.ts`

**Interfaces:**
- Consumes: `Move`, `Face` (Task 1), `applyMoves`/`invertMoves` (Task 2).
- Produces: `scramble(rng, length?): Move[]` (app passes `Math.random`); `mulberry32(seed): () => number`; `randomStates(count, seedBase?): CubeState[]` — every solver task's property tests consume `randomStates`.

- [ ] **Step 1: Write the failing test**

`src/core/scramble.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isSolved, solvedState } from './state';
import { applyMoves, invertMoves } from './moves';
import { scramble } from './scramble';
import { mulberry32 } from './testing/seededRng';
import { randomStates } from './testing/random';

describe('scramble', () => {
  it('produces 20-25 moves with no consecutive same-face moves', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ms = scramble(mulberry32(seed));
      expect(ms.length).toBeGreaterThanOrEqual(20);
      expect(ms.length).toBeLessThanOrEqual(25);
      for (let i = 1; i < ms.length; i++) expect(ms[i].face).not.toBe(ms[i - 1].face);
    }
  });

  it('is deterministic for a given rng seed', () => {
    expect(scramble(mulberry32(7))).toEqual(scramble(mulberry32(7)));
  });

  it('scramble then inverse returns to solved', () => {
    const ms = scramble(mulberry32(42));
    const s = applyMoves(applyMoves(solvedState(), ms), invertMoves(ms));
    expect(isSolved(s)).toBe(true);
  });

  it('randomStates yields distinct unsolved legal-by-construction states', () => {
    const states = randomStates(5, 100);
    expect(states.length).toBe(5);
    for (const s of states) expect(isSolved(s)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/scramble.test.ts`
Expected: FAIL — cannot resolve `./scramble`.

- [ ] **Step 3: Implement scrambler and helpers**

`src/core/scramble.ts`:

```ts
import type { Face, Move } from './types';

const FACES: Face[] = ['U', 'D', 'F', 'B', 'R', 'L'];

/** Random-move scramble: 20-25 moves, never the same face twice in a row (spec). */
export function scramble(rng: () => number, length = 20 + Math.floor(rng() * 6)): Move[] {
  const moves: Move[] = [];
  let prev: Face | null = null;
  while (moves.length < length) {
    const face = FACES[Math.floor(rng() * 6)];
    if (face === prev) continue;
    moves.push({ face, turns: (1 + Math.floor(rng() * 3)) as 1 | 2 | 3 });
    prev = face;
  }
  return moves;
}
```

`src/core/testing/seededRng.ts`:

```ts
/** Deterministic RNG for tests (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

`src/core/testing/random.ts`:

```ts
import type { CubeState } from '../types';
import { solvedState } from '../state';
import { applyMoves } from '../moves';
import { scramble } from '../scramble';
import { mulberry32 } from './seededRng';

/** Deterministic scrambled states for property tests. Seeds are seedBase, seedBase+1, ... */
export function randomStates(count: number, seedBase = 1): CubeState[] {
  return Array.from({ length: count }, (_, i) =>
    applyMoves(solvedState(), scramble(mulberry32(seedBase + i))),
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/scramble.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): scrambler with seeded rng test helpers"
```

---

### Task 5: Solver utilities and goal predicates

**Files:**
- Create: `src/core/solver/steps.ts`, `src/core/solver/goals.ts`
- Test: `src/core/solver/steps.test.ts`

**Interfaces:**
- Consumes: `CubeState`, `Move`, `Step`, `PieceRef` (Task 1), `applyMove` (Task 2).
- Produces (steps.ts): `Ctx { state: CubeState; steps: Step[] }`, `newCtx(start)`, `push(ctx, moves, reasonKey, targetPieces)` (applies moves to ctx.state and appends Steps), `findEdge(s, piece): { slot, eo }`, `findCorner(s, piece): { slot, co }`, `uTurns(fromUSlot, toUSlot): Move[]`.
- Produces (goals.ts): `crossSolved`, `firstLayerSolved`, `f2lSolved`, `yellowCrossSolved`, `yellowEdgesSolved`, `yellowCornersPlaced` — each `(s: CubeState) => boolean`, each implying all previous. All stage tasks consume both files.

- [ ] **Step 1: Write the failing test**

`src/core/solver/steps.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { alg, applyMoves } from '../moves';
import { findCorner, findEdge, newCtx, push, uTurns } from './steps';
import { crossSolved, f2lSolved, firstLayerSolved } from './goals';

describe('solver utilities', () => {
  it('findEdge and findCorner locate pieces after moves', () => {
    const s = applyMoves(solvedState(), alg('R'));
    // R sends edge DR(4) -> FR(8) unflipped, corner DFR(4) -> URF(0) with twist
    expect(findEdge(s, 4)).toEqual({ slot: 8, eo: 0 });
    expect(findCorner(s, 4).slot).toBe(0);
  });

  it('push applies moves to ctx state and records steps with reasons', () => {
    const ctx = newCtx(solvedState());
    push(ctx, alg("R U R'"), 'test.reason', [{ kind: 'edge', piece: 4 }]);
    expect(ctx.steps.length).toBe(3);
    expect(ctx.steps[0].reasonKey).toBe('test.reason');
    expect(ctx.steps[2].move).toEqual({ face: 'R', turns: 3 });
    expect(statesEqual(ctx.state, applyMoves(solvedState(), alg("R U R'")))).toBe(true);
  });

  it('uTurns maps U-layer slot cycle UR->UF->UL->UB', () => {
    expect(uTurns(0, 0)).toEqual([]);
    expect(uTurns(0, 1)).toEqual([{ face: 'U', turns: 1 }]);
    expect(uTurns(1, 0)).toEqual([{ face: 'U', turns: 3 }]);
    expect(uTurns(0, 2)).toEqual([{ face: 'U', turns: 2 }]);
    // verify against the real move engine: a piece at UR lands at UF after one U
    const s = applyMoves(solvedState(), uTurns(0, 1));
    expect(findEdge(s, 0).slot).toBe(1);
  });

  it('goal predicates form an implication chain', () => {
    const s = solvedState();
    expect(crossSolved(s) && firstLayerSolved(s) && f2lSolved(s)).toBe(true);
    const broken = applyMoves(s, alg('D'));
    expect(crossSolved(broken)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/solver/steps.test.ts`
Expected: FAIL — cannot resolve `./steps`.

- [ ] **Step 3: Implement utilities and goals**

`src/core/solver/steps.ts`:

```ts
import type { CubeState, Move, PieceRef, Step } from '../types';
import { cloneState } from '../state';
import { applyMove } from '../moves';

export interface Ctx { state: CubeState; steps: Step[] }

export function newCtx(start: CubeState): Ctx {
  return { state: cloneState(start), steps: [] };
}

export function push(ctx: Ctx, moves: Move[], reasonKey: string, targetPieces: PieceRef[]): void {
  for (const move of moves) {
    ctx.state = applyMove(ctx.state, move);
    ctx.steps.push({ move, reasonKey, targetPieces });
  }
}

export function findEdge(s: CubeState, piece: number): { slot: number; eo: number } {
  const slot = s.ep.indexOf(piece);
  return { slot, eo: s.eo[slot] };
}

export function findCorner(s: CubeState, piece: number): { slot: number; co: number } {
  const slot = s.cp.indexOf(piece);
  return { slot, co: s.co[slot] };
}

/**
 * U turns moving a piece between U-layer slots. One U move sends slot i -> (i+1) % 4
 * for both edge slots (UR,UF,UL,UB) and corner slots (URF,UFL,ULB,UBR).
 */
export function uTurns(fromUSlot: number, toUSlot: number): Move[] {
  const k = (toUSlot - fromUSlot + 4) % 4;
  return k === 0 ? [] : [{ face: 'U', turns: k as 1 | 2 | 3 }];
}
```

`src/core/solver/goals.ts`:

```ts
import type { CubeState } from '../types';

export const crossSolved = (s: CubeState): boolean =>
  [4, 5, 6, 7].every((i) => s.ep[i] === i && s.eo[i] === 0);

export const firstLayerSolved = (s: CubeState): boolean =>
  crossSolved(s) && [4, 5, 6, 7].every((i) => s.cp[i] === i && s.co[i] === 0);

export const f2lSolved = (s: CubeState): boolean =>
  firstLayerSolved(s) && [8, 9, 10, 11].every((i) => s.ep[i] === i && s.eo[i] === 0);

export const yellowCrossSolved = (s: CubeState): boolean =>
  f2lSolved(s) && [0, 1, 2, 3].every((i) => s.eo[i] === 0);

export const yellowEdgesSolved = (s: CubeState): boolean =>
  yellowCrossSolved(s) && [0, 1, 2, 3].every((i) => s.ep[i] === i);

export const yellowCornersPlaced = (s: CubeState): boolean =>
  yellowEdgesSolved(s) && [0, 1, 2, 3].every((i) => s.cp[i] === i);
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/solver/steps.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): solver context, piece finders and stage goal predicates"
```

---

### Task 6: Stage 1 — white cross

**Files:**
- Create: `src/core/solver/whiteCross.ts`
- Test: `src/core/solver/whiteCross.test.ts`

**Interfaces:**
- Consumes: Tasks 1-5 (`newCtx`, `push`, `findEdge`, `uTurns`, `alg`, `crossSolved`, `randomStates`).
- Produces: `whiteCross(start: CubeState): { steps: Step[]; state: CubeState }` — the `StageResult` shape every stage solver returns. Reason keys emitted: `cross.free`, `cross.lift`, `cross.align`, `cross.tuck`, `cross.drop`.

**Method (daisy-style, conjugate-safe):** for each white edge in order DF, DR, DB, DL — if stuck wrong in the D layer, free it upward with a half turn; if in the E slice, lift it to the U layer white-side-up with a 3-move conjugate (`F U F'` pattern — the conjugate restores everything else, so already-solved cross edges survive); if in the U layer flipped, align it over its home face and tuck it into the E slice with one face turn (its own home column is always safe to disturb); once it sits in the U layer white-up ("petal"), align over its home center and drop with a half turn.

- [ ] **Step 1: Write the failing test**

`src/core/solver/whiteCross.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { crossSolved } from './goals';
import { whiteCross } from './whiteCross';

describe('whiteCross', () => {
  it('emits no steps on an already-solved cross', () => {
    expect(whiteCross(solvedState()).steps).toEqual([]);
  });

  it('solves the cross on 200 random scrambles; steps replay to the returned state', () => {
    for (const start of randomStates(200, 1000)) {
      const { steps, state } = whiteCross(start);
      expect(crossSolved(state)).toBe(true);
      const replayed = applyMoves(start, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
      for (const st of steps) {
        expect(st.reasonKey).toMatch(/^cross\./);
        expect(st.targetPieces.length).toBeGreaterThan(0);
      }
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/solver/whiteCross.test.ts`
Expected: FAIL — cannot resolve `./whiteCross`.

- [ ] **Step 3: Implement white cross**

`src/core/solver/whiteCross.ts`:

```ts
import type { CubeState, Face, PieceRef, Step } from '../types';
import { alg } from '../moves';
import { findEdge, newCtx, push, uTurns } from './steps';

export interface StageResult { steps: Step[]; state: CubeState }

const WHITE_EDGES = [5, 4, 7, 6]; // DF, DR, DB, DL (green, red, blue, orange)
const HOME_FACE: Record<number, Face> = { 4: 'R', 5: 'F', 6: 'L', 7: 'B' };

// E-slice lift to a U-layer petal (white facing up). Key `${slot}:${eo}`.
// eo=0 means white faces the slot's F/B side; eo=1 the R/L side.
// Each is a conjugate f X f' so everything but the lifted edge is restored.
const LIFT: Record<string, string> = {
  '8:0': "R U R'", '8:1': "F' U' F",   // FR
  '9:0': "L' U' L", '9:1': "F U F'",   // FL
  '10:0': "L U L'", '10:1': "B' U' B", // BL
  '11:0': "R' U' R", '11:1': "B U B'", // BR
};

export function whiteCross(start: CubeState): StageResult {
  const ctx = newCtx(start);
  for (const piece of WHITE_EDGES) {
    const target: PieceRef[] = [{ kind: 'edge', piece }];
    for (let guard = 0; ; guard++) {
      if (guard > 8) throw new Error(`whiteCross stuck on edge ${piece}`);
      const { slot, eo } = findEdge(ctx.state, piece);
      if (slot === piece && eo === 0) break; // solved
      if (slot >= 4 && slot <= 7) {
        // Wrong/flipped in the D layer: half-turn it up to the U layer.
        push(ctx, alg(`${HOME_FACE[slot]}2`), 'cross.free', target);
      } else if (slot >= 8) {
        push(ctx, alg(LIFT[`${slot}:${eo}`]), 'cross.lift', target);
      } else if (eo === 0) {
        // Petal: align above home center, then drop in with a half turn.
        push(ctx, uTurns(slot, piece - 4), 'cross.align', target);
        push(ctx, alg(`${HOME_FACE[piece]}2`), 'cross.drop', target);
      } else {
        // Flipped in the U layer: park it over its own home column, tuck into E slice.
        push(ctx, uTurns(slot, piece - 4), 'cross.align', target);
        push(ctx, alg(HOME_FACE[piece]), 'cross.tuck', target);
      }
    }
  }
  return { steps: ctx.steps, state: ctx.state };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/solver/whiteCross.test.ts`
Expected: PASS (2 tests). If the property test throws `whiteCross stuck`, the LIFT table has a wrong entry — debug by printing the failing seed's state and checking which slot/eo case loops.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): white cross stage solver"
```

---

### Task 7: Stage 2 — white corners

**Files:**
- Create: `src/core/solver/whiteCorners.ts`
- Test: `src/core/solver/whiteCorners.test.ts`

**Interfaces:**
- Consumes: Tasks 1-6 (`StageResult` type from whiteCross, plus utilities).
- Produces: `whiteCorners(start: CubeState): StageResult`. Precondition: cross solved. Reason keys: `corner.free`, `corner.align`, `corner.insert`.

**Method:** for each white corner DFR, DLF, DBL, DRB — if it sits wrong in the D layer, kick it up with the conjugate for its current slot; align it directly above its home slot with U turns; then repeat that slot's 4-move insertion ("sexy move" mapped to the slot's faces) until the corner drops in solved. The 6-cycle of the sexy move guarantees insertion within 5 repetitions.

- [ ] **Step 1: Write the failing test**

`src/core/solver/whiteCorners.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { crossSolved, firstLayerSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';

describe('whiteCorners', () => {
  it('emits no steps on a solved first layer', () => {
    expect(whiteCorners(solvedState()).steps).toEqual([]);
  });

  it('completes the first layer on 200 random scrambles without breaking the cross', () => {
    for (const start of randomStates(200, 2000)) {
      const afterCross = whiteCross(start).state;
      const { steps, state } = whiteCorners(afterCross);
      expect(firstLayerSolved(state)).toBe(true);
      expect(crossSolved(state)).toBe(true);
      const replayed = applyMoves(afterCross, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/solver/whiteCorners.test.ts`
Expected: FAIL — cannot resolve `./whiteCorners`.

- [ ] **Step 3: Implement white corners**

`src/core/solver/whiteCorners.ts`:

```ts
import type { CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { findCorner, newCtx, push, uTurns } from './steps';
import type { StageResult } from './whiteCross';

const WHITE_CORNERS = [4, 5, 6, 7]; // DFR, DLF, DBL, DRB
// Kick a corner out of D-slot `slot` up into the U layer (conjugate-safe).
const KICK: Record<number, string> = { 4: "R U R'", 5: "F U F'", 6: "L U L'", 7: "B U B'" };
// Insertion dance for home slot `piece`, applied with the corner parked above it.
const SEXY: Record<number, string> = { 4: "R U R' U'", 5: "F U F' U'", 6: "L U L' U'", 7: "B U B' U'" };

export function whiteCorners(start: CubeState): StageResult {
  const ctx = newCtx(start);
  for (const piece of WHITE_CORNERS) {
    const target: PieceRef[] = [{ kind: 'corner', piece }];
    for (let guard = 0; ; guard++) {
      if (guard > 12) throw new Error(`whiteCorners stuck on corner ${piece}`);
      const { slot, co } = findCorner(ctx.state, piece);
      if (slot === piece && co === 0) break; // solved
      if (slot >= 4) {
        push(ctx, alg(KICK[slot]), 'corner.free', target);
        continue;
      }
      if (slot !== piece - 4) push(ctx, uTurns(slot, piece - 4), 'corner.align', target);
      push(ctx, alg(SEXY[piece]), 'corner.insert', target);
    }
  }
  return { steps: ctx.steps, state: ctx.state };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/solver/whiteCorners.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): white corners stage solver"
```

---

### Task 8: Stage 3 — middle-layer edges

**Files:**
- Create: `src/core/solver/middleEdges.ts`
- Test: `src/core/solver/middleEdges.test.ts`

**Interfaces:**
- Consumes: Tasks 1-7, plus `edgeColor` from `stickers.ts`.
- Produces: `middleEdges(start: CubeState): StageResult`. Precondition: first layer solved. Reason keys: `middle.eject`, `middle.align`, `middle.insert`.

**Method:** for each middle edge FR, FL, BL, BR — if it is stuck wrong/flipped in the E slice, run that slot's insertion algorithm once with whatever is above (this ejects it into the U layer); once in the U layer, rotate U so its side sticker sits above the matching center, then run the standard 8-move left/right insertion for its home slot. The 8 insertion variants are keyed by `${homeSlot}:${alignedFace}`.

- [ ] **Step 1: Write the failing test**

`src/core/solver/middleEdges.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { f2lSolved, firstLayerSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';

describe('middleEdges', () => {
  it('emits no steps when first two layers are solved', () => {
    expect(middleEdges(solvedState()).steps).toEqual([]);
  });

  it('completes F2L on 200 random scrambles without breaking the first layer', () => {
    for (const start of randomStates(200, 3000)) {
      const afterFirst = whiteCorners(whiteCross(start).state).state;
      const { steps, state } = middleEdges(afterFirst);
      expect(f2lSolved(state)).toBe(true);
      expect(firstLayerSolved(state)).toBe(true);
      const replayed = applyMoves(afterFirst, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/solver/middleEdges.test.ts`
Expected: FAIL — cannot resolve `./middleEdges`.

- [ ] **Step 3: Implement middle edges**

`src/core/solver/middleEdges.ts`:

```ts
import type { CubeState, Face, PieceRef } from '../types';
import { alg } from '../moves';
import { edgeColor } from '../stickers';
import { findEdge, newCtx, push, uTurns } from './steps';
import type { StageResult } from './whiteCross';

const MIDDLE_EDGES = [8, 9, 10, 11]; // FR, FL, BL, BR
const FACE_TO_USLOT: Partial<Record<Face, number>> = { R: 0, F: 1, L: 2, B: 3 };

// Insert the U-layer edge whose side sticker is aligned above `alignedFace`
// into E-slot `slot`. Key `${slot}:${alignedFace}`. Standard beginner inserts.
const INSERT: Record<string, string> = {
  '8:F': "U R U' R' U' F' U F", '8:R': "U' F' U F U R U' R'",   // FR
  '9:F': "U' L' U L U F U' F'", '9:L': "U F U' F' U' L' U L",   // FL
  '10:B': "U L U' L' U' B' U B", '10:L': "U' B' U B U L U' L'", // BL
  '11:B': "U' R' U R U B U' B'", '11:R': "U B U' B' U' R' U R", // BR
};

export function middleEdges(start: CubeState): StageResult {
  const ctx = newCtx(start);
  for (const piece of MIDDLE_EDGES) {
    const target: PieceRef[] = [{ kind: 'edge', piece }];
    for (let guard = 0; ; guard++) {
      if (guard > 8) throw new Error(`middleEdges stuck on edge ${piece}`);
      const { slot, eo } = findEdge(ctx.state, piece);
      if (slot === piece && eo === 0) break; // solved
      if (slot >= 8) {
        // Wrong or flipped in the E slice: eject via that slot's own insert.
        const face = edgeColor[slot][0]; // the slot's F/B face
        push(ctx, alg(INSERT[`${slot}:${face}`]), 'middle.eject', target);
        continue;
      }
      // In the U layer. eo=0 -> first color faces U, so side sticker is c2.
      const [c1, c2] = edgeColor[piece];
      const sideColor = eo === 0 ? c2 : c1;
      push(ctx, uTurns(slot, FACE_TO_USLOT[sideColor]!), 'middle.align', target);
      push(ctx, alg(INSERT[`${piece}:${sideColor}`]), 'middle.insert', target);
    }
  }
  return { steps: ctx.steps, state: ctx.state };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/solver/middleEdges.test.ts`
Expected: PASS (2 tests). If it loops on a U-layer case, an INSERT variant is mirrored wrong — check that failing key against the pattern of its sibling.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): middle-layer edges stage solver"
```

---

### Task 9: Stage 4 — yellow cross

**Files:**
- Create: `src/core/solver/yellowCross.ts`
- Test: `src/core/solver/yellowCross.test.ts`

**Interfaces:**
- Consumes: Tasks 1-8.
- Produces: `yellowCross(start: CubeState): StageResult`. Precondition: F2L solved. Reason keys: `yellowCross.setup`, `yellowCross.dance`.

**Method:** with F2L done, the four U-slot edges are the yellow edges and `eo[slot] === 0` means yellow faces up. Cases by count of yellow-up edges: 4 → done; 0 (dot) → apply `F R U R' U' F'`; 2 → rotate U so the pattern matches either the L-shape anchored at UL+UB or the horizontal line at UR+UL, then apply the same 6-move dance. Repeats at most 3 times (dot → L → line → cross).

- [ ] **Step 1: Write the failing test**

`src/core/solver/yellowCross.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { f2lSolved, yellowCrossSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';

describe('yellowCross', () => {
  it('emits no steps when the yellow cross already exists', () => {
    expect(yellowCross(solvedState()).steps).toEqual([]);
  });

  it('builds the yellow cross on 200 random scrambles without breaking F2L', () => {
    for (const start of randomStates(200, 4000)) {
      const afterF2l = middleEdges(whiteCorners(whiteCross(start).state).state).state;
      const { steps, state } = yellowCross(afterF2l);
      expect(yellowCrossSolved(state)).toBe(true);
      expect(f2lSolved(state)).toBe(true);
      const replayed = applyMoves(afterF2l, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/solver/yellowCross.test.ts`
Expected: FAIL — cannot resolve `./yellowCross`.

- [ ] **Step 3: Implement yellow cross**

`src/core/solver/yellowCross.ts`:

```ts
import type { CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

const DANCE = "F R U R' U' F'";

export function yellowCross(start: CubeState): StageResult {
  const ctx = newCtx(start);
  const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'edge', piece }));
  for (let guard = 0; ; guard++) {
    if (guard > 6) throw new Error('yellowCross stuck');
    const up = [0, 1, 2, 3].map((s) => ctx.state.eo[s] === 0); // yellow faces up
    const count = up.filter(Boolean).length;
    if (count === 4) break;
    if (count === 2) {
      // After k U turns, new slot j holds old slot (j - k). Find k matching either
      // the L-shape anchored at UL(2)+UB(3) or the line at UR(0)+UL(2).
      let setup = 0;
      for (let k = 0; k < 4; k++) {
        const rot = (j: number) => up[(j - k + 4) % 4];
        if ((rot(2) && rot(3)) || (rot(0) && rot(2))) { setup = k; break; }
      }
      if (setup > 0) {
        push(ctx, [{ face: 'U', turns: setup as 1 | 2 | 3 }], 'yellowCross.setup', target);
      }
    }
    push(ctx, alg(DANCE), 'yellowCross.dance', target);
  }
  return { steps: ctx.steps, state: ctx.state };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/solver/yellowCross.test.ts`
Expected: PASS (2 tests). If it exhausts the guard, the L-shape anchor is wrong — try anchoring at the other adjacent pair before touching anything else.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): yellow cross stage solver"
```

---

### Task 10: Stage 5 — yellow edges home

**Files:**
- Create: `src/core/solver/yellowEdges.ts`
- Test: `src/core/solver/yellowEdges.test.ts`

**Interfaces:**
- Consumes: Tasks 1-9.
- Produces: `yellowEdges(start: CubeState): StageResult`. Precondition: yellow cross. Reason keys: `yellowEdges.align`, `yellowEdges.cycle`.

**Method:** look for a U rotation that solves all four edges at once; if none, find the rotation that leaves exactly two matched edges adjacent at UB+UR, apply it, then Sune (`R U R' U R U2 R'`) which 3-cycles U edges without flipping them; if the matched pair is opposite, Sune from anywhere first to convert it to the adjacent case. Loop until solved.

- [ ] **Step 1: Write the failing test**

`src/core/solver/yellowEdges.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { yellowCrossSolved, yellowEdgesSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';
import { yellowEdges } from './yellowEdges';

describe('yellowEdges', () => {
  it('emits no steps when yellow edges are already home', () => {
    expect(yellowEdges(solvedState()).steps).toEqual([]);
  });

  it('homes all yellow edges on 200 random scrambles, preserving the yellow cross', () => {
    for (const start of randomStates(200, 5000)) {
      const before = yellowCross(
        middleEdges(whiteCorners(whiteCross(start).state).state).state,
      ).state;
      const { steps, state } = yellowEdges(before);
      expect(yellowEdgesSolved(state)).toBe(true);
      expect(yellowCrossSolved(state)).toBe(true);
      const replayed = applyMoves(before, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/solver/yellowEdges.test.ts`
Expected: FAIL — cannot resolve `./yellowEdges`.

- [ ] **Step 3: Implement yellow edges**

`src/core/solver/yellowEdges.ts`:

```ts
import type { CubeState, PieceRef } from '../types';
import { alg, applyMoves } from '../moves';
import { cloneState } from '../state';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

const SUNE = "R U R' U R U2 R'";

export function yellowEdges(start: CubeState): StageResult {
  const ctx = newCtx(start);
  const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'edge', piece }));
  for (let guard = 0; ; guard++) {
    if (guard > 8) throw new Error('yellowEdges stuck');
    let done = -1;
    let adjacentSetup = -1;
    for (let k = 0; k < 4; k++) {
      const sim = k === 0 ? cloneState(ctx.state)
        : applyMoves(ctx.state, [{ face: 'U', turns: k as 1 | 2 | 3 }]);
      const matched = [0, 1, 2, 3].filter((s) => sim.ep[s] === s);
      if (matched.length === 4) { done = k; break; }
      if (matched.length === 2 && matched.includes(0) && matched.includes(3)) adjacentSetup = k;
    }
    if (done >= 0) {
      if (done > 0) push(ctx, [{ face: 'U', turns: done as 1 | 2 | 3 }], 'yellowEdges.align', target);
      break;
    }
    if (adjacentSetup > 0) {
      push(ctx, [{ face: 'U', turns: adjacentSetup as 1 | 2 | 3 }], 'yellowEdges.align', target);
    }
    push(ctx, alg(SUNE), 'yellowEdges.cycle', target);
  }
  return { steps: ctx.steps, state: ctx.state };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/solver/yellowEdges.test.ts`
Expected: PASS (2 tests). If the guard trips, the matched pair should be anchored at the other adjacent pair for this Sune — change the `includes(0) && includes(3)` anchor to the pair the failing case suggests (candidates: {0,1}, {1,2}, {2,3}).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): yellow edges permutation stage solver"
```

---

### Task 11: Stage 6 — place yellow corners

**Files:**
- Create: `src/core/solver/yellowCornersPos.ts`
- Test: `src/core/solver/yellowCornersPos.test.ts`

**Interfaces:**
- Consumes: Tasks 1-10.
- Produces: `yellowCornersPos(start: CubeState): StageResult`. Precondition: yellow edges home. Reason key: `yellowCorners.cycle`.

**Method:** the classic corner 3-cycle `U R U' L' U R' U' L` keeps one U corner fixed and cycles the other three, leaving all edges untouched. With edges solved, the corner permutation is even, so the number of correctly-placed corners is 0, 1, or 4. If 1, apply the variant that anchors that corner; if 0, apply any variant once to create the 1-fixed case; repeat until all 4 are placed (orientation handled next stage).

- [ ] **Step 1: Write the failing test**

`src/core/solver/yellowCornersPos.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { solvedState, statesEqual } from '../state';
import { alg, applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { yellowCornersPlaced, yellowEdgesSolved } from './goals';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';
import { yellowEdges } from './yellowEdges';
import { yellowCornersPos } from './yellowCornersPos';

describe('yellowCornersPos', () => {
  it('base cycle alg fixes corner URF and leaves all edges untouched', () => {
    const s = applyMoves(solvedState(), alg("U R U' L' U R' U' L"));
    expect(s.ep).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(s.eo).toEqual(new Array(12).fill(0));
    // exactly one U-layer corner stays home: slot 0 (URF). If this assertion
    // fails, the alg anchors a different slot — rotate the CYCLE table to match
    // the slot this test reports, do not change the alg.
    const fixed = [0, 1, 2, 3].filter((i) => s.cp[i] === i && s.co[i] === 0);
    expect(fixed).toEqual([0]);
  });

  it('places all yellow corners on 200 random scrambles, preserving edges', () => {
    for (const start of randomStates(200, 6000)) {
      const before = yellowEdges(
        yellowCross(middleEdges(whiteCorners(whiteCross(start).state).state).state).state,
      ).state;
      const { steps, state } = yellowCornersPos(before);
      expect(yellowCornersPlaced(state)).toBe(true);
      expect(yellowEdgesSolved(state)).toBe(true);
      const replayed = applyMoves(before, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/solver/yellowCornersPos.test.ts`
Expected: FAIL — cannot resolve `./yellowCornersPos`.

- [ ] **Step 3: Implement corner placement**

`src/core/solver/yellowCornersPos.ts`:

```ts
import type { CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

// CYCLE[anchor] keeps U-corner slot `anchor` fixed and 3-cycles the others.
// Variants are y-rotation conjugates of the base alg (letter substitution R->F->L->B).
const CYCLE: Record<number, string> = {
  0: "U R U' L' U R' U' L",
  1: "U F U' B' U F' U' B",
  2: "U L U' R' U L' U' R",
  3: "U B U' F' U B' U' F",
};

export function yellowCornersPos(start: CubeState): StageResult {
  const ctx = newCtx(start);
  const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'corner', piece }));
  for (let guard = 0; ; guard++) {
    if (guard > 8) throw new Error('yellowCornersPos stuck');
    const fixed = [0, 1, 2, 3].filter((s) => ctx.state.cp[s] === s);
    if (fixed.length === 4) break;
    const anchor = fixed.length === 1 ? fixed[0] : 0;
    push(ctx, alg(CYCLE[anchor]), 'yellowCorners.cycle', target);
  }
  return { steps: ctx.steps, state: ctx.state };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/solver/yellowCornersPos.test.ts`
Expected: PASS (2 tests). The first test is the anchor-discovery test: if it reports a fixed slot other than 0, rotate the CYCLE table keys accordingly (the variant that fixes slot n goes under key n) — the algs themselves are correct.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(core): yellow corner placement stage solver"
```

---

### Task 12: Stage 7 — orient yellow corners, pipeline, and hint API

**Files:**
- Create: `src/core/solver/yellowCornersOrient.ts`, `src/core/solver/index.ts`
- Test: `src/core/solver/yellowCornersOrient.test.ts`, `src/core/solver/pipeline.test.ts`

**Interfaces:**
- Consumes: Tasks 1-11.
- Produces: `yellowCornersOrient(start: CubeState): StageResult` (reason keys `orient.twist`, `orient.next`, `orient.final`); `STAGES: { key: string; solve: (s: CubeState) => StageResult; goal: (s: CubeState) => boolean }[]` (7 entries, in order); `solve(state): { key: string; steps: Step[] }[]`; `nextStep(state): Step | null`. Plans 2 and 3 consume `solve`, `nextStep`, and `STAGES`.

**Method (classic corner twister):** while the corner at URF is twisted, apply `R' D' R D` (2 or 4 times untwists it — the cube looks scrambled mid-way; that is expected and restores itself). When URF is clean, turn U to bring the next twisted corner into URF. When no U-layer corner is twisted, everything is solved except the U layer's rotation — locate edge piece 0 and emit the final U turn.

- [ ] **Step 1: Write the failing tests**

`src/core/solver/yellowCornersOrient.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isSolved, solvedState, statesEqual } from '../state';
import { applyMoves } from '../moves';
import { randomStates } from '../testing/random';
import { whiteCross } from './whiteCross';
import { whiteCorners } from './whiteCorners';
import { middleEdges } from './middleEdges';
import { yellowCross } from './yellowCross';
import { yellowEdges } from './yellowEdges';
import { yellowCornersPos } from './yellowCornersPos';
import { yellowCornersOrient } from './yellowCornersOrient';

describe('yellowCornersOrient', () => {
  it('emits no steps on a solved cube', () => {
    expect(yellowCornersOrient(solvedState()).steps).toEqual([]);
  });

  it('finishes the cube on 200 random scrambles', () => {
    for (const start of randomStates(200, 7000)) {
      const before = yellowCornersPos(
        yellowEdges(
          yellowCross(middleEdges(whiteCorners(whiteCross(start).state).state).state).state,
        ).state,
      ).state;
      const { steps, state } = yellowCornersOrient(before);
      expect(isSolved(state)).toBe(true);
      const replayed = applyMoves(before, steps.map((st) => st.move));
      expect(statesEqual(replayed, state)).toBe(true);
    }
  });
});
```

`src/core/solver/pipeline.test.ts`:

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/core/solver/yellowCornersOrient.test.ts src/core/solver/pipeline.test.ts`
Expected: FAIL — cannot resolve `./yellowCornersOrient` / `./index`.

- [ ] **Step 3: Implement orientation stage and pipeline**

`src/core/solver/yellowCornersOrient.ts`:

```ts
import type { CubeState, PieceRef } from '../types';
import { alg } from '../moves';
import { isSolved } from '../state';
import { newCtx, push } from './steps';
import type { StageResult } from './whiteCross';

const TWIST = "R' D' R D";

export function yellowCornersOrient(start: CubeState): StageResult {
  const ctx = newCtx(start);
  if (isSolved(ctx.state)) return { steps: [], state: ctx.state };
  for (let guard = 0; ; guard++) {
    if (guard > 60) throw new Error('yellowCornersOrient stuck');
    if (ctx.state.co[0] !== 0) {
      const occupant: PieceRef[] = [{ kind: 'corner', piece: ctx.state.cp[0] }];
      push(ctx, alg(TWIST), 'orient.twist', occupant);
      continue;
    }
    if ([1, 2, 3].some((s) => ctx.state.co[s] !== 0)) {
      push(ctx, alg('U'), 'orient.next', [{ kind: 'corner', piece: ctx.state.cp[1] }]);
      continue;
    }
    // All U corners oriented: the whole cube is solved up to a U-layer rotation.
    const slotOfUR = ctx.state.ep.indexOf(0);
    const k = (4 - slotOfUR) % 4;
    if (k > 0) {
      const target: PieceRef[] = [0, 1, 2, 3].map((piece) => ({ kind: 'edge', piece }));
      push(ctx, [{ face: 'U', turns: k as 1 | 2 | 3 }], 'orient.final', target);
    }
    if (!isSolved(ctx.state)) throw new Error('yellowCornersOrient finished unsolved');
    break;
  }
  return { steps: ctx.steps, state: ctx.state };
}
```

`src/core/solver/index.ts`:

```ts
import type { CubeState, Step } from '../types';
import { isSolved } from '../state';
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

export interface Stage {
  key: string;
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
export function solve(start: CubeState): { key: string; steps: Step[] }[] {
  let state = start;
  return STAGES.map((stage) => {
    const result = stage.solve(state);
    state = result.state;
    if (!stage.goal(state)) throw new Error(`stage ${stage.key} missed its goal`);
    return { key: stage.key, steps: result.steps };
  });
}

/** The single next teaching move from any legal state (exercise-mode hint). */
export function nextStep(state: CubeState): Step | null {
  for (const stage of STAGES) {
    if (stage.goal(state)) continue;
    const { steps } = stage.solve(state);
    if (steps.length > 0) return steps[0];
  }
  return null;
}
```

- [ ] **Step 4: Run the full suite to verify everything passes**

Run: `npx vitest run`
Expected: PASS — all files, including the 1000-scramble pipeline test (expect a few seconds of runtime; if it exceeds ~30s something is looping).

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(core): corner orientation stage, solve pipeline and nextStep hint API"
```

---

## Plan Self-Review Notes

- **Spec coverage (this plan's slice):** cubie model ✔ (Task 1), move engine ✔ (2), sticker view for the renderer ✔ (3), scrambler with no-repeat-face rule ✔ (4), Step shape `{move, reasonKey, targetPieces}` ✔ (5-12), 7-stage LBL solver ✔ (6-12), stage-invariance + termination property tests and the 1000-scramble pipeline test ✔ (12), hint API ✔ (12). Deferred to Plans 2-3 by design: rendering, input, modes, timer, i18n strings for reasonKeys, persistence, deploy.
- **Known-risk tables:** LIFT (Task 6), INSERT (Task 8), CYCLE anchor (Task 11) are hand-derived; each task's tests pinpoint the exact entry if one is mirrored wrong, and the expected-failure notes say how to fix without redesign.
- **Type consistency check:** `StageResult` is defined once in whiteCross.ts and imported everywhere; `uTurns` returns `Move[]` (possibly empty); all stage solvers share the `(CubeState) => StageResult` shape consumed by `STAGES`.

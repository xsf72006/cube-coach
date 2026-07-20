# Cube Coach Render Layer + Exercise Mode Implementation Plan (Plan 2 of 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `src/render/` (three.js cube: meshes, turn animation, drag/orbit input, hint overlays) and `src/app/` (React exercise mode: scramble, timer, hint, history) on top of the merged core engine — a runnable, deployable exercise app.

**Architecture:** Strict one-way layering app → render → core. The renderer is framework-free TypeScript: logical `CubeState` is the single source of truth; meshes snap back to grid positions after every animated turn and get repainted from `toStickers`, so no float drift ever accumulates. React chrome (zustand store) drives the canvas through a small imperative handle. All chrome styling comes from the vendored design-system `tokens.css`.

**Tech Stack:** Vite + React 19 + TypeScript strict, three (bundled types, no @types/three), zustand, vitest (+ jsdom for app tests), @playwright/test for the smoke tests.

**Sequencing:** Plan 2 of 3 for the spec at `docs/superpowers/specs/2026-07-20-cube-coach-design.md`. Plan 1 (core engine) is merged. Plan 3 (tutorial mode, i18n EN/繁中, font vendoring, deploy) follows.

## Global Constraints

- Layering: `core/` imports nothing from render/app; `render/` imports only from `core/`; `app/` may import both. No exceptions.
- Hints: app code uses `hintSession()` — one session per scramble. NEVER the `nextStep` singleton (single-session wrapper; interleaving breaks it).
- TypeScript `strict: true`; no `any` outside test helpers and `vi.mock` shims.
- UI copy never shows move notation (no "R U R'" anywhere user-visible) and never contains the word "Rubik".
- All chrome CSS values come from design-system tokens (`var(--token)` only — vendored `tokens.css` v1.5). The ONLY sanctioned raw colors outside tokens are the six cube sticker colors + cube plastic, which live in `src/render/` (spec: sticker colors sit outside the design-system palette).
- Design-system rules: radius 0 (no rounded corners), 1px hairlines (`--border`), NO box-shadows/blur/gradients, primary button = ink fill (`--primary-bg`), rust (`--color-accent`) only as interaction signal — here: guidance arrows, highlights, and the hint button's label/icon. Focus = ink ring + inset 2px rust underline. Timer hero numerals in Hanken (`--font-sans`), utility labels in JetBrains Mono (`--font-mono`) with `--tracking-wider` caps.
- Fonts are NOT vendored in Plan 2 (the design-system woff2 set is ~16MB with CJK). `vendor/design-system/fonts.css` is a documented stub; family tokens keep their names and fall back to system fonts. Plan 3 vendors the Latin subsets.
- Scramble RNG in the app is `Math.random` (fine at runtime); tests stay deterministic via seeded RNG.
- Timer rule (spec): starts on the first user turn after a scramble, stops on solved detection; solved in any orientation counts (free with fixed centers). Personal best counts hint-free solves only.
- Commit after every task.

---

## File Structure

```
cube-coach/
  index.html
  vite.config.ts               # replaces vitest.config.ts (vite + vitest merged)
  playwright.config.ts         # Task 8
  vendor/design-system/
    tokens.css                 # verbatim copy of canonical v1.5
    fonts.css                  # stub (families fall back to system; Plan 3 vendors)
  src/core/index.ts            # public barrel (Task 1)
  src/render/
    colors.ts                  # sticker hex palette + plastic
    geometry.ts                # facelet index -> {cubie [x,y,z], normal, materialIndex}
    cubeView.ts                # meshes, scene, paint(state), snap positions
    animator.ts                # sequential turn animation queue (tick-driven)
    input.ts                   # resolveDrag pure math + pointer wiring + orbit gate
    overlay.ts                 # sticker highlights + arc arrow for hints
    index.ts                   # createCubeRenderer() facade the app consumes
  src/app/
    main.tsx                   # React mount
    App.tsx
    store.ts                   # zustand store: phase machine, timer, hints, history, persistence
    format.ts                  # formatMs + small pure helpers
    components/CubeCanvas.tsx  # canvas glue: renderer + store subscription + test hook
    components/TopBar.tsx
    components/ExercisePanel.tsx
    styles/app.css
  e2e/exercise.spec.ts         # Task 8 (desktop + mobile projects)
```

---

### Task 1: Core barrel, Vite+React scaffold, design tokens vendored

**Files:**
- Create: `src/core/index.ts`, `index.html`, `vite.config.ts`, `src/app/main.tsx`, `src/app/App.tsx` (placeholder), `src/app/styles/app.css` (minimal), `vendor/design-system/tokens.css`, `vendor/design-system/fonts.css`
- Modify: `package.json` (deps + scripts), `src/core/stickers.ts` (export facelet tables), delete `vitest.config.ts`
- Test: existing suite must stay green; `npm run build` must succeed

**Interfaces:**
- Produces: `src/core/index.ts` re-exporting the public surface — types (`CubeState`, `Move`, `Face`, `Step`, `PieceRef`, `ReasonKey`, `REASON_KEYS`, `StageKey`), `solvedState`, `cloneState`, `statesEqual`, `isSolved`, `applyMove`, `applyMoves`, `invertMoves`, `alg`, `toStickers`, `cornerFacelet`, `edgeFacelet`, `cornerColor`, `edgeColor`, `scramble`, `solve`, `hintSession`, `HintSession`, `STAGES`. Render/app tasks import ONLY from `../core` (or `../../core`), never deep paths.

- [ ] **Step 1: Install dependencies and scripts**

```bash
cd /Users/sefer/projects/cube-coach
npm i react react-dom three zustand
npm i -D @vitejs/plugin-react @types/react @types/react-dom jsdom @testing-library/react @testing-library/jest-dom
npm pkg set scripts.dev="vite" scripts.build="tsc --noEmit && vite build" scripts.preview="vite preview"
```

- [ ] **Step 2: Export the facelet tables from core stickers**

In `src/core/stickers.ts`, change the two table declarations to exports (values unchanged — the render layer needs slot→facelet lookups for highlights):

```ts
/** cornerFacelet[slot] = the 3 absolute sticker indices of that slot. */
export const cornerFacelet: [number, number, number][] = [
```
```ts
export const edgeFacelet: [number, number][] = [
```

- [ ] **Step 3: Create the core barrel**

`src/core/index.ts`:

```ts
export type { CubeState, Move, Face, Step, PieceRef, ReasonKey } from './types';
export { REASON_KEYS, CORNERS, EDGES } from './types';
export { solvedState, cloneState, statesEqual, isSolved } from './state';
export { applyMove, applyMoves, invertMoves, alg, movesToString } from './moves';
export { toStickers, fromStickers, cornerFacelet, edgeFacelet, cornerColor, edgeColor } from './stickers';
export { scramble } from './scramble';
export { solve, hintSession, STAGES } from './solver';
export type { HintSession, Stage, StageKey } from './solver';
export type { StageResult } from './solver/whiteCross';
```

(If `HintSession`/`StageKey` are not exported as types from `src/core/solver/index.ts`, add `export type` there — they exist from Plan 1.)

- [ ] **Step 4: Replace vitest.config.ts with a merged vite.config.ts**

Delete `vitest.config.ts`. Create `vite.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: { include: ['src/**/*.test.ts', 'src/**/*.test.tsx'] },
});
```

- [ ] **Step 5: Vendor the design tokens**

```bash
mkdir -p vendor/design-system
cp /Users/sefer/projects/design-system/tokens.css vendor/design-system/tokens.css
```

Create `vendor/design-system/fonts.css` (stub — see Global Constraints):

```css
/* STUB (Plan 2): the canonical design system self-hosts Hanken Grotesk,
   Noto Sans HK, Newsreader/Noto Serif TC and JetBrains Mono (~16MB with CJK
   slices). Plan 3 vendors the Latin subsets for deploy. Until then the
   --font-* tokens keep their family names and resolve to system fallbacks. */
```

(The vendored `tokens.css` `@import url('./fonts.css')` then resolves against this stub — do not edit tokens.css itself.)

- [ ] **Step 6: Scaffold the React app shell**

`index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Cube Coach — 3×3 twisty-puzzle trainer</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/app/main.tsx"></script>
  </body>
</html>
```

`src/app/main.tsx`:

```tsx
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '../../vendor/design-system/tokens.css';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(<App />);
```

`src/app/App.tsx` (placeholder — replaced in Task 7):

```tsx
export function App() {
  return <main className="app-shell">Cube Coach</main>;
}
```

`src/app/styles/app.css` (minimal — replaced in Task 7):

```css
.app-shell { padding: var(--space-8); }
```

- [ ] **Step 7: Verify**

Run: `npx vitest run` — all 36 existing tests pass.
Run: `npm run build` — tsc clean, vite build succeeds.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(app): vite+react scaffold, core barrel, vendored design tokens"
```

---

### Task 2: Facelet geometry mapping (render/geometry.ts + colors.ts)

**Files:**
- Create: `src/render/colors.ts`, `src/render/geometry.ts`
- Test: `src/render/geometry.test.ts`

**Interfaces:**
- Consumes: `Face`, `toStickers`, `cornerFacelet`, `edgeFacelet` from `../core`.
- Produces: `STICKER_HEX: Record<Face, number>`, `PLASTIC_HEX: number` (colors.ts); `FaceletInfo { cubie: [number, number, number]; normal: [number, number, number]; materialIndex: number }`, `FACELET_INFO: FaceletInfo[]` (54 entries), `cubieKey(x,y,z): string`, `CUBIE_POSITIONS: [number, number, number][]` (26 entries, no core), `faceAxis(face): { axis: 0|1|2; sign: 1|-1 }` (geometry.ts). Tasks 3-5 consume all of these.

**Coordinate frame:** x → R, y → U, z → F. Facelet grids are row-major per face in the core's facelet order (U 0-8, R 9-17, F 18-26, D 27-35, L 36-44, B 45-53); row/col formulas below match the core's `cornerFacelet` tables exactly (the test proves it). three.js `BoxGeometry` material order is `[+x, -x, +y, -y, +z, -z]` → materialIndex from the normal.

- [ ] **Step 1: Write the failing test**

`src/render/geometry.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { cornerFacelet, edgeFacelet } from '../core';
import { CUBIE_POSITIONS, FACELET_INFO, cubieKey, faceAxis } from './geometry';

describe('geometry', () => {
  it('maps the URF corner facelets (U9,R1,F3) to cubie (1,1,1) with face normals', () => {
    const [u9, r1, f3] = cornerFacelet[0];
    expect(FACELET_INFO[u9]).toEqual({ cubie: [1, 1, 1], normal: [0, 1, 0], materialIndex: 2 });
    expect(FACELET_INFO[r1]).toEqual({ cubie: [1, 1, 1], normal: [1, 0, 0], materialIndex: 0 });
    expect(FACELET_INFO[f3]).toEqual({ cubie: [1, 1, 1], normal: [0, 0, 1], materialIndex: 4 });
  });

  it('every corner/edge slot maps its facelets to one shared cubie', () => {
    for (const triple of cornerFacelet) {
      const keys = new Set(triple.map((i) => cubieKey(...FACELET_INFO[i].cubie)));
      expect(keys.size).toBe(1);
    }
    for (const pair of edgeFacelet) {
      const keys = new Set(pair.map((i) => cubieKey(...FACELET_INFO[i].cubie)));
      expect(keys.size).toBe(1);
    }
  });

  it('face blocks share a normal and fixed coordinate; (cubie,normal) pairs are unique', () => {
    const seen = new Set<string>();
    for (let f = 0; f < 6; f++) {
      const block = FACELET_INFO.slice(f * 9, f * 9 + 9);
      const n = JSON.stringify(block[0].normal);
      for (const info of block) {
        expect(JSON.stringify(info.normal)).toBe(n);
        expect(info.cubie.every((c) => c >= -1 && c <= 1)).toBe(true);
        const key = `${cubieKey(...info.cubie)}|${n}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
    expect(seen.size).toBe(54);
  });

  it('has 26 cubie positions (no hidden core cubie)', () => {
    expect(CUBIE_POSITIONS.length).toBe(26);
    expect(CUBIE_POSITIONS.some(([x, y, z]) => x === 0 && y === 0 && z === 0)).toBe(false);
  });

  it('faceAxis matches the coordinate frame', () => {
    expect(faceAxis('U')).toEqual({ axis: 1, sign: 1 });
    expect(faceAxis('D')).toEqual({ axis: 1, sign: -1 });
    expect(faceAxis('R')).toEqual({ axis: 0, sign: 1 });
    expect(faceAxis('L')).toEqual({ axis: 0, sign: -1 });
    expect(faceAxis('F')).toEqual({ axis: 2, sign: 1 });
    expect(faceAxis('B')).toEqual({ axis: 2, sign: -1 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/render/geometry.test.ts`
Expected: FAIL — cannot resolve `./geometry`.

- [ ] **Step 3: Implement colors and geometry**

`src/render/colors.ts`:

```ts
import type { Face } from '../core';

/** Standard cube sticker palette — deliberately OUTSIDE the design-system
    tokens (spec): these are the puzzle's own six colors. */
export const STICKER_HEX: Record<Face, number> = {
  U: 0xffd500, // yellow
  D: 0xf4f4f4, // white
  F: 0x009b48, // green
  B: 0x0046ad, // blue
  R: 0xb71234, // red
  L: 0xff8c00, // orange
};
export const PLASTIC_HEX = 0x14120d;
```

`src/render/geometry.ts`:

```ts
import type { Face } from '../core';

export interface FaceletInfo {
  cubie: [number, number, number];
  normal: [number, number, number];
  materialIndex: number; // BoxGeometry order: [+x, -x, +y, -y, +z, -z]
}

type Formula = (r: number, c: number) => [number, number, number];

const FACE_ORDER: Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];

const FORMULAS: Record<Face, { pos: Formula; normal: [number, number, number] }> = {
  U: { pos: (r, c) => [c - 1, 1, r - 1], normal: [0, 1, 0] },
  R: { pos: (r, c) => [1, 1 - r, 1 - c], normal: [1, 0, 0] },
  F: { pos: (r, c) => [c - 1, 1 - r, 1], normal: [0, 0, 1] },
  D: { pos: (r, c) => [c - 1, -1, 1 - r], normal: [0, -1, 0] },
  L: { pos: (r, c) => [-1, 1 - r, c - 1], normal: [-1, 0, 0] },
  B: { pos: (r, c) => [1 - c, 1 - r, -1], normal: [0, 0, -1] },
};

function materialIndexFor(normal: [number, number, number]): number {
  const [x, y, z] = normal;
  if (x === 1) return 0;
  if (x === -1) return 1;
  if (y === 1) return 2;
  if (y === -1) return 3;
  if (z === 1) return 4;
  return 5;
}

export const FACELET_INFO: FaceletInfo[] = FACE_ORDER.flatMap((face) => {
  const { pos, normal } = FORMULAS[face];
  return Array.from({ length: 9 }, (_, i) => {
    const r = Math.floor(i / 3), c = i % 3;
    return { cubie: pos(r, c), normal, materialIndex: materialIndexFor(normal) };
  });
});

export function cubieKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export const CUBIE_POSITIONS: [number, number, number][] = [];
for (let x = -1; x <= 1; x++)
  for (let y = -1; y <= 1; y++)
    for (let z = -1; z <= 1; z++)
      if (x !== 0 || y !== 0 || z !== 0) CUBIE_POSITIONS.push([x, y, z]);

export function faceAxis(face: Face): { axis: 0 | 1 | 2; sign: 1 | -1 } {
  switch (face) {
    case 'R': return { axis: 0, sign: 1 };
    case 'L': return { axis: 0, sign: -1 };
    case 'U': return { axis: 1, sign: 1 };
    case 'D': return { axis: 1, sign: -1 };
    case 'F': return { axis: 2, sign: 1 };
    case 'B': return { axis: 2, sign: -1 };
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/render/geometry.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(render): facelet geometry mapping and sticker palette"
```

---

### Task 3: Cube meshes and state painting (render/cubeView.ts)

**Files:**
- Create: `src/render/cubeView.ts`
- Test: `src/render/cubeView.test.ts`

**Interfaces:**
- Consumes: Task 2, `CubeState`/`toStickers` from `../core`, `three` (Scene, Mesh, BoxGeometry, MeshLambertMaterial, Group, Color — all node-safe without a renderer).
- Produces: `CubeMeshes { group: Group; byKey: Map<string, Mesh>; paint(state: CubeState): void; snap(): void }` via `buildCubeMeshes(): CubeMeshes`. `paint` recolors sticker materials from `toStickers`; `snap` resets every mesh to its grid position/identity rotation (called after each animated turn). Task 4 consumes `byKey`/`snap`/`paint`; Task 5 consumes `byKey` for raycasts; the facade (Task 5) wires them into a renderer + RAF loop.

**Design:** each cubie is a `BoxGeometry(0.94, 0.94, 0.94)` Mesh at its grid position with 6 `MeshLambertMaterial`s (start = plastic). Painting walks all 54 facelets: `FACELET_INFO[i]` names the cubie and material slot; the sticker color comes from `toStickers(state)[i]`. Non-sticker faces stay plastic. Mesh `name` = `cubieKey(x,y,z)`; `userData.home = [x,y,z]` for layer selection and snapping.

- [ ] **Step 1: Write the failing test**

`src/render/cubeView.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { Mesh, MeshLambertMaterial } from 'three';
import { alg, applyMoves, solvedState } from '../core';
import { STICKER_HEX, PLASTIC_HEX } from './colors';
import { FACELET_INFO, cubieKey } from './geometry';
import { buildCubeMeshes } from './cubeView';

const matColor = (mesh: Mesh, index: number) =>
  ((mesh.material as MeshLambertMaterial[])[index]).color.getHex();

describe('cubeView', () => {
  it('builds 26 cubies keyed by grid position', () => {
    const { group, byKey } = buildCubeMeshes();
    expect(group.children.length).toBe(26);
    expect(byKey.size).toBe(26);
    expect(byKey.get(cubieKey(1, 1, 1))).toBeDefined();
    expect(byKey.get(cubieKey(0, 0, 0))).toBeUndefined();
  });

  it('paints the solved state: every facelet shows its face color, hidden faces stay plastic', () => {
    const view = buildCubeMeshes();
    view.paint(solvedState());
    FACELET_INFO.forEach((info, i) => {
      const mesh = view.byKey.get(cubieKey(...info.cubie))!;
      const face = (['U', 'R', 'F', 'D', 'L', 'B'] as const)[Math.floor(i / 9)];
      expect(matColor(mesh, info.materialIndex)).toBe(STICKER_HEX[face]);
    });
    // an inward face of a corner cubie stays plastic: URF cubie's -x face
    const urf = view.byKey.get(cubieKey(1, 1, 1))!;
    expect(matColor(urf, 1)).toBe(PLASTIC_HEX);
  });

  it('repainting after a move changes exactly the stickers the move changes', () => {
    const view = buildCubeMeshes();
    view.paint(solvedState());
    const before = FACELET_INFO.map((info, i) =>
      matColor(view.byKey.get(cubieKey(...info.cubie))!, info.materialIndex));
    view.paint(applyMoves(solvedState(), alg('F')));
    const after = FACELET_INFO.map((info, i) =>
      matColor(view.byKey.get(cubieKey(...info.cubie))!, info.materialIndex));
    const changed = before.filter((c, i) => c !== after[i]).length;
    expect(changed).toBe(12); // 4 stickers per ring face x 3 rings move; F face itself permutes same-colored stickers
  });

  it('snap restores grid transforms after meshes are disturbed', () => {
    const view = buildCubeMeshes();
    const mesh = view.byKey.get(cubieKey(1, 1, 1))!;
    mesh.position.set(9, 9, 9);
    mesh.rotation.set(1, 1, 1);
    view.snap();
    expect(mesh.position.toArray()).toEqual([1, 1, 1]);
    expect(mesh.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
  });
});
```

Note on the "12 changed" expectation: on a solved cube, turning F permutes the F face's own 9 green stickers among themselves (no visible color change) and cycles the 12 ring stickers of U/R/D/L rows adjacent to F, of which each moves to a face of a different color — exactly 12 material colors change. If this assertion fails with a different count, print the changed indices and reason from there before touching the formulas (the Task 2 tests already pin the mapping).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/render/cubeView.test.ts`
Expected: FAIL — cannot resolve `./cubeView`.

- [ ] **Step 3: Implement cubeView**

`src/render/cubeView.ts`:

```ts
import { BoxGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import type { CubeState } from '../core';
import { toStickers } from '../core';
import { PLASTIC_HEX, STICKER_HEX } from './colors';
import { CUBIE_POSITIONS, FACELET_INFO, cubieKey } from './geometry';

export interface CubeMeshes {
  group: Group;
  byKey: Map<string, Mesh>;
  paint(state: CubeState): void;
  snap(): void;
}

const CUBIE_SIZE = 0.94;

export function buildCubeMeshes(): CubeMeshes {
  const group = new Group();
  const byKey = new Map<string, Mesh>();
  const geometry = new BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE);

  for (const [x, y, z] of CUBIE_POSITIONS) {
    const materials = Array.from({ length: 6 }, () =>
      new MeshLambertMaterial({ color: PLASTIC_HEX }));
    const mesh = new Mesh(geometry, materials);
    mesh.position.set(x, y, z);
    mesh.name = cubieKey(x, y, z);
    mesh.userData.home = [x, y, z];
    byKey.set(mesh.name, mesh);
    group.add(mesh);
  }

  function paint(state: CubeState): void {
    for (const mesh of byKey.values()) {
      for (const material of mesh.material as MeshLambertMaterial[]) {
        material.color.setHex(PLASTIC_HEX);
      }
    }
    const stickers = toStickers(state);
    FACELET_INFO.forEach((info, i) => {
      const mesh = byKey.get(cubieKey(...info.cubie))!;
      (mesh.material as MeshLambertMaterial[])[info.materialIndex]
        .color.setHex(STICKER_HEX[stickers[i]]);
    });
  }

  function snap(): void {
    for (const mesh of byKey.values()) {
      const [x, y, z] = mesh.userData.home as [number, number, number];
      mesh.position.set(x, y, z);
      mesh.rotation.set(0, 0, 0);
      mesh.updateMatrix();
    }
  }

  return { group, byKey, paint, snap };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/render/cubeView.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(render): cube meshes with state painting and snap"
```

---

### Task 4: Turn animation queue (render/animator.ts)

**Files:**
- Create: `src/render/animator.ts`
- Test: `src/render/animator.test.ts`

**Interfaces:**
- Consumes: Task 3 `CubeMeshes`, Task 2 `faceAxis`, `Move`/`CubeState` from `../core`, three `Vector3`.
- Produces: `createAnimator(view: CubeMeshes): Animator` where `Animator = { enqueue(move: Move, after: CubeState): void; tick(dtMs: number): void; isBusy(): boolean }`. The facade (Task 5) calls `tick` each RAF frame; the app (Task 7) calls `enqueue` via the facade's `playMove`.

**Design:** strictly sequential queue. Starting a turn selects the 9 layer meshes by `userData.home[axis] === sign` (valid because every turn ends with `snap()`). Each tick sets ABSOLUTE transforms from eased progress (no incremental rotation → no drift): position = home rotated by `angle·eased` around the face normal, rotation = axis-angle of the same. Clockwise quarter = −π/2 about the outward normal; `turns: 2` = −π; `turns: 3` = +π/2 (short way). On completion: `view.snap()`, `view.paint(after)`, next queue item. Durations: 160ms quarter/three-quarter, 260ms half (tracks the design system's fast/base motion feel).

- [ ] **Step 1: Write the failing test**

`src/render/animator.test.ts`:

```ts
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/render/animator.test.ts`
Expected: FAIL — cannot resolve `./animator`.

- [ ] **Step 3: Implement the animator**

`src/render/animator.ts`:

```ts
import { Vector3, type Mesh } from 'three';
import type { CubeState, Move } from '../core';
import { faceAxis } from './geometry';
import type { CubeMeshes } from './cubeView';

export interface Animator {
  enqueue(move: Move, after: CubeState): void;
  tick(dtMs: number): void;
  isBusy(): boolean;
}

interface Job { move: Move; after: CubeState }

const QUARTER_MS = 160;
const HALF_MS = 260;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export function createAnimator(view: CubeMeshes): Animator {
  const queue: Job[] = [];
  let current: {
    job: Job;
    meshes: Mesh[];
    axisVec: Vector3;
    totalAngle: number;
    duration: number;
    elapsed: number;
  } | null = null;

  function start(job: Job): void {
    const { axis, sign } = faceAxis(job.move.face);
    const axisVec = new Vector3(); axisVec.setComponent(axis, sign);
    const meshes = [...view.byKey.values()].filter(
      (m) => (m.userData.home as number[])[axis] === sign);
    // clockwise (viewed from outside) = negative rotation about the outward normal
    const totalAngle = job.move.turns === 3 ? Math.PI / 2 : -(Math.PI / 2) * job.move.turns;
    const duration = job.move.turns === 2 ? HALF_MS : QUARTER_MS;
    current = { job, meshes, axisVec, totalAngle, duration, elapsed: 0 };
  }

  return {
    enqueue(move, after) {
      queue.push({ move, after });
      if (!current) start(queue.shift()!);
    },
    isBusy: () => current !== null,
    tick(dtMs) {
      if (!current) return;
      current.elapsed += dtMs;
      const t = Math.min(1, current.elapsed / current.duration);
      const angle = current.totalAngle * easeOutCubic(t);
      for (const mesh of current.meshes) {
        const [hx, hy, hz] = mesh.userData.home as [number, number, number];
        mesh.position.set(hx, hy, hz).applyAxisAngle(current.axisVec, angle);
        mesh.setRotationFromAxisAngle(current.axisVec, angle);
      }
      if (t >= 1) {
        view.snap();
        view.paint(current.job.after);
        current = null;
        if (queue.length > 0) start(queue.shift()!);
      }
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/render/animator.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(render): sequential turn animation queue"
```

---

### Task 5: Drag input, hint overlays, and the renderer facade

**Files:**
- Create: `src/render/input.ts`, `src/render/overlay.ts`, `src/render/index.ts`
- Test: `src/render/input.test.ts`, `src/render/overlay.test.ts`

**Interfaces:**
- Consumes: Tasks 2-4; `three` (Raycaster, Plane, Vector2/3, Scene, PerspectiveCamera, WebGLRenderer, Ambient/DirectionalLight, Group, PlaneGeometry, TorusGeometry, ConeGeometry, MeshBasicMaterial, Quaternion); `OrbitControls` from `three/addons/controls/OrbitControls.js`; from `../core`: `CubeState`, `Move`, `Step`, `PieceRef`, `cornerFacelet`, `edgeFacelet`.
- Produces:
  - input.ts: `resolveDrag(cubie: [number,number,number], normal: [number,number,number], drag: [number,number,number]): Move | null` (pure, exported for tests) and `attachPointerInput(canvas, opts)` (wired by the facade).
  - overlay.ts: `faceletsOfPieces(state: CubeState, refs: PieceRef[]): number[]` (pure), `buildHighlights(facelets: number[], accentHex: number): Group`, `buildArrow(move: Move, accentHex: number): Group`.
  - index.ts: `createCubeRenderer(canvas: HTMLCanvasElement, opts: { accentHex: number; onUserMove(move: Move): void }): CubeRenderer` where `CubeRenderer = { setState(state): void; playMove(move, after): void; showHint(step: Step, state: CubeState): void; clearHint(): void; isBusy(): boolean; dispose(): void }`. Task 7's CubeCanvas consumes ONLY this facade.

**Drag math (the heart of input):** for a drag vector `d` on the face with outward normal `n`, compute `v = d × n`. The dominant axis of `v` is the rotation axis; the turned layer is the touched cubie's coordinate on that axis (0 → middle slice → null, ignore). Turns: if `sign(v[axis]) === sign(layerCoord)` the turn is clockwise for that face (`turns: 1`), else counterclockwise (`turns: 3`). Derivation is pinned by the test cases below (e.g. dragging the front-top-right sticker upward yields R, the front-top-left sticker upward yields L').

**Pointer wiring:** pointerdown raycasts the cubie meshes; a hit disables OrbitControls for the gesture and records {cubie home, face normal, world hit point, drag plane ⊥ normal through the hit}. pointermove raycasts the plane; when the accumulated world-space drag exceeds 0.35 units, resolve the Move once, fire `onUserMove`, and ignore further movement until pointerup (drag threshold satisfies the spec's accidental-turn guard). A miss leaves OrbitControls enabled (rotate + zoom, pan disabled). Ignore pointerdown while the animator is busy.

**Overlays:** highlights are rust `PlaneGeometry(0.86, 0.86)` quads at `cubie + normal·0.51`, oriented by quaternion from +z to the normal, `MeshBasicMaterial` transparent opacity 0.45. The arrow is an arc (`TorusGeometry(1.05, 0.05, 8, 48, arc)` with arc = π/2, or π for `turns: 2`) plus a cone head at the arc end, built in the +z frame and quaternion-rotated so +z → face normal, positioned at `normal · 1.75`; clockwise turns mirror the group with `scale.x = -1`. Color = `accentHex` (the app passes the design-system rust, read from CSS at mount).

- [ ] **Step 1: Write the failing tests**

`src/render/input.test.ts`:

```ts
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
  it('top face, right column, drag toward viewer -> R clockwise', () => {
    expect(resolveDrag([1, 1, 0], U, [0, 0, 1])).toEqual({ face: 'R', turns: 1 });
  });
  it('right face, drag up along back column -> B', () => {
    expect(resolveDrag([1, 1, -1], R, [0, 1, 0])).toEqual({ face: 'B', turns: 3 });
  });
  it('middle-slice drags return null', () => {
    expect(resolveDrag([0, 0, 1], F, [0, 1, 0])).toBeNull(); // front center, vertical drag
    expect(resolveDrag([0, 1, 1], F, [0, 1, 0])).toBeNull(); // top-middle, vertical -> M slice
  });
  it('degenerate drag (parallel to normal) returns null', () => {
    expect(resolveDrag([1, 1, 1], F, [0, 0, 1])).toBeNull();
  });
});
```

Sanity notes baked into these cases: front top row dragged right moves the U layer the way U' moves it (U clockwise sends the front row toward L); top-right column dragged toward the viewer is R clockwise (R sends the U-face right column to F); right-face back column dragged up is B' from B's own perspective — if one of these fails, re-derive with the move engine (`applyMoves` + `toStickers`) before touching the sign logic.

`src/render/overlay.test.ts`:

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/render/input.test.ts src/render/overlay.test.ts`
Expected: FAIL — cannot resolve `./input` / `./overlay`.

- [ ] **Step 3: Implement input, overlay, facade**

`src/render/input.ts`:

```ts
import { Plane, Raycaster, Vector2, Vector3, type Camera, type Mesh } from 'three';
import type { Move } from '../core';

/** Pure drag resolution — see plan for the derivation; tests pin the signs. */
export function resolveDrag(
  cubie: [number, number, number],
  normal: [number, number, number],
  drag: [number, number, number],
): Move | null {
  const d = new Vector3(...drag);
  const n = new Vector3(...normal);
  const v = new Vector3().crossVectors(d, n);
  const abs = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)];
  const axis = abs.indexOf(Math.max(...abs)) as 0 | 1 | 2;
  if (abs[axis] < 1e-6) return null;
  const layer = cubie[axis];
  if (layer === 0) return null;
  const FACES: [string, string][] = [['R', 'L'], ['U', 'D'], ['F', 'B']];
  const face = (layer > 0 ? FACES[axis][0] : FACES[axis][1]) as Move['face'];
  const sameSign = Math.sign(v.getComponent(axis)) === Math.sign(layer);
  return { face, turns: sameSign ? 1 : 3 };
}

export interface PointerDeps {
  canvas: HTMLCanvasElement;
  camera: Camera;
  cubies: Mesh[];
  isBusy(): boolean;
  setOrbitEnabled(enabled: boolean): void;
  onMove(move: Move): void;
}

const DRAG_THRESHOLD = 0.35;

export function attachPointerInput(deps: PointerDeps): () => void {
  const raycaster = new Raycaster();
  let gesture: {
    cubie: [number, number, number];
    normal: [number, number, number];
    plane: Plane;
    start: Vector3;
    fired: boolean;
  } | null = null;

  const ndc = (e: PointerEvent): Vector2 => {
    const rect = deps.canvas.getBoundingClientRect();
    return new Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
  };

  const onDown = (e: PointerEvent) => {
    if (deps.isBusy()) return;
    raycaster.setFromCamera(ndc(e), deps.camera);
    const hit = raycaster.intersectObjects(deps.cubies, false)[0];
    if (!hit || !hit.face) { deps.setOrbitEnabled(true); return; }
    deps.setOrbitEnabled(false);
    const normal = hit.face.normal; // meshes are axis-aligned at rest
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal.clone(), hit.point);
    gesture = {
      cubie: hit.object.userData.home as [number, number, number],
      normal: [normal.x, normal.y, normal.z],
      plane,
      start: hit.point.clone(),
      fired: false,
    };
  };

  const onMovePtr = (e: PointerEvent) => {
    if (!gesture || gesture.fired) return;
    raycaster.setFromCamera(ndc(e), deps.camera);
    const point = new Vector3();
    if (!raycaster.ray.intersectPlane(gesture.plane, point)) return;
    const d = point.sub(gesture.start);
    if (d.length() < DRAG_THRESHOLD) return;
    gesture.fired = true;
    const move = resolveDrag(gesture.cubie, gesture.normal, [d.x, d.y, d.z]);
    if (move) deps.onMove(move);
  };

  const onUp = () => { gesture = null; deps.setOrbitEnabled(true); };

  deps.canvas.addEventListener('pointerdown', onDown);
  deps.canvas.addEventListener('pointermove', onMovePtr);
  window.addEventListener('pointerup', onUp);
  return () => {
    deps.canvas.removeEventListener('pointerdown', onDown);
    deps.canvas.removeEventListener('pointermove', onMovePtr);
    window.removeEventListener('pointerup', onUp);
  };
}
```

`src/render/overlay.ts`:

```ts
import {
  ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion,
  TorusGeometry, Vector3,
} from 'three';
import type { CubeState, Move, PieceRef } from '../core';
import { cornerFacelet, edgeFacelet } from '../core';
import { FACELET_INFO, faceAxis } from './geometry';

export function faceletsOfPieces(state: CubeState, refs: PieceRef[]): number[] {
  return refs.flatMap((ref) =>
    ref.kind === 'edge'
      ? [...edgeFacelet[state.ep.indexOf(ref.piece)]]
      : [...cornerFacelet[state.cp.indexOf(ref.piece)]],
  );
}

export function buildHighlights(facelets: number[], accentHex: number): Group {
  const group = new Group();
  for (const i of facelets) {
    const { cubie, normal } = FACELET_INFO[i];
    const quad = new Mesh(
      new PlaneGeometry(0.86, 0.86),
      new MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.45 }),
    );
    quad.position.set(...cubie).addScaledVector(new Vector3(...normal), 0.51);
    quad.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...normal));
    group.add(quad);
  }
  return group;
}

export function buildArrow(move: Move, accentHex: number): Group {
  const group = new Group();
  const arc = move.turns === 2 ? Math.PI : Math.PI / 2;
  const material = new MeshBasicMaterial({ color: accentHex });
  const R = 1.05;
  group.add(new Mesh(new TorusGeometry(R, 0.05, 8, 48, arc), material));
  const head = new Mesh(new ConeGeometry(0.13, 0.3, 12), material);
  head.position.set(R * Math.cos(arc), R * Math.sin(arc), 0);
  head.rotation.z = arc; // cone default +y aligns with the CCW tangent at angle `arc`
  group.add(head);

  const { axis, sign } = faceAxis(move.face);
  const normal = new Vector3(); normal.setComponent(axis, sign);
  group.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), normal);
  group.position.copy(normal).multiplyScalar(1.75);
  // default arc runs counterclockwise (turns: 3); mirror for clockwise turns
  if (move.turns !== 3) group.scale.x = -1;
  return group;
}
```

`src/render/index.ts`:

```ts
import {
  AmbientLight, DirectionalLight, Group, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CubeState, Move, Step } from '../core';
import { buildCubeMeshes } from './cubeView';
import { createAnimator } from './animator';
import { attachPointerInput } from './input';
import { buildArrow, buildHighlights, faceletsOfPieces } from './overlay';

export { resolveDrag } from './input';

export interface CubeRenderer {
  setState(state: CubeState): void;
  playMove(move: Move, after: CubeState): void;
  showHint(step: Step, state: CubeState): void;
  clearHint(): void;
  isBusy(): boolean;
  dispose(): void;
}

export function createCubeRenderer(
  canvas: HTMLCanvasElement,
  opts: { accentHex: number; onUserMove(move: Move): void },
): CubeRenderer {
  const scene = new Scene();
  const view = buildCubeMeshes();
  scene.add(view.group);
  scene.add(new AmbientLight(0xffffff, 1.1));
  const key = new DirectionalLight(0xffffff, 1.4); key.position.set(4, 7, 5); scene.add(key);
  const fill = new DirectionalLight(0xffffff, 0.5); fill.position.set(-5, -3, -4); scene.add(fill);

  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(4.2, 4.4, 6.4);
  camera.lookAt(0, 0, 0);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = 4.5;
  controls.maxDistance = 12;

  const animator = createAnimator(view);
  let hintGroup: Group | null = null;

  const detachInput = attachPointerInput({
    canvas, camera,
    cubies: [...view.byKey.values()],
    isBusy: () => animator.isBusy(),
    setOrbitEnabled: (enabled) => { controls.enabled = enabled; },
    onMove: opts.onUserMove,
  });

  function resize(): void {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let last = performance.now();
  let raf = 0;
  const loop = (now: number) => {
    animator.tick(now - last);
    last = now;
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  function clearHint(): void {
    if (hintGroup) { scene.remove(hintGroup); hintGroup = null; }
  }

  return {
    setState: (state) => { view.snap(); view.paint(state); },
    playMove: (move, after) => animator.enqueue(move, after),
    showHint: (step, state) => {
      clearHint();
      hintGroup = new Group();
      hintGroup.add(buildHighlights(faceletsOfPieces(state, step.targetPieces), opts.accentHex));
      hintGroup.add(buildArrow(step.move, opts.accentHex));
      scene.add(hintGroup);
    },
    clearHint,
    isBusy: () => animator.isBusy(),
    dispose: () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      detachInput();
      controls.dispose();
      renderer.dispose();
    },
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/render/input.test.ts src/render/overlay.test.ts`
Expected: PASS (8 + 5 tests). If a `resolveDrag` sign case fails, verify the expectation against the move engine before flipping code signs (the test file's sanity notes say how).
Also run: `npx tsc --noEmit` — the facade must typecheck even though it has no unit test (the Playwright smoke exercises it).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(render): drag input, hint overlays and renderer facade"
```

---

### Task 6: App store — phase machine, timer, hints, history, persistence

**Files:**
- Create: `src/app/store.ts`, `src/app/format.ts`
- Test: `src/app/store.test.ts`, `src/app/format.test.ts`

**Interfaces:**
- Consumes: from `../core`: `applyMove`, `hintSession`, `isSolved`, `scramble`, `solve`, `solvedState`, types `CubeState`/`HintSession`/`Move`/`Step`; `zustand` `create`; tests use `mulberry32` from `../core/testing/seededRng` and `invertMoves`.
- Produces: `createAppStore(deps: AppDeps)` (test-injectable), `useAppStore` (module singleton with real deps), `personalBest(history): number | null`, types `SolveRecord`, `Phase`, `AppState`; `formatMs(ms): string`, `formatDate(iso): string`. Task 7 consumes `useAppStore` + helpers; Task 8's hook consumes `newScramble`/`devSolveInstant`/`phase`.

**Phase machine:** `idle → (newScramble) → scrambled → (first user move starts timer) → solving → (isSolved) → solved`. `solved`/`idle` allow free-play moves without timing. A fresh `hintSession()` is created per scramble (global constraint). Persistence: every store change serializes `{cube, phase, elapsedMs, hintsUsed, history}` to `localStorage['cube-coach:v1']`; restore resumes `solving` with `startedAt = now − elapsedMs` (timer paused while the tab was closed — spec's "restore exactly where you were").

- [ ] **Step 1: Write the failing tests**

`src/app/format.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { formatDate, formatMs } from './format';

describe('format', () => {
  it('formats elapsed milliseconds as m:ss.cc', () => {
    expect(formatMs(0)).toBe('0:00.00');
    expect(formatMs(7420)).toBe('0:07.42');
    expect(formatMs(83_456)).toBe('1:23.45');
    expect(formatMs(600_000)).toBe('10:00.00');
  });
  it('formats ISO dates as MM-DD', () => {
    expect(formatDate('2026-07-21T10:30:00.000Z')).toBe('07-21');
  });
});
```

`src/app/store.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { applyMove, invertMoves, scramble, solvedState, statesEqual } from '../core';
import { mulberry32 } from '../core/testing/seededRng';
import { createAppStore, personalBest, type AppDeps } from './store';

function fakeDeps(seed = 7): AppDeps & { advance(ms: number): void } {
  let t = 1_000_000;
  const mem = new Map<string, string>();
  return {
    now: () => t,
    random: mulberry32(seed),
    storage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    },
    advance: (ms) => { t += ms; },
  };
}

describe('app store', () => {
  let deps: ReturnType<typeof fakeDeps>;
  beforeEach(() => { deps = fakeDeps(); });

  it('newScramble produces an unsolved cube, resets hints, bumps version', () => {
    const store = createAppStore(deps);
    const v0 = store.getState().version;
    store.getState().newScramble();
    const s = store.getState();
    expect(s.phase).toBe('scrambled');
    expect(statesEqual(s.cube, solvedState())).toBe(false);
    expect(s.hintsUsed).toBe(0);
    expect(s.version).toBe(v0 + 1);
    // deterministic: the cube equals the scramble from the same seed
    const expected = scramble(mulberry32(7)).reduce(applyMove, solvedState());
    expect(statesEqual(s.cube, expected)).toBe(true);
  });

  it('timer starts on the first move, stops on solved, records the solve', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    const moves = invertMoves(scramble(mulberry32(7)));
    deps.advance(5_000); // idle gap before starting must not count
    store.getState().applyUserMove(moves[0]);
    expect(store.getState().phase).toBe('solving');
    deps.advance(42_000);
    for (const m of moves.slice(1)) store.getState().applyUserMove(m);
    const s = store.getState();
    expect(s.phase).toBe('solved');
    expect(s.elapsedMs).toBe(42_000);
    expect(s.history[0]).toMatchObject({ ms: 42_000, hints: 0 });
  });

  it('hints advance toward the solution; hinted solves are excluded from PB', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    for (let i = 0; i < 400 && store.getState().phase !== 'solved'; i++) {
      store.getState().requestHint();
      const hint = store.getState().hint;
      expect(hint).not.toBeNull();
      store.getState().applyUserMove(hint!.move);
    }
    const s = store.getState();
    expect(s.phase).toBe('solved');
    expect(s.history[0].hints).toBeGreaterThan(0);
    expect(personalBest(s.history)).toBeNull(); // no clean solve yet
  });

  it('personalBest picks the fastest hint-free solve only', () => {
    expect(personalBest([
      { ms: 90_000, date: 'd', hints: 2 },
      { ms: 120_000, date: 'd', hints: 0 },
      { ms: 150_000, date: 'd', hints: 0 },
    ])).toBe(120_000);
    expect(personalBest([])).toBeNull();
  });

  it('persists and restores across store instances (timer paused while closed)', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    const moves = invertMoves(scramble(mulberry32(7)));
    store.getState().applyUserMove(moves[0]);
    deps.advance(10_000);
    store.getState().tickTimer();
    const before = store.getState();

    deps.advance(999_999); // "closed tab" gap
    const restored = createAppStore(deps).getState();
    expect(statesEqual(restored.cube, before.cube)).toBe(true);
    expect(restored.phase).toBe('solving');
    expect(restored.elapsedMs).toBe(before.elapsedMs); // gap did not count
  });

  it('devSolveInstant drives the same reducer to solved', () => {
    const store = createAppStore(deps);
    store.getState().newScramble();
    store.getState().devSolveInstant();
    expect(store.getState().phase).toBe('solved');
    expect(store.getState().history.length).toBe(1);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/store.test.ts src/app/format.test.ts`
Expected: FAIL — cannot resolve `./store` / `./format`.

- [ ] **Step 3: Implement format and store**

`src/app/format.ts`:

```ts
export function formatMs(ms: number): string {
  const cs = Math.floor(ms / 10) % 100;
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${m}:${pad(s)}.${pad(cs)}`;
}

export function formatDate(iso: string): string {
  return iso.slice(5, 10); // MM-DD, compact meta column
}
```

`src/app/store.ts`:

```ts
import { create } from 'zustand';
import {
  applyMove, hintSession, isSolved, scramble, solve, solvedState,
  type CubeState, type HintSession, type Move, type Step,
} from '../core';

export interface SolveRecord { ms: number; date: string; hints: number }
export type Phase = 'idle' | 'scrambled' | 'solving' | 'solved';

export interface AppDeps {
  now(): number;
  random(): number;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
}

interface Persisted {
  cube: CubeState; phase: Phase; elapsedMs: number; hintsUsed: number; history: SolveRecord[];
}

export interface AppState {
  cube: CubeState;
  phase: Phase;
  startedAt: number | null;
  elapsedMs: number;
  hintsUsed: number;
  history: SolveRecord[];
  hint: Step | null;
  /** Bumps when the canvas must repaint wholesale (scramble / restore / devSolve). */
  version: number;
  newScramble(): void;
  applyUserMove(move: Move): void;
  requestHint(): void;
  clearHint(): void;
  tickTimer(): void;
  devSolveInstant(): void;
}

const KEY = 'cube-coach:v1';
const HISTORY_LIMIT = 50;

export function personalBest(history: SolveRecord[]): number | null {
  const clean = history.filter((r) => r.hints === 0);
  return clean.length ? Math.min(...clean.map((r) => r.ms)) : null;
}

export function createAppStore(deps: AppDeps) {
  let session: HintSession = hintSession();

  const load = (): Persisted | null => {
    try {
      const raw = deps.storage.getItem(KEY);
      if (!raw) return null;
      const p = JSON.parse(raw) as Persisted;
      return Array.isArray(p?.cube?.cp) ? p : null;
    } catch {
      return null;
    }
  };
  const saved = load();

  const store = create<AppState>()((set, get) => ({
    cube: saved?.cube ?? solvedState(),
    phase: saved?.phase ?? 'idle',
    startedAt: saved && saved.phase === 'solving' ? deps.now() - saved.elapsedMs : null,
    elapsedMs: saved?.elapsedMs ?? 0,
    hintsUsed: saved?.hintsUsed ?? 0,
    history: saved?.history ?? [],
    hint: null,
    version: 0,

    newScramble() {
      session = hintSession();
      const cube = scramble(deps.random).reduce(applyMove, solvedState());
      set((s) => ({
        cube, phase: 'scrambled', startedAt: null, elapsedMs: 0,
        hintsUsed: 0, hint: null, version: s.version + 1,
      }));
    },

    applyUserMove(move) {
      const s = get();
      const cube = applyMove(s.cube, move);
      if (s.phase === 'idle' || s.phase === 'solved') {
        set({ cube, hint: null }); // free play, untimed
        return;
      }
      let { phase, startedAt, elapsedMs, history } = s;
      if (phase === 'scrambled') { phase = 'solving'; startedAt = deps.now(); }
      if (phase === 'solving' && isSolved(cube)) {
        phase = 'solved';
        elapsedMs = startedAt === null ? 0 : deps.now() - startedAt;
        history = [
          { ms: elapsedMs, date: new Date(deps.now()).toISOString(), hints: s.hintsUsed },
          ...history,
        ].slice(0, HISTORY_LIMIT);
      }
      set({ cube, phase, startedAt, elapsedMs, history, hint: null });
    },

    requestHint() {
      const s = get();
      if (s.phase !== 'scrambled' && s.phase !== 'solving') return;
      const step = session.next(s.cube);
      if (step) set({ hint: step, hintsUsed: s.hintsUsed + 1 });
    },

    clearHint: () => set({ hint: null }),

    tickTimer() {
      const s = get();
      if (s.phase === 'solving' && s.startedAt !== null) {
        set({ elapsedMs: deps.now() - s.startedAt });
      }
    },

    devSolveInstant() {
      for (const stage of solve(get().cube)) {
        for (const step of stage.steps) get().applyUserMove(step.move);
      }
      set((s) => ({ version: s.version + 1 }));
    },
  }));

  store.subscribe((s) => {
    const p: Persisted = {
      cube: s.cube, phase: s.phase, elapsedMs: s.elapsedMs,
      hintsUsed: s.hintsUsed, history: s.history,
    };
    try { deps.storage.setItem(KEY, JSON.stringify(p)); } catch { /* quota / private mode */ }
  });

  return store;
}

const memoryStorage = (): Pick<Storage, 'getItem' | 'setItem'> => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

export const useAppStore = createAppStore({
  now: () => Date.now(),
  random: Math.random,
  storage: typeof localStorage !== 'undefined' ? localStorage : memoryStorage(),
});
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/app/store.test.ts src/app/format.test.ts`
Expected: PASS (6 + 2 tests). The hint-walk test exercises the real `hintSession` against a real scramble — if it exceeds the 400-step bound something regressed in core; do not raise the bound, investigate.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(app): exercise store with timer, hints, history and persistence"
```

---

### Task 7: Exercise UI — components and design-system chrome

**Files:**
- Create: `src/app/reasons.ts`, `src/app/components/CubeCanvas.tsx`, `src/app/components/TopBar.tsx`, `src/app/components/ExercisePanel.tsx`
- Modify: `src/app/App.tsx`, `src/app/main.tsx` (test hook), `src/app/styles/app.css` (full stylesheet)
- Test: `src/app/App.test.tsx` (jsdom)

**Interfaces:**
- Consumes: Task 5 facade (`createCubeRenderer` from `../../render`), Task 6 store + helpers, `REASON_KEYS`/`ReasonKey` from core.
- Produces: the complete exercise-mode UI; `window.__cubeTest` hook (only when `?test` is in the URL) exposing `{ scramble(): void; solveNow(): void; phase(): string }` for Task 8.

**Design-system compliance (binding):** tokens only; radius 0; hairlines `--border`; primary Scramble button = ink fill (`--primary-bg`/`--primary-fg`); Hint button = hairline with rust label (rust as interaction signal), hover = `--accent-tint`; focus = ink outline + inset 2px rust underline; eyebrows/tabs in JetBrains Mono caps (`--font-mono`, `--tracking-widest`); the timer is a Hanken light hero numeral (hero numbers stay Hanken — mono is for the dense history table); status line pairs color + glyph (●/✓) + words, never hue alone; dark theme comes free via the tokens (no theme code in Plan 2).

- [ ] **Step 1: Write the failing test**

`src/app/App.test.tsx`:

```tsx
// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('./components/CubeCanvas', () => ({
  CubeCanvas: () => <div data-testid="canvas-mock" />,
}));

import { App } from './App';

describe('App', () => {
  it('renders the shell: wordmark, tabs, canvas, exercise panel', () => {
    render(<App />);
    expect(screen.getByText('Cube Coach')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Scramble' })).toBeTruthy();
    expect(screen.getByTestId('canvas-mock')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Tutorial/ })).toHaveProperty('disabled', true);
  });

  it('scramble moves the status to awaiting-first-turn and enables Hint', () => {
    render(<App />);
    const hint = screen.getByRole('button', { name: 'Hint' }) as HTMLButtonElement;
    expect(hint.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Scramble' }));
    expect(screen.getByText(/your first turn starts the timer/i)).toBeTruthy();
    expect(hint.disabled).toBe(false);
  });

  it('requesting a hint shows a human reason with no move notation', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Scramble' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    const reason = document.querySelector('.hint-reason')!;
    expect(reason.textContent!.length).toBeGreaterThan(5);
    expect(reason.textContent).not.toMatch(/\b[UDFBRL]['2]?\b/); // no notation leaks
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/App.test.tsx`
Expected: FAIL — missing components/reasons.

- [ ] **Step 3: Implement the UI**

`src/app/reasons.ts` (Plan 3 replaces these with i18n; keys are compiler-checked complete):

```ts
import type { ReasonKey } from '../core';

export const REASON_TEXT: Record<ReasonKey, string> = {
  'cross.free': 'Free the white edge from the bottom layer',
  'cross.lift': 'Lift the white edge to the top, white facing up',
  'cross.align': 'Line the edge up with its matching center',
  'cross.tuck': 'Tuck the edge into the middle layer',
  'cross.drop': 'Drop the edge down into the white cross',
  'corner.free': 'Pop the white corner out of the bottom layer',
  'corner.align': 'Bring the corner above its home slot',
  'corner.insert': 'Repeat the 4-move dance until the corner clicks in',
  'middle.eject': 'Push the stuck edge back up to the top layer',
  'middle.align': "Match the edge's side color with its center",
  'middle.insert': 'Send the edge down into the middle layer',
  'yellowCross.setup': 'Turn the top to set up the yellow-cross pattern',
  'yellowCross.dance': 'Do the 6-move dance to grow the yellow cross',
  'yellowEdges.align': 'Turn the top to line up matching edges',
  'yellowEdges.cycle': 'Cycle the yellow edges toward home',
  'yellowCorners.cycle': 'Cycle the yellow corners toward their slots',
  'orient.twist': 'Repeat the 4 moves — the cube will look messy, trust it',
  'orient.next': 'Turn the top to bring the next corner in',
  'orient.final': 'One last turn to line everything up',
};
```

`src/app/components/CubeCanvas.tsx`:

```tsx
import { useEffect, useRef } from 'react';
import { applyMove } from '../../core';
import { createCubeRenderer, type CubeRenderer } from '../../render';
import { useAppStore } from '../store';

function accentFromCss(): number {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-accent').trim();
  return raw.startsWith('#') ? parseInt(raw.slice(1), 16) : 0x9c4631;
}

export function CubeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const renderer: CubeRenderer = createCubeRenderer(canvasRef.current!, {
      accentHex: accentFromCss(),
      onUserMove: (move) => {
        const st = useAppStore.getState();
        renderer.playMove(move, applyMove(st.cube, move));
        st.applyUserMove(move);
      },
    });
    renderer.setState(useAppStore.getState().cube);

    const unsubscribe = useAppStore.subscribe((s, prev) => {
      if (s.version !== prev.version) renderer.setState(s.cube);
      if (s.hint !== prev.hint) {
        if (s.hint) renderer.showHint(s.hint, s.cube);
        else renderer.clearHint();
      }
    });
    return () => { unsubscribe(); renderer.dispose(); };
  }, []);

  return <canvas ref={canvasRef} className="cube-canvas" aria-label="3×3 puzzle cube" />;
}
```

`src/app/components/TopBar.tsx`:

```tsx
export function TopBar() {
  return (
    <header className="topbar">
      <span className="wordmark">Cube Coach</span>
      <nav className="tabs" aria-label="Modes">
        <button className="tab active" aria-current="page">Exercise</button>
        <button className="tab" disabled title="Coming in a later update">
          Tutorial · soon
        </button>
      </nav>
    </header>
  );
}
```

`src/app/components/ExercisePanel.tsx`:

```tsx
import { useEffect } from 'react';
import { personalBest, useAppStore } from '../store';
import { formatDate, formatMs } from '../format';
import { REASON_TEXT } from '../reasons';

export function ExercisePanel() {
  const phase = useAppStore((s) => s.phase);
  const elapsedMs = useAppStore((s) => s.elapsedMs);
  const hintsUsed = useAppStore((s) => s.hintsUsed);
  const hint = useAppStore((s) => s.hint);
  const history = useAppStore((s) => s.history);
  const newScramble = useAppStore((s) => s.newScramble);
  const requestHint = useAppStore((s) => s.requestHint);
  const tickTimer = useAppStore((s) => s.tickTimer);

  useEffect(() => {
    if (phase !== 'solving') return;
    const id = setInterval(tickTimer, 100);
    return () => clearInterval(id);
  }, [phase, tickTimer]);

  const pb = personalBest(history);
  const canHint = phase === 'scrambled' || phase === 'solving';

  return (
    <aside className="panel">
      <p className="eyebrow">Exercise</p>
      <p className="timer">{formatMs(elapsedMs)}</p>
      <p className={`status status-${phase}`}>
        {phase === 'idle' && '● Ready — scramble to start'}
        {phase === 'scrambled' && '● Scrambled — your first turn starts the timer'}
        {phase === 'solving' && '● Solving…'}
        {phase === 'solved' &&
          `✓ Solved in ${formatMs(elapsedMs)}${hintsUsed > 0 ? ` · ${hintsUsed} hints` : ''}`}
      </p>
      <div className="actions">
        <button className="btn-primary" onClick={newScramble}>Scramble</button>
        <button className="btn-hint" onClick={requestHint} disabled={!canHint}>Hint</button>
      </div>
      {hint && <p className="hint-reason">{REASON_TEXT[hint.reasonKey]}</p>}
      <section className="history">
        <p className="eyebrow">Recent solves</p>
        {history.length === 0 ? (
          <p className="empty">No solves yet.</p>
        ) : (
          <table>
            <tbody>
              {history.slice(0, 8).map((r, i) => (
                <tr key={`${r.date}-${i}`}>
                  <td className="meta">{formatDate(r.date)}</td>
                  <td className="meta">{r.hints > 0 ? `● ${r.hints} hints` : ''}</td>
                  <td className="ms">{formatMs(r.ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pb !== null && (
          <p className="pb">Best (no hints): <strong>{formatMs(pb)}</strong></p>
        )}
      </section>
    </aside>
  );
}
```

`src/app/App.tsx`:

```tsx
import { CubeCanvas } from './components/CubeCanvas';
import { ExercisePanel } from './components/ExercisePanel';
import { TopBar } from './components/TopBar';

export function App() {
  return (
    <div className="app-shell">
      <TopBar />
      <main className="layout">
        <CubeCanvas />
        <ExercisePanel />
      </main>
    </div>
  );
}
```

`src/app/main.tsx` (append the test hook after the render call):

```tsx
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { useAppStore } from './store';
import '../../vendor/design-system/tokens.css';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(<App />);

if (new URLSearchParams(window.location.search).has('test')) {
  interface CubeTestHook { scramble(): void; solveNow(): void; phase(): string }
  (window as unknown as { __cubeTest: CubeTestHook }).__cubeTest = {
    scramble: () => useAppStore.getState().newScramble(),
    solveNow: () => useAppStore.getState().devSolveInstant(),
    phase: () => useAppStore.getState().phase,
  };
}
```

`src/app/styles/app.css` (replace entirely — tokens only, no raw values):

```css
.app-shell { min-height: 100dvh; display: flex; flex-direction: column; background: var(--s-window); }

.topbar {
  display: flex; align-items: center; justify-content: space-between;
  padding: var(--space-3) var(--space-6);
  border-bottom: var(--border-width) solid var(--border);
  background: var(--s-sidebar);
}
.wordmark { font-size: var(--text-lg); font-weight: var(--weight-semibold); letter-spacing: var(--tracking-tight); }
.tabs { display: flex; gap: var(--space-6); }
.tab {
  background: none; border: none; font: inherit; cursor: pointer;
  font-family: var(--font-mono); font-size: var(--text-xs);
  letter-spacing: var(--tracking-wider); text-transform: uppercase;
  color: var(--t3); padding: var(--space-2) 0;
  border-bottom: var(--border-width-bold) solid transparent;
  border-radius: var(--radius);
}
.tab.active { color: var(--t1); border-bottom-color: var(--color-accent); }
.tab:disabled { color: var(--t4); cursor: default; }

.layout { flex: 1; display: grid; grid-template-columns: 1fr 340px; min-height: 0; }
.cube-canvas { width: 100%; height: 100%; display: block; touch-action: none; }

.panel {
  border-left: var(--border-width) solid var(--border);
  background: var(--s-surface);
  padding: var(--space-6);
  display: flex; flex-direction: column; gap: var(--space-4);
  overflow-y: auto;
}
.eyebrow {
  font-family: var(--font-mono); font-size: var(--text-xs);
  letter-spacing: var(--tracking-widest); text-transform: uppercase; color: var(--t3);
}
.timer {
  font-size: var(--text-4xl); font-weight: var(--weight-light);
  letter-spacing: var(--tracking-tight); line-height: var(--leading-tight);
  font-variant-numeric: tabular-nums;
}
.status { font-size: var(--text-sm); color: var(--t2); }
.status-solved { color: var(--success); }

.actions { display: flex; gap: var(--space-3); }
.btn-primary {
  background: var(--primary-bg); color: var(--primary-fg);
  border: none; border-radius: var(--radius);
  padding: var(--space-3) var(--space-6);
  font: inherit; font-weight: var(--weight-medium); cursor: pointer;
}
.btn-primary:hover { background: var(--primary-hover); }
.btn-hint {
  background: none; color: var(--color-accent);
  border: var(--border-width) solid var(--border-strong); border-radius: var(--radius);
  padding: var(--space-3) var(--space-6);
  font: inherit; font-weight: var(--weight-medium); cursor: pointer;
}
.btn-hint:hover:not(:disabled) { background: var(--accent-tint); }
.btn-hint:disabled { color: var(--t4); border-color: var(--border); cursor: default; }
button:focus-visible {
  outline: var(--border-width) solid var(--color-ink);
  outline-offset: 1px;
  box-shadow: inset 0 -2px 0 var(--color-accent); /* the DS focus underline */
}

.hint-reason {
  font-size: var(--text-sm); color: var(--t2);
  border-left: var(--border-width-bold) solid var(--color-accent);
  padding-left: var(--space-3);
}

.history table { width: 100%; border-collapse: collapse; font-family: var(--font-mono); font-size: var(--text-sm); }
.history td { padding: var(--space-2) 0; border-bottom: var(--border-width) solid var(--border); }
.history td.ms { text-align: right; font-variant-numeric: tabular-nums; }
.history td.meta { color: var(--t3); }
.pb { font-size: var(--text-sm); color: var(--t2); }
.empty { font-size: var(--text-sm); color: var(--t3); }

@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; grid-template-rows: 58dvh auto; }
  .panel { border-left: none; border-top: var(--border-width) solid var(--border); }
}
```

- [ ] **Step 4: Run tests and build**

Run: `npx vitest run` — full suite green (App tests included).
Run: `npm run build` — tsc + vite clean.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(app): exercise mode UI with design-system chrome"
```

---

### Task 8: Playwright smoke tests (desktop + mobile) and README

**Files:**
- Create: `playwright.config.ts`, `e2e/exercise.spec.ts`, `README.md`
- Modify: `package.json` (script), `.gitignore`

**Interfaces:**
- Consumes: the `?test` hook from Task 7, the dev server.
- Produces: `npm run test:e2e` covering the spec's smoke requirement (desktop + mobile viewports: scramble → hint → programmatic solve).

- [ ] **Step 1: Install and configure**

```bash
npm i -D @playwright/test
npx playwright install chromium
npm pkg set scripts.test:e2e="playwright test"
printf 'test-results/\nplaywright-report/\n' >> .gitignore
```

`playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  use: { baseURL: 'http://localhost:4321' },
  webServer: {
    command: 'npm run dev -- --port 4321 --strictPort',
    url: 'http://localhost:4321',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }, // chromium-based mobile preset
  ],
});
```

- [ ] **Step 2: Write the smoke test**

`e2e/exercise.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __cubeTest?: { scramble(): void; solveNow(): void; phase(): string };
  }
}

test('scramble, hint and solve flow', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.addInitScript(() => localStorage.clear());
  await page.goto('/?test');
  await expect(page).toHaveTitle(/Cube Coach/);
  await expect(page.locator('canvas.cube-canvas')).toBeVisible();

  await page.getByRole('button', { name: 'Scramble' }).click();
  await expect(page.getByText(/your first turn starts the timer/i)).toBeVisible();

  await page.getByRole('button', { name: 'Hint' }).click();
  await expect(page.locator('.hint-reason')).toBeVisible();

  await page.evaluate(() => window.__cubeTest!.solveNow());
  await expect(page.getByText(/Solved in/)).toBeVisible();
  await expect(page.locator('.history td.ms').first()).toBeVisible();

  expect(errors).toEqual([]);
});
```

- [ ] **Step 3: Write the README**

`README.md`:

```markdown
# Cube Coach

A free web trainer for the classic 3×3 twisty puzzle. Learn hands-on —
the app shows which face to turn and why, no notation, no formulas.

**Status:** exercise mode (scramble · timer · hints · history). Tutorial
mode, 繁體中文, and deployment come next.

## Develop

    npm install
    npm run dev        # vite dev server
    npx vitest run     # unit + property tests
    npm run test:e2e   # playwright smoke (desktop + mobile)
    npm run build      # typecheck + production build

## Layout

    src/core/    pure cube engine + layer-by-layer teaching solver (no deps)
    src/render/  three.js cube: meshes, animation, drag input, hint overlays
    src/app/     React exercise UI on the personal design system

Spec and plans live in `docs/superpowers/`.
```

- [ ] **Step 4: Run the smoke tests**

Run: `npx playwright test`
Expected: 2 passed (desktop + mobile). On failure, `npx playwright test --reporter=line --trace on` and read the trace before touching app code.

- [ ] **Step 5: Full verification**

Run: `npx vitest run` (all green) and `npm run build` (clean).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "test(e2e): playwright smoke for exercise flow, README"
```

---

## Plan Self-Review Notes

- **Spec coverage (Plan 2 slice):** three.js cube with drag-to-turn + orbit ✔ (T2-T5), drag threshold guard ✔ (T5), arrows + sticker highlights in rust ✔ (T5), scramble button ✔, timer start-on-first-move / stop-on-solved ✔ (T6), hint via one `hintSession` per scramble ✔ (T6), hint-free PB rule ✔ (T6), history (last 50) ✔, `localStorage` persistence incl. mid-solve restore ✔ (T6), design-system chrome light+dark via tokens ✔ (T7), desktop + mobile layouts ✔ (T7 CSS), Playwright smoke desktop+mobile ✔ (T8). Deferred to Plan 3 by design: tutorial mode, i18n & language toggle, font vendoring, deploy, WebGL-unavailable fallback message polish (currently a blank canvas — Plan 3 adds the guard), REASON_TEXT replacement by i18n.
- **Known risks:** the `resolveDrag` sign conventions and the Task 3 "12 changed stickers" expectation are hand-derived — each has a targeted test whose failure notes say how to re-derive from the move engine rather than guess. `attachPointerInput`/`createCubeRenderer` have no unit tests (browser-only); the Playwright smoke plus manual run are their gate.
- **Type consistency check:** `CubeRenderer` is defined once in `src/render/index.ts` and consumed only by CubeCanvas; `AppDeps`/`AppState` defined once in store.ts; `REASON_TEXT` is `Record<ReasonKey, string>` so a core vocabulary change breaks the build loudly.

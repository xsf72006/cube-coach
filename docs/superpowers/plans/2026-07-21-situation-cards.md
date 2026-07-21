# Situation Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make guided tutorial mode actually teach: name the situation the solver recognized, show that situation's recipe, and recap the pattern when a piece lands — instead of streaming single-move imperatives.

**Architecture:** Each solver stage already branches on exactly these situations; we tag every emitted `Step` with a `caseKey` naming its branch (purely additive — move sequences unchanged). A language-independent `CASE_RECIPES` table maps each case to its ordered list of existing `ReasonKey`s, so both languages get recipes for free through the existing `REASONS` dictionaries. New bilingual `CASE_CONTENT` prose teaches recognition; the store detects when a piece lands (targetPieces change) to fire a recap; `TutorialPanel` renders the card in guided mode only.

**Tech Stack:** TypeScript strict, vitest, React 19, Playwright. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-07-21-situation-cards-design.md`

## Global Constraints

- The word "Rubik" must never appear anywhere user-facing (strings, copy, titles).
- UI strings must never contain move notation (no standalone U/D/F/B/R/L tokens, no `R'`/`U2` forms) — tests enforce `/\b[UDFBRL]['2]/` and standalone-letter checks.
- zh copy is HK-register 繁體中文 using the established vocabulary: 角塊 (corner), 邊塊 (edge), 中心 (center), 方塊 (the cube). Match the voice of the existing `STAGE_CONTENT`/`REASONS` strings. Copy in this plan is final — transcribe it verbatim, do not rewrite it.
- CSS uses design-system tokens only (`var(--token)`); rust (`--color-accent`) only as the current-step emphasis marker; radius 0; no shadows.
- App/render code imports core only via the `src/core/index.ts` barrel.
- Solver move sequences must not change — tagging is additive. The existing pipeline test (1000 scrambles) must stay green untouched.
- TDD, frequent commits. Branch: `situation-cards` off `main`.

---

### Task 1: Core case model — CASE_KEYS, CASE_RECIPES, tagged solver stages

**Files:**
- Modify: `src/core/types.ts`
- Modify: `src/core/solver/steps.ts` (push signature)
- Modify: `src/core/solver/whiteCross.ts`, `whiteCorners.ts`, `middleEdges.ts`, `yellowCross.ts`, `yellowEdges.ts`, `yellowCornersPos.ts`, `yellowCornersOrient.ts`
- Modify: `src/core/index.ts` (barrel exports)
- Modify: `src/core/solver/steps.test.ts` (update `push` call sites to the new signature — keep assertions' intent identical)
- Create: `src/core/solver/cases.test.ts`

**Interfaces:**
- Consumes: existing `Step`, `ReasonKey`, `push`, `randomStates` (from `src/core/testing/random`), `solve`.
- Produces (later tasks rely on these exact names): `CASE_KEYS: readonly CaseKey[]`, `type CaseKey`, `CASE_RECIPES: Record<CaseKey, ReasonKey[]>`, `Step.caseKey: CaseKey` — all exported from the `src/core` barrel.

- [ ] **Step 1: Write failing tests** — `src/core/solver/cases.test.ts`:

```typescript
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
```

Coverage-count note: the 400/seed-5000 set must reach all 20 cases. If the
coverage test fails on count alone (a case genuinely never occurs in that
set), raise 400 until it passes and freeze the number — it is deterministic,
so this is a one-time calibration, not a flake.

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/solver/cases.test.ts`
Expected: FAIL — `CASE_KEYS` not exported.

- [ ] **Step 3: Add the case model to `src/core/types.ts`** — append after the `ReasonKey` block, and add `caseKey` to `Step`:

```typescript
export const CASE_KEYS = [
  'cross.petal', 'cross.flippedTop', 'cross.trappedBottom', 'cross.inMiddle',
  'corner.stuckBottom', 'corner.parkedTop',
  'middle.stuck', 'middle.onTop',
  'yellowCross.dot', 'yellowCross.lShape', 'yellowCross.line',
  'yellowEdges.finalAlign', 'yellowEdges.adjacentPair', 'yellowEdges.oppositePair', 'yellowEdges.noAnchor',
  'yellowCorners.oneHome', 'yellowCorners.noneHome',
  'orient.twistCorner', 'orient.bringNext', 'orient.lastAlign',
] as const;
export type CaseKey = (typeof CASE_KEYS)[number];

/** Each situation's canonical recipe, as ordered reason keys. Steps a solver
 * skips (e.g. an already-aligned piece) simply never highlight. */
export const CASE_RECIPES: Record<CaseKey, ReasonKey[]> = {
  'cross.petal': ['cross.align', 'cross.drop'],
  'cross.flippedTop': ['cross.align', 'cross.tuck'],
  'cross.trappedBottom': ['cross.free'],
  'cross.inMiddle': ['cross.lift'],
  'corner.stuckBottom': ['corner.free'],
  'corner.parkedTop': ['corner.align', 'corner.insert'],
  'middle.stuck': ['middle.eject'],
  'middle.onTop': ['middle.align', 'middle.insert'],
  'yellowCross.dot': ['yellowCross.dance'],
  'yellowCross.lShape': ['yellowCross.setup', 'yellowCross.dance'],
  'yellowCross.line': ['yellowCross.setup', 'yellowCross.dance'],
  'yellowEdges.finalAlign': ['yellowEdges.align'],
  'yellowEdges.adjacentPair': ['yellowEdges.align', 'yellowEdges.cycle'],
  'yellowEdges.oppositePair': ['yellowEdges.align', 'yellowEdges.cycle'],
  'yellowEdges.noAnchor': ['yellowEdges.cycle'],
  'yellowCorners.oneHome': ['yellowCorners.cycle'],
  'yellowCorners.noneHome': ['yellowCorners.cycle'],
  'orient.twistCorner': ['orient.twist'],
  'orient.bringNext': ['orient.next'],
  'orient.lastAlign': ['orient.final'],
};
```

And change the `Step` interface to:

```typescript
/** One solver move plus what the UI needs to teach it. */
export interface Step { move: Move; reasonKey: ReasonKey; caseKey: CaseKey; targetPieces: PieceRef[] }
```

- [ ] **Step 4: Extend `push` in `src/core/solver/steps.ts`:**

```typescript
import type { CaseKey, CubeState, Move, PieceRef, ReasonKey, Step } from '../types';

export function push(
  ctx: Ctx, moves: Move[], reasonKey: ReasonKey, caseKey: CaseKey, targetPieces: PieceRef[],
): void {
  for (const move of moves) {
    ctx.state = applyMove(ctx.state, move);
    ctx.steps.push({ move, reasonKey, caseKey, targetPieces });
  }
}
```

(Everything else in the file is unchanged.)

- [ ] **Step 5: Tag all seven stages.** Only the `push` calls (and, where noted, a small local variable) change — control flow and move choices are untouched. Exact replacements:

`whiteCross.ts` — inner loop body becomes:

```typescript
      if (slot >= 4 && slot <= 7) {
        // Wrong/flipped in the D layer: half-turn it up to the U layer.
        push(ctx, alg(`${HOME_FACE[slot]}2`), 'cross.free', 'cross.trappedBottom', target);
      } else if (slot >= 8) {
        push(ctx, alg(LIFT[`${slot}:${eo}`]), 'cross.lift', 'cross.inMiddle', target);
      } else if (eo === 0) {
        // Petal: align above home center, then drop in with a half turn.
        push(ctx, uTurns(slot, piece - 4), 'cross.align', 'cross.petal', target);
        push(ctx, alg(`${HOME_FACE[piece]}2`), 'cross.drop', 'cross.petal', target);
      } else {
        // Flipped in the U layer: park it over its own home column, tuck into E slice.
        push(ctx, uTurns(slot, piece - 4), 'cross.align', 'cross.flippedTop', target);
        push(ctx, alg(HOME_FACE[piece]), 'cross.tuck', 'cross.flippedTop', target);
      }
```

`whiteCorners.ts`:

```typescript
      if (slot >= 4) {
        push(ctx, alg(KICK[slot]), 'corner.free', 'corner.stuckBottom', target);
        continue;
      }
      if (slot !== piece - 4) push(ctx, uTurns(slot, piece - 4), 'corner.align', 'corner.parkedTop', target);
      push(ctx, alg(SEXY[piece]), 'corner.insert', 'corner.parkedTop', target);
```

`middleEdges.ts`:

```typescript
      if (slot >= 8) {
        // Wrong or flipped in the E slice: eject via that slot's own insert.
        const face = edgeColor[slot][0]; // the slot's F/B face
        push(ctx, alg(INSERT[`${slot}:${face}`]), 'middle.eject', 'middle.stuck', target);
        continue;
      }
      // In the U layer. eo=0 -> first color faces U, so side sticker is c2.
      const [c1, c2] = edgeColor[piece];
      const sideColor = eo === 0 ? c2 : c1;
      push(ctx, uTurns(slot, FACE_TO_USLOT[sideColor]!), 'middle.align', 'middle.onTop', target);
      push(ctx, alg(INSERT[`${piece}:${sideColor}`]), 'middle.insert', 'middle.onTop', target);
```

`yellowCross.ts` — the loop body after the `count === 4` break becomes (note `caseKey` records which anchor pattern matched; search order and `setup` values are identical to before):

```typescript
    let caseKey: CaseKey = 'yellowCross.dot';
    if (count === 2) {
      // After k U turns, new slot j holds old slot (j - k). Find k matching either
      // the L-shape anchored at UL(2)+UB(3) or the line at UR(0)+UL(2).
      let setup = 0;
      for (let k = 0; k < 4; k++) {
        const rot = (j: number) => up[(j - k + 4) % 4];
        if (rot(2) && rot(3)) { setup = k; caseKey = 'yellowCross.lShape'; break; }
        if (rot(0) && rot(2)) { setup = k; caseKey = 'yellowCross.line'; break; }
      }
      if (setup > 0) {
        push(ctx, [{ face: 'U', turns: setup as 1 | 2 | 3 }], 'yellowCross.setup', caseKey, target);
      }
    }
    push(ctx, alg(DANCE), 'yellowCross.dance', caseKey, target);
```

Add `CaseKey` to the type import at the top of the file.

`yellowEdges.ts` — the resolution block becomes:

```typescript
    if (done >= 0) {
      if (done > 0) push(ctx, [{ face: 'U', turns: done as 1 | 2 | 3 }], 'yellowEdges.align', 'yellowEdges.finalAlign', target);
      break;
    }
    const setup = adjacentSetup >= 0 ? adjacentSetup : oppositeSetup;
    const caseKey: CaseKey = adjacentSetup >= 0 ? 'yellowEdges.adjacentPair'
      : oppositeSetup >= 0 ? 'yellowEdges.oppositePair' : 'yellowEdges.noAnchor';
    if (setup > 0) {
      push(ctx, [{ face: 'U', turns: setup as 1 | 2 | 3 }], 'yellowEdges.align', caseKey, target);
    }
    // (keep the existing explanatory comment about unaligned Sune here)
    push(ctx, alg(SUNE), 'yellowEdges.cycle', caseKey, target);
```

Add `CaseKey` to the type import.

`yellowCornersPos.ts`:

```typescript
    const anchor = fixed.length === 1 ? fixed[0] : 0;
    const caseKey: CaseKey = fixed.length === 1 ? 'yellowCorners.oneHome' : 'yellowCorners.noneHome';
    push(ctx, alg(CYCLE[anchor]), 'yellowCorners.cycle', caseKey, target);
```

Add `CaseKey` to the type import.

`yellowCornersOrient.ts` — the three `push` calls become:

```typescript
      push(ctx, alg(TWIST), 'orient.twist', 'orient.twistCorner', occupant);
      push(ctx, alg(TWIST), 'orient.twist', 'orient.twistCorner', occupant);
```

```typescript
      push(ctx, alg('U'), 'orient.next', 'orient.bringNext', [{ kind: 'corner', piece: ctx.state.cp[3] }]);
```

```typescript
      push(ctx, [{ face: 'U', turns: k as 1 | 2 | 3 }], 'orient.final', 'orient.lastAlign', target);
```

- [ ] **Step 6: Barrel exports** — in `src/core/index.ts` change the first two lines to:

```typescript
export type { CubeState, Move, Face, Step, PieceRef, ReasonKey, CaseKey } from './types';
export { REASON_KEYS, CASE_KEYS, CASE_RECIPES, CORNERS, EDGES } from './types';
```

- [ ] **Step 7: Fix `src/core/solver/steps.test.ts`** — update every `push(...)` call to the 5-argument signature by inserting a valid caseKey for the reasonKey used (e.g. a call pushing `'cross.align'` uses `'cross.petal'`). Do not change what the tests assert.

- [ ] **Step 8: Full run**

Run: `npx vitest run`
Expected: all suites PASS, including the untouched pipeline property test (proof the move sequences did not change). `npx tsc --noEmit` also clean.

- [ ] **Step 9: Commit**

```bash
git add -A src/core
git commit -m "feat(core): tag every solver step with its situation caseKey + CASE_RECIPES"
```

---

### Task 2: Bilingual case copy — CASE_CONTENT

**Files:**
- Modify: `src/app/curriculum.ts`
- Modify: `src/app/curriculum.test.ts` (append tests)

**Interfaces:**
- Consumes: `CaseKey`, `CASE_KEYS` from `../core`; `Lang` from `./store`.
- Produces: `CASE_CONTENT: Record<Lang, Record<CaseKey, CaseContent>>` with `interface CaseContent { situation: string; recap: string }` — Task 4 imports `CASE_CONTENT` from `./curriculum` (from the components dir: `../curriculum`).

- [ ] **Step 1: Write failing tests** — append to `src/app/curriculum.test.ts`:

```typescript
import { CASE_KEYS } from '../core';
import { CASE_CONTENT } from './curriculum';

describe('case content', () => {
  it('every case has substantial situation and recap copy in both languages', () => {
    for (const lang of ['en', 'zh'] as const) {
      for (const key of CASE_KEYS) {
        expect(CASE_CONTENT[lang][key].situation.length, `${lang} ${key}`).toBeGreaterThan(10);
        expect(CASE_CONTENT[lang][key].recap.length, `${lang} ${key}`).toBeGreaterThan(5);
      }
    }
  });

  it('case copy contains no move notation and no trademark', () => {
    for (const lang of ['en', 'zh'] as const) {
      for (const key of CASE_KEYS) {
        const text = CASE_CONTENT[lang][key].situation + CASE_CONTENT[lang][key].recap;
        expect(text).not.toMatch(/\b[UDFBRL]['2]/);
        expect(text).not.toMatch(/\b[UDFBRL]\b/);
        expect(text.toLowerCase()).not.toContain('rubik');
      }
    }
  });
});
```

(Merge imports with the file's existing imports; keep existing tests untouched.)

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/app/curriculum.test.ts`
Expected: FAIL — `CASE_CONTENT` not exported.

- [ ] **Step 3: Add to `src/app/curriculum.ts`** — import `CaseKey` alongside `StageKey` from `'../core'`, then append verbatim:

```typescript
export interface CaseContent { situation: string; recap: string }

export const CASE_CONTENT: Record<Lang, Record<CaseKey, CaseContent>> = {
  en: {
    'cross.petal': {
      situation: 'This white edge is on top with white facing up — the easy case. Once its side color sits over the matching center, a straight drop lands it perfectly in the cross.',
      recap: 'White-up edge on top: line it up, drop it in. Most edges take this route home.',
    },
    'cross.flippedTop': {
      situation: 'This white edge is on top but flipped — white faces sideways, so dropping it now would leave white sticking out. It takes the side door instead: tuck it into the middle layer, and from there it can come up the right way round.',
      recap: 'Flipped edges never drop straight in — the tuck-and-relift turns them the right way round.',
    },
    'cross.trappedBottom': {
      situation: 'This white edge is already in the bottom layer, but in the wrong spot or flipped. There is no fixing it down there — send it up to the top first, where there is room to work.',
      recap: 'Wrong in the bottom? Straight up to the top. Fix pieces where there is room.',
    },
    'cross.inMiddle': {
      situation: 'This white edge is stuck in the middle layer. The short lift brings it up to the top with white facing up — and puts everything else back exactly as it was.',
      recap: 'Middle-layer edges get lifted out to the top, then handled like any petal.',
    },
    'corner.stuckBottom': {
      situation: 'This white corner is in the bottom layer but wrong — the wrong seat, or the right seat twisted. Popping it up to the top frees it without disturbing the corners that are already correct.',
      recap: 'A corner seated wrong gets popped out before it can go in right.',
    },
    'corner.parkedTop': {
      situation: 'This white corner is on top. Park it directly above its home — the spot between its three matching colors — then repeat the four-move dance. Each round turns the corner a little; the moment white faces down, it clicks in.',
      recap: 'Park above home, dance until it clicks. Same dance every time — that is the whole trick.',
    },
    'middle.stuck': {
      situation: 'This middle edge is sitting in a middle slot, but the wrong one or the wrong way round. Running the insert moves on that slot pushes it back up to the top, where it can start over.',
      recap: 'A stuck middle edge gets ejected up top first — the moves that insert are the moves that eject.',
    },
    'middle.onTop': {
      situation: 'This middle edge is on top. First match its side sticker to the center of the same color — then the long trip down walks it into its slot without breaking the bottom layers.',
      recap: 'Match the side color first, then insert. The detour is what keeps the bottom intact.',
    },
    'yellowCross.dot': {
      situation: 'No yellow edges point up yet — just the yellow center dot. Do the six-move dance once and a shape will appear; the shape tells us what to do next.',
      recap: 'From a dot, the dance always grows something — check what shape appeared.',
    },
    'yellowCross.lShape': {
      situation: 'Two neighboring yellow edges point up, making an elbow. Turn the top until its arms point to the back and the left, then dance: the elbow grows into a line, and the line into the cross.',
      recap: 'The elbow goes back-left, then dance. Shapes always grow: dot, elbow, line, cross.',
    },
    'yellowCross.line': {
      situation: 'Two opposite yellow edges point up — a line. Turn the top until the line runs left to right, then one dance finishes the cross.',
      recap: 'A sideways line plus one dance makes the yellow cross.',
    },
    'yellowEdges.finalAlign': {
      situation: 'Good news — the four top edges are already in the right order. They just need one turn of the top to line every color up with its side.',
      recap: 'Sometimes the order is already right — always check before cycling.',
    },
    'yellowEdges.adjacentPair': {
      situation: 'Turn the top slowly and watch the edge colors: two neighboring edges can match their sides at the same time. Park that pair at the back and left — the cycle sequence then swaps the remaining two into place.',
      recap: 'Find a neighboring pair, park it back-left, cycle the rest.',
    },
    'yellowEdges.oppositePair': {
      situation: 'The two edges that can match sit across from each other, not side by side. Line them up anyway and run the cycle — it will not finish the job, but it turns this into the neighboring-pair situation, which the next round solves.',
      recap: 'An opposite pair takes two rounds: one cycle to make them neighbors, one to finish.',
    },
    'yellowEdges.noAnchor': {
      situation: 'Right now no two edges can match at the same time, whichever way you turn the top. Run the cycle once anyway — it reshuffles the edges into a pattern that can be lined up.',
      recap: 'When nothing lines up, cycle once and look again.',
    },
    'yellowCorners.oneHome': {
      situation: 'One top corner already sits in its right seat — the one whose three colors match its surroundings. Keep it as the anchor: the cycle sequence spins the other three around it until everyone is seated.',
      recap: 'Find the seated corner, anchor it, cycle the rest around it.',
    },
    'yellowCorners.noneHome': {
      situation: 'No top corner is in its right seat yet. Run the cycle once from any angle — it will seat at least one corner, and that one becomes your anchor for the next round.',
      recap: 'No anchor yet? One cycle always creates one.',
    },
    'orient.twistCorner': {
      situation: 'This corner is in the work spot at the front-right, but its yellow faces sideways. Repeat the four moves — always the complete set, never stopping halfway — until yellow points up. The lower layers will look wrecked while you work. They are not: the same moves that scramble them put them back.',
      recap: 'Twist done. The mess below repairs itself — those moves are their own undo.',
    },
    'orient.bringNext': {
      situation: 'This corner is done — its yellow points up. Do not turn the whole thing: turn only the top, so the next twisted corner arrives in the same front-right work spot. One work spot; every corner visits it.',
      recap: 'Corners come to the work spot — the work spot never moves.',
    },
    'orient.lastAlign': {
      situation: 'Every yellow sticker points up — the twisting is over. One last turn of the top lines the layers up, and the whole thing is solved.',
      recap: 'That is the solve. Every scramble ends with this same final turn.',
    },
  },
  zh: {
    'cross.petal': {
      situation: '這顆白色邊塊在頂層，白色朝上 — 最容易的情況。讓它側面的顏色對正同色中心，然後直接轉落去，就會端正地嵌入十字。',
      recap: '白色朝上的邊塊：對齊中心，直落入位。大部分邊塊最後都走這條路。',
    },
    'cross.flippedTop': {
      situation: '這顆白色邊塊在頂層，但反轉了 — 白色朝側面，現在直接落去，白色會露在外面。要走側門：先收入中層，之後就能以正確方向升上來。',
      recap: '反轉的邊塊不能直落 — 先收入中層再抽上來，方向就正了。',
    },
    'cross.trappedBottom': {
      situation: '這顆白色邊塊已經在底層，但位置錯了或者反轉了。在底層無法修正 — 先送上頂層，那裡才有空間處理。',
      recap: '底層擺錯的，先送上頂層。有空間才好辦事。',
    },
    'cross.inMiddle': {
      situation: '這顆白色邊塊卡在中層。用短短幾步把它抽上頂層，白色會朝上 — 其他部分則原封不動。',
      recap: '卡在中層的邊塊先抽上頂層，之後照花瓣的方法處理。',
    },
    'corner.stuckBottom': {
      situation: '這顆白色角塊在底層，但不對 — 坐錯了位，或者坐對位但扭歪了。先把它撬上頂層，過程不會影響已經完成的角塊。',
      recap: '坐得不對的角塊，先撬出來才能坐得正。',
    },
    'corner.parkedTop': {
      situation: '這顆白色角塊在頂層。先把它停在自己家的正上方 — 三種顏色相符的那個角 — 然後重複四步小舞。每跳一輪，角塊就轉一點；白色朝下的一刻，它就卡入位。',
      recap: '停在家門口，跳舞直到卡入位。每次都是同一支舞 — 這就是全部秘訣。',
    },
    'middle.stuck': {
      situation: '這顆中層邊塊在中層，但坐錯了槽，或者方向反了。對那個槽做一次插入步法，就會把它推回頂層，重新開始。',
      recap: '卡錯位的中層邊塊先推回頂層 — 插入的步法同時也是彈出的步法。',
    },
    'middle.onTop': {
      situation: '這顆中層邊塊在頂層。先讓它側面的貼紙對正同色中心，然後走一段較長的路落入自己的槽 — 繞路正是為了不破壞下面兩層。',
      recap: '先對齊側面顏色，再插入。繞遠路，下面才保得住。',
    },
    'yellowCross.dot': {
      situation: '頂面還沒有黃色邊塊朝上 — 只有中間一點黃。先跳一次六步舞，會長出一個形狀；看形狀就知道下一步。',
      recap: '由一點開始，跳舞總會長出形狀 — 記得看看長成什麼。',
    },
    'yellowCross.lShape': {
      situation: '兩顆相鄰的黃色邊塊朝上 — 一個曲尺形。轉動頂層，讓兩臂指向後方和左方，然後跳舞：曲尺會變成一條線，線再變成十字。',
      recap: '曲尺放後左，然後跳舞。形狀的路線：一點、曲尺、一條線、十字。',
    },
    'yellowCross.line': {
      situation: '兩顆相對的黃色邊塊朝上 — 一條線。轉動頂層讓線橫放，再跳一次舞，十字就完成。',
      recap: '橫線加一支舞，就是黃色十字。',
    },
    'yellowEdges.finalAlign': {
      situation: '好消息 — 頂層四顆邊塊的次序已經正確，只差轉一下頂層，讓每種顏色對上自己的側面。',
      recap: '有時次序本來就對 — 動手輪換之前，先檢查一次。',
    },
    'yellowEdges.adjacentPair': {
      situation: '慢慢轉動頂層，留意邊塊顏色：有兩顆相鄰的邊塊可以同時對上側面。把這一對安放在後方和左方，然後用輪換步法，把餘下兩顆換到正確位置。',
      recap: '找到相鄰的一對，安放在後左，輪換其餘。',
    },
    'yellowEdges.oppositePair': {
      situation: '能對上的兩顆邊塊隔著頂面相對，不是相鄰。照樣對齊，跑一次輪換 — 這次不會完成，但會把局面變成相鄰的情況，下一輪就能收尾。',
      recap: '相對的一對要兩輪：一輪變相鄰，一輪完成。',
    },
    'yellowEdges.noAnchor': {
      situation: '現在無論怎樣轉頂層，都湊不出能同時對上的一對。照樣跑一次輪換 — 它會把邊塊重新洗成可以對齊的排列。',
      recap: '對不上就先輪換一次，再看一次。',
    },
    'yellowCorners.oneHome': {
      situation: '有一顆頂層角塊已經坐對位 — 它的三種顏色跟周圍相符。以它為錨：用輪換步法讓其餘三顆繞著它轉，直到全部坐好。',
      recap: '找出坐對的角塊，以它為錨，輪換其餘。',
    },
    'yellowCorners.noneHome': {
      situation: '還沒有角塊坐對位。從任何角度跑一次輪換 — 至少會有一顆入座，它就是下一輪的錨。',
      recap: '未有錨？輪換一次就會出現一個。',
    },
    'orient.twistCorner': {
      situation: '這顆角塊在右前方的工作位，但黃色朝側面。重複那四步 — 每次都要做完整一組，切勿中途停 — 直到黃色朝上。過程中下面兩層會看似壞了。其實沒有：弄亂它們的步法，也正是還原它們的步法。',
      recap: '扭好一顆。下面的亂會自己修復 — 這套步法自己會抵消自己。',
    },
    'orient.bringNext': {
      situation: '這顆角塊黃色朝上 — 完成了。不要轉整個方塊：只轉頂層，把下一顆未扭好的角塊帶到同一個右前方工作位。工作位只有一個，每顆角塊輪流來。',
      recap: '角塊來遷就工作位 — 工作位永遠不動。',
    },
    'orient.lastAlign': {
      situation: '所有黃色都朝上 — 扭轉結束。最後轉一下頂層，層層對齊，整個方塊就還原了。',
      recap: '這就是還原。每次打亂，都以同一個最後一轉作結。',
    },
  },
};
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/app/curriculum.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/curriculum.ts src/app/curriculum.test.ts
git commit -m "feat(app): bilingual situation + recap copy for all 20 solver cases"
```

---

### Task 3: Store — recap detection on piece landing

**Files:**
- Modify: `src/app/store.ts`
- Modify: `src/app/store.test.ts` (append tests)

**Interfaces:**
- Consumes: `Step.caseKey`, `type CaseKey`, `type PieceRef` from `'../core'`.
- Produces: `TutorialState.recap: CaseKey | null` (transient, never persisted) — Task 4 reads `tut.recap`.

- [ ] **Step 1: Write failing tests** — append inside the existing `describe('tutorial machine', ...)` block in `src/app/store.test.ts` (reuse the file's existing imports/helpers; add `alg`, `applyMoves` to the `'../core'` import if missing):

```typescript
  it('sets a recap when a piece lands home and clears it at stage completion', () => {
    const store = createAppStore(deps);
    store.getState().setMode('tutorial');
    store.setState({ cube: applyMoves(solvedState(), alg('F2 R2')) });
    store.getState().beginStage();
    const t0 = store.getState().tutorial;
    expect(t0.phase).toBe('working');
    expect(t0.recap).toBeNull();
    expect(t0.plan.length).toBe(2); // two petals, both already aligned: drop, drop
    store.getState().applyUserMove(t0.plan[0].move); // first edge lands home
    expect(store.getState().tutorial.recap).toBe('cross.petal');
    store.getState().applyUserMove(store.getState().tutorial.plan[1].move); // stage done
    const t1 = store.getState().tutorial;
    expect(t1.phase).toBe('stageDone');
    expect(t1.recap).toBeNull();
  });

  it('a deviation or an undo clears the recap', () => {
    const store = createAppStore(deps);
    store.getState().setMode('tutorial');
    store.setState({ cube: applyMoves(solvedState(), alg('F2 R2')) });
    store.getState().beginStage();
    store.getState().applyUserMove(store.getState().tutorial.plan[0].move);
    expect(store.getState().tutorial.recap).toBe('cross.petal');
    store.getState().applyUserMove({ face: 'U', turns: 1 }); // off-plan
    expect(store.getState().tutorial.recap).toBeNull();
    expect(store.getState().tutorial.deviations).toBe(1);
    // land a piece again, then undo — recap must clear
    const t = store.getState().tutorial;
    for (let i = 0; i < 30 && store.getState().tutorial.recap === null
         && store.getState().tutorial.phase === 'working'; i++) {
      const cur = store.getState().tutorial;
      store.getState().applyUserMove(cur.plan[cur.planIndex].move);
    }
    if (store.getState().tutorial.recap !== null) {
      store.getState().undoMove();
      expect(store.getState().tutorial.recap).toBeNull();
    }
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/app/store.test.ts`
Expected: FAIL — `recap` does not exist on `TutorialState`.

- [ ] **Step 3: Implement in `src/app/store.ts`.**

Add to the `'../core'` type imports: `CaseKey`, `PieceRef`. Extend the interface and factory:

```typescript
export interface TutorialState {
  // ...existing fields unchanged...
  recap: CaseKey | null;               // situation just completed (transient, not persisted)
}
```

In `freshTutorial()` add `recap: null` to the returned object.

Add two module-level helpers next to `computeGuidance`:

```typescript
const sameTargets = (a: PieceRef[], b: PieceRef[]): boolean =>
  a.length === b.length && a.every((p, i) => p.kind === b[i].kind && p.piece === b[i].piece);

/** The finished step's piece "landed" iff guidance moves on to different pieces. */
function landed(done: Step, next: Step | undefined): boolean {
  return !next || !sameTargets(done.targetPieces, next.targetPieces);
}
```

Rewrite the tutorial branch of `applyUserMove` (only the `next` computation changes):

```typescript
        if (STAGES[t.stage].goal(cube)) {
          const level = t.levels[t.stage];
          const completed = [...t.completed];
          const prev = completed[t.stage];
          if (prev === null || LEVEL_RANK[level] > LEVEL_RANK[prev]) completed[t.stage] = level;
          next = { ...t, completed, phase: t.stage === 6 ? 'solvedAll' : 'stageDone',
            plan: [], planIndex: 0, prevCube: null, reveal: false, recap: null };
        } else {
          const expected = t.plan[t.planIndex];
          if (expected && expected.move.face === move.face && expected.move.turns === move.turns) {
            const planIndex = t.planIndex + 1;
            if (planIndex >= t.plan.length) {
              const g = computeGuidance(cube, t.stage);
              next = { ...t, ...g, prevCube: s.cube, reveal: false,
                recap: landed(expected, g.plan[0]) ? expected.caseKey : null };
            } else {
              next = { ...t, planIndex, prevCube: s.cube, reveal: false,
                recap: landed(expected, t.plan[planIndex]) ? expected.caseKey : null };
            }
          } else {
            next = { ...t, ...computeGuidance(cube, t.stage),
              deviations: t.deviations + 1, prevCube: s.cube, reveal: false, recap: null };
          }
        }
```

Add `recap: null` to every other place a tutorial transition is built: the
`setMode` tutorial-working branches (both the stageDone/solvedAll object and
the recompute object), `tutorialScramble`, `beginStage` (the working `set`),
`undoMove`, `nextStage`, `restartTutorial`. Persistence: no change —
`tutorialProgress` already excludes transient fields.

- [ ] **Step 4: Full run**

Run: `npx vitest run src/app/store.test.ts && npx tsc --noEmit`
Expected: PASS / clean.

- [ ] **Step 5: Commit**

```bash
git add src/app/store.ts src/app/store.test.ts
git commit -m "feat(app): tutorial recap — detect a piece landing home via target change"
```

---

### Task 4: Situation card UI, CSS, and e2e/component test updates

**Files:**
- Modify: `src/app/components/TutorialPanel.tsx`
- Modify: `src/app/styles/app.css`
- Modify: `src/app/TutorialPanel.test.tsx`
- Modify: `e2e/tutorial.spec.ts`

**Interfaces:**
- Consumes: `CASE_RECIPES` from `'../../core'`; `CASE_CONTENT` from `'../curriculum'`; `tut.recap` from the store; existing `REASONS`.
- Produces: DOM hooks used by tests — `.situation`, `.recipe`, `.recipe-step`, `.recipe-step.current`, `.recap`.

- [ ] **Step 1: Update the component tests first.** In `src/app/TutorialPanel.test.tsx`, replace the test `'Begin starts guided work and shows a plain-language instruction'` with:

```tsx
  it('Begin starts guided work with a situation card and its recipe', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }));
    expect(useAppStore.getState().tutorial.phase).toBe('working');
    const situation = document.querySelector('.situation')!;
    expect(situation.textContent!.length).toBeGreaterThan(10);
    expect(situation.textContent).not.toMatch(/\b[UDFBRL]['2]?\b/);
    const steps = document.querySelectorAll('.recipe .recipe-step');
    expect(steps.length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.recipe .recipe-step.current').length).toBe(1);
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/app/TutorialPanel.test.tsx`
Expected: FAIL — `.situation` not found.

- [ ] **Step 3: Update `TutorialPanel.tsx`.** Add imports:

```tsx
import { CASE_RECIPES } from '../../core';
import { CASE_CONTENT, STAGE_CONTENT, STAGE_ORDER } from '../curriculum';
```

(Fold `CASE_CONTENT` into the existing curriculum import.) Replace the guided block inside the `working` card:

```tsx
          {level === 'guided' && step && (
            <>
              {tut.recap && <p className="recap">✓ {CASE_CONTENT[lang][tut.recap].recap}</p>}
              <p className="situation">{CASE_CONTENT[lang][step.caseKey].situation}</p>
              <ol className="recipe">
                {CASE_RECIPES[step.caseKey].map((rk, i) => (
                  <li key={rk} className={`recipe-step${rk === step.reasonKey ? ' current' : ''}`}>
                    <span className="recipe-num">{i + 1}</span>
                    <span>{REASONS[lang][rk]}</span>
                  </li>
                ))}
              </ol>
              <p className="instruction-sub">{t('tutorial.turnAsShown')}</p>
            </>
          )}
```

Goal mode and Solo blocks are unchanged.

- [ ] **Step 4: Add CSS to `src/app/styles/app.css`** (after the `.instruction-sub` rule; tokens only):

```css
.recap { font-size: var(--text-sm); color: var(--success); }
.situation { font-size: var(--text-base); color: var(--t1); line-height: var(--leading-normal); }
.recipe { list-style: none; display: flex; flex-direction: column; gap: var(--space-2); }
.recipe-step {
  display: flex; gap: var(--space-2); align-items: baseline;
  font-size: var(--text-sm); color: var(--t3);
  padding-left: var(--space-3);
  border-left: var(--border-width-bold) solid transparent;
}
.recipe-step.current { color: var(--t1); border-left-color: var(--color-accent); }
.recipe-num { font-family: var(--font-mono); font-size: var(--text-xs); color: var(--t4); }
```

- [ ] **Step 5: Update `e2e/tutorial.spec.ts`** — replace the line

```typescript
  await expect(page.locator('.instruction')).toBeVisible();
```

with

```typescript
  await expect(page.locator('.situation')).toBeVisible();
  await expect(page.locator('.recipe .recipe-step.current')).toHaveCount(1);
```

- [ ] **Step 6: Full verification**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS / clean.

Run: `npx playwright test`
Expected: all e2e pass (desktop + Pixel 7 projects).

- [ ] **Step 7: Commit**

```bash
git add src/app e2e
git commit -m "feat(app): situation card in guided mode — recognition prose, recipe list, landing recap"
```

---

## Final review

Whole-branch review (merge-base `main`), then superpowers:finishing-a-development-branch (merge to main locally, push → Pages auto-redeploy). Verify the live site's tutorial guided mode shows the card in both languages.

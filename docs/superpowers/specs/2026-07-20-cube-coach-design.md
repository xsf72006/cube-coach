# Cube Coach — Design Spec

**Date:** 2026-07-20
**Status:** Approved for planning
**Working name:** Cube Coach (renameable; see Naming)

## What and why

A free, static web app that teaches people to solve a 3×3 twisty puzzle and lets
them practice. Two modes:

- **Tutorial** — guided hands-on solving. No notation, no formulas. The app shows
  which face to turn and why; the learner does every move themselves.
- **Exercise** — free solving: scramble, timer, and an on-demand single-move hint.

**Audience:** the general public. This is a portfolio asset — polished, shareable,
bilingual (EN / 繁體中文), no monetization, no accounts.

**Primary acceptance test:** the author — who cannot currently solve a cube —
learns to solve a physical 3×3 using tutorial mode.

## Naming

"Rubik's" is a trademark (Spin Master). The product name, page title, and copy
must not use it; describe the product as a "3×3 twisty-puzzle trainer".
"Cube Coach" is a working name and can change at any time before launch.

## Approach

**Own teaching engine.** Off-the-shelf solvers (e.g. Kociemba-based cubejs)
produce short computer solutions that cannot be taught, and cubing.js's
`<twisty-player>` is built for displaying algorithms, not guiding interaction.
We instead write a custom layer-by-layer (LBL) solver whose every step carries a
plain-language reason and the pieces involved. The solver powers both tutorial
guidance and exercise hints, from any legal cube state.

## Architecture

**Stack:** Vite + TypeScript + React (UI chrome), three.js (cube canvas),
zustand (single app store), vitest + Playwright (tests). Static deployment
(GitHub Pages). All persistence in `localStorage`. No backend.

**Three layers, strict one-way dependencies** (app → render → core):

| Layer | Contents | Depends on |
|---|---|---|
| `src/core/` | Cube state model, move engine, scrambler, LBL solver | nothing (pure TS) |
| `src/render/` | three.js scene: meshes, turn animations, drag/tap input, arrow + sticker-highlight overlays | core |
| `src/app/` | React: mode screens, instruction panel, timer, settings, i18n | core + render |

`core/` runs headless and is fully unit-testable; the solver is developed and
verified in tests before any rendering exists.

**Cube state model:** cubie-based — 20 movable pieces (12 edges, 8 corners),
each with position and orientation, plus fixed centers. A 54-sticker view is
derived for rendering. Rationale: the teaching solver reasons about *pieces*
("where is the white-red edge and which way is it flipped?"), which is a direct
lookup in a cubie model and an error-prone reverse search in a sticker array.

## Tutorial mode

**Core loop:** the app scrambles, the solver computes a full LBL solution from
that exact state, and for each move shows three things at once:

1. an **arrow** on the face to turn,
2. a **highlight** on the piece(s) being moved,
3. a **one-line reason** ("bring the white-blue edge up next to its center").

The learner performs the move by dragging (or by tapping the arrow). No
watch-only animations; every move is the learner's.

**Curriculum — 7 stages** (classic beginner method, each opening with a 2–3
sentence idea before hands-on solving):

1. White cross
2. White corners (first layer)
3. Middle-layer edges
4. Yellow cross
5. Yellow edges home
6. Yellow corners home
7. Twist yellow corners (finish)

**Assistance levels — training wheels come off per stage:**

1. **Guided** — arrow + highlight + reason for every move.
2. **Goal mode** — only the target piece and its destination highlighted;
   hints on demand.
3. **Solo** — the stage goal in words only; the app confirms completion.

Level selection is manual — the learner picks the level per stage; the app
suggests moving up after a clean stage completion. Progress (per-stage level
reached) persists locally.

**Mistakes:** the solver is stateless, so a wrong move just means "recompute
from here" — with an optional one-tap undo. No failure states.

**Notation policy:** the UI never displays move notation. Last-layer stages
internally use the standard short algorithms; the stage intro explains the idea
("repeat this 4-move dance until the corner drops in"), and the learner follows
arrows.

## The solver (core)

A pipeline of stage functions, one per curriculum stage:

```
type Step = { move: Move; reasonKey: string; targetPieces: PieceId[] }
solveStage(state: CubeState): Step[]
```

- **Reasons are templated i18n keys** (e.g. `edge.liftToTop` with piece params),
  not freeform strings — keeps EN/繁中 translation tractable.
- **Stage invariance:** each stage solver must preserve all earlier stages' work.
- **Termination:** each stage solver must reach its goal from any legal state
  that satisfies the previous stages.
- The exercise-mode hint is the same engine: compute the next step from the
  current state, show one move.

## Exercise mode

- **Scramble:** 20–25 random moves, never two consecutive moves on the same
  face (random-state scrambles are out of scope).
- **Timer:** starts on the first turn after a scramble, stops on
  solved-detection. Solved in any orientation counts.
- **Hint:** one tap shows a single guided move (highlight + arrow + reason),
  then guidance fades out. Each solve records its hint count; **personal best
  counts hint-free solves only**.
- **History:** last 50 solves (time, date, hint count) in `localStorage`.

## UI and interaction

- One dominant cube canvas. **Desktop:** cube left, one card column right
  (instruction / timer / stage list). **Phone:** cube fills the top ~65%, a
  bottom card holds the same content.
- **Input:** drag on a face turns it; drag on empty space orbits the camera;
  tapping a guidance arrow performs that move. A minimum drag threshold
  prevents accidental turns on touch.
- **Visual identity:** personal design system v1.4 — paper background, near-black
  ink, hairlines, square corners, light + Espresso dark. The rust accent marks
  interaction signals only: guidance arrows and the hint button. Cube sticker
  colors are the standard six and sit outside the design-system palette.
- **Chrome:** two-tab top bar (Tutorial / Exercise), language toggle EN/繁體中文
  (default from browser language; choice persisted).
- No sound.

## Data and persistence

`localStorage` only: tutorial progress, current cube state + mode (closing the
tab mid-solve restores exactly), solve history, settings (language, theme).
No accounts, no analytics.

## Error handling

- **WebGL unavailable:** clean fallback message; no broken canvas.
- **Impossible solver state** (should be prevented by invariant tests): React
  error boundary offers "reset cube"; never traps the user.
- **Interrupted session:** state restored from `localStorage` on load.

## Testing

- **core/** carries the pyramid: vitest unit tests per stage solver, plus
  property tests — 1,000 random scrambles asserting, per stage, (a) the stage
  solver terminates at its goal and (b) all earlier stages' work still verifies.
- **render/**: state → sticker-color mapping tests; animation math as pure
  functions.
- **app/**: React Testing Library for mode flows; one Playwright smoke test each
  for desktop and mobile viewports (scramble → hint → programmatic solve).
- **Human acceptance:** the author learns to solve a physical cube via tutorial
  mode.

## Out of scope (v1)

Other cube sizes (2×2, 4×4), sound, accounts, leaderboards, stats charts,
offline/PWA packaging, speed methods (CFOP), random-state scrambles.

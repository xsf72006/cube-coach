# Situation Cards — Tutorial Teaching Fix (spec amendment)

Amends `2026-07-20-cube-coach-design.md`. All original binding constraints stand
(no "Rubik" anywhere user-facing, no move notation in UI strings, design-system
tokens only, rust = interaction/emphasis signal only, zh = HK-register 繁體中文
with 角塊/邊塊/中心/方塊 vocabulary).

## Problem (user acceptance test failed)

First real use of guided mode: "I didn't learn anything from the arrow guidance
— it just asks me to follow the instruction but doesn't tell me why. I would
never do it myself next time." Root cause: all 19 per-move reason strings are
imperatives that narrate the move; the app never names the *situation* the
solver recognized, nor the *recipe* that situation calls for. The recognition
skill — the transferable part — is exercised silently by the solver, never
shown to the learner.

## Fix: teach at the level of situations

Learning layer-by-layer solving = learning ~3 situations per stage plus each
situation's short recipe. The solver's stage functions already branch on
exactly these situations; the fix names those branches and surfaces them.

### 1. Core: named cases

- New `CASE_KEYS` const (20 keys) + `CaseKey` union in `src/core/types.ts`,
  alongside `REASON_KEYS`. `Step` gains a required `caseKey: CaseKey`.
- New `CASE_RECIPES: Record<CaseKey, ReasonKey[]>` — each case's canonical
  recipe as an ordered list of existing reason keys. Language-independent;
  both languages render recipes through the existing `REASONS` dictionaries.
- Invariant (property-tested): every step a solver emits satisfies
  `CASE_RECIPES[step.caseKey].includes(step.reasonKey)`.
- Case = solver branch. The 20 cases:
  - whiteCross: `cross.petal`, `cross.flippedTop`, `cross.trappedBottom`, `cross.inMiddle`
  - whiteCorners: `corner.stuckBottom`, `corner.parkedTop`
  - middleEdges: `middle.stuck`, `middle.onTop`
  - yellowCross: `yellowCross.dot`, `yellowCross.lShape`, `yellowCross.line`
  - yellowEdges: `yellowEdges.finalAlign`, `yellowEdges.adjacentPair`,
    `yellowEdges.oppositePair`, `yellowEdges.noAnchor`
  - yellowCornersPos: `yellowCorners.oneHome`, `yellowCorners.noneHome`
  - yellowCornersOrient: `orient.twistCorner`, `orient.bringNext`, `orient.lastAlign`

### 2. Copy: situation + recap per case

`CASE_CONTENT: Record<Lang, Record<CaseKey, { situation, recap }>>` in
`src/app/curriculum.ts`. The situation sentence teaches recognition (how you
would spot this state yourself) and the why behind the recipe; the recap is a
one-liner reinforcing the pattern after a piece lands. 20 × 2 strings × EN/zh.
Plain language, zero notation, consistent with existing stage-intro voice.

### 3. UI: the situation card (guided mode only)

In `working` phase at `guided` level, replace the single floating reason line
with:

1. optional recap line (`✓ <recap of the case just completed>`) — shown after
   a piece lands, cleared on the next move;
2. the situation sentence for the current step's case;
3. the case's recipe as a numbered list (rendered from `CASE_RECIPES` via
   `REASONS`), current step marked with the rust left-border treatment,
   other steps dimmed;
4. the existing "Turn as shown — or tap the arrow" sub-line.

The card changes whenever the current step's `caseKey` changes — including a
piece passing through several situations on its way home; each situation's
prose is written to stand alone so any entry order reads correctly. Goal mode
and Solo are intentionally unchanged (they are the recognition-practice rungs).

### 4. Store: recap detection

`TutorialState` gains transient `recap: CaseKey | null` (not persisted). On a
correct expected move, the piece "landed" when the next step's `targetPieces`
differ (by value) from the completed step's — then `recap` = the completed
step's `caseKey`. Any other move (deviation, undo, stage transitions, scramble,
mode switches) clears it. Stage completion keeps `recap` null — the stageDone
screen already celebrates.

## Testing

- Property test: over a deterministic seeded scramble set, every emitted step's
  caseKey is valid and its reasonKey is in that case's recipe; all 20 cases are
  reached at least once (fixed seed → no flake).
- Deterministic targeted tests for representative branches (e.g. `F2` from
  solved ⇒ first whiteCross step tagged `cross.petal`).
- Store tests: recap set on landing (e.g. `F2 R2` setup ⇒ recap after first
  drop), cleared on deviation and undo; initial null.
- i18n completeness: every CaseKey has non-empty situation + recap in both
  languages; no "Rubik" anywhere.
- e2e: guided mode shows situation text and a recipe list with exactly one
  current step; existing walkthrough still passes.

## Out of scope

Exercise-mode hints keep their single reason line. Goal-mode reveal keeps the
single reason line. No count-remaining in recaps. No changes to solver move
sequences — tagging is purely additive.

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

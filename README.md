# Cube Coach

A free web trainer for the classic 3×3 twisty puzzle. Learn hands-on —
the app shows which face to turn and why, no notation, no formulas.

**Status:** exercise mode (scramble · timer · hints · history) and tutorial
mode (7-stage guided curriculum, 3 assistance levels, progress saved) are
both shipped, in English and 繁體中文. Deploy-ready for GitHub Pages.

## Develop

    npm install
    npm run dev        # vite dev server
    npx vitest run     # unit + property tests
    npm run test:e2e   # playwright smoke (desktop + mobile)
    npm run typecheck  # app + node-side (e2e, vite/playwright config) tsc
    npm run build      # typecheck + production build

## Layout

    src/core/    pure cube engine + layer-by-layer teaching solver (no deps)
    src/render/  three.js cube: meshes, animation, drag input, hint overlays
    src/app/     React UI (exercise + tutorial) on the personal design system

Spec and plans live in `docs/superpowers/`.

## Deploy

The repo is GitHub-Pages-ready (`.github/workflows/deploy.yml`, relative asset
paths). To publish: create a GitHub repo, push `main`, then enable
Settings → Pages → Source: GitHub Actions. Every push to `main` redeploys.

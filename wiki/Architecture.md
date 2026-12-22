# Architecture

One codebase produces two things: an **npm package** and a **copy registry** for the shadcn CLI. The docs site shows both.

```
glowyx-ui/
├─ packages/ui/          the library: the single source of truth
│  ├─ src/components/    core components (one file each where practical)
│  ├─ src/effects/       animated effects
│  ├─ src/lib/utils.ts   cn() helper and small utilities
│  ├─ src/hooks/         shared hooks (reduced motion, in-view, …)
│  └─ src/styles/        theme tokens and base styles
├─ apps/docs/            the docs site (Next.js, static export → GitHub Pages)
├─ registry.json         copy-registry manifest
└─ wiki/                 this wiki's source (published by a GitHub Action)
```

## Building blocks

| Concern | Choice |
|---|---|
| Language | TypeScript (strict) |
| React | 18.2+ and 19 |
| Accessible behaviour | Base UI (`@base-ui/react`) |
| Styling | Tailwind CSS v4 + CSS variables (OKLCH colours) |
| Variants | `class-variance-authority`, merged with `clsx` + `tailwind-merge` |
| Animation | Motion for React, CSS, canvas 2D, plain WebGL |
| Icons | `lucide-react` |
| Tests | Vitest + Testing Library + axe; Playwright for the docs site |

## Route 1: the npm package

- ESM with type declarations. Modules are kept separate so tree-shaking and `"use client"` work.
- `glowyx-ui/styles.css` is a **prebuilt** stylesheet for apps without Tailwind.
- `glowyx-ui/theme.css` holds tokens for Tailwind v4 apps, which point Tailwind at the package with `@source`.

## Route 2: the copy registry

- Uses the shadcn registry format, served from the docs site at `/r/<name>.json`.
- Items are built from the **same files** as the package. They declare their npm dependencies, other Glowyx items they need and any extra CSS variables.
- CI installs every item into a fresh app and builds it, so the copy route can't silently break.

## Automation

| Workflow | What it does |
|---|---|
| CI | Lint, typecheck, test and build on Node 22 and 24 |
| Docs site | Builds and deploys the docs to GitHub Pages |
| CodeQL | Security scanning of code and workflows |
| Dependency review | Blocks pull requests that add vulnerable dependencies |
| OpenSSF Scorecard | Weekly supply-chain security score |
| Wiki | Publishes `wiki/` to this wiki |
| Dependabot | Keeps pinned actions (and later npm packages) up to date |

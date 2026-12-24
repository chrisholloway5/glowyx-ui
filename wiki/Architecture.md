# Architecture

One codebase produces two things: an **npm package** and a **copy registry** for the shadcn CLI. The docs site shows both.

```
glowyx-ui/
├─ packages/ui/                the library: the single source of truth
│  ├─ src/components/ui/       core components (one file each)
│  ├─ src/components/charts/   charts
│  ├─ src/components/effects/  animated effects
│  ├─ src/components/icons/    icons that move or change
│  ├─ src/hooks/               hooks (reduced motion, in view, …)
│  ├─ src/lib/                 what several components share
│  ├─ src/themes/              themes beside the default one
│  └─ src/styles/              the default theme's tokens and the stylesheets
├─ apps/docs/                  the docs site (Next.js, static export → GitHub Pages)
│  ├─ src/content/items/       one entry for each piece: its page and every list come from it
│  ├─ src/examples/            the examples on the pages
│  └─ src/blocks/              templates
├─ scripts/                    builds and checks for the package, the registry and the docs
├─ registry.json               copy-registry manifest, written by a script
└─ wiki/                       this wiki's source (published by a GitHub Action)
```

A piece of the library adds files of its own only. `npm run sync` writes every list from them: the package's exports, `registry.json`, the docs' lists and the counts on the front pages. [Adding a piece](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/adding-a-piece.md) says how.

## Building blocks

| Concern | Choice |
|---|---|
| Language | TypeScript (strict) |
| React | 18.2+ and 19 |
| Accessible behaviour | Base UI (`@base-ui/react`) |
| Styling | Tailwind CSS v4 + CSS variables (OKLCH colours) |
| Variants and class names | `class-variance-authority` and `cn` |
| Charts | SVG and HTML, with no chart library |
| Animation | CSS |
| Icons | `lucide-react` |
| Tests | Vitest + Testing Library + axe; Playwright for the docs site and the prebuilt stylesheet, and for the effects in Chromium, Firefox and WebKit |

## Route 1: the npm package

- ESM with type declarations. Modules are kept separate so tree-shaking and `"use client"` work.
- `glowyx-ui/styles.css` is a **prebuilt** stylesheet for apps without Tailwind.
- `glowyx-ui/theme.css` is for Tailwind CSS v4 apps. It holds the theme tokens and tells Tailwind to scan the package for class names.

## Route 2: the copy registry

- Uses the shadcn registry format, served from the docs site at `/r/<name>.json`.
- Items are built from the **same files** as the package. They declare their npm dependencies, other Glowyx items they need and any extra CSS variables.
- CI installs every item into a fresh app and builds it, so the copy route can't silently break.

## Automation

| Workflow | What it does |
|---|---|
| CI | Lint, typecheck, test and build on Node 22 and 24, with the registry and browser checks; component tests on React 18 |
| Release | Checks a version and stages it on npm, for the owner to approve |
| Docs site | Builds and deploys the docs to GitHub Pages |
| CodeQL | Security scanning of code and workflows |
| Dependency review | Blocks pull requests that add vulnerable dependencies |
| OpenSSF Scorecard | Weekly supply-chain security score |
| Wiki | Publishes `wiki/` to this wiki |
| Dependabot | Keeps GitHub Actions and npm packages up to date |

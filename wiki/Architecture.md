# Architecture

One codebase produces two things: an **npm package** and a **copy registry** for the shadcn CLI. The docs site, https://glowyx-ui.com, shows both.

## The folders

```
glowyx-ui/
├─ packages/ui/                the library: the single source of truth
│  ├─ src/components/ui/       components (one file each)
│  ├─ src/components/charts/   charts
│  ├─ src/components/effects/  animated effects
│  ├─ src/components/icons/    icons that move or change
│  ├─ src/hooks/               hooks
│  ├─ src/lib/                 what several pieces share
│  ├─ src/tokens/              the CSS variables, a file for each group
│  ├─ src/themes/              classes beside the default theme
│  ├─ src/styles/              the stylesheets, some written from the tokens
│  ├─ icons/                   the drawings of the icon set, one JSON file each
│  └─ e2e/                     browser tests: pieces/ for all pieces, items/ for one each
├─ apps/docs/                  the docs site (Next.js, static export, on GitHub Pages)
│  ├─ src/content/items/       one entry for each piece
│  ├─ src/examples/            the examples on the pages
│  ├─ src/variants/            draws one combination of a piece's variants
│  ├─ src/blocks/              templates
│  ├─ src/guides/              the guide pages, with the files they show in src/snippets/
│  ├─ src/theme/               the theme maker
│  ├─ src/site/                the site's own parts
│  ├─ src/lists/               lists written by sync, in Git
│  └─ e2e/                     the site's browser tests
├─ apps/figma/                 the plugin that draws the Figma kit
├─ scripts/                    builds and checks, written in TypeScript and run by Node
├─ registry.json               copy-registry manifest, written by sync
├─ docs/                       guides for contributors and for releasing
└─ wiki/                       this wiki's source (published by a GitHub Action)
```

## Pieces

A piece is a component, a chart, an effect, an animated icon, a hook, a template, a theme, a font, or code that several pieces share. It adds files of its own only, so that many people can add pieces at once. Its **entry**, `apps/docs/src/content/items/<id>.ts`, is data: kind, title, description, category, examples, props, variants and whatever else its page needs. Its page, its registry item and its place in every list are made from it.

`npm run new` writes a piece's files and `npm run item -- <id>` checks it alone. [Adding a piece](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/adding-a-piece.md) says how.

`npm run sync` writes every list from the pieces' own files: the barrel and the package's `exports`, `registry.json`, the docs' lists, the theme's CSS and `token-source.ts`, the list of server-safe components, and the counts and lists on the front pages and in this wiki. A pull request needn't bring them, because every CI job writes them for itself. Whoever merges commits them, and on `main` CI fails when one is out of date.

## Themes and tokens

Every CSS variable is listed once: the shared ones in `packages/ui/src/tokens/`, a component's own in its entry. `sync` writes `tokens.css`, `theme.css`, `theme-only.css`, the exported `tokenNames` and the docs' table from them. A variable is either set by the theme, for light and dark, or has a default that stands where it is read, so that it follows the colours around it. Tests measure the contrast of each colour against the surfaces it names.

## Icons

The icon set is drawn as data. `scripts/icons/build.ts`, part of `npm run build`, works out five styles from each drawing and writes a module for it, imported as `glowyx-ui/icons/<id>`. [Drawing icons](https://github.com/chrisholloway5/glowyx-ui/blob/main/docs/icons.md) has the rules.

## Building blocks

| Concern | Choice |
|---|---|
| Language | TypeScript (strict) |
| React | 18.2+ and 19 |
| Accessible behaviour | Base UI (`@base-ui/react`) |
| Styling | Tailwind CSS v4 + CSS variables (OKLCH colours) |
| Variants and class names | `class-variance-authority` and `cn` |
| Charts | SVG and HTML, with no chart library |
| Animation | No animation library |
| Icons inside components | `lucide-react` |
| Tests | Vitest + Testing Library + axe; Playwright in Chromium, Firefox and WebKit |

## Route 1: the npm package

- ESM with type declarations. Modules are kept separate so tree-shaking and `"use client"` work.
- Each component also has a path of its own, such as `glowyx-ui/button`.
- `glowyx-ui/styles.css` is a **prebuilt** stylesheet for apps without Tailwind.
- `glowyx-ui/theme.css` is for Tailwind CSS v4 apps. It holds the theme tokens and tells Tailwind to scan the package for class names.
- `glowyx-ui/theme-only.css` holds the tokens without that.
- More stylesheets come with it: the colour scales (`glowyx-ui/colors.css`), the themes (`glowyx-ui/themes/<name>.css`) and the tokens for design tools (`glowyx-ui/tokens.json`).

## Route 2: the copy registry

- Uses the shadcn registry format, served from the docs site at `/r/<name>.json`.
- Items are built from the **same files** as the package. They declare their npm dependencies, other Glowyx items they need and any extra CSS variables.
- Templates and fonts come by this route only.
- CI installs the items into fresh apps through the shadcn CLI and builds them, so the copy route can't silently break.

## The docs site

A static export of Next.js. `npm run docs:build` builds the package, the registry and the files beside it (search, coloured code, share images, `sitemap.xml`, Markdown copies of pages), then the site, and then looks for dead links and other faults. A route for every piece is written before each build and isn't in Git. The pictures in the lists are taken separately, by `scripts/docs/pictures.ts`, and `scripts/docs/limits.ts` says when a kind of page has grown too heavy.

## The Figma kit

Nobody draws it by hand. `npm run figma:kit` opens the table of variants of every component in a browser and reads what is there: boxes, gaps, colours, corners, shadows, words and drawings, and the state of a control under a mouse or a finger. `scripts/figma/` turns that into layers with auto layout, and builds a Figma plugin with the data in it, in `apps/figma/dist`.

- **Which variable a colour came from** is found out by dyeing: every variable gets a value that nothing else has, the page is read again, and what comes out names the variable.
- **The plugin** (`apps/figma/src/`) makes variables, styles, icons and component sets. It marks what it makes, so a second run changes the same layers and leaves a designer's own alone. It has no access to the network.
- **A stand-in for Figma** (`scripts/figma/stand-in/`) refuses what Figma refuses, such as text in a font that isn't loaded. The tests run the plugin in it, and `npm run figma:check` draws a picture of what the plugin made and lays it beside one of the real component, by day and by night.
- What Figma can't show, such as a canvas or a video, is left out, and the script says why.

It isn't a part of the npm package. [Figma kit](https://glowyx-ui.com/docs/figma-kit/) is the page for designers.

## What CI checks

The [CI workflow](https://github.com/chrisholloway5/glowyx-ui/blob/main/.github/workflows/ci.yml) runs on every pull request and on `main`, in jobs side by side. The longest are split into as many parts as the number of pieces needs (`packages/ui/e2e/pieces/shards.ts`). A pull request that touches only the docs site, or only words such as this page, leaves out the jobs that it can't change anything for (`scripts/repo/touched.ts`).

| Job | What it does |
|---|---|
| Lint and types | Biome and TypeScript |
| Tests | Unit tests on Node 22 and 24 |
| Icons | Every drawing against the rules and against the others |
| Component tests (React 18) | The package's tests and its types with React 18 |
| Package | Builds and checks the packed file, on Node 22 and 24 |
| Copy registry | Installs items into fresh apps |
| Pieces on a server | Renders and hydrates every example with React 18 and 19 |
| Pieces | The same browser checks for every example, template and table of variants: console, accessibility, narrow screens, large text, right to left, focus, reduced motion, forced colours and more |
| Browser tests | The prebuilt stylesheet, and each piece's own tests; some also in Firefox and WebKit |
| Docs site, and in a browser | Builds the site as it goes online, weighs it and tests it |
| CI passed | One result for all of the above |

## Other automation

| Workflow | What it does |
|---|---|
| Docs site | On a push to `main` and once a day: takes the pictures of new and changed pieces, builds and deploys the site, then checks what is live |
| Guides | Follows each install guide in an empty folder, weekly and when a guide changes |
| Release | Checks a version and stages it on npm, for the owner to approve |
| CodeQL | Security scanning of code and workflows |
| Dependency review | Fails a pull request that adds a vulnerable dependency |
| OpenSSF Scorecard | Supply-chain security score, weekly and on `main` |
| Wiki | Publishes `wiki/` to this wiki |
| Dependabot | Proposes updates of GitHub Actions and npm packages |

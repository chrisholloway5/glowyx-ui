# Glowyx UI: Look & Feel + Foundation (Milestones 0–1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The owner chooses a visual direction. Then six components (Button, Input, Card, Dialog, Gradient Text, Aurora) ship end to end:
- as the `glowyx-ui` npm package (built, not yet published)
- as a shadcn-compatible copy registry
- on a docs site deployed to GitHub Pages

All of it is checked in CI.

**Architecture:**
- **Workspaces:** an npm workspaces monorepo containing `packages/ui` (the library and the single source of truth) and `apps/docs` (a Next.js static export).
- **Package build:** the package compiles with `tsc` into per-file ESM, which keeps each file's `"use client"`. A Tailwind CLI step produces a prebuilt `styles.css`, and `theme.css` serves Tailwind users.
- **Registry build:** a small Node script turns the same source files into shadcn registry JSON. It rewrites relative imports to `@/registry/glowyx/...` and derives dependencies from the imports.
- **Install check:** a CI check installs every registry item into a fresh Vite app.

**Tech Stack:**
- Node 22+, npm workspaces, TypeScript 7.1, React 19.3 (peer `^18.2 || ^19`)
- `@base-ui/react` 1.10, Tailwind CSS 4.3, `class-variance-authority` 0.7, `cn` 0.5, `lucide-react`
- Vitest 5 + jsdom + Testing Library + axe-core, Biome 2.6
- Next.js 16.5 (static export), shiki 4, Playwright 1.66, shadcn CLI 4.24 (install check only), culori (contrast test)

**Spec:** `docs/superpowers/specs/2026-12-22-glowyx-ui-library-design.md`. Read §4 (anti-goals) and §7 (decisions) before any task.

**Scope:** this plan covers spec milestones 0 and 1 only. Milestones 2–7 get their own plans once this lands. They repeat Tasks 5–10 and 15's pattern for more components, so they will be short.

## Global Constraints

These come from the spec, with exact values:
- **Language:** TypeScript `strict: true` everywhere. React peer range `"react": "^18.2 || ^19"`, `"react-dom": "^18.2 || ^19"`.
- **Runtime dependencies of `glowyx-ui`:** exactly `@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react` (and `motion` once an effect needs it; none in this plan do). No three.js, ogl or any 3D/WebGL library.
- **Styling:** Tailwind v4 utilities. Variants via `cva`, and class merging via `import { cn } from "cn"`.
- **Theming:** token names are shadcn's: `background foreground card card-foreground popover popover-foreground primary primary-foreground secondary secondary-foreground muted muted-foreground accent accent-foreground destructive destructive-foreground border input ring radius`. We add `success success-foreground warning warning-foreground info info-foreground glow-1 glow-2 glow-3`. Colours are OKLCH. Dark mode is the `.dark` class on `<html>`.
- **Every component:**
  - merges `className` last
  - forwards `ref`
  - spreads the remaining props onto the root
  - supports Base UI's `render` prop
- **`"use client"`:** every file in `src/components/**` and `src/hooks/**` begins with it.
- **Effects:**
  - honour `prefers-reduced-motion`
  - pause when off-screen or the tab is hidden
  - backgrounds are `aria-hidden` with `pointer-events: none`
  - text stays readable by screen readers
  - no `window`/`document` access at module scope
  - each effect ships its own `@keyframes` in a `<style href=… precedence="default">` element
- **Package:**
  - ESM only, `"type": "module"`, `"sideEffects": ["*.css"]`
  - exports exactly `"."`, `"./styles.css"`, `"./theme.css"`, `"./package.json"`
- **Registry:** built from the same files as the package. Internal imports in registry content take the form `@/registry/glowyx/ui/<name>` or `@/registry/glowyx/hooks/<name>`.
- **Docs:**
  - Next.js App Router, `output: "export"`, deployed to `https://chrisholloway5.github.io/glowyx-ui/` with `basePath: "/glowyx-ui"`
  - the registry is served at `https://chrisholloway5.github.io/glowyx-ui/r/<name>.json`
- **Accessibility:** WCAG 2.2 AA. Default theme text contrast is at least 4.5:1, and focus rings are always visible.
- **No copying:** no code or distinctive visuals copied from other libraries (spec §4). Learning conventions such as import paths and file layouts is fine.
- **Commits:**
  - authored as `chrisholloway5` only, with **no `Co-Authored-By` or AI trailers**
  - commit at every "Commit" step and push at the end of every task (the owner wants frequent, visible commits)
  - work happens on `main`, and CI must stay green after each push
- **UI process:** run the `ui-consistency:finding-patterns` skill before Task 1. Run `ui-consistency:verifying` after Task 15.

## Review Focus

These are the failure modes the spec implies but no single component test exercises. They are listed most-likely-to-bite first, and each one's test is added to the task that owns it.

1. **A Next.js App Router server component imports the barrel `glowyx-ui`.** It must render without a "useState only works in Client Components" error, so the `"use client"` directives must survive the build. This is pinned in Task 4 (`check-dist` directive assertions) and Task 14 (docs pages are server components importing `glowyx-ui`).
2. **A copy user has non-default aliases in `components.json`.** For example, `ui: "@/ui"`. Installed files must import each other through the user's alias, not `@/registry/...`. This is pinned in Task 13: the fixture uses `ui: "@/ui"`, and the check asserts `src/ui/dialog.tsx` imports `@/ui/button`.
3. **A package user has no Tailwind.** `glowyx-ui/styles.css` must contain the utilities the components use, including `.dark` token values, and must not contain Tailwind's global reset. This is pinned in Task 11 (`check-dist`: `.bg-primary` present, `::file-selector-button` reset absent, `.dark{` present).
4. **A package user on Tailwind v4** writes `@import "tailwindcss"; @import "glowyx-ui/theme.css";`. Their build must generate the component classes. This is pinned in Task 11 (`check-dist` compiles that input with `@tailwindcss/node` and expects `.bg-primary`).
5. **A copy user has a shadcn theme but none of our extra tokens.** Effects must still show colour, through the `var()` fallbacks, and installing an effect adds the `glow-*` tokens. This is pinned in Task 9/10 (fallback assertion) and Task 12 (`cssVarsFor` adds `glow-*`).

---

## File Structure

```
/
├─ package.json                 workspaces ["packages/*","apps/*"], all root scripts
├─ biome.json                   lint + format (Biome 2.6)
├─ tsconfig.base.json           shared strict compiler options
├─ vitest.config.ts             Vitest projects: packages/ui, scripts, apps/docs
├─ playwright.config.ts         docs smoke tests
├─ registry.json                registry manifest (names, titles, files) — hand-kept
├─ .nvmrc                       22
├─ scripts/
│  ├─ tsconfig.json
│  ├─ package/copy-css.ts       copies tokens.css + theme.css into dist
│  ├─ package/check-dist.ts     verifies packages/ui/dist after build
│  ├─ docs/build.ts             package build → registry build → next build (portable env defaults)
│  ├─ docs/serve-out.ts         serves apps/docs/out for Playwright
│  └─ registry/
│     ├─ lib.ts                 pure functions: import rewriting, deps, tokens, item building
│     ├─ lib.test.ts
│     ├─ build.ts               CLI: manifest → <outDir>/r/*.json
│     ├─ serve.ts               tiny static file server (no deps)
│     ├─ check.ts               CLI: install every item into a fresh Vite app
│     └─ fixture/               template Vite + Tailwind + shadcn app (custom ui alias)
├─ packages/ui/                 npm package "glowyx-ui"
│  ├─ package.json, tsconfig.json (typecheck incl. tests), tsconfig.build.json (emit, excludes tests)
│  ├─ src/index.ts              public barrel (no directive)
│  ├─ src/hooks/use-reduced-motion.ts, use-in-view.ts, use-page-visible.ts (+ .test.ts)
│  ├─ src/components/ui/button.tsx, input.tsx, card.tsx, dialog.tsx (+ .test.tsx)
│  ├─ src/components/effects/gradient-text.tsx, aurora.tsx (+ .test.tsx)
│  ├─ src/styles/tokens.css     :root + .dark token values (source of truth)
│  ├─ src/styles/theme.css      tokens + @theme inline mapping + dark variant + @source (Tailwind route)
│  ├─ src/styles/build.css      prebuilt entry: theme + utilities, no preflight
│  ├─ src/styles/tokens.test.ts contrast checks
│  └─ test/setup.ts, a11y.ts, observers.ts
└─ apps/docs/                   private Next.js app "docs"
   ├─ next.config.ts, postcss.config.mjs, tsconfig.json, package.json
   ├─ src/app/layout.tsx, page.tsx, globals.css
   ├─ src/app/docs/getting-started/page.tsx
   ├─ src/app/docs/components/[slug]/page.tsx
   ├─ src/content/types.ts, components.ts, nav.ts (+ components.test.ts)
   ├─ src/site/sidebar.tsx, theme-toggle.tsx, theme-script.tsx, code-block.tsx,
   │  install-tabs.tsx, preview.tsx, props-table.tsx
   ├─ src/examples/*.tsx, src/examples/index.ts
   └─ e2e/smoke.spec.ts
```

---

### Task 1: Visual directions (Milestone 0)

**Files:**
- Create: `docs/superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md`
- Modify: `.github/assets/social-preview.html`, `.github/assets/social-preview.png`

**Interfaces:**
- Produces: the exact OKLCH value of every token in Global Constraints, for light and dark. Also the font families (open-licensed), the `--radius` value and one sentence of rationale. Task 3 copies these values verbatim.

- [ ] **Step 1:** Run `ui-consistency:finding-patterns`. This is a new project, so it records the conventions from the spec as the checklist. Read the claude-artifacts `guide` topics `pages` and `design`.
- [ ] **Step 2:** Design **three** distinct directions. Each one has:
  - a full light + dark token set
  - a type pairing from onlyfonts or Google Fonts (OFL or Apache only)
  - a radius and a shadow style
  - one sentence on what it is for

  None of them may be a clone of shadcn's neutral, MUI's or React Bits' look.
- [ ] **Step 3:** Publish one artifact page that shows each direction in light and dark. The page includes:
  - Button (all variants), Input (normal, focused, invalid), Card and an open Dialog, as static mock-ups
  - Gradient Text and Aurora, animated
  - a contrast readout for `foreground/background`, `primary-foreground/primary`, `muted-foreground/background` and `muted-foreground/muted`
- [ ] **Step 4:** Send the owner the link and ask them to pick a direction or mix parts of them. **Stop until they answer.**
- [ ] **Step 5:** Write the chosen values to the visual-direction doc as a table of every token × light/dark, plus the fonts, radius and rationale. Update spec §10 to "Visual direction: settled — see visual-direction doc".
- [ ] **Step 6: Commit**
```bash
git add docs/superpowers/specs
git commit -m "Record chosen visual direction"
```
- [ ] **Step 7:** Restyle `social-preview.html` to the chosen direction and re-render it:
```bash
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1280,640 --virtual-time-budget=8000 --screenshot="$PWD/.github/assets/social-preview.png" "file:///$PWD/.github/assets/social-preview.html"
```
  View the PNG to check it, then commit (`Restyle social preview to the chosen direction`) and push. Tell the owner to re-upload the image under Settings → Social preview.

---

### Task 2: Workspace, tooling and motion hooks

**Files:**
- Create: `package.json`, `biome.json`, `tsconfig.base.json`, `vitest.config.ts`, `.nvmrc`
- Create: `packages/ui/package.json`, `packages/ui/tsconfig.json`
- Create: `packages/ui/test/setup.ts`, `packages/ui/test/a11y.ts`, `packages/ui/test/observers.ts`
- Create: `packages/ui/src/hooks/use-reduced-motion.ts`, `use-in-view.ts`, `use-page-visible.ts`, plus a `.test.ts` next to each
- Modify: `.github/dependabot.yml` (add an `npm` ecosystem entry, weekly, grouped, labels `["dependencies"]`)

**Interfaces:**
- **Root `package.json` scripts** (later tasks fill in the bodies marked TBD-by-task):
  - `"lint": "biome check ."`
  - `"format": "biome check --write ."`
  - `"typecheck": "npm run typecheck --workspaces --if-present && tsc --noEmit -p scripts"`
  - `"test": "vitest run"`
  - `"build"` (Task 4)
  - `"registry:build"` (Task 12)
  - `"registry:check"` (Task 13)
  - `"docs:build"` and `"test:e2e"` (Task 14)
- **`packages/ui/package.json`:**
  - `name: "glowyx-ui"`, `version: "0.0.0"`, `license: "MIT"`, `type: "module"`
  - `"typecheck": "tsc --noEmit -p tsconfig.json"`
  - runtime deps from Global Constraints with caret ranges: `@base-ui/react ^1.10.0`, `class-variance-authority ^0.7.1`, `cn ^0.5.2`, `lucide-react ^1.95.0`
  - peers: React as in Global Constraints
- **`test/a11y.ts`:** `export async function expectNoA11yViolations(container: Element): Promise<void>`
  - runs `axe.run(container)` with rule `region` disabled
  - asserts `violations.map(v => v.id)` equals `[]`
- **`test/observers.ts`:** `export function triggerIntersection(el: Element, isIntersecting: boolean): void`. It works with the `IntersectionObserver` mock that `setup.ts` installs.
- **`test/setup.ts`:**
  - imports `@testing-library/jest-dom/vitest`
  - installs mocks for `matchMedia` (controllable via `export function setReducedMotion(on: boolean): void` in `observers.ts`), `IntersectionObserver` and `ResizeObserver`
  - stubs `Element.prototype.getAnimations ??= () => []`
  - calls `cleanup()` after each test
- **Hooks:**
  - `useReducedMotion(): boolean`: SSR snapshot `false`
  - `useInView(ref: React.RefObject<Element | null>, options?: { rootMargin?: string }): boolean`: starts `false`; returns `true` when `IntersectionObserver` is undefined
  - `usePageVisible(): boolean`: SSR snapshot `true`
  - all three use `useSyncExternalStore` where a store applies

- [ ] **Step 1:** Create the root config files. `tsconfig.base.json` has:
  - `strict`, `target: "ES2022"`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`
  - `jsx: "react-jsx"`, `verbatimModuleSyntax: true`, `skipLibCheck: true`

  `vitest.config.ts` defines `test.projects` with a project for `packages/ui` (environment `jsdom`, setupFiles `packages/ui/test/setup.ts`). Install dev deps at the root: `typescript@^7.1.2 vitest@^5.1.2 jsdom@^31.3.0 @testing-library/react@^16.3.3 @testing-library/user-event@^14.6.15 @testing-library/jest-dom@^8.0.0 axe-core@^4.14.1 @biomejs/biome@^2.6.11 react@^19.3.1 react-dom@^19.3.1 @types/react@^19.3.4 @types/react-dom@^19.3.0`.
- [ ] **Step 2: Write the failing hook tests**
```ts
// use-reduced-motion.test.ts
it("reports the user's reduced-motion preference and follows changes", () => {
  setReducedMotion(true);
  const { result } = renderHook(() => useReducedMotion());
  expect(result.current).toBe(true);
  act(() => setReducedMotion(false));
  expect(result.current).toBe(false);
});
it("is false during server rendering", () => {
  const html = renderToString(<Probe />); // Probe renders String(useReducedMotion())
  expect(html).toContain("false");
});

// use-in-view.test.ts
it("is false until the element intersects, then true", () => { /* render Probe with ref; expect "false"; act(() => triggerIntersection(el, true)); expect "true" */ });
it("returns true when IntersectionObserver is unavailable", () => { /* vi.stubGlobal("IntersectionObserver", undefined) */ });
it("disconnects its observer on unmount", () => { /* spy on mock disconnect */ });

// use-page-visible.test.ts
it("turns false when the tab is hidden and true when shown", () => {
  /* Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
     act(() => document.dispatchEvent(new Event("visibilitychange"))); expect false; then "visible" → true */
});
it("is true during server rendering", () => { /* renderToString Probe contains "true" */ });
```
- [ ] **Step 3:** Run `npx vitest run packages/ui/src/hooks`. Expected: FAIL, because the modules don't exist yet.
- [ ] **Step 4:** Implement the three hooks, each starting with `"use client"`. Then run `npx vitest run packages/ui/src/hooks`. Expected: PASS (7 tests).
- [ ] **Step 5:** Run `npm run lint && npm run typecheck && npm test`. Expected: all exit 0.
- [ ] **Step 6: Commit** (two commits):
```bash
git add package.json package-lock.json biome.json tsconfig.base.json vitest.config.ts .nvmrc packages/ui/package.json packages/ui/tsconfig.json packages/ui/test .github/dependabot.yml
git commit -m "Set up npm workspaces, TypeScript, Biome and Vitest"
git add packages/ui/src/hooks
git commit -m "Add reduced-motion, in-view and page-visibility hooks"
git push
```

---

### Task 3: Theme tokens and CSS entry points

**Files:**
- Create: `packages/ui/src/styles/tokens.css`, `theme.css`, `build.css`, `tokens.test.ts`

**Interfaces:**
- Consumes: the token values from Task 1's visual-direction doc.
- Produces (`tokens.css`): `:root { --<token>: <oklch>; … --radius: <value>; }` and `.dark { … }`, for every token in Global Constraints.
- Produces (`theme.css`), which Task 14 relies on:
  - `@import "./tokens.css";`
  - `@custom-variant dark (&:where(.dark, .dark *));`
  - `@theme inline { --color-<token>: var(--<token>); …; --radius-sm: calc(var(--radius) - 4px); --radius-md: calc(var(--radius) - 2px); --radius-lg: var(--radius); --radius-xl: calc(var(--radius) + 4px); }`
  - `@source "./";` so Tailwind scans the package's own dist JS
- Produces (`build.css`): `@import "tailwindcss/theme.css" layer(theme); @import "tailwindcss/utilities.css" layer(utilities); @import "./theme.css";`. There is **no preflight**, and `@source "../components"`.

- [ ] **Step 1: Write the failing contrast test.** Install `culori` as a dev dependency. `tokens.test.ts` parses `tokens.css` with a local regex helper (`--name: value;` inside `:root{}` and `.dark{}`) and asserts `wcagContrast(fg, bg) >= 4.5` in **both** modes for these pairs:
```ts
const pairs = [
  ["foreground", "background"], ["card-foreground", "card"], ["popover-foreground", "popover"],
  ["primary-foreground", "primary"], ["secondary-foreground", "secondary"], ["muted-foreground", "background"],
  ["muted-foreground", "muted"], ["accent-foreground", "accent"], ["destructive-foreground", "destructive"],
  ["success-foreground", "success"], ["warning-foreground", "warning"], ["info-foreground", "info"],
] as const;
it.each(pairs)("%s on %s meets 4.5:1 in light and dark", (fg, bg) => { /* … */ });
it("defines every token in both modes", () => { /* every Global Constraints token exists in :root and .dark (radius: :root only) */ });
```
- [ ] **Step 2:** Run `npx vitest run packages/ui/src/styles`. Expected: FAIL, because `tokens.css` is missing.
- [ ] **Step 3:** Write `tokens.css` with Task 1's values, then `theme.css` and `build.css` per the Interfaces above.
- [ ] **Step 4:** Run `npx vitest run packages/ui/src/styles`. Expected: PASS. If a pair fails, adjust the value in `tokens.css` **and** the visual-direction doc together, and tell the owner which token moved.
- [ ] **Step 5: Commit**: `git commit -m "Add theme tokens with contrast tests and CSS entry points"`, then push.

---

### Task 4: Package build and dist verification

**Files:**
- Create: `packages/ui/tsconfig.build.json`, `packages/ui/src/index.ts`, `scripts/tsconfig.json`, `scripts/package/copy-css.ts`, `scripts/package/check-dist.ts`
- Modify: `packages/ui/package.json`, root `package.json`

**Interfaces:**
- **`tsconfig.build.json`:** extends `tsconfig.json`, `rootDir: "src"`, `outDir: "dist"`, `declaration: true`, `noEmit: false`, excludes `**/*.test.*`. Relative imports in source carry `.js` extensions, as NodeNext requires.
- **Package `"build"`:** `tsc -p tsconfig.build.json && tailwindcss -i src/styles/build.css -o dist/styles.css --minify && node ../../scripts/package/copy-css.ts && node ../../scripts/package/check-dist.ts`.
  - `copy-css.ts` copies `src/styles/tokens.css` and `src/styles/theme.css` into `dist/` and nothing else.
  - `check-dist.ts` only verifies.
  - Install `@tailwindcss/cli@^4.3.5` and `tailwindcss@^4.3.5` as dev deps of `packages/ui`.
- **Root `"build"`:** `npm run build -w glowyx-ui`.
- **`exports`:**
```json
{ ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
  "./styles.css": "./dist/styles.css", "./theme.css": "./dist/theme.css", "./package.json": "./package.json" }
```
  Also add `"files": ["dist"]` and `"sideEffects": ["*.css"]`.
- **`check-dist.ts`** (later tasks extend it; it exits non-zero with a message on failure):
  - `dist/index.js` and `dist/index.d.ts` exist.
  - Every `dist/components/**/*.js` and `dist/hooks/*.js` starts with `"use client";`.
  - No `dist/**/*.js` contains `from "@/` or `from "./` imports without a `.js` extension.
  - `dist/styles.css`, `dist/theme.css` and `dist/tokens.css` exist.

  It prints `dist ok (<n> files)`.
- **`src/index.ts`:** for now it re-exports the three hooks: `export { useReducedMotion } from "./hooks/use-reduced-motion.js";` and so on.

- [ ] **Step 1:** Write `check-dist.ts`. Run it before any build: `node scripts/package/check-dist.ts`. Expected: FAIL with `missing dist/index.js`.
- [ ] **Step 2:** Add `tsconfig.build.json`, `index.ts`, the build script and the exports.
- [ ] **Step 3:** Run `npm run build`. Expected: ends with `dist ok (…)`.

  If TypeScript 7's `tsc` cannot emit declarations here, pin `typescript@^6` in `packages/ui` devDependencies for emit only. Note that in the commit message.
- [ ] **Step 4:** Add `dist/` coverage to `.gitignore` (already ignored). Then run `npm run lint && npm run typecheck && npm test`. Expected: exit 0.
- [ ] **Step 5: Commit**: `git commit -m "Build glowyx-ui as per-file ESM with prebuilt CSS and dist checks"`, then push. Confirm the CI workflow's `build` job runs and passes.

---

### Task 5: Button

**Files:**
- Create: `packages/ui/src/components/ui/button.tsx`, `button.test.tsx`
- Modify: `packages/ui/src/index.ts`

**Interfaces:**
- Consumes: `cn` from `"cn"`, `Button as BaseButton` from `"@base-ui/react/button"`, `LoaderCircle` from `"lucide-react"`.
- Produces:
```ts
export interface ButtonOwnProps {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link"; // default "default"
  size?: "sm" | "md" | "lg" | "icon";                                                // default "md"
  loading?: boolean;                                                                  // default false
}
export type ButtonProps = BaseButton.Props & ButtonOwnProps;
export const buttonVariants: (opts?: { variant?: ButtonOwnProps["variant"]; size?: ButtonOwnProps["size"]; className?: string }) => string;
export const Button: React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLElement>>;
```
- Behaviour:
  - Renders `data-variant` and `data-size`.
  - `loading` sets `aria-busy="true"`, `disabled` and `focusableWhenDisabled`, and shows a spinner with `aria-hidden` and `motion-reduce:animate-none`.
  - The focus ring uses `focus-visible:ring-[3px] ring-ring/50`.

- [ ] **Step 1: Write the failing tests**
```tsx
it("renders a native button with type=button and default variant/size", () => {
  render(<Button>Save</Button>);
  const b = screen.getByRole("button", { name: "Save" });
  expect(b).toHaveAttribute("type", "button");
  expect(b).toHaveAttribute("data-variant", "default");
  expect(b).toHaveAttribute("data-size", "md");
});
it.each(["secondary", "outline", "ghost", "destructive", "link"] as const)("renders the %s variant", (variant) => {
  render(<Button variant={variant}>X</Button>);
  expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant);
});
it("merges className last so callers can override", () => {
  render(<Button className="bg-red-500">X</Button>);
  const cls = screen.getByRole("button").className;
  expect(cls).toContain("bg-red-500");
  expect(cls).not.toMatch(/(^|\s)bg-primary(\s|$)/);
});
it("forwards its ref to the button element", () => {
  const ref = React.createRef<HTMLElement>();
  render(<Button ref={ref}>X</Button>);
  expect(ref.current).toBe(screen.getByRole("button"));
});
it("while loading: busy, still focusable, ignores clicks, keeps its name", async () => {
  const onClick = vi.fn();
  render(<Button loading onClick={onClick}>Save</Button>);
  const b = screen.getByRole("button", { name: "Save" });
  expect(b).toHaveAttribute("aria-busy", "true");
  b.focus();
  expect(b).toHaveFocus();
  await userEvent.click(b);
  expect(onClick).not.toHaveBeenCalled();
});
it("renders as a link through the render prop", () => {
  render(<Button nativeButton={false} render={<a href="/start" />}>Start</Button>);
  expect(screen.getByRole("link", { name: "Start" })).toHaveAttribute("data-variant", "default");
});
it("an icon-only button needs and uses aria-label", async () => {
  const { container } = render(<Button size="icon" aria-label="Settings"><svg aria-hidden="true" /></Button>);
  expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();
  await expectNoA11yViolations(container);
});
it("has no axe violations in every variant", async () => { /* render all six variants, expectNoA11yViolations */ });
```
- [ ] **Step 2:** Run `npx vitest run packages/ui/src/components/ui/button.test.tsx`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `button.tsx`. Give each variant its classes from the chosen direction's tokens. Export it from `index.ts`.
- [ ] **Step 4:** Run the same command. Expected: PASS (13 tests).
- [ ] **Step 5: Commit**: `git commit -m "Add Button"`, then push.

---

### Task 6: Input

**Files:**
- Create: `packages/ui/src/components/ui/input.tsx`, `input.test.tsx`
- Modify: `index.ts`

**Interfaces:**
- Consumes: `Input as BaseInput` from `"@base-ui/react/input"`.
- Produces: `export type InputProps = BaseInput.Props;` and `export const Input: React.ForwardRefExoticComponent<InputProps & React.RefAttributes<HTMLInputElement>>`.
- Styling: invalid styling keys off `aria-invalid:` and `data-[invalid]:`, disabled styling off `disabled:`. Height is `h-9`.

- [ ] **Step 1: Write the failing tests**
```tsx
it("is labelled by its <label>", () => {
  render(<><label htmlFor="email">Email</label><Input id="email" /></>);
  expect(screen.getByLabelText("Email")).toBeInstanceOf(HTMLInputElement);
});
it("accepts typing and forwards onValueChange", async () => {
  const onValueChange = vi.fn();
  render(<Input aria-label="Name" onValueChange={onValueChange} />);
  await userEvent.type(screen.getByLabelText("Name"), "Ada");
  expect(onValueChange).toHaveBeenLastCalledWith("Ada", expect.anything());
});
it("merges className last and forwards ref", () => { /* as Button */ });
it("marks invalid state for assistive tech", () => {
  render(<Input aria-label="Email" aria-invalid="true" />);
  expect(screen.getByLabelText("Email")).toBeInvalid();
});
it("has no axe violations (normal, disabled, invalid)", async () => { /* … */ });
```
- [ ] **Step 2:** Run `npx vitest run packages/ui/src/components/ui/input.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement `input.tsx` and export it.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Add Input"`, then push.

---

### Task 7: Card

**Files:**
- Create: `packages/ui/src/components/ui/card.tsx`, `card.test.tsx`
- Modify: `index.ts`

**Interfaces:**
- Consumes: `useRender` and `mergeProps` from `"@base-ui/react/use-render"` and `"@base-ui/react/merge-props"`.
- Produces: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent` and `CardFooter`. Each is `(props: useRender.ComponentProps<"div">) => React.ReactElement`, with ref support through `useRender`. Each renders a `div` with `data-slot="card…"`, for example `data-slot="card-title"`.

- [ ] **Step 1: Write the failing tests**
```tsx
it("renders its parts with data-slot markers", () => { /* each part has data-slot card, card-header, card-title, … */ });
it("lets CardTitle render as a heading of any level", () => {
  render(<Card><CardHeader><CardTitle render={<h2 />}>Plan</CardTitle></CardHeader></Card>);
  expect(screen.getByRole("heading", { level: 2, name: "Plan" })).toBeInTheDocument();
});
it("merges className last", () => { /* … */ });
it("server-renders without touching window", () => {
  expect(() => renderToString(<Card><CardContent>x</CardContent></Card>)).not.toThrow();
});
it("has no axe violations", async () => { /* full card */ });
```
- [ ] **Step 2:** Run `npx vitest run packages/ui/src/components/ui/card.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement `card.tsx` (with `"use client"`, because `useRender` is a hook) and export it.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Add Card"`, then push.

---

### Task 8: Dialog

**Files:**
- Create: `packages/ui/src/components/ui/dialog.tsx`, `dialog.test.tsx`
- Modify: `index.ts`

**Interfaces:**
- Consumes: `Dialog as BaseDialog` from `"@base-ui/react/dialog"` (parts `Root Trigger Portal Backdrop Viewport Popup Title Description Close`). It also uses `buttonVariants` from `"./button.js"`; this cross-import is deliberate, because Task 13 uses it to prove alias rewriting. And `XIcon` from `"lucide-react"`.
- Produces:
```ts
export const Dialog: typeof BaseDialog.Root;
export const DialogTrigger, DialogClose, DialogTitle, DialogDescription;  // styled wrappers of the Base UI parts
export function DialogContent(props: BaseDialog.Popup.Props & { showCloseButton?: boolean /* default true */ }): React.ReactElement;
// Portal + Backdrop + Viewport + Popup; close button is DialogClose with aria-label="Close" and XIcon aria-hidden
export function DialogHeader(props: React.ComponentProps<"div">): React.ReactElement;
export function DialogFooter(props: React.ComponentProps<"div">): React.ReactElement;
```
- Animation: `data-[starting-style]:` and `data-[ending-style]:` opacity/scale transitions, plus `motion-reduce:transition-none`.

- [ ] **Step 1: Write the failing tests**. `Demo` renders a trigger "Open", the title "Edit profile", the description "Change your name." and a `DialogClose` "Done".
```tsx
it("opens from its trigger, named by its title and described by its description", async () => {
  render(<Demo />);
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  const dialog = await screen.findByRole("dialog", { name: "Edit profile" });
  expect(dialog).toHaveAccessibleDescription("Change your name.");
});
it("moves focus inside and returns it to the trigger on Escape", async () => {
  render(<Demo />);
  const trigger = screen.getByRole("button", { name: "Open" });
  await userEvent.click(trigger);
  const dialog = await screen.findByRole("dialog");
  expect(dialog.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(trigger).toHaveFocus();
});
it("shows a 'Close' button by default and hides it when showCloseButton={false}", async () => { /* … */ });
it("reports closing through onOpenChange", async () => {
  const onOpenChange = vi.fn();
  render(<Demo defaultOpen onOpenChange={onOpenChange} />);
  await userEvent.click(await screen.findByRole("button", { name: "Close" }));
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
});
it("renders nothing on the server while closed", () => {
  expect(renderToString(<Demo />)).not.toContain("Edit profile");
});
it("has no axe violations when open", async () => { /* defaultOpen; expectNoA11yViolations(document.body) */ });
```
- [ ] **Step 2:** Run `npx vitest run packages/ui/src/components/ui/dialog.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement `dialog.tsx` and export all parts.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Add Dialog"`, then push.

---

### Task 9: Gradient Text (effect)

**Files:**
- Create: `packages/ui/src/components/effects/gradient-text.tsx`, `gradient-text.test.tsx`
- Modify: `index.ts`

**Interfaces:**
- Consumes: `useInView` and `usePageVisible` from `"../../hooks/….js"` (Task 2). It merges its own ref with the caller's ref through `useRender`.
- Produces:
```ts
export interface GradientTextOwnProps {
  colors?: string[];   // default ["var(--glow-1, <fallback>)", "var(--glow-2, <fallback>)", "var(--glow-3, <fallback>)"] — fallbacks = Task 1 light values
  speed?: number;      // seconds per cycle, default 6
  animate?: boolean;   // default true
}
export function GradientText(props: useRender.ComponentProps<"span"> & GradientTextOwnProps): React.ReactElement;
```
- Behaviour:
  - Renders a `span` with these style variables:
    - `--glowyx-gradient-colors`: the colours joined with `", "`, with the first colour repeated at the end so the loop is seamless
    - `--glowyx-gradient-duration`: `${speed}s`
  - The `span` carries `data-paused` while it is off-screen or the tab is hidden.
  - The `span` has `data-animate`, plus classes `bg-clip-text text-transparent motion-reduce:animate-none` and a `bg-[linear-gradient(90deg,var(--glowyx-gradient-colors))]` / `bg-[length:200%_auto]` gradient.
  - Renders `<style href="glowyx-gradient-text" precedence="default">` holding `@keyframes glowyx-gradient-pan` and the rule `[data-glowyx-gradient][data-animate="true"]{animation:glowyx-gradient-pan var(--glowyx-gradient-duration) linear infinite}` inside `@media (prefers-reduced-motion: no-preference)`, plus `[data-glowyx-gradient][data-paused]{animation-play-state:paused}`.

- [ ] **Step 1: Write the failing tests**
```tsx
it("keeps the words as ordinary text for screen readers", () => {
  render(<p>Build something <GradientText>brilliant</GradientText></p>);
  expect(screen.getByText("Build something brilliant", { normalizer: (s) => s })).toBeTruthy(); // paragraph text intact
});
it("defaults to the glow tokens with fallbacks, looping back to the first colour", () => {
  render(<GradientText data-testid="g">x</GradientText>);
  const v = screen.getByTestId("g").style.getPropertyValue("--glowyx-gradient-colors");
  expect(v).toMatch(/^var\(--glow-1, .+\), var\(--glow-2, .+\), var\(--glow-3, .+\), var\(--glow-1, .+\)$/);
});
it("uses custom colours", () => {
  render(<GradientText data-testid="g" colors={["red", "blue"]}>x</GradientText>);
  expect(screen.getByTestId("g").style.getPropertyValue("--glowyx-gradient-colors")).toBe("red, blue, red");
});
it("sets the cycle length from speed", () => { /* speed={4} → "--glowyx-gradient-duration" === "4s" */ });
it("can be static", () => { /* animate={false} → data-animate="false" */ });
it("pauses off-screen and while the tab is hidden", () => { /* data-paused initially; triggerIntersection(el, true) → removed; visibilityState hidden + event → present */ });
it("opts out of animation under reduced motion", () => { /* className contains "motion-reduce:animate-none" and the <style> text contains "prefers-reduced-motion: no-preference" */ });
it("server-renders without touching window", () => { expect(() => renderToString(<GradientText>x</GradientText>)).not.toThrow(); });
```
- [ ] **Step 2:** Run `npx vitest run packages/ui/src/components/effects/gradient-text.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement the component and export it.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Add Gradient Text effect"`, then push.

---

### Task 10: Aurora (effect)

**Files:**
- Create: `packages/ui/src/components/effects/aurora.tsx`, `aurora.test.tsx`
- Modify: `index.ts`

**Interfaces:**
- Consumes: `useInView` and `usePageVisible` from `"../../hooks/….js"` (Task 2).
- Produces:
```ts
export interface AuroraOwnProps {
  colors?: [string, string, string]; // default glow-1..3 with fallbacks, as Gradient Text
  speed?: number;                    // multiplier, default 1 (1 = 20s base cycle)
  blur?: number;                     // px, default 80
}
export function Aurora(props: React.ComponentProps<"div"> & AuroraOwnProps): React.ReactElement;
```
- Behaviour:
  - The root has `aria-hidden="true"` and is `absolute inset-0 overflow-hidden pointer-events-none`.
  - It contains exactly three `[data-aurora-layer]` children, with style variables `--glowyx-aurora-color` and `--glowyx-aurora-duration`.
  - The root carries `data-paused` whenever it is not in view or the page is hidden.
  - CSS (in its own `<style href="glowyx-aurora">`) runs `glowyx-aurora-drift` only under `prefers-reduced-motion: no-preference`, and sets `animation-play-state: paused` under `[data-paused]`.

- [ ] **Step 1: Write the failing tests**
```tsx
it("is decorative: hidden from assistive tech and ignores the pointer", () => {
  render(<Aurora data-testid="a" />);
  const a = screen.getByTestId("a");
  expect(a).toHaveAttribute("aria-hidden", "true");
  expect(a.className).toContain("pointer-events-none");
});
it("draws three layers in the glow colours by default, with fallbacks", () => { /* 3 layers; first layer style --glowyx-aurora-color matches /^var\(--glow-1, .+\)$/ */ });
it("is paused until it scrolls into view", () => {
  render(<Aurora data-testid="a" />);
  const a = screen.getByTestId("a");
  expect(a).toHaveAttribute("data-paused");
  act(() => triggerIntersection(a, true));
  expect(a).not.toHaveAttribute("data-paused");
});
it("pauses while the tab is hidden", () => { /* in view, then visibilityState hidden + event → data-paused */ });
it("scales layer durations with speed", () => { /* speed={2} → first layer --glowyx-aurora-duration "10s" */ });
it("server-renders paused without touching window", () => {
  expect(renderToString(<Aurora />)).toContain("data-paused");
});
```
- [ ] **Step 2:** Run `npx vitest run packages/ui/src/components/effects/aurora.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement the component and export it.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "Add Aurora effect"`, then push.

---

### Task 11: Package verification for both styling routes

**Files:**
- Modify: `scripts/package/check-dist.ts`
- Modify: `packages/ui/src/index.ts`, so that it exports everything from Tasks 5–10 plus the hooks

**Interfaces:**
- Extends `check-dist.ts`, covering Review Focus items 3 and 4:
  - `dist/styles.css` contains `.bg-primary`, contains `.dark{` (or `.dark {`), and does **not** contain `::file-selector-button`, the preflight marker.
  - `compileTailwindRoute()` uses `@tailwindcss/node` (`compile` + `build`) on the input `@import "tailwindcss"; @import "<abs>/dist/theme.css";`, with the candidates scanned from `dist/`. Its output must contain `.bg-primary`.
  - `dist/index.d.ts` declares `Button`, `buttonVariants`, `Input`, `Card`, `Dialog`, `DialogContent`, `GradientText`, `Aurora`, `useReducedMotion`, `useInView` and `usePageVisible`, and the types `ButtonProps`, `ButtonOwnProps`, `InputProps`, `GradientTextOwnProps` and `AuroraOwnProps`. Task 15's `PropDocs` needs those types.

- [ ] **Step 1:** Add the assertions, then run `npm run build`. Expected: FAIL on the first missing export, until `index.ts` is complete. If everything is already exported, temporarily rename one export to see a FAIL, then restore it.
- [ ] **Step 2:** Complete `index.ts`. Run `npm run build`. Expected: `dist ok (…)`.
- [ ] **Step 3: Commit**: `git commit -m "Verify prebuilt and Tailwind styling routes in dist checks"`, then push.

---

### Task 12: Registry builder

**Files:**
- Create: `registry.json`, `scripts/registry/lib.ts`, `scripts/registry/lib.test.ts`, `scripts/registry/build.ts`
- Modify: root `package.json` (`"registry:build": "node scripts/registry/build.ts"`), `vitest.config.ts` (add a `scripts` project, environment `node`), `.gitignore` (`apps/docs/public/r/`)

**Interfaces:**
- **`registry.json` manifest:**
  - `{ "$schema": "https://ui.shadcn.com/schema/registry.json", "name": "glowyx", "homepage": "https://chrisholloway5.github.io/glowyx-ui", "items": [...] }`
  - Each item is `{ name, type, title, description, files: [{ path, type }] }`. `path` is repo-relative (for example `packages/ui/src/components/ui/button.tsx`), and `type` is `registry:ui` or `registry:hook`.
  - Items: `theme` (type `registry:theme`, no files), `button`, `input`, `card`, `dialog`, `gradient-text`, `aurora`, `use-reduced-motion`, `use-in-view`, `use-page-visible`.
- **`lib.ts`:**
```ts
export const SRC_ROOT = "packages/ui/src";
export function registryPathFor(srcRelPath: string): string;
//   "components/ui/button.tsx" → "registry/glowyx/ui/button.tsx"
//   "components/effects/aurora.tsx" → "registry/glowyx/ui/aurora.tsx"
//   "hooks/use-in-view.ts" → "registry/glowyx/hooks/use-in-view.ts"
export function rewriteImports(source: string, srcRelPath: string): string;
//   relative specifiers → "@/registry/glowyx/{ui|hooks}/<basename without extension>"
export function collectDependencies(source: string, srcRelPath: string, pkgDeps: Record<string, string>):
  { dependencies: string[]; registryNames: string[] };
//   bare specifiers → package root ("@base-ui/react/dialog" → "@base-ui/react") + "@" + range from pkgDeps;
//   "react", "react-dom" omitted; relative → registry item name (basename)
export function parseTokens(css: string): { light: Record<string, string>; dark: Record<string, string>; theme: Record<string, string> };
//   theme holds non-colour vars present only in :root (e.g. radius)
export function cssVarsFor(source: string, tokens: ReturnType<typeof parseTokens>):
  { light: Record<string, string>; dark: Record<string, string> } | undefined;
//   adds glow-1..3 when source mentions "--glow-<n>" or "glow-<n>"; success/warning/info (+ -foreground) when
//   used as a Tailwind colour (e.g. "bg-success", "text-warning-foreground"); undefined when none
export interface ManifestItem { name: string; type: string; title: string; description: string; files: { path: string; type: string }[] }
export function buildItem(item: ManifestItem, ctx: { baseUrl: string; tokens: ReturnType<typeof parseTokens>; pkgDeps: Record<string, string>; read: (p: string) => string }): RegistryItem;
//   RegistryItem = { $schema: "https://ui.shadcn.com/schema/registry-item.json", name, type, title, description,
//   dependencies, registryDependencies: `${baseUrl}/r/${name}.json`[], files: { path, type, content }[], cssVars? }
//   theme item: cssVars = { theme: tokens.theme, light: tokens.light, dark: tokens.dark }
```
- **`build.ts`:**
  - CLI flags: `--base-url <url>` (default `http://localhost:4319`) and `--out <dir>` (default `apps/docs/public`).
  - Writes `<out>/r/<name>.json` for each item, plus `<out>/r/registry.json` (the manifest with `files[].path` rewritten via `registryPathFor`).
  - Prints `registry: <n> items → <out>/r`.

- [ ] **Step 1: Write the failing tests**
```ts
it("maps source paths into the registry layout", () => {
  expect(registryPathFor("components/effects/aurora.tsx")).toBe("registry/glowyx/ui/aurora.tsx");
  expect(registryPathFor("hooks/use-in-view.ts")).toBe("registry/glowyx/hooks/use-in-view.ts");
});
it("rewrites relative imports to registry aliases", () => {
  const src = 'import { buttonVariants } from "./button.js";\nimport { useInView } from "../../hooks/use-in-view.js";';
  expect(rewriteImports(src, "components/ui/dialog.tsx")).toContain('from "@/registry/glowyx/ui/button"');
  expect(rewriteImports(src, "components/effects/aurora.tsx")).toContain('from "@/registry/glowyx/hooks/use-in-view"');
});
it("collects pinned npm deps and internal registry deps", () => {
  const src = 'import * as React from "react";\nimport { Dialog } from "@base-ui/react/dialog";\nimport { cn } from "cn";\nimport { buttonVariants } from "./button.js";';
  expect(collectDependencies(src, "components/ui/dialog.tsx", { "@base-ui/react": "^1.10.0", cn: "^0.5.2" }))
    .toEqual({ dependencies: ["@base-ui/react@^1.10.0", "cn@^0.5.2"], registryNames: ["button"] });
});
it("parses light, dark and theme tokens", () => {
  const t = parseTokens(":root{--radius:.75rem;--primary:oklch(0.5 0.2 280);}\n.dark{--primary:oklch(0.8 0.1 280);}");
  expect(t).toEqual({ light: { primary: "oklch(0.5 0.2 280)" }, dark: { primary: "oklch(0.8 0.1 280)" }, theme: { radius: ".75rem" } });
});
it("adds glow tokens only for sources that use them", () => { /* "var(--glow-2, …)" → light/dark contain glow-1..3; plain button source → undefined */ });
it("builds an item with absolute registryDependencies and rewritten content", () => {
  /* buildItem(dialog, { baseUrl: "https://x.test", … }) → registryDependencies === ["https://x.test/r/button.json"],
     files[0].path === "registry/glowyx/ui/dialog.tsx", content contains "@/registry/glowyx/ui/button", not "./button.js" */
});
```
- [ ] **Step 2:** Run `npx vitest run scripts/registry`. Expected: FAIL.
- [ ] **Step 3:** Implement `lib.ts`, `build.ts` and `registry.json`.
- [ ] **Step 4:** Run `npx vitest run scripts/registry`. Expected: PASS. Then run `npm run registry:build`. Expected: `registry: 10 items → apps/docs/public/r`.
- [ ] **Step 5: Commit**: `git commit -m "Add registry builder for the copy route"`, then push.

---

### Task 13: Registry install check

**Files:**
- Create: `scripts/registry/serve.ts`, `scripts/registry/check.ts`
- Create: the `scripts/registry/fixture/` files: `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `components.json`, `src/main.tsx` and `src/index.css`
- Modify: root `package.json` (`"registry:check": "node scripts/registry/check.ts"`)

**Interfaces:**
- **`serve.ts`:** `export function serveDir(dir: string, port: number): Promise<{ close(): Promise<void> }>`, built on `node:http`.
  - It serves `.json` as `application/json`, and `.html`, `.css`, `.js`, `.svg` and `.woff2` with their correct types.
  - A request path ending in `/` serves `index.html`, and an unknown path is a 404. Task 14 reuses it for Playwright.
- **Fixture:**
  - Vite 8 + `@vitejs/plugin-react` + `@tailwindcss/vite`. `devDependencies` pin `shadcn@4.24.1`, `typescript@^7.1.2`, `react@^19.3.1`, `react-dom@^19.3.1` and the matching `@types/*`.
  - `tsconfig.json` sets `paths: { "@/*": ["./src/*"] }`.
  - `components.json` aliases: `{ "components": "@/components", "ui": "@/ui", "lib": "@/lib", "hooks": "@/hooks", "utils": "@/lib/utils" }`, with `tailwind.css: "src/index.css"`.
  - `src/index.css` is `@import "tailwindcss";` plus a minimal shadcn-named token set (neutral values) and **no** `glow-*` tokens.
- **`check.ts` steps:**
  1. Build the registry to a temp directory with `--base-url http://localhost:4319`.
  2. Run `serveDir` on port 4319.
  3. Copy the fixture to a temp app and run `npm install --no-audit --no-fund`.
  4. Run `npx shadcn add <every item URL except theme> --yes --overwrite`.
  5. Assert the following.
  6. Run `npx tsc --noEmit` and `npx vite build` in the app.
  7. Print `registry check passed (<n> items)`.

  The step-5 assertions, which cover Review Focus 2 and 5:
  - `src/ui/dialog.tsx` exists, contains `from "@/ui/button"` and contains no `@/registry/`.
  - `src/hooks/use-in-view.ts` exists.
  - `src/index.css` now contains `--glow-1`.

- [ ] **Step 1:** Write the fixture and `check.ts`, then run `npm run registry:check`.

  Expected: either `registry check passed (9 items)` or a precise failure. If the CLI leaves `@/registry/glowyx/ui/button` un-rewritten for a third-party style name, change `rewriteImports` to emit `@/components/ui/<name>` and `@/hooks/<name>` instead. Update the Task 12 test expectations to match, and note it in spec §7 "Copy route".
- [ ] **Step 2:** Make it pass. Then add `npm run registry:check` to `.github/workflows/ci.yml` after `build`. It is already listed as `--if-present`, so confirm it actually runs.
- [ ] **Step 3: Commit**: `git commit -m "Check that every registry item installs and builds in a fresh app"`, then push. Confirm CI is green on Node 22 and 24.

---

### Task 14: Docs site shell

**Files:**
- Create: `apps/docs/package.json` (`name: "docs"`, `private: true`), `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`
- Create: `apps/docs/src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/docs/getting-started/page.tsx`
- Create: `apps/docs/src/site/sidebar.tsx`, `src/site/theme-toggle.tsx`, `src/site/theme-script.tsx`
- Create: `apps/docs/src/content/nav.ts`
- Create: `playwright.config.ts`, `apps/docs/e2e/smoke.spec.ts`, `scripts/docs/build.ts`, `scripts/docs/serve-out.ts`
- Modify: root `package.json`, `.github/workflows/ci.yml`, `.github/workflows/docs.yml`

**Interfaces:**
- **`next.config.ts`:** `{ output: "export", basePath: process.env.DOCS_BASE_PATH ?? "", trailingSlash: true, images: { unoptimized: true } }`. If Next's built-in type check fails under TypeScript 7, add `typescript: { ignoreBuildErrors: true }`. The workspace `typecheck` script still covers the docs.
- **`globals.css`:** `@import "tailwindcss"; @import "glowyx-ui/theme.css";`. This is the Tailwind route, dogfooded. Fonts come from Task 1 via `next/font/google`.
- **`nav.ts`:** `export const nav: { title: string; items: { title: string; href: string }[] }[]`. The groups are "Getting started" and then the spec §6 categories, which are filled in by Task 15.
- **`theme-script.tsx`:** an inline script that applies `.dark` from `localStorage["glowyx-theme"]`, or from `prefers-color-scheme`, before paint.
- **`theme-toggle.tsx`:**
  - a `Button size="icon"` with `aria-label` "Switch to dark theme" or "Switch to light theme"
  - it toggles `.dark` and persists the choice
- **`page.tsx` (home):**
  - an `<Aurora />` hero with the headline "Build something <GradientText>brilliant</GradientText>"
  - the two install routes as code blocks
  - links to Getting started and the components
- **Getting started page:** sections "Install the package" (Tailwind and no-Tailwind variants), "Copy with the shadcn CLI" (direct URL, plus the `@glowyx` namespace snippet for `components.json`), "Dark mode", "Reduced motion" and "Strict CSP note".
- **Root scripts:**
  - `"docs:build": "node scripts/docs/build.ts"`. That script runs `npm run build`, then the registry build with `--base-url` set to `process.env.REGISTRY_BASE_URL ?? "http://localhost:4320"` and `--out apps/docs/public`, then `npm run build -w docs`. It is portable to Windows `cmd`.
  - `"docs:dev": "npm run dev -w docs"`
  - `"test:e2e": "playwright test"`
- **`docs.yml`:** sets `DOCS_BASE_PATH=/glowyx-ui` and `REGISTRY_BASE_URL=https://chrisholloway5.github.io/glowyx-ui`. The artifact path is `apps/docs/out`.
- **`ci.yml`:** add `npx playwright install --with-deps chromium` and `npm run test:e2e` after `docs:build`, with the base path empty.

- [ ] **Step 1: Write the failing smoke test**
```ts
// playwright.config.ts: webServer = { command: "node scripts/docs/serve-out.ts", port: 4320 }; serve-out.ts calls serveDir("apps/docs/out", 4320)
for (const path of ["/", "/docs/getting-started/"]) {
  test(`${path} renders without console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test("theme toggle switches and remembers dark mode", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});
test("serves the copy registry", async ({ request }) => {
  const res = await request.get("/r/button.json");
  expect(res.ok()).toBe(true);
  expect((await res.json()).name).toBe("button");
});
```
- [ ] **Step 2:** Run `npm run docs:build && npm run test:e2e`. Expected: FAIL (no app).
- [ ] **Step 3:** Build the shell per the Interfaces above. The layout uses the sidebar plus `main`, with visible focus and a skip link "Skip to content".
- [ ] **Step 4:** Run `npm run docs:build && npm run test:e2e`. Expected: PASS (4 tests). Also run `DOCS_BASE_PATH=/glowyx-ui npm run docs:build`. Expected: the build succeeds, and `apps/docs/out/index.html` references `/glowyx-ui/_next/`.
- [ ] **Step 5: Commit**: `git commit -m "Add docs site shell with theme toggle and smoke tests"`, then push.
- [ ] **Step 6:** Confirm the **Docs site** workflow deploys, and that `https://chrisholloway5.github.io/glowyx-ui/` and `/glowyx-ui/r/button.json` load. Then set the repo homepage:
```bash
gh repo edit chrisholloway5/glowyx-ui --homepage https://chrisholloway5.github.io/glowyx-ui/
```

---

### Task 15: Component documentation pages

**Files:**
- Create: `apps/docs/src/content/types.ts`, `components.ts`, `components.test.ts`
- Create: `apps/docs/src/site/code-block.tsx`, `install-tabs.tsx`, `preview.tsx`, `props-table.tsx`
- Create: `apps/docs/src/app/docs/components/[slug]/page.tsx`
- Create: `apps/docs/src/examples/index.ts`, plus `src/examples/<slug>-<name>.tsx` (at least: `button-variants`, `button-sizes`, `button-loading`, `input-basic`, `input-invalid`, `card-basic`, `dialog-basic`, `gradient-text-basic`, `gradient-text-custom`, `aurora-hero`)
- Modify: `apps/docs/src/content/nav.ts`, `apps/docs/e2e/smoke.spec.ts`, `vitest.config.ts` (add the `apps/docs` project)

**Interfaces:**
- **`types.ts`:**
```ts
export type Category = "forms" | "data-display" | "overlays" | "navigation" | "text-effects" | "background-effects" | "interactive-effects";
export interface PropRow { type: string; default?: string; description: string }
export type PropDocs<T> = { [K in keyof Required<T>]: PropRow };   // compile error if a prop is missing or extra
export interface ComponentDoc {
  slug: string; title: string; description: string; category: Category;
  registryName: string;                    // must exist in registry.json
  imports: string[];                       // names imported from "glowyx-ui" in the usage snippet
  examples: string[];                      // keys of examples/index.ts
  props: { component: string; rows: Record<string, PropRow> }[];
  keyboard?: { keys: string; action: string }[];
  motion?: string;                         // effects: reduced-motion + performance note
}
```
- **`components.ts`:** `export const componentDocs: ComponentDoc[]`, with one entry per Task 5–10 component. Props come from typed objects, for example `const buttonProps: PropDocs<ButtonOwnProps> = {...}`. The own-props interfaces are exported from `glowyx-ui`: `ButtonOwnProps`, `GradientTextOwnProps` and `AuroraOwnProps`. Dialog documents `DialogContent`'s `showCloseButton` and links to Base UI for Root props.
- **`examples/index.ts`:** `export const examples: Record<string, React.ComponentType>`. The code shown is read at build time with `fs.readFileSync` from `src/examples/<key>.tsx`, in the server page.
- **`code-block.tsx`:** `async function CodeBlock({ code, lang }: { code: string; lang: "tsx" | "bash" | "css" | "json" })`. It highlights with shiki on the server, and a client child provides a "Copy" button that announces "Copied" through `aria-live`.
- **`install-tabs.tsx`:** Tabs "Package", "CLI" and "Manual".
  - Package: `npm install glowyx-ui`, plus the import line.
  - CLI: `npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/<registryName>.json`.
  - Manual: the file content from `public/r/<registryName>.json` and its `npm install` dependency line.

  The tabs use native `role="tablist"` markup for now. The library's own Tabs replace them in milestone 4.
- **`[slug]/page.tsx`:** `generateStaticParams()` from `componentDocs`. The page renders, in order:
  1. title and description
  2. a preview of the first example, with a code toggle
  3. install tabs
  4. a usage snippet
  5. the other examples
  6. the props table(s)
  7. the keyboard table
  8. the motion note

- [ ] **Step 1: Write the failing tests**
```ts
// apps/docs/src/content/components.test.ts
it("documents every registry item that is a component", () => { /* registry.json items of type registry:ui all have a componentDocs entry, and vice versa */ });
it("points every example key at a real file and component", () => { /* each examples[] key is in examples/index.ts and src/examples/<key>.tsx exists */ });
it("uses unique slugs that match the registry names", () => { /* slug === registryName for all; no duplicates */ });
```
Then add to `smoke.spec.ts`:
```ts
for (const slug of ["button", "input", "card", "dialog", "gradient-text", "aurora"]) {
  test(`/docs/components/${slug}/ shows a preview, install tabs and props`, async ({ page }) => {
    await page.goto(`/docs/components/${slug}/`);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.getByRole("tab", { name: "CLI" })).toBeVisible();
    await expect(page.getByRole("table", { name: /props/i })).toBeVisible();
  });
}
test("the Dialog example opens and closes with the keyboard", async ({ page }) => { /* focus trigger, Enter, dialog visible, Escape, hidden */ });
```
- [ ] **Step 2:** Run `npx vitest run apps/docs && npm run docs:build && npm run test:e2e`. Expected: FAIL.
- [ ] **Step 3:** Implement the content model, site components, examples and page. Then fill in `nav.ts` with the six pages under their categories.
- [ ] **Step 4:** Run the same commands. Expected: PASS. `npm run typecheck` must also pass, which proves the `PropDocs` objects match the real prop types.
- [ ] **Step 5: Commit** (one commit per logical piece):
  - `Add docs content model and examples`
  - `Add code blocks, install tabs and props tables`
  - `Add component documentation pages`

  Push after each commit.
- [ ] **Step 6:** Run `ui-consistency:verifying` across the six pages and the home page, then fix what it reports.

---

### Task 16: Milestone wrap-up

**Files:**
- Modify: `README.md` ("Quick look" uses the real API and links the live docs; the status line becomes "Foundation live: 6 components")
- Modify: `wiki/Component-Catalogue.md` (the six entries become ✅), `wiki/Roadmap.md`
- Modify: `.github/dependabot.yml` (confirm the npm entry from Task 2 is there)

- [ ] **Step 1:** Update the README and wiki. Commit `Update README and wiki for the foundation release` and push. The Wiki workflow publishes the wiki changes.
- [ ] **Step 2:** Edit issue #1's table so milestones 0 and 1 are ✅, then close GitHub milestones 1 and 2:
```bash
gh api -X PATCH repos/chrisholloway5/glowyx-ui/milestones/1 -f state=closed
gh api -X PATCH repos/chrisholloway5/glowyx-ui/milestones/2 -f state=closed
```
- [ ] **Step 3:** Check `gh run list --limit 6`. Expected: CI, CodeQL, Docs site and Scorecard all `success` on the last commit.
- [ ] **Step 4:** Owner checkpoint. Send the live docs URL, the registry URL for one component and a one-paragraph summary. Then ask for the npm placeholder publish (spec §10) and for the go-ahead on the milestone 2 plan.

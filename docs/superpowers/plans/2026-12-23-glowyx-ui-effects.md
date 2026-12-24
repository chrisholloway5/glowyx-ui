# Glowyx UI: Effects (Milestone 6) Implementation Plan

**Goal:** Ship the 19 missing effects for version 0.2.0, and bring Aurora and Gradient Text under the same rules, through the `glowyx-ui` package, the copy registry and the docs site, all checked in CI.

**Architecture:**
- **CSS first, then small scripts of our own, with no new dependency** (design §3.1, approach A). Each effect uses the first of these that can do the job: a CSS animation, the Web Animations API, a `requestAnimationFrame` loop, a canvas.
- **One file per effect** in `packages/ui/src/components/effects/`. What effects share is in four `lib/` files and six new hooks; Particles and Dock have one more `lib/` file each. None of them is exported from the package, and each is a registry item, because copied effects import them.
- **One unit-test contract and one set of browser helpers** hold every effect to the shared rules. Each effect's own tests come on top.
- **Every list that names the effects is written once,** before the effects are built, with a stub behind each name. After that, building one effect touches only files of its own, so the nineteen can be built at the same time.
- **Tasks:**
  - Task 1: the shared `lib/` files and hooks.
  - Task 2: the test harness, the contract and the browser projects.
  - Task 3: Aurora and Gradient Text, the docs around them, and the size check.
  - Task 4: the scaffold, with every stub, list and docs entry.
  - Tasks 5–23: one effect each, in the design's order.
  - Task 24: all of it together.

**Tech Stack:** as in milestone 5:
- Node 22+, npm workspaces, TypeScript 7.1, React 19.3 (peer `^18.2 || ^19`)
- `@base-ui/react` 1.10, Tailwind CSS 4.3, `cn` 0.5, `lucide-react`
- Vitest 5, jsdom, Testing Library, axe-core, culori, Biome 2.6
- Next.js 16.5, Playwright 1.66 with Chromium, Firefox and WebKit, shadcn CLI 4.24, Vite 8's `build` API

**Spec:** `docs/superpowers/specs/2026-12-23-glowyx-ui-effects-design.md`, called "the design" here. It binds first, and holds the code, the values and the reasons. This plan points to its sections and writes out only what it leaves open. Then come `2026-12-22-glowyx-ui-library-design.md` and `2026-12-22-glowyx-ui-visual-direction.md`, in the same folder.

**Where the design and version 0.1.0 differ, 0.1.0 is right.** Gradient Text's attribute, custom properties and keyframe already carry the whole slug, so nothing is renamed. It prints as plain text, and no effect sets `print-color-adjust`. Aurora's layers already have the opacity that keeps muted text readable, and the home page and the examples of both effects already have their pause buttons.

**Scope:** milestone 6 only. The design's non-goals (§2) stay out: more effects, WebGL, a public animation API, a playground.

## Order

The milestone branch is `glowyx-ui-effects`. Each part below is a branch from it, or a few commits on it.

| Stage | Parts that can be done side by side | Needs |
|---|---|---|
| 1 | 1a, 2a, 2c | nothing |
| 2 | 1b, 2b | 1a for 1b; 2a for 2b |
| 3 | 1c, 1d | 1b and 2a |
| 4 | 3a, 3b, 3c, 3d | 1b, 2b, 2c |
| 5 | 4a, then 4b and 4c | all of 1 to 3 |
| 6 | Tasks 5 to 23 | 4 |
| 7 | Task 24 | all |

## Global Constraints

The constraints of milestones 1 to 5 still hold: runtime dependencies, theming, package exports, the registry's form, WCAG 2.2 AA, no copying, `className` last, `ref`, `render`. These come on top, or are the ones easiest to get wrong here.

**Components (design §4.2)**
- A file starts with `"use client"` and exports `<Name>`, `<Name>OwnProps` and `<Name>Props`, nothing else. Dock also exports `DockItem` and its two types. A helper that needs a test goes into `lib/`.
- `lib/` files have no `"use client"`, and every new hook has it.
- Root: `useRender` with `mergeProps(props, own)`, **our own props last**.
- The root has `data-glowyx-<slug>`, inner pieces `data-<slug>-<piece>`. Custom properties start with `--glowyx-<slug>-`, keyframes with `glowyx-<slug>-`.
- The class `glowyx` stands first on the root and on every piece inside that has a class. An effect has no `data-slot`, except the roots of Tilt Card and Spotlight Card, which have `data-slot="card"` in its place.
- Every optional property ends in `| undefined`.
- Sides are logical in classes (`start-0`, `ms-2`). No `dark:` class. `outline-hidden` only behind a focus variant.
- No import from another component's file.
- A listener on `document` or `window` asks `target instanceof Element` before `closest` or `matches`, and `instanceof Node` before `contains`. The target can be the document or the window, and a `relatedTarget` can be `null`.

**CSS (design §4.2, §4.11, §4.13)**
- The `<style>` text is one string without line breaks. It holds none of `& < > " '`, no nesting and no `@property`. Every selector starts with the effect's own attribute.
- A rule that must beat one of our classes has two attribute selectors, or an attribute and a pseudo-class. A rule that a class must be able to change reads a custom property.
- The browser floor is Chrome 111, Safari 16.4 and Firefox 128.
- The stylesheet leaves out bare words such as `hidden`, `inline`, `blur`, `ring`, `shadow` and `transition` (the list is in `packages/ui/src/styles/build.css`). With a variant in front they work. Hooks hold no class names, because the stylesheet doesn't scan them.

**Behaviour (design §4.1, §4.5, §4.12)**
- Make a number prop safe before any arithmetic with it.
- Every continuous effect takes `paused`, and stops off screen and in a hidden tab.
- Nothing random or time-based in the first render. No `window` or `document` at module scope or during render.
- No "already started" ref: work starts in an effect and is undone in its clean-up, so StrictMode's double run is harmless.

**Hooks and lint**
- Every copied file is linted with the recommended rules of `eslint-plugin-react-hooks` 7, with no warning allowed. They forbid reading or writing a ref during render and mutating a prop. `npm run registry:check` runs them.
- The code in this plan and in the design isn't always as the formatter writes it. Before each commit, run `npx biome check --write` on the files you touched.

**Tests**
- Write the failing test first, run it, and read why it fails. A test that passes at once because the behaviour is there already is a regression pin: say so in the commit.
- React 18 leaves a `<style>` inside every instance, so never compare a root's `textContent`. CI runs the `ui` project with React 18.3 as well.
- A value from the design stays, unless one of the design's checks (§8) fails with it.
- In a browser spec, a warning in the console fails the test, also one that the test's own code causes. To read a canvas more than once, draw it into a canvas of your own made with `getContext("2d", { willReadFrequently: true })` and read that: Chromium warns about anything else.
- A line of code on Getting started has at most 39 characters; the page's test checks it.

**Words:** UK spelling in prose and docs, American in code and prop names. Doc comments name the unit first and the default last. Notes in the docs are the design's own sentences.

**Commits:** small ones, one for each logical step, with the message given or one like it: plain, in the imperative. Commits are chrisholloway5's alone, with no co-author line. Nothing in this milestone publishes to npm.

**Commands,** from the repository's root:

| What | Command |
|---|---|
| One unit test file | `npx vitest run --project ui use-reveal` (projects: `ui`, `scripts`, `docs`) |
| The build with its checks of names, `"use client"` and size | `npm run build` |
| One browser spec, after a build | `npx playwright test waves --project effects-chromium` |
| The copy registry, in a fresh app | `npm run registry:check` |
| Everything CI runs, except React 18 | `npm run verify` |

### Tasks 5 to 23: what one effect's task may touch

```
packages/ui/src/components/effects/<slug>.tsx, <slug>.test.tsx
packages/ui/src/lib/particle-field.ts, dock-lens.ts   (Particles, Dock; each with its test)
packages/ui/e2e/effects/<slug>.spec.ts                (Split Text also: reveal.spec.ts)
packages/ui/e2e/fixture/effects/<slug>.tsx            (Split Text also: reveal.tsx)
apps/docs/src/content/effects/<slug>.ts
apps/docs/src/examples/<slug>-*.tsx
```

- No changeset, no line in a shared list, and no exception added to a shared test.
- A fault in a shared file is fixed in a commit of its own on the milestone branch, with a test. The other branches rebase. No branch carries a private copy.
- An effect is done when no `stub: milestone 6` is left in its files, its contract and its own tests pass, its spec passes in all three browser projects, its row in `cost.spec.ts` passes instead of being skipped, and `npm run verify` passes.

## File Structure

```
packages/ui/
├─ src/
│  ├─ lib/
│  │  ├─ glow.ts, effect-numbers.ts, text-pieces.ts, card-classes.ts    1a, each but the last with a test
│  │  └─ particle-field.ts, dock-lens.ts                                4a as stubs; Tasks 13 and 20
│  ├─ hooks/
│  │  ├─ use-attach.ts, use-running.ts, use-frame.ts, use-format-locale.ts   1b, each with a test
│  │  ├─ use-reveal.ts                                                  1c, with a test
│  │  └─ use-pointer-follow.ts                                          1d, with a test
│  ├─ components/
│  │  ├─ ui/card.tsx                       1a: its root's classes move to lib/card-classes.ts
│  │  ├─ charts/                           1b: useFormatLocale in place of useChartLocale
│  │  └─ effects/
│  │     ├─ aurora.tsx, gradient-text.tsx  3a, 3b
│  │     └─ <slug>.tsx                     4a as stubs; Tasks 5–23
│  ├─ styles/tokens.css                    1a: --glow-dark
│  └─ index.ts                             4a
├─ test/
│  ├─ animation-event.ts                   2a (new, first in setupFiles)
│  ├─ observers.ts, setup.ts               2a
│  ├─ harness.test.tsx                     2a (new)
│  ├─ effect-contract.tsx                  2b (new), with effect-contract.test.tsx
├─ e2e/
│  ├─ effects/
│  │  ├─ page.ts                           2c (new)
│  │  ├─ aurora, gradient-text, use-in-view .spec.ts   2c, moved from e2e/effects.spec.ts; then 3a, 3b
│  │  ├─ cost.spec.ts                      4c (new)
│  │  ├─ family.spec.ts                    Task 24 (new)
│  │  └─ <slug>.spec.ts                    Tasks 5–23
│  └─ fixture/
│     ├─ effects/<slug>.tsx                as the specs
│     └─ scope.tsx                         4a
└─ package.json                            4a: a path for each effect
scripts/
├─ package/server-safe.ts, check-dist.ts   1a; 4a for the names
├─ package/size-budgets.ts                 3d (new); 4a for the nineteen rows
├─ package/check-size.ts                   3d
└─ registry/installed.ts, check.ts, lib.ts 1a
   registry/fixture/src/main.tsx           1b, 1c, 1d, 4a
registry.json                              1a, 1b, 1c, 1d, 4a
apps/docs/src/
├─ content/notes.ts                        3c (new)
├─ content/components.ts                   3c: the effects' entries and shared notes leave it
├─ content/effects/index.ts, <slug>.ts     3c for Aurora and Gradient Text; 4b for the rest
├─ app/docs/getting-started/page.tsx       3c; Task 24
└─ examples/                               4b as stubs; Tasks 5–23
apps/docs/e2e/smoke.spec.ts                Task 24
scripts/media/                             Task 24: the picture of the effects
playwright.config.ts, .github/workflows/ci.yml    2c
README.md, packages/ui/README.md, wiki/           4b; Task 24
.changeset/effects.md                             Task 24
```

---

### Task 1: The shared files

Task 1 has four parts. Each new file is a registry item of its own, added to `registry.json` in the form of the items around it: `name`, `type`, `title`, `description` and one entry in `files`. The registry script finds an item's dependencies from its imports, so nobody lists them.

#### Task 1a: `lib/` files, the `--glow-dark` token, and one rule for every installed file

**Files:**
- Create: `packages/ui/src/lib/glow.ts`, `effect-numbers.ts`, `text-pieces.ts`, each with a `.test.ts`; `packages/ui/src/lib/card-classes.ts`; `scripts/registry/installed.ts`, `installed.test.ts`
- Modify: `packages/ui/src/components/ui/card.tsx`, `card.test.tsx`; `packages/ui/src/styles/tokens.css`, `tokens.test.ts`; `scripts/registry/lib.ts`, `lib.test.ts`, `check.ts`; `scripts/package/server-safe.ts`, `check-dist.ts`; `registry.json`; `docs/superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md`

**Interfaces:**
- Produces, as in the design's §4.3, §4.7 and §4.8:

```ts
// lib/effect-numbers.ts
multiplier(value: number | undefined): number
within(value: number, low: number, high: number, fallback: number): number
safeSeconds(value: number): number
seconds(value: number): string                       // "13.5s"
// lib/glow.ts
cobalt, coral, sun: string
deepen(light: string, percent: number): string
pickColors(colors: readonly string[] | undefined, defaults: readonly string[]): string[]
// lib/text-pieces.ts
type TextChildren = string | number | readonly (string | number)[]
interface Word { text: string; letters: string[] }
interface TextPieces { inline: boolean; parts: (string | Word)[] }
textOf(children: TextChildren | undefined): string
textPieces(text: string): TextPieces
rightToLeft: RegExp
cutInOrder(text: string): { ltr: boolean; pieces: string[] }
// lib/card-classes.ts
cardClasses: string
// tokens.css
--glow-dark: 0 in light mode, 1 in dark
// scripts/package/server-safe.ts
serverSafe: readonly string[]                        // moved here from check-dist.ts
// scripts/registry/installed.ts
installedProblems(files: ReadonlyMap<string, string | undefined>, serverSafe: readonly string[]): string[]
```

- [ ] **Step 1: The failing tests for the numbers.** `effect-numbers.test.ts`, with `it.each` tables:

| Function | Cases |
|---|---|
| `multiplier` | 2 → 2, .5 → .5; 0, -1, `NaN`, `Infinity` and `undefined` → 1 |
| `within` | `within(500, 0, 400, 80)` → 400, `within(-1, 0, 400, 80)` → 0, `within(NaN, 0, 400, 80)` → 80, `within(Infinity, 0, 400, 80)` → 400 |
| `safeSeconds` | .3 → .3; -1, `NaN` and `Infinity` → 0 |
| `seconds` | 20 / 1.5 → `"13.3333s"`, 13.5 → `"13.5s"`, 0 → `"0s"`, `NaN` → `"0s"`, .0000001 → `"0s"` and not `"1e-7s"` |

- [ ] **Step 2: Run it.** `npx vitest run --project ui effect-numbers` fails: "Failed to resolve import ./effect-numbers.js".
- [ ] **Step 3: Write `effect-numbers.ts`** from §4.3. Run again: it passes. Commit: `Add the arithmetic the effects share`.
- [ ] **Step 4: The failing test for the colours,** `glow.test.ts`. `pickColors`: none and an empty array give the defaults; one of three is repeated; four of three lose the last; a `readonly` array compiles. `deepen(cobalt, 90)` is the string of §4.8. With culori and `tokens.css`, read as in `styles/tokens.test.ts`: cobalt at 90% keeps 4.5:1 on `background`, `card` and `muted` in both modes, and so does coral at 70%. The fallbacks in `cobalt`, `coral` and `sun` equal the light mode's `--glow-1` to `--glow-3`.
- [ ] **Step 5: Run it, see the missing module, write `glow.ts`** from §4.8, run it again. Commit: `Add the three lights and how to deepen them for text`.
- [ ] **Step 6: The failing test for cutting text,** `text-pieces.test.ts`. The seven rows of the table in §4.7 are its cases. The words come out as: `state-of-the-art` → `state-`, `of-`, `the-`, `art`; `(really): yes` → `(really):`, a space, `yes`; `10\u00a0km` → one word; `नमस्ते` → one word with one piece; `日本語です` → one word of five pieces, with `inline: true`. Then:
  - 1,000 random strings joined up from their parts are the strings. Use a seeded generator, so that a failure can be repeated: `const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;`. Draw from Latin, accents, Hangul, kana, Arabic, emoji and all five kinds of space.
  - `cutInOrder("Hello عالم")` gives whole words and `ltr: false`; `cutInOrder("Hello")` gives five letters and `ltr: true`.
  - `textOf(["Hello ", 5])` is `"Hello 5"`, `textOf(0)` is `"0"`, `textOf(undefined)` is `""`.
- [ ] **Step 7: Run it, write `text-pieces.ts`** from §4.7, run it again. Commit: `Cut text into words and letters the same way everywhere`.
- [ ] **Step 8: Card's classes.** In `card.test.tsx` add "draws its root with the classes other cards share": `expect(screen.getByTestId("card").className).toBe(cardClasses)`. It fails on the missing module. Move the whole `cn(…)` of Card's root into `lib/card-classes.ts`, **with `holdHiddenInputs` in it**: 0.1.0's Card has it, and a control with a `name` inside a Tilt Card needs it as much. `card.tsx` imports `cardClasses` and no longer imports `holdHiddenInputs`. Card stays a server component, so `card-classes.ts` may import `cn` and `hold-hidden-inputs.ts` only. Commit: `Share the classes of Card's root`.
- [ ] **Step 9: The token.** Failing tests first:
  - `tokens.test.ts`, "says which mode it is in a number": `modes.light["glow-dark"]` is `"0"` and `modes.dark["glow-dark"]` is `"1"`.
  - `lib.test.ts`, beside the test for `--overlay`: with `:root { --glow-dark: 0; } .dark { --glow-dark: 1; }`, the source `"opacity-[calc(0.26_+_0.1_*_var(--glow-dark,0))]"` brings `{ light: { "glow-dark": "0" }, dark: { "glow-dark": "1" } }`.

  Then add `--glow-dark` after `--glow-3` in both blocks **inside `@layer theme`** of `tokens.css` (the `.dark` block below the layer holds `color-scheme` alone, and a test keeps it so) and to the list in its opening comment. Add `glow-dark` to the pattern in `cssVarsFor`: `/var\(--(overlay|popup-shadow|glow-dark)\b/g`. Add a row `glow-dark`, `0`, `1` below `glow-3` in the visual-direction document, with "A number, not a colour: the effects' strengths differ by mode, and read it (effects design, §4.8)." In `check.ts`, add `"--glow-dark"` to the names the theme must set in both blocks (step 5b). Commit: `Add a token that says which mode the theme is in`.
- [ ] **Step 10: One rule for every installed file.** `installed.test.ts` fails first. `files` holds the text of every file the CLI should have written, by its path in the app; `undefined` means that it is not there. The cases:

| Files | Problem |
|---|---|
| a component, a hook and a `lib/` file that import each other | none |
| `src/ui/a.tsx` is `undefined` | `src/ui/a.tsx was not installed` |
| holds `@/registry/` | `src/ui/a.tsx still imports from @/registry/` |
| imports `@/hooks/use-b`, which isn't among the files | `src/ui/a.tsx imports @/hooks/use-b, which was not installed` |
| `src/lib/c.ts` starts with the directive | `src/lib/c.ts must not start with "use client"` |
| a file in `serverSafe` starts with it | the same message |
| any other file in `src/ui` or `src/hooks` lacks it | `src/ui/a.tsx must start with "use client"` |

  Write `installedProblems` with `startsWithUseClient` from `lib.ts`. Then:
  - Move the `serverSafe` list, with its comment, from `check-dist.ts` to `server-safe.ts`, exported. `check-dist.ts` imports it.
  - In `check.ts`, take out the block for `src/ui/aurora.tsx`, which would fail as soon as Aurora stops importing `use-in-view` itself. In its place read every item **except the blocks**: `analytics-dashboard-data.ts` has no directive and lands in another folder, and the checks for the block stay as they are. A file's folder follows from its type: `registry:ui` is `src/ui`, `registry:hook` `src/hooks`, `registry:lib` `src/lib`.
  - The list holds paths in `dist`. `dist/components/ui/alert.js` is `src/ui/alert.tsx` in the app, and `dist/hooks/use-part.js` is `src/hooks/use-part.ts`.
  - The other `expectFile` blocks stay.

  Commit: `Check every copied file by the same rule`.
- [ ] **Step 11: Four registry items** after `chart-utils`: `glow`, `effect-numbers`, `text-pieces`, `card-classes`, all `registry:lib`.
- [ ] **Step 12: Run `npm run verify`.** `git diff` on the built `dist/styles.css` before and after shows only `--glow-dark`: Card looks as it did. Commit: `Ship the effects' shared files in the copy registry`.

#### Task 1b: Attaching, running, frames and the locale

**Files:**
- Create: `packages/ui/src/hooks/use-attach.ts`, `use-running.ts`, `use-frame.ts`, `use-format-locale.ts`, each with a `.test.tsx`
- Modify: `packages/ui/src/components/charts/chart-parts.tsx`, `chart-parts.test.tsx`, `line-chart.tsx`, `bar-chart.tsx`, `donut-chart.tsx`; `registry.json`; `scripts/registry/fixture/src/main.tsx`

**Interfaces:**
- Consumes: `multiplier` (1a); `useInView`, `usePageVisible` (0.1.0).
- Produces (design §4.3 to §4.5):

```ts
useAttach<E extends Element>(ref: RefObject<E | null>, attach: (element: E) => (() => void) | undefined): void
useRunning(ref: RefObject<Element | null>, stopped?: boolean): boolean
useSpeed(speed?: number, paused?: boolean): { rate: number; stopped: boolean }
pausedValue(stopped: boolean, running: boolean): "asked" | "" | undefined
useFrame(callback: (delta: number) => void, running: boolean): void
useFormatLocale(locale: Intl.LocalesArgument | undefined): Intl.LocalesArgument
```

The code of all four is in the design, and passes the lint and the types as written there.

- [ ] **Step 1: `use-attach.test.tsx`, failing.** The probe counts, for each element, how often it was attached and let go:

```tsx
function Probe({ as: As = "p", attach }: { as?: "p" | "h2"; attach: (el: Element) => () => void }) {
  const ref = useRef<HTMLElement>(null);
  useAttach(ref, attach);
  return <As ref={ref as never}>Text</As>;
}

/** Elements that are attached now, in order. */
function recorder() {
  const held: Element[] = [];
  const attach = vi.fn((el: Element) => {
    held.push(el);
    return () => void held.splice(held.indexOf(el), 1);
  });
  return { held, attach };
}
```

  - "holds the element while the component is mounted": one held; after `unmount()`, none.
  - "lets the old element go when render puts another in its place": rerender with `as="h2"`; `held` is the `h2` alone.
  - "holds it once in StrictMode": one in `held`, though `attach` was called twice.
  - "attaches again when attach changes", and "does nothing on a render that changes neither": the call count stays.
- [ ] **Step 2: Run it, see the missing module, write the hook, run it.** Commit: `Follow an element that render replaces`.
- [ ] **Step 3: `use-running.test.tsx`, failing.** Drive it with `triggerIntersection` and the page's visibility.
  - `useRunning`: `false` at mount; `true` on screen; `false` off screen, in a hidden tab, and with `stopped`.
  - `useSpeed`: `(2)` → rate 2, not stopped. From 2 to 0 the rate stays 2 and `stopped` is `true`; then to 3, rate 3. `(0)` from the start → rate 1, stopped. `NaN` and -1 are stopped. `Infinity` → rate 1, not stopped. `(1, true)` is stopped.
  - `pausedValue`: `(true, false)` and `(true, true)` → `"asked"`, `(false, false)` → `""`, `(false, true)` → `undefined`.
- [ ] **Step 4: Write it, run it.** Commit: `Say in one place when an effect moves`.
- [ ] **Step 5: `use-frame.test.tsx`, failing,** with `vi.useFakeTimers()`, which also drives `requestAnimationFrame` and `performance.now()`.
  - "reports the seconds since the last frame": after three frames the callback has had two calls, each about .016.
  - "never reports more than .05 s": frames at 0, 16 and 2016 ms; the last call gets .05. Vitest's fake frames come only at multiples of 16 ms, so this one test drives its own, with `vi.unstubAllGlobals()` in `afterEach`:

```ts
/** Frames at times the test chooses: Vitest's own come every 16 ms and at no other time. */
function handFrames() {
  let next: FrameRequestCallback | undefined;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = undefined;
  });
  return (now: number) => {
    const callback = next;
    next = undefined;
    callback?.(now);
  };
}
```

  - "calls the newest callback, without starting again".
  - "stops when running goes to false, and its first frame after that reports nothing".
  - "is not called again when its callback unmounts the component": `vi.getTimerCount()` is 0.
- [ ] **Step 6: Write it, run it.** Commit: `Add one frame loop for the effects that need script`.
- [ ] **Step 7: The locale.** Move the test "hydrates without a mismatch in another locale" and its `Probe` from `chart-parts.test.tsx` into `use-format-locale.test.tsx`, with `useFormatLocale`. Add "gives the caller's locale at once". Run: the module is missing. Write the hook, take `useChartLocale` and its `subscribeNothing` out of `chart-parts.tsx`, and point the three charts at the hook. Run `npx vitest run --project ui charts use-format-locale`. `git grep useChartLocale -- packages apps scripts` then finds only the fixture. Commit: `Share how the charts choose a locale`.
- [ ] **Step 8: The registry.** Four items, all `registry:hook`, directly after `use-reduced-motion`. In `fixture/src/main.tsx`, `ChartLocale` takes `useFormatLocale` from `@/hooks/use-format-locale`. A `<ChartSwatch swatch="line" index={0} color="var(--chart-1)" />` beside it keeps the import from `@/ui/chart-parts`. Above `App` goes a component `Moving` that calls the other three hooks on a `<Note ref={ref}>`, with its two callbacks at module level, and `App` renders it after `<ChartLocale />`.
- [ ] **Step 9: `npm run registry:check` passes, its lint included.** Commit: `Ship the effects' hooks in the copy registry`.

#### Task 1c: Reveals

**Files:**
- Create: `packages/ui/src/hooks/use-reveal.ts`, `use-reveal.test.tsx`
- Modify: `registry.json` (after `use-page-visible`), `scripts/registry/fixture/src/main.tsx`

**Interfaces:**
- Consumes: `useAttach` (1b); `setAnimations`, `triggerIntersection` (2a).
- Produces (design §4.6): `type RevealState = "auto" | "armed" | "playing" | "done"`, `interface UseRevealOptions { replay?; subject? }`, `useReveal(ref, options?): [state: RevealState, settle: () => void]`.

- [ ] **Step 1: The failing tests.** The probe draws the state, a `settle` button and its text inside an optional link:

```tsx
function Reveal({
  as: As = "span",
  replay,
  subject,
  href,
}: {
  as?: "span" | "div";
  replay?: boolean;
  subject?: string;
  href?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, settle] = useReveal(ref, { replay, subject });
  const text = (
    <As ref={ref as never} data-testid="reveal" data-state={state} onAnimationEnd={settle}>
      Light
    </As>
  );
  return href ? <a href={href}>{text}</a> : text;
}
```

  Call `setAnimations([{ animationName: "any" }])` in `beforeEach`. Without it, every reveal is done at mount.

| Test | Asserts |
|---|---|
| starts as the server sent it | `renderToString` and the first render say `auto` |
| settles by itself when nothing runs any more | `setAnimations([])` before rendering: `done` |
| is held while it hasn't been seen, and plays when it is | report off screen: `armed`; on screen: `playing`; `animationend`: `done` |
| leaves alone what was on screen from the start | report on screen: still `auto` |
| never plays again unasked | after `done`, off and on again: `done`; the observer is gone |
| plays again each time with `replay` | off, on, end, off, on: `armed`, `playing`, `done`, `armed`, `playing` |
| still plays when `replay` is turned off while it is held | `armed`, rerender without `replay`, on screen: `playing` |
| starts again with a new `subject` | from `done`: `auto`. From `armed`: still `armed` |
| keyboard focus on the link that holds it finishes it | stub `matches` for `:focus-visible` as `true`; `focusin` on the link: `done` from `armed` and from `playing` |
| a mouse click doesn't | the stub says `false`: the state stays |
| focus from nowhere is no error | dispatch `focusin` on `document` and on `window`: the state stays |
| shows everything where there is no `IntersectionObserver` | `vi.stubGlobal("IntersectionObserver", undefined)`: never `armed` |
| survives StrictMode | in StrictMode, off then on: `armed`, `playing` |
| follows another element | rerender the probe with `as="div"`: a report on the new element arms it |

  jsdom answers `:focus-visible` with `true` for anything that script focuses, so the stub decides: `vi.spyOn(link, "matches").mockImplementation((s) => (s === ":focus-visible" ? visible : Element.prototype.matches.call(link, s)))`.
- [ ] **Step 2: Run them.** The module is missing.
- [ ] **Step 3: Write the hook** from §4.6. In `onFocus` the listener sits on the document and asks `element.closest(control)`, never the event's target, so an event from the document or the window can't break it. Run again: all pass. Commit: `Play a reveal when it is first seen, and never hide it without script`.
- [ ] **Step 4: The registry item and the fixture.** A component `Revealed` in `main.tsx`, placed after `Moving`. `npm run registry:check` passes. Commit: `Ship useReveal in the copy registry`.

#### Task 1d: Following the pointer

**Files:**
- Create: `packages/ui/src/hooks/use-pointer-follow.ts`, `use-pointer-follow.test.tsx`
- Modify: `registry.json` (after `use-part`), `scripts/registry/fixture/src/main.tsx`

**Interfaces:**
- Consumes: `useAttach` (1b), `useReducedMotion` (0.1.0).
- Produces (design §4.9): `PointerFrame`, `PointerRivals`, `PointerFollowOptions`, `usePointerFollow(ref: RefObject<HTMLElement | null>, apply: (frame: PointerFrame) => void, options?: PointerFollowOptions): void`.

- [ ] **Step 1: The failing tests.** Frames are driven by hand:

```tsx
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(100, 100, 200, 100),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Runs frames until the hook asks for no more, and says how many there were. */
function settle(): number {
  let frames = 0;
  while (vi.getTimerCount() > 0 && frames < 300) {
    vi.advanceTimersByTime(16);
    frames++;
  }
  return frames;
}

/** A mouse move that starts at `target` and bubbles, as the browser sends it. */
const move = (target: EventTarget, clientX: number, clientY: number, pointerType = "mouse") =>
  target.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }));
```

  `last(apply)` is the last frame `apply` was given. Vitest's fake frames come only at multiples of 16 ms, so the test with steps of 7 ms copies `handFrames` from 1b's step 5, with `vi.unstubAllGlobals()` in `afterEach`.

| Test | Asserts |
|---|---|
| asks for nothing at rest | no timer after mount; `data-following` is there |
| starts from a move alone, with no `pointerenter` before it | after one frame `x` is 50 and `y` 25 for a move to (150, 125): it doesn't fly in |
| settles on the pointer and stops | after `settle()`: `presence` 1, position exact, under 60 frames, no timer left |
| moves the same in steps of 16 and of 7 ms | with `handFrames`, call the frames in steps of 16 and then of 7 ms, each inside `act`: the positions .2 s after a move differ by less than 1 px |
| lets go when the pointer leaves the box | a move on `window` outside: `presence` 0 after `settle()`, and no listener for moves left on `window` |
| lets go when the pointer leaves the window | `pointerout` on `document` with a null `relatedTarget` |
| keeps following over something inside that sticks out | a move outside the box whose target is a child |
| lets go when the page scrolls it away | the box now answers with `top: 900`; `scroll` on `window`: `presence` 0 |
| answers within `reach`, and not beyond | `reach: 32`: a move 30 px away starts it, one 40 px away doesn't |
| ignores touch | `pointerType: "touch"`: no frame |
| only the nearest of its rivals follows | two probes, boxes 40 px apart, one shared `Map`: a move between them lights the nearer; at the middle the one that has it keeps it |
| `"hold"` leaves it where it is, `"release"` lets go | through `answer` |
| `direct` has no lag | one frame after a second move the position is exact |
| goes to what has the focus | `focus: true`, `matches(":focus-visible")` stubbed, `offsetLeft`, `offsetTop`, `offsetWidth` and `offsetHeight` stubbed: the target is the middle of the button |
| finds focus from before it was attached | the button is focused before the probe mounts |
| goes back to the focus when the pointer leaves | `presence` stays 1 |
| does nothing under reduced motion | `setReducedMotion(true)`: no `data-following`, no frame. Turned on while it follows: `apply` is called once with `presence: 0` |
| leaves nothing | after `unmount()`: no timer, and `presence: 0` was the last frame |
| uses a changed `apply` on the next frame, without attaching again | |

- [ ] **Step 2: Run them.** The module is missing.
- [ ] **Step 3: Write the hook** from §4.9, the spring's `step` included. It starts:

```ts
"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { useAttach } from "./use-attach.js";
import { useReducedMotion } from "./use-reduced-motion.js";
```

  Run again: all pass. Commit: `Follow the pointer with a spring, and rest when it is gone`.
- [ ] **Step 4: The registry item and the fixture.** A component `Followed` in `main.tsx`, placed before `ChartLocale`. `npm run registry:check` passes. Commit: `Ship usePointerFollow in the copy registry`.
- [ ] **Step 5: React 18, once for the whole of Task 1.** As CI does it: `npm install --no-save --legacy-peer-deps react@18.3.1 react-dom@18.3.1 @types/react@18.3 @types/react-dom@18.3`, `npx tsc -p packages/ui/tsconfig.build.json --noEmit`, `npx vitest run --project ui`, then `npm ci` to restore. Both pass.

---

### Task 2: The test harness and the browser projects

#### Task 2a: What jsdom lacks

**Files:**
- Create: `packages/ui/test/animation-event.ts`, `packages/ui/test/harness.test.tsx`
- Modify: `packages/ui/test/observers.ts`, `packages/ui/test/setup.ts`, `vitest.config.ts`

**Interfaces:**
- Produces, in `test/observers.ts` (design §9.2):

```ts
setAnimations(list: ReadonlyArray<Partial<CSSAnimation>>): void
installAnimationMocks(): void
resetAnimationMocks(): void
class MockResizeObserver                              // now exported, and records what it watches
triggerResize(el: Element, width?: number, height?: number): void
interface MockAnimation extends Partial<Animation> { target; keyframes; options; play; pause; cancel }
recordAnimate(): MockAnimation[]
countCanvasCalls(): Map<string, number>
```

- [ ] **Step 1: The failing tests,** `packages/ui/test/harness.test.tsx`. Add `"test/**/*.test.{ts,tsx}"` to the `include` of the `ui` project, so that they run.
  - "reaches an onAnimationEnd, with the animation's name": `fireEvent.animationEnd(el, { animationName: "glowyx-test" })` calls React's handler with that name.
  - "answers getAnimations with what the test sets, and with none after it", in two tests, the second of which finds an empty list.
  - "tells a ResizeObserver about a new size": an observer that watches `el` gets `contentRect.width` 320 from `triggerResize(el, 320, 40)`; one that watches something else hears nothing.
  - "records what is animated by script": after `recordAnimate()`, `el.animate([{ opacity: 0 }], 200)` is in the list with its target, keyframes and options. In the next test, `"animate" in Element.prototype` is `false`.
  - "counts what is drawn on a canvas": after `countCanvasCalls()`, two `fillRect` calls count as 2, `createRadialGradient(…).addColorStop(0, "red")` throws nothing, and `fillStyle` can be set and read.
- [ ] **Step 2: Run it.** `npx vitest run --project ui harness` fails: the names aren't exported.
- [ ] **Step 3: `animation-event.ts`** from §9.2, first in `setupFiles`: `["./test/animation-event.ts", "./test/setup.ts"]`. Vitest runs them in that order. It must import nothing: `setup.ts` imports React by way of Testing Library, and React looks for `AnimationEvent` only once.
- [ ] **Step 4: `observers.ts`** from §9.2. The private `MockResizeObserver` goes. `installObserverMocks` calls `installAnimationMocks`, and `resetObserverMocks` calls `resetAnimationMocks` and clears `MockResizeObserver.instances`. Take the `getAnimations` line and its comment out of `setup.ts`. The two that the design leaves open:

```ts
export function recordAnimate(): MockAnimation[] {
  const made: MockAnimation[] = [];
  Element.prototype.animate = function (this: Element, keyframes, options) {
    const animation: MockAnimation = {
      target: this,
      keyframes,
      options,
      play: vi.fn(),
      pause: vi.fn(),
      cancel: vi.fn(),
    };
    made.push(animation);
    return animation as unknown as Animation;
  };
  return made;
}

const { getContext } = HTMLCanvasElement.prototype;

export function countCanvasCalls(): Map<string, number> {
  const calls = new Map<string, number>();
  const context = new Proxy({} as Record<string | symbol, unknown>, {
    // What a test or an effect sets, such as fillStyle, is read back. Everything else is a method.
    get: (held, name) =>
      name in held
        ? held[name]
        : () => {
            calls.set(String(name), (calls.get(String(name)) ?? 0) + 1);
            return { addColorStop() {} };
          },
  });
  HTMLCanvasElement.prototype.getContext = (() => context) as unknown as typeof getContext;
  return calls;
}
```

  `resetAnimationMocks` also takes both off again: `Reflect.deleteProperty(Element.prototype, "animate")`, because jsdom has none, and `HTMLCanvasElement.prototype.getContext = getContext`.
- [ ] **Step 5: Run the whole `ui` project:** `npx vitest run --project ui`. Every test that passed before still passes: Base UI's popups close when `getAnimations()` answers with none, which is the default. Commit: `Let unit tests play animations, sizes and canvases`.

#### Task 2b: The contract every effect keeps

**Files:**
- Create: `packages/ui/test/effect-contract.tsx`, `packages/ui/test/effect-contract.test.tsx`

**Interfaces:**
- Consumes: 2a.
- Produces: `interface EffectContract { slug; render; continuous?; decorative? }`, `testEffectContract(contract: EffectContract): void`, `readCss(css: string): { selectors: string[]; keyframes: string[] }`.

What it checks is the design's §8.2. Five things a builder would get wrong are settled in the code below:
- **`@media` and `@keyframes` nest,** and a comma inside `:is(…)` or `:has(…)` separates nothing. So `readCss` counts braces and brackets.
- **React adds listeners of its own** to the document with its first root, and keeps them. So the check for leftovers mounts and unmounts once before it counts.
- **Not every continuous effect has a `speed`.** Gradient Text, Shimmer Text and Rotating Text count in seconds, and are named in a set.
- **Fake timers fake frames too,** so `vi.getTimerCount()` counts both.
- **jsdom calls `setImmediate` whenever a `<style>` is added,** which React 18 does with every effect. So the contract fakes a list of timers without it, or that call would count as one the effect left behind.

- [ ] **Step 1: The failing test,** `effect-contract.test.tsx`:

```tsx
describe("readCss", () => {
  it("finds the selectors and keyframes in nested rules", () => {
    const css =
      "@media (hover:hover){[data-a]:not([b],[c]) i,[data-d]:has(:is(a,b)){color:red;top:0}" +
      "@keyframes k{from{top:0}50%,to{top:1px}}}[data-e]{left:0}";
    expect(readCss(css)).toEqual({
      selectors: ["[data-a]:not([b],[c]) i", "[data-d]:has(:is(a,b))", "[data-e]"],
      keyframes: ["k"],
    });
  });
});

// The smallest effect that keeps every rule: if the contract is wrong, this fails with it.
const Lamp = forwardRef<HTMLElement, Record<string, unknown>>(function Lamp(
  { render, className, speed, paused, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const visible = usePageVisible();
  const stopped = paused === true || !(Number(speed ?? 1) > 0);
  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-lamp": "",
    "data-paused": stopped ? "asked" : inView && visible ? undefined : "",
    className: cn("glowyx", className as string),
    children: <style>{"[data-glowyx-lamp]{animation:glowyx-lamp-on 1s}@keyframes glowyx-lamp-on{from{opacity:0}}"}</style>,
  };
  return useRender({
    defaultTagName: "div",
    render: render as ReactElement,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});

testEffectContract({
  slug: "lamp",
  render: (props) => <Lamp {...props} />,
  continuous: true,
  decorative: true,
});
```

- [ ] **Step 2: Run it.** `npx vitest run --project ui effect-contract` fails on the missing module.
- [ ] **Step 3: Write the contract:**

```tsx
import { act, fireEvent, render as mount } from "@testing-library/react";
import { createRef, type ReactElement, type Ref, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "./a11y.js";
import { MockIntersectionObserver, MockResizeObserver, triggerIntersection } from "./observers.js";

export interface EffectContract {
  /** The slug, such as "border-beam". */
  slug: string;
  /** Renders the effect with the given props on its root. */
  render: (props: Record<string, unknown>) => ReactElement;
  /**
   * It keeps moving by itself: adds the checks of `data-paused`. `"after-first"` is for Typewriter
   * with several texts, whose first one a reveal plays. Default `false`.
   */
  continuous?: boolean | "after-first" | undefined;
  /** It is decoration: adds the checks of `aria-hidden` and of children. Default `false`. */
  decorative?: boolean | undefined;
}

/** The continuous effects that are timed in seconds and have no `speed`. */
const withoutSpeed = new Set(["gradient-text", "shimmer-text", "rotating-text"]);

/** The parts of a selector list. A comma inside `:is(…)` or `:has(…)` separates nothing. */
function selectorsOf(list: string): string[] {
  const parts = [""];
  let depth = 0;
  for (const char of list) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim());
}

/** Every selector and every keyframe name of an effect's CSS, whatever @media they are in. */
export function readCss(css: string): { selectors: string[]; keyframes: string[] } {
  const selectors: string[] = [];
  const keyframes: string[] = [];
  const open: string[] = [];
  let text = "";
  for (const char of css) {
    if (char === "{") {
      const head = text.trim();
      if (head.startsWith("@keyframes")) keyframes.push(head.slice("@keyframes".length).trim());
      // Inside @keyframes, "from" and "50%" are no selectors.
      else if (!head.startsWith("@") && !open.some((rule) => rule.startsWith("@keyframes"))) {
        selectors.push(...selectorsOf(head));
      }
      open.push(head);
      text = "";
    } else if (char === "}") {
      open.pop();
      text = "";
    } else if (char === ";") text = "";
    else text += char;
  }
  return { selectors, keyframes };
}

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

/** Which listeners on `window` and `document` were added since this call and not taken off again. */
function countListeners(): () => string[] {
  const held: { target: string; type: string; listener: unknown; capture: boolean }[] = [];
  const captures = (options: unknown) =>
    typeof options === "object" && options !== null
      ? Boolean((options as AddEventListenerOptions).capture)
      : Boolean(options);
  for (const [name, target] of [
    ["window", window],
    ["document", document],
  ] as const) {
    const find = (type: string, listener: unknown, options: unknown) =>
      held.findIndex(
        (one) =>
          one.target === name &&
          one.type === type &&
          one.listener === listener &&
          one.capture === captures(options),
      );
    const { addEventListener, removeEventListener } = target;
    vi.spyOn(target, "addEventListener").mockImplementation(
      (...args: Parameters<typeof addEventListener>) => {
        const [type, listener, options] = args;
        if (listener && find(type, listener, options) < 0) {
          held.push({ target: name, type, listener, capture: captures(options) });
        }
        addEventListener.apply(target, args);
      },
    );
    vi.spyOn(target, "removeEventListener").mockImplementation(
      (...args: Parameters<typeof removeEventListener>) => {
        const at = find(args[0], args[1], args[2]);
        if (at >= 0) held.splice(at, 1);
        removeEventListener.apply(target, args);
      },
    );
  }
  return () => held.map(({ target, type }) => `${target}: ${type}`);
}

/**
 * The rules every effect keeps, as unit tests. Give `render` children without classes: a class of
 * the caller's own is not for the effect to mark.
 */
export function testEffectContract({
  slug,
  render,
  continuous = false,
  decorative = false,
}: EffectContract): void {
  const mark = `data-glowyx-${slug}`;
  const rootIn = (container: ParentNode): HTMLElement => {
    const root = container.querySelector<HTMLElement>(`[${mark}]`);
    if (!root) throw new Error(`No element with ${mark}`);
    return root;
  };
  const show = (props: Record<string, unknown> = {}) => {
    const { container, ...rest } = mount(render(props));
    return { container, root: () => rootIn(container), ...rest };
  };
  const sent = (props: Record<string, unknown> = {}) => renderToString(render(props));
  /** `data-paused` in the server's HTML: undefined where the root has none. */
  const sentPaused = (props: Record<string, unknown> = {}) => {
    const box = document.createElement("div");
    box.innerHTML = sent(props);
    return rootIn(box).getAttribute("data-paused");
  };

  describe(`what every effect does (${slug})`, () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
      Reflect.deleteProperty(document, "visibilityState");
    });

    it("puts the caller's className last, and passes style, id, handlers and ref to the root", () => {
      const ref = createRef<HTMLElement>();
      const onClick = vi.fn();
      const { root } = show({
        ref: ref as Ref<HTMLElement>,
        id: "mine",
        className: "caller",
        style: { color: "red" },
        onClick,
      });
      expect(root()).toBe(ref.current);
      expect(root()).toHaveAttribute("id", "mine");
      expect([...root().classList].at(-1)).toBe("caller");
      expect(root().style.color).toBe("red");
      fireEvent.click(root());
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("marks its root and every element inside with a class as ours", () => {
      const { root } = show();
      const drawn = [root(), ...root().querySelectorAll("[class]")];
      const unmarked = drawn.filter(
        (el) => !el.hasAttribute("data-slot") && el.classList[0] !== "glowyx",
      );
      expect(unmarked.map((el) => el.outerHTML)).toEqual([]);
      if (root().hasAttribute("data-slot")) expect(root()).not.toHaveClass("glowyx");
    });

    it("keeps its attributes on another element, and lets go of the first", () => {
      const { root, rerender } = show();
      const first = root();
      const names = first.getAttributeNames();
      const watching = (el: Element) => [
        [...MockIntersectionObserver.instances].filter((o) => o.elements.has(el)).length,
        [...MockResizeObserver.instances].filter((o) => o.elements.has(el)).length,
      ];
      const before = watching(first);
      rerender(render({ render: <section /> }));
      expect(root().tagName).toBe("SECTION");
      expect(root().getAttributeNames()).toEqual(expect.arrayContaining(names));
      expect(watching(root())).toEqual(before);
      expect(watching(first)).toEqual([0, 0]);
    });

    it("brings CSS that React 18 can send, and that touches nothing but this effect", () => {
      const css = [...sent().matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
        .map((m) => m[1])
        .join("");
      // React 18 escapes these in a <style>, and the browser drops the rule.
      expect(css).not.toMatch(/[&<>"']/);
      const { selectors, keyframes } = readCss(css);
      expect(
        selectors.filter((s) => !s.startsWith(`[${mark}]`) && !s.startsWith(`[data-${slug}-`)),
      ).toEqual([]);
      expect(keyframes.filter((name) => !name.startsWith(`glowyx-${slug}-`))).toEqual([]);
    });

    it("renders the same on the server each time", () => {
      expect(sent()).toContain(mark);
      expect(sent()).toBe(sent());
    });

    it("hydrates in StrictMode without a word in the console", async () => {
      const app = <StrictMode>{render({})}</StrictMode>;
      const container = document.createElement("div");
      container.innerHTML = renderToString(app);
      document.body.append(container);
      const said = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
      const onRecoverableError = vi.fn();
      const root = await act(async () => hydrateRoot(container, app, { onRecoverableError }));
      expect(said.flatMap((spy) => spy.mock.calls)).toEqual([]);
      expect(onRecoverableError).not.toHaveBeenCalled();
      await act(async () => root.unmount());
      container.remove();
    });

    it("leaves nothing behind when it goes", () => {
      // React puts listeners of its own on the document with the first root, and keeps them.
      show().unmount();
      const listeners = countListeners();
      // Not setImmediate: jsdom itself uses it whenever a <style> is added.
      vi.useFakeTimers({
        toFake: [
          "setTimeout",
          "clearTimeout",
          "setInterval",
          "clearInterval",
          "requestAnimationFrame",
          "cancelAnimationFrame",
          "performance",
        ],
      });
      const { root, unmount } = show();
      act(() => triggerIntersection(root(), true));
      fireEvent.pointerEnter(root(), { pointerType: "mouse", clientX: 5, clientY: 5 });
      fireEvent.pointerMove(root(), { pointerType: "mouse", clientX: 6, clientY: 6 });
      fireEvent.click(root(), { clientX: 5, clientY: 5 });
      unmount();
      expect(listeners()).toEqual([]);
      expect(vi.getTimerCount(), "timers and frames").toBe(0);
      expect([MockIntersectionObserver.instances.size, MockResizeObserver.instances.size]).toEqual([
        0, 0,
      ]);
    });

    it("has no accessibility violations", async () => {
      await expectNoA11yViolations(show().container);
    });

    if (continuous) {
      it("waits on the server, and says when it was asked to stop", () => {
        expect(sentPaused()).toBe(continuous === "after-first" ? null : "");
        expect(sentPaused({ paused: true })).toBe("asked");
      });

      it("stays asked while paused is set, on screen and off", () => {
        const { root } = show({ paused: true });
        expect(root()).toHaveAttribute("data-paused", "asked");
        act(() => triggerIntersection(root(), true));
        expect(root()).toHaveAttribute("data-paused", "asked");
      });
    }

    if (continuous === true) {
      it("runs only on screen and in a visible tab", () => {
        const { root } = show();
        expect(root()).toHaveAttribute("data-paused", "");
        act(() => triggerIntersection(root(), true));
        expect(root()).not.toHaveAttribute("data-paused");
        act(() => setVisibility("hidden"));
        expect(root()).toHaveAttribute("data-paused", "");
        act(() => setVisibility("visible"));
        expect(root()).not.toHaveAttribute("data-paused");
        act(() => triggerIntersection(root(), false));
        expect(root()).toHaveAttribute("data-paused", "");
      });
    }

    if (continuous && !withoutSpeed.has(slug)) {
      it.each([0, -1, Number.NaN])("holds still at speed %s", (speed) => {
        expect(sentPaused({ speed })).toBe("asked");
      });

      it("takes an endless speed for 1", () => {
        expect(sent({ speed: Number.POSITIVE_INFINITY })).toBe(sent({ speed: 1 }));
      });
    }

    if (decorative) {
      it("stays hidden from assistive tech, and takes no children", () => {
        const { root } = show({ "aria-hidden": "false", children: <i data-stray="" /> });
        expect(root()).toHaveAttribute("aria-hidden", "true");
        expect(root().querySelector("[data-stray]")).toBeNull();
      });
    }
  });
}
```

- [ ] **Step 4: Run it.** All pass. Then see it fail: take `"glowyx"` out of the lamp's `className`, rename its keyframe, and leave out `[forwardedRef, ref]`, one at a time. Each names its own rule. Put them back. Commit: `Hold every effect to one set of rules`.
- [ ] **Step 5: See it judge 0.1.0's effects.** In a test file you don't keep, call it for Aurora and for Gradient Text with `continuous: true`. For Gradient Text exactly two tests fail: "waits on the server, and says when it was asked to stop" and "stays asked while paused is set, on screen and off", because 0.1.0 writes `data-paused=""` for both. Aurora fails the same two, the three on speeds that hold it still, and the one on an endless speed. Any other failure is a fault in the contract. Delete the file: Task 3 adds the calls.

#### Task 2c: Real browsers

**Files:**
- Create: `packages/ui/e2e/effects/page.ts`
- Move: `packages/ui/e2e/effects.spec.ts` to `packages/ui/e2e/effects/aurora.spec.ts`, `gradient-text.spec.ts` and `use-in-view.spec.ts`; its scenes in `packages/ui/e2e/fixture/effects.tsx` to `packages/ui/e2e/fixture/effects/aurora.tsx`, `gradient-text.tsx` and `use-in-view.tsx`
- Modify: `playwright.config.ts`, `.github/workflows/ci.yml`, `CONTRIBUTING.md`, `wiki/Architecture.md`

**Interfaces:**
- Produces, in `e2e/effects/page.ts` (design §8.3; the last is an addition):

```ts
effectPage(slug: string): {
  open(page: Page, scene: string, options?: {
    hydrate?: "now" | "never" | number; host?: "none" | "reset"; dark?: boolean; dir?: "ltr" | "rtl";
  }): Promise<Locator>;
}
expectPausedStill(page: Page, root: Locator, setPaused: () => Promise<void>, settle?: number): Promise<void>
contrastNextToText(page: Page, texts: Locator, moments: readonly number[]): Promise<number[]>   // moments in seconds
worstContrast(page: Page, element: Locator, colour: string, moments: readonly number[]): Promise<number>
testEffectPage(slug: string, open, checks: { scene: string; continuous?: boolean; settle?: number }): void
```

- **A scene** is an exported component without props in `fixture/effects/<slug>.tsx`, opened by its name: `open(page, "Hero")`. The fixture doesn't render itself, unlike the others in `fixture/`. `open` gives the first `[data-glowyx-<slug>]` in the page.
- **`testEffectPage`** is the part of §8.3 that is the same for every effect: nothing runs under reduced motion, an app's reset changes nothing, 320 px, print, `paused` and scrolled away. Every spec calls it once. That nothing is hidden after two seconds without script stays with each effect's spec, because a light at rest is meant to be invisible.

Settled in the code below, each for a reason that shows only in a browser:
- The page has a real address, which the test answers itself. With `setContent` there is no first paint to measure, and an init script doesn't run.
- React's development build, in StrictMode: the production build says nothing about an attribute that differs between server and browser.
- Every error and warning in the console fails the test it came in.
- `box-sizing` is compared only on pieces with padding or a border: on the others an app's reset changes the value and nothing you can see.

- [ ] **Step 1: Three projects.** In `playwright.config.ts`, `package` gets `testIgnore: "**/effects/**"`, and after it:

```ts
/** The effects, in every engine: a clean run in one says little about the others. */
const effects = (engine: string, device: string) => ({
  name: `effects-${engine}`,
  testDir: "packages/ui/e2e/effects",
  use: { ...devices[device] },
});
// projects: [docs, package, effects("chromium", "Desktop Chrome"), effects("firefox", "Desktop Firefox"), effects("webkit", "Desktop Safari")]
```

  `ci.yml` installs `chromium firefox webkit`. `CONTRIBUTING.md` says `npx playwright install chromium firefox webkit`, and the tests row in `wiki/Architecture.md` ends "Playwright for the docs site and the prebuilt stylesheet, and for the effects in Chromium, Firefox and WebKit". Commit: `Run the effects' browser tests in three engines`.
- [ ] **Step 2: Move the existing tests,** with `git mv` and unchanged expectations, onto `effectPage`. The scenes: `Hero`, `Still`, `Paced` and `Rounded` for Aurora; `Headline`, `Slanted` and `Solid` for Gradient Text; `LateSection` for `use-in-view`. They keep their `data-testid`s. The buttons become "Pause motion" and "Resume motion", also in the line that looks one up by its text. A test's own style goes in with `page.addStyleTag`, because `open` takes none. The helper `picture` goes along to both specs that need it. The helper `leastContrast` and the two tests "muted text keeps 4.5:1 over Aurora as its layers meet" move to `aurora.spec.ts` unchanged, with their viewport and the style that makes the hero 900 px high. Task 3a puts them onto `worstContrast` and deletes `leastContrast`. Before `effects.spec.ts` goes, count its tests: as many must be in the three new files. Run `npx playwright test --project effects-chromium`: it fails, because `./page.js` isn't there.
- [ ] **Step 3: Write `page.ts`:**

```ts
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { build, type Rolldown } from "vite";

const here = import.meta.dirname;
const fixtures = join(here, "..", "fixture", "effects");

/** An app's ordinary reset, in no layer. The body keeps no margin with either host, so that both give a scene the same room. */
const reset =
  "*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}ul,ol{list-style:none}" +
  "a{color:inherit;text-decoration:inherit}button,input{font:inherit;color:inherit}" +
  "img,svg{display:block}";

interface Built {
  /** Renders a scene in Node, as a server does. */
  html: (scene: string) => string;
  /** What the page runs to take the scene over. */
  script: string;
}

/** One module that imports a fixture's scenes, bundled whole, React's development build included. */
async function bundle(slug: string, code: string, server: boolean): Promise<string> {
  const entry = "\0entry";
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: fixtures,
    define: { "process.env.NODE_ENV": JSON.stringify("development") },
    oxc: { jsx: { runtime: "automatic" } },
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === entry ? id : undefined),
        load: (id) =>
          id === entry
            ? `import * as scenes from ${JSON.stringify(join(fixtures, `${slug}.tsx`))};\n${code}`
            : undefined,
      },
    ],
    ssr: { noExternal: true },
    build: {
      write: false,
      minify: false,
      ssr: server,
      rolldownOptions: {
        input: entry,
        output: { format: server ? "cjs" : "iife", codeSplitting: false },
        checks: { moduleLevelDirective: false },
      },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  return output?.output[0].code ?? "";
}

async function buildScenes(slug: string): Promise<Built> {
  const server = await bundle(
    slug,
    `import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
export const html = (name) => renderToString(createElement(StrictMode, null, createElement(scenes[name])));`,
    true,
  );
  const module = { exports: {} as Pick<Built, "html"> };
  new Function("module", "exports", "require", server)(
    module,
    module.exports,
    createRequire(import.meta.url),
  );
  const script = await bundle(
    slug,
    `import { createElement, StrictMode, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
const root = document.getElementById("root");
function Hydrated() {
  useEffect(() => { document.documentElement.dataset.hydrated = ""; }, []);
  return createElement(scenes[root.dataset.scene]);
}
hydrateRoot(root, createElement(StrictMode, null, createElement(Hydrated)));`,
    false,
  );
  return { html: module.exports.html, script };
}

export interface OpenOptions {
  /** When React takes over the server's HTML: at once, never, or so many ms after load. Default `"now"`. */
  hydrate?: "now" | "never" | number;
  /** `"none"`: no base styles. `"reset"`: an ordinary unlayered reset. Default `"none"`. */
  host?: "none" | "reset";
  dark?: boolean;
  dir?: "ltr" | "rtl";
}

export interface PageChecks {
  /** The scene to look at. For a continuous effect it has a button named "Pause motion". */
  scene: string;
  /** Adds the checks of `paused` and of an effect that is scrolled away. Default `false`. */
  continuous?: boolean;
  /** How long `paused` may take to bring it to rest, in ms. Default `100`. */
  settle?: number;
}

/**
 * fixture/effects/<slug>.tsx, whose exported components are its scenes: rendered to HTML in Node, and
 * hydrated in the page from the built package, with styles.css and no Tailwind. Call this once at the
 * top of a spec file. It also fails every test of that file that leaves an error or a warning in the
 * console, a hydration mismatch included.
 */
export function effectPage(slug: string) {
  let built: Built;
  let styles = "";
  const errors: string[] = [];
  test.beforeAll(async () => {
    styles = readFileSync(join(here, "..", "..", "dist", "styles.css"), "utf8");
    built = await buildScenes(slug);
  });
  test.beforeEach(({ page }) => {
    errors.length = 0;
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
    });
  });
  test.afterEach(() => {
    expect(errors, "errors and warnings in the console").toEqual([]);
  });

  return {
    /**
     * Opens one scene, and gives the first element in it with `data-glowyx-<slug>`. With a number for
     * `hydrate` it doesn't wait: `html[data-hydrated]` says when React has taken over.
     */
    async open(
      page: Page,
      scene: string,
      { hydrate = "now", host = "none", dark = false, dir = "ltr" }: OpenOptions = {},
    ): Promise<Locator> {
      // A real address, so that the page has a first paint of its own and init scripts run.
      const url = `http://127.0.0.1:4320/effects-fixture/${slug}/${scene}`;
      const load =
        hydrate === "never"
          ? ""
          : hydrate === "now"
            ? `<script src="${url}.js"></script>`
            : `<script>setTimeout(()=>{const s=document.createElement("script");s.src="${url}.js";document.body.append(s)},${hydrate})</script>`;
      await page.route(`${url}.js`, (route) =>
        route.fulfill({ contentType: "text/javascript", body: built.script }),
      );
      await page.route(url, (route) =>
        route.fulfill({
          contentType: "text/html",
          body:
            `<!doctype html><html lang="en" dir="${dir}" class="${dark ? "dark" : ""}"><head>` +
            `<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${scene}</title><link rel="icon" href="data:,">` +
            `<style>${styles}</style><style>body{margin:0;background:var(--background);` +
            `color:var(--foreground);font-family:Georgia,serif}${host === "reset" ? reset : ""}</style></head>` +
            `<body><div id="root" data-scene="${scene}">${built.html(scene)}</div>${load}</body></html>`,
        }),
      );
      await page.goto(url, { waitUntil: "domcontentloaded" });
      if (hydrate === "now") {
        await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
      }
      return page.locator(`[data-glowyx-${slug}]`).first();
    },
  };
}

const running = (root: Locator) =>
  root.evaluate(
    (el) =>
      el.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running")
        .length,
  );

/** Sets `paused`, waits, and expects no running animation under the root; then resizes the page and looks again. */
export async function expectPausedStill(
  page: Page,
  root: Locator,
  setPaused: () => Promise<void>,
  settle = 100,
): Promise<void> {
  await setPaused();
  await page.waitForTimeout(settle);
  expect(await running(root), "running after paused").toBe(0);
  const size = page.viewportSize() ?? { width: 1280, height: 720 };
  await page.setViewportSize({ width: Math.round(size.width * 0.7), height: size.height });
  await page.waitForTimeout(settle);
  expect(await running(root), "running after a resize while paused").toBe(0);
  await page.setViewportSize(size);
}

/** Puts every animation in the page at `seconds` of its own clock, and stops it there. */
async function freeze(page: Page, seconds: number): Promise<void> {
  await page.evaluate(async (at) => {
    const all = document.getAnimations();
    for (const animation of all) {
      animation.pause();
      animation.currentTime = at * 1000;
    }
    await Promise.all(all.map((animation) => animation.ready));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, seconds);
}

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The lowest contrast between `colour` and any pixel of `areas`, in CSS pixels of the viewport. */
async function lowest(page: Page, colour: string, areas: Area[]): Promise<number> {
  const png = (await page.screenshot({ scale: "css", animations: "allow" })).toString("base64");
  return page.evaluate(
    async ({ png, colour, areas }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      const light = (data: Uint8ClampedArray, i: number) => {
        const [r = 0, g = 0, b = 0] = [0, 1, 2].map((c) => {
          const v = (data[i + c] ?? 0) / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      const ink = light(context.getImageData(0, 0, 1, 1).data, 0);
      context.drawImage(image, 0, 0);
      let worst = Number.POSITIVE_INFINITY;
      for (const { x, y, width, height } of areas) {
        const left = Math.max(0, Math.floor(x));
        const top = Math.max(0, Math.floor(y));
        const right = Math.min(image.width, Math.ceil(x + width));
        const bottom = Math.min(image.height, Math.ceil(y + height));
        if (right <= left || bottom <= top) throw new Error("An area is outside the viewport");
        const { data } = context.getImageData(left, top, right - left, bottom - top);
        for (let i = 0; i < data.length; i += 4) {
          const here = light(data, i);
          const ratio = (Math.max(here, ink) + 0.05) / (Math.min(here, ink) + 0.05);
          if (ratio < worst) worst = ratio;
        }
      }
      return worst;
    },
    { png, colour, areas },
  );
}

const hidden =
  "*{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important;text-decoration-color:transparent!important}";

/**
 * The worst contrast of each text over the pixels next to its letters, its own words hidden, at each of
 * the given seconds of every animation's clock. What script draws keeps its own time: hold that with
 * `page.clock`.
 */
export async function contrastNextToText(
  page: Page,
  texts: Locator,
  moments: readonly number[],
): Promise<number[]> {
  await texts.first().scrollIntoViewIfNeeded();
  const read = await texts.evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return {
        colour: getComputedStyle(el).color,
        areas: [...range.getClientRects()]
          .filter((box) => box.width > 0 && box.height > 0)
          .map((box) => ({
            x: box.x - 2,
            y: box.y - 2,
            width: box.width + 4,
            height: box.height + 4,
          })),
      };
    }),
  );
  const style = await page.addStyleTag({ content: hidden });
  const worst = read.map(() => Number.POSITIVE_INFINITY);
  for (const moment of moments) {
    await freeze(page, moment);
    for (const [i, { colour, areas }] of read.entries()) {
      worst[i] = Math.min(worst[i] ?? 0, await lowest(page, colour, areas));
    }
  }
  await style.evaluate((el) => (el as unknown as Element).remove());
  return worst;
}

/**
 * The worst contrast of a text colour, such as `"var(--muted-foreground)"`, against any pixel of an
 * element, the words in it hidden, at each of the given seconds. Hiding them makes their `color`
 * transparent, which empties a gradient made of `currentColor` as well: give such a gradient's scene
 * a colour of its own to paint with.
 */
export async function worstContrast(
  page: Page,
  element: Locator,
  colour: string,
  moments: readonly number[],
): Promise<number> {
  await element.scrollIntoViewIfNeeded();
  const area = await element.boundingBox();
  if (!area) throw new Error("The element has no box");
  // var() and currentColor mean something only on an element.
  const resolved = await element.evaluate((el, value) => {
    const probe = document.createElement("span");
    probe.style.color = value;
    (el.parentElement ?? document.body).append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, colour);
  const style = await page.addStyleTag({ content: hidden });
  let worst = Number.POSITIVE_INFINITY;
  for (const moment of moments) {
    await freeze(page, moment);
    worst = Math.min(worst, await lowest(page, resolved, [area]));
  }
  await style.evaluate((el) => (el as unknown as Element).remove());
  return worst;
}

/** What a computed style says about an element's size or place, which its content may change. */
const measured =
  /^(width|height|inline-size|block-size|top|right|bottom|left|inset.*|transform|(perspective|transform)-origin|grid-template.*)$/;

/** The computed styles of an effect's own pieces, with its animations taken off. */
function pieces(root: Locator, slug: string): Promise<Record<string, string>[]> {
  return root.evaluate(
    (el, { slug, measured }) => {
      for (const animation of el.getAnimations({ subtree: true })) animation.cancel();
      const skip = new RegExp(measured);
      const own = (piece: Element) =>
        piece.matches(".glowyx, [data-slot]") ||
        piece.getAttributeNames().some((name) => name.startsWith(`data-${slug}-`));
      return [el, ...[...el.querySelectorAll("*")].filter(own)].map((piece) => {
        const style = getComputedStyle(piece);
        const read = Object.fromEntries(
          [...style]
            .filter((name) => !name.startsWith("--") && !skip.test(name))
            .map((name) => [name, style.getPropertyValue(name)]),
        );
        // box-sizing means nothing on an inline element, or on one with no padding and no border.
        const edges = [style.padding, style.borderWidth].some((edge) => /[1-9]/.test(edge));
        if (style.display === "inline" || !edges) delete read["box-sizing"];
        return read;
      });
    },
    { slug, measured: measured.source },
  );
}

/** The checks that are the same for every effect. What stays readable without script is for each effect's own spec. */
export function testEffectPage(
  slug: string,
  open: ReturnType<typeof effectPage>["open"],
  { scene, continuous = false, settle }: PageChecks,
): void {
  test("nothing runs under reduced motion, with script or without", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const hydrate of ["never", "now"] as const) {
      const root = await open(page, scene, { hydrate });
      await page.waitForTimeout(200);
      expect(await running(root), hydrate).toBe(0);
    }
  });

  test("an app's reset changes nothing about its pieces", async ({ page }) => {
    const plain = await pieces(await open(page, scene, { hydrate: "never" }), slug);
    const reset = await pieces(await open(page, scene, { hydrate: "never", host: "reset" }), slug);
    expect(reset).toEqual(plain);
  });

  test("fits a 320px screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, scene);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test("prints its words, and forces no colour onto paper", async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    const root = await open(page, scene);
    const found = await root.evaluate((el) => {
      const alpha = (colour: string) =>
        colour === "transparent"
          ? 0
          : Number(
              /^rgba\(.*, ([\d.]+)\)$|\/ ([\d.]+)\)$/.exec(colour)?.slice(1).find(Boolean) ?? 1,
            );
      return [el, ...el.querySelectorAll("*")].flatMap((piece) => {
        const style = getComputedStyle(piece);
        const problems: string[] = [];
        if (style.getPropertyValue("print-color-adjust") === "exact") problems.push("exact");
        const words = [...piece.childNodes].some(
          (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
        );
        if (words && piece.localName !== "style") {
          const paint = style.getPropertyValue("-webkit-text-fill-color");
          if (alpha(style.color) < 1 || alpha(paint) < 1) problems.push(`${style.color}, ${paint}`);
        }
        return problems.map((problem) => `${piece.localName}: ${problem}`);
      });
    });
    expect(found).toEqual([]);
  });

  if (!continuous) return;

  test("paused holds everything still, after a resize too", async ({ page }) => {
    const root = await open(page, scene);
    await expect.poll(() => running(root)).toBeGreaterThan(0);
    await expectPausedStill(
      page,
      root,
      () => page.getByRole("button", { name: "Pause motion" }).click(),
      settle,
    );
  });

  test("stands still while it is scrolled away", async ({ page }) => {
    const root = await open(page, scene);
    await expect.poll(() => running(root)).toBeGreaterThan(0);
    await page.evaluate(() => {
      document.body.style.paddingBottom = "300vh";
      window.scrollTo(0, document.body.scrollHeight);
    });
    await expect.poll(() => running(root)).toBe(0);
  });
}
```

- [ ] **Step 4: `npm run build`, then run all three projects.** The moved tests have run in Chromium only so far. If one fails in another engine, look at the picture. A fault you can see belongs to Task 3a or 3b: leave the test and name the fault in its commit there. A difference in measuring, such as one pixel of smoothing at a slanted letter, gets a tolerance with its reason beside it. No engine is skipped.
- [ ] **Step 5: See the helpers fail.** Add for a moment a scene that renders `typeof window`: opening it fails with React's words on hydration. Take `rounded-[inherit]` or a pause out of the built file, and see the test for it fail. Undo both. Commit: `Test the effects from the server's HTML to a resting page`.
- [ ] **Step 6: Call `testEffectPage`** in both effects' specs, with `continuous: true`. Its print check passes for Gradient Text as 0.1.0 has it, and Task 3b must keep it so. Commit: `Give Aurora and Gradient Text the checks every effect gets`.

---

### Task 3: Aurora and Gradient Text, the docs around them, and the size check

The first users of Tasks 1 and 2. The four parts change different files.

#### Task 3a: Aurora

**Files:**
- Modify: `packages/ui/src/components/effects/aurora.tsx`, `aurora.test.tsx`; `packages/ui/e2e/effects/aurora.spec.ts`; `packages/ui/e2e/fixture/effects/aurora.tsx`

**Interfaces:**
- Consumes: `useSpeed`, `useRunning`, `pausedValue` (1b); `cobalt`, `coral`, `sun`, `pickColors`, `within`, `seconds`, `--glow-dark` (1a); `testEffectContract` (2b); `worstContrast` (2c).
- Produces: `AuroraOwnProps` as in the design's §5.1. The names of its attributes, custom properties and keyframe stay.

- [ ] **Step 1: The failing unit tests.**
  - Call the contract: `testEffectContract({ slug: "aurora", render: (props) => <Aurora {...props} />, continuous: true, decorative: true });`.
  - "takes any number of colours", with `it.each`: `["red"]` → red, red, red; `["red", "blue"] as const` → red, blue, blue; four colours → the first three; `[]` → the three glows.
  - "holds blur between 0 and 400 pixels": -1 → `0px`, 900 → `400px`, `NaN` → `80px`.
  - "is hidden in forced colours and in print": the root has `forced-colors:hidden` and `print:hidden`.
  - In "keeps its pace when speed goes to 0" and "stays paused while paused is set", `data-paused` now has the value `"asked"`.
  - In `TypeChecks`, take out the comment `@ts-expect-error one colour for each of the three layers` and keep the call under it: two colours are allowed now. Until step 3, `npm run typecheck` fails on that line.
  - Take out the tests that the contract repeats: "is decorative…", "is paused until it scrolls into view", "pauses while the tab is hidden", "keeps its CSS free…", "merges className last…", "marks itself as ours…" and "server-renders paused…". "takes no children…" stays, because it counts the layers.
- [ ] **Step 2: Run it.** `npx vitest run --project ui aurora` fails on `"asked"`, on one, two and four colours, on `blur` and on the two classes. An infinite `speed` gives `0s`.
- [ ] **Step 3: The change,** as in §5.1:

```tsx
const { rate, stopped } = useSpeed(speed, paused);
const running = useRunning(ref, stopped);
// in own:
"data-paused": pausedValue(stopped, running),
```

  The constant `defaultColors`, the local `seconds` and the state for the last speed go. Run again: all pass. Commit: `Bring Aurora under the effects' shared rules`.
- [ ] **Step 4: Keep Aurora's contrast.** 0.1.0 already dims the layers to `opacity:.35` and tests it. Leave the value and its comment as they are. "muted text keeps 4.5:1 over Aurora as its layers meet", which 2c moved here, now calls `worstContrast` in place of `leastContrast`. It keeps its viewport (1440 × 1000), its 900 px hero and all its moments, and runs on a new scene, `Bare`. `worstContrast` looks at every pixel of an element, so the scene holds an empty one where 0.1.0's test looks: clear of the edges, by a hero's padding.

```tsx
export const Bare = () => (
  <section style={{ position: "relative", isolation: "isolate", overflow: "hidden", height: 900 }}>
    <Aurora />
    <div data-testid="words" style={{ position: "absolute", inset: "144px 24px" }} />
  </section>
);
```

```ts
// Twice the longest drift, and three moments much later at which the layers lie closest.
const moments = [...Array.from({ length: 18 }, (_, i) => i * 4), 1666, 9044, 9177];
await open(page, "Bare", { dark: mode === "dark" });
expect(
  await worstContrast(page, page.getByTestId("words"), "var(--muted-foreground)", moments),
).toBeGreaterThanOrEqual(4.5);
```

  `leastContrast` and the style for the 900 px hero go. It passes at once: it is a regression pin. Then see it fail with `opacity:.6` in the built `aurora.js`, and build again. Commit: `Hold Aurora's contrast with the shared helper`.

#### Task 3b: Gradient Text

**Files:**
- Modify: `packages/ui/src/components/effects/gradient-text.tsx`, `gradient-text.test.tsx`; `packages/ui/e2e/effects/gradient-text.spec.ts`; `packages/ui/e2e/fixture/effects/gradient-text.tsx`; `packages/ui/e2e/package.spec.ts`

**Interfaces:**
- Consumes: `useRunning`, `pausedValue` (1b); `cobalt`, `coral`, `deepen`, `seconds` (1a); the contract and the page helpers.
- Produces: `GradientTextOwnProps` as in §5.2.

- [ ] **Step 1: The failing unit tests.**
  - The contract, with `continuous: true` and `render: (props) => <GradientText {...props}>brilliant</GradientText>`.
  - "paints with a fill, so that color stays readable": the root has `[-webkit-text-fill-color:transparent]`, `selection:[-webkit-text-fill-color:currentColor]`, `forced-colors:bg-none`, `forced-colors:[-webkit-text-fill-color:currentColor]`, `print:[-webkit-text-fill-color:currentColor]` and `py-[0.15em]`, and not `text-transparent`.
  - "keeps its own attributes, whatever the caller passes": with `data-paused="no"` and `data-glowyx-gradient-text="no"` on it, the server's HTML still has `data-paused=""` and an empty `data-glowyx-gradient-text`. This is what turns `mergeProps(own, props)` into `mergeProps(props, own)`.
  - "takes any number of colours": `["red"]` → `red, red`; three → those three and the first again; `[]` → the defaults.
  - "treats a duration that makes no sense as 0": -1 and `NaN` give `0s`.
  - "opts out of animation under reduced motion" becomes "moves only when nobody has asked for less motion": its line on `motion-reduce:animate-none` goes, and the two on the `<style>` stay.
  - Take out what the contract repeats: "stays paused while paused is set…", "goes on when render puts the words in another element", "pauses off-screen…", "keeps its CSS free…", "marks itself as ours…" and "server-renders…".
- [ ] **Step 2: Run it.** `npx vitest run --project ui gradient-text` fails on `"asked"`, the caller's attributes, the classes and the durations.
- [ ] **Step 3: The change** from §5.2. `stops` stays: this effect takes any number of colours, so it doesn't use `pickColors`. Run again. Commit: `Bring Gradient Text under the effects' shared rules`.
- [ ] **Step 4: The failing browser tests.**
  - In `package.spec.ts`, "Gradient Text paints its words, at the heading's own size" looks at `-webkit-text-fill-color` for `rgba(0, 0, 0, 0)`. `color` there is the heading's own.
  - In `gradient-text.spec.ts`, "Gradient Text prints in the colour of its heading" compares both `color` and `-webkit-text-fill-color` with the heading's `color`. A check of `color` alone would pass with invisible words.
  - "every colour it passes through keeps 4.5:1": a scene `Bar` shows the gradient itself, as a box of whole pixels:

```tsx
export function Bar() {
  return (
    <GradientText
      style={{
        display: "block", width: 400, height: 40, margin: 0, padding: 0,
        backgroundClip: "border-box", WebkitBackgroundClip: "border-box",
      }}
    >
      x
    </GradientText>
  );
}
```

    `worstContrast(page, root, "var(--background)", [0, 1, 2, 3, 4, 5])` is 4.5 or more in light and dark: contrast is the same whichever of two colours is the text.
  - "keeps the tails of a tight heading": a scene `Tails` with two paragraphs at `fontSize: 64, lineHeight: 1`, 60 px apart: `<GradientText render={<p />} colors={["black"]}>gypsy</GradientText>` and a plain black `<p>gypsy</p>`. With the helper `picture`, taken 20 px beyond each on every side, the inked rows span the same height in both, from the highest to the lowest, within 1 px. With `py-[0.15em]` taken out it fails. The root has to be a block here: on an inline span, Chromium paints the tails without the padding too.
- [ ] **Step 5: `npm run build`, then `npx playwright test gradient-text package`** in all projects. Commit: `Test that Gradient Text is readable, whole and printable`.

#### Task 3c: The docs both effects use

**Files:**
- Create: `apps/docs/src/content/notes.ts`; `apps/docs/src/content/effects/index.ts`, `aurora.ts`, `gradient-text.ts`
- Modify: `apps/docs/src/content/components.ts`, `components.test.ts`; `apps/docs/src/app/docs/components/[slug]/page.tsx`; `apps/docs/src/app/docs/getting-started/page.tsx`

0.1.0 already has the home page's `Hero` with its pause button, a pause button in each example of Aurora and Gradient Text, and smoke tests for both. Leave them as they are. `examples/aurora-hero.tsx` is the model for the new backgrounds: a `Button` with `variant="ghost" size="sm" className="motion-reduce:hidden"`, no icon, below the words, that says "Pause motion" or "Resume motion".

**Interfaces:**
- Produces, in `content/notes.ts`:

```ts
type PartElement = "button" | "div" | "figure" | "kbd" | "label" | "nav" | "ol" | "span" | "table" | "ul";
export const renderNote: (element: PartElement) => { text: string; label: string; href: string }; // moved
export const partsNote; // moved
/** Ends the motion text of an effect that freezes. */
export const pausesNote =
  "It pauses while it is off-screen or the tab is hidden, and stays still when the visitor has asked their system for reduced motion. Give people a button that sets `paused`.";
/** Ends the accessibility text of a background. */
export const givePause = "Give people a button that sets `paused`.";
/** Begins the accessibility text of a background. */
export const decorative = "Decorative: hidden from assistive tech, and clicks pass through it.";
/** Aurora, Beams and Waves: the broad lights of the design's §4.10. */
export const broadLight =
  "With the default colours, text keeps 4.5:1 contrast on the page background in light and dark mode, muted text included.";
/** On every page of an effect with `color` or `colors`. */
export const ownColours =
  "The default colours keep their contrast in light and dark mode. Check your own.";
/** The note "The parent it fills" of a background called `name`. */
export const parentNote: (name: string) => { id: "parent"; title: string; text: string };
```

- `content/effects/<slug>.ts` exports one `ComponentDoc` named after the component in camel case, such as `gradientText`. `content/effects/index.ts` exports `effectDocs: ComponentDoc[]`, Gradient Text and Aurora first, and the rest in the design's order.

**Backticks:** 0.1.0's pages show what stands between backticks in a note as code, but print `accessibility`, `motion` and the rows of a props table as they are. The design's sentences on accessibility and motion have backticks, so the page treats those two like the notes from here on. The rows stay plain text.

- [ ] **Step 1: The failing tests** in `components.test.ts`:
  - Import `partsNote` and `renderNote` from `./notes`.
  - The test of Aurora's parent runs over every page in `background-effects`. It looks for the `section` with the three declarations in `usage`, and expects a note equal to `parentNote(doc.title)`.
  - The test of Gradient Text's notes expects `["emoji"]`, and its half on whole headings goes, because the tails are drawn now.
  - New, for every page whose category ends in `-effects`:

```ts
it("tells people to check colours of their own, wherever they can set some", () => {
  for (const doc of effects) {
    const takes = doc.props.some(({ rows }) => "colors" in rows || "color" in rows);
    expect(doc.accessibility?.includes(ownColours), doc.slug).toBe(takes);
  }
});

it("asks for a pause button, wherever an effect can be paused", () => {
  for (const doc of effects.filter((each) => each.props.some(({ rows }) => "paused" in rows)))
    expect(`${doc.accessibility} ${doc.motion}`, doc.slug).toMatch(/paused/);
});

it("marks code in its texts, and not in its props tables", () => {
  for (const { slug, accessibility = "", motion = "", props } of effects) {
    for (const text of [accessibility, motion]) expect(text.split("`").length % 2, slug).toBe(1);
    for (const { rows } of props)
      for (const { description } of Object.values(rows)) expect(description, slug).not.toContain("`");
  }
});
```

- [ ] **Step 2: Run it.** `npx vitest run --project docs components` fails: `./notes` isn't there.
- [ ] **Step 3: Move and write.** The two entries leave `components.ts`, which spreads `...effectDocs` in their place. `renderRow`, `classNameRow` and `everyPropOf` stay where they are. In the component page, `accessibility` and `motion` go through `TextWithCode`, as `note.text` does. The two entries' props tables follow §5. Aurora's accessibility text is `` `${decorative} ${broadLight} ${ownColours} ${givePause}` ``. Gradient Text's gains `ownColours`. Run again: all pass. Commit: `Give each effect's docs a file of their own`.
- [ ] **Step 4: Getting started.** After "Reduced motion", a `Section` with `id="pausing-motion"` and `title="Pausing motion"`, and its line in the list `contents` at the top of the file: the paragraph of §7, with `paused` in `InlineCode`, and a `CodeBlock lang="tsx"`. No line may be longer than 39 characters, so the page has this form of §4.14's code:

```tsx
"use client";

import {
  Aurora,
  Button,
  GradientText,
  useReducedMotion,
} from "glowyx-ui";
import { useState } from "react";

const hero = {
  position: "relative",
  isolation: "isolate",
  overflow: "hidden",
} as const;

export function Hero() {
  const [paused, setPaused] =
    useState(false);
  const still = useReducedMotion();

  return (
    <section style={hero}>
      <Aurora paused={paused} />
      {still ? null : (
        <Button
          onClick={() =>
            setPaused(!paused)
          }
        >
          {paused
            ? "Resume motion"
            : "Pause motion"}
        </Button>
      )}
      <h1>
        Build something{" "}
        <GradientText paused={paused}>
          brilliant
        </GradientText>
      </h1>
    </section>
  );
}
```

  The page's own tests check the length of the lines, and that the package exports what the code imports. `npx vitest run --project docs` and `npm run docs:build` pass. Commit: `Show how one button pauses every effect`.

#### Task 3d: A size budget for each effect

**Files:**
- Create: `scripts/package/size-budgets.ts`
- Modify: `scripts/package/check-size.ts`, `check-size.test.ts`

**Interfaces:**
- Produces, in `size-budgets.ts`:

```ts
/**
 * The most each effect's own code may weigh in an app that uses it alone, in gzipped bytes, by its
 * file in dist/components/effects. The packages it imports come on top.
 */
export const effects: Record<string, { file: string; budget: number }> = {
  GradientText: { file: "gradient-text.js", budget: 1_600 },
  Aurora: { file: "aurora.js", budget: 1_800 },
};

/** The most that all of them may weigh together. They share files, so it is less than the sum. */
export const allEffects = 30_500;
```

- `check-size.ts` prints `size ok (charts <n> B gzipped of 15000, effects <n> B of 30500)`, or these problems beside the ones it has:
  - `the Button build contains effect code`
  - `the Aurora build contains gradient-text.js`
  - `the Aurora build is <n> B gzipped, over the 1800 B budget`
  - `the effect build lacks <file>`, for a file in `dist/components/effects` that no row names
  - `the effects are <n> B gzipped, over the 30500 B budget`

- [ ] **Step 1: The failing tests.** The fake package gets its effects from the table, so that a new row needs no change here:

```ts
import { effects } from "./size-budgets.ts";

const effectFiles = Object.fromEntries(
  Object.entries(effects).map(([name, { file }]) => [
    `dist/components/effects/${file}`,
    component(name, file.replace(/\.js$/, "")),
  ]),
);
const effectExports = Object.entries(effects)
  .map(([name, { file }]) => `export { ${name} } from "./components/effects/${file}";\n`)
  .join("");
```

  `install` adds both, and the test that renames Sparkline appends `effectExports` to its own `index.js`. The new tests, each with the exact line above:
  - "fails a Button that brings an effect along": Button imports `aurora.js`.
  - "fails an effect that brings another one along": Aurora imports `gradient-text.js`.
  - "fails an effect over its own budget": `heavy` in `aurora.js`. It is over 25 kB, so only Aurora's own line comes.
  - "fails all the effects over their budget together": `heavy` in `aurora.js` and, with its characters in reverse order, in `gradient-text.js`. Three lines.
  - "fails an effect that the check doesn't build": `glow-worm.js`.
  - "fails a package that no longer says its files have no side effects" changes: every build now holds everything. Work out its lines from the four charts and the table: for each chart and then each effect, all the files but its own, charts first. The two lines for Button come first.
- [ ] **Step 2: Run it.** `npx vitest run --project scripts check-size` fails on the printed line and on the new tests.
- [ ] **Step 3: The change.**
  - For Button, a second pattern, `/\/dist\/components\/effects\//`, with a message of its own.
  - One helper says which chart and effect files a build holds, other than its own. Both loops use it. `chart-parts.js` isn't in the list, so a chart may bring it.
  - The effects' builds run at the same time, with `Promise.all`, and their problems are added in the order of the table. **The charts' builds stay one after another:** a test expects that the first build to fail is the only one reported.
  - The head comment and the tests' time limit follow: 60 s.
- [ ] **Step 4: Run it, then `npm run build`.** It ends with the new line. Put the two sizes in the commit's body. Commit: `Hold each effect to a size of its own`.

---

### Task 4: The scaffold

After this task every list holds all nineteen names, and everything is green with a stub behind each. Take 4a first; 4b and 4c can then be done side by side. 4a and 4b go onto the milestone branch together; 4a alone isn't green.

#### Task 4a: The package

**Files:**
- Create: the nineteen files in the table; `packages/ui/src/lib/particle-field.ts`, `dock-lens.ts`
- Modify: `packages/ui/src/index.ts`; `packages/ui/package.json`; `scripts/package/check-dist.ts`, `size-budgets.ts`; `packages/ui/e2e/fixture/scope.tsx`

**Interfaces:**
- Produces the names, and the props interfaces, exactly as §6 has them:

| Task | File | Exports | Root |
|---|---|---|---|
| 5 | `split-text.tsx` | `SplitText`, `SplitTextOwnProps`, `SplitTextProps` | `span` |
| 6 | `blur-text.tsx` | `BlurText`, `BlurTextOwnProps`, `BlurTextProps` | `span` |
| 7 | `animated-list.tsx` | `AnimatedList`, `AnimatedListOwnProps`, `AnimatedListProps` | `ul` |
| 8 | `typewriter.tsx` | `Typewriter`, `TypewriterOwnProps`, `TypewriterProps` | `span` |
| 9 | `count-up.tsx` | `CountUp`, `CountUpOwnProps`, `CountUpProps` | `span` |
| 10 | `scramble-text.tsx` | `ScrambleText`, `ScrambleTextOwnProps`, `ScrambleTextProps` | `span` |
| 11 | `shimmer-text.tsx` | `ShimmerText`, `ShimmerTextOwnProps`, `ShimmerTextProps` | `span` |
| 12 | `rotating-text.tsx` | `RotatingText`, `RotatingTextOwnProps`, `RotatingTextProps` | `span` |
| 13 | `particles.tsx` | `Particles`, `ParticlesOwnProps`, `ParticlesProps` | `div` |
| 14 | `grid-pattern.tsx` | `GridPattern`, `GridPatternOwnProps`, `GridPatternProps` | `div` |
| 15 | `waves.tsx` | `Waves`, `WavesOwnProps`, `WavesProps` | `div` |
| 16 | `beams.tsx` | `Beams`, `BeamsOwnProps`, `BeamsProps` | `div` |
| 17 | `magnetic.tsx` | `Magnetic`, `MagneticOwnProps`, `MagneticProps` | `span` |
| 18 | `tilt-card.tsx` | `TiltCard`, `TiltCardOwnProps`, `TiltCardProps` | `div` |
| 19 | `spotlight-card.tsx` | `SpotlightCard`, `SpotlightCardOwnProps`, `SpotlightCardProps` | `div` |
| 20 | `dock.tsx` | `Dock`, `DockOwnProps`, `DockProps`; `DockItem`, `DockItemOwnProps`, `DockItemProps` | `nav`; `a` |
| 21 | `border-beam.tsx` | `BorderBeam`, `BorderBeamOwnProps`, `BorderBeamProps` | `span` |
| 22 | `marquee.tsx` | `Marquee`, `MarqueeOwnProps`, `MarqueeProps` | `div` |
| 23 | `click-burst.tsx` | `ClickBurst`, `ClickBurstOwnProps`, `ClickBurstProps` | `span` |

- §6 prints no `…Props` type for the four backgrounds. It is Aurora's: `Omit<useRender.ComponentProps<"div">, "ref" | "children"> & BeamsOwnProps`.
- `lib/particle-field.ts` and `lib/dock-lens.ts` export what §6.9 and §6.16 print, with the doc comments.

- [ ] **Step 1: The failing check.** Add the 60 names of the table to `api` in `check-dist.ts`, after `GradientTextProps`. `npm run build` fails with a line for each: the package doesn't export it.
- [ ] **Step 2: The stubs.** Each has the final interface with its doc comments, the component's own doc comment, and nothing else:

```tsx
"use client";

import type { useRender } from "@base-ui/react/use-render";
import { forwardRef } from "react";

export interface BeamsOwnProps {
  // as in §6.12, whole
}

export type BeamsProps = Omit<useRender.ComponentProps<"div">, "ref" | "children"> & BeamsOwnProps;

/**
 * Three beams of light that hang above a section and swing slowly across it. Put it first inside its
 * parent, …
 */
export const Beams = forwardRef<HTMLElement, BeamsProps>(function Beams() {
  // stub: milestone 6
  return null;
});
```

  - **No parameters.** React warns about a `forwardRef` function with one.
  - The doc comment of a background says what its parent needs, in Aurora's words.
  - In the two `lib/` stubs, constants have their final values, `FALLOFF` is empty, functions return zeros, and `createField` returns `null`. The comment `// stub: milestone 6` stands above the first function.
- [ ] **Step 3: The lists.** In `index.ts`, a block for each file, sorted by path between the charts and `ui/accordion.js`, Aurora and Gradient Text among them. In `package.json`, an entry for each in its alphabetical place, in the form of `"./aurora"`. `npm run build` passes now but for the size check, which says that the effect build lacks nineteen files.
- [ ] **Step 4: The budgets,** from the table in §8.5, in `size-budgets.ts`. For Dock, the row's name is `Dock`. `npm run build` passes. Commit: `Name the nineteen effects in the package`.
- [ ] **Step 5: `scope.tsx`.** `npx playwright test scope --project package` fails: it lists the twenty components that the fixture leaves out. The `section` in `App` becomes a component `Effects`:

```tsx
const lit = { position: "relative", isolation: "isolate", overflow: "hidden" } as const;

/** Each effect with what makes it draw every piece it has. */
function Effects() {
  return (
    <>
      <section style={lit}>
        <ui.Aurora />
        <ui.GradientText>Ship it</ui.GradientText>
      </section>
      <section style={lit}>
        <ui.Particles />
        <ui.SplitText>Light that moves</ui.SplitText>
        <ui.BlurText>Every word finds its edge</ui.BlurText>
      </section>
      <section style={lit}>
        <ui.GridPattern />
        <ui.Typewriter text={["teams", "products"]} loop={false} />
        <ui.CountUp value={12480} />
      </section>
      <section style={lit}>
        <ui.Waves />
        <ui.ScrambleText>Out of the static</ui.ScrambleText>
        <ui.ShimmerText>Working on it</ui.ShimmerText>
      </section>
      <section style={lit}>
        <ui.Beams />
        <ui.RotatingText words={["brilliant", "yours"]} loop={false} />
      </section>
      <ui.AnimatedList>
        <li>Ana joined the team</li>
      </ui.AnimatedList>
      <ui.Magnetic>
        <ui.Button>Start</ui.Button>
      </ui.Magnetic>
      <ui.TiltCard>Team plan</ui.TiltCard>
      <ui.SpotlightCard>Fast</ui.SpotlightCard>
      <ui.Dock label="Main">
        <ui.DockItem label="Home" href="#home">
          <svg aria-hidden="true" />
        </ui.DockItem>
      </ui.Dock>
      <ui.Card style={{ position: "relative" }}>
        Recommended
        <ui.BorderBeam />
      </ui.Card>
      <ui.Marquee>
        <span>Halden</span>
      </ui.Marquee>
      <ui.ClickBurst>
        <ui.Button>Like</ui.Button>
      </ui.ClickBurst>
    </>
  );
}
```

  It passes. The beads of a Click Burst exist only after a click, which this page doesn't make, so Task 23's own tests look at their mark. Commit: `Draw every effect in the test of our marks`.
- [ ] **Step 6: `npm run lint && npm run typecheck && npm run build` pass.** `npm test` fails in `scripts/registry/build.test.ts` alone, with "is exported from glowyx-ui, but no registry item ships it": 4b's step 1 brings the items.

#### Task 4b: The registry, the docs and the front pages

**Files:**
- Create: `apps/docs/src/content/effects/<slug>.ts` for each of the nineteen; the 38 files `apps/docs/src/examples/<key>.tsx`
- Modify: `registry.json`; `scripts/registry/fixture/src/main.tsx`; `apps/docs/src/content/effects/index.ts`; `apps/docs/src/content/components.test.ts`, `front-pages.test.ts`; `apps/docs/src/examples/index.ts`; `README.md`; `packages/ui/README.md`; `wiki/Home.md`, `wiki/Component-Catalogue.md`

**Interfaces:**
- Consumes: 4a's props types; 3c's `content/notes.ts`.
- Produces: the docs entry of every effect, in its final form, and these example keys:

| Page | Examples |
|---|---|
| `split-text` | `split-text-headline`, `split-text-on-scroll` |
| `blur-text` | `blur-text-hero-line`, `blur-text-all-at-once` |
| `animated-list` | `animated-list-activity-feed`, `animated-list-feature-list` |
| `typewriter` | `typewriter-headline`, `typewriter-several-texts` |
| `count-up` | `count-up-big-number`, `count-up-stat-cards` |
| `scramble-text` | `scramble-text-headline`, `scramble-text-changing-status` |
| `shimmer-text` | `shimmer-text-working-on-it`, `shimmer-text-your-own-light` |
| `rotating-text` | `rotating-text-headline-ending`, `rotating-text-last-word-stays` |
| `particles` | `particles-hero`, `particles-follow-the-pointer` |
| `grid-pattern` | `grid-pattern-dots`, `grid-pattern-lines` |
| `waves` | `waves-hero`, `waves-from-the-top` |
| `beams` | `beams-hero`, `beams-from-the-right` |
| `magnetic` | `magnetic-call-to-action`, `magnetic-icon-button` |
| `tilt-card` | `tilt-card-pricing-card`, `tilt-card-whole-card-as-a-link` |
| `spotlight-card` | `spotlight-card-feature-row`, `spotlight-card-one-colour` |
| `dock` | `dock-app-navigation`, `dock-tools` |
| `border-beam` | `border-beam-recommended-plan`, `border-beam-button` |
| `marquee` | `marquee-logos`, `marquee-quotes` |
| `click-burst` | `click-burst-like`, `click-burst-save-button` |

- [ ] **Step 1: The registry items,** nineteen of the type `registry:ui` in the design's order after `aurora`, then `particle-field` and `dock-lens` as `registry:lib`, all before `line-chart`. Each description is one sentence: the one on the effect's page. `npx vitest run --project docs components` now fails: "documents every registry item that is a component" lists the nineteen.
- [ ] **Step 2: The other failing tests.** In `components.test.ts`, "Interactive effects" goes into the list of sidebar groups, between "Background effects" and "Charts and dashboard". In `front-pages.test.ts`, nothing is planned any more: the constant `planned`, the test "the catalogue plans only effects that have no docs page yet", the last line of the roadmap test and the fact about "more effects" go. The other tests there then name every page that lacks the nineteen.
- [ ] **Step 3: The example stubs,** and their lines in `examples/index.ts`, in alphabetical order. The function is named after the key:

```tsx
// stub: milestone 6
export default function BeamsHero() {
  return null;
}
```

- [ ] **Step 4: The nineteen docs entries.** Each is final, and one person can write one group of them without the others. All of it is in the "Examples and docs" part of the effect's section in §6, and in §7. What isn't:
  - **Description:** where the section gives none, the first sentence of its "Purpose".
  - **Category:** `text-effects` for Tasks 5, 6 and 8 to 12, `background-effects` for 13 to 16, `interactive-effects` for the rest, Animated List included.
  - **Props rows:** the doc comment without backticks and without its "Default …", which goes into `default`. A default that is a glow is "the theme's glows", or "the theme's cobalt glow" for one. Type them as `PropDocs<BeamsOwnProps>`, which fails to compile if a row is missing.
  - **The note under the table** is `renderNote` with the root's element. Dock has a table for each part. DockItem's ends `{ ...renderNote("nav"), text: "Also takes any attribute of a link or a button. More on render in" }`, because its element depends on `href`.
  - **Usage:** it must work in a project without Tailwind, so it sets layout in `style`. For the backgrounds it is Aurora's, with the effect's own name. `clientUsage: true` where the snippet calls a hook, which are Rotating Text and Marquee; their `usageImports` bring `useState` from `react`.
  - **Accessibility** ends with `ownColours` where the effect takes `color` or `colors`. For Beams and Waves the text is `` `${decorative} ${broadLight} ${ownColours} ${givePause}` ``. Particles and Grid Pattern have the sentences of their sections between `decorative` and `ownColours`.
- [ ] **Step 5: Run the docs project.** All of `components.test.ts` and `snippets.test.ts` pass, and so do the types (`npm run typecheck`). Commit: `Write the docs pages of the nineteen effects`. The stubs of the examples go in the same commit. `npm test` is green again but for the front pages, which step 6 mends.
- [ ] **Step 6: The front pages.**
  - `README.md`: "46 components" becomes 65, and the effects row becomes `Effects&nbsp;(21)` with all links, in the order of the docs. "What comes next" loses the line on 0.2.0, and reads: "Prop playgrounds, a theme customiser and search in the docs. The [Roadmap](…) has the full list. If something is missing from it, [request a component](…)." The two links stay as they are. The picture is Task 24's.
  - `packages/ui/README.md`: 65, and the names in the line that starts `- **Effects:**`.
  - `wiki/Home.md`: 65; "**Effects:** text, backgrounds, cards and buttons that move, and respect reduced-motion settings."; and the catalogue's line becomes "every component, with a link to its page".
  - `wiki/Component-Catalogue.md`: the intro begins "Every component in Glowyx UI." The table under "Effects" gets a row for each, with the link and the description of its page. "Planned for 0.2.0" goes, with its three tables. The line "Missing something?" stays.
  - `wiki/Roadmap.md` stays as it is: 0.2.0 isn't out yet, and lists the nineteen already.
- [ ] **Step 7: `npx vitest run --project docs`** passes. Commit: `List the nineteen effects in the READMEs and the wiki`.
- [ ] **Step 8: The registry's test app.** In `fixture/src/main.tsx`, import the twenty new components from `@/ui/<slug>` and render each once, with the props of `scope.tsx`, in a component `Effects` before `<AnalyticsDashboard />`. The production build compiles only what is imported. `npm run registry:check` passes, its lint included. Commit: `Ship the nineteen effects in the copy registry`.
- [ ] **Step 9: `npm run verify`** passes. `git grep -l "stub: milestone 6" -- packages apps` lists 59 files: 19 components, 2 `lib/` files and 38 examples.

#### Task 4c: What a frame costs

**Files:**
- Create: `packages/ui/e2e/effects/cost.spec.ts`, `packages/ui/e2e/fixture/effects/cost.tsx`

**Interfaces:**
- Consumes: 4a's names, `effectPage` (2c).
- Produces: a row for each of the twenty-one, which is skipped while the effect is a stub. Nobody edits either file in Tasks 5 to 23.

- [ ] **Step 1: The scenes.** `cost.tsx` exports one component for each effect, named after it, which draws that effect alone at its defaults. A continuous effect has the pause button of §4.14 beside it, "Pause motion". The backgrounds fill a `section` of 480 px. The texts are those of `scope.tsx`, but Typewriter has its three texts and `loop`, and Rotating Text three words. The four pointer effects and Click Burst wrap a `Button`; Dock has five items; Marquee has seven words.
- [ ] **Step 2: The spec:**

```ts
import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

/** The most layouts and style recalculations a second while it moves (design §8.4). */
const moving: Record<string, [layouts: number, styles: number]> = {
  aurora: [0, 0],
  "gradient-text": [0, 65],
  typewriter: [6, 65],
  "shimmer-text": [0, 65],
  "rotating-text": [2, 25],
  particles: [0, 35],
  "grid-pattern": [0, 0],
  waves: [0, 0],
  beams: [0, 0],
  "border-beam": [0, 0],
  marquee: [0, 0],
};
const pointer = ["magnetic", "tilt-card", "spotlight-card", "dock"];
const reveals = ["split-text", "blur-text", "animated-list", "count-up", "scramble-text"];
const seconds = 2;

const { open } = effectPage("cost");

/** "grid-pattern" → "GridPattern". */
const scene = (slug: string) =>
  slug.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase());

/** Opens the scene of one effect. Skips the test while the effect is a stub, which draws nothing. */
async function show(page: Page, slug: string) {
  await open(page, scene(slug));
  const root = page.locator(`[data-glowyx-${slug}]`).first();
  test.skip((await root.count()) === 0, "not built yet");
  await page.waitForTimeout(500);
  return root;
}

/** What Chromium counted while `act` ran. */
async function count(page: Page, act = () => page.waitForTimeout(seconds * 1000)) {
  const client = await page.context().newCDPSession(page);
  await client.send("Performance.enable");
  const read = async () => {
    const { metrics } = await client.send("Performance.getMetrics");
    return (name: string) => metrics.find((metric) => metric.name === name)?.value ?? Number.NaN;
  };
  const before = await read();
  await act();
  const after = await read();
  const during = (name: string) => after(name) - before(name);
  return { layouts: during("LayoutCount"), styles: during("RecalcStyleCount"), busy: during("TaskDuration") };
}

// A stray layout and two recalculations come from the page, not from the effect.
const within = (found: { layouts: number; styles: number }, layouts: number, styles: number) => {
  expect.soft(found.layouts, "layouts").toBeLessThanOrEqual(layouts * seconds + 1);
  expect.soft(found.styles, "style recalculations").toBeLessThanOrEqual(styles * seconds + 2);
};

test.describe("in Chromium", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "only Chromium counts these");

  for (const [slug, [layouts, styles]] of Object.entries(moving)) {
    test(`${slug} stays within its cost, and costs nothing while paused`, async ({ page }) => {
      await show(page, slug);
      within(await count(page), layouts, styles);
      await page.getByRole("button", { name: "Pause motion" }).click();
      // The button's own hover and Rotating Text's last change end first.
      await page.mouse.move(0, 0);
      await page.waitForTimeout(1500);
      within(await count(page), 0, 0);
    });
  }

  for (const slug of [...pointer, ...reveals, "click-burst"]) {
    test(`${slug} costs nothing at rest`, async ({ page }) => {
      await show(page, slug);
      await page.waitForTimeout(3000);
      within(await count(page), 0, 0);
    });
  }

  for (const slug of pointer) {
    test(`${slug} causes no layout while the mouse moves over it`, async ({ page }) => {
      const box = await (await show(page, slug)).boundingBox();
      if (!box) throw new Error("No box");
      const { layouts } = await count(page, async () => {
        for (let step = 0; step < 120; step++) {
          const turn = (step / 40) * 2 * Math.PI;
          await page.mouse.move(
            box.x + box.width * (0.5 + 0.4 * Math.cos(turn)),
            box.y + box.height * (0.5 + 0.4 * Math.sin(turn)),
          );
          await page.waitForTimeout(16);
        }
      });
      expect(layouts).toBeLessThanOrEqual(1);
    });
  }

  // By hand, on a machine that does nothing else: COST=1 npx playwright test cost --project effects-chromium --workers=1
  test("main-thread time on a slowed processor", async ({ page }) => {
    test.skip(!process.env.COST, "a measurement, not a check");
    test.setTimeout(180_000);
    const found: Record<string, string> = {};
    for (const slug of Object.keys(moving)) {
      await open(page, scene(slug));
      const client = await page.context().newCDPSession(page);
      await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.waitForTimeout(1000);
      const { busy } = await count(page, () => page.waitForTimeout(5000));
      found[slug] = `${((busy * 1000) / 5).toFixed(1)} ms/s`;
      await client.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    }
    console.table(found);
  });
});

test("grid-pattern keeps up in Firefox", async ({ page, browserName }) => {
  test.skip(browserName !== "firefox", "an earlier form of it ran at 4 frames a second there");
  await show(page, "grid-pattern");
  const frames = await page.evaluate(
    (length) =>
      new Promise<number>((resolve) => {
        const start = performance.now();
        let seen = 0;
        const next = (now: number) => {
          if (now - start >= length) return resolve(seen);
          seen++;
          requestAnimationFrame(next);
        };
        requestAnimationFrame(next);
      }),
    seconds * 1000,
  );
  expect(frames / seconds).toBeGreaterThanOrEqual(30);
});
```

- [ ] **Step 3: Run it.** `npx playwright test cost --project effects-chromium --project effects-firefox`: Aurora and Gradient Text pass, and the rest is skipped. Then see it fail: in the built `aurora.js`, let the keyframes change `left` instead of `transform`, and Aurora's row reports layouts. Build again. Commit: `Count what each effect's frames cost`.

---

### Tasks 5 to 7: what the three reveals share

Split Text, Blur Text and Animated List are the reveals that CSS plays from first paint (design §4.6). They share no file, so what they have in common is here once, and **each task copies the blocks it names into its own files,** with its own slug. Let `npx biome check --write` wrap what is too long.

**Block A: a piece at one moment of its own clock,** for a browser spec. The scene `Slow` has `delay={10}`, so nothing has started when the test takes hold of it. The two fields returned here are only the start; each task adds its own:

```ts
/** What a piece looks like at `ms` of its own clock. */
const at = (piece: Locator, ms: number) =>
  piece.evaluate((el, time) => {
    const [animation] = el.getAnimations();
    if (!animation) throw new Error("It isn't animated");
    animation.pause();
    animation.currentTime = time;
    const { color, opacity } = getComputedStyle(el);
    return { color, opacity: Number(opacity) };
  }, ms);
```

- The clock of a CSS animation includes its delay: at the defaults a piece in `Slow` starts at 10,000 and ends at 10,800.
- At its end an animation is gone from `getAnimations()`. So ask for the last moment last, and use a fresh page for a second set of moments.

**Block B: every word where plain text has it** (Tasks 5 and 6). The scene `Beside` draws each of these texts as it is and as the effect draws it, in a `<main>` with a font size of 30: `<p data-text="english" data-as="plain">`, then `data-as="letter"` and `data-as="word"` for Split Text, or `data-as="blur"` for Blur Text.

```ts
const texts = {
  english: "Light that moves only while you can see it",
  kerned: "AVATAR To Yes state-of-the-art",
  accents: "Příliš žluťoučký kůň",
  hebrew: "אור שנע רק כשרואים אותו",
  arabic: "الضوء يتحرك عندما تراه",
  japanese: "光は見えるときだけ動く",
};
```

```ts
for (const dir of ["ltr", "rtl"] as const) {
  for (const width of [1280, 320]) {
    test(`puts every word where plain text has it, ${dir} at ${width} px`, async ({
      page,
      browserName,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "Beside", { dir, hydrate: "never" });
      const words = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-as]")].map((line) => {
          const text = line.querySelector("[data-split-text-copy]") ?? line;
          const from = line.getBoundingClientRect();
          const found: { x: number; y: number }[] = [];
          const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
          let fresh = true;
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            [...(node.textContent ?? "")].forEach((char, i) => {
              if (!char.trim()) {
                fresh = true;
                return;
              }
              const range = document.createRange();
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const { left, top } = range.getBoundingClientRect();
              if (fresh) found.push({ x: left - from.left, y: top - from.top });
              fresh = false;
            });
          }
          return { text: line.dataset.text, as: line.dataset.as, found };
        }),
      );
      for (const { text, as, found } of words) {
        // WebKit drops the kerning between letters that are elements of their own (design, 6.1).
        if (as === "plain" || (as === "letter" && browserName === "webkit")) continue;
        const plain = words.find((each) => each.text === text && each.as === "plain")?.found ?? [];
        expect(found.length, `${text} by ${as}`).toBe(plain.length);
        found.forEach(({ x, y }, i) => {
          expect(
            Math.abs(x - (plain[i]?.x ?? 1e4)),
            `${text} by ${as}, word ${i}, across`,
          ).toBeLessThan(1.5);
          expect(
            Math.abs(y - (plain[i]?.y ?? 1e4)),
            `${text} by ${as}, word ${i}, down`,
          ).toBeLessThan(1.5);
        });
      }
    });
  }
}
```

The page opens under reduced motion and without script, because a reveal below the fold would be held.

**Seeing a browser check fail.** The specs load the built package. Change one thing in `packages/ui/dist/components/effects/<slug>.js`, or in `packages/ui/dist/hooks/use-reveal.js`, run the spec, read the failure, and run `npm run build` again. Each task has a table of what to change and what then fails. Do each row once: a check that never failed has shown nothing.

**One note for all three pages,** "Playing it again" (design §7), which the entries don't have yet. Each task adds this to `notes` in its own entry:

```ts
{
  id: "play-again",
  title: "Playing it again",
  text: "It plays once. Give it a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `duration` or `delay`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
},
```

**Headings in the examples.** A docs page has one `<h1>`, its own title, and the smoke test asks for exactly one. The first example comes before any other heading, so its headline is an `<h2>`. A later one stands under an `<h3>`, so its headline is an `<h4>`.

**Seeing the examples.** The smoke test passes while they are stubs. So count what the server's HTML holds, before and after, each time after `npm run docs:build`:

```
node -p "require('node:fs').readFileSync('apps/docs/out/docs/components/<slug>/index.html', 'utf8').split('data-glowyx-<slug>=').length - 1"
```

**Finishing an effect.** The last step of each task runs these from the repository's root:

```
git grep -n "stub: milestone 6" -- "*<slug>*"            finds nothing
npm run build                                            ends with "size ok": the effect is in its budget
npx playwright test <slug> --project effects-chromium --project effects-firefox --project effects-webkit
npx playwright test cost --project effects-chromium -g "<slug>"    passes, and is no longer skipped
npx playwright test scope --project package              every piece with a class of ours has our mark
npm run docs:build && npx playwright test smoke --project docs -g "<slug>"
npm run registry:check                                   the copied file installs, builds and lints
npm run verify
```

---

### Task 5: Split Text

Design §6.1, with §4.6 and §4.7. This task also writes `reveal.spec.ts`, which shows in browsers what `useReveal` promises to all six effects that use it.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/split-text.tsx`; `apps/docs/src/examples/split-text-headline.tsx`, `split-text-on-scroll.tsx`
- Modify: `apps/docs/src/content/effects/split-text.ts` (one note)
- Create: `packages/ui/src/components/effects/split-text.test.tsx`; `packages/ui/e2e/effects/split-text.spec.ts`, `reveal.spec.ts`; `packages/ui/e2e/fixture/effects/split-text.tsx`, `reveal.tsx`

**Interfaces:**
- Consumes: `useReveal`; `seconds`; `cobalt`, `coral`, `deepen`, `pickColors`; `TextChildren`, `textOf`, `textPieces`; `setAnimations`, `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `SplitText`, `SplitTextOwnProps`, `SplitTextProps`, as the stub has them. No other effect uses them.

**What the design leaves to you, and what is easy to get wrong:**
- **The gap prop.** The default is the smaller of 0.03 (0.08 by word) and `0.5 / Math.max(last, 1)`, where `last` is the index of the last piece. `Math.max` is for one letter and for none. `seconds` rounds to four decimals, so a hundred letters give `0.0051s`.
- **`count` runs over letters, or over words with `by="word"`,** never over gaps. A gap takes the number of the piece after it: that is `count` at the moment the gap is met.
- **Every number in a `style` is a custom property,** so the object needs `as CSSProperties`.
- **Pieces are keyed by their index.** With text in the key, a changed text would make new elements, and letters on their way would start again. Biome wants its ignore comment directly above the `key` line, inside the tag.
- **`dir={inline ? undefined : "ltr"}`** on the visible copy.
- **`data-reveal`** is `undefined` for `auto`, not `"auto"`.
- **The `<style>` is the last child of the root,** after the two copies.

#### The two copies and their pieces

- [ ] **Step 1: Failing unit tests.** `split-text.test.tsx` starts:

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { SplitText } from "./split-text.js";

testEffectContract({
  slug: "split-text",
  render: (props) => <SplitText {...props}>Light that moves</SplitText>,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-split-text]") as HTMLElement;
const copy = () => root().querySelector("[data-split-text-copy]") as HTMLElement;
const all = (piece: string) => [
  ...root().querySelectorAll<HTMLElement>(`[data-split-text-${piece}]`),
];
const value = (name: string, el = root()) =>
  el.style.getPropertyValue(`--glowyx-split-text-${name}`);
const state = () => root().getAttribute("data-reveal");
const see = (on: boolean) => act(() => triggerIntersection(root(), on));
const end = (el: Element | undefined) =>
  fireEvent.animationEnd(el as Element, { animationName: "glowyx-split-text-cool" });
```

  `state`, `see` and `end`, and the imports they need, are for step 5: add them there.

  In `describe("SplitText")`, with `beforeEach(() => setAnimations([{ animationName: "any" }]))`, because jsdom answers "none" by default and the hook would take the reveal for finished:

| Test | Asserts |
|---|---|
| is read once, as the plain text | `<h1><SplitText>Hello {name}, {0}</SplitText></h1>`: the heading's name is `Hello Ana, 0`. The root's first child has that text and the classes `sr-only` and `select-none`; the copy has `aria-hidden="true"` |
| draws exactly %s | `it.each`, `copy().textContent` equals the text: `"Light that  moves\nnow"`, `"state-of-the-art"`, `"10\u00a0km (really): é"`, `"عالم Hello"`, `"光が動く"`, `"👩‍🚀 ok"`, `""` |
| numbers the letters, and gives a word and the space before it the number of its first letter | `Hi you`: letters H 0, i 1, y 2, o 3, u 4; words 0 and 2; the gap 2 |
| lights whole words when it goes by word | `by="word"`, `Hi you`: two letter pieces, `Hi` 0 and `you` 1 |
| starts the last piece within half a second, and takes a given stagger as it is | below |
| makes 0s of a duration or a delay that is no time | `duration={Number.NaN} delay={-1}`: both `0s` |
| leaves the words of right-to-left and joined scripts plain inline text | `Light`: `dir="ltr"`, and the word has `inline-block`. Rerendered as `عالم`: neither |
| takes the lights of the theme, and one colour for both | no `colors`: `-edge` is `coral` and `-body` is `deepen(cobalt, 90)`, both imported from `lib/glow.js`. `colors={["red"]}`: both `red` |

```tsx
it.each([
  [{ children: "Light" }, "0.03s"],
  [{ children: "a".repeat(100) }, "0.0051s"],
  [{ children: "one two three", by: "word" }, "0.08s"],
  [{ children: "a ".repeat(100), by: "word" }, "0.0051s"],
  [{ children: "a".repeat(100), stagger: 0.2 }, "0.2s"],
  [{ children: "Light", stagger: 0 }, "0s"],
] as [ComponentProps<typeof SplitText>, string][])(
  "starts the last piece within half a second, and takes a given stagger as it is: %#",
  (props, want) => {
    render(<SplitText {...props} />);
    expect(value("stagger")).toBe(want);
  },
);
```

- [ ] **Step 2: Run it.** `npx vitest run --project ui split-text` fails in every test but three of the contract's, which pass with nothing on the page: the CSS, StrictMode and accessibility. The contract says "No element with data-glowyx-split-text", because the stub draws nothing.
- [ ] **Step 3: Draw the pieces.** The two copies are §4.7's, with the classes in §6.1's table. The pieces come from one walk over the parts:

```tsx
/** Seconds from the first piece's start to the last one's, however long the text is. */
const maxSpread = 0.5;
const defaultStagger = { letter: 0.03, word: 0.08 } as const;

// In the component:
const { inline, parts } = useMemo(() => textPieces(text), [text]);

let count = 0;
const words = parts.map((part) => {
  // A space comes with the word after it. It shows only where it is underlined, as in a link.
  if (typeof part === "string") return { first: count, gap: part };
  const letters = by === "letter" ? part.letters : [part.text];
  const first = count;
  count += letters.length;
  return { first, letters };
});
const last = count - 1;
const step = stagger ?? Math.min(defaultStagger[by], maxSpread / Math.max(last, 1));
```

  A part with `letters` becomes a `[data-split-text-word]` holding a `[data-split-text-letter]` for each, numbered `first + l`. The others become a `[data-split-text-gap]`. No state and no `<style>` yet, but take `replay` out of `props`, or it lands on the `<span>`.
- [ ] **Step 4: Run it: it passes,** the contract included. Commit: `Cut Split Text into words and letters`.

#### When it plays

- [ ] **Step 5: Failing unit tests of the state.**

| Test | Does and asserts |
|---|---|
| is held off screen, plays when it is seen, and is done after its last letter | no `data-reveal`; `see(false)` → `armed`; `see(true)` → `playing`; `end` on the first letter changes nothing; on the last → `done` |
| is done at once when it ended before hydration | `setAnimations([])`, render → `done` |
| plays a text that arrives late, and shows another one at once | below |
| keeps the letters on their way when the text gets longer | `Light` → `Lights on`: the first five letters are the same elements. `end` on the fifth changes nothing; on the new last one → `done` |
| is done when a shorter text ends on a letter that has arrived | `Light that moves`; `setAnimations([])`; rerender as `Light` → `done`, with no `animationend` |
| plays again with a new key | `done`, then another `key`: no `data-reveal` |
| stays held on another element, and plays there | `render={<h1 />}`, `see(false)`, `render={<h2 />}`: an `H2`, still `armed`; `see(true)` → `playing` |
| shows all of its text when the link that holds it takes keyboard focus | below |
| has no data-reveal on the server | `renderToString(…)` doesn't match `/data-reveal="/` |

```tsx
it("plays a text that arrives late, and shows another one at once", () => {
  setAnimations([]);
  const { rerender } = render(<SplitText>{""}</SplitText>);
  expect(state()).toBe("done");
  expect(
    [...root().children].filter((el) => el.localName !== "style").map((el) => el.textContent),
  ).toEqual(["", ""]);
  setAnimations([{ animationName: "any" }]);
  rerender(<SplitText>Light</SplitText>);
  expect(state()).toBeNull();
  end(all("letter").at(-1));
  expect(state()).toBe("done");
  rerender(<SplitText>Another light</SplitText>);
  expect(state()).toBe("done");
});

it("shows all of its text when the link that holds it takes keyboard focus", () => {
  render(
    <a href="#x">
      <SplitText>Light</SplitText>
    </a>,
  );
  const link = screen.getByRole("link");
  vi.spyOn(link, "matches").mockImplementation(
    (s) => s === ":focus-visible" || Element.prototype.matches.call(link, s),
  );
  see(false);
  expect(state()).toBe("armed");
  act(() => link.focus());
  expect(state()).toBe("done");
  see(false);
  expect(state()).toBe("done");
});
```

  The stub of `matches` is needed because jsdom's own `:focus-visible` is no guide.
- [ ] **Step 6: Run it.** The first seven and the focus test fail with `data-reveal` missing: "expected null to be 'armed'", or "'done'". "Plays again with a new key" fails at its `done`. The last passes already, and is a pin.
- [ ] **Step 7: The state.** `const [state, settle] = useReveal(ref, { replay, subject: text ? 1 : 0 })`. The letter whose number is `last` gets `onAnimationEnd={settle}`. The effect for a shorter text is printed in §6.1; `[text, by, settle]` needs `biome-ignore lint/correctness/useExhaustiveDependencies`, because the first two aren't read in it.
- [ ] **Step 8: Run it, then see four of them fail for their own reason:**

| Break | Fails |
|---|---|
| `[settle]` in place of `[text, by, settle]` | is done when a shorter text… |
| no `subject` | plays a text that arrives late… |
| `subject: text` | the same test, at its last line |
| the word's `key` is its text | keeps the letters on their way… |

  Commit: `Play Split Text when it is seen`.

#### The light

- [ ] **Step 9: The scenes** in `e2e/fixture/effects/split-text.tsx`:

| Scene | Draws |
|---|---|
| `Headline` | a `<main>` with an `<h1>`: "Light that moves only while you can see it", and `<p data-testid="after">` below it |
| `Slow` | `color: rgb(0, 128, 0)`, 40 px. "Light that moves" with `delay={10}` and the colours `rgb(255, 0, 0)`, `rgb(0, 0, 255)`, and a button "Other colours" that makes them `["rgb(255, 255, 0)"]` |
| `Long` | `"light ".repeat(60)` |
| `Beside` | the texts of block B, each plain, by letter and by word |
| `Narrow` | 40 px, `overflowWrap: "break-word"`: "Donaudampfschifffahrtsgesellschaft", and `<a href="#story">` round "Read the story" |
| `Panel` | a `div` of 100 px with `overflow: "auto"`, holding a `div` of 2,000 px and then the effect |

- [ ] **Step 10: The failing browser spec,** `split-text.spec.ts`. It starts with `testEffectPage("split-text", open, { scene: "Headline" })`, block A and this:

```ts
/** How many pieces can't be seen. */
const hidden = (root: Locator) =>
  root.evaluate(
    (el) =>
      [...el.querySelectorAll("[data-split-text-copy] span")].filter((piece) => {
        const { opacity, visibility } = getComputedStyle(piece);
        return Number(opacity) < 0.99 || visibility === "hidden";
      }).length,
  );
```

  Block A also returns `top: el.getBoundingClientRect().top`. Not `transform`: a plain inline span has a computed `transform` too, and doesn't move.

| Test | Asserts |
|---|---|
| letters arrive in the first colour, cool through the second, and end in the text's own | below |
| new colours show at once, in mid-flight | `Slow`, "Other colours", then the first letter at 10,100 is `rgb(255, 255, 0)` |
| every letter of %s has arrived within 1.3 seconds | `Headline` and `Long`, not hydrated: the largest `endTime` of `getAnimations({ subtree: true })` is at most 1,320. The gap is rounded to a tenth of a millisecond, and a long text has hundreds |
| shows every letter without script | `Headline`, not hydrated: after 2 s `hidden(root)` is 0 |
| is finished from the start under reduced motion | `Slow`, not hydrated: `hidden(root)` is 0 at once |
| keeps to the system's colours when they are forced | skipped in WebKit, which has none. `Slow`: the letter at 10,100 has the colour of its `<p>`, and an opacity below 1 |
| moves nothing beside it, and no letter sideways | `Headline`: the `top` of `after` and the `left` of every letter are the same at the start and when `data-reveal` is `done` |
| puts every word where plain text has it, … | block B |
| is selected once, with its words whole | after `done`: `selectAllChildren` on the `<h1>` gives the sentence once; a double-click on the word "moves" gives `moves`. Trim both, because engines differ about the space |
| breaks a word that is wider than the screen, and keeps a link's line | `Narrow` at 320 px: `scrollWidth` is 320, and the three words in the link have `text-decoration-line: underline` |
| the copy for screen readers doesn't make the page taller from inside a panel | `Panel`: the page's `scrollHeight` is `innerHeight` |

```ts
test("letters arrive in the first colour, cool through the second, and end in the text's own", async ({
  page,
}) => {
  const root = await open(page, "Slow");
  const letter = root.locator("[data-split-text-letter]").first();
  expect(await at(letter, 0)).toMatchObject({ color: "rgb(255, 0, 0)", opacity: 0.003 });
  expect(await at(letter, 10_100)).toMatchObject({ color: "rgb(255, 0, 0)" });
  expect(await at(letter, 10_176)).toMatchObject({ color: "rgb(255, 0, 0)", opacity: 1 });
  expect(await at(letter, 10_201)).toMatchObject({ color: "rgb(0, 0, 255)", opacity: 1 });
  expect(await at(letter, 10_359)).toMatchObject({ color: "rgb(0, 0, 255)", opacity: 1 });
  expect(await at(letter, 10_800)).toMatchObject({ color: "rgb(0, 128, 0)", opacity: 1 });
  // Where it is drawn, not its computed transform: a plain inline span has one, and doesn't move.
  const word = root.locator("[data-split-text-word]").first();
  const low = await at(word, 0);
  expect(low.top - (await at(word, 10_640)).top).toBeCloseTo(16, 0); // .4em of 40 px
});
```

- [ ] **Step 11: Run it.** `npm run build`, then `npx playwright test split-text --project effects-chromium`. The three that take hold of a clock ("letters arrive…", "new colours…", "keeps to the system's colours…") fail with "It isn't animated", and both of "every letter of…" find no animations. The rest pass: the text stands there finished. They are pins, and step 13 shows that they work.
- [ ] **Step 12: The CSS.** §6.1 prints it whole. Write it as an array of strings joined with `""`, with the delay and the `:is(…)` list in constants, and put it in `<style {...{ href: "glowyx-split-text", precedence: "default" }}>` as the last child. Build and run the spec in all three projects.
- [ ] **Step 13: See the checks fail,** each in Chromium but the last:

| Change | Fails |
|---|---|
| `translateY(.4em)` becomes `translate(.4em)` | "moves nothing beside it…" |
| `[data-reveal=armed]` becomes `:not([data-reveal=done])` in the rule that hides the copy | "shows every letter without script" |
| `forced-color-adjust:none;` added to the letters' rule | "keeps to the system's colours…" |
| `dir:"ltr"` out | placement, right-to-left page |
| `inline-block` on every word, inline scripts too | placement, left-to-right page |
| the class `glowyx inline-block` on each letter | placement, all four |
| `max-w-full` out; then `[text-decoration:inherit]` out | "breaks a word that is wider…" |
| `select-none` out of the hidden copy | "is selected once…" |
| `inline-block` off the words of `Slow` | "letters arrive…", at the rise |
| `screen and (prefers-reduced-motion: no-preference)` becomes `screen` | "is finished from the start…", and the first check of `testEffectPage` |
| the letters take twice the duration | "every letter of…" |
| `relative` out of the root, **in Firefox**: Chromium and WebKit don't grow the page here | "the copy for screen readers…" |

  Commit: `Light Split Text from coral through cobalt`.

#### What every reveal promises

- [ ] **Step 14: The scenes** in `e2e/fixture/effects/reveal.tsx`, all with Split Text. "Gap" is a `div` of 1,500 px:

| Scene | Draws |
|---|---|
| `Top` | an `<h1>` of 60 px with `duration={3}`, under way while the page hydrates, and a short `<p>` |
| `Below` | a line of text, gap, `<h2>` with `data-testid="once"` on the effect, gap, `<h2>` with `replay` and `data-testid="again"`, gap, a `<section data-testid="panel">` of 200 px with `overflow: "auto"` that holds 600 px of space, the effect with `data-testid="inside"` and 200 px of space, gap |
| `Controls` | a line of text, gap, a button "Before the link", `<a href="#story">` round "Read the story" with `duration={3}`, gap, a button "Before the button", a button round "Start now" with `duration={3}`, gap |

- [ ] **Step 15: `reveal.spec.ts`,** with `const { open } = effectPage("reveal")`. The locator that `open` returns isn't for this page's scenes: use `getByTestId`. It takes `hidden` from step 10, and has no call of `testEffectPage`. The hook and the CSS exist by now, so these pass at once. **They are pins, and step 16 is what shows that they work.**

| Test | Asserts |
|---|---|
| on screen, nothing starts again when the page hydrates | below |
| below the fold it is held, plays from its start when it is seen, and stays | below |
| with replay it plays each time it comes back | `again`: `record` it, scroll to it and back to the top, twice. Without `done`, which it may reach on a slow machine, the states are `playing`, `armed`, `playing`, `armed` |
| a Tab to a link / a button below the fold shows all of its text at once | below. The link is skipped in WebKit, because Safari's Tab skips links |
| a mouse click cuts nothing short | "Start now": scroll to it, wait for `playing`, click: still `playing` |
| shows everything where there is no IntersectionObserver | an init script deletes it from `window`. `Below`, after 2 s: nothing is `armed` and `hidden` of `<main>` is 0 |
| prints what nobody has scrolled to yet | `Below`: three are `armed` and `hidden` is above 0. With `media: "print"` it is 0 |
| inside a panel it waits for the panel to scroll | the panel is in view: `inside` is still `armed` after 300 ms. Scroll the panel to its end: `done`, nothing hidden |
| a headline counts as painted at first paint | below, in Chromium only |

```ts
/** Keeps every state a reveal goes through from now on in `window.states`. */
const record = (root: Locator) =>
  root.evaluate((el) => {
    const states: string[] = [];
    Object.assign(window, { states });
    new MutationObserver(() => states.push(el.getAttribute("data-reveal") ?? "auto")).observe(el, {
      attributeFilter: ["data-reveal"],
    });
  });
const recorded = (page: Page) =>
  page.evaluate(() => (window as unknown as { states: string[] }).states);

test("on screen, nothing starts again when the page hydrates", async ({ page }) => {
  await page.addInitScript(() => {
    const clock: { at: number; hydrated: boolean }[] = [];
    Object.assign(window, { clock });
    const look = () => {
      const [animation] = document.querySelector("[data-split-text-letter]")?.getAnimations() ?? [];
      const hydrated = document.documentElement.hasAttribute("data-hydrated");
      if (animation) clock.push({ at: Number(animation.currentTime), hydrated });
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await open(page, "Top", { hydrate: 300 });
  await expect(page.locator("[data-glowyx-split-text]")).toHaveAttribute("data-reveal", "done");
  const clock = await page.evaluate(
    () => (window as unknown as { clock: { at: number; hydrated: boolean }[] }).clock,
  );
  expect(clock.filter(({ hydrated }) => !hydrated).length).toBeGreaterThan(0);
  expect(clock.filter(({ hydrated }) => hydrated).length).toBeGreaterThan(0);
  expect(clock.filter(({ at }, i) => at < (clock[i - 1]?.at ?? 0))).toEqual([]);
});

test("below the fold it is held, plays from its start when it is seen, and stays", async ({
  page,
}) => {
  await open(page, "Below");
  for (const id of ["once", "again", "inside"]) {
    await expect(page.getByTestId(id)).toHaveAttribute("data-reveal", "armed");
  }
  const root = page.getByTestId("once");
  // Read in the first frame that it plays in.
  const began = await root.evaluate(async (el) => {
    el.scrollIntoView({ block: "center" });
    while (el.getAttribute("data-reveal") !== "playing") await new Promise(requestAnimationFrame);
    const [animation] = el.querySelector("[data-split-text-letter]")?.getAnimations() ?? [];
    return {
      at: Number(animation?.currentTime),
      delay: Number(animation?.effect?.getComputedTiming().delay),
    };
  });
  expect(began.delay).toBe(150);
  expect(began.at).toBeLessThan(150);
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await hidden(root)).toBe(0);

  await record(root);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await root.evaluate((el) => {
    el.scrollIntoView({ block: "center" });
    // As a tab panel does: CSS would start an animation again that is still in the styles.
    el.style.display = "none";
    el.getBoundingClientRect();
    el.style.display = "";
  });
  await page.waitForTimeout(300);
  expect(await recorded(page)).toEqual([]);
  expect(await hidden(root)).toBe(0);
});

for (const [role, name] of [
  ["link", "Read the story"],
  ["button", "Start now"],
] as const) {
  test(`a Tab to a ${role} below the fold shows all of its text at once`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit" && role === "link", "Safari's Tab skips links");
    await open(page, "Controls");
    const control = page.getByRole(role, { name, exact: true });
    const root = control.locator("[data-glowyx-split-text]");
    await expect(root).toHaveAttribute("data-reveal", "armed");
    await page
      .getByRole("button", { name: `Before the ${role}` })
      .evaluate((el) => el.focus({ preventScroll: true }));
    await control.evaluate((el) => {
      const shown = new Promise<number>((resolve) => {
        el.addEventListener("focusin", () => {
          const start = performance.now();
          const look = () => {
            const pieces = [...el.querySelectorAll("[data-split-text-copy] span")];
            const waiting = pieces.some((piece) => {
              const { opacity, visibility } = getComputedStyle(piece);
              return Number(opacity) < 0.99 || visibility === "hidden";
            });
            if (waiting) requestAnimationFrame(look);
            else resolve(performance.now() - start);
          };
          requestAnimationFrame(look);
        });
      });
      Object.assign(window, { shown });
    });
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    expect(await page.evaluate(() => (window as unknown as { shown: number }).shown)).toBeLessThan(
      100,
    );
    await expect(root).toHaveAttribute("data-reveal", "done");
  });
}

test("a headline counts as painted at first paint", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "measured where the entry names its element");
  await open(page, "Top");
  await page.waitForTimeout(500);
  const found = await page.evaluate(
    () =>
      new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const [first] = performance.getEntriesByName("first-contentful-paint");
          const last = list.getEntries().at(-1) as
            | (PerformanceEntry & { element?: Element })
            | undefined;
          resolve({
            headline: Boolean(last?.element?.closest("[data-glowyx-split-text]")),
            late: Number(last?.startTime) - Number(first?.startTime),
          });
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
  expect(found).toEqual({ headline: true, late: 0 });
});
```

- [ ] **Step 16: Run it in all three projects, then see it fail** in Chromium. The first five changes are in `dist/hooks/use-reveal.js`:

| Change | Fails |
|---|---|
| `if (typeof IntersectionObserver !== "undefined" && …)` without its first half | "shows everything where there is no IntersectionObserver" |
| the listener for `focusin` out | both Tab tests |
| `.matches(":focus-visible")` out | "a mouse click cuts nothing short" |
| `setState("armed");` added before the observer is made, as in a reveal that waits for script | "on screen, nothing starts again…" |
| `observer.observe(element.parentElement ?? element)` | "inside a panel it waits…" |
| in the effect: `replay = true` as the default | "below the fold…", at what it recorded |
| in the effect: `replay` not passed to the hook | "with replay…" |
| in the effect: `--glowyx-split-text-hold:.15s` out | "below the fold…", at the delay |
| in the effect: the rule for `done` out | "below the fold…", at its last line |
| in the effect: `screen and` out | "prints what nobody has scrolled to yet" |
| in the effect: `opacity:.003` becomes `opacity:0` | "a headline counts as painted…" |

  Commit: `Test in browsers what every reveal promises`.

#### The docs

- [ ] **Step 17: The examples.** The page's HTML holds the effect 0 times while they are stubs, and 3 times after this step. `split-text-headline.tsx`:

```tsx
import { SplitText } from "glowyx-ui";

export default function SplitTextHeadline() {
  return (
    <div className="flex max-w-xl flex-col gap-4 text-center">
      <h2 className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
        <SplitText>Light that moves only while you can see it</SplitText>
      </h2>
      <p className="text-lg text-muted-foreground">
        <SplitText by="word" delay={0.35}>
          It arrives once, cools to ink, and then costs nothing.
        </SplitText>
      </p>
    </div>
  );
}
```

  `split-text-on-scroll.tsx`. It is the second example of its page, so it is below the fold without a scrolling panel:

```tsx
"use client";

import { Button, SplitText } from "glowyx-ui";
import { useState } from "react";

export default function SplitTextOnScroll() {
  const [plays, setPlays] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6">
      <h4 className="text-center font-extrabold font-stretch-expanded text-3xl tracking-tight">
        {/* Another key makes a new one, which plays from its start. */}
        <SplitText key={plays}>Seen for the first time</SplitText>
      </h4>
      <Button
        variant="outline"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPlays(plays + 1)}
      >
        Play again
      </Button>
    </div>
  );
}
```

- [ ] **Step 18: The note** `play-again` from the shared part, in `content/effects/split-text.ts`. Read the rest of the entry beside what you built. `npx vitest run --project docs` passes. Commit: `Show Split Text in the docs`.
- [ ] **Step 19: Finish** as in the shared part, with the slugs `split-text` and `reveal` for the browser run. The budget is 2,800 bytes.

---

### Task 6: Blur Text

Design §6.2, with §4.6 and §4.7. It is built like Split Text (§6.1), without letters: the section says so where the two are the same. Read §6.1's "Structure and values" and "Behaviour" too, but don't import from `split-text.tsx`.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/blur-text.tsx`; `apps/docs/src/examples/blur-text-hero-line.tsx`, `blur-text-all-at-once.tsx`
- Modify: `apps/docs/src/content/effects/blur-text.ts` (two notes)
- Create: `packages/ui/src/components/effects/blur-text.test.tsx`; `packages/ui/e2e/effects/blur-text.spec.ts`; `packages/ui/e2e/fixture/effects/blur-text.tsx`

**Interfaces:**
- Consumes: `useReveal`; `seconds`, `within`; `cobalt`, `coral`, `deepen`, `pickColors`; `TextChildren`, `textOf`, `textPieces`; `setAnimations`, `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `BlurText`, `BlurTextOwnProps`, `BlurTextProps`, as the stub has them. No other effect uses them.

**What the design leaves to you, and what is easy to get wrong:**
- **The gap prop** is `stagger ?? Math.min(0.08, 0.5 / Math.max(last, 1))`, where `last` is the index of the last word. `??`, not `||`: `stagger={0}` is a use of its own. `seconds` rounds to four decimals.
- **`softness` is a bare number** in the custom property: `within(softness, 0, 0.5, 0.1)`. The CSS multiplies it by `1em`.
- **A space takes the number of the word after it.** Words and spaces are keyed by their index, so that a word on its way carries on when the text changes. Biome wants its ignore comment directly above the `key` line, inside the tag.
- **No end frame and no fill `both`.** With them the filter stays on the word for good. `backwards`, and a start only.
- **`dir={inline ? undefined : "ltr"}`** on the visible copy, `data-reveal` left off for `auto`, and `<style>` as the last child of the root.

#### Words and state

- [ ] **Step 1: Failing unit tests of the structure,** in `blur-text.test.tsx`:

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { coral, cobalt, deepen } from "../../lib/glow.js";
import { BlurText } from "./blur-text.js";

testEffectContract({
  slug: "blur-text",
  render: (props) => <BlurText {...props}>Every word finds its edge</BlurText>,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-blur-text]") as HTMLElement;
const copy = () => root().querySelector("[data-blur-text-copy]") as HTMLElement;
const all = (piece: "word" | "gap") => [
  ...root().querySelectorAll<HTMLElement>(`[data-blur-text-${piece}]`),
];
const value = (name: string, el = root()) =>
  el.style.getPropertyValue(`--glowyx-blur-text-${name}`);
const state = () => root().getAttribute("data-reveal");
const see = (on: boolean) => act(() => triggerIntersection(root(), on));
const end = (el: Element | undefined) =>
  fireEvent.animationEnd(el as Element, { animationName: "glowyx-blur-text-focus" });
```

  `state`, `see` and `end`, and the imports they need, are for step 4: add them there.

  In `describe("BlurText")`, with `beforeEach(() => setAnimations([{ animationName: "any" }]))`, because jsdom answers "none" by default and the hook would take the reveal for finished:

| Test | Asserts |
|---|---|
| is read once, as the plain text | `<h1><BlurText>Hello {name}, {0}</BlurText></h1>`: the heading's name is `Hello Ana, 0`. The root's first child has that text, `sr-only` and `select-none`; the copy has `aria-hidden="true"` |
| draws exactly %s | `it.each`, `copy().textContent` equals the text: `"Light that  moves\nnow"`, `"state-of-the-art"`, `"10\u00a0km (really): é"`, `"عالم Hello"`, `"光が動く"`, `"👩‍🚀 ok"`, `""` |
| numbers its words, and gives a space the number of the word after it | `One two three`: words 0, 1, 2; gaps 1, 2 |
| starts the last word within half a second, and takes a given stagger as it is | `it.each`: three words `0.08s`; `"a ".repeat(100)` `0.0051s`; the same with `stagger={0.2}` `0.2s`; `stagger={0}` `0s`; one word `0.08s` |
| keeps softness between 0 and 0.5 | `it.each`: -1 → `0`, 9 → `0.5`, `NaN` → `0.1`, 0.2 → `0.2`, `undefined` → `0.1` |
| makes 0s of a duration or a delay that is no time | `duration={Number.NaN} delay={-1}`: both `0s` |
| leaves the words of right-to-left and joined scripts plain inline text | `Light`: `dir="ltr"`, and the word has `inline-block`. Rerendered as `عالم`: neither |
| takes the lights of the theme, and one colour for both | no `colors`: `-left` is `coral`, `-right` is `deepen(cobalt, 90)`. `colors={["red"]}`: both `red` |

- [ ] **Step 2: Run it.** `npx vitest run --project ui blur-text` fails in every test but three of the contract's, which pass with nothing on the page: the CSS, StrictMode and accessibility. The others say "No element with data-glowyx-blur-text".
- [ ] **Step 3: Draw the words.** The two copies are §4.7's, with the classes of Split Text's table in §6.1. The walk over the parts:

```tsx
/** Seconds from the first word's start to the last one's, however long the text is. */
const maxSpread = 0.5;
const defaultStagger = 0.08;

// In the component:
const { inline, parts } = useMemo(() => textPieces(text), [text]);

let count = 0;
const words = parts.map((part) =>
  typeof part === "string" ? { index: count, gap: part } : { index: count++, text: part.text },
);
const last = count - 1;
const step = stagger ?? Math.min(defaultStagger, maxSpread / Math.max(last, 1));
```

  Tell a word from a space by `text === undefined`, not by its truth. Leave `replay` out of `props`, or it lands on the `<span>`. Run it again: it passes. Commit: `Cut Blur Text into words`.
- [ ] **Step 4: Failing unit tests of the state.**

| Test | Does and asserts |
|---|---|
| is held off screen, plays when it is seen, and is done after its last word | `a b`: no `data-reveal`; `see(false)` → `armed`; `see(true)` → `playing`; `end` on the first word changes nothing; on the last → `done` |
| is done at once when it ended before hydration | `setAnimations([])`, render → `done` |
| plays a text that arrives late, and shows another one at once | `setAnimations([])`, an empty text → `done`. `setAnimations([{ animationName: "any" }])`, `Light` → no `data-reveal`; `end` on the last word → `done`; `Another light` → still `done` |
| keeps the words on their way when the text gets longer | `One two` → `One two three`: the first two words are the same elements, `end` on the second changes nothing, on the third → `done` |
| is done when a shorter text ends on a word that has arrived | `One two three`; `setAnimations([])`; `One` → `done`, with no `animationend` |
| plays again with a new key | `done`, then another `key`: no `data-reveal` |
| stays held on another element, and plays there | `render={<h1 />}`, `see(false)`, `render={<h2 />}`: an `H2`, still `armed`; `see(true)` → `playing` |
| shows all of its text when the link that holds it takes keyboard focus | below |
| has no data-reveal on the server | `renderToString(…)` doesn't match `/data-reveal="/` |

```tsx
it("shows all of its text when the link that holds it takes keyboard focus", () => {
  render(
    <a href="#x">
      <BlurText>Light</BlurText>
    </a>,
  );
  const link = screen.getByRole("link");
  vi.spyOn(link, "matches").mockImplementation(
    (s) => s === ":focus-visible" || Element.prototype.matches.call(link, s),
  );
  see(false);
  expect(state()).toBe("armed");
  act(() => link.focus());
  expect(state()).toBe("done");
  see(false);
  expect(state()).toBe("done");
});
```

  The stub of `matches` is needed because jsdom's own `:focus-visible` is no guide.
- [ ] **Step 5: Run it.** All but the last fail, because `data-reveal` is `null`. The last is a pin.
- [ ] **Step 6: The state.** `const [state, settle] = useReveal(ref, { replay, subject: text ? 1 : 0 })`. The last word has `onAnimationEnd={settle}`. A text that gets shorter is looked after here:

```tsx
// biome-ignore lint/correctness/useExhaustiveDependencies: a new text is what to look after
useEffect(() => {
  const all = ref.current?.querySelectorAll("[data-blur-text-word]");
  if (all?.[all.length - 1]?.getAnimations?.().length === 0) settle();
}, [text, settle]);
```

  Run it: it passes. Then see it fail: `[settle]` in place of `[text, settle]` fails "is done when a shorter text…"; no `subject` fails "plays a text that arrives late…", and `subject: text` fails its last line. Commit: `Play Blur Text when it is seen`.

#### The two lights

- [ ] **Step 7: The scenes** in `e2e/fixture/effects/blur-text.tsx`:

| Scene | Draws |
|---|---|
| `Line` | a `<main>` with an `<h1>`: "Every word arrives soft, then finds its edge", and a `<p>` below it |
| `Slow` | `color: rgb(0, 128, 0)`, 40 px. Three `<p>`, each with `delay={10}`: "Every word" with the colours `rgb(255, 0, 0)` and `rgb(0, 0, 255)`; "All of it at once" with `stagger={0}`; "Sharp" with `softness={0}` |
| `Beside` | the texts of block B, each plain and as Blur Text |
| `Below` | a line of text, 1,500 px of space, an `<h2>` with "Seen once", 1,500 px of space |

- [ ] **Step 8: The failing browser spec,** `blur-text.spec.ts`. It starts with `testEffectPage("blur-text", open, { scene: "Line" })`, block A, which here also returns `filter` and `textShadow`, and this:

```ts
/** The words that aren't sharp and whole. */
const unfinished = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("[data-blur-text-word]")].flatMap((word) => {
      const { filter, opacity, textShadow, visibility } = getComputedStyle(word);
      const done =
        filter === "none" && opacity === "1" && textShadow === "none" && visibility === "visible";
      return done
        ? []
        : [`${word.textContent}: ${filter}, ${opacity}, ${textShadow}, ${visibility}`];
    }),
  );
```

| Test | Asserts |
|---|---|
| a word comes into focus as its two lights meet | below |
| comes in at once with stagger 0, and unblurred with softness 0 | `Slow`, not hydrated: every animation of the second effect has the delay 10,000; the word of the third at 0 has the filter `blur(0px)` |
| every word is sharp within 1.3 seconds | `Line`, not hydrated: 15 animations, 8 words and 7 spaces; the largest `endTime` is at most 1,310 |
| no blur is left after two seconds, script: never / now | `Line`: after 2 s `unfinished(root)` is empty |
| is sharp from the start under reduced motion | `Slow`, not hydrated: `unfinished(root)` is empty at once |
| goes from soft to sharp in the system's colour when colours are forced | skipped in WebKit, which has none. `Slow`: the word at 10,100 has the colour of its `<p>`, no shadow, and a filter that starts with `blur` |
| puts every word where plain text has it, … | block B, with the slug `blur-text` |
| is held below the fold, prints whole, plays when it is seen, and stays | below |

```ts
test("a word comes into focus as its two lights meet", async ({ page }) => {
  const root = await open(page, "Slow");
  const word = root.locator("[data-blur-text-word]").first();
  const soft = await at(word, 0);
  // .1em of 40 px, and a light three times as far to each side.
  expect(soft).toMatchObject({ filter: "blur(4px)", opacity: 0.003 });
  expect(soft.textShadow).toMatch(
    /^rgb\(255, 0, 0\) -12px 0px 0px, rgb\(0, 0, 255\) 12px 0px 0px$/,
  );
  expect(soft.color).toMatch(/\/ 0\.04\)$/);
  expect((await at(word, 10_280)).opacity).toBe(1);
  expect(await at(word, 10_800)).toEqual({
    color: "rgb(0, 128, 0)",
    filter: "none",
    opacity: 1,
    textShadow: "none",
  });
});

test("is held below the fold, prints whole, plays when it is seen, and stays", async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await unfinished(root)).toHaveLength(2);
  await page.emulateMedia({ media: "print" });
  expect(await unfinished(root)).toEqual([]);
  await page.emulateMedia({ media: "screen" });
  await root.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(root).toHaveAttribute("data-reveal", "done");
  await root.evaluate((el) => {
    el.style.display = "none";
    el.getBoundingClientRect();
    el.style.display = "";
  });
  expect(await unfinished(root)).toEqual([]);
});
```

  Hiding the root and showing it again is what a tab panel does: CSS starts an animation again that is still in the styles.
- [ ] **Step 9: Run it.** `npm run build`, then `npx playwright test blur-text --project effects-chromium`. "A word comes into focus…" and "goes from soft to sharp…" fail with "It isn't animated", "comes in at once…" finds no delay, "every word is sharp…" counts 0 animations in place of 15, and "is held below the fold…" finds no word hidden. The rest pass, because the text stands there finished. They are pins.
- [ ] **Step 10: The CSS.** §6.2 prints it whole. Write it as an array of strings joined with `""`, and put it in `<style {...{ href: "glowyx-blur-text", precedence: "default" }}>` as the last child. Build and run the spec in all three projects. "No blur is left" matters most in WebKit.
- [ ] **Step 11: See the checks fail** in Chromium:

| Change | Fails |
|---|---|
| `to{filter:blur(1px)}` added to the keyframes, and `both` in place of `backwards` | "no blur is left…, script: never" |
| the rule for `done` out | "is held below the fold…", at its last line |
| `screen and` out | the same test, in print |
| twice the duration in the words' rule | "every word is sharp within 1.3 seconds" |
| `stagger ||` in place of `stagger ??` | "comes in at once with stagger 0…" |
| `forced-color-adjust:none;` added to the words' rule | "goes from soft to sharp…" |
| `dir:"ltr"` out | placement, right-to-left page |
| `inline-block` on every word, inline scripts too | placement, left-to-right page |
| `screen and (prefers-reduced-motion: no-preference)` becomes `screen` | "is sharp from the start…", and the first check of `testEffectPage` |

  Commit: `Bring Blur Text into focus`.

#### The docs

- [ ] **Step 12: The examples.** The page's HTML holds the effect 0 times while they are stubs, and twice after this step. `blur-text-hero-line.tsx`:

```tsx
import { BlurText } from "glowyx-ui";

export default function BlurTextHeroLine() {
  return (
    <div className="flex max-w-xl flex-col gap-4 text-center">
      <h2 className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
        <BlurText>Every word arrives soft, then finds its edge</BlurText>
      </h2>
      <p className="text-lg text-muted-foreground">
        The line below it is plain text, and never moves.
      </p>
    </div>
  );
}
```

  `blur-text-all-at-once.tsx`, at 28 px:

```tsx
import { BlurText } from "glowyx-ui";

export default function BlurTextAllAtOnce() {
  return (
    <blockquote className="max-w-lg text-center text-[1.75rem] leading-snug">
      <BlurText stagger={0} duration={1.2}>
        Good light is the kind you only notice when it goes out.
      </BlurText>
    </blockquote>
  );
}
```

- [ ] **Step 13: Two notes** in `content/effects/blur-text.ts`: `play-again` from the shared part, and the one that §6.2 asks for under "Small text":

```ts
{
  id: "size",
  title: "Size",
  text: "Use it at 28 px and up. Below 20 px the two lights overlap and look like bad printing: light a paragraph up with Split Text by word.",
},
```

  Read the rest of the entry beside what you built. `npx vitest run --project docs` passes. Commit: `Show Blur Text in the docs`.
- [ ] **Step 14: Finish** as in the shared part. The budget is 2,700 bytes.

---

### Task 7: Animated List

Design §6.3, with §4.6. The section describes the script in prose, so its code is here. Its difficulty is order: several things happen in one commit, and each reads what another writes.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/animated-list.tsx`; `apps/docs/src/examples/animated-list-activity-feed.tsx`, `animated-list-feature-list.tsx`
- Modify: `apps/docs/src/content/effects/animated-list.ts` (one note)
- Create: `packages/ui/src/components/effects/animated-list.test.tsx`; `packages/ui/e2e/effects/animated-list.spec.ts`; `packages/ui/e2e/fixture/effects/animated-list.tsx`

**Interfaces:**
- Consumes: `useReveal`, `useAttach`, `useReducedMotion`; `seconds`; `cobalt`; `setAnimations`, `setReducedMotion`, `recordAnimate`, `triggerIntersection`, `triggerResize`, `MockResizeObserver`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `AnimatedList`, `AnimatedListOwnProps`, `AnimatedListProps`, as the stub has them. No other effect uses them.

**What the design leaves to you, and what is easy to get wrong:**
- **Only marked children are items.** Read them with `list.children` and `data-animated-list-item`. The `<style>` is the root's first child, so that `last:` on an item is right, and in React 18 it stays there.
- **`data-reveal` shows `done` as well,** although no rule of this effect reads it: §4.6 leaves it off for `auto` only.
- **The caller's style wins over ours on an item:** `{ [ORDER]: …, ...element.props.style }`.
- **The role** depends on `render`: `"ul"` when it isn't given, `render.type` when it is an element, nothing when it is a function. The key `role` is left out of our props when the caller has one.
- **The contract's own list has `role="list"` from the caller.** It renders the effect as a `<section>` and wants every attribute kept, but our role is for `<ul>` and `<ol>` only. Give it as below, and leave the shared test alone.
- **`Element.animate` and `getAnimations` can be missing.** Call both with `?.`.

#### Items, numbers and roles

- [ ] **Step 1: Failing unit tests.** `animated-list.test.tsx` starts:

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Fragment, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  MockResizeObserver,
  recordAnimate,
  setAnimations,
  setReducedMotion,
  triggerIntersection,
  triggerResize,
} from "../../../test/observers.js";
import { AnimatedList, type AnimatedListProps } from "./animated-list.js";

testEffectContract({
  slug: "animated-list",
  render: (props) => (
    <AnimatedList role="list" {...props}>
      <li>Ana joined the team</li>
      <li>Version 2 is live</li>
    </AnimatedList>
  ),
});

const enter = "glowyx-animated-list-enter";
const root = () =>
  document.querySelector<HTMLElement>("[data-glowyx-animated-list]") as HTMLElement;
const items = () => [...root().querySelectorAll<HTMLElement>("li")];
const see = (on: boolean) => act(() => triggerIntersection(root(), on));
const named = (mark: "late" | "entered") =>
  items()
    .filter((el) => el.hasAttribute(`data-animated-list-${mark}`))
    .map((el) => el.textContent);
const orders = () => items().map((el) => el.style.getPropertyValue("--glowyx-animated-list-order"));
const arrive = () => {
  for (const el of items()) fireEvent.animationEnd(el, { animationName: enter });
};
const list = (names: string, props: AnimatedListProps = {}) => (
  <AnimatedList {...props}>
    {[...names].map((name) => (
      <li key={name}>{name}</li>
    ))}
  </AnimatedList>
);
```

  `arrive`, `see` and the imports that nothing uses yet are for steps 4 and 8: add them there.

  In `describe("AnimatedList")`, with `beforeEach(() => setAnimations([{ animationName: enter }]))` and `afterEach(() => vi.restoreAllMocks())`:

| Test | Asserts |
|---|---|
| numbers its items in gaps that shrink | `list("abcd")`: `0`, `1`, `1.875`, `2.641`, and none is `entered` |
| starts the last of 300 items within eight staggers | the largest number is at most 8 |
| leaves items their own ref, class, style and handlers, inside a fragment too | a loose text, a keyed `Fragment` with one `<li>` that has all four, and a second `<li>`: the four work, and the two are `0` and `1` |
| shows a component that drops our props, and leaves it alone | a component that draws `<li>{name}</li>` is there without the mark, and the `<li>` after it has it |
| numbers an inner list by itself | an Animated List inside an item: `0`, `1`, `0`, `1` |
| ends with its last item, for last: to find | `root().lastElementChild` is the last item |
| says it is a list, unless it is another element or the caller says what it is | `role` is `list` for the default and for `render={<ol />}`, missing for `render={<div />}`, and `log` with `role="log"` |
| makes its times safe, and is cobalt by default | `delay` -1 → `0s`, `duration` `NaN` → `0s`, `stagger` 0.1 → `0.1s`; `-color` is `cobalt` |

- [ ] **Step 2: Run it.** `npx vitest run --project ui animated-list` fails in every test but three of the contract's, which pass with nothing on the page: the CSS, StrictMode and accessibility. The others say "No element with data-glowyx-animated-list".
- [ ] **Step 3: Mark the items:**

```tsx
const ORDER = "--glowyx-animated-list-order";
const maxOrder = 8;

type ItemProps = { style?: CSSProperties | undefined; children?: ReactNode };

/** When the item at `index` starts, in staggers: 0, 1, 1.875, 2.641… and never past `maxOrder`. */
function orderOf(index: number): string {
  return String(Number((maxOrder * (1 - (1 - 1 / maxOrder) ** index)).toFixed(3)));
}

/** Marks each item, looking inside fragments. Text and other loose nodes pass through. */
function markItems(children: ReactNode, counter: { index: number }): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    const element = child as ReactElement<ItemProps>;
    if (element.type === Fragment) {
      return cloneElement(element, undefined, markItems(element.props.children, counter));
    }
    return cloneElement(element, {
      "data-animated-list-item": "",
      style: { [ORDER]: orderOf(counter.index++), ...element.props.style },
    } as Partial<ItemProps>);
  });
}
```

  The root is a `<ul>` with `glowyx relative` and the four custom properties of §6.3. Take `replay` out of `props`, or it lands on the element. Run it again: it passes, the contract included. Commit: `Number the items of an Animated List`.

#### Entering

- [ ] **Step 4: Failing unit tests.**

| Test | Does and asserts |
|---|---|
| marks the items that ended before hydration, whatever else moves in them | `setAnimations([{ animationName: "spin" }])`: both items are `entered` |
| lets a new item in at once, and leaves the others their numbers | below |
| lets a new page of items in, in order | `ab` → `xy`: both late, `0` and `1` |
| lets the first items of an empty list in, in order | none → `ab`: both late, `0` and `1` |
| takes no item for a new one in StrictMode | in `StrictMode`, `ab`: none late, none entered. Then `zab`: only `z` is late |
| does not play again on another element | `ab`, then `render={<ol />}`: both `entered`, none late. Then `zab` in the `<ol>`: only `z` is late |
| stays held on another element | `ab`, `see(false)`, `setAnimations([])`, `render={<ol />}`: none is `entered` |
| begins anew when it is held again | below |
| shows an item that focus goes into, and calls the handlers of the caller | a button in the second item takes focus: only that item is `entered`. `animationend` with our name from the button, and with `spin` from the first item, change nothing; with our name from the first item, it is `entered`. The caller's `onFocus` ran once and `onAnimationEnd` three times |
| shows every item when the control that holds it takes focus | the list, as a `<span>`, in a button whose `matches` is stubbed to say `:focus-visible`: `see(false)`, focus the button: both `entered` |

```tsx
it("lets a new item in at once, and leaves the others their numbers", () => {
  const { rerender } = render(list("abc"));
  const [a] = items();
  rerender(list("zabc"));
  expect(items()[1]).toBe(a);
  expect(named("late")).toEqual(["z"]);
  expect(orders()).toEqual(["0", "0", "1", "1.875"]);
  rerender(list("yxzabc"));
  expect(named("late")).toEqual(["y", "x", "z"]);
  expect(orders()).toEqual(["0", "1", "0", "0", "1", "1.875"]);
});

it("begins anew when it is held again", () => {
  const { rerender } = render(list("abc", { replay: true }));
  see(true);
  rerender(list("zabc", { replay: true }));
  arrive();
  expect(named("entered")).toEqual(["z", "a", "b", "c"]);
  see(false);
  expect([named("entered"), named("late")]).toEqual([[], []]);
  expect(orders()).toEqual(["0", "1", "1.875", "2.641"]);
  rerender(list("yzabc", { replay: true }));
  expect(named("late")).toEqual([]);
  expect(orders()).toEqual(["0", "1", "1.875", "2.641", "3.311"]);
  fireEvent.focus(items()[2] as Element);
  rerender(list("xyzabc", { replay: true }));
  expect(named("entered")).toEqual(["a"]);
  see(true);
  expect(root()).toHaveAttribute("data-reveal", "playing");
});
```

- [ ] **Step 5: Run it.** No item has a mark, so all fail but "stays held on another element", which asks for none. That one is a pin, and step 7 shows that it works.
- [ ] **Step 6: The marks.** Outside the component:

```tsx
const LATE = "data-animated-list-late";
const ENTERED = "data-animated-list-entered";
const ENTER = "glowyx-animated-list-enter";

// The server has no layout, and React 18 warns about useLayoutEffect there.
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

function itemsOf(list: HTMLElement): HTMLElement[] {
  return (Array.from(list.children) as HTMLElement[]).filter((child) =>
    child.hasAttribute("data-animated-list-item"),
  );
}

/** These items have arrived: nothing may play them again. */
function finish(items: HTMLElement[]): void {
  for (const el of items) el.setAttribute(ENTERED, "");
}

const isEntering = (animation: Animation) => (animation as CSSAnimation).animationName === ENTER;

interface Place {
  left: number;
  top: number;
  /** The order the item entered with. React writes a new one when another is put above it. */
  order: string;
}
```

  In the component, in this order. The first effect takes marks off, and the second reads what is left:

```tsx
const ref = useRef<HTMLElement>(null);
const root = useRef<HTMLElement | null>(null);
const places = useRef<Map<HTMLElement, Place> | null>(null);
const observer = useRef<ResizeObserver | null>(null);
const reducedMotion = useReducedMotion();
const [state] = useReveal(ref, { replay });
const held = state === "armed";

// Before the effect below, which reads the marks.
useBrowserLayoutEffect(() => {
  if (!ref.current) return;
  const items = itemsOf(ref.current);
  if (state === "done") finish(items);
  // Held is a new beginning.
  if (state === "armed") {
    for (const el of items) {
      el.removeAttribute(LATE);
      el.removeAttribute(ENTERED);
    }
  }
}, [state]);

// After every commit, before paint: what was added, and what moved to make room for it.
useBrowserLayoutEffect(() => {
  const list = ref.current;
  if (!list) return;
  const items = itemsOf(list);
  // Another `render` makes new copies of items that were here already.
  if (root.current !== null && root.current !== list) {
    places.current = null;
    if (!held) finish(items);
  }
  root.current = list;

  const old = places.current;
  let added = 0;
  const orders = items.map((el, i) => {
    const from = old?.get(el);
    if (held || !old) return held ? orderOf(i) : el.style.getPropertyValue(ORDER);
    if (from) return from.order;
    el.setAttribute(LATE, "");
    return orderOf(added++);
  });
  items.forEach((el, i) => {
    el.style.setProperty(ORDER, orders[i] as string);
  });

  const keys = old && [...old.keys()];
  if (old && keys?.length === items.length && items.every((el, i) => el === keys[i])) {
    items.forEach((el, i) => {
      (old.get(el) as Place).order = orders[i] as string;
    });
    return;
  }

  const now = new Map<HTMLElement, Place>();
  items.forEach((el, i) => {
    now.set(el, { left: el.offsetLeft, top: el.offsetTop, order: orders[i] as string });
    if (!old?.has(el)) observer.current?.observe(el);
  });
  for (const el of keys ?? []) if (!now.has(el)) observer.current?.unobserve(el);
  places.current = now;
  if (old && !held && !reducedMotion) makeRoom(list, items, old, now);
});

const attach = useCallback((list: HTMLElement) => {
  // Items that ended before hydration can't tell us so. A held list has no animations to ask about.
  if (list.getAttribute("data-reveal") !== "armed") {
    finish(
      itemsOf(list).filter((el) => el.getAnimations && !el.getAnimations().some(isEntering)),
    );
  }
  if (typeof ResizeObserver === "undefined") return undefined;
  const sizes = new ResizeObserver(() => {
    for (const [el, place] of places.current ?? []) {
      place.left = el.offsetLeft;
      place.top = el.offsetTop;
    }
  });
  for (const el of [list, ...itemsOf(list)]) sizes.observe(el);
  observer.current = sizes;
  return () => {
    sizes.disconnect();
    observer.current = null;
  };
}, []);
useAttach(ref, attach);
```

  The call of `makeRoom` and the `reducedMotion` it reads belong to step 10: leave them out until then. The observer is in here already, because `useAttach` has one clean-up for both.

  The root's own handlers, which `mergeProps` runs beside the caller's:

```tsx
onAnimationEnd: (event: AnimationEvent<HTMLElement>) => {
  const target = event.target as HTMLElement;
  if (event.animationName === ENTER && target.parentElement === event.currentTarget) {
    finish([target]);
  }
},
onFocus: (event: FocusEvent<HTMLElement>) => {
  finish(itemsOf(event.currentTarget).filter((el) => el.contains(event.target)));
},
```

  - **The order of the numbers** is asked of `places`, not of the element: by the time the effect runs, React has written the new ones.
  - **While the list is held,** every item is numbered by its place and none is late.
  - **`root.current` starts as `null`,** so the first commit and StrictMode's second run are not "another element".
  - **`attach` doesn't mark a held list.** It runs again when `render` changes, and a held item has no animation to ask about.
- [ ] **Step 7: Run it: it passes.** Then see it fail, one at a time:

| Break | Fails |
|---|---|
| number every item by its place, always | "lets a new item in at once…" |
| never `finish` on another element | "does not play again on another element" |
| always `finish` there, held or not | "stays held on another element" |
| `attach` without its question about `armed` | the same test |
| don't take the marks off in `armed`; then take them off at every commit | "begins anew…": just after `see(false)`, then at the item that took focus |
| any animation counts as entering | "marks the items that ended…" |

  Commit: `Let new items into an Animated List`.

#### Making room

- [ ] **Step 8: Failing unit tests.** jsdom has no layout, so the tests bring one:

```tsx
/** Lays every list out as rows of 50 px, from `top` px below the top of the window. */
function layOut(top: number) {
  const row = (el: HTMLElement) => items().indexOf(el);
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return row(this) * 50;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(50);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, top, 300, 500),
  );
}
```

| Test | Does and asserts |
|---|---|
| slides the others from where they were | `layOut(100)`, `abc`, the same again: no call of `animate`. `zabc`: `a`, `b`, `c` move, the first from `0px -50px` to `0px 0px`, with `{ duration: 450, easing: "cubic-bezier(.2,.7,.2,1)", composite: "add" }` |
| moves nothing for an item added above what is on screen | below |
| moves nothing for one added in the middle, above what is on screen | `layOut(-200)`, `abcdef` → `azbcdef`: no call |
| slides items that change places | `ab` → `ba`: `b` from `0px 50px`, `a` from `0px -50px`, none late |
| closes the gap when an item goes | `abc` → `bc`: `b` and `c` move |
| slides only the items on screen | 300 items at `layOut(0)`, one on top: `Math.ceil(window.innerHeight / 50)` calls |
| slides nothing under reduced motion | `setReducedMotion(true)`, one on top: no call, four items |
| works without Element.animate | without `recordAnimate()`: one on top throws nothing |
| starts from where a grown item has put the others | below |
| watches the size of each item while it is there | the elements of all `MockResizeObserver.instances` are the root, `a`, `b`. After `ab` → `zb`: the root, `b`, `z` |

```tsx
it("moves nothing for an item added above what is on screen", () => {
  layOut(-20);
  const made = recordAnimate();
  const { rerender } = render(list("abc"));
  rerender(list("zabc"));
  expect(made).toHaveLength(0);
  // Now the first difference comes after "a", which ends at 30: that is on screen.
  rerender(list("zaybc"));
  expect(made.map((m) => m.target.textContent)).toEqual(["b", "c"]);
});

it("starts from where a grown item has put the others", () => {
  layOut(100);
  const made = recordAnimate();
  const { rerender } = render(list("ab"));
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return items().indexOf(this) * 50 + (this.textContent === "b" ? 80 : 0);
  });
  act(() => triggerResize(items()[0] as Element, 300, 130));
  rerender(list("zab"));
  expect(
    made.map((m) => [m.target.textContent, (m.keyframes as Keyframe[])[0]?.translate]),
  ).toEqual([
    ["a", "0px -50px"],
    ["b", "0px -50px"],
  ]);
});
```

- [ ] **Step 9: Run it.** Those that expect a call of `animate` get an empty list. Six fail. "Moves nothing for one added in the middle…", "slides nothing under reduced motion", "works without Element.animate" and "watches the size of each item…" pass already, and step 11 shows that they work.
- [ ] **Step 10: The move.** `makeRoom` stands above the component, after `visibleTop` from §6.3, and the layout effect calls it last:

```tsx
/** Slides the items that are not where they were, unless the browser holds the rows in place itself. */
function makeRoom(
  list: HTMLElement,
  items: HTMLElement[],
  old: Map<HTMLElement, Place>,
  now: Map<HTMLElement, Place>,
): void {
  // Read after the items' offsets: by then the browser has adjusted the scroll.
  const origin = list.getBoundingClientRect().top + list.clientTop - list.scrollTop;
  const edge = visibleTop(list);
  const before = [...old.keys()];
  const first = items.findIndex((el, i) => el !== before[i]);
  const above = items[(first < 0 ? items.length : first) - 1];
  if (above ? origin + above.offsetTop + above.offsetHeight <= edge : origin < edge) return;
  for (const [el, to] of now) {
    const from = old.get(el);
    if (!from || (from.top === to.top && from.left === to.left)) continue;
    const seen = (top: number) =>
      origin + top < window.innerHeight && origin + top + el.offsetHeight > edge;
    if (!seen(from.top) && !seen(to.top)) continue;
    // "add", so that a second insertion carries on from wherever the first one has got to.
    el.animate?.(
      [{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0px 0px" }],
      { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)", composite: "add" },
    );
  }
}
```

- [ ] **Step 11: Run it: it passes.** Then see it fail:

| Break | Fails |
|---|---|
| `return` for `origin < edge` out | "moves nothing for an item added above…" |
| only `origin < edge` as the question, whatever is above | the same test, at its second half |
| `!above && origin < edge` as the question | "moves nothing for one added in the middle…" |
| new items aren't observed | "watches the size of each item…" |
| only the root is observed | the same test, and "starts from where a grown item…" |
| `!reducedMotion` out | "slides nothing under reduced motion" |
| `el.animate(` in place of `el.animate?.(` | "works without Element.animate" |

  Commit: `Make room for new items without a jump`.

#### In browsers

- [ ] **Step 12: The scenes** in `e2e/fixture/effects/animated-list.tsx`. A row is 60 px high with `box-sizing: border-box`, a border and a white background; the lists have no margin, padding or markers:

| Scene | Draws |
|---|---|
| `Feed` | a button "Add", and a grid with a gap of 12 px of four `<Card render={<li />}>`, "Row 1" to "Row 4". "Add" puts the next number on top |
| `Slow` | two rows, `delay={10}`, `color="rgb(255, 0, 0)"` |
| `Hundreds` | 300 plain `<li>` |
| `Below` | a button "Before", 1,500 px of space, nine rows, the eighth holding a button "Open", 1,500 px of space |
| `LongInPage` | a fixed button "Add", 300 px of space, 40 rows with `data-testid="row-<n>"`. "Add" puts `row-0` on top |
| `LongInItself` | the same rows in a list with `height: 300`, `overflow: "auto"` and `data-testid="rows"`, 300 px down the page |
| `LongInPanel` | the same rows, after 100 px of space, in a `div` like that with `data-testid="panel"` |
| `Fixed` | a list with `height: 400` and `overflow: "hidden"`: "First" and "Second" (`data-testid="second"`). "More" makes the first 80 px higher; "Add" puts one on top |

- [ ] **Step 13: The failing spec,** `animated-list.spec.ts`. It starts with `testEffectPage("animated-list", open, { scene: "Feed" })` and block A, which here returns `filter`, `opacity` and `transform` of the root's first `<li>`. Its helpers:

```ts
const opacities = (root: Locator) =>
  root.locator("li").evaluateAll((all) => all.map((el) => Number(getComputedStyle(el).opacity)));

/** Presses `button`, and gives where `item` is before it and in each of the next frames. */
const follow = (item: Locator, button: string, frames = 40) =>
  item.evaluate(
    async (el, { button, frames }) => {
      const control = [...document.querySelectorAll("button")].find(
        (b) => b.textContent === button,
      );
      const before = el.getBoundingClientRect().top;
      control?.click();
      const tops: number[] = [];
      for (let i = 0; i < frames; i++) {
        await new Promise(requestAnimationFrame);
        tops.push(el.getBoundingClientRect().top);
      }
      return { before, tops };
    },
    { button, frames },
  );

/** Every animation of the page has ended. */
const atRest = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length),
    )
    .toBe(0);

/** Clicks "Add" and gives the animations of `item` once React has drawn the new list. */
const add = (item: Locator) =>
  item.evaluateHandle(async (el) => {
    [...document.querySelectorAll("button")].find((b) => b.textContent === "Add")?.click();
    await new Promise((resolve) => setTimeout(resolve));
    return el.getAnimations();
  });
```

  After a click from script, React draws in a later task. So `add` waits for one before it asks for the animations.

| Test | Asserts |
|---|---|
| an item rises over its light, and keeps nothing of it | `Slow`. At 0: opacity .003, `matrix(1, 0, 0, 1, 0, 12)`, and a filter that matches `/^drop-shadow\(.* 0\.45\) 0px 4px 16px\)$/`. At 10,280: the same filter, opacity 1. At 10,700: `none`, 1, `none` |
| has no light when colours are forced, and still arrives | skipped in WebKit, which has none. At 0: opacity .003, and the filter's colour has an alpha of 0 |
| three hundred items have settled within 1.35 seconds | `Hundreds`, not hydrated: 300 animations, and the largest `endTime` is at most 1,350 |
| shows every item without script, and at once under reduced motion | `Feed`, not hydrated, after 2 s: all 1. `Slow` under reduced motion: all 1 at once |
| the others move over for an item put on top | `Feed`, at rest: in the first frame after "Add", Row 1 is between its old place and 72 px below. At rest again, it is there, with `translate: none` |
| a second item on top of a moving list makes nothing jump | below |
| something above the list that grows doesn't count as a move | put a `div` of 100 px before the list, then "Add": Row 1 moves from `0px -72px`, one row and a gap, and not from further |
| under reduced motion an item is simply there, and nothing slides | "Add": Row 1 is 72 px lower in each of the next 3 frames, and all opacities are 1 |
| is held below the fold, prints whole, plays when it is seen, and stays | `Below`: `armed`, nine times 0; in print nine times 1. Scroll to it: `playing`. At rest, set `display: none` on the root, read its box, and show it again: nine times 1 |
| a Tab into the eighth item of a held list shows it at once | `Below`: focus "Before", press Tab. In the first frame after `focusin` the eighth item has opacity 1 |
| %s: a row that people read stays put when one is added above | below, three times |
| an item that grew is where the next one starts from | `Fixed`: "More", wait 200 ms, then follow "Second" through "Add": it is never more than .5 px above where it was, and in the first frame it has gone less than its 60 px |

```ts
test("a second item on top of a moving list makes nothing jump", async ({ page }) => {
  const root = await open(page, "Feed");
  await atRest(page);
  const old = root.locator("li", { hasText: "Row 1" });
  /** Holds the animation at `index` at `ms`, and gives where the item is then. */
  const hold = (index: number, ms: number) =>
    old.evaluate(
      (el, { index, ms }) => {
        const animation = el.getAnimations()[index];
        if (!animation) throw new Error(`No animation ${index}`);
        animation.pause();
        animation.currentTime = ms;
        return el.getBoundingClientRect().top;
      },
      { index, ms },
    );
  await add(old);
  const before = await hold(0, 100);
  await add(old);
  expect(await hold(1, 0)).toBeCloseTo(before, 0);
});

// Each time the list begins 150 px above the top of what scrolls.
for (const [scene, scroller, top] of [
  ["LongInPage", "html", 450],
  ["LongInItself", "[data-testid=rows]", 150],
  ["LongInPanel", "[data-testid=panel]", 250],
] as const) {
  test(`${scene}: a row that people read stays put when one is added above`, async ({ page }) => {
    await open(page, scene);
    await page.locator(scroller).evaluate((el, y) => el.scrollTo(0, y), top);
    await atRest(page);
    const { before, tops } = await follow(page.getByTestId("row-6"), "Add");
    await expect(page.getByTestId("row-0")).toHaveCount(1);
    expect(before).toBeGreaterThan(0);
    expect(tops.filter((top) => Math.abs(top - before) > 1)).toEqual([]);
  });
}
```

- [ ] **Step 14: Run it.** `npm run build`, then `npx playwright test animated-list --project effects-chromium`. "An item rises…" and "has no light…" fail with "It isn't animated", "three hundred items…" counts 0, and "is held below the fold…" finds nine times 1. Making room works already, because it is script: those are pins until step 16.
- [ ] **Step 15: The CSS.** §6.3 prints it whole. Write it as an array of strings joined with `""`, in `<style {...{ href: "glowyx-animated-list", precedence: "default" }}>`, as the **first** child of the root. Build and run the spec in all three projects. If a row in the three long lists moves in WebKit, look at whether its version has scroll anchoring before you change the code: without it, one step is what the design promises.
- [ ] **Step 16: See the checks fail** in Chromium:

| Change | Fails |
|---|---|
| `composite:"replace"` | "a second item on top…" |
| the two lines from `const above` to `return` out; then `visibleTop` answers 0 | the three long lists; then the panel and the list that scrolls by itself |
| only the root is observed | "an item that grew…" |
| `relative` out of the root's class | "something above the list that grows…" |
| `onFocus` out | "a Tab into the eighth item…" |
| the forced-colours rule out; then only its `!important` | "has no light…" |
| `index` in place of the formula in `orderOf` | "three hundred items…" |
| the call of `makeRoom` out | "the others move over…" |
| the rule for held items without its `[data-reveal=armed]` | "shows every item without script…" |
| `finish` out of `onAnimationEnd` | "is held below the fold…", at its last line |
| `screen and` out | the same test, in print |
| `!reducedMotion` out | "under reduced motion…" |

  Commit: `Light each item of an Animated List from behind`.

#### The docs

- [ ] **Step 17: The examples.** The page's HTML holds the effect 0 times while they are stubs, and twice after this step. `animated-list-activity-feed.tsx`. It keeps six events, so the page below it stops moving after three clicks:

```tsx
"use client";

import { AnimatedList, Button, Card } from "glowyx-ui";
import { useState } from "react";

const events = [
  "Ana joined the team",
  "Version 2 is live",
  "Ben closed 14 issues",
  "Chloé approved the budget",
  "The nightly backup finished",
];

export default function AnimatedListActivityFeed() {
  // The newest first. Each number is an event's own, so it makes a good key.
  const [shown, setShown] = useState([2, 1, 0]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Button
        variant="outline"
        size="sm"
        className="self-center"
        onClick={() =>
          setShown(([newest = 0, ...rest]) => [newest + 1, newest, ...rest].slice(0, 6))
        }
      >
        Add an event
      </Button>
      <AnimatedList aria-live="polite" className="flex flex-col gap-3">
        {shown.map((id) => (
          <Card key={id} render={<li />} className="px-4 py-3 text-sm">
            {events[id % events.length]}
          </Card>
        ))}
      </AnimatedList>
    </div>
  );
}
```

  `animated-list-feature-list.tsx`. **It has no `"use client"`, on purpose:** it is the check that §6.3 asks for, that items sent by a Server Component are marked too.

```tsx
import { AnimatedList, Card } from "glowyx-ui";

const features = [
  { title: "Starts without JavaScript", text: "The first animation is in the page's own CSS." },
  { title: "Stays a list", text: "Screen readers count its items and read them all." },
  { title: "Makes room", text: "Add an item, and the others slide out of its way." },
];

export default function AnimatedListFeatureList() {
  return (
    <AnimatedList color="var(--glow-2)" className="flex w-full max-w-sm flex-col gap-4">
      {features.map(({ title, text }) => (
        <Card key={title} render={<li />} className="gap-1 px-5 py-4 text-sm">
          <p className="font-semibold">{title}</p>
          <p className="text-muted-foreground">{text}</p>
        </Card>
      ))}
    </AnimatedList>
  );
}
```

- [ ] **Step 18: Count the marked items** in the same HTML:

```
node -p "require('node:fs').readFileSync('apps/docs/out/docs/components/animated-list/index.html', 'utf8').split('data-animated-list-item=').length - 1"
```

  It prints 6, three for each example. 3 would mean that the items of the second arrive as lazy elements that nothing unwraps. Then say in the docs that the list must be drawn from a Client Component, make the example one, and correct the sentence on Server Components in the design's §6.3, in the same commit.
- [ ] **Step 19: The note** `play-again` from the shared part, in `content/effects/animated-list.ts`, after the two that are there. Read the rest of the entry beside what you built. `npx vitest run --project docs` passes. Commit: `Show Animated List in the docs`.
- [ ] **Step 20: Finish** as in the shared part. The budget is 2,900 bytes.

---

### Tasks 8 to 12: what the five text effects share

Typewriter, Count Up, Scramble Text, Shimmer Text and Rotating Text share no file, so what their tests have in common is here once. **Each task copies the parts it names into its own files.** Let `npx biome check --write` wrap the long lines.

**Block A: the start of a unit test file,** written for Scramble Text:

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection } from "../../../test/observers.js";
import { ScrambleText } from "./scramble-text.js";

testEffectContract({
  slug: "scramble-text",
  render: (props) => <ScrambleText {...props}>Hi, il</ScrambleText>,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-scramble-text]") as HTMLElement;
/** The copy people see. */
const visible = () => root().querySelector<HTMLElement>("[aria-hidden]") as HTMLElement;
/** One of its custom properties, on the root or on a piece. */
const read = (el: HTMLElement, name: string) =>
  el.style.getPropertyValue(`--glowyx-scramble-text-${name}`);

// Without a running animation, a reveal is done as soon as it is mounted.
beforeEach(() => setAnimations([{ animationName: "any" }]));
```

**Block B: helpers of a browser spec.** Copy those that the task names:

```ts
const running = (root: Locator) =>
  root.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
  );

/** What somebody gets who selects a line and copies it. */
const copied = (line: Locator) =>
  line.evaluate((el) => {
    getSelection()?.selectAllChildren(el);
    return String(getSelection()).replace(/\s+/g, " ").trim();
  });

/** Notes where these elements are in every frame, from the first one on. Call it before `open`. */
const watch = (page: Page, selector: string) =>
  page.addInitScript((selector) => {
    const places = new Set<string>();
    Object.assign(window, { places });
    const look = () => {
      if (document.readyState !== "loading") {
        const boxes = [...document.querySelectorAll(selector)].map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x, y, width, height];
        });
        places.add(JSON.stringify(boxes));
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, selector);

/** In how many different places they have been. */
const places = (page: Page) =>
  page.evaluate(() => (window as unknown as { places: Set<string> }).places.size);

/** How far each character of an element is from the right edge of its paragraph. */
const characters = (page: Page, selector: string) =>
  page.locator(selector).evaluate((line) => {
    const right = line.closest("p")?.getBoundingClientRect().right ?? Number.NaN;
    const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const found: number[] = [];
    while (texts.nextNode()) {
      const { length } = texts.currentNode as Text;
      for (let i = 0; i < length; i++) {
        const range = document.createRange();
        range.setStart(texts.currentNode, i);
        range.setEnd(texts.currentNode, i + 1);
        found.push(right - range.getBoundingClientRect().right);
      }
    }
    return found;
  });

/** Expects an effect's characters where plain text has them, within 2 px. */
async function expectPlainOrder(page: Page, selector: string): Promise<void> {
  const [ours, plain] = [await characters(page, selector), await characters(page, "[data-plain]")];
  expect(ours).toHaveLength(plain.length);
  ours.forEach((place, i) => {
    expect(Math.abs(place - (plain[i] ?? Number.NaN)), `character ${i}`).toBeLessThanOrEqual(2);
  });
}

/** When the page first showed something, and when it showed its largest text, in ms. */
const paints = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ first: number; largest: number }>((resolve) => {
        new PerformanceObserver((list) =>
          resolve({
            first: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
            largest: list.getEntries().at(-1)?.startTime ?? Number.NaN,
          }),
        ).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
```

**Five things that are easy to get wrong in these specs:**
- **A state that lasts under a second is waited for in the page,** frame by frame. An assertion looks only every .5 s.
- **To look at one moment, open the scene with `hydrate: "never"`,** then restart and stop its animations: `display: none` and back gives new ones, `pause()` each, and set `currentTime`. An animation that has ended is no longer in `getAnimations()`, so a second look has to restart them too.
- **Forced colours are set with `test.use({ forcedColors: "active" })`** in a `describe`, not on an open page. WebKit has none, so that `describe` is skipped there, by the engine's name.
- **A waiting letter isn't transparent.** It has .2% of its colour, so its computed `color` ends in `0.002)`. The pattern `/ 0\.00\d*\)$/` finds it in all three engines.
- **A line of several words with `width: max-content` also needs `white-space: nowrap`.** In Firefox the width can be a fraction of a pixel short, and the line wraps.

**In the docs' previews the text is a `<p>` in heading type,** `font-extrabold font-stretch-expanded text-4xl tracking-tight`, as in the examples of Aurora and Gradient Text. The page around the preview has an `h1` of its own, and the docs' smoke test looks for exactly one. The "Usage" snippets keep the `h1`.

**Seeing the browser checks fail.** They load the built package. So change one thing in `packages/ui/dist/components/effects/<slug>.js`, run the one test with `-g`, read the failure, and build again. Every task has a table of such changes. Those for `testEffectPage`:

| Change in the built file | What fails |
|---|---|
| `(prefers-reduced-motion: no-preference)` out of the last `@media` line | "nothing runs under reduced motion…" |
| in a continuous effect, `useRunning(ref, …)` as `true` | "stands still while it is scrolled away" |
| in a continuous effect, `data-paused` out of the root's attributes | the same, and "paused holds everything still…" |

**Finishing an effect.** The docs entry of each is final since Task 4b. Read it beside what you built, and change it only where it says something the effect doesn't do, or where the task adds a note. The last step of each task runs these, all from the repository's root:

```
git grep -n "stub: milestone 6" -- "*<slug>*"            finds nothing
npm run build                                            the effect is in its size budget
npx playwright test <slug> --project effects-chromium --project effects-firefox --project effects-webkit
npx playwright test cost --project effects-chromium -g <slug>      passes, and is no longer skipped
npx playwright test scope --project package              every piece with a class of ours has our mark
npm run registry:check                                   the copied file installs, builds and lints
npm run verify
```

---

### Task 8: Typewriter

Design §6.4, with §4.4 to §4.7. Everything that moves is CSS; the script only says which text and which phase it is.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/typewriter.tsx`; `apps/docs/src/examples/typewriter-headline.tsx`, `typewriter-several-texts.tsx`
- Create: `packages/ui/src/components/effects/typewriter.test.tsx`; `packages/ui/e2e/effects/typewriter.spec.ts`; `packages/ui/e2e/fixture/effects/typewriter.tsx`
- Modify: `apps/docs/src/content/effects/typewriter.ts` (one note)

**Interfaces:**
- Consumes: `useReveal`, `RevealState`; `useSpeed`, `useRunning`, `pausedValue`; `safeSeconds`, `seconds`; `cobalt`, `coral`, `deepen`, `pickColors`; `cutInOrder`, `rightToLeft`; `setAnimations`, `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `Typewriter`, `TypewriterOwnProps`, `TypewriterProps`.

**What the design leaves to you.** The order of the values matters, because each uses the ones before it:

```tsx
const texts = typeof text === "string" ? [text] : text;
const several = texts.length > 1;
const subject = texts.join("\n");
const { rate, stopped } = useSpeed(speed, paused);
const [state, settle] = useReveal(ref, { replay: replay && !several, subject });
const running = useRunning(ref, stopped);
const [now, setNow] = useState<Now>({ subject, step: 0, phase: "type" });
const index = several ? now.step % texts.length : 0;
const goesOn = several && (loop || index < texts.length - 1);
const next = follow(now, { subject, stopped, state, goesOn });
if (next !== now) setNow(next);

const current = texts[index] ?? "";
const { ltr, pieces, ticks, letters } = useMemo(() => plan(current), [current]);
const tick = Math.min(1 / 24, 3 / ticks) / rate;
const rest = Math.ceil(0.6 / tick);
const stay = safeSeconds(interval);
/** The first text is being typed: the reveal decides, and `delay` counts. */
const first = now.step === 0 && now.phase === "type";
const wait = first ? safeSeconds(delay) : 0;
```

- On the root: `"data-reveal": first && state !== "auto" ? state : undefined` and `"data-paused": first ? undefined : pausedValue(stopped, running)`.
- On the clock: `` key={`${subject}:${now.step}`} `` and `data-phase={now.phase === "hold" && !goesOn ? "whole" : now.phase}`. Its handler returns unless `event.target === event.currentTarget`: the letters' `animationend` events pass through it by the dozen.
- `data-caret` is on the root only when `caret` is true. The caret alone at the start is a letter without text, and carries `data-rtl` if the first piece does.
- `data-typewriter-final` is there only for several texts with `loop={false}`. Its inner `dir` is `rightToLeft.test(end) ? undefined : "ltr"`, where `end` is the last text.
- `goesOn` is read in the handler of the render it belongs to, so `loop` can change at any time.

- [ ] **Step 1: The failing unit tests.** Block A with `<Typewriter text={["ab", "cd"]} {...props} />` and `continuous: "after-first"`; `afterEach` joins the imports from Vitest. Then these helpers:

```tsx
/** The span whose own animation is the clock. */
const clock = () => root().querySelector<HTMLElement>("[data-phase]") as HTMLElement;
const letters = () => [...clock().querySelectorAll<HTMLElement>("[data-typewriter-letter]")];
/** The clock comes to its end. */
const tick = () => fireEvent.animationEnd(clock());
/** Phase and text, such as "type ab". */
const now = () => `${clock().dataset.phase} ${clock().textContent}`;
const onScreen = (is: boolean) => act(() => triggerIntersection(root(), is));
const tab = (state: DocumentVisibilityState) => {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  fireEvent(document, new Event("visibilitychange"));
};
afterEach(() => void Reflect.deleteProperty(document, "visibilityState"));
```

| Test | Asserts |
|---|---|
| "says the whole text once, and types exactly that" | `text="Hi, you"`: `.sr-only` has "Hi, you", `clock()` too, and there are 8 letters, the first one empty. With `text={["ab", "cd"]}` `.sr-only` has "ab, cd"; with `label="Names"` it has "Names" |
| "names its heading once" | inside an `h1`, `getByRole("heading", { name: "Hi, you" })` |
| "types, erases and types the next one" | `now()` is "type ab"; `fireEvent.animationEnd` on a letter changes nothing; after `tick()` "erase ab"; after another "type cd"; after two more "type ab" |
| "times each phase" | `["ab", "cd"]`: `total` is `2.4167s`, then `0.3542s` in `erase`. `text="Hi, you"`: `2.4333s`. `delay={1}` adds 1 s to the first text's `total` and to no other, and `--glowyx-typewriter-delay` is `0s` from the first `erase` on |
| "shows the text whole while it is paused, and holds it before going on" | in `erase`, with `paused`: "hold ab" and `data-paused="asked"`. Without it again, on screen: "hold ab", `total` `2s`, no `data-paused`; after `tick()` "erase ab" |
| "is whole from the first render when it starts paused" | `renderToString` with `paused` has `data-phase="hold"` and `data-paused="asked"`; without, `data-phase="type"`, and the HTML doesn't contain `data-paused="`, with the quotation mark: the CSS in it names the attribute too |
| "waits off screen from the second text on" | after `onScreen(true)` and two `tick()`s: no `data-paused`; after `onScreen(false)` it is `""`; back on screen, in a hidden tab (`tab("hidden")`) it is `""` too, and absent again when the tab is shown |
| "goes on where the first text ended before the script came" | `setAnimations([])` before rendering: "hold ab" and no `data-reveal`. After `onScreen(false)`: "type ab" and `data-reveal="armed"` |
| "stops on the last text without a loop" | `loop={false}`: `[data-typewriter-final]` has "cd". After typing "cd", whose last letter has `data-last="rest"`, `tick()` gives "whole cd", and another changes nothing. With `loop` on after that: "hold cd", then "erase cd" |
| "never holds for less than a clock can say" | `interval={0}` and `interval={Number.NaN}`: a `hold` after a pause has `total` `0.001s` |
| "stops for breath only before a space" | `text="Version 0.2.0 is out. Get it"`: exactly one letter after the first has a `--glowyx-typewriter-for` other than 1 and "", it is ".", and the value is 10 |
| "goes faster in a long text, and twice as fast at speed 2" | two letters: `tick` `0.0417s`, with `speed={2}` `0.0208s`. 200 letters: `0.0144s` and `0.0072s`, and `total` is `4.6s` and `3.1s` |
| "takes any number of colours" | `colors={["red"]}`: `front` and `light` are both `red` |
| "starts again with a new text" | in `erase`, `text={["ef", "gh"]}`: "type ef" |
| "types one text again when it comes back, if replay is set" | one text with `replay`: `onScreen(true)`, `tick()`: `data-reveal="done"`; `onScreen(false)`: `armed`; `onScreen(true)`: `playing`. The same after `paused` was on and off again. With several texts, `replay` changes nothing: `onScreen(true)`, two `tick()`s, and `onScreen(false)` gives "type cd" with `data-paused=""` |
| "keeps an accent, an emoji and an Arabic word in one piece" | `text="né a👩‍👧!"`: the pieces are "n", "é", " ", "a👩‍👧!". `text="مرحبا 12"`: "مرحبا", " ", "12", and no `dir` on the span around them |
| "stands with nothing to type" | `text=""` and `text={[]}`: one letter, without text; `total` `1.9333s` |
| "is one text when the list has one" | `text={["a"]}`: no `[data-typewriter-size]`, and `tick()` gives `data-reveal="done"` |
| "has no caret when it is told so" | `caret={false}`: no `data-caret` |
| "keeps a link's underline under every piece" | with two texts, the root, the visible copy and the clock have the class `[text-decoration:inherit]` |

- [ ] **Step 2: Run it.** `npx vitest run --project ui typewriter` fails: the stub draws nothing, so the contract says "No element with data-glowyx-typewriter". Three of the contract's tests pass with nothing on the page: the CSS, StrictMode and accessibility.
- [ ] **Step 3: Write the component** in the frame of §4.2, with the CSS, `plan` and `follow` of §6.4. Run again: all pass. `npm run lint && npm run typecheck` pass. Commit: `Add Typewriter`.
- [ ] **Step 4: The scenes,** `e2e/fixture/effects/typewriter.tsx`:

```tsx
import { Typewriter } from "glowyx-ui";
import { useState } from "react";

const texts = ["teams", "side projects", "you"];

export function Headline() {
  return (
    <h1>
      <Typewriter text="Light that moves, then holds still." />
    </h1>
  );
}

/** Quick enough that a whole round takes under three seconds. */
export function Cycle() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <h1 data-line="">
        Built for <Typewriter text={texts} speed={2} interval={0.3} paused={paused} />{" "}
        <i data-beside="">today</i>
      </h1>
      <p data-beside="">The next line</p>
    </>
  );
}

export function Ends() {
  return (
    <h1 data-line="">
      Built for <Typewriter text={texts} speed={2} interval={0.3} loop={false} />
    </h1>
  );
}

const below = { paddingTop: "150vh", paddingBottom: "100vh" };

export function Below() {
  return (
    <div style={below}>
      <Headline />
    </div>
  );
}

export function CycleBelow() {
  return (
    <div style={below}>
      <Cycle />
    </div>
  );
}

// The mark at the end goes to the wrong side when the direction is wrong.
const arabic = "وصلنا 12,480.50 طلبا اليوم!";

export function Arabic() {
  return (
    <div dir="rtl" lang="ar" style={{ fontSize: 40 }}>
      <p>
        <Typewriter text={arabic} />
      </p>
      <p data-plain="">{arabic}</p>
    </div>
  );
}
```

- [ ] **Step 5: The spec,** `e2e/effects/typewriter.spec.ts`, with all of block B after its first lines:

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("typewriter");
testEffectPage("typewriter", open, { scene: "Cycle", continuous: true });

const sentence = "Light that moves, then holds still.";
const phase = (root: Locator) => root.locator("[data-phase]");

/** Waits for a text of a cycle, frame by frame in the page: an assertion looks only every .5 s, and can miss it. */
const reaches = (root: Locator, text: string, phase = "") =>
  root.evaluate(
    async (el, { text, phase }) => {
      const now = () => el.querySelector<HTMLElement>("[data-phase]");
      while (now()?.textContent !== text || (phase && now()?.dataset.phase !== phase)) {
        await new Promise(requestAnimationFrame);
      }
    },
    { text, phase },
  );

/** The letters that can be seen now, joined up. */
const seen = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("[data-phase] [data-typewriter-letter]")]
      .filter((letter) => !/ 0\.00\d*\)$/.test(getComputedStyle(letter).color))
      .map((letter) => letter.textContent)
      .join(""),
  );

/** How many carets can be seen. */
const carets = (root: Locator) =>
  root.evaluate(
    (el) =>
      [...el.querySelectorAll("[data-phase] [data-typewriter-letter]")].filter(
        (letter) => Number(getComputedStyle(letter, "::after").opacity) > 0,
      ).length,
  );

/** Starts every animation again and stops it at `seconds`. */
const seek = (root: Locator, seconds: number) =>
  root.evaluate((el, at) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = at * 1000;
    }
  }, seconds);

test("types in order, with one caret at any moment", async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  // 8 ticks of 1/24 s for the caret alone, 1 for each letter, 5 more after the comma.
  for (const [seconds, text] of [
    [0.2, ""],
    [0.35, "L"],
    [1.03, "Light that moves,"],
    [1.2, "Light that moves,"],
    [1.28, "Light that moves, "],
    [1.97, sentence],
  ] as const) {
    await seek(root, seconds);
    expect(await seen(root), `${seconds} s`).toBe(text);
    expect(await carets(root), `${seconds} s`).toBe(1);
  }
});

test("a letter lands in coral, turns cobalt in one step, and cools to ink", async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  // As pixels: engines write the same colour in different ways.
  const rgb = (colour: string) =>
    root.evaluate((el, colour) => {
      const probe = document.createElement("i");
      probe.style.color = colour;
      el.append(probe);
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      context.fillStyle = getComputedStyle(probe).color;
      probe.remove();
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    }, colour);
  const letter = root.locator("[data-typewriter-letter]").nth(1);
  for (const [after, colour] of [
    [0.02, "var(--glowyx-typewriter-front)"],
    [0.07, "var(--glowyx-typewriter-front)"],
    [0.085, "var(--glowyx-typewriter-light)"],
    [0.7, "currentColor"],
  ] as const) {
    await seek(root, 8 / 24 + after);
    const found = await rgb(await letter.evaluate((el) => getComputedStyle(el).color));
    (await rgb(colour)).forEach((channel, i) => {
      expect(Math.abs(channel - (found[i] ?? Number.NaN)), `${after} s`).toBeLessThanOrEqual(8);
    });
  }
});

test("types without script, stays, and is copied once", async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  expect(await seen(root)).toBe(sentence);
  expect(await carets(root)).toBe(0);
  expect(await copied(page.locator("h1"))).toBe(sentence);
});

test("nothing beside it moves while it goes round", async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-typewriter]");
  const cycle = await open(page, "Cycle", { hydrate: 300 });
  await reaches(cycle, "you");
  await reaches(cycle, "teams");
  expect(await places(page)).toBe(1);
  // One text that wraps: its later lines are in place from the first frame.
  await page.setViewportSize({ width: 320, height: 640 });
  const one = await open(page, "Headline", { hydrate: 300 });
  await expect.poll(() => seen(one)).toBe(sentence);
  expect(await places(page)).toBe(1);
});

test("waits below the fold, then types, with the closing blink last", async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await seen(root)).toBe("");
  expect(await root.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "playing");
  const blink = await root.evaluate(
    (el) =>
      el
        .getAnimations({ subtree: true })
        .find((a) => (a as CSSAnimation).animationName === "glowyx-typewriter-rest")
        ?.effect?.getComputedTiming().progress,
  );
  expect(blink, "the blink has not begun").toBeNull();
  await expect(root).toHaveAttribute("data-reveal", "done", { timeout: 6000 });
  expect(await seen(root)).toBe(sentence);
  // Seen once is enough.
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(200);
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("paused at any moment leaves the whole text, still and without a caret", async ({ page }) => {
  const root = await open(page, "Cycle");
  for (let i = 0; i < 9; i++) {
    await page.waitForTimeout(130 + i * 20);
    await page.getByRole("button", { name: "Pause motion" }).click();
    await expect(root).toHaveAttribute("data-paused", "asked");
    expect(await seen(root), `pause ${i}`).toBe(await phase(root).textContent());
    expect([await running(root), await carets(root)], `pause ${i}`).toEqual([0, 0]);
    await page.getByRole("button", { name: "Resume motion" }).click();
  }
});

test("where nothing moves, a cycle shows its first text and an ending one its last", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Cycle");
  expect(await copied(page.locator("[data-line]"))).toBe("Built for teams today");
  await open(page, "Ends");
  expect(await copied(page.locator("[data-line]"))).toBe("Built for you");
});

test("prints the text a cycle is on, whole", async ({ page }) => {
  const root = await open(page, "Cycle");
  await reaches(root, "side projects", "erase");
  await page.emulateMedia({ media: "print" });
  expect(await seen(root)).toBe(await phase(root).textContent());
});

test("goes on when the page wakes up after the first text", async ({ page }) => {
  const root = await open(page, "Cycle", { hydrate: 1200 });
  await expect(phase(root)).toHaveText("side projects");
  // Below the fold nobody has seen the first text yet, so it is typed when it is seen.
  const below = await open(page, "CycleBelow", { hydrate: 1200 });
  await expect(below).toHaveAttribute("data-reveal", "armed");
  await expect(phase(below)).toHaveText("teams");
  await below.scrollIntoViewIfNeeded();
  await expect(below).toHaveAttribute("data-reveal", "playing");
  await expect(phase(below)).toHaveText("side projects");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`types its last text where it will stand, ${dir}`, async ({ page }) => {
    const root = await open(page, "Ends", { dir });
    await expect(phase(root)).toHaveAttribute("data-phase", "whole", { timeout: 6000 });
    const box = (piece: string) =>
      root.locator(piece).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const { left, right, top } = range.getBoundingClientRect();
        return [left, right, top];
      });
    const typed = await box("[data-phase] > span");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const final = await box("[data-typewriter-final] > span");
    typed.forEach((side, i) => {
      expect(Math.abs(side - (final[i] ?? Number.NaN))).toBeLessThan(1);
    });
  });
}

test("Arabic words stay joined and in order, with a number between them", async ({ page }) => {
  await open(page, "Arabic", { hydrate: "never" });
  await expectPlainOrder(page, "[data-phase]");
});

test("counts as painted from the start, though its letters still wait", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit doesn't count text this faint");
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  const { first, largest } = await paints(page);
  expect(largest).toBeLessThanOrEqual(first + 50);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("shows whole text and no caret", async ({ page }) => {
    const one = await open(page, "Headline");
    expect([await seen(one), await carets(one), await running(one)]).toEqual([sentence, 0, 0]);
    const several = await open(page, "Cycle");
    expect([await seen(several), await carets(several), await running(several)]).toEqual([
      "teams",
      0,
      0,
    ]);
  });
});
```

- [ ] **Step 6: Run it** after `npm run build`, in all three projects. It passes. Commit: `Test Typewriter in three engines`.
- [ ] **Step 7: See the browser checks fail,** one change at a time:

| Change in the built file | What fails |
|---|---|
| `5` as `0` in `pauseAfter` | "types in order…", at 1.2 s |
| `animation-timing-function:step-end` out of the `.01%` step | "a letter lands in coral…", at .07 s |
| the sizers drawn for the current text only: `[current].map` for `texts.map` | "nothing beside it moves…" |
| the rule for `[data-reveal=armed] *`, up to `{animation:none!important}`, out | "waits below the fold…" and "paused at any moment…" |
| the delay out of the rule for `[data-last=rest]::after` | "waits below the fold…", at the blink |
| the rule that shows `data-typewriter-final` out | "where nothing moves…", at "you" |
| `@media screen and` as `@media` | "prints the text a cycle is on…" |
| in `follow`, the line for `state === "done"` out | "goes on when the page wakes up…" |
| `dir: "ltr"` on the span with `data-phase` | "types its last text where it will stand, rtl" |
| `dir: "ltr"` on the span inside it, whatever the text | "Arabic words stay joined…" |
| `and (forced-colors: none)` out | "shows whole text and no caret" |

- [ ] **Step 8: The two examples.**

```tsx
import { Typewriter } from "glowyx-ui";

export default function TypewriterHeadline() {
  return (
    <p className="text-center font-extrabold font-stretch-expanded text-4xl tracking-tight">
      <Typewriter text="Light that moves, then holds still." />
    </p>
  );
}
```

  `typewriter-several-texts.tsx`, `TypewriterSeveralTexts`, is `"use client"`, with the state and the button of `aurora-hero.tsx`. The button comes last, in a `div` with `className="flex flex-col items-center gap-6"`, below this:

```tsx
<p className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
  Glowyx is for{" "}
  <Typewriter text={["landing pages", "dashboards", "side projects"]} paused={paused} />
</p>
```

  Then the note, in `notes` of the effect's entry:

```ts
{
  id: "play-again",
  title: "Playing it again",
  text: "One text plays once. Give the component a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `delay` or lower `speed`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
},
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px. Commit: `Show Typewriter in the docs`.
- [ ] **Step 9: Finish,** with the commands under "Finishing an effect". The budget is 4,400 B.

---

### Task 9: Count Up

Design §6.5, with §4.4 to §4.6 and §4.8. `plan` gives every place its rows; CSS plays them.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/count-up.tsx`; `apps/docs/src/examples/count-up-big-number.tsx`, `count-up-stat-cards.tsx`
- Create: `packages/ui/src/components/effects/count-up.test.tsx`; `packages/ui/e2e/effects/count-up.spec.ts`; `packages/ui/e2e/fixture/effects/count-up.tsx`
- Modify: `apps/docs/src/content/effects/count-up.ts` (one note)

**Interfaces:**
- Consumes: `useReveal`; `useFormatLocale`; `safeSeconds`, `seconds`; `cobalt`, `deepen`; `setAnimations`, `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `CountUp`, `CountUpOwnProps`, `CountUpProps`.

**What the design leaves to you.** The state, in this order:

```tsx
const [span, setSpan] = useState<Span>({ value, from, moving: false });
const key = `${span.from}>${span.value}`;
const [state, settle] = useReveal(ref, { replay, subject: key });
// Not seen yet, or waiting to be seen again: it counts from the props, whatever came before.
const other = span.moving || !Object.is(span.value, value) || !Object.is(span.from, from);
if (state === "armed" && other) setSpan({ value, from, moving: false });

const resolved = useFormatLocale(locale);
const options = JSON.stringify(format);
const formatter = useMemo(
  () => new Intl.NumberFormat(resolved, options === undefined ? undefined : JSON.parse(options)),
  [resolved, options],
);
const count = Math.max(1, Math.round((safeSeconds(duration) * 1000) / 33));
const { cells, numbers } = useMemo(() => plan(span, count, formatter), [span, count, formatter]);
const wait = span.moving ? 0 : safeSeconds(delay);

// A new value counts on from the number on screen, which the running reel knows.
useEffect(() => {
  if (Object.is(span.value, value)) return;
  const reel = ref.current
    ?.getAnimations?.({ subtree: true })
    .find((each) => (each as CSSAnimation).animationName === "glowyx-count-up-reel");
  // NaN without a reel, which makes the comparison below false.
  const row = Math.floor((Number(reel?.currentTime) - wait * 1000) / 33);
  setSpan(
    row < numbers.length - 1
      ? { value, from: numbers[Math.max(row, 0)] ?? span.from, moving: row > 0 || span.moving }
      : { value, from: span.value, moving: false },
  );
}, [value, span, numbers, wait]);
```

- `Object.is`, and not `===`: with `value={NaN}` a plain comparison is never equal, and the state would be set for ever.
- `--glowyx-count-up-rows` is `numbers.length`, and `--glowyx-count-up-delay` is `seconds(wait)`.
- `data-reel` is `column.map((glyph, row) => (row > settle ? "" : glyph)).join("\n")`.
- The digit that settles last is the first cell with the greatest `settle`. Only it has an `onAnimationEnd`, which calls `settle()` when `event.animationName` is `glowyx-count-up-ink`: its reel ends inside it too, and earlier.
- The run of cells with `core` is contiguous. What `Intl` writes before and after it stays outside the `isolate-override` span.

- [ ] **Step 1: The failing unit tests.** Block A with `<CountUp value={12480} {...props} />` and no option. Helpers:

```tsx
const cells = () => [...root().querySelectorAll<HTMLElement>("[data-count-up-cell]")];
const rowsOf = (cell: HTMLElement) =>
  (cell.querySelector<HTMLElement>("[data-count-up-reel]")?.dataset.reel ?? "").split("\n");
/** The number that a row shows. A place that never changes has no reel, but counts here too. */
const shows = (row: number) => {
  const places = [...(visible().querySelector("[dir=ltr]")?.children ?? [])] as HTMLElement[];
  const glyphs = places.map((place) =>
    place.matches("[data-count-up-cell]") && row <= Number(read(place, "settle"))
      ? rowsOf(place)[row] || "0"
      : place.firstChild?.textContent,
  );
  return Number(glyphs.join("").replace(/\D/g, ""));
};
```

| Test | Asserts |
|---|---|
| "ends on exactly what Intl writes" | `it.each` over 0; 7; 12480; -42; 0.384 as a percentage; 12480.5 in USD with `en-US`, `de-DE`, `ar-EG` and `hi-IN`; 12400 compact; 5 with `minimumIntegerDigits: 3`: `visible().textContent` and `.sr-only` equal `new Intl.NumberFormat(locale, format).format(value)` |
| "each place ends on its own glyph" | for the same values, in every cell the last row that isn't empty is the cell's text; also `value={5} from={500} format={{ minimumIntegerDigits: 3 }}`, whose three are 0, 0, 5 |
| "starts slowly, runs, and slows into the end" | 12480: `rows` is 46; rows 0, 4, 10, 25, 40 and 45 show 0, 0, 785, 7471, 12330 and 12480 |
| "lights up a place when the count gets there" | 12480: `blank` of the six cells is 31, 11, 11, 7, 5 and 0; the last has no `data-unlit`, the comma's is "," and the others' "0" |
| "cools the comma with the digit after it" | `settle` of the comma and of the "4" are both 41. `from={12480} value={12490}` has two cells, "9" and "0", so the comma has no reel |
| "counts nothing where there is nothing to count" | 0, `NaN`, `Infinity`, 1.5e21, and `value={5} from={5}`: no cell |
| "starts where the props let it" | `value={5} from={100}`: row 0 shows 9. -42 and `value={5} from={-3}`: 0. 12400 compact counts to 12: two cells |
| "takes a duration that makes no sense for none" | 0 and `NaN`: `rows` is 5. `delay={-1}`: `0s` |
| "counts on from the last value" | from 9000, done, to 9500: row 0 shows 9000 and `rows` is 46 |
| "counts on from the number on screen" | from 9000 to 9500 with `setAnimations([{ animationName: "glowyx-count-up-reel", currentTime: 830 }])`: row 0 shows 5388, `rows` is 42, `delay` is `0s`. With `delay={1}` and `currentTime: 1830`, the same |
| "keeps its start and its delay when it hadn't begun" | `from={100} delay={1}`, `currentTime: 400`, then a new `value`: row 0 shows 100, `delay` is `1s`, `rows` is 46 |
| "counts from the start when nobody has seen it" | off screen, a new `value`: `data-reveal="armed"`, and row 0 shows `from` |
| "counts from the start again with replay" | `from={10} replay`, seen and done, a new `value`, done, off screen: `armed`, and row 0 shows 10 |
| "is done when the last digit has cooled" | the digit that settles last is the "8", the fifth cell: it and the "0" both have a `settle` of 45, and the first of them counts. `animationEnd` with `glowyx-count-up-ink` on the first cell changes nothing, and on the "0" neither; with `glowyx-count-up-reel` on the "8" neither; with `ink` on the "8": `data-reveal="done"` |
| "goes on when only the object of format is new" | two renders with `format={{ style: "percent" }}` inline: the same element for `visible()` |
| "keeps each digit when the language changes" | from `locale="en-US"` to `"de-DE"`: the elements of the digits are the same ones |
| "writes en-US on the server" | `renderToString(<CountUp value={1234.5} />)` contains `>1,234.5<` in the `sr-only` copy |
| "leaves right to left to the language" | `ar-EG`: `visible()` has no `dir`; `de-DE`: `ltr`. The digits' own span is `ltr` in both |
| "says the new number at once, and announces nothing" | mid-count, a new `value` is in `.sr-only`; no `aria-live` and no `role` in the root |

- [ ] **Step 2: Run it.** `npx vitest run --project ui count-up` fails: the stub draws nothing.
- [ ] **Step 3: Write the component** in the frame of §4.2, with §6.5's `plan` and its CSS. All pass. `npm run lint && npm run typecheck` pass. Commit: `Add Count Up`.
- [ ] **Step 4: The scenes,** `e2e/fixture/effects/count-up.tsx`:

```tsx
import { CountUp } from "glowyx-ui";
import { useState } from "react";

const usd = { style: "currency", currency: "USD" } as const;

export function Big() {
  return (
    <h1 style={{ margin: 16, fontSize: 40 }}>
      <CountUp value={12480} format={usd} /> <i data-beside="">this month</i>
    </h1>
  );
}

export function Visitor() {
  return (
    <p>
      <CountUp value={12480.5} format={usd} />
    </p>
  );
}

const values = [9000, 9500, 4200, 8000, 1234, 7000];

export function Changing() {
  const [at, setAt] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setAt(at + 1)}>
        Next
      </button>
      <p>
        <CountUp value={values[at] ?? 0} />
      </p>
    </>
  );
}

export function Below() {
  return (
    <div style={{ paddingTop: "150vh", paddingBottom: "150vh" }}>
      <p>
        <CountUp value={640} replay duration={0.4} />
      </p>
    </div>
  );
}

const pounds = { style: "currency", currency: "EGP" } as const;

export function Arabic() {
  return (
    <div dir="rtl" lang="ar" style={{ fontSize: 40, fontVariantNumeric: "tabular-nums" }}>
      <p>
        <CountUp value={-12480.5} locale="ar-EG" format={pounds} />
      </p>
      <p data-plain="">{new Intl.NumberFormat("ar-EG", pounds).format(-12480.5)}</p>
    </div>
  );
}

/** Large type that ends at the margin of a phone. */
export function Edge() {
  return (
    <p style={{ width: "max-content", margin: "16px 16px 16px auto", fontSize: 64 }}>
      <CountUp value={640} />
    </p>
  );
}

export function Large() {
  return (
    <p style={{ margin: 0, fontSize: 140, lineHeight: 1.2 }}>
      <CountUp value={12480} />
    </p>
  );
}
```

- [ ] **Step 5: The spec,** `e2e/effects/count-up.spec.ts`, with `running`, `copied`, `watch`, `places`, `characters`, `expectPlainOrder` and `paints` of block B after its first lines:

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("count-up");
testEffectPage("count-up", open, { scene: "Big" });

/** The row each reel stands on, and the glyphs each place shows, at each moment. */
const look = (root: Locator, moments: readonly number[]) =>
  root.evaluate((el, moments) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
    const all = el.getAnimations({ subtree: true });
    for (const animation of all) animation.pause();
    const rows = Number(getComputedStyle(el).getPropertyValue("--glowyx-count-up-rows"));
    const cells = [...el.querySelectorAll<HTMLElement>("[data-count-up-cell]")];
    return moments.map((at) => {
      for (const animation of all) animation.currentTime = at * 1000;
      return cells.map((cell) => {
        const reel = cell.querySelector("[data-count-up-reel]") as HTMLElement;
        const strip = getComputedStyle(reel, "::before");
        const row = (-new DOMMatrix(strip.transform).m42 * rows) / Number.parseFloat(strip.height);
        const lit = getComputedStyle(reel).visibility === "visible";
        const waits = getComputedStyle(cell, "::after").visibility === "visible";
        const hidden = / 0\.00\d*\)$/.test(getComputedStyle(cell).color);
        const glyphs = [
          lit ? (reel.dataset.reel ?? "").split("\n")[Math.round(row)] : "",
          waits ? cell.dataset.unlit : "",
          hidden ? "" : cell.firstChild?.textContent,
        ];
        return { row, shown: [...new Set(glyphs.filter(Boolean))].join(" and ") };
      });
    });
  }, moments);

test("at any refresh rate, every place shows one whole glyph, and the number only grows", async ({
  page,
}) => {
  const root = await open(page, "Big", { hydrate: "never" });
  const moments = [60, 90, 120, 144]
    .flatMap((rate) => Array.from({ length: Math.ceil(2.2 * rate) }, (_, i) => i / rate))
    .sort((a, b) => a - b);
  let last = 0;
  for (const [i, places] of (await look(root, moments)).entries()) {
    const at = `${moments[i]} s`;
    const row = Math.round(places[0]?.row ?? Number.NaN);
    for (const place of places) {
      expect(Math.abs(place.row - row), `${at}: between two rows`).toBeLessThan(0.01);
      expect(place.shown, at).toMatch(/^[\d,.]$/);
    }
    const number = Number(places.map(({ shown }) => shown).join("").replace(",", ""));
    expect(number, at).toBeGreaterThanOrEqual(last);
    last = number;
  }
  expect(last).toBe(12480);
});

test("the frames people get show whole rows, in order", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium hands out its frames");
  await page.setViewportSize({ width: 640, height: 80 });
  const root = await open(page, "Big", { hydrate: "never" });
  const rows: string[] = [];
  for (let row = 0; row <= 46; row++) {
    await look(root, [(row + 0.5) * 0.033]);
    rows.push((await page.screenshot({ animations: "allow" })).toString("base64"));
  }
  const client = await page.context().newCDPSession(page);
  const taken: { data: string; at: number }[] = [];
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    taken.push({ data, at: metadata.timestamp ?? 0 });
    void client.send("Page.screencastFrameAck", { sessionId });
  });
  await open(page, "Visitor", { hydrate: "never" });
  await client.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  await open(page, "Big", { hydrate: "never" });
  await page.waitForTimeout(2400);
  await client.send("Page.stopScreencast");
  // A busy machine sends them out of order.
  const frames = taken.sort((a, b) => a.at - b.at).map(({ data }) => data);
  // Which row each frame looks like, and in how many pixels it differs from that row. The step
  // of 100 lets a digit cool from cobalt to ink, and sees a glyph that isn't there.
  const found = await page.evaluate(
    async ({ rows, frames }) => {
      const read = async (png: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("No 2D context");
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      };
      const pictures = await Promise.all(rows.map(read));
      const best: { row: number; off: number }[] = [];
      for (const frame of frames) {
        const data = await read(frame);
        const offs = pictures.map((picture) => {
          let off = 0;
          for (let i = 1; i < data.length; i += 4) {
            if (Math.abs((data[i] ?? 0) - (picture[i] ?? 0)) > 100) off++;
          }
          return off;
        });
        const off = Math.min(...offs);
        best.push({ row: offs.indexOf(off), off });
      }
      return best;
    },
    { rows, frames },
  );
  // The first frames may still show the page before. The count begins with the rows of its start.
  const start = found.findIndex(({ row, off }) => row < 5 && off < 10);
  expect(start, "a frame of the start").toBeGreaterThanOrEqual(0);
  const count = found.slice(start);
  expect(count.length).toBeGreaterThan(20);
  count.forEach(({ row, off }, i) => {
    expect(off, `frame ${i}`).toBeLessThan(10);
    expect(row, `frame ${i}`).toBeGreaterThanOrEqual(count[i - 1]?.row ?? 0);
  });
});

test.describe("for a visitor from Germany", () => {
  test.use({ locale: "de-DE" });

  test("switches the language in mid-count, and doesn't start again", async ({ page }) => {
    await page.addInitScript(() => {
      const clock: number[] = [];
      Object.assign(window, { clock });
      const look = () => {
        const reel = document
          .getAnimations()
          .find((a) => (a as CSSAnimation).animationName === "glowyx-count-up-reel");
        if (reel) clock.push(Number(reel.currentTime));
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    const root = await open(page, "Visitor", { hydrate: 300 });
    await expect(root.locator("[aria-hidden]")).toHaveText("$12,480.50");
    await expect(root.locator("[aria-hidden]")).toHaveText(/^12\.480,50\s\$$/);
    await expect(root).toHaveAttribute("data-reveal", "done");
    const clock = await page.evaluate(() => (window as unknown as { clock: number[] }).clock);
    expect(clock.length).toBeGreaterThan(20);
    expect(clock).toEqual([...clock].sort((a, b) => a - b));
  });
});

test("a new value goes on from the number on screen, up and down", async ({ page }) => {
  const root = await open(page, "Changing");
  for (let i = 0; i < 5; i++) {
    const { shown, first } = await root.evaluate(async (el) => {
      /** The number in one row of the count, or in the row it stands on. */
      const number = (asked?: number) => {
        const rows = Number(getComputedStyle(el).getPropertyValue("--glowyx-count-up-rows"));
        // A place that never changes has no reel.
        const digits = el.querySelectorAll<HTMLElement>("[aria-hidden] > [dir=ltr] > span");
        const glyphs = [...digits].map((place) => {
          const reel = place.querySelector<HTMLElement>("[data-count-up-reel]");
          if (!reel) return place.textContent;
          const strip = getComputedStyle(reel, "::before");
          const y = -new DOMMatrix(strip.transform).m42;
          const row = asked ?? Math.round((y * rows) / Number.parseFloat(strip.height));
          if (row > Number(place.style.getPropertyValue("--glowyx-count-up-settle"))) {
            return place.firstChild?.textContent;
          }
          return (reel.dataset.reel ?? "").split("\n")[row] || "0";
        });
        return Number(glyphs.join("").replace(/\D/g, ""));
      };
      const all = () => el.getAnimations({ subtree: true }) as CSSAnimation[];
      const clock = () =>
        Number(all().find((a) => a.animationName === "glowyx-count-up-reel")?.currentTime);
      while (!(clock() > 300)) await new Promise(requestAnimationFrame);
      // The old count stops here, so a slow machine doesn't move it on before React answers.
      for (const animation of all()) animation.pause();
      await Promise.all(all().map((animation) => animation.ready));
      const old = el.querySelector("[aria-hidden]");
      const shown = number();
      document.querySelector("button")?.click();
      while (el.querySelector("[aria-hidden]") === old) await new Promise(requestAnimationFrame);
      return { shown, first: number(0) };
    });
    expect(shown, `change ${i}`).toBeGreaterThan(0);
    expect(first, `change ${i}`).toBe(shown);
  }
});

test("nothing beside it moves, and it is copied once", async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-count-up]");
  const root = await open(page, "Big", { hydrate: 300 });
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await places(page)).toBe(1);
  expect(await copied(page.locator("h1"))).toBe("$12,480.00 this month");
});

test("waits below the fold, counts when it is seen, and again with replay", async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await running(root)).toBe(0);
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "done");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "playing");
});

/** Expects the final number and nothing over it. */
async function expectPlain(root: Locator): Promise<void> {
  expect(await running(root)).toBe(0);
  const shown = await root.evaluate((el) =>
    [...el.querySelectorAll("[data-count-up-cell]")].map((cell) => ({
      faint: / 0\.00\d*\)$/.test(getComputedStyle(cell).color),
      over: [
        getComputedStyle(cell.querySelector("[data-count-up-reel]") as Element).visibility,
        getComputedStyle(cell, "::after").visibility,
      ].includes("visible"),
    })),
  );
  expect(shown).toHaveLength(9);
  for (const place of shown) expect(place).toEqual({ faint: false, over: false });
}

test("the number is simply there under reduced motion and in print", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectPlain(await open(page, "Big"));
  await page.emulateMedia({ reducedMotion: "no-preference", media: "print" });
  await expectPlain(await open(page, "Big"));
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("the number is simply there", async ({ page }) => {
    await expectPlain(await open(page, "Big"));
  });
});

test("Arabic digits, sign and currency stand where the language puts them", async ({ page }) => {
  await open(page, "Arabic", { hydrate: "never" });
  await expectPlainOrder(page, "[data-glowyx-count-up] [aria-hidden]");
});

test("large type at a phone's margin makes no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Edge");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("at 140 px, no step changes enough of the screen to count as a flash", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "the same glyphs in every engine");
  await page.setViewportSize({ width: 960, height: 300 });
  const root = await open(page, "Large", { hydrate: "never" });
  const shots: string[] = [];
  for (let row = 0; row <= 46; row++) {
    await look(root, [(row + 0.5) * 0.033]);
    shots.push((await page.screenshot({ animations: "allow" })).toString("base64"));
  }
  // Pixels that change by a tenth of full brightness, with the darker one below .8 (WCAG 2.3.1).
  const most = await page.evaluate(async (shots) => {
    const linear = (value = 0) =>
      value <= 10 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
    let before: number[] = [];
    let most = 0;
    for (const png of shots) {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const light: number[] = [];
      for (let i = 0; i < data.length; i += 4) {
        light.push(
          0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2]),
        );
      }
      const changed = before.filter((was, i) => {
        const now = light[i] ?? 0;
        return Math.abs(now - was) >= 0.1 && Math.min(now, was) < 0.8;
      });
      most = Math.max(most, changed.length);
      before = light;
    }
    return most;
  }, shots);
  expect(most).toBeGreaterThan(5000);
  expect(most).toBeLessThan(21_824);
});

test("counts as painted from the start, though its digits still wait", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit doesn't count text this faint");
  const root = await open(page, "Big", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  const { first, largest } = await paints(page);
  expect(largest).toBeLessThanOrEqual(first + 50);
});
```

- [ ] **Step 6: Run it** after `npm run build`, in all three projects. It passes. Commit: `Test Count Up in three engines`.
- [ ] **Step 7: See the browser checks fail:**

| Change in the built file, or in the fixture | What fails |
|---|---|
| `steps(var(--glowyx-count-up-rows))` as `linear` | "at any refresh rate…" and "the frames people get…" |
| `* 33ms) backwards}` as `* 34ms) backwards}` in the rule for `[data-count-up-cell]` | "at any refresh rate…": near the end a place is empty for a moment |
| the resolved locale added to the key of the visible copy | "switches the language in mid-count…" |
| `numbers[Math.max(row, 0)]` as `span.value` | "a new value goes on…" |
| `[data-glowyx-count-up][data-reveal=done]{letter-spacing:.1em}` added to the CSS | "nothing beside it moves…" |
| `select-none` out of the `sr-only` copy | the same test, at the copied text |
| the rule for `[data-reveal=armed] *`, up to `{animation:none!important}`, out | "waits below the fold…" |
| `screen and` out of the last `@media` line | "…under reduced motion and in print", in print |
| `and (forced-colors: none)` out | "the number is simply there" |
| `dir` and class out of the span around the digits | "Arabic digits, sign and currency…" |
| `left:0;right:0;` as `left:-.5em;right:-.5em;` | "large type at a phone's margin…" |
| `fontSize: 200` in the scene `Large` | "at 140 px…", at about 30,000 |

- [ ] **Step 8: The two examples.** `count-up-big-number.tsx`:

```tsx
import { CountUp } from "glowyx-ui";

export default function CountUpBigNumber() {
  return (
    <p className="flex flex-col items-center gap-2 text-center">
      <CountUp
        value={12480}
        className="font-extrabold font-stretch-expanded text-5xl tracking-tight"
      />
      <span className="text-muted-foreground">deploys this month</span>
    </p>
  );
}
```

  `count-up-stat-cards.tsx`:

```tsx
import { Card, CardDescription, CardHeader, CardTitle, CountUp } from "glowyx-ui";

export default function CountUpStatCards() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-3">
      <Card>
        <CardHeader>
          <CardDescription>Revenue</CardDescription>
          <CardTitle className="text-2xl">
            <CountUp
              value={48250}
              format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
            />
          </CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Conversion</CardDescription>
          <CardTitle className="text-2xl">
            <CountUp value={0.384} format={{ style: "percent", maximumFractionDigits: 1 }} />
          </CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Visitors in Germany</CardDescription>
          <CardTitle className="text-2xl">
            <CountUp value={1240000} locale="de-DE" format={{ notation: "compact" }} />
          </CardTitle>
        </CardHeader>
      </Card>
    </div>
  );
}
```

  Add the note `play-again` from the shared part of Tasks 5 to 7 to `notes` in the effect's entry. `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px. Commit: `Show Count Up in the docs`.
- [ ] **Step 9: Finish,** with the commands under "Finishing an effect". The budget is 3,600 B.

---

### Task 10: Scramble Text

Design §6.6, with §4.4 to §4.7. All its timing is in the server's HTML; the only state is the reveal's.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/scramble-text.tsx`; `apps/docs/src/examples/scramble-text-headline.tsx`, `scramble-text-changing-status.tsx`
- Create: `packages/ui/src/components/effects/scramble-text.test.tsx`; `packages/ui/e2e/effects/scramble-text.spec.ts`; `packages/ui/e2e/fixture/effects/scramble-text.tsx`
- Modify: `apps/docs/src/content/effects/scramble-text.ts` (two notes)

**Interfaces:**
- Consumes: `useReveal`; `safeSeconds`, `seconds`; `cobalt`, `coral`, `deepen`, `pickColors`; `cutInOrder`, `textOf`, `TextChildren`; `setAnimations`, `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `ScrambleText`, `ScrambleTextOwnProps`, `ScrambleTextProps`.

**What the design leaves to you:**

```tsx
const text = textOf(children);
const [state, settle] = useReveal(ref, { replay, subject: text });
// memoised on [text, characters]: cutInOrder(text), with marks and jitter for every piece that isn't a space
const gap = stagger === undefined ? Math.min(0.022, 2.4 / Math.max(1, count)) : safeSeconds(stagger);
// a letter's start: safeSeconds(delay) + 0.08 + i * gap + (scatter(i, 9) % 160) / 1000
```

- `i` counts the pieces that aren't spaces, and `count` is how many there are. A space is drawn as plain text, without a cell.
- `--glowyx-scramble-text-stagger` is `seconds(gap)`, and `--glowyx-scramble-text-at` the letter's start.
- The letter that settles the effect is the one with the greatest start. Only it has an `onAnimationEnd`, which calls `settle()` when `event.animationName` is `glowyx-scramble-text-ink`: the noise ends inside it too, and earlier.
- The visible copy has `key={text}`, and `dir="ltr"` only when `cutInOrder` says so.

- [ ] **Step 1: The failing unit tests.** Block A as it stands, and:

```tsx
const cells = () => [...root().querySelectorAll<HTMLElement>("[data-scramble-text-cell]")];
const starts = () => cells().map((cell) => read(cell, "at"));
/** The still mark, then the three of the noise. */
const marks = (cell: HTMLElement) => [
  cell.dataset.still ?? "",
  ...(cell.querySelector<HTMLElement>("[data-scramble-text-noise]")?.dataset.noise ?? "").split("\n"),
];
```

| Test | Asserts |
|---|---|
| "is exactly its text, twice: once to read and once to see" | `{"Hello "}{42}`: `.sr-only` and `visible()` have "Hello 42", and no mark is in either |
| "names its heading once" | inside an `h1`, `getByRole("heading", { name: "Hi, il" })` |
| "gives every letter its own start" | "Hi, il": `0.153s`, `0.193s`, `0.217s`, `0.223s`, `0.284s`. `delay={1}` adds 1 s to each |
| "draws one still mark and exactly three more" | "H" has "+", then "×", "−", "+". Every cell has four marks. "i" and "l" have only "·" and ":" |
| "lets no mark follow itself" | for 40 letters, each of the four marks differs from the one before it; with `characters="01"` too, and no other sign is there |
| "falls back to its own signs" | `characters=""` gives the same HTML as no `characters` |
| "stays under three seconds in a long text" | 109 letters: `stagger` `0.022s`; 110: `0.0218s`; 200: `0.012s`, and no start is above 2.61 s |
| "starts all letters within their jitter at stagger 0" | "abcd" with `stagger={0}` and with `Number.NaN`: `0.153s`, `0.171s`, `0.173s`, `0.157s`. `duration={Number.NaN}`: `0s` |
| "is done when the letter that starts last has cooled" | the same "abcd": `animationEnd` with `glowyx-scramble-text-ink` on the last letter changes nothing; on "c" with another name neither; on "c" with that name: `data-reveal="done"` |
| "keeps words that join in one piece" | "وصلنا 12,480.50": two cells, of 3 and 6 marks, and no `dir` |
| "takes any number of colours" | `colors={["red"]}`: `front` and `light` are both `red` |
| "scrambles new text, and leaves the same text alone" | done, then the same text again: the same elements, still `done`. New text: other elements, and no `data-reveal="done"` |
| "plays again when it comes back, if replay is set" | done, off screen: `armed`; on screen: `playing`. Without `replay`: `onScreen(true)`, done, `onScreen(false)`: it stays `done`. Copy `onScreen` from Task 8's helpers |
| "is an empty root without text" | no children: no cell, and `.sr-only` is empty |

- [ ] **Step 2: Run it.** `npx vitest run --project ui scramble-text` fails: the stub draws nothing. Three of the contract's tests pass with nothing on the page: the CSS, StrictMode and accessibility. "Falls back to its own signs" passes too, because it compares nothing with nothing.
- [ ] **Step 3: Write the component** in the frame of §4.2, with `scatter`, `marks` and the CSS of §6.6. All pass. `npm run lint && npm run typecheck` pass. Commit: `Add Scramble Text`.
- [ ] **Step 4: The scenes,** `e2e/fixture/effects/scramble-text.tsx`:

```tsx
import { ScrambleText } from "glowyx-ui";
import { useState } from "react";

export function Headline() {
  return (
    <>
      <h1 style={{ margin: 16, fontSize: 40 }}>
        <ScrambleText>Clear signal, out of the static</ScrambleText> <i data-beside="">now</i>
      </h1>
      <p data-beside="">The next line</p>
    </>
  );
}

export function Status() {
  const [done, setDone] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setDone(true)}>
        Deploy
      </button>
      <p role="status">
        <ScrambleText>{done ? "Deployed" : "Building"}</ScrambleText>
      </p>
    </>
  );
}

export function Below() {
  return (
    <div style={{ paddingTop: "150vh", paddingBottom: "150vh" }}>
      <Headline />
    </div>
  );
}

// The mark at the end goes to the wrong side when the direction is wrong.
const arabic = "وصلنا 12,480.50 طلبا اليوم!";

export function Arabic() {
  return (
    <div dir="rtl" lang="ar" style={{ fontSize: 40 }}>
      <p>
        <ScrambleText>{arabic}</ScrambleText>
      </p>
      <p data-plain="">{arabic}</p>
    </div>
  );
}

/** Large type that ends at the margin of a phone. */
export function Edge() {
  return (
    <p style={{ width: "max-content", margin: "16px 16px 16px auto", fontSize: 64 }}>
      <ScrambleText>static</ScrambleText>
    </p>
  );
}
```

- [ ] **Step 5: The spec,** `e2e/effects/scramble-text.spec.ts`, with all of block B after its first lines:

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("scramble-text");
testEffectPage("scramble-text", open, { scene: "Headline" });

const text = "Clear signal, out of the static";

/** What each place shows now: "still", "mark 0" to "mark 2", "letter", or two of them at once. */
const shown = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("[data-scramble-text-cell]")].map((cell) => {
      const noise = cell.querySelector("[data-scramble-text-noise]") as Element;
      return [
        getComputedStyle(cell, "::after").visibility === "visible" ? "still" : "",
        getComputedStyle(noise).visibility === "visible" ? "noise" : "",
        / 0\.00\d*\)$/.test(getComputedStyle(cell).color) ? "" : "letter",
      ]
        .filter(Boolean)
        .join(" and ");
    }),
  );

test("a place is never empty, and goes through five states and no more", async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  const states = await root.evaluate((el) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
    const all = el.getAnimations({ subtree: true });
    for (const animation of all) animation.pause();
    const cells = [...el.querySelectorAll("[data-scramble-text-cell]")];
    const states = cells.map(() => [] as string[]);
    for (let at = 0; at < 1600; at += 1000 / 240) {
      for (const animation of all) animation.currentTime = at;
      cells.forEach((cell, i) => {
        const noise = cell.querySelector("[data-scramble-text-noise]") as Element;
        const strip = getComputedStyle(noise, "::before");
        const y = -new DOMMatrix(strip.transform).m42;
        const now = [];
        if (getComputedStyle(cell, "::after").visibility === "visible") now.push("still");
        if (getComputedStyle(noise).visibility === "visible") {
          now.push(`mark ${Math.round((y * 3) / Number.parseFloat(strip.height))}`);
        }
        if (!/ 0\.00\d*\)$/.test(getComputedStyle(cell).color)) now.push("letter");
        states[i]?.push(...(now.length > 0 ? now : ["nothing"]));
      });
    }
    return states.map((all) => [...new Set(all)]);
  });
  expect(states).toHaveLength(26);
  for (const place of states) {
    expect(place).toEqual(["still", "mark 0", "mark 1", "mark 2", "letter"]);
  }
});

test("ends whole without script, and is copied once, without marks", async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
  expect(await copied(page.locator("h1"))).toBe(`${text} now`);
});

test("nothing beside it moves, from the first frame to the last", async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-scramble-text]");
  const root = await open(page, "Headline", { hydrate: 300 });
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await places(page)).toBe(1);
});

test("a new status comes out of the static as well", async ({ page }) => {
  const root = await open(page, "Status");
  await expect(root).toHaveAttribute("data-reveal", "done");
  await page.getByRole("button", { name: "Deploy" }).click();
  expect(await running(root)).toBeGreaterThan(0);
  await expect(page.getByRole("status")).toContainText("Deployed");
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
});

test("waits below the fold as still marks, and plays when it is seen", async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await running(root)).toBe(0);
  expect(new Set(await shown(root))).toEqual(new Set(["still"]));
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "playing");
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("the text is simply there under reduced motion and in print", async ({ page }) => {
  for (const media of [{ reducedMotion: "reduce" }, { reducedMotion: null, media: "print" }] as const) {
    await page.emulateMedia(media);
    const root = await open(page, "Headline");
    expect(await running(root)).toBe(0);
    expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("the text is simply there", async ({ page }) => {
    const root = await open(page, "Headline");
    expect(await running(root)).toBe(0);
    expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
  });
});

test("Arabic words stay joined and in order, with a number between them", async ({ page }) => {
  await open(page, "Arabic", { hydrate: "never" });
  await expectPlainOrder(page, "[data-glowyx-scramble-text] [aria-hidden]");
});

test("large type at a phone's margin makes no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Edge");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("counts as painted from the start, though its letters still wait", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit doesn't count text this faint");
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  const { first, largest } = await paints(page);
  expect(largest).toBeLessThanOrEqual(first + 50);
});
```

- [ ] **Step 6: Run it** after `npm run build`, in all three projects. It passes. Commit: `Test Scramble Text in three engines`.
- [ ] **Step 7: See the browser checks fail:**

| Change in the built file | What fails |
|---|---|
| `- .1ms)` as `+ 20ms)` in the rule for `[data-scramble-text-cell]` | "a place is never empty…": "nothing" comes before "letter" |
| `select-none` out of the `sr-only` copy | "ends whole without script…", at the copied text |
| `[data-glowyx-scramble-text][data-reveal=done]{letter-spacing:.1em}` added to the CSS | "nothing beside it moves…" |
| `subject: text` out of the call of `useReveal` | "a new status comes out of the static…" |
| the rule for `[data-reveal=armed] [data-scramble-text-cell]::after` out | "waits below the fold…", at the marks |
| `screen and` out of the last `@media` line | "…under reduced motion and in print", in print |
| `and (forced-colors: none)` out | "the text is simply there" |
| `dir: "ltr"` on the visible copy, whatever the text | "Arabic words stay joined…" |
| `left:0;right:0;` as `left:-.5em;right:-.5em;` | "large type at a phone's margin…" |

- [ ] **Step 8: The two examples.** `scramble-text-headline.tsx`:

```tsx
import { ScrambleText } from "glowyx-ui";

export default function ScrambleTextHeadline() {
  return (
    <p className="text-center font-extrabold font-stretch-expanded text-4xl tracking-tight">
      <ScrambleText>Clear signal, out of the static</ScrambleText>
    </p>
  );
}
```

  `scramble-text-changing-status.tsx`, where the status has a fixed width, so that the button stays where it is:

```tsx
"use client";

import { Button, ScrambleText } from "glowyx-ui";
import { useState } from "react";

export default function ScrambleTextChangingStatus() {
  const [deployed, setDeployed] = useState(false);

  return (
    <div className="flex items-center gap-4">
      <p role="status" className="w-24 font-medium">
        <ScrambleText>{deployed ? "Deployed" : "Building"}</ScrambleText>
      </p>
      <Button variant="outline" size="sm" onClick={() => setDeployed(!deployed)}>
        {deployed ? "Build again" : "Finish the build"}
      </Button>
    </div>
  );
}
```

  Add the note `play-again` from the shared part of Tasks 5 to 7 to `notes` in the effect's entry, and this one:

```ts
{
  id: "length",
  title: "Length",
  text: "Use it for a headline or a short status, not for paragraphs: it is the most expensive of the text effects.",
},
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: no mark is cut off at its sides. Commit: `Show Scramble Text in the docs`.
- [ ] **Step 9: Finish,** with the commands under "Finishing an effect". The budget is 3,400 B.

---

### Task 11: Shimmer Text

Design §6.7, with §4.5. It is built like Gradient Text, so read `gradient-text.tsx` first.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/shimmer-text.tsx`; `apps/docs/src/examples/shimmer-text-working-on-it.tsx`, `shimmer-text-your-own-light.tsx`
- Create: `packages/ui/src/components/effects/shimmer-text.test.tsx`; `packages/ui/e2e/effects/shimmer-text.spec.ts`; `packages/ui/e2e/fixture/effects/shimmer-text.tsx`
- Modify: `apps/docs/src/content/effects/shimmer-text.ts` (one note)

**Interfaces:**
- Consumes: `useRunning`, `pausedValue`; `seconds`; `cobalt`, `coral`, `deepen`, `pickColors`; `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`, `worstContrast`.
- Produces: `ShimmerText`, `ShimmerTextOwnProps`, `ShimmerTextProps`.

**What is easy to get wrong:**
- The gradient is one class: no space and no line break in it, with `_` where CSS needs a space. Tailwind drops half of it without a word otherwise.
- The default edge is `deepen(coral, 68)`, not the 70 of Gradient Text: between the two colours the blend is lighter than either, and at 70 it falls to 4.49:1 on `muted` in light mode.
- `children` come before the `<style>`, once.
- The two `[data-paused]` rules stand outside `@media`, and in that order.

- [ ] **Step 1: The failing unit tests.** Block A with `<ShimmerText {...props}>Working on it</ShimmerText>` and `continuous: true`, without `setAnimations` and `visible`.

| Test | Asserts |
|---|---|
| "renders its children once" | `<b>Working</b> on it`: `getAllByText("Working")` has length 1, and nothing in the root has `aria-hidden` or `sr-only` |
| "shines in the theme's cobalt, with a coral front" | `body` and `edge` are the two of §6.7; `colors={["red"]}` gives `red` twice; `["red", "blue"]` gives both |
| "takes a duration that makes no sense for 0" | the default is `3.2s`; -1 and `NaN` give `0s` |
| "rests in the muted text colour, which a class can change" | `text-muted-foreground`; with `className="text-foreground"` that one, and not the other |
| "keeps selected, printed and forced text visible" | `selection:[-webkit-text-fill-color:currentColor]`, `print:bg-none`, `print:[-webkit-text-fill-color:currentColor]`, `forced-colors:bg-none`, `forced-colors:[-webkit-text-fill-color:currentColor]` |
| "has room for tails and slanted letters" | `px-[0.22em]`, `-mx-[0.22em]`, `py-[0.15em]`, and no class that starts with `-my-` |
| "moves only when nobody has asked for less motion" | in the server's `<style>`, `infinite` comes only after `@media screen and (prefers-reduced-motion: no-preference)` |

- [ ] **Step 2: Run it.** `npx vitest run --project ui shimmer-text` fails: the stub draws nothing.
- [ ] **Step 3: Write the component** in the frame of §4.2, with the classes and CSS of §6.7. All pass. `npm run lint && npm run typecheck` pass. Commit: `Add Shimmer Text`.
- [ ] **Step 4: The scenes,** `e2e/fixture/effects/shimmer-text.tsx`:

```tsx
import { ShimmerText } from "glowyx-ui";
import { useState } from "react";

export function Status() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <p>
        <ShimmerText paused={paused}>Working on it</ShimmerText>
      </p>
      <p>
        <span data-plain="" style={{ color: "var(--muted-foreground)" }}>
          Working on it
        </span>
      </p>
    </>
  );
}

/**
 * The light itself, as a box of whole pixels. `worstContrast` hides words with a transparent
 * `color`, and the gradient rests in `currentColor`, so the box keeps its colour by a stronger rule.
 */
export function Bar() {
  return (
    <>
      <style>{"#bar{color:var(--muted-foreground)!important}"}</style>
      <ShimmerText
        id="bar"
        style={{
          display: "block", width: 400, height: 40, margin: 0, padding: 0,
          backgroundClip: "border-box", WebkitBackgroundClip: "border-box",
        }}
      >
        x
      </ShimmerText>
    </>
  );
}

const line = {
  width: "max-content", margin: 40, whiteSpace: "nowrap", fontSize: 64, lineHeight: 1,
} as const;

/** The same black words, once as a whole paragraph in the effect and once plain. */
export function Tails() {
  return (
    <div style={{ background: "white", color: "black" }}>
      <div data-line="" style={line}>
        <ShimmerText
          render={<p />}
          colors={["black"]}
          style={{ marginBlock: 0, color: "black" }}
        >
          gypsy <em>f</em>
        </ShimmerText>
      </div>
      <div data-line="" style={line}>
        gypsy <em>f</em>
      </div>
    </div>
  );
}

export function Unlit() {
  return (
    <p>
      <ShimmerText duration={0}>Working on it</ShimmerText>
    </p>
  );
}
```

- [ ] **Step 5: The spec,** `e2e/effects/shimmer-text.spec.ts`, with nothing from block B:

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage, worstContrast } from "./page.js";

const { open } = effectPage("shimmer-text");
testEffectPage("shimmer-text", open, { scene: "Status", continuous: true });

/** Where the light is: 100% and 0% are its two places outside the text. */
const place = (root: Locator) =>
  root.evaluate((el) => Number.parseFloat(getComputedStyle(el).backgroundPositionX));

/** The pixels of an area: how wide and high its dark ones reach, and the strongest contrast with its commonest colour. */
async function picture(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const png = (await page.screenshot({ clip, animations: "allow" })).toString("base64");
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("No 2D context");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const light = (at: number) => {
      const [r = 0, g = 0, b = 0] = [0, 1, 2].map((c) => {
        const v = (data[at + c] ?? 0) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const lights: number[] = [];
    const counts = new Map<number, number>();
    let [left, top, right, bottom] = [image.width, image.height, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      const now = light(i);
      lights.push(now);
      counts.set(now, (counts.get(now) ?? 0) + 1);
      if (now < 0.2) {
        const [x, y] = [(i / 4) % image.width, Math.floor(i / 4 / image.width)];
        [left, right] = [Math.min(left, x), Math.max(right, x)];
        [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
      }
    }
    const [ground = 0] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
    const contrast = Math.max(
      ...lights.map((l) => (Math.max(l, ground) + 0.05) / (Math.min(l, ground) + 0.05)),
    );
    return { width: right - left, height: bottom - top, contrast };
  }, png);
}

for (const dark of [false, true]) {
  test(`every colour it passes through keeps 4.5:1, ${dark ? "dark" : "light"}`, async ({ page }) => {
    const root = await open(page, "Bar", { dark });
    // The light crosses in the first 1.92 s.
    const moments = Array.from({ length: 11 }, (_, i) => i * 0.2);
    for (const ground of ["var(--background)", "var(--card)", "var(--muted)"]) {
      expect(await worstContrast(page, root, ground, moments), ground).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("the light crosses in reading order, then rests", async ({ page }) => {
  for (const [dir, slant, from, to] of [
    ["ltr", "linear-gradient(105deg", 100, 0],
    ["rtl", "linear-gradient(-105deg", 0, 100],
  ] as const) {
    const root = await open(page, "Status", { dir });
    expect(await root.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(slant);
    for (const [at, expected] of [[0, from], [960, 50], [1920, to], [3000, to]] as const) {
      await root.evaluate((el, at) => {
        for (const animation of el.getAnimations()) {
          animation.pause();
          animation.currentTime = at;
        }
      }, at);
      expect(await place(root), `${dir}, ${at} ms`).toBeCloseTo(expected, 1);
    }
  }
});

test("keeps the tails and slanted ends of a tight line", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Tails");
  const ink = async (i: number) => {
    const box = await page.locator("[data-line]").nth(i).boundingBox();
    if (!box) throw new Error("No box");
    const { x, y, width, height } = box;
    return picture(page, { x: x - 20, y: y - 20, width: width + 40, height: height + 40 });
  };
  const [lit, black] = [await ink(0), await ink(1)];
  expect(black.height).toBeGreaterThan(30);
  expect(Math.abs(lit.height - black.height), "tails").toBeLessThanOrEqual(1);
  expect(Math.abs(lit.width - black.width), "the slanted f").toBeLessThanOrEqual(1);
});

test("holds its place off screen, goes out when paused, and starts from the beginning", async ({
  page,
}) => {
  const root = await open(page, "Status");
  await expect.poll(() => place(root)).toBeLessThan(70);
  await page.evaluate(() => {
    document.body.style.paddingBottom = "300vh";
    scrollTo(0, document.body.scrollHeight);
  });
  await expect(root).toHaveAttribute("data-paused", "");
  // An animation says "paused" a frame before its clock stops.
  await page.waitForTimeout(50);
  const held = await place(root);
  expect(held).toBeGreaterThan(0);
  expect(held).toBeLessThan(100);
  await page.waitForTimeout(200);
  expect(await place(root)).toBe(held);

  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(root).toHaveAttribute("data-paused", "asked");
  expect(await place(root)).toBe(100);
  expect(await root.evaluate((el) => el.getAnimations().length)).toBe(0);
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect(root).not.toHaveAttribute("data-paused");
  expect(await root.evaluate((el) => Number(el.getAnimations()[0]?.currentTime))).toBeLessThan(500);
});

test("the light is out under reduced motion, without script and at duration 0", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await place(await open(page, "Status"))).toBe(100);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const still = await open(page, "Status", { hydrate: "never" });
  await page.waitForTimeout(500);
  expect(await place(still)).toBe(100);
  const unlit = await open(page, "Unlit");
  await page.waitForTimeout(500);
  expect(await place(unlit)).toBe(100);
});

test("selected text can be read as well as plain text", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Status");
  await page.evaluate(() => getSelection()?.selectAllChildren(document.body));
  const [ours, plain] = [await root.boundingBox(), await page.locator("[data-plain]").boundingBox()];
  if (!ours || !plain) throw new Error("No box");
  const [lit, usual] = [await picture(page, ours), await picture(page, plain)];
  expect(usual.contrast).toBeGreaterThan(2);
  expect(lit.contrast).toBeGreaterThan(usual.contrast * 0.8);
});

test("prints in its resting colour", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  const root = await open(page, "Status");
  const { fill, muted, ground } = await root.evaluate((el) => {
    const probe = document.createElement("i");
    probe.style.color = "var(--muted-foreground)";
    el.after(probe);
    const style = getComputedStyle(el);
    return {
      fill: style.webkitTextFillColor,
      muted: getComputedStyle(probe).color,
      ground: style.backgroundImage,
    };
  });
  expect([fill, ground]).toEqual([muted, "none"]);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("is plain text", async ({ page }) => {
    const root = await open(page, "Status");
    expect(await root.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
    const box = await root.boundingBox();
    if (!box) throw new Error("No box");
    expect((await picture(page, box)).contrast).toBeGreaterThanOrEqual(4.5);
  });
});
```

- [ ] **Step 6: Run it** after `npm run build`, in all three projects. It passes. Commit: `Test Shimmer Text in three engines`.
- [ ] **Step 7: See the browser checks fail:**

| Change in the built file | What fails |
|---|---|
| `deepen(coral, 68)` as `coral` | "every colour it passes through…, light" |
| `rtl:[--glowyx-shimmer-text-from:0%]` out | "the light crosses in reading order…", rtl |
| `py-[0.15em]` out, then `px-[0.22em]` | "keeps the tails…", both times |
| the rule for `[data-paused=asked]` out | "holds its place off screen, goes out when paused…" |
| `(prefers-reduced-motion: no-preference)` out of the `@media` line | "nothing runs under reduced motion…" and "the light is out…" |
| `print:[-webkit-text-fill-color:currentColor]` out | "prints in its resting colour", and the print check of `testEffectPage` |
| `[data-glowyx-shimmer-text]{forced-color-adjust:none;-webkit-text-fill-color:transparent!important}` added to the CSS | "is plain text" |

  Two of these are pins. Browsers show forced colours without the two `forced-colors:` classes as well, and Chromium shows selected text without the `selection:` class. The unit test holds the classes.
- [ ] **Step 8: The two examples.** `shimmer-text-working-on-it.tsx`, in one colour, because at this size a coral letter can look like an error:

```tsx
"use client";

import { Button, ShimmerText } from "glowyx-ui";
import { useState } from "react";

export default function ShimmerTextWorkingOnIt() {
  const [working, setWorking] = useState(true);

  return (
    <div className="flex items-center gap-4">
      <p role="status" className="w-28 text-sm">
        {working ? (
          <ShimmerText colors={["var(--primary)"]}>Working on it</ShimmerText>
        ) : (
          "Done"
        )}
      </p>
      <Button variant="outline" size="sm" onClick={() => setWorking(!working)}>
        {working ? "Finish" : "Start again"}
      </Button>
    </div>
  );
}
```

  `shimmer-text-your-own-light.tsx`, `ShimmerTextYourOwnLight`, is `"use client"`, with the state and the button of `aurora-hero.tsx`. The button comes last, in a `div` with `className="flex flex-col items-center gap-6"`:

```tsx
// Mixing each colour with the text colour keeps it readable in light and dark mode.
const violet = "color-mix(in oklab, oklch(0.6 0.22 300) 70%, var(--foreground))";
const teal = "color-mix(in oklab, oklch(0.62 0.13 190) 70%, var(--foreground))";
// in the div, before the button:
<p className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
  <ShimmerText colors={[violet, teal]} className="text-foreground" paused={paused}>
    A quiet line, now and then lit
  </ShimmerText>
</p>
```

  Then a note, in `notes` of the effect's entry:

```ts
{
  id: "emoji",
  title: "Emoji",
  text: "Keep emoji outside the component: inside it they lose their colours and show as a flat shape.",
},
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: the front of the light is crisp, and behind it the light fades. Commit: `Show Shimmer Text in the docs`.
- [ ] **Step 9: Finish,** with the commands under "Finishing an effect". The budget is 1,600 B.

---

### Task 12: Rotating Text

Design §6.8, with §4.5. A word is a window that slides one way while its content slides back, so the letters stand still.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/rotating-text.tsx`; `apps/docs/src/examples/rotating-text-headline-ending.tsx`, `rotating-text-last-word-stays.tsx`
- Create: `packages/ui/src/components/effects/rotating-text.test.tsx`; `packages/ui/e2e/effects/rotating-text.spec.ts`; `packages/ui/e2e/fixture/effects/rotating-text.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/rotating-text.ts`

**Interfaces:**
- Consumes: `useRunning`, `pausedValue`; `safeSeconds`, `seconds`; `cobalt`, `coral`, `deepen`, `pickColors`; `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `RotatingText`, `RotatingTextOwnProps`, `RotatingTextProps`.

**`box-border` stands on every piece that has padding,** which are the two spans with `data-rotating-text-hold` and the sizers inside the pair (§6.8). Without it, an app's reset changes their box, and `testEffectPage` says so.

**What the design leaves to you:**

```tsx
const running = useRunning(ref, paused);
const subject = words.join("\n");
const [now, setNow] = useState({ subject, step: 0, ended: false });
if (now.subject !== subject) setNow({ subject, step: 0, ended: false });

const count = Math.max(1, words.length);
const index = now.step % count;
const goesOn = words.length > 1 && (loop || index < words.length - 1);
/** The word that is wiped away, while there is one. */
const before = now.step > 0 && !now.ended ? words[(now.step - 1) % count] : undefined;
const changing = before !== undefined;
const stay = safeSeconds(interval);
const total = !changing ? Math.max(0.001, stay) : goesOn ? stay + 0.56 : 1.1;
// when the pair's own clock ends:
setNow((was) =>
  goesOn ? { ...was, step: was.step + 1, ended: false } : { ...was, ended: true },
);
```

- The pair has `` key={`${subject}:${now.step}`} `` and `data-ended={!goesOn && !changing ? "" : undefined}`.
- `data-state`, the old word, its sizer and the beam are there only while `changing`. The word that stands has the same two spans as a new one, without `data-state`.
- `data-rotating-text-final` is there only for several words with `loop={false}`, before the slot: the CSS reaches the slot with `~`.
- `before` can be an empty string, so compare it with `undefined`.

- [ ] **Step 1: The failing unit tests.** Block A with `<RotatingText words={["ab", "cd", "ef"]} {...props} />` and `continuous: true`, without `setAnimations` and `visible`. Then:

```tsx
const pair = () => root().querySelector<HTMLElement>("[data-rotating-text-pair]") as HTMLElement;
/** The words on screen, the old one first: "ab", or "ab > cd" while they change. */
const words = () =>
  [...pair().querySelectorAll("[data-rotating-text-ink]")].map((ink) => ink.textContent).join(" > ");
/** The clock comes to its end. */
const tick = () => fireEvent.animationEnd(pair());
const total = () => read(root(), "total");
```

| Test | Asserts |
|---|---|
| "says all its words once" | `.sr-only` has "ab, cd, ef"; with `label="Names"` it has "Names"; in an `h1` with "Built for", the heading's name is "Built for ab, cd, ef" |
| "shows one word after the other, round and round" | "ab"; `animationEnd` on the ink changes nothing; then with each `tick()` "ab > cd", "cd > ef", "ef > ab" |
| "stays as long as it was told, not counting the change" | `total()` is `2s`, then `2.56s`. `interval={0}`: `0.001s`, then `0.56s`. `interval={Number.NaN}`: the same |
| "stops on its last word without a loop" | `["ab", "cd"]` with `loop={false}`: `[data-rotating-text-final]` has "cd". After one `tick()`: "ab > cd", `1.1s`, no `data-ended`. After another: "cd", `data-ended`, no `data-state`, no `[data-rotating-text-beam]` |
| "goes on when loop is turned on after that" | no `data-ended`, `total()` is `2s`, and after `tick()` "cd > ab" |
| "stands still with one word or none" | `["ab"]`: `data-ended`, no `data-state`, and "ab"; `[]`: `data-ended`, and `.sr-only` is empty |
| "starts new words at the first" | at "ab > cd", `words={["xy", "z"]}`: "xy", `2s` |
| "takes any number of colours" | `colors={["red"]}`: `front` and `light` are both `red` |
| "lets nobody select a word that leaves" | `[data-state=out]` and every `[data-rotating-text-size]` have `select-none`; `[data-state=in]` doesn't |
| "keeps a link's underline under the word" | the root, the visible copy, the slot, the pair and the span with `data-rotating-text-hold` have `[text-decoration:inherit]` |

- [ ] **Step 2: Run it.** `npx vitest run --project ui rotating-text` fails: the stub draws nothing.
- [ ] **Step 3: Write the component** in the frame of §4.2, with the DOM, classes and CSS of §6.8. All pass. `npm run lint && npm run typecheck` pass. Commit: `Add Rotating Text`.
- [ ] **Step 4: The scenes,** `e2e/fixture/effects/rotating-text.tsx`:

```tsx
import { RotatingText } from "glowyx-ui";
import { useState } from "react";

const words = ["brilliant", "fast", "people remember", "yours"];

export function Headline() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <h1 data-line="">
        Build something <RotatingText words={words} interval={0.4} paused={paused} />{" "}
        <i data-beside="">today</i>
      </h1>
      <p data-beside="">The next line</p>
    </>
  );
}

export function Ends() {
  return (
    <h1 data-line="">
      Build something <RotatingText words={["fast", "yours"]} interval={0.3} loop={false} />
    </h1>
  );
}

export function NoRest() {
  return (
    <h1>
      <RotatingText words={["fast", "brilliant"]} interval={0} />
    </h1>
  );
}
```

- [ ] **Step 5: The spec,** `e2e/effects/rotating-text.spec.ts`, with `running`, `copied`, `watch` and `places` of block B after its first lines:

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("rotating-text");
// A change that has begun is finished, and its colour cools, before it is still.
testEffectPage("rotating-text", open, { scene: "Headline", continuous: true, settle: 1200 });

/** The word that comes, or that stands. */
const word = (root: Locator) =>
  root.locator("[data-rotating-text-ink]").last();

test("nothing beside it moves for a whole round", async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-rotating-text]");
  const root = await open(page, "Headline", { hydrate: 300 });
  // In the page, because each word stands for less than a second.
  await root.evaluate(async (el) => {
    for (const text of ["yours", "brilliant"]) {
      while ([...el.querySelectorAll("[data-rotating-text-ink]")].at(-1)?.textContent !== text) {
        await new Promise(requestAnimationFrame);
      }
    }
  });
  expect(await places(page)).toBe(1);
});

test("the letters stand still while the light crosses them", async ({ page }) => {
  const root = await open(page, "Headline");
  const { wipes, places } = await root.evaluate(async (el) => {
    const seen = new Map<Element, Set<string>>();
    const end = performance.now() + 2000;
    let wipes = 0;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      if (el.querySelector("[data-state=out]")) wipes++;
      for (const ink of el.querySelectorAll("[data-rotating-text-ink]")) {
        const { x, y } = ink.getBoundingClientRect();
        const places = seen.get(ink) ?? new Set();
        seen.set(ink, places.add(`${Math.round(x)}, ${Math.round(y)}`));
      }
    }
    return { wipes, places: [...seen.values()].map((places) => places.size) };
  });
  expect(wipes).toBeGreaterThan(5);
  expect(new Set(places)).toEqual(new Set([1]));
});

test("paused at any moment, it ends on a whole word and stands still", async ({ page }) => {
  const root = await open(page, "Headline");
  for (let i = 0; i < 7; i++) {
    await page.waitForTimeout(100 + i * 70);
    await page.getByRole("button", { name: "Pause motion" }).click();
    await page.waitForTimeout(700);
    const shown = await root.evaluate((el) => {
      const left = (piece: Element | null) => piece?.getBoundingClientRect().x ?? Number.NaN;
      const pair = el.querySelector("[data-rotating-text-pair]") as Element;
      const now = [...pair.querySelectorAll("[data-rotating-text-hold]")].at(-1)?.parentElement;
      const old = pair.querySelector("[data-state=out]");
      return {
        moved: Math.abs(left(now ?? null) - left(pair)),
        oldIsGone: !old || left(old) >= pair.getBoundingClientRect().right - 1,
      };
    });
    expect(shown.moved, `pause ${i}`).toBeLessThan(1);
    expect(shown.oldIsGone, `pause ${i}`).toBe(true);
    await page.waitForTimeout(500);
    expect(await running(root), `pause ${i}`).toBe(0);
    await page.getByRole("button", { name: "Resume motion" }).click();
  }
});

test("scrolled away in mid-change, it holds there and goes on from there", async ({ page }) => {
  const root = await open(page, "Headline");
  await page.evaluate(() => {
    document.body.style.paddingBottom = "300vh";
  });
  const wipe = () =>
    root.evaluate((el) =>
      Number(
        el
          .getAnimations({ subtree: true })
          .find((a) => (a as CSSAnimation).animationName === "glowyx-rotating-text-open")?.currentTime,
      ),
    );
  // In the page, because a wipe takes only .56 s.
  await root.evaluate(async (el) => {
    for (;;) {
      const wipe = el
        .getAnimations({ subtree: true })
        .find((a) => (a as CSSAnimation).animationName === "glowyx-rotating-text-open");
      const at = Number(wipe?.currentTime);
      if (at > 100 && at < 300) break;
      await new Promise(requestAnimationFrame);
    }
    scrollTo(0, document.body.scrollHeight);
  });
  await expect(root).toHaveAttribute("data-paused", "");
  await page.waitForTimeout(50);
  expect(await running(root)).toBe(0);
  const held = await wipe();
  expect(held).toBeGreaterThan(100);
  expect(held).toBeLessThan(560);
  await page.waitForTimeout(200);
  expect(await wipe()).toBe(held);
  const old = await word(root).textContent();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(word(root)).not.toHaveText(old ?? "");
});

test("where nothing moves, a cycle shows its first word and an ending one its last", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Headline");
  expect(await copied(page.locator("[data-line]"))).toBe("Build something brilliant today");
  await open(page, "Ends");
  expect(await copied(page.locator("[data-line]"))).toBe("Build something yours");
});

test("the first word stands without script", async ({ page }) => {
  await open(page, "Headline", { hydrate: "never" });
  await page.waitForTimeout(1000);
  expect(await copied(page.locator("[data-line]"))).toBe("Build something brilliant today");
});

test("prints the word it is on", async ({ page }) => {
  const root = await open(page, "Headline");
  await expect(root.locator("[data-state=in]")).toHaveText("fast");
  await page.emulateMedia({ media: "print" });
  const printed = await root.evaluate((el) =>
    [...el.querySelectorAll("[data-rotating-text-ink]")]
      .filter((ink) => getComputedStyle(ink).visibility === "visible")
      .map((ink) => ink.textContent),
  );
  expect(printed).toEqual([await word(root).textContent()]);
});

test("the last word stays, also after its panel was hidden", async ({ page }) => {
  const root = await open(page, "Ends");
  await expect(root.locator("[data-ended]")).toHaveText("yours");
  expect(await copied(page.locator("[data-line]"))).toBe("Build something yours");
  await root.evaluate((el) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
  });
  expect(await running(root)).toBe(0);
});

test("without a rest, no change is cut short", async ({ page }) => {
  const root = await open(page, "NoRest");
  const steps = await root.evaluate(async (el) => {
    const pair = () => el.querySelector("[data-rotating-text-pair]");
    const steps: number[] = [];
    let [was, since] = [pair(), performance.now()];
    while (steps.length < 6) {
      await new Promise(requestAnimationFrame);
      if (pair() === was) continue;
      steps.push(performance.now() - since);
      [was, since] = [pair(), performance.now()];
    }
    return steps.slice(1);
  });
  // A frame less, because the clock and the frames don't begin together.
  for (const step of steps) expect(step).toBeGreaterThan(530);
});

test("the light crosses in reading order", async ({ page }) => {
  for (const [dir, way] of [["ltr", 1], ["rtl", -1]] as const) {
    const root = await open(page, "Headline", { dir });
    const crossed = await root.evaluate(async (el) => {
      const beam = () => el.querySelector("[data-rotating-text-beam]");
      while (!beam()) await new Promise(requestAnimationFrame);
      const start = beam()?.getBoundingClientRect().x ?? Number.NaN;
      await new Promise((resolve) => setTimeout(resolve, 400));
      return (beam()?.getBoundingClientRect().x ?? Number.NaN) - start;
    });
    expect(crossed * way, dir).toBeGreaterThan(40);
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("the words still change, without the light", async ({ page }) => {
    const root = await open(page, "Headline");
    await expect(root.locator("[data-state=in]")).toHaveText("fast");
    await expect(root.locator("[data-rotating-text-beam]")).toBeHidden();
  });
});
```

- [ ] **Step 6: Run it** after `npm run build`, in all three projects. It passes. Commit: `Test Rotating Text in three engines`.
- [ ] **Step 7: See the browser checks fail:**

| Change in the built file | What fails |
|---|---|
| the sizers of the slot drawn for the current word only: `[word].map` for `words.map` | "nothing beside it moves…" |
| the animation out of the rule for `[data-state=in] [data-rotating-text-hold]` | "the letters stand still…" |
| `[data-paused]:not([data-paused=asked]) *` as `[data-paused] *` | "paused at any moment…": two half words |
| the whole rule for `[data-paused]` out | "scrolled away in mid-change…", and the check of `paused` in `testEffectPage` |
| the rule that shows `data-rotating-text-final` out | "where nothing moves…", at "yours" |
| `[data-state=out]{visibility:hidden}` out | "prints the word it is on" |
| `:not([data-ended])` out | "the last word stays…" |
| `stay + 0.56` as `stay` | "without a rest…" |
| `rtl:[--glowyx-rotating-text-way:-1]` out | "the light crosses in reading order", rtl |
| `forced-colors:hidden` out | "the words still change…" |
| `box-border` out | "an app's reset changes nothing…" |

- [ ] **Step 8: The two examples.** Both are `"use client"`, with the state and the button of `aurora-hero.tsx`. The button comes last, in a `div` with `className="flex flex-col items-center gap-6"`.

| File | Before the button |
|---|---|
| `rotating-text-headline-ending.tsx`, `RotatingTextHeadlineEnding` | `<p className="font-extrabold font-stretch-expanded text-4xl tracking-tight">Build something <RotatingText words={["brilliant", "fast", "yours"]} paused={paused} /></p>` |
| `rotating-text-last-word-stays.tsx`, `RotatingTextLastWordStays` | the same `p`, with `Ship it <RotatingText words={["someday", "soon", "today"]} loop={false} paused={paused} />` |

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: the light sits on the edge between the two words, and no letter is cut off when a word stands. Commit: `Show Rotating Text in the docs`.
- [ ] **Step 9: Finish,** with the commands under "Finishing an effect". The budget is 2,500 B.

---

### Tasks 13 to 16: what the four backgrounds share

Particles, Grid Pattern, Waves and Beams keep one contract (design §4.10), and their tests start with the same lines. Those lines are here once, written for Waves. **Each task copies them into its own files** with its own name and slug, because the four share no file. A task says which of the blocks it takes. Let `npx biome check --write` wrap the long lines.

**Block A: unit tests,** in `<slug>.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Waves } from "./waves.js";

testEffectContract({
  slug: "waves",
  render: (props) => <Waves {...props} />,
  continuous: true,
  decorative: true,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-waves]") as HTMLElement;
/** Its CSS, as the server sends it. */
const css = /<style[^>]*>([\s\S]*?)<\/style>/.exec(renderToString(<Waves />))?.[1] ?? "";

it("fills its parent from behind, and stays out of forced colours and print", () => {
  render(<Waves />);
  expect(root()).toHaveClass(
    "pointer-events-none", "absolute", "inset-0", "-z-10", "overflow-hidden",
    "rounded-[inherit]", "forced-colors:hidden", "print:hidden",
  );
});
```

**Block B: unit test of the three that move with CSS** (Grid Pattern, Waves, Beams), with the effect's own keyframe name:

```tsx
it("moves only when nobody has asked for less motion", () => {
  const [always = "", moving = ""] = css.split("@media (prefers-reduced-motion: no-preference)");
  expect(always).not.toContain("animation:");
  expect(moving).toContain("animation:glowyx-waves-run");
});
```

**Block C: two scenes,** in `e2e/fixture/effects/<slug>.tsx`. The heights are fixed, so that the light has the same room with and without a reset:

```tsx
import { Waves } from "glowyx-ui";
import { useState } from "react";

/** The parent, with the three declarations the docs name. */
const parent = {
  position: "relative",
  isolation: "isolate",
  overflow: "hidden",
  height: 480,
} as const;

export function Hero() {
  const [paused, setPaused] = useState(false);
  return (
    <section
      style={{
        ...parent,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        textAlign: "center",
      }}
    >
      <Waves paused={paused} />
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <h1 style={{ margin: 0, fontSize: 36 }}>Build something brilliant</h1>
      <p style={{ margin: 0, maxWidth: 288, color: "var(--muted-foreground)" }}>
        Light that moves only while you can see it, behind words that stay readable.
      </p>
    </section>
  );
}

/** The light alone, as large as the window. */
export function Bare() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <Waves />
    </section>
  );
}
```

**Block D: the browser spec,** in `e2e/effects/<slug>.spec.ts`. Import from `./page.js` only what the spec uses:

```ts
import { expect, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage, worstContrast } from "./page.js";

const { open } = effectPage("waves");
testEffectPage("waves", open, { scene: "Hero", continuous: true });

test("fills its section, lets clicks through, and is gone on paper and in forced colours", async ({
  page,
  browserName,
}) => {
  const root = await open(page, "Hero");
  const section = page.locator("section");
  expect(await root.boundingBox()).toEqual(await section.boundingBox());
  // Nothing but light is in the corner, so a click there is the section's.
  const hit = await section.evaluate((el) => {
    const { right, bottom } = el.getBoundingClientRect();
    return document.elementFromPoint(right - 4, bottom - 4) === el;
  });
  expect(hit).toBe(true);
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeHidden();
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await expect(root).toBeHidden();
});
```

**Block E: the same spec, for the three that move with CSS.** §4.10 promises that the still picture is the first frame, so that hydration shows no jump.

```ts
/** The largest difference in any colour channel of two pictures of one size, from 0 to 255. */
function difference(page: Page, one: Buffer, other: Buffer): Promise<number> {
  return page.evaluate(
    async (pictures) => {
      const [a, b] = await Promise.all(
        pictures.map(async (png) => {
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context?.drawImage(image, 0, 0);
          return context?.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (!a || !b || a.length !== b.length) throw new Error("The pictures differ in size");
      let most = 0;
      for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
      return most;
    },
    [one.toString("base64"), other.toString("base64")],
  );
}

/** Stops every animation in the page at a share of its cycle, from 0 to 1. */
async function hold(page: Page, share: number): Promise<void> {
  await page.evaluate(async (at) => {
    const all = document.getAnimations();
    for (const animation of all) {
      animation.pause();
      animation.currentTime = at * Number(animation.effect?.getComputedTiming().duration);
    }
    await Promise.all(all.map((animation) => animation.ready));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, share);
}

test("shows its first frame when it stands still, and without script", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 480 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Bare");
  const still = await page.screenshot();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "Bare", { hydrate: "never" });
  await page.waitForTimeout(2000);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(8);
  await open(page, "Bare");
  await hold(page, 0);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(8);
  // And there is something to compare: a third of the way on, the light is elsewhere.
  await hold(page, 0.33);
  expect(await difference(page, still, await page.screenshot())).toBeGreaterThan(8);
});

test("pausing holds the frame it is on, and playing goes on from there", async ({ page }) => {
  const root = await open(page, "Hero");
  const clocks = () =>
    root.evaluate(async (el) => {
      const all = el.getAnimations({ subtree: true });
      // An animation says "paused" a frame before its clock stops.
      await Promise.all(all.map((animation) => animation.ready));
      return all.map((animation) => Number(animation.currentTime));
    });
  await expect.poll(async () => (await clocks())[0] ?? 0).toBeGreaterThan(300);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(root).toHaveAttribute("data-paused", "asked");
  const held = await clocks();
  await page.waitForTimeout(300);
  expect(await clocks()).toEqual(held);
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect(root).not.toHaveAttribute("data-paused");
  const next = await clocks();
  next.forEach((at, i) => {
    expect(at).toBeGreaterThanOrEqual(held[i] ?? Number.NaN);
    expect(at - (held[i] ?? 0)).toBeLessThan(2000);
  });
});
```

**Seeing the browser checks fail.** They load the built package. So change one thing in `packages/ui/dist/components/effects/<slug>.js`, run the spec, read the failure, and build again. Only take classes out this way: `dist/styles.css` holds none that the source didn't have at the build. For the blocks above:

| Change in the built file | What fails |
|---|---|
| `pointer-events-none` out | "fills its section…": the click lands on the effect |
| `print:hidden` out, then `forced-colors:hidden` out | the same test, at its two `toBeHidden` |
| the rule for `[data-paused]` out | "pausing holds the frame it is on…", and the two checks of `testEffectPage` on `paused` and scrolling |
| the `@media` line without its condition: `@media all{` | "nothing runs under reduced motion" |

**Finishing an effect.** The docs entry of each is final since Task 4b. Read it beside what you built, and change it only where it says something the effect doesn't do. The last step of each task runs these, all from the repository's root:

```
git grep -n "stub: milestone 6" -- "*<slug>*"            finds nothing
npm run build                                            ends with "size ok": the effect is in its budget
npx playwright test <slug> --project effects-chromium --project effects-firefox --project effects-webkit
npx playwright test cost --project effects-chromium -g <slug>      passes, and is no longer skipped
npx playwright test scope --project package              every piece with a class of ours has our mark
npm run registry:check                                   the copied file installs, builds and lints
npm run verify
```

---

### Task 13: Particles

Design §6.9, with §4.5 and §4.10. The arithmetic is in `lib/particle-field.ts`, which knows nothing of React; the component connects it to props, screen and theme. Build the two in that order.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/lib/particle-field.ts`; `packages/ui/src/components/effects/particles.tsx`; `apps/docs/src/examples/particles-hero.tsx`, `particles-follow-the-pointer.tsx`
- Create: `packages/ui/src/lib/particle-field.test.ts`; `packages/ui/src/components/effects/particles.test.tsx`; `packages/ui/e2e/effects/particles.spec.ts`; `packages/ui/e2e/fixture/effects/particles.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/particles.ts`

**Interfaces:**
- Consumes: `useAttach`, `useRunning`, `useSpeed`, `pausedValue`, `useFrame`, `useReducedMotion`; `multiplier`; `cobalt`, `coral`, `sun`, `pickColors`; `countCanvasCalls`, `triggerResize`, `triggerIntersection`, `setReducedMotion`, `MockResizeObserver`; `testEffectContract`; `effectPage`, `testEffectPage`, `contrastNextToText`, `worstContrast`.
- Produces: `Particles`, `ParticlesOwnProps`, `ParticlesProps`; everything that §6.9 lists for `lib/particle-field.ts`, and nothing else.

**What the design leaves to you, and what is easy to get wrong in the field:**
- **Its size** is `root.clientWidth` × `root.clientHeight`. `getBoundingClientRect()` changes with a transform on a parent. It is read for the pointer only, because the pointer is in window pixels.
- **"Over the section"**, after a scroll, means inside the root's own rectangle. The root fills the section.
- **`createField` also answers `null` where there is no `ResizeObserver`.** The server's picture is the still form then.
- **`context` can be `null`,** and Biome forbids `context!`. Return early, and write the helpers below as arrow functions in constants: TypeScript keeps what it knows about a `const` in those, but not in a `function` declaration.
- **`resize` and `scroll` go on `window`,** the second with `{ capture: true, passive: true }`. It is taken off with `{ capture: true }`, or it stays.
- **A handler for the pointer reads no box.** It keeps `clientX` and `clientY`.
- **`set` with `still`** makes every speck visible at once, the ones that were fading in included.

#### The field

- [ ] **Step 1: Failing tests for the plain functions,** in `particle-field.test.ts`.

| Test | Asserts |
|---|---|
| puts each speck in the same place everywhere | `speck(0)` is close to `u` .278060, `v` .136205, `r` .816395, `pace` 3.584427; `speck(499)` to `u` .969950, `v` .421870. Six decimals |
| spreads any first few specks evenly | of the first 36, each of the eight cells of a 4 × 2 grid holds 3 to 7; of the first 209, 20 to 34 |
| shades from one light to the next, and to grey | `shade(1)` → 1, 0, 0, 0; `.66` → .5, .5, 0, 0; `.5` → 0, 1, 0, 0; `.34` → 0, .5, .5, 0; `.2` → 0, 0, 1, 0; `.1` → 0, 0, .5, .5; `0` → 0, 0, 0, 1. For 101 steps from 0 to 1 the four add up to 1, and no more than two are above 0 |
| is warm where the light has been | `stillHeat(.7, .34)` is 1, `stillHeat(.16, .51)` about .43, `stillHeat(.15, .74)` about .243, `stillHeat(.95, .95)` 0 |
| the falloff ends in nothing | `FALLOFF` is the six pairs of §6.9, "The halo" |

  Two decimals are enough for `shade` and `stillHeat`. For the counts of the still picture, a helper that the next tests use as well:

```ts
const box = { left: 0, top: 0, width: 960, height: 480 };

/** Circles in the still picture of the first `count` specks: one between two shades is drawn as two. */
function stillCircles(count: number, width: number, height: number): number {
  let circles = 0;
  for (let i = 0; i < count; i++) {
    const { u, v } = speck(i);
    circles += shade(stillHeat(u, v, width, height)).filter((weight) => weight >= 0.02).length;
  }
  return circles;
}

it("has 209 specks in a box of 960 × 480, 20 of them between two shades", () => {
  expect(stillCircles(209, 960, 480)).toBe(229);
});
```

- [ ] **Step 2: Run them.** `npx vitest run --project ui particle-field` fails: the stub gives zeros, and `FALLOFF` is empty.
- [ ] **Step 3: Write** `hash`, `speck`, `shade`, `stillHeat` and the constants, with the table of `PATH` as numbers. Run again: they pass.
- [ ] **Step 4: Failing tests for the field.** Its own canvas context records the circles, and the test hands the field its frames, so no clock is needed:

```ts
interface Circle { x: number; y: number; r: number; alpha: number; colour: string }

const colours = ["rgb(12, 15, 22)", "rgb(58, 107, 245)", "rgb(255, 111, 87)", "rgb(243, 209, 60)"];
let calls: Map<string, number>;
/** The last picture. */
let circles: Circle[] = [];
let pictures = 0;
let field: Field | null = null;

beforeEach(() => {
  Object.assign(box, { left: 0, top: 0, width: 960, height: 480 });
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => box.width);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => box.height);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(box.left, box.top, box.width, box.height),
  );
  calls = countCanvasCalls();
  circles = [];
  pictures = 0;
  // Every canvas shares this one context, and it keeps what is set on it.
  const context = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
  context.clearRect = () => {
    circles = [];
    pictures++;
  };
  context.arc = (x, y, r) => {
    circles.push({ x, y, r, alpha: context.globalAlpha, colour: String(context.fillStyle) });
  };
});
afterEach(() => {
  field?.destroy();
  field = null;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const still: FieldOptions = { density: 1, speed: 1, interactive: false, still: true };

/** A section with the pieces of Particles in it, and its field in `field`. */
function build(options: Partial<FieldOptions> = {}) {
  const section = document.createElement("section");
  const root = document.createElement("div");
  const canvas = document.createElement("canvas");
  const light = document.createElement("div");
  const inks = colours.map((colour) => {
    const ink = document.createElement("i");
    ink.style.color = colour;
    ink.style.opacity = "0.5";
    return ink;
  });
  root.append(light, canvas, ...inks);
  section.append(root);
  document.body.append(section);
  field = createField(root, canvas, light, inks, { ...still, ...options });
  return { section, root, canvas, light, inks };
}

/** Plays that many seconds, in the longest steps `useFrame` gives. */
const play = (seconds: number) => {
  for (let i = 0; i < Math.round(seconds / 0.05); i++) field?.advance(0.05);
};
const places = () => new Set(circles.map(({ x, y }) => `${x} ${y}`)).size;
const move = (on: Element, clientX: number, clientY: number, pointerType = "mouse") =>
  on.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }));
/** Where the light was moved to: x and y in pixels, and its size. */
const lamp = (light: HTMLElement) =>
  /translate3d\(([-\d.]+)px, ?([-\d.]+)px.*scale\(([-\d.]+)\)/
    .exec(light.style.transform)
    ?.slice(1)
    .map(Number);
```

  Set the screen's ratio with `vi.stubGlobal("devicePixelRatio", 3)`.

| Test | Does and asserts |
|---|---|
| draws the still picture at once | `build()`: 229 circles in 209 places, one picture; the light is at 0, 0 and size 1; `createRadialGradient` was called 3 times |
| draws a cold speck grey, and a lit one larger, over a halo | a circle is `r` in the grey ink or `1.2 * r` in one of the three colours; `drawImage` was called once for each circle that isn't grey |
| takes its strengths from the inks | the largest `alpha` is .5 |
| keeps a plain colour where the canvas can't read the theme's | below |
| follows the size and `density` | `it.each`: 320 × 560 → 41, 81, 163 at .5, 1 and 2; 960 × 480 → 105, 209, 419; 1440 × 800 → 250, 500, 500; 1920 × 1080 → 250 at .5; 100 × 60 → 12 at .5, 1 and 2 |
| draws nothing in an empty box, and comes back unchanged | a box of 0 × 0: no picture. In print: play 2 s, make the box 0 × 0 and call `triggerResize`, then 960 × 480 again: no picture between, and the same places after |
| shows a turned phone what a fresh load would show | `build()` at 320 × 560, then 960 × 480 and `triggerResize(root)`: 229 circles before the call returns |
| is as sharp as the screen, up to twice, and never huge | `devicePixelRatio` 3 at 960 × 480 → a canvas of 1920 × 960; 2 at 2000 × 8000 → 1414 × 5657 |
| sees another screen without a resize of its box | ratio 1, then set 2 and dispatch `resize` on `window`: 1920 × 960. The same with one `advance(.05)` in place of the event |
| draws 30 pictures a second | 8 calls of `advance(.016)` make 4 pictures |
| moves each speck at its own pace, times `speed` | `it.each([1, 3])`: after one `advance(.05)`, the circle nearest to where speck i began is `speck(i).pace * .05 * speed` away, for i under 36, three decimals |
| brings a speck back on the other side | after 300 s all 209 are there, none further out than 2.1% of the box |
| cools through the three lights in six seconds | below |
| fades new specks in | not still: the circles with an `alpha` above 0 are in 36 places. After .85 s all have one. Play 2 s, make the box 1440 × 800: 291 circles are at 0. `set({ ...still })` shows them all at once |
| drops the last numbers first | 960 × 480 to 320 × 560 while `t` is 0: 81 places, those of `speck(0)` to `speck(80)` |
| holds still and goes on from there | play 2 s, `set({ ...still })`: the same places. `set` without `still` and one step: no speck has moved more than .5 px |
| wanders by itself | not `interactive`, 20 s: the light is within 60 px of where the wander formula is at `t` = 20. It lags a little, because it eases |
| follows a mouse and a pen, not a finger | `it.each(["mouse", "pen"])`: after `move(section, 96, 432)` and 2 s, within 1 px of -576, 268.8, size .6. With `"touch"`, exactly where a field without a pointer is after 2 s |
| reads the box once, and again after a scroll | following for 2 s reads `getBoundingClientRect` once. Then `box.top = -40` and a `scroll`: after 2 s the light is at -576, 308.8, and the box was read twice |
| hears a panel scroll | the same with `new Event("scroll")`, which doesn't bubble, dispatched on `document.body` |
| goes back to its own way when the section is scrolled from under the pointer | `box.top = -2000`, `scroll` on `window`, 3 s: size over .99 |
| lets go when the pointer leaves, and when `interactive` is turned off | `pointerleave` on the section; `set` with `interactive: false`, and a move after it: size over .99 two seconds later |
| looks at a theme change on the next frame | below |
| makes no new halos for an ancestor that moves | below |
| ends when it is destroyed | the calls of `removeEventListener` on the section match those of `addEventListener`, type and listener; `MockResizeObserver.instances` is empty; a move, a `scroll`, a `resize` and a class on the section make no picture |
| answers null without a 2D context, or without ResizeObserver | `HTMLCanvasElement.prototype.getContext = () => null`; `vi.stubGlobal("ResizeObserver", undefined)` |

  Four in code:

```ts
// Cooling counts real seconds, so a slower light changes nothing here.
it.each([1, 0.25])("cools through the three lights in six seconds, at speed %s", (speed) => {
  const { section } = build({ still: false, interactive: true, density: 2, speed });
  /** The colours, by their place in the list, of the specks around the point (240, 240). */
  const near = () => [
    ...new Set(
      circles
        .filter(({ x, y }) => Math.hypot(x - 240, y - 240) < 40)
        .map(({ colour }) => colours.indexOf(colour)),
    ),
  ];
  move(section, 240, 240);
  play(3);
  expect(near()).toEqual([1]);
  move(section, 900, 240);
  play(1);
  expect(near()).toEqual([1]);
  play(2);
  expect(near()).toEqual([2]);
  play(2);
  expect(near()).toEqual([3]);
  play(2);
  expect(near()).toEqual([0]);
});

it("looks at a theme change on the next frame", async () => {
  vi.useFakeTimers();
  const { section, inks } = build();
  (inks[0] as HTMLElement).style.color = "rgb(240, 240, 245)";
  section.className = "dark";
  await vi.advanceTimersByTimeAsync(17);
  expect(pictures).toBe(2);
  expect(calls.get("createRadialGradient")).toBe(6);
  expect(circles.some(({ colour }) => colour === "rgb(240, 240, 245)")).toBe(true);
});

it("makes no new halos for an ancestor that moves", async () => {
  vi.useFakeTimers();
  const { section } = build();
  const read = vi.spyOn(window, "getComputedStyle");
  for (let i = 0; i < 60; i++) {
    section.style.setProperty("--x", String(i));
    await vi.advanceTimersByTimeAsync(16);
  }
  // Four inks, and four looks in this second, or one more.
  expect(read.mock.calls.length).toBeLessThanOrEqual(20);
  expect(calls.get("createRadialGradient")).toBe(3);
  expect(pictures).toBe(1);
});

it("keeps a plain colour where the canvas can't read the theme's", () => {
  const context = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
  let fill: CanvasRenderingContext2D["fillStyle"] = "";
  Object.defineProperty(context, "fillStyle", {
    get: () => fill,
    set: (value: typeof fill) => {
      if (!String(value).startsWith("rgb")) fill = value;
    },
  });
  build();
  expect(circles).toHaveLength(229);
  const plain = ["#0c0f16", "#3a6bf5", "#ff6f57", "#f3d13c"];
  expect(circles.filter(({ colour }) => !plain.includes(colour))).toEqual([]);
});
```

- [ ] **Step 5: Run them.** All fail: the stub's `createField` answers `null`.
- [ ] **Step 6: Write `createField`** from §6.9. It starts by reading the inks, then sizes the canvas, then draws. Run again until all pass. Then see three of them fail for their own reason, one change at a time: `dt / 6` as `dt / 3` ("cools…"), a rectangle that is kept after a scroll ("reads the box once…"), and no wait of 250 ms ("makes no new halos…": 240 reads). Commit: `Work out the dust and the light of Particles`.

#### The component

- [ ] **Step 7: Failing unit tests,** `particles.test.tsx`: block A, and the tests below. A `beforeEach` at the top of the file calls `countCanvasCalls()`, for the contract too: without it jsdom has no 2D context and says so on the console, which the contract's hydration test takes for a warning.

  "On screen" is `act(() => triggerIntersection(root(), true))`, and pictures are counted as calls of `clearRect`, with the box of step 4 stubbed.

| Test | Does and asserts |
|---|---|
| sends the light and 36 specks, each in its place | the server's HTML has `[data-particles-light]`; the pairs of `cx` and `cy` in its `svg` are 36, and equal `speck(i)` for i under 36, in percent with one decimal |
| gives the specks and the canvas the same strengths | the classes of the four `g` directly under the `svg` are those of the four `[data-particles-ink]`, in any order |
| keeps two of them on a page apart | two in one `renderToString`: every `id` is there once, matches `/^[\w-]+$/`, and each `url(#…)` names one of them |
| gives way to the canvas | after `render` there is no `svg`, and `clearRect` was called |
| keeps the server's picture where a canvas can't draw | `getContext` answers `null`: the `svg` stays, on screen too, and nothing is thrown |
| draws while it is on screen, and not otherwise | fake timers. On screen: nine frames of 16 ms make 4 pictures. Off screen, with `paused`, with `speed={0}` and with `setReducedMotion(true)`: none, `it.each` |
| freezes when less motion is asked for | running, then `act(() => setReducedMotion(true))`: one more picture at most, then none |
| looks for another theme twice a second, moving or still | reduced motion, on screen: change `style.color` of an ink directly, which no observer reports. 500 ms later: 3 more gradients. Off screen: none |
| takes one, two, four and no colours | the inks after the first: `["red"]` → red three times; `["red", "blue"]` → red, blue, blue; four → the first three; `[]` → `var(--glow-1, …)`, `var(--glow-2, …)`, `var(--glow-3, …)`. `--glowyx-particles-1` on the root is the first |
| draws new colours at once | `rerender` with `colors={["rgb(1, 2, 3)"]}`, under reduced motion: 3 more gradients |
| draws a new density at once | the same with `density={2}`: 1 more picture. `density={0}` draws what `1` draws |
| fades the specks behind text, unless it is told not to | `data-quiet` is there; with `quiet={false}` it isn't. In the CSS every `mask-image` has a `-webkit-mask-image` before it |
| listens once in StrictMode | spies on `window`: `scroll` was added once more often than it was taken off, and so was `resize` |

- [ ] **Step 8: Run them.** `npx vitest run --project ui particles` fails: the stub draws nothing.
- [ ] **Step 9: Write the component.** Structure, classes and CSS are in §6.9, the root in §4.10. This is how the field hangs on it. The shape matters: the lint of the copied files forbids a ref read while rendering, a missing dependency and a state set directly in an effect.

```tsx
const { rate, stopped } = useSpeed(speed, paused);
const onScreen = useRunning(ref);
const still = useReducedMotion() || stopped;
const [drawn, setDrawn] = useState(false);

const options = useMemo<FieldOptions>(
  () => ({ density: multiplier(density), speed: rate, interactive, still }),
  [density, rate, interactive, still],
);
const field = useRef<Field | null>(null);
const latest = useRef(options);
useEffect(() => {
  latest.current = options;
  field.current?.set(options);
}, [options]);

const attach = useCallback((root: HTMLElement) => {
  const canvas = root.querySelector("canvas");
  const light = root.querySelector<HTMLElement>("[data-particles-light]");
  const inks = [...root.querySelectorAll<HTMLElement>("[data-particles-ink]")];
  if (!canvas || !light) return undefined;
  field.current = createField(root, canvas, light, inks, latest.current);
  if (field.current) setDrawn(true);
  return () => {
    field.current?.destroy();
    field.current = null;
  };
}, []);
useAttach(ref, attach);

const lights = pickColors(colors, [cobalt, coral, sun]);
const palette = lights.join();
// biome-ignore lint/correctness/useExhaustiveDependencies: another palette is what there is to look at
useEffect(() => {
  field.current?.look();
}, [palette]);

// Not every change of theme is an attribute: a new stylesheet or a media query is none.
useEffect(() => {
  if (!onScreen) return;
  const look = () => field.current?.look();
  look();
  const timer = setInterval(look, 500);
  return () => clearInterval(timer);
}, [onScreen]);

useFrame((delta) => field.current?.advance(delta), onScreen && !still);
// in own: "data-paused": pausedValue(stopped, onScreen)
```

  The server's 36 specks are sorted by shade once, at module level, each into its strongest. Give `svg` `aria-hidden="true"`, or Biome asks for a title.
- [ ] **Step 10: Run it.** The unit tests pass. Then take `{ capture: true }` out of the field's `removeEventListener("scroll", …)`: the contract's "leaves nothing behind when it goes" names `window: scroll`. Put it back. Commit: `Add Particles`.

#### In a browser

- [ ] **Step 11: The scenes.** Block C, with `<Particles quiet={false} />` in `Bare`, and two more:

```tsx
/** As the page advises for text that isn't in the middle. */
export function Faint() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <Particles style={{ opacity: 0.3 }} />
    </section>
  );
}

/** A section further down a page that scrolls, with a button far from where the light starts. */
export function Follow() {
  return (
    <div style={{ padding: "400px 0 1200px" }}>
      <section style={parent}>
        <Particles interactive />
        <button type="button" style={{ position: "absolute", left: 160, bottom: 40 }}>
          Start
        </button>
      </section>
    </div>
  );
}
```

- [ ] **Step 12: The spec.** Block D, but with `testEffectPage("particles", open, { scene: "Hero" })`: its checks for continuous effects look for animations, and Particles has none. These take their place:

```ts
const canvas = (page: Page) => page.locator("[data-glowyx-particles] canvas");
const picture = (page: Page) =>
  canvas(page).evaluate((el) => (el as HTMLCanvasElement).toDataURL());
/** Whether the canvas shows something new after 300 ms. */
async function moves(page: Page): Promise<boolean> {
  const before = await picture(page);
  await page.waitForTimeout(300);
  return (await picture(page)) !== before;
}

test("paused holds the dust, after a resize too, and it goes on when it is played", async ({ page }) => {
  await open(page, "Hero");
  await expect.poll(() => moves(page)).toBe(true);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.waitForTimeout(100);
  expect(await moves(page)).toBe(false);
  await page.setViewportSize({ width: 900, height: 720 });
  await page.waitForTimeout(100);
  expect(await moves(page)).toBe(false);
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect.poll(() => moves(page)).toBe(true);
});
```

  - "stands still while it is scrolled away": as the check of the same name in `page.ts`, with `moves` in place of the animations.
  - "holds still under reduced motion, whatever the pointer does": `reducedMotion: "reduce"`, scene `Follow`, scrolled to 300 px. `moves` is `false`, and `picture` is the same after the mouse has crossed the button.
  - "shows light and dust without script": `hydrate: "never"`, two seconds. `canvas` has drawn nothing; the `svg` is visible; the light's middle is within 1 px of 70% and 34% of the root; its computed `opacity` is `.09`, and `.18` with `dark`, two decimals.
  - "takes on another theme while it stands still": reduced motion, scene `Hero`. Keep `picture`, add the class `dark` to `<html>`, and `expect.poll(() => picture(page)).not.toBe(before)`. Open the scene again and do the same with `page.addStyleTag({ content: ":root{--foreground:oklch(0.6 0.2 140)}" })`.
  - "the light comes to the mouse, over a button and in a scrolled page":

```ts
/** Blue pixels of the canvas in a square of 200 px round a point of the window. */
const blueNear = (page: Page, x: number, y: number) =>
  canvas(page).evaluate(
    (el, at) => {
      const canvas = el as HTMLCanvasElement;
      const box = canvas.getBoundingClientRect();
      const ratio = canvas.width / box.width;
      const [left, top] = [(at.x - box.x - 100) * ratio, (at.y - box.y - 100) * ratio];
      // Copied first: Chromium warns about a canvas that is read twice, and a warning fails the test.
      const copy = document.createElement("canvas");
      copy.width = copy.height = Math.round(200 * ratio);
      const context = copy.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      context.drawImage(canvas, -left, -top);
      const pixels = context.getImageData(0, 0, copy.width, copy.height).data;
      let blue = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const [red = 0, , blueness = 0, alpha = 0] = pixels.subarray(i, i + 4);
        if (alpha > 20 && blueness - red > 60) blue++;
      }
      return blue;
    },
    { x, y },
  );

test("the light comes to the mouse, over a button and in a scrolled page", async ({ page }) => {
  await open(page, "Follow");
  await page.evaluate(() => window.scrollTo(0, 300));
  const box = await page.getByRole("button", { name: "Start" }).boundingBox();
  if (!box) throw new Error("No button");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  expect(await blueNear(page, x, y)).toBeLessThan(20);
  await page.mouse.move(x, y, { steps: 5 });
  await expect.poll(() => blueNear(page, x, y)).toBeGreaterThan(100);
});
```

  - The contrast. The dust is moved by script, so the page's clock moves it. The clock runs on between two calls, which `contrastNextToText` needs: it waits for two frames.

```ts
/** What `measure` finds 0, 8 and 20 seconds after the dust began to move. */
async function overTime(page: Page, measure: () => Promise<number[]>): Promise<number[]> {
  await expect(page.locator("[data-glowyx-particles]")).not.toHaveAttribute("data-paused");
  const found = await measure();
  for (const wait of [8000, 12_000]) {
    await page.clock.runFor(wait);
    found.push(...(await measure()));
  }
  return found;
}

for (const dark of [false, true]) {
  const mode = dark ? "dark" : "light";

  for (const width of [960, 320]) {
    test(`text over the dust stays readable, ${mode}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 480 });
      await page.clock.install();
      await open(page, "Hero", { dark });
      const words = page.locator("h1, p");
      const found = await overTime(page, () => contrastNextToText(page, words, [0]));
      expect(Math.min(...found)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test(`the marks keep to their limits, ${mode}`, async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 480 });
    await page.clock.install();
    const worst = async (colour: string) => [
      await worstContrast(page, page.locator("section"), colour, [0]),
    ];
    // At full strength they are for behind large type.
    await open(page, "Bare", { dark });
    expect(Math.min(...(await overTime(page, () => worst("var(--foreground)"))))).toBeGreaterThanOrEqual(3);
    // The light by itself is broad, and keeps the stricter rule.
    await page.addStyleTag({ content: "canvas{visibility:hidden}" });
    expect(Math.min(...(await worst("var(--muted-foreground)")))).toBeGreaterThanOrEqual(4.5);
    await open(page, "Faint", { dark });
    expect(Math.min(...(await overTime(page, () => worst("var(--muted-foreground)"))))).toBeGreaterThanOrEqual(4.5);
  });
}
```

- [ ] **Step 13: Build and run the spec** in all three projects. Then see it fail:

| Change in the built file | What fails |
|---|---|
| `glowyx ` out of the light's classes | "shows light and dust without script": the opacity is 1 |
| `quiet = true` as `quiet = false` | "text over the dust stays readable": about 1.7 |
| in `lib/particle-field.js`, no `MutationObserver`, and in `particles.js` no interval | "takes on another theme…" |
| the goal without the root's `left` and `top` | "the light comes to the mouse…" |
| `onScreen && !still` as `true` | "paused holds the dust…", "stands still…" and "holds still under reduced motion…" |

  Commit: `Test Particles in three engines`.

#### In the docs

- [ ] **Step 14: The two examples.** Both start from `aurora-hero.tsx`: the same `"use client"`, imports and state, and the same button below the words. In each, `Particles` stands where `Aurora` does.

| File | What differs |
|---|---|
| `particles-hero.tsx`, `ParticlesHero` | `<Particles paused={paused} />`; `min-h-96` in place of `min-h-72`; the headline "Dust in the light", and under it `<p className="max-w-md text-muted-foreground">Each speck glows as the light passes over it, then cools and goes quiet again.</p>` |
| `particles-follow-the-pointer.tsx`, `ParticlesFollowThePointer` | `<Particles interactive paused={paused} />`; `min-h-96`; the headline "Move the mouse over this panel", and in the same muted line "The light comes to the pointer, and finds its own way again when you leave." |

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: no word sits on a bright speck, and the text in the preview stays inside the quiet middle. Commit: `Show Particles in the docs`.
- [ ] **Step 15: Finish,** with the commands under "Finishing an effect", also for `particle-field`. The budget is 5,200 B.

---

### Task 14: Grid Pattern

Design §6.10, with §4.10. Two masks that stand still, and two lights that slide behind them.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/grid-pattern.tsx`; `apps/docs/src/examples/grid-pattern-dots.tsx`, `grid-pattern-lines.tsx`
- Create: `packages/ui/src/components/effects/grid-pattern.test.tsx`; `packages/ui/e2e/effects/grid-pattern.spec.ts`; `packages/ui/e2e/fixture/effects/grid-pattern.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/grid-pattern.ts`

**Interfaces:**
- Consumes: `useSpeed`, `useRunning`, `pausedValue`; `within`, `seconds`; `cobalt`, `coral`, `sun`, `pickColors`; `testEffectContract`; `effectPage`, `testEffectPage`, `contrastNextToText`, `worstContrast`.
- Produces: `GridPattern`, `GridPatternOwnProps`, `GridPatternProps`.

**Easy to get wrong:**
- `gap` goes through `within(gap ?? base, 8, 400, base)`, with `base` 24 or 40 by `variant`. So `NaN` gives the variant's own default.
- The resting sheet needs `glowyx` in front of its two classes. The two lights and the lit sheet have no class, and so no mark.
- The three classes for the strengths stay whole in the source, one string each. A caller's `[--glowyx-grid-pattern-mix-3:20%]` then takes the place of ours.
- The rule for `[data-quiet]` is on the root, over both sheets.

- [ ] **Step 1: The failing unit tests,** `grid-pattern.test.tsx`: blocks A and B, with the keyframe `glowyx-grid-pattern-cross`, and:

| Test | Asserts |
|---|---|
| spaces dots and lines by its own defaults, within limits | `it.each`, read from `--glowyx-grid-pattern-gap` on the root: nothing → `24px`; `variant="lines"` → `40px`; `gap={32}` → `32px`; 2 → `8px`; 900 → `400px`; `NaN` → `24px`, and `40px` with lines |
| is a sheet of dots unless it is told otherwise | `data-variant` is `dots`; `lines` with the prop |
| fades behind text, unless it is told not to | `data-quiet` is there, and not with `quiet={false}` |
| takes one, two, four and no colours | `--glowyx-grid-pattern-1` to `-3`: `["red"]` → red, red, red; `["red", "blue"]` → red, blue, blue; four → the first three; `[]` → `var(--glow-1, …)`, `var(--glow-2, …)`, `var(--glow-3, …)` |
| crosses in 27 seconds, times speed | `--glowyx-grid-pattern-duration`: `27s`; `13.5s` at `speed={2}` |
| keeps its pace when speed goes to 0 | from 2 to 0: still `13.5s`, and `data-paused="asked"` |
| runs its two lights half a cycle apart | `--glowyx-grid-pattern-delay` of the two: `calc(var(--glowyx-grid-pattern-duration)*-.5)` and `0s` |
| keeps its lights when gap and variant change | the two `[data-grid-pattern-light]` are the same elements after a `rerender` with `gap={60} variant="lines"` |
| lets a class set its strength | with `className="[--glowyx-grid-pattern-mix-3:20%]"`, one class of the root starts with `[--glowyx-grid-pattern-mix-3:` |
| masks in every browser at the floor | in the CSS, `mask-image`, `mask-size` and `mask-position` each come as often with `-webkit-` as without: `css.match(/-webkit-mask-size/g)?.length` equals `css.match(/(?<!-webkit-)mask-size/g)?.length` |

- [ ] **Step 2: The scenes and the spec.** Block C, with `<GridPattern quiet={false} />` in `Bare`, and three more:

```tsx
export function Lines() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <GridPattern variant="lines" quiet={false} />
    </section>
  );
}

/** As the page advises for text that isn't in the middle. */
export function Faint() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <GridPattern style={{ opacity: 0.3 }} />
    </section>
  );
}

export function Changing() {
  const [lines, setLines] = useState(false);
  return (
    <section style={parent}>
      <GridPattern {...(lines ? { variant: "lines", gap: 60 } : {})} />
      <button type="button" onClick={() => setLines(!lines)}>
        Change
      </button>
    </section>
  );
}
```

  In the spec, blocks D and E, and:

```ts
// The light crosses in 27 s, and the second one half a cycle later. This shows a whole cycle.
const moments = Array.from({ length: 14 }, (_, i) => i * 2);

for (const dark of [false, true]) {
  const mode = dark ? "dark" : "light";

  for (const width of [960, 320]) {
    test(`text over the dots stays readable, ${mode}, ${width} px`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 480 });
      await open(page, "Hero", { dark });
      const found = await contrastNextToText(page, page.locator("h1, p"), moments);
      expect(Math.min(...found)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test(`the marks keep to their limits, ${mode}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 960, height: 480 });
    for (const [scene, colour, limit] of [
      ["Bare", "var(--foreground)", 3],
      ["Lines", "var(--foreground)", 3],
      ["Faint", "var(--muted-foreground)", 4.5],
    ] as const) {
      await open(page, scene, { dark });
      const worst = await worstContrast(page, page.locator("section"), colour, moments);
      expect(worst, scene).toBeGreaterThanOrEqual(limit);
    }
  });
}

test("the resting sheet is there without script", async ({ page }) => {
  const root = await open(page, "Hero", { hydrate: "never" });
  const [opacity, colour] = await root.locator("[data-grid-pattern-rest]").evaluate((sheet) => {
    const style = getComputedStyle(sheet);
    return [Number(style.opacity), style.backgroundColor];
  });
  expect(opacity).toBeCloseTo(0.22, 2);
  expect(colour).not.toBe("rgba(0, 0, 0, 0)");
});

test("a new gap or variant doesn't start the light again", async ({ page }) => {
  const root = await open(page, "Changing");
  const starts = () =>
    root.evaluate(async (el) => {
      const all = el.getAnimations({ subtree: true });
      await Promise.all(all.map((animation) => animation.ready));
      return all.map((animation) => animation.startTime);
    });
  // Until the observer reports, the lights are paused and have no start time.
  await expect(root).not.toHaveAttribute("data-paused");
  const before = await starts();
  expect(before).toHaveLength(2);
  await page.getByRole("button", { name: "Change" }).click();
  await expect(root).toHaveAttribute("data-variant", "lines");
  expect(await starts()).toEqual(before);
});
```

- [ ] **Step 3: Run both.** `npx vitest run --project ui grid-pattern` and `npx playwright test grid-pattern --project effects-chromium` fail: the stub draws nothing, so no element has `data-glowyx-grid-pattern`.
- [ ] **Step 4: Write the component** in the frame of §4.2, with the structure, classes and CSS of §6.10. Don't turn the light's box: §6.10 says what that costs Firefox.
- [ ] **Step 5: Run them.** The unit tests pass. After `npm run build` the spec passes in all three projects. Commit twice: `Add Grid Pattern`, `Test Grid Pattern in three engines`.
- [ ] **Step 6: See the browser checks fail,** with the table under block E, and:

| Change in the built file | What fails |
|---|---|
| `quiet = true` as `quiet = false` | "text over the dots stays readable": the muted line falls far below 4.5 |
| `glowyx ` out of the resting sheet's classes | "the resting sheet is there without script" |
| `cqw - 19cqh` as `cqw + 19cqh` in the first light's `from` | "shows its first frame when it stands still…" |
| `opacity: 0.3` as `0.6` in the fixture | "the marks keep to their limits", at `Faint`: about 3.2 |
| in the source, `key={variant}` on the lit sheet, and a build | "a new gap or variant doesn't start the light again" |

- [ ] **Step 7: The two examples.** Both start from `aurora-hero.tsx`: the same `"use client"`, imports and state, and the same button below the words. In each, `GridPattern` stands where `Aurora` does.

| File | What differs |
|---|---|
| `grid-pattern-dots.tsx`, `GridPatternDots` | `<GridPattern paused={paused} />`; `min-h-96` in place of `min-h-72`; the headline "Every idea starts on a blank sheet", and under it `<p className="max-w-md text-muted-foreground">Ours is lit from behind. The dots stay quiet where you read.</p>` |
| `grid-pattern-lines.tsx`, `GridPatternLines` | `<GridPattern variant="lines" quiet={false} paused={paused} />`; `min-h-96`. In place of the headline a `Card` with `className="w-full max-w-sm text-start"`, which holds a `CardHeader` with the `CardTitle` "Launch plan" and the `CardDescription` "Three steps from draft to release.". The button stays below the card, and no other text stands outside it |

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: at first sight a front of light is in full view beside the headline, and no line runs through a word. Commit: `Show Grid Pattern in the docs`.
- [ ] **Step 8: Finish,** with the commands under "Finishing an effect". The budget is 2,300 B. `cost.spec.ts` has a second row for it: `npx playwright test cost --project effects-firefox -g "keeps up"` shows 30 frames a second or more.

---

### Task 15: Waves

Design §6.11, with §4.10. Three swells, each clipped along its crest, slide by one period and repeat.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/waves.tsx`; `apps/docs/src/examples/waves-hero.tsx`, `waves-from-the-top.tsx`
- Create: `packages/ui/src/components/effects/waves.test.tsx`; `packages/ui/e2e/effects/waves.spec.ts`; `packages/ui/e2e/fixture/effects/waves.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/waves.ts`

**Interfaces:**
- Consumes: `useSpeed`, `useRunning`, `pausedValue`; `seconds`; `cobalt`, `coral`, `sun`, `pickColors`; `testEffectContract`; `effectPage`, `testEffectPage`, `worstContrast`.
- Produces: `Waves`, `WavesOwnProps`, `WavesProps`.

**Easy to get wrong:**
- The clip and the paths are built once, at module level, from one table of three swells. Only the duration depends on a prop.
- The clip starts at x = 0 and has N repeats. The strokes start one period earlier and have N + 1.
- `clip-path` goes through the `style` prop. In the `<style>` its quotes would be escaped.
- Each `path` has `glowyx` before its opacity class. The swells and the `svg` have no class. Give each `svg` `aria-hidden="true"`, or Biome asks for a title.
- Use the period as a swell's `key` and the stroke's width as a path's: Biome refuses an index.

- [ ] **Step 1: The failing unit tests,** `waves.test.tsx`: blocks A and B, and the tests below. jsdom rewrites a `clip-path`, so read the shapes from the server's HTML:

```tsx
const html = renderToString(<Waves />);
/** The numbers of each curve in a path: two handles and an end, relative to where the curve begins. */
const curvesOf = (path: string) =>
  [...path.matchAll(/c([^cV]+)/g)].map(([, numbers = ""]) => numbers.trim().split(" ").map(Number));
const clips = [...html.matchAll(/M0 [\d.]+(c[^V]+)V200H0Z/g)].map(([, curves = ""]) => curvesOf(curves));
const strokes = [...html.matchAll(/ d="(M-[^"]+)"/g)].map(([, d = ""]) => d);
const periods = [560, 720, 960];

it("ends each period where it began, so that a repeat has no seam", () => {
  expect(clips).toHaveLength(3);
  clips.forEach((curves, i) => {
    const sum = (at: number) => curves.slice(0, 4).reduce((all, curve) => all + (curve[at] ?? 0), 0);
    expect(sum(4)).toBeCloseTo(periods[i] ?? 0, 5);
    expect(sum(5)).toBeCloseTo(0, 5);
  });
});

it("fills a window of 7680 px at every moment", () => {
  clips.forEach((curves, i) => {
    const period = periods[i] ?? 0;
    expect((curves.length / 4) * period).toBeGreaterThanOrEqual(7680 + period);
  });
});

it("starts each stroke a period early, along the same crest", () => {
  // The far swell has one stroke, the middle one two, the near one three.
  [0, 1, 1, 2, 2, 2].forEach((swell, i) => {
    const stroke = strokes[i] ?? "";
    expect(stroke.startsWith(`M-${periods[swell]} `)).toBe(true);
    const curves = curvesOf(stroke);
    expect(curves).toHaveLength((clips[swell]?.length ?? 0) + 4);
    expect(curves.slice(0, 4)).toEqual(clips[swell]?.slice(0, 4));
  });
});
```

| Test | Asserts |
|---|---|
| brings the colours in with nearness | the `svg`s hold 1, 2 and 3 paths, with `stroke-width` 14.3; 19.8 and 21.6; 28.6, 31.2 and 44.2 |
| softens the near swell most | `filter` of the three: `blur(5.9px)`, `blur(8.1px)`, `blur(11.7px)` |
| moves the middle swell against the others | `--glowyx-waves-period`: `-560px`, `720px`, `-960px`; `left`: `0px`, `-720px`, `0px` |
| takes 34, 27 and 20 seconds a period, times speed | `--glowyx-waves-duration` of the three; at `speed={2}` `17s`, `13.5s`, `10s` |
| keeps its pace when speed goes to 0 | from 2 to 0: still `17s`, `13.5s`, `10s`, and `data-paused="asked"` |
| takes one, two, four and no colours | `--glowyx-waves-1` to `-3` on the root: `["red"]` → red, red, red; `["red", "blue"]` → red, blue, blue; four → the first three; `[]` → `var(--glow-1, …)`, `var(--glow-2, …)`, `var(--glow-3, …)` |

- [ ] **Step 2: The scenes and the spec.** Block C, with `justifyContent: "flex-start"` and `paddingTop: 40` in `Hero`. Two more scenes are `Bare` with another `style` on `Waves`: `Sunk` with `{ bottom: -64 }`, `FromTheTop` with `{ rotate: "180deg" }`. In the spec, blocks D and E, and:

```ts
test("the end of a period is its beginning again", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 480 });
  await open(page, "Bare");
  await hold(page, 0);
  const start = await page.screenshot();
  await hold(page, 0.99999);
  // Smoothing along the crests makes up to 16 of 255, which doesn't show. A crest that jumps makes 30 and more.
  expect(await difference(page, start, await page.screenshot())).toBeLessThanOrEqual(20);
});

for (const dark of [false, true]) {
  test(`muted text stays readable anywhere on it, ${dark ? "dark" : "light"}`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const [width, height] of [[640, 288], [320, 560], [960, 480], [1440, 800]] as const) {
      await page.setViewportSize({ width, height });
      await open(page, "Bare", { dark });
      const worst = await worstContrast(
        page, page.locator("section"), "var(--muted-foreground)", [0, 5, 10, 17, 26],
      );
      expect(worst, `${width} × ${height}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("a style sinks the swells, or hangs them from the top", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 480 });
  const near = page.locator("[data-waves-swell]").nth(2);
  // The highest crest of the near swell is 96 px above the root's lower edge.
  await open(page, "Bare");
  expect((await near.boundingBox())?.y).toBeCloseTo(480 - 96, 0);
  await open(page, "Sunk");
  expect((await near.boundingBox())?.y).toBeCloseTo(480 + 64 - 96, 0);
  await open(page, "FromTheTop");
  const box = await near.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(96, 0);
});

test.describe("in a very wide window", () => {
  // The project for WebKit has two pixels to one, which would double this.
  test.use({ viewport: { width: 5120, height: 480 }, deviceScaleFactor: 1 });

  test("all three swells reach the edge, at the end of their periods too", async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, "Bare");
    for (const share of [0, 0.5, 0.99999]) {
      await hold(page, share);
      const clip = { x: 5119, y: 0, width: 1, height: 480 };
      const png = (await page.screenshot({ clip })).toString("base64");
      const crests = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const context = document.createElement("canvas").getContext("2d");
        if (!context) throw new Error("No 2D context");
        context.canvas.width = 1;
        context.canvas.height = image.height;
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, 1, image.height).data;
        const channels = (y: number) => pixels.subarray(y * 4, y * 4 + 3);
        let found = 0;
        // A crest is a step in colour within two rows. The blur below it changes far more slowly.
        for (let y = 2; y < image.height; y++) {
          const above = channels(y - 2);
          if (channels(y).every((value, i) => Math.abs(value - (above[i] ?? 0)) <= 12)) continue;
          found++;
          y += 6;
        }
        return found;
      }, png);
      expect(crests, `at ${share}`).toBe(3);
    }
  });
});
```

- [ ] **Step 3: Run both.** `npx vitest run --project ui waves` and `npx playwright test waves --project effects-chromium` fail: the stub draws nothing, so no element has `data-glowyx-waves`.
- [ ] **Step 4: Write the component** in the frame of §4.2, with the table, curves, classes and CSS of §6.11.
- [ ] **Step 5: Run them.** The unit tests pass. After `npm run build` the spec passes in all three projects. Commit twice: `Add Waves`, `Test Waves in three engines`.
- [ ] **Step 6: See the browser checks fail,** with the table under block E, and:

| Change in the built file | What fails |
|---|---|
| the near swell's period as 920 px in `--glowyx-waves-period` alone | "the end of a period is its beginning again" |
| `7680` as `1920` | "all three swells reach the edge…". The unit test on 7680 px fails too |
| `glowyx ` out of the paths' classes | "muted text stays readable…": the light is at full strength |
| `100% + ` out of a swell's `width` | "all three swells reach the edge…" |

- [ ] **Step 7: The two examples.** Both start from `aurora-hero.tsx`: the same `"use client"`, imports and state, and the same button below the words. In each, `Waves` stands where `Aurora` does.

| File | What differs |
|---|---|
| `waves-hero.tsx`, `WavesHero` | `<Waves paused={paused} />`; the outer classes are `relative isolate flex min-h-96 w-full flex-col items-center gap-6 overflow-hidden rounded-lg px-6 pt-10 pb-48 text-center`; the headline "Calm on the surface, quick underneath" |
| `waves-from-the-top.tsx`, `WavesFromTheTop` | the outer element is a `footer`; `<Waves paused={paused} style={{ rotate: "180deg" }} />`; the classes are `relative isolate flex min-h-96 w-full flex-col items-center justify-end gap-6 overflow-hidden rounded-lg px-6 pt-48 pb-8 text-center`; the headline "Ready when you are", and under it `<p className="text-muted-foreground text-sm">Made with care, and a little light.</p>` |

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: three crests, each crisp above and soft below, no stripes, and nothing past the panel's rounded corners. Commit: `Show Waves in the docs`.
- [ ] **Step 8: Finish,** with the commands under "Finishing an effect". The budget is 2,300 B.

---

### Task 16: Beams

Design §6.12, with §4.10. Three cones of light, each placed and leaning once; a child of each swings about its source.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/beams.tsx`; `apps/docs/src/examples/beams-hero.tsx`, `beams-from-the-right.tsx`
- Create: `packages/ui/src/components/effects/beams.test.tsx`; `packages/ui/e2e/effects/beams.spec.ts`; `packages/ui/e2e/fixture/effects/beams.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/beams.ts`

**Interfaces:**
- Consumes: `useSpeed`, `useRunning`, `pausedValue`; `seconds`; `cobalt`, `coral`, `sun`, `pickColors`; `testEffectContract`; `effectPage`, `testEffectPage`, `worstContrast`.
- Produces: `Beams`, `BeamsOwnProps`, `BeamsProps`.

**Easy to get wrong:**
- §4.2 prints the frame with `Beams` as its example. The three colours belong on the root, and **the duration belongs on each beam**, with the other four values of the table in §6.12.
- `translate` and `rotate` are properties of their own on the beam. A single `transform` would turn it about another point.
- The three classes for the strengths stay whole in the source, one string each. A caller's `[--glowyx-beams-mix-2:10%]` then takes the place of ours.
- The beams' `key` is their `left`: Biome refuses an index.

- [ ] **Step 1: The failing unit tests,** `beams.test.tsx`: blocks A and B, with the keyframe `glowyx-beams-swing`, and:

| Test | Asserts |
|---|---|
| hangs three beams that lean away from each other | three `[data-beams-beam]`, each with one `[data-beams-light]`; `left` is `4%`, `30%`, `60%`; `--glowyx-beams-width` `22deg`, `12deg`, `18deg`; `--glowyx-beams-lean` `-16deg`, `-28deg`, `-40deg` |
| swings the first against the other two | `--glowyx-beams-swing`: `9deg`, `-7deg`, `-9deg` |
| swings out and back in 20, 27 and 34 seconds, times speed | `--glowyx-beams-duration` of the three; at `speed={2}` `10s`, `13.5s`, `17s` |
| keeps its pace when speed goes to 0 | from 2 to 0: still `10s`, `13.5s`, `17s`, and `data-paused="asked"` |
| takes one, two, four and no colours | `--glowyx-beams-1` to `-3` on the root: `["red"]` → red, red, red; `["red", "blue"]` → red, blue, blue; four → the first three; `[]` → `var(--glow-1, …)`, `var(--glow-2, …)`, `var(--glow-3, …)` |
| lets a class set its strength | with `className="[--glowyx-beams-mix-2:10%]"`, one class of the root starts with `[--glowyx-beams-mix-2:` |
| fades its beams in every browser at the floor | in the CSS, `-webkit-mask-image` stands before `mask-image`, once each |

- [ ] **Step 2: The scenes and the spec.** Block C, and `FromTheRight`, which is `Bare` with `<Beams style={{ scale: "-1 1" }} />`. In the spec, blocks D and E, and:

```ts
for (const dark of [false, true]) {
  test(`muted text stays readable anywhere on it, ${dark ? "dark" : "light"}`, async ({ page }) => {
    test.setTimeout(90_000);
    for (const [width, height] of [[320, 560], [320, 1200], [1440, 800]] as const) {
      await page.setViewportSize({ width, height });
      await open(page, "Bare", { dark });
      const worst = await worstContrast(
        page, page.locator("section"), "var(--muted-foreground)", [0, 10, 17],
      );
      expect(worst, `${width} × ${height}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("a style makes the light come from the right", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 480 });
  const edges = () =>
    page.locator("[data-beams-beam]").evaluateAll((beams) =>
      beams.map((beam) => {
        const { left, right } = beam.getBoundingClientRect();
        return { left, right };
      }),
    );
  await open(page, "Bare");
  const before = await edges();
  await open(page, "FromTheRight");
  const after = await edges();
  expect(after).toHaveLength(3);
  after.forEach(({ left }, i) => {
    expect(left).toBeCloseTo(960 - (before[i]?.right ?? Number.NaN), 0);
  });
});
```

- [ ] **Step 3: Run both.** `npx vitest run --project ui beams` and `npx playwright test beams --project effects-chromium` fail: the stub draws nothing, so no element has `data-glowyx-beams`.
- [ ] **Step 4: Write the component** in the frame of §4.2, with the table, classes and CSS of §6.12.
- [ ] **Step 5: Run them.** The unit tests pass. After `npm run build` the spec passes in all three projects. Commit twice: `Add Beams`, `Test Beams in three engines`.
- [ ] **Step 6: See the browser checks fail,** with the table under block E, and:

| Change in the built file, or in the fixture | What fails |
|---|---|
| `Bare` in the fixture with `style={{ "--glowyx-beams-mix-1": "60%" } as CSSProperties}` | "muted text stays readable…", light and dark |
| the same with `"--glowyx-beams-mix-3": "36%"` | that test in dark mode only: it is the light mode's strength of sun |
| `0%,100%{transform:rotate(0)}` as `rotate(4deg)` | "shows its first frame when it stands still…" |
| `scale: "-1 1"` as `"1 1"` in the fixture | "a style makes the light come from the right" |

- [ ] **Step 7: The two examples.** Both start from `aurora-hero.tsx`: the same `"use client"`, imports and state, and the same button below the words. In each, `Beams` stands where `Aurora` does, and the wrapper has `min-h-96` in place of `min-h-72`.

| File | What differs |
|---|---|
| `beams-hero.tsx`, `BeamsHero` | `<Beams paused={paused} />`; the headline "Step into the light", and under it `<p className="max-w-md text-muted-foreground">Three beams swing slowly across the section, and your words stay readable under all of them.</p>` |
| `beams-from-the-right.tsx`, `BeamsFromTheRight` | `<Beams paused={paused} style={{ scale: "-1 1" }} />`; the headline "The same light, from the other side" |

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: each beam has one crisp edge and one soft side, no source is in view, no purple between cobalt and coral, no olive in dark mode, and no grey fringe in Firefox. Commit: `Show Beams in the docs`.
- [ ] **Step 8: Finish,** with the commands under "Finishing an effect". The budget is 2,000 B.

---

### Tasks 17 to 20: what the four pointer effects share

Magnetic, Tilt Card, Spotlight Card and Dock share `usePointerFollow` (§4.9, Task 1d) and nothing else. No task needs another one's files.

**In unit tests** the pointer follows the same steps in each file: a mocked box, fake timers, a `PointerEvent`, and frames by hand until none is asked for. The helpers for it are printed in each test file. They stay inside the effect's own `describe`, because the contract's tests need real timers. `settle` stops after 300 frames, so a loop that never rests fails a test and doesn't hang it. jsdom has no `:hover`, no `:focus-visible`, no layout and none of our `@media` rules, so a test that needs one of them stubs it.

**In a browser** each spec calls `testEffectPage` once. That covers reduced motion with and without script, an app's reset, 320 px and print. The page has no Tailwind, so a scene sets its layout in `style`.

**Seeing a browser check fail.** The specs load the built package. Change one thing in `packages/ui/dist/components/effects/<slug>.js`, or in `packages/ui/dist/hooks/use-pointer-follow.js` where the table says "in the hook", run the spec, read the failure, and run `npm run build` again. Each task has a table of what to change and what then fails. Do each row once: a check that never failed has shown nothing.

**Which engine can show what:**
- WebKit has no forced colours in Playwright, so those checks are skipped there.
- WebKit's Tab leaves links out unless the reader asks for them, so there the spec presses a key and focuses the link from script. That gives `:focus-visible` too.
- Only Chromium can play a screen without a hover (`isMobile`). Firefox refuses the option.

**Finishing an effect.** The docs entry of each is final since Task 4b. Read it beside what you built. The last step of each task runs these from the repository's root:

```
git grep -n "stub: milestone 6" -- "*<slug>*"            finds nothing
npm run build                                            ends with "size ok": the effect is in its budget
npx playwright test <slug> --project effects-chromium --project effects-firefox --project effects-webkit
npx playwright test cost --project effects-chromium -g "<slug>"    passes, and is no longer skipped
npx playwright test scope --project package              every piece with a class of ours has our mark
npm run docs:build && npx playwright test smoke --project docs -g "<slug>"
npm run registry:check                                   the copied file installs, builds and lints
npm run verify
```

---

### Task 17: Magnetic

The design is §6.13, with §4.9 for the hook.

**Files:**
- Modify: `packages/ui/src/components/effects/magnetic.tsx` (the stub); `apps/docs/src/examples/magnetic-call-to-action.tsx`, `magnetic-icon-button.tsx` (stubs); `apps/docs/src/content/effects/magnetic.ts` (three notes)
- Create: `packages/ui/src/components/effects/magnetic.test.tsx`; `packages/ui/e2e/effects/magnetic.spec.ts`, `packages/ui/e2e/fixture/effects/magnetic.tsx`

**Interfaces:**
- Consumes: `usePointerFollow`, `PointerRivals` (1d); `within` from `lib/effect-numbers`, `coral` from `lib/glow` (1a); `testEffectContract` (2b); `effectPage`, `testEffectPage` (2c).
- Produces: `Magnetic`, `MagneticOwnProps`, `MagneticProps`, as 4a named them. Nothing else imports them but Task 24's page.

#### The component

- [ ] **Step 1: The failing tests,** `magnetic.test.tsx`:

```tsx
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { Magnetic } from "./magnetic.js";

testEffectContract({
  slug: "magnetic",
  render: (props) => (
    <Magnetic {...props}>
      <button type="button">Start</button>
    </Magnetic>
  ),
});

describe("Magnetic", () => {
  /** Boxes in the viewport, by id. */
  const boxes: Record<string, DOMRect> = {
    a: new DOMRect(100, 100, 200, 100),
    b: new DOMRect(316, 100, 200, 100),
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return boxes[this.id] ?? new DOMRect();
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Runs frames until nothing asks for one more. `each` runs after every frame. */
  function settle(each = () => {}): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) {
      vi.advanceTimersByTime(16);
      each();
    }
  }
  const move = (clientX: number, clientY: number, pointerType = "mouse") =>
    document.body.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
    );
  const read = (id: string, name: "x" | "y" | "light") =>
    Number.parseFloat(
      document.getElementById(id)?.style.getPropertyValue(`--glowyx-magnetic-${name}`) || "0",
    );

  it("draws what it wraps once, behind it a light that nobody hears of", () => {
    render(
      <Magnetic id="a">
        <button type="button">Start</button>
      </Magnetic>,
    );
    expect(screen.getAllByRole("button", { name: "Start" })).toHaveLength(1);
    const root = document.getElementById("a");
    expect(root?.querySelector("[data-magnetic-light]")).toHaveAttribute("aria-hidden", "true");
    expect(root?.querySelectorAll("[role], [tabindex]")).toHaveLength(0);
  });

  it("takes a colour for its light, coral by default", () => {
    const { rerender } = render(<Magnetic id="a">Start</Magnetic>);
    const color = () =>
      document.getElementById("a")?.style.getPropertyValue("--glowyx-magnetic-color");
    expect(color()).toMatch(/^var\(--glow-2, /);
    rerender(
      <Magnetic id="a" color="transparent">
        Start
      </Magnetic>,
    );
    expect(color()).toBe("transparent");
  });

  it("leans towards the pointer, the more the further it is from the middle", () => {
    render(<Magnetic id="a">Start</Magnetic>);
    move(300, 150);
    settle();
    expect(read("a", "x")).toBeCloseTo((100 / 132) * 8, 1);
    expect(read("a", "y")).toBeCloseTo(0, 1);
    expect(read("a", "light")).toBe(0.8);
    move(69, 69);
    settle();
    expect(read("a", "x")).toBeCloseTo((-131 / 132) * 8, 1);
    expect(read("a", "y")).toBeCloseTo((-81 / 82) * 8, 1);
    move(67, 150);
    settle();
    expect([read("a", "x"), read("a", "y"), read("a", "light")]).toEqual([0, 0, 0]);
  });

  it("never moves further than the pointer is off centre", () => {
    render(
      <Magnetic id="a" distance={64} reach={0}>
        Start
      </Magnetic>,
    );
    const root = document.getElementById("a");
    root?.dispatchEvent(
      new PointerEvent("pointerenter", { clientX: 200, clientY: 190, pointerType: "mouse" }),
    );
    let most = 0;
    settle(() => {
      most = Math.max(most, read("a", "y"));
    });
    expect(most).toBe(40);
  });

  it.each([
    [500, 64],
    [-5, 0],
    [Number.NaN, 8],
  ])("takes a distance of %s for %s", (distance, used) => {
    render(
      <Magnetic id="a" distance={distance}>
        Start
      </Magnetic>,
    );
    move(331, 150);
    settle();
    expect(read("a", "x")).toBeCloseTo((131 / 132) * used, 1);
  });

  it.each([
    [900, 400],
    [Number.NaN, 32],
  ])("takes a reach of %s for %s", (reach, used) => {
    render(
      <Magnetic id="a" reach={reach}>
        Start
      </Magnetic>,
    );
    move(300 + used + 2, 150);
    settle();
    expect(read("a", "light")).toBe(0);
    move(300 + used - 2, 150);
    settle();
    expect(read("a", "light")).toBe(0.8);
  });

  it("ignores a finger", () => {
    render(<Magnetic id="a">Start</Magnetic>);
    move(200, 150, "touch");
    settle();
    expect(read("a", "light")).toBe(0);
  });

  it("leans alone when two are near, the nearer of them", () => {
    render(
      <>
        <Magnetic id="a">One</Magnetic>
        <Magnetic id="b">Two</Magnetic>
      </>,
    );
    move(302, 150);
    settle();
    expect([read("a", "light"), read("b", "light")]).toEqual([0.8, 0]);
    move(314, 150);
    settle();
    expect([read("a", "light"), read("b", "light")]).toEqual([0, 0.8]);
  });

  it.each([{ disabled: true }, { "data-disabled": "" }, { "aria-disabled": true }])(
    "stays put round a button that can't be pressed, and so does its neighbour: %o",
    (state) => {
      render(
        <>
          <Magnetic id="a">
            <button type="button" {...state}>
              One
            </button>
          </Magnetic>
          <Magnetic id="b">Two</Magnetic>
        </>,
      );
      move(302, 150);
      settle();
      expect([read("a", "light"), read("b", "light")]).toEqual([0, 0]);
    },
  );

  it("stays put under reduced motion, and lets go when it is turned on", () => {
    render(<Magnetic id="a">Start</Magnetic>);
    const root = document.getElementById("a");
    expect(root).toHaveAttribute("data-following");
    move(300, 150);
    settle();
    act(() => setReducedMotion(true));
    expect(root).not.toHaveAttribute("data-following");
    expect([read("a", "x"), read("a", "light")]).toEqual([0, 0]);
    move(200, 150);
    settle();
    expect(read("a", "light")).toBe(0);
  });
});
```

- [ ] **Step 2: Run them.** `npx vitest run --project ui magnetic` fails: "No element with data-glowyx-magnetic", for the stub draws nothing.
- [ ] **Step 3: The structure.** Write the three pieces, their classes and the CSS of §6.13 in the frame of §4.2. The colour goes on the root as `--glowyx-magnetic-color`, before the caller's `style`. Run again: the contract and the first two tests pass. The tests of the lean get 0 where they want a number. The tests that expect rest, such as "ignores a finger", pass already: they guard the next step.
- [ ] **Step 4: The lean.** The two things to get right are the clamp and where `rivals` lives:

```tsx
/** Every Magnetic on the page. There is one light, so only the nearest leans. */
const magnets: PointerRivals = new Map();

/** How far to move along one axis, in px. Never further than the pointer is off centre, so it can't be lost. */
function lean(at: number, size: number, reach: number, distance: number, presence: number): number {
  const off = at - size / 2;
  const pull = Math.max(-1, Math.min(1, off / (size / 2 + reach || 1))) * distance * presence;
  return Math.max(-Math.abs(off), Math.min(Math.abs(off), pull));
}
```

```tsx
const ref = useRef<HTMLElement>(null);
const far = within(distance, 0, 64, 8);
const near = within(reach, 0, 400, 32);

usePointerFollow(
  ref,
  ({ x, y, presence, box }) => {
    const set = (name: string, value: string) =>
      ref.current?.style.setProperty(`--glowyx-magnetic-${name}`, value);
    set("x", `${lean(x, box.width, near, far, presence).toFixed(2)}px`);
    set("y", `${lean(y, box.height, near, far, presence).toFixed(2)}px`);
    set("light", Math.max(0, Math.min(1, presence) * 0.8).toFixed(3));
  },
  {
    reach: near,
    damping: 0.45,
    rivals: magnets,
    // A disabled button doesn't ask to be pressed.
    answer: () =>
      ref.current?.querySelector(":disabled,[data-disabled],[aria-disabled=true]")
        ? "release"
        : "follow",
  },
);
```

  With a damping of 0.45 `presence` overshoots 1, so the clamp comes after the multiplication. `reach` reaches the hook and the sum as the same number, `near`. Run again: all pass. Commit: `Add Magnetic`.

#### In a browser

- [ ] **Step 5: The scenes,** `e2e/fixture/effects/magnetic.tsx`:

```tsx
import { Button, Magnetic } from "glowyx-ui";
import { useState } from "react";

// Square corners: a pointer there is the first to lose a button that moves.
const square = { width: 140, height: 44, padding: 0, border: 0 } as const;

export function Hero() {
  return (
    <main style={{ padding: 24 }}>
      <Magnetic>
        <Button>Start free</Button>
      </Magnetic>
    </main>
  );
}

/** Two buttons 16 px apart, on a page that scrolls. */
export function Pair() {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={{ height: 3000, padding: 80 }}>
      <Magnetic>
        <button type="button" style={square} onClick={() => setPressed(pressed + 1)}>
          Start
        </button>
      </Magnetic>
      <Magnetic style={{ marginLeft: 16 }}>
        <button type="button" style={square}>
          Docs
        </button>
      </Magnetic>
      <output>{pressed}</output>
    </main>
  );
}

export function Disabled() {
  return (
    <main style={{ padding: 80 }}>
      <Magnetic>
        <Button disabled>Sold out</Button>
      </Magnetic>
    </main>
  );
}

export function Wide() {
  return (
    <main style={{ width: 300, padding: 24 }}>
      <Magnetic style={{ width: "100%" }}>
        <button type="button" style={{ ...square, width: "100%" }}>
          Start
        </button>
      </Magnetic>
    </main>
  );
}
```

- [ ] **Step 6: The spec,** `e2e/effects/magnetic.spec.ts`:

```ts
import { expect, type Locator, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("magnetic");
testEffectPage("magnetic", open, { scene: "Hero" });

/** How far it leans and how bright its light is, as the browser draws them. */
const drawn = (root: Locator) =>
  root.evaluate((el) => {
    const style = (piece: string) =>
      getComputedStyle(el.querySelector(`[data-magnetic-${piece}]`) as Element);
    const { m41, m42 } = new DOMMatrix(style("pull").transform);
    return { x: m41, y: m42, light: Number(style("light").opacity) };
  });

const boxOf = async (root: Locator) => {
  const box = await root.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`leans towards the pointer and lets go beyond its reach, ${dir}`, async ({ page }) => {
    const root = await open(page, "Pair", { dir });
    const box = await boxOf(root);
    const middle = box.y + box.height / 2;
    // Away from its neighbour.
    const way = dir === "ltr" ? -1 : 1;
    const edge = way < 0 ? box.x : box.x + box.width;
    await page.mouse.move(edge + way * 30, middle);
    await expect.poll(async () => Math.round((await drawn(root)).x * way)).toBe(8);
    await expect.poll(async () => (await drawn(root)).light).toBeCloseTo(0.8, 1);
    expect(await boxOf(root)).toEqual(box);
    await page.mouse.move(edge + way * 33, middle);
    await expect.poll(() => drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
  });
}

test("a click lands wherever it was aimed, while the button moves", async ({ page }) => {
  const root = await open(page, "Pair");
  const { x, y, width, height } = await boxOf(root);
  let clicks = 0;
  for (const across of [2, width - 2])
    for (const down of [2, height - 2])
      for (const wait of [30, 120, 600]) {
        await page.mouse.move(5, 5);
        await page.waitForTimeout(900);
        await page.mouse.move(x + across, y + down);
        await page.waitForTimeout(wait);
        await page.mouse.down();
        await page.mouse.up();
        clicks++;
      }
  await expect(page.locator("output")).toHaveText(String(clicks));
});

test("one light and one lean for two neighbours", async ({ page }) => {
  const first = await open(page, "Pair");
  const second = page.locator("[data-glowyx-magnetic]").nth(1);
  const { x, y, width, height } = await boxOf(first);
  await page.evaluate(() => {
    const pulls = [...document.querySelectorAll("[data-magnetic-pull]")];
    const seen = { gap: Number.POSITIVE_INFINITY };
    Object.assign(window, { seen });
    const look = () => {
      const [a, b] = pulls.map((el) => el.getBoundingClientRect());
      if (a && b) seen.gap = Math.min(seen.gap, b.left - a.right);
      requestAnimationFrame(look);
    };
    look();
  });
  for (let turn = 0; turn < 4; turn++) {
    const to = x + width + (turn % 2 ? -10 : 26);
    await page.mouse.move(to, y + height / 2, { steps: 6 });
    await page.waitForTimeout(turn % 2 ? 80 : 160);
  }
  expect(
    await page.evaluate(() => (window as unknown as { seen: { gap: number } }).seen.gap),
  ).toBeGreaterThan(8);
  await page.mouse.move(x + width - 10, y + height / 2);
  await expect
    .poll(async () => [(await drawn(first)).light, (await drawn(second)).light])
    .toEqual([0.8, 0]);
});

test("goes back to rest when it is scrolled out of reach of a still pointer", async ({ page }) => {
  const root = await open(page, "Pair");
  const { x, y } = await boxOf(root);
  await page.mouse.move(x + 20, y + 10);
  await expect.poll(async () => (await drawn(root)).light).toBeCloseTo(0.8, 1);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(100);
  await expect.poll(() => drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} it stays put and lights up on hover, but not round a disabled button`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    let root = await open(page, "Hero", { hydrate });
    await root.hover();
    await expect.poll(() => drawn(root)).toEqual({ x: 0, y: 0, light: 0.8 });
    await page.mouse.move(600, 500);
    root = await open(page, "Disabled", { hydrate });
    await root.hover({ force: true });
    await page.waitForTimeout(400);
    expect(await drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
  });
}

test("fills its parent when both are told to", async ({ page }) => {
  await open(page, "Wide");
  expect((await boxOf(page.getByRole("button"))).width).toBe(300);
});

test("prints at rest and without its light", async ({ page }) => {
  const root = await open(page, "Hero");
  await root.hover({ position: { x: 4, y: 4 } });
  await expect.poll(async () => (await drawn(root)).x).toBeLessThan(-1);
  await page.emulateMedia({ media: "print" });
  expect(await drawn(root)).toMatchObject({ x: 0, y: 0 });
  await expect(root.locator("[data-magnetic-light]")).toBeHidden();
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("leans without a light", async ({ page }) => {
    const root = await open(page, "Hero");
    await root.hover({ position: { x: 4, y: 4 } });
    await expect.poll(async () => (await drawn(root)).x).toBeLessThan(-1);
    await expect(root.locator("[data-magnetic-light]")).toBeHidden();
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("nothing sticks after a tap", async ({ page }) => {
    const root = await open(page, "Hero");
    await root.tap();
    await page.waitForTimeout(400);
    expect(await drawn(root)).toEqual({ x: 0, y: 0, light: 0 });
  });
});
```

- [ ] **Step 7: Build and run it** in the three projects. It passes. Then see it fail, row by row:

| Change in the built file | What fails |
|---|---|
| `at - size / 2` in `lean` as `size / 2 - at` | "leans towards the pointer…" gets −8 for 8; "a click lands…" loses clicks at the corners |
| `rivals: magnets` taken out | "one light and one lean…": the gap closes to about 2 px |
| `:not(:has(…))` out of the hover rule | both "stays put and lights up…", at the disabled button |
| `flex-auto` out of the pull's classes | "fills its parent…": 28 px in place of 300 |
| the rule `@media print,(forced-colors:active)` | "prints at rest…" and "leans without a light" |
| `@media print{[data-magnetic-pull]…}` | "prints at rest…" |
| `@media (hover:hover)` as `@media all`, without `:not([data-following])` | "nothing sticks after a tap" |
| in the hook, the `drop()` on a stale box | "goes back to rest when it is scrolled…" |

  Commit: `Check Magnetic in three browsers`.

#### The docs

- [ ] **Step 8: The examples.** `magnetic-call-to-action.tsx`. The gap is 16 px, twice the 8 px a button may move:

```tsx
import { Button, Magnetic } from "glowyx-ui";

export default function MagneticCallToAction() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Magnetic>
        <Button size="lg">Start for free</Button>
      </Magnetic>
      <Magnetic>
        <Button size="lg" variant="outline">
          Talk to us
        </Button>
      </Magnetic>
    </div>
  );
}
```

  `magnetic-icon-button.tsx`:

```tsx
import { Button, Magnetic } from "glowyx-ui";
import { ArrowDown } from "lucide-react";

export default function MagneticIconButton() {
  return (
    <Magnetic reach={24} distance={6}>
      <Button size="icon-lg" aria-label="Go to the next section">
        <ArrowDown aria-hidden="true" />
      </Button>
    </Magnetic>
  );
}
```

- [ ] **Step 9: Three notes** in `content/effects/magnetic.ts`. §6.13 has them among its edge cases, and people meet them on the first day. Leave out one that the entry has already:

```ts
notes: [
  {
    id: "neighbours",
    title: "Neighbours",
    text: "Only the one nearest the pointer leans. Leave a gap wider than `distance` between two, so that the one that leans can't touch the next.",
  },
  {
    id: "full-width",
    title: "Full width",
    text: "Put `w-full` on both Magnetic and the Button. Without Tailwind, set it in `style`.",
  },
  {
    id: "where-to-use-it",
    title: "Where to use it",
    text: "Wrap one or two things that matter, not every row of a table, and not running text: its contents don't wrap across lines. Don't put one inside another.",
  },
],
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: at 320 px the two buttons stand in one row or wrap with 16 px between them. Commit: `Show Magnetic in the docs`.
- [ ] **Step 10: Finish,** with the commands under "Finishing an effect". The budget is 3,000 B.

---

### Task 18: Tilt Card

The design is §6.14, with §4.9 for the hook.

**Files:**
- Modify: `packages/ui/src/components/effects/tilt-card.tsx` (the stub); `apps/docs/src/examples/tilt-card-pricing-card.tsx`, `tilt-card-whole-card-as-a-link.tsx` (stubs); `apps/docs/src/content/effects/tilt-card.ts` (three notes)
- Create: `packages/ui/src/components/effects/tilt-card.test.tsx`; `packages/ui/e2e/effects/tilt-card.spec.ts`, `packages/ui/e2e/fixture/effects/tilt-card.tsx`

**Interfaces:**
- Consumes: `usePointerFollow` (1d); `cardClasses` from `lib/card-classes`, `within` from `lib/effect-numbers`, `cobalt`, `coral`, `sun`, `pickColors` from `lib/glow` (1a); `--glow-dark` (1a); `testEffectContract` (2b); `effectPage`, `testEffectPage`, `contrastNextToText` (2c).
- Produces: `TiltCard`, `TiltCardOwnProps`, `TiltCardProps`, as 4a named them. Nothing else imports them but Task 24's page.

#### The component

- [ ] **Step 1: The failing tests,** `tilt-card.test.tsx`. The last one computes the contrast table of §6.14 from `tokens.css` and from the strengths in the effect's own CSS, so a change to either is judged here:

```tsx
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen } from "@testing-library/react";
import { clampRgb, interpolate, wcagContrast } from "culori";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { cardClasses } from "../../lib/card-classes.js";
import { CardContent, CardHeader } from "../ui/card.js";
import { TiltCard } from "./tilt-card.js";

testEffectContract({
  slug: "tilt-card",
  render: (props) => <TiltCard {...props}>Team plan</TiltCard>,
});

describe("Tilt Card", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 100, 200, 100),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Runs frames until nothing asks for one more. */
  function settle(): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) vi.advanceTimersByTime(16);
  }
  const move = (target: EventTarget, clientX: number, clientY: number, pointerType = "mouse") =>
    target.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
    );
  const card = () => screen.getByTestId("card");
  const read = (name: string) =>
    Number.parseFloat(card().style.getPropertyValue(`--glowyx-tilt-card-${name}`) || "0");

  it("is a Card, and holds Card's parts", () => {
    render(
      <TiltCard data-testid="card" className="p-0">
        <CardHeader>Team plan</CardHeader>
        <CardContent>For ten people</CardContent>
      </TiltCard>,
    );
    expect(card()).toHaveAttribute("data-slot", "card");
    for (const name of cardClasses.split(" ")) {
      if (name !== "py-6") expect(card()).toHaveClass(name);
    }
    expect(
      card().querySelectorAll("[data-slot=card-header], [data-slot=card-content]"),
    ).toHaveLength(2);
    expect(card()).not.toHaveAttribute("role");
  });

  it("leaves out the light and the paper without glare, and keeps the shadow", () => {
    render(
      <TiltCard data-testid="card" glare={false}>
        Photo
      </TiltCard>,
    );
    const pieces = [...card().querySelectorAll("[aria-hidden=true]")];
    expect(
      pieces.map((el) => el.getAttributeNames().find((name) => name.startsWith("data-"))),
    ).toEqual(["data-tilt-card-shadow"]);
  });

  it.each([
    { given: ["red"], used: ["red", "red", "red"] },
    { given: ["red", "blue"] as const, used: ["red", "blue", "blue"] },
    { given: ["red", "blue", "lime", "pink"], used: ["red", "blue", "lime"] },
  ])("takes the colours $given", ({ given, used }) => {
    render(
      <TiltCard data-testid="card" colors={given}>
        Text
      </TiltCard>,
    );
    expect(
      [1, 2, 3].map((n) => card().style.getPropertyValue(`--glowyx-tilt-card-color-${n}`)),
    ).toEqual(used);
  });

  it("shines in the theme's three glows when it is given no colours", () => {
    render(
      <TiltCard data-testid="card" colors={[]}>
        Text
      </TiltCard>,
    );
    for (const n of [1, 2, 3])
      expect(card().style.getPropertyValue(`--glowyx-tilt-card-color-${n}`)).toContain(
        `--glow-${n}`,
      );
  });

  it("raises the side the pointer is on, and lies flat again when it leaves", () => {
    render(<TiltCard data-testid="card">Text</TiltCard>);
    expect(card()).not.toHaveAttribute("data-tilting");
    move(card(), 300, 200); // the bottom right corner
    settle();
    expect(card()).toHaveAttribute("data-tilting");
    // A positive rotateX lifts the bottom edge, a negative rotateY the right one.
    expect([read("x"), read("y")]).toEqual([6, -6]);
    expect(read("slide")).toBeCloseTo(-32.4, 1);
    expect(read("light")).toBe(1);
    move(card(), 100, 100); // the top left corner
    settle();
    expect([read("x"), read("y")]).toEqual([-6, 6]);
    move(window, 90, 90);
    settle();
    expect(card()).not.toHaveAttribute("data-tilting");
    expect([read("x"), read("y"), read("light")]).toEqual([0, 0, 0]);
    // The blade goes back to its resting place, which reduced motion shows.
    expect(card().style.getPropertyValue("--glowyx-tilt-card-slide")).toBe("");
  });

  it.each([
    [90, 20],
    [-3, 0],
    [Number.NaN, 6],
  ])("takes a tilt of %s for %s", (tilt, used) => {
    render(
      <TiltCard data-testid="card" tilt={tilt}>
        Text
      </TiltCard>,
    );
    move(card(), 300, 150);
    settle();
    expect(read("y")).toBeCloseTo(-used, 3);
  });

  it("ignores a finger, and everybody under reduced motion", () => {
    render(<TiltCard data-testid="card">Text</TiltCard>);
    move(card(), 300, 150, "touch");
    settle();
    expect(card()).not.toHaveAttribute("data-tilting");
    act(() => setReducedMotion(true));
    move(card(), 300, 150);
    settle();
    expect(card()).not.toHaveAttribute("data-tilting");
    expect(card()).not.toHaveAttribute("data-following");
  });

  it("still turns after render has made it a link", () => {
    const { rerender } = render(<TiltCard data-testid="card">Text</TiltCard>);
    rerender(
      <TiltCard data-testid="card" render={<a href="#plan" />}>
        Text
      </TiltCard>,
    );
    move(card(), 300, 150);
    settle();
    expect(card().tagName).toBe("A");
    expect(card()).toHaveAttribute("data-tilting");
  });
});

describe("text on Tilt Card's light", () => {
  const tokens = readFileSync(join(import.meta.dirname, "../../styles/tokens.css"), "utf8");
  const [light = "", dark = ""] = tokens.split(":host(.dark)");
  const token = (mode: string, name: string) =>
    new RegExp(`--${name}: ([^;]+);`).exec(mode)?.[1] ?? "";

  it.each([
    ["light", light],
    ["dark", dark],
  ])("keeps 4.5:1 in %s mode", (_, mode) => {
    render(<TiltCard>Text</TiltCard>);
    // The strengths come from the effect's own CSS, so that a change there is judged here.
    const css = [...document.querySelectorAll("style")].map((el) => el.textContent).join("");
    const through = 1 - Number(/\[data-tilt-card-paper\]\{[^}]*opacity:([\d.]+)/.exec(css)?.[1]);
    const field = Number(/color-1\) (\d+)%/.exec(css)?.[1]) / 100;
    for (const [glow, strength] of [
      ["glow-1", through * field],
      ["glow-2", through],
      ["glow-3", through],
    ] as const) {
      const lit = interpolate(
        [token(mode, "card"), clampRgb(token(mode, glow)) ?? ""],
        "rgb",
      )(strength);
      const ratio = wcagContrast(token(mode, "muted-foreground"), lit);
      expect(ratio, glow).toBeGreaterThanOrEqual(4.5);
    }
  });
});
```

- [ ] **Step 2: Run them.** `npx vitest run --project ui tilt-card` fails: "No element with data-glowyx-tilt-card".
- [ ] **Step 3: The structure.** Write the pieces, the classes and the CSS of §6.14 in the frame of §4.2. `"data-slot": "card"` is among our own props, and the root has no `glowyx` of its own, because `cardClasses` is Card's. `const [one, two, three] = pickColors(colors, defaultColors)`, with `defaultColors = [cobalt, coral, sun] as const` at the top of the module. The paper is the one piece with a border, so it needs its `box-border`: a page without a reset gives it another `box-sizing`, and the shared check of the reset fails.

  Run again: the contract, every test above "raises the side the pointer is on…" and the two of the contrast pass. The tests of the tilt miss `data-tilting`. "ignores a finger…" passes already: it guards the next step.
- [ ] **Step 4: The tilt:**

```tsx
usePointerFollow(
  ref,
  ({ x, y, presence, box }) => {
    const card = ref.current;
    if (!card) return;
    const set = (name: string, value: string) =>
      card.style.setProperty(`--glowyx-tilt-card-${name}`, value);
    const side = (at: number, size: number) =>
      Math.max(-1, Math.min(1, (at / (size || 1)) * 2 - 1));
    const sx = side(x, box.width);
    const sy = side(y, box.height);
    const turn = within(tilt, 0, 20, 6) * presence;
    // The side nearest the pointer rises, so the edge never slips out from under it.
    set("x", `${(sy * turn).toFixed(3)}deg`);
    set("y", `${(-sx * turn).toFixed(3)}deg`);
    set("slide", `${(-(sx + sy * 0.35) * 24).toFixed(2)}%`);
    set("light", Math.max(0, Math.min(1, presence)).toFixed(3));
    card.toggleAttribute("data-tilting", presence !== 0);
    // Without motion the blade rests where the CSS has it, not where the pointer left it.
    if (presence === 0) card.style.removeProperty("--glowyx-tilt-card-slide");
  },
  { damping: 0.55 },
);
```

  Test `presence !== 0`, not `> 0`: the spring swings a little below 0 on the way out, and the card would lose its transform in the middle of that. Run again: all pass. Commit: `Add Tilt Card`.

#### In a browser

- [ ] **Step 5: The scenes,** `e2e/fixture/effects/tilt-card.tsx`:

```tsx
import { Button, CardContent, CardDescription, CardHeader, CardTitle, TiltCard } from "glowyx-ui";
import { useState } from "react";

const place = { width: 340, margin: 60 } as const;

const words = (
  <>
    <CardHeader>
      <CardTitle>Team</CardTitle>
      <CardDescription>
        Everything in Solo, shared by up to ten people, with one bill and one place for every file.
      </CardDescription>
    </CardHeader>
    <CardContent>Ten people at most.</CardContent>
  </>
);

export function Plan() {
  return (
    <main style={{ padding: 24 }}>
      <TiltCard>{words}</TiltCard>
    </main>
  );
}

/** A card 60 px from the corner of a page that scrolls. */
export function Placed() {
  return (
    <main style={{ height: 3000, paddingTop: 1 }}>
      <TiltCard style={place}>{words}</TiltCard>
    </main>
  );
}

/** A button in the card's bottom right corner. */
export function Corner() {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={{ paddingTop: 1 }}>
      <TiltCard style={place}>
        <CardContent style={{ display: "flex", justifyContent: "flex-end", paddingTop: 120 }}>
          <Button onClick={() => setPressed(pressed + 1)}>Choose</Button>
        </CardContent>
      </TiltCard>
      <output>{pressed}</output>
    </main>
  );
}

export function Link() {
  return (
    <main style={{ padding: 60 }}>
      <TiltCard
        render={<a href="#team" />}
        className="focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {words}
      </TiltCard>
    </main>
  );
}

export function Muted() {
  return (
    <main style={{ padding: 24 }}>
      <TiltCard style={{ background: "var(--muted)" }}>{words}</TiltCard>
    </main>
  );
}
```

- [ ] **Step 6: The spec,** `e2e/effects/tilt-card.spec.ts`. The contrast is read next to the letters, not over the whole card: at the rim the light is at full strength on purpose. The first check goes along each edge, because only a move shows whether the card has let go.

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("tilt-card");
testEffectPage("tilt-card", open, { scene: "Plan" });

const boxOf = async (root: Locator) => {
  const box = await root.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

/** Rests the mouse at a place on the card, from 0 to 1 each way, until the card has settled there. */
async function restAt(page: Page, root: Locator, across: number, down: number) {
  const { x, y, width, height } = await boxOf(root);
  await page.mouse.move(x + width * across, y + height * down);
  await page.waitForTimeout(700);
}

/** Read in a frame: Chromium may otherwise leave a transition standing on a page that asks for none. */
const opacity = (root: Locator, piece: string) =>
  root
    .locator(`[data-tilt-card-${piece}]`)
    .evaluate(
      (el) =>
        new Promise<number>((done) =>
          requestAnimationFrame(() => done(Number(getComputedStyle(el).opacity))),
        ),
    );

const transform = (root: Locator) => root.evaluate((el) => getComputedStyle(el).transform);

test("holds on at every edge, and turns once", async ({ page, browserName }) => {
  const root = await open(page, "Placed");
  const { x, y, width, height } = await boxOf(root);
  await root.evaluate((el) => {
    const seen = { times: 0 };
    Object.assign(window, { seen });
    new MutationObserver((records) => {
      for (const { oldValue } of records) if (oldValue === null) seen.times++;
    }).observe(el, { attributeFilter: ["data-tilting"], attributeOldValue: true });
  });
  const middle = { x: x + width / 2, y: y + height / 2 };
  const edges = [
    [x + 1, middle.y],
    [x + width - 1, middle.y],
    [middle.x, y + 1],
    [middle.x, y + height - 1],
  ] as const;
  for (const [i, [left, top]] of edges.entries()) {
    // Three stops along the edge, each long enough for the card to settle.
    for (const step of [2, 1, 0]) {
      await page.mouse.move(left + (i > 1 ? step : 0), top + (i > 1 ? 0 : step));
      await page.waitForTimeout(600);
      await expect(root).toHaveAttribute("data-tilting");
    }
    // The side nearest the pointer has come forward: the card is still what the pointer is on.
    // WebKit's hit test puts the right and the bottom edge up to 4 px further in than it draws them.
    if (browserName !== "webkit") {
      const on = await page.evaluate(
        ([left, top]) =>
          document.elementFromPoint(left, top)?.closest("[data-glowyx-tilt-card]") != null,
        [left, top] as const,
      );
      expect(on).toBe(true);
    }
    expect(
      await page.evaluate(() => (window as unknown as { seen: { times: number } }).seen.times),
    ).toBe(i + 1);
    await page.mouse.move(5, 5);
    await expect(root).not.toHaveAttribute("data-tilting");
    expect(await transform(root)).toBe("none");
  }
});

test("a click near its corner lands on the button there", async ({ page }) => {
  const root = await open(page, "Corner");
  const button = await boxOf(page.getByRole("button"));
  await page.mouse.move(button.x + button.width - 6, button.y + button.height / 2);
  await expect(root).toHaveAttribute("data-tilting");
  await page.waitForTimeout(600);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("1");
});

test("lies flat again when it is scrolled away from a still pointer", async ({ page }) => {
  const root = await open(page, "Placed");
  await restAt(page, root, 0.2, 0.3);
  await expect(root).toHaveAttribute("data-tilting");
  await page.mouse.wheel(0, 700);
  await expect(root).not.toHaveAttribute("data-tilting");
});

test("prints flat and plain, even while it is tilted", async ({ page }) => {
  const root = await open(page, "Placed");
  await restAt(page, root, 0.2, 0.3);
  expect(await transform(root)).toContain("matrix3d");
  await page.emulateMedia({ media: "print" });
  expect(await transform(root)).toBe("none");
  for (const piece of ["shadow", "glare", "paper"])
    await expect(root.locator(`[data-tilt-card-${piece}]`)).toBeHidden();
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} it stays flat and its light fades in`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Placed", { hydrate });
    expect(await opacity(root, "glare")).toBe(0);
    await root.hover({ position: { x: 20, y: 20 } });
    for (const piece of ["glare", "shadow"]) await expect.poll(() => opacity(root, piece)).toBe(1);
    expect(await transform(root)).toBe("none");
  });
}

for (const dark of [false, true]) {
  test(`its muted text stays readable wherever the light is, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    const root = await open(page, "Placed", { dark });
    const text = root.locator("[data-slot=card-description]");
    for (const across of [0.05, 0.35, 0.65, 0.95]) {
      await restAt(page, root, across, 0.5);
      expect(await opacity(root, "glare")).toBeGreaterThan(0.99);
      const [worst] = await contrastNextToText(page, text, [0]);
      expect(worst).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("its paper takes the card's own background", async ({ page }) => {
  const root = await open(page, "Muted");
  const paint = (el: Element) => getComputedStyle(el).backgroundColor;
  const own = await root.evaluate(paint);
  expect(await root.locator("[data-tilt-card-paper]").evaluate(paint)).toBe(own);
  await open(page, "Plan");
  expect(own).not.toBe(await root.evaluate(paint));
});

test("as one link it has a focus ring", async ({ page, browserName }) => {
  const root = await open(page, "Link");
  // WebKit's Tab leaves links out unless the reader asks for them.
  await page.keyboard.press(browserName === "webkit" ? "Shift" : "Tab");
  if (browserName === "webkit") await root.focus();
  await expect(root).toBeFocused();
  expect(await root.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("3px");
  await expect(root).not.toHaveAttribute("data-tilting");
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("turns without its pieces", async ({ page }) => {
    const root = await open(page, "Placed");
    await restAt(page, root, 0.2, 0.3);
    expect(await transform(root)).toContain("matrix3d");
    for (const piece of ["shadow", "glare", "paper"])
      await expect(root.locator(`[data-tilt-card-${piece}]`)).toBeHidden();
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tap leaves it flat", async ({ page }) => {
    const root = await open(page, "Placed");
    await root.tap();
    await page.waitForTimeout(300);
    await expect(root).not.toHaveAttribute("data-tilting");
  });
});
```

- [ ] **Step 7: Build and run it** in the three projects. It passes. Then see it fail, row by row:

| Change in the built file | What fails |
|---|---|
| the sign of `sy * turn`, or of `-sx * turn` | "holds on at every edge…": the edge sinks away, and the pointer is on the page behind it |
| in the hook, `own < Infinity \|\| holds(event.target)` as `holds(event.target)` | "holds on at every edge…", in WebKit |
| `@media print{…[data-tilting]{transform:none}}` taken out | "prints flat…" gets a `matrix3d` |
| the rule `@media print,(forced-colors:active)` | "prints flat…" and "turns without its pieces" |
| the rule `@media (hover:hover)` | both "stays flat and its light fades in" |
| the paper's `opacity:.8` as `.5` | "its muted text stays readable…", in light and in dark: about 4.4 |
| the paper's `background:inherit` as `var(--card)` | "its paper takes the card's own background" |
| `box-border` out of the paper's classes | "an app's reset changes nothing about its pieces" |
| the paper without `pointer-events-none` and at `z-10` | "a click near its corner…" |
| `focus-visible:ring-[3px]` out of the scene `Link` | "as one link it has a focus ring" |
| in the hook, the `drop()` on a stale box | "lies flat again when it is scrolled…" |
| in the hook, the line that turns `"touch"` away | "a tap leaves it flat" |

  Commit: `Check Tilt Card in three browsers`.

#### The docs

- [ ] **Step 8: The examples.** `tilt-card-pricing-card.tsx`:

```tsx
import {
  Button,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  TiltCard,
} from "glowyx-ui";

export default function TiltCardPricingCard() {
  return (
    <TiltCard className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h4 />}>Team</CardTitle>
        <CardDescription>For up to ten people who ship together.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>
          <span className="font-extrabold text-4xl tabular-nums tracking-tight">$24</span>{" "}
          <span className="text-muted-foreground text-sm">a month</span>
        </p>
      </CardContent>
      <CardFooter>
        <Button className="w-full">Choose Team</Button>
      </CardFooter>
    </TiltCard>
  );
}
```

  `tilt-card-whole-card-as-a-link.tsx`:

```tsx
import { CardContent, CardDescription, CardHeader, CardTitle, TiltCard } from "glowyx-ui";

export default function TiltCardWholeCardAsALink() {
  return (
    <TiltCard
      render={<a href="#guide" />}
      className="w-full max-w-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <CardHeader>
        <CardTitle render={<h4 />}>Setting up your team</CardTitle>
        <CardDescription>A guide of six short steps.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        Invite people, share the first project and choose who can publish.
      </CardContent>
    </TiltCard>
  );
}
```

- [ ] **Step 9: Three notes** in `content/effects/tilt-card.ts`, from the edge cases of §6.14. Leave out one that the entry has already:

```ts
notes: [
  {
    id: "how-far-to-tilt",
    title: "How far to tilt",
    text: "Keep `tilt` at 12 or less, and at 2 on a card wider than about 600 pixels: its ends travel further.",
  },
  {
    id: "background-and-pictures",
    title: "Background and pictures",
    text: "Any solid background works: the light shows through it. Without Tailwind, set it in `style`. A picture that fills the card hides the light except at the edge. To round it, round the picture itself, because `overflow-hidden` on the card cuts off the bright edge and the shadow.",
  },
  {
    id: "whole-card-as-a-link",
    title: "The whole card as a link",
    text: "Make the card the link with `render`, and don't put it inside one. Add `focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring`, so the keyboard shows where it is.",
  },
],
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: with the pointer in the middle the bright edge stands right of the words. Commit: `Show Tilt Card in the docs`.
- [ ] **Step 10: Finish,** with the commands under "Finishing an effect". The budget is 3,400 B.

---

### Task 19: Spotlight Card

The design is §6.15, with §4.9 for the hook.

**Files:**
- Modify: `packages/ui/src/components/effects/spotlight-card.tsx` (the stub); `apps/docs/src/examples/spotlight-card-feature-row.tsx`, `spotlight-card-one-colour.tsx` (stubs); `apps/docs/src/content/effects/spotlight-card.ts` (three notes)
- Create: `packages/ui/src/components/effects/spotlight-card.test.tsx`; `packages/ui/e2e/effects/spotlight-card.spec.ts`, `packages/ui/e2e/fixture/effects/spotlight-card.tsx`

**Interfaces:**
- Consumes: `usePointerFollow` (1d); `cardClasses` from `lib/card-classes`, `within` from `lib/effect-numbers`, `cobalt`, `coral`, `sun`, `pickColors` from `lib/glow` (1a); `testEffectContract` (2b); `effectPage`, `testEffectPage`, `worstContrast` (2c).
- Produces: `SpotlightCard`, `SpotlightCardOwnProps`, `SpotlightCardProps`, as 4a named them. Nothing else imports them but Task 24's page.

#### The component

- [ ] **Step 1: The failing tests,** `spotlight-card.test.tsx`. The last one computes the contrast table of §6.15 from `tokens.css`, at the default and at the 0.2 that the docs allow:

```tsx
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen } from "@testing-library/react";
import { clampRgb, interpolate, wcagContrast } from "culori";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { cardClasses } from "../../lib/card-classes.js";
import { SpotlightCard } from "./spotlight-card.js";

testEffectContract({
  slug: "spotlight-card",
  render: (props) => <SpotlightCard {...props}>Fast</SpotlightCard>,
});

describe("Spotlight Card", () => {
  const boxes: Record<string, DOMRect> = {
    a: new DOMRect(100, 100, 200, 100),
    b: new DOMRect(324, 100, 200, 100),
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return boxes[this.id] ?? new DOMRect();
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function settle(): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) vi.advanceTimersByTime(16);
  }
  const move = (clientX: number, clientY: number, pointerType = "mouse") =>
    document.body.dispatchEvent(
      new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
    );
  const root = (id: string) => document.getElementById(id) as HTMLElement;
  const property = (id: string, name: string) =>
    root(id)
      .querySelector<HTMLElement>("[data-spotlight-card-light]")
      ?.style.getPropertyValue(`--glowyx-spotlight-card-${name}`) ?? "";
  const read = (id: string, name: string) => Number.parseFloat(property(id, name) || "0");

  it("is a Card", () => {
    render(<SpotlightCard id="a">Fast</SpotlightCard>);
    expect(root("a")).toHaveAttribute("data-slot", "card");
    expect(root("a")).toHaveClass(...cardClasses.split(" "));
  });

  it.each([
    { given: ["red"], used: ["red", "red", "red"] },
    { given: ["red", "blue"], used: ["red", "blue", "blue"] },
    { given: ["red", "blue", "lime", "pink"], used: ["red", "blue", "lime"] },
  ])("takes the colours $given", ({ given, used }) => {
    render(
      <SpotlightCard id="a" colors={given}>
        Fast
      </SpotlightCard>,
    );
    const own = (n: number) =>
      root("a").style.getPropertyValue(`--glowyx-spotlight-card-color-${n}`);
    expect([own(1), own(2), own(3)]).toEqual(used);
  });

  it("hides the theme's three glows when it is given no colours", () => {
    render(
      <SpotlightCard id="a" colors={[]}>
        Fast
      </SpotlightCard>,
    );
    for (const n of [1, 2, 3])
      expect(root("a").style.getPropertyValue(`--glowyx-spotlight-card-color-${n}`)).toContain(
        `--glow-${n}`,
      );
  });

  it("lights two cards from one pointer", () => {
    render(
      <>
        <SpotlightCard id="a">One</SpotlightCard>
        <SpotlightCard id="b">Two</SpotlightCard>
      </>,
    );
    move(312, 150);
    settle();
    expect([read("a", "x"), read("a", "y"), read("a", "light")]).toEqual([212, 50, 1]);
    expect([read("b", "x"), read("b", "y"), read("b", "light")]).toEqual([-12, 50, 1]);
    move(1000, 150);
    settle();
    expect([read("a", "light"), read("b", "light")]).toEqual([0, 0]);
    expect(property("a", "x")).toBe("");
  });

  it("begins where its light would first touch the card", () => {
    render(
      <SpotlightCard id="a" size={50}>
        Fast
      </SpotlightCard>,
    );
    move(351, 150);
    settle();
    expect(read("a", "light")).toBe(0);
    move(349, 150);
    settle();
    expect(read("a", "light")).toBe(1);
  });

  it.each([
    { given: { size: 5000, intensity: 3 }, size: "1000px", intensity: "1" },
    { given: { size: -1, intensity: -1 }, size: "1px", intensity: "0" },
    { given: { size: Number.NaN, intensity: Number.NaN }, size: "220px", intensity: "0.14" },
  ])("holds $given to its ranges", ({ given, size, intensity }) => {
    render(
      <SpotlightCard id="a" {...given}>
        Fast
      </SpotlightCard>,
    );
    const own = (name: string) =>
      root("a").style.getPropertyValue(`--glowyx-spotlight-card-${name}`);
    expect([own("size"), own("intensity")]).toEqual([size, intensity]);
  });

  it("follows keyboard focus inside it, and not a click on a button", () => {
    render(
      <SpotlightCard id="a">
        <button type="button">Open</button>
      </SpotlightCard>,
    );
    const button = screen.getByRole("button");
    let visible = false;
    vi.spyOn(button, "matches").mockImplementation((s) =>
      s === ":focus-visible" ? visible : Element.prototype.matches.call(button, s),
    );
    for (const [name, value] of Object.entries({
      offsetLeft: 24,
      offsetTop: 40,
      offsetWidth: 80,
      offsetHeight: 20,
    }))
      Object.defineProperty(button, name, { value });
    move(150, 120);
    settle();
    act(() => button.focus());
    settle();
    expect([read("a", "x"), read("a", "y")]).toEqual([50, 20]);
    act(() => button.blur());
    visible = true;
    act(() => button.focus());
    settle();
    expect([read("a", "x"), read("a", "y"), read("a", "light")]).toEqual([64, 50, 1]);
  });

  it("ignores a finger, and follows nobody under reduced motion", () => {
    render(<SpotlightCard id="a">Fast</SpotlightCard>);
    move(150, 120, "touch");
    settle();
    expect(read("a", "light")).toBe(0);
    act(() => setReducedMotion(true));
    move(150, 120);
    settle();
    expect(read("a", "light")).toBe(0);
    expect(root("a")).not.toHaveAttribute("data-following");
  });
});

describe("text on Spotlight Card's light", () => {
  const tokens = readFileSync(join(import.meta.dirname, "../../styles/tokens.css"), "utf8");
  const [light = "", dark = ""] = tokens.split(":host(.dark)");
  const token = (mode: string, name: string) =>
    new RegExp(`--${name}: ([^;]+);`).exec(mode)?.[1] ?? "";

  // 0.2 is what the docs allow under text.
  it.each([
    { name: "light", mode: light, intensity: undefined },
    { name: "dark", mode: dark, intensity: undefined },
    { name: "light", mode: light, intensity: 0.2 },
    { name: "dark", mode: dark, intensity: 0.2 },
  ])("keeps 4.5:1 in $name mode at an intensity of $intensity", ({ mode, intensity }) => {
    render(
      <SpotlightCard data-testid="card" intensity={intensity}>
        Text
      </SpotlightCard>,
    );
    const strength = Number(
      screen.getByTestId("card").style.getPropertyValue("--glowyx-spotlight-card-intensity"),
    );
    for (const glow of ["glow-1", "glow-2", "glow-3"]) {
      const lit = interpolate(
        [token(mode, "card"), clampRgb(token(mode, glow)) ?? ""],
        "rgb",
      )(strength);
      const ratio = wcagContrast(token(mode, "muted-foreground"), lit);
      expect(ratio, glow).toBeGreaterThanOrEqual(4.5);
    }
  });
});
```

- [ ] **Step 2: Run them.** `npx vitest run --project ui spotlight-card` fails: "No element with data-glowyx-spotlight-card".
- [ ] **Step 3: The structure.** Write the two pieces, the classes and the CSS of §6.15 in the frame of §4.2. `"data-slot": "card"` is among our own props, and the root has no `glowyx` of its own. The light piece needs a ref. On the root go `-size` as `` `${radius}px` ``, `-intensity` as `within(intensity, 0, 1, 0.14)`, and the three colours of `pickColors(colors, defaultColors)`.

  Run again: the contract, "is a Card", the four of the colours, "holds … to its ranges" and the four of the contrast pass. The tests of the light get 0 where they want 1. "ignores a finger…" passes already: it guards the next step.
- [ ] **Step 4: The light.** The three properties go on the light piece, so that the words in the card aren't styled again on every frame:

```tsx
const ref = useRef<HTMLElement>(null);
const light = useRef<HTMLSpanElement>(null);
const radius = within(size, 1, 1000, 220);

usePointerFollow(
  ref,
  ({ x, y, presence }) => {
    const style = light.current?.style;
    if (!style) return;
    style.setProperty("--glowyx-spotlight-card-x", `${x.toFixed(1)}px`);
    style.setProperty("--glowyx-spotlight-card-y", `${y.toFixed(1)}px`);
    style.setProperty("--glowyx-spotlight-card-light", presence.toFixed(3));
    if (presence !== 0) return;
    // Without motion the light rests at the top, not where the pointer left it.
    style.removeProperty("--glowyx-spotlight-card-x");
    style.removeProperty("--glowyx-spotlight-card-y");
  },
  { reach: radius, focus: true },
);
```

  Run again: all pass. Commit: `Add Spotlight Card`.

#### In a browser

- [ ] **Step 5: The scenes,** `e2e/fixture/effects/spotlight-card.tsx`:

```tsx
import { Button, CardContent, CardHeader, CardTitle, SpotlightCard } from "glowyx-ui";
import { useState } from "react";

const row = { display: "flex", gap: 24, padding: 60, height: 3000, alignItems: "flex-start" };

const words = (
  <>
    <CardHeader>
      <CardTitle>Fast</CardTitle>
    </CardHeader>
    <CardContent>
      Pages arrive ready to read, and each one weighs less than a photograph.
    </CardContent>
  </>
);

export function Feature() {
  return (
    <main style={{ padding: 24 }}>
      <SpotlightCard>{words}</SpotlightCard>
    </main>
  );
}

/** Two cards 24 px apart on a page that scrolls, each with something to press or fill in. */
export function Row() {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={row}>
      <SpotlightCard style={{ width: 320 }}>
        {words}
        <CardContent>
          <Button onClick={() => setPressed(pressed + 1)}>Try it ({pressed})</Button>
        </CardContent>
      </SpotlightCard>
      <SpotlightCard style={{ width: 320 }}>
        {words}
        <CardContent>
          <input aria-label="Email" style={{ width: 120 }} />
        </CardContent>
      </SpotlightCard>
    </main>
  );
}

export function Link() {
  return (
    <main style={{ padding: 60 }}>
      <SpotlightCard style={{ width: 320 }} render={<a href="#fast" />}>
        {words}
      </SpotlightCard>
    </main>
  );
}

export function Muted() {
  return (
    <main style={{ padding: 24 }}>
      <SpotlightCard style={{ background: "var(--muted)" }}>{words}</SpotlightCard>
    </main>
  );
}
```

- [ ] **Step 6: The spec,** `e2e/effects/spotlight-card.spec.ts`. The clicks land inside the round ends of the button: Firefox gives a click outside them to the card.

```ts
import { expect, type Locator, test } from "@playwright/test";
import { effectPage, testEffectPage, worstContrast } from "./page.js";

const { open } = effectPage("spotlight-card");
testEffectPage("spotlight-card", open, { scene: "Feature" });

const boxOf = async (root: Locator) => {
  const box = await root.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

/** Where the light is in its card, in whole px, and how bright it is drawn. */
const lamp = (root: Locator) =>
  root.locator("[data-spotlight-card-light]").evaluate((el) => {
    const at = (name: string) =>
      Math.round(
        Number.parseFloat(
          (el as HTMLElement).style.getPropertyValue(`--glowyx-spotlight-card-${name}`),
        ),
      );
    return { x: at("x"), y: at("y"), light: Number(getComputedStyle(el).opacity) };
  });

/** The middle of something in the card, in whole px from the card's corner. */
const middleOf = async (piece: Locator, root: Locator) => {
  const [a, b] = [await boxOf(piece), await boxOf(root)];
  return { x: a.x + a.width / 2 - b.x, y: a.y + a.height / 2 - b.y };
};

async function expectLampAt(root: Locator, x: number, y: number) {
  await expect
    .poll(async () => {
      const now = await lamp(root);
      return Math.abs(now.x - x) <= 1.5 && Math.abs(now.y - y) <= 1.5 && now.light > 0.99;
    })
    .toBe(true);
}

test("two cards share the light from the gap between them", async ({ page }) => {
  const first = await open(page, "Row");
  const second = page.locator("[data-glowyx-spotlight-card]").nth(1);
  const { x, y, width } = await boxOf(first);
  await page.mouse.move(x + width + 12, y + 50);
  await expectLampAt(first, width + 12, 50);
  await expectLampAt(second, -12, 50);
});

test("goes out once it is scrolled further than its reach from a still pointer", async ({
  page,
}) => {
  const root = await open(page, "Row");
  await root.hover();
  await expect.poll(async () => (await lamp(root)).light).toBeGreaterThan(0.99);
  await page.mouse.wheel(0, 600);
  await expect.poll(async () => (await lamp(root)).light).toBe(0);
});

test("Tab brings the light to what has the focus", async ({ page }) => {
  const root = await open(page, "Row");
  const button = page.getByRole("button");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  const { x, y } = await middleOf(button, root);
  await expectLampAt(root, x, y);
});

test("a click on a button leaves the light at the pointer, and one in a field moves it there", async ({
  page,
}) => {
  const first = await open(page, "Row");
  const button = await boxOf(page.getByRole("button"));
  const card = await boxOf(first);
  await page.mouse.click(button.x + 16, button.y + 12);
  await expect(page.getByRole("button")).toHaveText("Try it (1)");
  await page.waitForTimeout(400);
  await expectLampAt(first, button.x + 16 - card.x, button.y + 12 - card.y);

  const second = page.locator("[data-glowyx-spotlight-card]").nth(1);
  const field = page.getByRole("textbox");
  const place = await boxOf(field);
  await page.mouse.click(place.x + 6, place.y + 6);
  const { x, y } = await middleOf(field, second);
  await expectLampAt(second, x, y);
  const other = await boxOf(second);
  await page.mouse.move(other.x + 30, other.y + 30);
  await expectLampAt(second, 30, 30);
});

test("a card that is one link is lit from its middle", async ({ page, browserName }) => {
  const root = await open(page, "Link");
  // WebKit's Tab leaves links out unless the reader asks for them.
  await page.keyboard.press(browserName === "webkit" ? "Shift" : "Tab");
  if (browserName === "webkit") await root.focus();
  await expect(root).toBeFocused();
  const { width, height } = await boxOf(root);
  await expectLampAt(root, width / 2, height / 2);
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} the light rests at the top, for the mouse and for the keyboard`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Row", { hydrate });
    const light = root.locator("[data-spotlight-card-light]");
    const shows = (value: string) => expect(light).toHaveCSS("opacity", value);
    await shows("0");
    await root.hover();
    await shows("1");
    await expect(light).toHaveCSS("mask-image", /at 50% 0px/);
    await page.mouse.move(5, 5);
    await shows("0");
    await page.keyboard.press("Tab");
    await shows("1");
  });
}

for (const dark of [false, true]) {
  test(`its muted text stays readable under the light, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    const root = await open(page, "Row", { dark });
    const { x, y, width, height } = await boxOf(root);
    for (const across of [0.1, 0.5, 0.9]) {
      await page.mouse.move(x + width * across, y + height / 2);
      await expectLampAt(root, width * across, height / 2);
      expect(
        await worstContrast(
          page,
          root.locator("[data-slot=card-content]").first(),
          "var(--muted-foreground)",
          [0],
        ),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("its paper takes the card's own background", async ({ page }) => {
  const root = await open(page, "Muted");
  const paint = (el: Element) => getComputedStyle(el).backgroundColor;
  const own = await root.evaluate(paint);
  expect(await root.locator("[data-spotlight-card-paper]").evaluate(paint)).toBe(own);
  await open(page, "Feature");
  expect(own).not.toBe(await root.evaluate(paint));
});

test("prints as a plain card", async ({ page }) => {
  const root = await open(page, "Row");
  await root.hover();
  await page.emulateMedia({ media: "print" });
  for (const piece of ["light", "paper"])
    await expect(root.locator(`[data-spotlight-card-${piece}]`)).toBeHidden();
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("is a plain card", async ({ page }) => {
    const root = await open(page, "Row");
    for (const piece of ["light", "paper"])
      await expect(root.locator(`[data-spotlight-card-${piece}]`)).toBeHidden();
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tap on a button lights nothing, and one in a field does", async ({ page }) => {
    const first = await open(page, "Row");
    await page.getByRole("button").tap();
    await page.waitForTimeout(400);
    expect((await lamp(first)).light).toBe(0);
    await page.getByRole("textbox").tap();
    const second = page.locator("[data-glowyx-spotlight-card]").nth(1);
    await expect.poll(async () => (await lamp(second)).light).toBeGreaterThan(0.99);
  });
});
```

- [ ] **Step 7: Build and run it** in the three projects. It passes. Then see it fail, row by row:

| Change in the built file | What fails |
|---|---|
| `reach: radius` taken out | "two cards share the light…" |
| `focus: true` taken out | "Tab brings the light…", "a click on a button…" at the field, "a card that is one link…", "a tap on a button…" at the field |
| in the hook, `target.matches(":focus-visible")` as `true` | "a click on a button leaves the light at the pointer…", and "a tap on a button lights nothing…" |
| in the hook, the `drop()` on a stale box | "goes out once it is scrolled…" |
| `,:has(:focus-visible)` out of the focus rule | both "the light rests at the top…", at the keyboard |
| the lamp's `50%` as `0px` | both "the light rests at the top…", at its place |
| the default of `intensity` as `0.4` | "its muted text stays readable…": about 3.9 |
| the paper's `background:inherit` as `var(--card)` | "its paper takes the card's own background" |
| the rule `@media print,(forced-colors:active)` | "prints as a plain card" and "is a plain card" |

  Commit: `Check Spotlight Card in three browsers`.

#### The docs

- [ ] **Step 8: The examples.** `spotlight-card-feature-row.tsx`:

```tsx
import { CardDescription, CardHeader, CardTitle, SpotlightCard } from "glowyx-ui";

const features = [
  { title: "Fast", text: "Pages arrive ready to read, and nothing jumps while they load." },
  { title: "Accessible", text: "Every part works with a keyboard and has a name." },
  { title: "Yours", text: "Copy the source into your project and change what you like." },
];

export default function SpotlightCardFeatureRow() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      {features.map(({ title, text }) => (
        <SpotlightCard key={title}>
          <CardHeader>
            <CardTitle render={<h4 />}>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </SpotlightCard>
      ))}
    </div>
  );
}
```

  `spotlight-card-one-colour.tsx`:

```tsx
import {
  Button,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SpotlightCard,
} from "glowyx-ui";

export default function SpotlightCardOneColour() {
  return (
    <SpotlightCard colors={["var(--glow-1)"]} intensity={0.1} className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h4 />}>Backups</CardTitle>
        <CardDescription>The last one ran at 09:00 and took two minutes.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" size="sm">
          Back up now
        </Button>
      </CardContent>
    </SpotlightCard>
  );
}
```

- [ ] **Step 9: Three notes** in `content/effects/spotlight-card.ts`, from the edge cases of §6.15. Leave out one that the entry has already:

```ts
notes: [
  {
    id: "how-strong",
    title: "How strong",
    text: "Keep `intensity` at 0.2 or less under text. A card of pictures can take 0.4.",
  },
  {
    id: "background-and-pictures",
    title: "Background and pictures",
    text: "Any solid background works: the light shows through it. Without Tailwind, set it in `style`. A picture that fills the card hides the light except at the edge, and `overflow-hidden` on the card cuts that edge off, so round the picture itself.",
  },
  {
    id: "many-cards",
    title: "Many cards",
    text: "Only the cards near the pointer are drawn again. Above about 50 on one page, light the box around them instead.",
  },
],
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: with the pointer between two cards of the row, both are lit, and Tab to the button of the second example brings the light to it. Commit: `Show Spotlight Card in the docs`.
- [ ] **Step 10: Finish,** with the commands under "Finishing an effect". The budget is 3,100 B.

---

### Task 20: Dock

The design is §6.16, with §4.9 for the hook.

**Files:**
- Modify: `packages/ui/src/components/effects/dock.tsx`, `packages/ui/src/lib/dock-lens.ts` (stubs); `apps/docs/src/examples/dock-app-navigation.tsx`, `dock-tools.tsx` (stubs); `apps/docs/src/content/effects/dock.ts` (three notes)
- Create: `packages/ui/src/components/effects/dock.test.tsx`, `packages/ui/src/lib/dock-lens.test.ts`; `packages/ui/e2e/effects/dock.spec.ts`, `packages/ui/e2e/fixture/effects/dock.tsx`

**Interfaces:**
- Consumes: `usePointerFollow`, `PointerFrame` (1d); `useReducedMotion` (0.1.0); `within` from `lib/effect-numbers`, `cobalt` from `lib/glow` (1a); `testEffectContract` (2b); `effectPage`, `testEffectPage` (2c).
- Produces: `Dock`, `DockOwnProps`, `DockProps`, `DockItem`, `DockItemOwnProps`, `DockItemProps`, as 4a named them; from `lib/dock-lens.ts`, for `dock.tsx` alone:

```ts
export const range = 120;
export function push(d: number, extra: number): number;
export interface DockLabel { at: number; half: number }
export function fit(first: DockLabel, second: DockLabel | undefined, width: number): [first: number, second: number];
```

#### The lens's sums

- [ ] **Step 1: The failing tests,** `lib/dock-lens.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { fit, push, range } from "./dock-lens.js";

const extras = [0.1, 0.4, 1];
const points = Array.from({ length: 121 }, (_, i) => (i - 60) * 5);

describe("push", () => {
  it("leaves the point under the pointer where it is", () => {
    for (const extra of extras) expect(push(0, extra)).toBe(0);
  });

  it("moves both sides away from the pointer by the same", () => {
    for (const d of points) expect(push(-d, 0.4)).toBeCloseTo(-push(d, 0.4), 10);
    expect(push(range, 0.4)).toBeCloseTo(24, 10);
    expect(push(range + 500, 0.4)).toBeCloseTo(24, 10);
  });

  it("keeps the points in order, and nothing smaller than it was", () => {
    for (const extra of extras) {
      points.slice(1).forEach((to, i) => {
        const from = points[i] ?? 0;
        const now = to + push(to, extra) - from - push(from, extra);
        expect(now / (to - from), `${from} to ${to}`).toBeGreaterThanOrEqual(1 - 1e-9);
      });
    }
  });

  it("gives an icon at the pointer nearly all of the growth", () => {
    expect((44 + 2 * push(22, 0.4)) / 44).toBeCloseTo(1.39, 2);
  });
});

describe("fit", () => {
  it("leaves labels alone that have room", () => {
    expect(fit({ at: 500, half: 40 }, undefined, 1000)).toEqual([0, 0]);
    expect(fit({ at: 500, half: 40 }, { at: 600, half: 40 }, 1000)).toEqual([0, 0]);
  });

  it("keeps a label 8 px inside the page at both edges", () => {
    expect(fit({ at: 20, half: 50 }, undefined, 1000)).toEqual([38, 0]);
    expect(fit({ at: 980, half: 50 }, undefined, 1000)).toEqual([-38, 0]);
  });

  it("moves the second label aside, to 4 px from the first", () => {
    expect(fit({ at: 500, half: 40 }, { at: 544, half: 40 }, 1000)).toEqual([0, 40]);
    expect(fit({ at: 500, half: 40 }, { at: 456, half: 40 }, 1000)).toEqual([0, -40]);
  });

  it("moves both where the second one meets the edge of the page", () => {
    expect(fit({ at: 930, half: 40 }, { at: 974, half: 40 }, 1000)).toEqual([-62, -22]);
    expect(fit({ at: 70, half: 40 }, { at: 26, half: 40 }, 1000)).toEqual([62, 22]);
  });
});
```

- [ ] **Step 2: Run them.** `npx vitest run --project ui dock-lens` fails, because the stub's functions return zeros: `push(120, 0.4)` should be 24.
- [ ] **Step 3: Write both functions** as §6.16 prints them. Run again: all pass. Commit: `Work out where Dock's icons and labels go`.

#### The parts

- [ ] **Step 4: The failing tests,** `dock.test.tsx`. Step 7 adds a second `describe` and the imports it needs:

```tsx
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { Dock, DockItem } from "./dock.js";

const icon = <svg aria-hidden="true" />;

testEffectContract({
  slug: "dock",
  render: (props) => (
    <Dock label="Main" {...props}>
      <DockItem label="Home" href="#home">
        {icon}
      </DockItem>
      <DockItem label="Search">{icon}</DockItem>
    </Dock>
  ),
});

// @ts-expect-error A bar of icons needs a name.
export const nameless = <Dock />;
// @ts-expect-error So does each icon.
export const unnamed = <DockItem href="#home" />;

describe("Dock's parts", () => {
  it("is a named landmark with a list of named links and buttons", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home" href="/" aria-current="page">
          {icon}
        </DockItem>
        <DockItem label="Search">{icon}</DockItem>
      </Dock>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(within(nav).getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
    expect(within(nav).getByRole("list")).toHaveAttribute("role", "list");
    const home = screen.getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("aria-current", "page");
    expect(home).not.toHaveAttribute("aria-label");
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute("type", "button");
  });

  it("reads an icon's own title to nobody", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home">
          <svg role="img">
            <title>House</title>
          </svg>
        </DockItem>
      </Dock>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Home");
  });

  it("is a group of tools when render says so", () => {
    render(
      <Dock
        label="Tools"
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
        render={<div role="group" />}
      >
        <DockItem label="Undo">{icon}</DockItem>
      </Dock>,
    );
    expect(screen.getByRole("group", { name: "Tools" }).tagName).toBe("DIV");
  });

  it("takes a router's link, without a type of ours", () => {
    render(
      <Dock label="Main">
        <DockItem label="Inbox" render={<a href="/inbox" />}>
          {icon}
        </DockItem>
      </Dock>,
    );
    const link = screen.getByRole("link", { name: "Inbox" });
    expect(link).toHaveAttribute("href", "/inbox");
    expect(link).not.toHaveAttribute("type");
  });

  it("turns a button off, and never a link", () => {
    const pressed = vi.fn();
    render(
      <Dock label="Main">
        <DockItem label="Undo" disabled onClick={pressed}>
          {icon}
        </DockItem>
        <DockItem label="Home" href="/" disabled>
          {icon}
        </DockItem>
      </Dock>,
    );
    expect(screen.getByRole("button")).toBeDisabled();
    fireEvent.click(screen.getByRole("button"));
    expect(pressed).not.toHaveBeenCalled();
    expect(screen.getByRole("link")).not.toHaveAttribute("disabled");
  });

  it("gives an item's className, ref and handlers to the link itself", () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <Dock label="Main">
        <DockItem ref={ref} label="Home" href="/" className="caller" onClick={onClick}>
          {icon}
        </DockItem>
      </Dock>,
    );
    expect(ref.current).toBe(screen.getByRole("link"));
    expect([...(ref.current?.classList ?? [])].at(-1)).toBe("caller");
    fireEvent.click(screen.getByRole("link"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lights its lamps in the theme's cobalt, or in a colour of the caller's", () => {
    const bar = (color?: string) => (
      <Dock label="Main" color={color}>
        <DockItem label="Home">{icon}</DockItem>
      </Dock>
    );
    const { rerender } = render(bar());
    const colour = () =>
      screen.getByRole("navigation").style.getPropertyValue("--glowyx-dock-color");
    expect(colour()).toContain("--glow-1");
    rerender(bar("red"));
    expect(colour()).toBe("red");
  });

  it("draws the focus ring in the theme's ring colour at full strength", () => {
    render(
      <Dock label="Main">
        <DockItem label="Home">{icon}</DockItem>
      </Dock>,
    );
    expect(document.querySelector("[data-dock-icon]")).toHaveClass(
      "group-focus-visible/dock-item:shadow-[0_0_0_calc(3px/var(--glowyx-dock-scale,1))_var(--ring,oklch(0.55_0.22_265))]",
      "group-focus-visible/dock-item:outline-hidden",
    );
  });
});
```

- [ ] **Step 5: Run them.** `npx vitest run --project ui dock.test` fails: "No element with data-glowyx-dock".
- [ ] **Step 6: The parts.** Write both components with the markup, the classes and the CSS of §6.16 in the frame of §4.2. What the section leaves to you:
  - **`box-border` stands on the two halves of the bar and on the label.** The halves have the bar's border and the label has padding, so a page without a reset gives them another `box-sizing` when it is missing, and the shared check of the reset fails.
  - **DockItem returns its own `li`** round what `useRender` gives: `<li className="glowyx flex">{item}</li>`. The caller's `className`, `ref` and the rest go to the item.
  - **Which element, and which attributes:**

```tsx
const link = href !== undefined;
// `own` holds the mark, the classes and the three pieces.
if (link) own.href = href;
else {
  // With `render` the caller chose the element: `type` on a router's link would be wrong.
  if (!render) own.type = "button";
  if (disabled) own.disabled = true;
}
const item = useRender({
  defaultTagName: link ? "a" : "button",
  render,
  ref,
  props: mergeProps<"a">(props, own),
});
```

  - **`role="list"` on a `ul`** is what Safari needs, and Biome calls it redundant. Give it one ignore comment: `{/* biome-ignore lint/a11y/noRedundantRoles: Safari drops the role from a list without markers */}`.

  Run again, and `npm run typecheck`: all pass, and both `@ts-expect-error` lines are used. Commit: `Add Dock and its items`.

#### Growing, labels and Escape

- [ ] **Step 7: The failing tests.** At the top of the file, `act`, `afterEach`, `beforeEach`, `setReducedMotion`, `push` and `DockProps` join the imports:

```tsx
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { push } from "../../lib/dock-lens.js";
import { Dock, DockItem, type DockProps } from "./dock.js";
```

  And at the end:

```tsx
describe("Dock's lens", () => {
  /** The item that `matches` calls hovered, and the one it calls focused. */
  let hovered: Element | undefined;
  let focused: Element | undefined;

  beforeEach(() => {
    hovered = focused = undefined;
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.matches("[data-dock-item]")
        ? new DOMRect(300 + this.offsetLeft, 508, 44, 60)
        : new DOMRect(300, 500, 236, 62);
    });
    const { matches } = Element.prototype;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
      if (selector === ":hover") return this === hovered;
      if (selector === ":focus-visible") return this === focused;
      return matches.call(this, selector);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const names = ["Home", "Search", "Inbox", "Saved", "Settings"];
  const item = (name: string) => screen.getByRole("link", { name });

  /** Five items of 44 px in a row, whose labels float, as from 640 px on. */
  function show(props: Partial<DockProps> = {}, place = "absolute") {
    render(
      <Dock label="Main" {...props}>
        {names.map((name) => (
          <DockItem key={name} label={name} href="#x">
            {icon}
          </DockItem>
        ))}
      </Dock>,
    );
    names.forEach((name, i) => {
      for (const [key, value] of Object.entries({
        offsetLeft: 8 + 44 * i,
        offsetTop: 8,
        offsetWidth: 44,
        offsetHeight: 60,
      }))
        Object.defineProperty(item(name), key, { value, configurable: true });
      const label = item(name).querySelector<HTMLElement>("[data-dock-label]") as HTMLElement;
      label.style.position = place;
      Object.defineProperty(label, "offsetWidth", { value: 60 });
    });
  }
  function settle(): void {
    for (let i = 0; vi.getTimerCount() > 0 && i < 300; i++) vi.advanceTimersByTime(16);
  }
  /** Moves the pointer onto an item, with the events a browser sends for it. */
  function pointAt(name: string, pointerType = "mouse"): void {
    const from = hovered ?? null;
    hovered = item(name);
    const at = {
      bubbles: true,
      clientX: 300 + 8 + 44 * names.indexOf(name) + 22,
      clientY: 530,
      pointerType,
    };
    hovered.dispatchEvent(new PointerEvent("pointerover", { ...at, relatedTarget: from }));
    hovered.dispatchEvent(new PointerEvent("pointermove", at));
    settle();
  }
  function focus(name: string): void {
    focused = item(name);
    act(() => (focused as HTMLElement).focus());
    settle();
  }
  const read = (name: string, property: string) =>
    Number.parseFloat(item(name).style.getPropertyValue(`--glowyx-dock-${property}`) || "0");
  const marked = (mark: string) =>
    [...document.querySelectorAll(`[data-${mark}]`)].map((el) => el.textContent);

  it("grows the icon under the pointer most, and leaves that point where it is", () => {
    show();
    pointAt("Inbox");
    expect(read("Inbox", "shift")).toBeCloseTo(0, 2);
    expect(read("Inbox", "scale")).toBeCloseTo((44 + 2 * push(22, 0.4)) / 44, 3);
    expect(read("Search", "shift")).toBeLessThan(0);
    expect(read("Saved", "shift")).toBeCloseTo(-read("Search", "shift"), 2);
    expect(read("Home", "scale")).toBeLessThan(read("Search", "scale"));
    expect(read("Inbox", "lamp")).toBeCloseTo(1, 3);
    expect(marked("active")).toEqual(["Inbox"]);
  });

  it("is at rest when the pointer has left", () => {
    show();
    pointAt("Inbox");
    hovered = undefined;
    window.dispatchEvent(
      new PointerEvent("pointermove", { clientX: 900, clientY: 100, pointerType: "mouse" }),
    );
    settle();
    for (const name of names)
      expect([read(name, "shift"), read(name, "scale"), read(name, "lamp")]).toEqual([0, 1, 0]);
    expect(marked("active")).toEqual([]);
  });

  it.each([
    [5, 2],
    [0.5, 1],
    [Number.NaN, 1.4],
  ])("takes a magnification of %s for %s", (magnification, used) => {
    show({ magnification });
    pointAt("Inbox");
    expect(read("Inbox", "scale")).toBeCloseTo((44 + 2 * push(22, used - 1)) / 44, 3);
  });

  it("grows less with less room beside it, so the page never scrolls sideways", () => {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300 + 236 + 20);
    show();
    pointAt("Inbox");
    // 20 px of room, 8 of them kept: 2 × 12 / 120.
    expect(read("Inbox", "scale")).toBeCloseTo((44 + 2 * push(22, 0.2)) / 44, 3);
  });

  it("lights and doesn't grow where the labels stand under the icons", () => {
    show({}, "static");
    pointAt("Inbox");
    expect(read("Inbox", "scale")).toBe(1);
    expect(read("Inbox", "lamp")).toBeGreaterThan(0.8);
    expect(marked("active")).toEqual(["Inbox"]);
  });

  it("stays with an item while the pointer is on its label", () => {
    show();
    pointAt("Inbox");
    const label = item("Inbox").querySelector("[data-dock-label]");
    label?.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        clientX: 460,
        clientY: 480,
        pointerType: "mouse",
      }),
    );
    settle();
    expect(marked("active")).toEqual(["Inbox"]);
    expect(read("Inbox", "shift")).toBeCloseTo(0, 2);
  });

  it("keeps both labels, one from the pointer and one from focus, 4 px apart", () => {
    show();
    focus("Search");
    expect(marked("active")).toEqual(["Search"]);
    pointAt("Inbox");
    expect([marked("active"), marked("beside")]).toEqual([["Inbox"], ["Search"]]);
    expect(read("Inbox", "nudge")).toBe(0);
    expect(read("Search", "nudge")).toBeLessThan(0);
    focus("Saved");
    expect([marked("active"), marked("beside")]).toEqual([["Saved"], ["Inbox"]]);
  });

  it("drops the second label when focus or the pointer has gone, though nothing else moves", () => {
    show();
    focus("Search");
    pointAt("Inbox");
    focused = undefined;
    act(() => item("Search").blur());
    settle();
    expect([marked("active"), marked("beside")]).toEqual([["Inbox"], []]);
    focus("Saved");
    expect([marked("active"), marked("beside")]).toEqual([["Saved"], ["Inbox"]]);
    hovered = undefined;
    fireEvent.pointerLeave(screen.getByRole("navigation"), { relatedTarget: document.body });
    settle();
    expect([marked("active"), marked("beside")]).toEqual([["Saved"], []]);
  });

  it("puts every label away on Escape, until the next visit", () => {
    show();
    focus("Search");
    pointAt("Inbox");
    const heard = vi.fn();
    window.addEventListener("keydown", heard);
    expect(fireEvent.keyDown(item("Search"), { key: "Escape" })).toBe(true);
    window.removeEventListener("keydown", heard);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(marked("dismissed")).toEqual(["Search", "Inbox"]);
    // A scroll measures again. That is no new visit.
    window.dispatchEvent(new Event("scroll"));
    settle();
    expect(marked("dismissed")).toEqual(["Search", "Inbox"]);
    pointAt("Saved");
    expect(marked("dismissed")).toEqual(["Search"]);
    pointAt("Inbox");
    expect(marked("dismissed")).toEqual(["Search"]);
    pointAt("Search");
    expect(marked("dismissed")).toEqual([]);
  });

  it("ignores a key and a focus that come from the window", () => {
    show();
    expect(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    }).not.toThrow();
    expect(marked("dismissed")).toEqual([]);
  });

  it("does nothing for a finger", () => {
    show();
    pointAt("Inbox", "touch");
    expect(item("Inbox").style.getPropertyValue("--glowyx-dock-scale")).toBe("");
    expect(marked("active")).toEqual([]);
  });

  it("gives every label its place under reduced motion before anyone comes, and nothing else", () => {
    setReducedMotion(true);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300 + 236);
    show();
    // `show` sets the sizes after the first render. A resize places the labels again.
    window.dispatchEvent(new Event("resize"));
    // The middle of the last item is at 506 and its label is 60 wide, on a page of 536.
    expect(read("Settings", "nudge")).toBe(-8);
    expect(read("Home", "nudge")).toBe(0);
    expect(item("Settings").style.getPropertyValue("--glowyx-dock-scale")).toBe("");
  });

  it("moves labels aside and hides them on Escape under reduced motion too", () => {
    setReducedMotion(true);
    show();
    focus("Saved");
    pointAt("Inbox");
    expect(read("Inbox", "nudge")).toBe(0);
    // Two labels 60 wide need 64 between their middles, and the items are 44 apart.
    expect(read("Saved", "nudge")).toBe(20);
    expect(marked("active")).toEqual([]);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(marked("dismissed")).toEqual(["Inbox", "Saved"]);
  });
});
```

- [ ] **Step 8: Run them.** Every number of the lens is 0 and no item is marked. "ignores a key and a focus that come from the window" and "does nothing for a finger" pass already: they guard the next step.
- [ ] **Step 9: What Dock knows about its items.** Above the component:

```tsx
/** An item where it rests: its left edge and its middle, in px from the bar's border box. */
interface Cell {
  el: HTMLElement;
  left: number;
  width: number;
  middle: number;
  /** Half the width of its label. */
  half: number;
}

const itemsOf = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>("[data-dock-item]"));

const labelOf = (item: Element | undefined) =>
  item?.querySelector<HTMLElement>("[data-dock-label]") ?? undefined;

const halfOf = (item: Element) => (labelOf(item)?.offsetWidth ?? 0) / 2;

/** The label floats beyond the icon. On a phone and on paper it stands under it. */
const floats = (label: Element | undefined) =>
  label !== undefined && getComputedStyle(label).position !== "static";

function put(el: HTMLElement, name: string, value: number, unit = ""): void {
  el.style.setProperty(`--glowyx-dock-${name}`, `${value.toFixed(unit ? 2 : 4)}${unit}`);
}

/** An item whose label shows, and where its middle is now. */
interface Shown extends DockLabel {
  el: HTMLElement;
}

/** An item as it is drawn now. */
function shownAt(el: HTMLElement): Shown {
  const { left, width } = el.getBoundingClientRect();
  return { el, at: left + width / 2, half: halfOf(el) };
}

/** Keeps one or two labels on a page of this width, and apart. The first one stays put if it can. */
function place(first: Shown, second: Shown | undefined, width: number): void {
  const [a, b] = fit(first, second, width);
  put(first.el, "nudge", a, "px");
  if (second) put(second.el, "nudge", b, "px");
}
```

- [ ] **Step 10: The behaviour.** In `Dock`, before `own`:

```tsx
const ref = useRef<HTMLElement>(null);
const bar = useRef<{
  box?: PointerFrame["box"];
  cells: Cell[];
  /** The labels float, and there is one row. */
  lens: boolean;
  /** What the icon at the pointer may gain: .4 at a magnification of 1.4. */
  most: number;
  /** Width of the page without its scrollbar. */
  page: number;
}>({ cells: [], lens: false, most: 0, page: 0 });
// The items, not what was measured of them: a scroll measures again, and the marks stay.
const marked = useRef<{ active?: HTMLElement | undefined; beside?: HTMLElement | undefined }>({});

/** Moves a mark to another item. A label that was put away may show at the next visit. */
const mark = (name: "active" | "beside", to: HTMLElement | undefined) => {
  const from = marked.current[name];
  if (from === to) return;
  marked.current[name] = to;
  from?.removeAttribute(`data-${name}`);
  if (from && !from.matches(":focus-visible")) from.removeAttribute("data-dismissed");
  to?.setAttribute(`data-${name}`, "");
};

usePointerFollow(
  ref,
  ({ x, y, presence, box }) => {
    const root = ref.current;
    if (!root) return;
    const now = bar.current;

    if (now.box !== box) {
      // All reads, before anything is written. Offsets leave transforms out.
      now.box = box;
      const items = itemsOf(root);
      const [first] = items;
      now.lens = floats(labelOf(first)) && items.every((el) => el.offsetTop === first?.offsetTop);
      now.cells = items.map((el) => ({
        el,
        left: el.offsetLeft + root.clientLeft,
        width: el.offsetWidth,
        middle: el.offsetTop + root.clientTop + el.offsetHeight / 2,
        half: halfOf(el),
      }));
      now.page = document.documentElement.clientWidth;
      const room = Math.min(box.left, now.page - box.left - box.width);
      const wanted = within(magnification, 1, 2, 1.4) - 1;
      now.most = now.lens ? Math.max(0, Math.min(wanted, (2 * (room - 8)) / range)) : 0;
    }

    const extra = now.most * presence;
    const shown = new Map<HTMLElement | undefined, Shown>();
    let nearest: HTMLElement | undefined;
    let best = Number.POSITIVE_INFINITY;
    for (const { el, left, width, middle, half } of now.cells) {
      const a = left + push(left - x, extra);
      const b = left + width + push(left + width - x, extra);
      const centre = left + width / 2;
      const far = Math.hypot(centre - x, now.lens ? 0 : middle - y);
      const near = Math.max(0, 1 - far / range);
      put(el, "shift", (a + b) / 2 - centre, "px");
      put(el, "scale", width ? (b - a) / width : 1);
      put(el, "lamp", near * near * presence);
      shown.set(el, { el, at: box.left + (a + b) / 2, half });
      if (far < best) {
        best = far;
        nearest = el;
      }
    }
    put(root, "start", push(-x, extra), "px");
    put(root, "end", push(box.width - x, extra), "px");

    const active = presence > 0.35 ? nearest : undefined;
    // The pointer on one item and focus on another: both labels stay, as WCAG 1.4.13 asks.
    const other = active?.matches(":focus-visible") ? ":hover" : ":focus-visible";
    const beside =
      active && now.lens
        ? now.cells.find(({ el }) => el !== active && el.matches(other))?.el
        : undefined;
    // Placed before it shows: WebKit goes on scrolling to where a label once stood outside the page.
    const first = shown.get(active);
    if (first && now.lens) place(first, shown.get(beside), now.page);
    mark("active", active);
    mark("beside", beside);
  },
  {
    direct: true,
    focus: true,
    // Sliding along a label must not light the item behind it and take the label away.
    answer: ({ target }) => {
      const over = target instanceof Element ? target.closest("[data-dock-label]") : null;
      return over && floats(over) ? "hold" : "follow";
    },
  },
);

const reduced = useReducedMotion();

// Without the hook, `:hover` shows a label before any handler runs, and Chromium and WebKit go on
// scrolling to where it first stood. So each one has its place before anyone comes.
useEffect(() => {
  if (!reduced) return;
  const placeAll = () => {
    const root = ref.current;
    if (!root) return;
    const width = document.documentElement.clientWidth;
    for (const one of itemsOf(root).map(shownAt)) place(one, undefined, width);
  };
  placeAll();
  window.addEventListener("resize", placeAll);
  return () => window.removeEventListener("resize", placeAll);
}, [reduced]);

// WCAG 1.4.13: Escape puts the labels away without moving the pointer or the focus.
useEffect(() => {
  const onKeyDown = (event: KeyboardEvent) => {
    const root = ref.current;
    if (event.key !== "Escape" || !root) return;
    const followed = root.hasAttribute("data-following");
    for (const el of itemsOf(root)) {
      const up = followed
        ? el.matches("[data-active],[data-beside]")
        : el.matches(":hover") || el.matches(":focus-visible");
      if (up) el.setAttribute("data-dismissed", "");
    }
  };
  document.addEventListener("keydown", onKeyDown);
  return () => document.removeEventListener("keydown", onKeyDown);
}, []);

/** The pointer or the focus has reached something in the bar. */
const onReach = ({ target, relatedTarget }: PointerEvent | FocusEvent) => {
  const root = ref.current;
  const item = target instanceof Element ? target.closest<HTMLElement>("[data-dock-item]") : null;
  if (!root || !item) return;
  // From one piece of the item to another is no new visit.
  if (!(relatedTarget instanceof Node && item.contains(relatedTarget)))
    item.removeAttribute("data-dismissed");
  // Under reduced motion the hook isn't there to place the labels.
  if (root.hasAttribute("data-following") || !floats(labelOf(item))) return;
  const second = itemsOf(root).find(
    (el) => el !== item && (el.matches(":hover") || el.matches(":focus-visible")),
  );
  place(shownAt(item), second && shownAt(second), document.documentElement.clientWidth);
};

/** Focus or the pointer has gone from the bar while the other one leads: no frame will say so. */
const onGone = () => {
  const { beside } = marked.current;
  if (beside && !beside.matches(":hover") && !beside.matches(":focus-visible"))
    mark("beside", undefined);
};
```

  `own` takes the four handlers: `onPointerOver: onReach`, `onFocus: onReach`, `onPointerLeave: onGone`, `onBlur: onGone`. `mergeProps` runs the caller's handlers as well.

  Six things that are easy to get wrong:
  - **All reads come before the first write,** and only when `box` is a new object. The cost row counts a layout for each frame that reads after a write.
  - **A label is placed before its mark goes on.** Chromium and WebKit go on scrolling to where a label first stood, even after it has moved inside the page. So the nudge is written while the label is still a dot. Under reduced motion `:hover` shows a label before any handler runs, so there every label gets its place when the dock appears and when the window changes size.
  - **`marked` holds the items, not what was measured of them.** A scroll measures again. If the marks were tied to the old measurement, it would count as a new visit and bring back a label that Escape has put away.
  - **"hold" only over a label that floats.** Where the labels stand under the icons, "hold" would keep the lamp dark for a pointer that comes in over the words.
  - **`onGone` drops a second label that has lost its reason.** When Tab leaves the dock while the mouse rests on it, no frame runs that would notice, and the label would stay.
  - **Each item is asked with `matches(":hover")` and `matches(":focus-visible")` one at a time,** not with one selector for both, so a test can stub them.

  Run again: all pass. Commit: `Let Dock's icons grow under the pointer`.

#### In a browser

- [ ] **Step 11: The scenes,** `e2e/fixture/effects/dock.tsx`:

```tsx
import { Dock, DockItem } from "glowyx-ui";
import type { ReactNode } from "react";

const Icon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="12" r="10" />
  </svg>
);

const item = (label: string) => (
  <DockItem key={label} href={`#${label}`} label={label}>
    <Icon />
  </DockItem>
);

const five = ["Home", "Search", "Projects", "Inbox", "Settings"];

/** Room above for the labels, and a page that scrolls. */
const Page = ({ children }: { children: ReactNode }) => (
  <main style={{ boxSizing: "border-box", height: 3000, paddingTop: 100, textAlign: "center" }}>
    {children}
  </main>
);

export function Few() {
  return (
    <Page>
      <Dock label="Main">
        {five.map((label) =>
          label === "Search" ? (
            <DockItem key={label} href="#Search" label={label} aria-current="page">
              <Icon />
            </DockItem>
          ) : (
            item(label)
          ),
        )}
      </Dock>
    </Page>
  );
}

export function Seven() {
  return (
    <Page>
      <Dock label="Main">{[...five, "People", "Reports"].map(item)}</Dock>
    </Page>
  );
}

/** As the docs place a dock on a page. */
export function Fixed() {
  return (
    <main style={{ height: 3000 }}>
      <Dock
        label="Main"
        style={{
          position: "fixed",
          insetInline: 0,
          bottom: 16,
          marginInline: "auto",
          width: "fit-content",
          maxWidth: "calc(100% - 1rem)",
        }}
      >
        {five.map(item)}
      </Dock>
    </main>
  );
}

/** At the end of a line, 16 px from the side of the page. */
export function End() {
  return (
    <main style={{ paddingTop: 100, paddingInline: 16, textAlign: "end" }}>
      <Dock label="Main">{["Home", "Search", "Notifications and alerts"].map(item)}</Dock>
    </main>
  );
}

export function Below() {
  return (
    <Page>
      <Dock label="Main" side="bottom">
        {five.map(item)}
      </Dock>
    </Page>
  );
}

export function Tools() {
  return (
    <Page>
      <Dock
        label="Tools"
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
        render={<div role="group" />}
      >
        <DockItem label="Draw">
          <Icon />
        </DockItem>
        <DockItem label="Erase" disabled>
          <Icon />
        </DockItem>
        <DockItem label="Undo">
          <Icon />
        </DockItem>
      </Dock>
    </Page>
  );
}
```

- [ ] **Step 12: The spec,** `e2e/effects/dock.spec.ts`. It holds the seven checks of §6.16 and one for each other promise of the section:

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("dock");
testEffectPage("dock", open, { scene: "Few" });

const boxOf = async (piece: Locator) => {
  const box = await piece.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};

const middleOf = async (piece: Locator) => {
  const { x, y, width, height } = await boxOf(piece);
  return { x: x + width / 2, y: y + height / 2 };
};

const items = (root: Locator) => root.locator("[data-dock-item]");
const labels = (root: Locator) => root.locator("[data-dock-label]");

/** The labels that can be read now. A hidden one is there too, shrunk to a dot. */
const showing = (root: Locator) =>
  labels(root).evaluateAll((all) =>
    all.filter((el) => Number(getComputedStyle(el).opacity) > 0.99).map((el) => el.textContent),
  );

const scales = (root: Locator) =>
  root
    .locator("[data-dock-icon]")
    .evaluateAll((all) =>
      all.map((el) => Math.round(new DOMMatrix(getComputedStyle(el).transform).a * 100) / 100),
    );

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Gives an item visible focus. WebKit's Tab leaves links out unless the reader asks for them. */
async function tabTo(page: Page, browserName: string, root: Locator, index: number) {
  const item = items(root).nth(index);
  if (browserName === "webkit") {
    await page.keyboard.press("Shift");
    await item.focus();
  } else for (let i = 0; i <= index; i++) await page.keyboard.press("Tab");
  await expect(item).toBeFocused();
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`what you aim at is what you get, ${dir}`, async ({ page }) => {
    test.slow();
    const root = await open(page, "Few", { dir });
    const bar = await boxOf(root);
    const rest = await items(root).evaluateAll((all) =>
      all.map((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right, label: el.textContent };
      }),
    );
    const y = bar.y + bar.height / 2;
    // A stop every 7 px, in leaps from one to the next: a lens that comes late is found out.
    const stops = Math.floor((bar.width - 20) / 7);
    for (let stop = 0; stop < stops; stop++) {
      const x = bar.x + 10 + 7 * ((stop * 11) % stops);
      await page.mouse.move(x, y);
      await page.waitForTimeout(60);
      const under = await page.evaluate(
        ([left, top]) =>
          document.elementFromPoint(left, top)?.closest("[data-dock-item]")?.textContent,
        [x, y] as const,
      );
      // On the line between two items it may be either.
      const right = rest.filter((el) => el.left - 1 <= x && x <= el.right + 1);
      expect(
        right.map(({ label }) => label),
        `at ${x}`,
      ).toContain(under);
    }
  });
}

test("grown icons stay edge to edge, inside a bar that grows with them", async ({ page }) => {
  const root = await open(page, "Few");
  const { x, y } = await middleOf(items(root).nth(2));
  const before = await boxOf(root);
  await page.mouse.move(x, y);
  await expect.poll(async () => (await scales(root))[2]).toBeGreaterThan(1.37);
  await page.waitForTimeout(400);
  const icons = await root.locator("[data-dock-icon]").evaluateAll((all) =>
    all.map((el) => {
      const { left, right } = el.getBoundingClientRect();
      return { left, right };
    }),
  );
  for (const [i, { left }] of icons.entries())
    if (i > 0) expect(Math.abs(left - (icons[i - 1]?.right ?? 0))).toBeLessThan(0.5);
  const start = await boxOf(root.locator("[data-dock-cap=start]"));
  const end = await boxOf(root.locator("[data-dock-cap=end]"));
  // 8 px of padding and a 1 px border on each side, as at rest.
  expect(Math.abs((icons[0]?.left ?? 0) - start.x - 9)).toBeLessThan(0.5);
  expect(Math.abs(end.x + end.width - (icons[4]?.right ?? 0) - 9)).toBeLessThan(0.5);
  expect(await boxOf(root)).toEqual(before);
});

test("the pointer on one item and focus on another show two labels, and Escape hides both", async ({
  page,
  browserName,
}) => {
  const root = await open(page, "Few");
  await tabTo(page, browserName, root, 2);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  const label = await boxOf(labels(root).nth(2));
  expect(label.y + label.height).toBeLessThan((await boxOf(root)).y);

  const { x, y } = await middleOf(items(root).nth(3));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects", "Inbox"]);
  await page.waitForTimeout(400);
  const [a, b] = [await boxOf(labels(root).nth(2)), await boxOf(labels(root).nth(3))];
  expect(b.x - a.x - a.width).toBeGreaterThan(3);

  await page.keyboard.press("Escape");
  await expect.poll(() => showing(root)).toEqual([]);
  await expect(items(root).nth(2)).toBeFocused();
  // The pointer visits others: the focused label stays away, and theirs come.
  const next = await middleOf(items(root).nth(4));
  await page.mouse.move(next.x, next.y, { steps: 4 });
  await expect.poll(() => showing(root)).toEqual(["Settings"]);
});

test("a second label goes with the focus or the pointer it belongs to", async ({
  page,
  browserName,
}) => {
  const root = await open(page, "Few");
  const { x, y } = await middleOf(items(root).nth(0));
  // Left of the middle: the lens on the last item moves this one to the left.
  await page.mouse.move(x - 14, y);
  await tabTo(page, browserName, root, 4);
  await expect.poll(() => showing(root)).toEqual(["Home", "Settings"]);
  await page.mouse.move(5, 700);
  await expect.poll(() => showing(root)).toEqual(["Settings"]);
});

test("the pointer can go onto a label and along it", async ({ page }) => {
  const root = await open(page, "End");
  const last = items(root).nth(2);
  const { x, y } = await middleOf(last);
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Notifications and alerts"]);
  await page.waitForTimeout(400);
  const label = await boxOf(labels(root).nth(2));
  // It rests in the 6 px between the icon and the label on its way.
  await page.mouse.move(x, label.y + label.height + 3, { steps: 6 });
  await page.waitForTimeout(600);
  expect(await showing(root)).toEqual(["Notifications and alerts"]);
  await page.mouse.move(label.x + 6, label.y + label.height / 2, { steps: 12 });
  await page.waitForTimeout(400);
  expect(await showing(root)).toEqual(["Notifications and alerts"]);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`its longest label stays on the page and never makes it scroll sideways, ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "End");
    expect(await sideways(page)).toBe(0);
    const { x, y } = await middleOf(items(root).nth(2));
    await page.mouse.move(x, y);
    await expect.poll(() => showing(root)).toEqual(["Notifications and alerts"]);
    await page.waitForTimeout(400);
    expect(await sideways(page)).toBe(0);
    const label = await boxOf(labels(root).nth(2));
    expect(Math.abs(label.x + label.width - 1272)).toBeLessThan(1);
  });
}

test("goes back to rest when it is scrolled away from a still pointer", async ({ page }) => {
  const root = await open(page, "Few");
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => scales(root)).toEqual([1, 1, 1, 1, 1]);
  await expect.poll(() => showing(root)).toEqual([]);
});

test("grows with the reader's text size", async ({ page }) => {
  const root = await open(page, "Few");
  await page.addStyleTag({ content: "html{font-size:32px}" });
  expect((await boxOf(items(root).nth(2))).width).toBeGreaterThanOrEqual(88);
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  await page.waitForTimeout(500);
  const label = await boxOf(labels(root).nth(2));
  const icon = await boxOf(root.locator("[data-dock-icon]").nth(2));
  expect(Math.abs(icon.y - label.y - label.height - 6)).toBeLessThan(1);
});

test("only the current page has a line, wherever the pointer is", async ({ page }) => {
  const root = await open(page, "Few");
  const lines = () =>
    root.locator("[data-dock-lamp]").evaluateAll((all) =>
      all.map((el) => {
        const { height, opacity } = getComputedStyle(el);
        return height === "3px" && opacity === "1";
      }),
    );
  expect(await lines()).toEqual([false, true, false, false, false]);
  const { x, y } = await middleOf(items(root).nth(3));
  await page.mouse.move(x, y);
  await expect.poll(async () => (await scales(root))[3]).toBeGreaterThan(1.3);
  expect(await lines()).toEqual([false, true, false, false, false]);
});

test("a disabled button shows its label too", async ({ page }) => {
  const root = await open(page, "Tools");
  await expect(page.getByRole("button", { name: "Erase" })).toBeDisabled();
  const { x, y } = await middleOf(items(root).nth(1));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Erase"]);
});

test("at the top of a page its labels hang below it", async ({ page }) => {
  const root = await open(page, "Below");
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(() => showing(root)).toEqual(["Projects"]);
  await page.waitForTimeout(400);
  const label = await boxOf(labels(root).nth(2));
  const icon = await boxOf(root.locator("[data-dock-icon]").nth(2));
  expect(Math.abs(label.y - icon.y - icon.height - 6)).toBeLessThan(1);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("every label shows, in one row of five or two of seven", async ({ page }) => {
    let root = await open(page, "Fixed");
    expect(await showing(root)).toHaveLength(5);
    expect(await sideways(page)).toBe(0);
    const tops = (of: Locator) =>
      items(of).evaluateAll((all) => [...new Set(all.map((el) => el.getBoundingClientRect().top))]);
    expect(await tops(root)).toHaveLength(1);
    // There is room to grow, but the labels would be in the way.
    const { x, y } = await middleOf(items(root).nth(2));
    await page.mouse.move(x, y);
    await expect(items(root).nth(2)).toHaveAttribute("data-active");
    await page.waitForTimeout(400);
    expect(await scales(root)).toEqual([1, 1, 1, 1, 1]);

    root = await open(page, "Seven");
    expect(await showing(root)).toHaveLength(7);
    expect(await sideways(page)).toBe(0);
    const [first = 0, second = 0, ...more] = await tops(root);
    expect(more).toEqual([]);
    const { height } = await boxOf(items(root).first());
    expect(second - first - height).toBeCloseTo(8, 0);

    for (const box of await items(root).evaluateAll((all) =>
      all.map((el) => {
        const { width, height } = el.getBoundingClientRect();
        return { width, height };
      }),
    )) {
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
});

for (const [how, hydrate, reducedMotion] of [
  ["without script", "never", "no-preference"],
  ["under reduced motion", "now", "reduce"],
] as const) {
  test(`${how} the label and the lamp still show, and nothing grows`, async ({
    page,
    browserName,
  }) => {
    await page.emulateMedia({ reducedMotion });
    const root = await open(page, "Few", { hydrate });
    const lamp = root.locator("[data-dock-lamp]").nth(3);
    const { x, y } = await middleOf(items(root).nth(3));
    await page.mouse.move(x, y);
    await expect.poll(() => showing(root)).toEqual(["Inbox"]);
    await expect(lamp).toHaveCSS("opacity", "1");
    await tabTo(page, browserName, root, 0);
    await expect.poll(() => showing(root)).toEqual(["Home", "Inbox"]);
    expect(await scales(root)).toEqual([1, 1, 1, 1, 1]);
  });
}

test("Escape hides a label under reduced motion too", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Few");
  await items(root).nth(3).hover();
  await expect.poll(() => showing(root)).toEqual(["Inbox"]);
  await page.keyboard.press("Escape");
  await expect.poll(() => showing(root)).toEqual([]);
});

test("prints at rest, with every name", async ({ page }) => {
  const root = await open(page, "Few");
  const { x, y } = await middleOf(items(root).nth(2));
  await page.mouse.move(x, y);
  await expect.poll(async () => (await scales(root))[2]).toBeGreaterThan(1.3);
  await page.emulateMedia({ media: "print" });
  expect(await showing(root)).toHaveLength(5);
  const moved = await root.evaluate((el) =>
    [...el.querySelectorAll("[data-dock-item],[data-dock-icon],[data-dock-cap],[data-dock-label]")]
      .map((piece) => getComputedStyle(piece).transform)
      .filter((transform) => transform !== "none"),
  );
  expect(moved).toEqual([]);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours");

  test("one line for the current page, and an outline for the focus", async ({ page }) => {
    const root = await open(page, "Few");
    const paints = await root.locator("[data-dock-lamp]").evaluateAll((all) => {
      const probe = document.createElement("i");
      probe.style.cssText = "background:Highlight;forced-color-adjust:none";
      document.body.append(probe);
      const highlight = getComputedStyle(probe).backgroundColor;
      return all.map((el) => {
        const { backgroundColor, backgroundImage } = getComputedStyle(el);
        if (backgroundImage !== "none") return "light";
        return backgroundColor === highlight ? "line" : "nothing";
      });
    });
    expect(paints).toEqual(["nothing", "line", "nothing", "nothing", "nothing"]);
    await page.keyboard.press("Tab");
    const icon = root.locator("[data-dock-icon]").first();
    await expect(icon).toHaveCSS("outline-width", "2px");
    await expect(icon).toHaveCSS("outline-style", "solid");
  });
});

test.describe("on a tablet", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1024, height: 768 } });
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Only Chromium plays a screen without hover",
  );

  test("every label shows, and a tap grows nothing", async ({ page }) => {
    const root = await open(page, "Few");
    expect(await showing(root)).toHaveLength(5);
    await items(root).nth(3).tap();
    await page.waitForTimeout(400);
    expect(await scales(root)).toEqual([1, 1, 1, 1, 1]);
    await expect(items(root).nth(3)).not.toHaveAttribute("data-active");
  });
});
```

- [ ] **Step 13: Build and run it** in the three projects. It passes. Then see it fail, row by row:

| Change in the built file | What fails |
|---|---|
| `direct: true` taken out | both "what you aim at…" |
| the shift of each item as `0` | "grown icons stay edge to edge…" and "what you aim at…" |
| the line that sets `-end` on the bar | "grown icons stay edge to edge…": 24 px off |
| `mark("beside", beside)` taken out, or `beside` always `undefined` | "the pointer on one item and focus on another…" |
| the line that sets `data-dismissed` on Escape | "the pointer on one item…" and "Escape hides a label…" |
| `onPointerLeave: onGone` taken out | "a second label goes with the focus or the pointer…" |
| `"hold"` as `"follow"`; or, by itself, `after:-inset-y-3` out of the label's classes | "the pointer can go onto a label and along it" |
| the call of `place` in the frame | "its longest label stays on the page…, no-preference": 27 px too wide |
| the loop in `placeAll` | "its longest label stays on the page…, reduce": 25 px too wide |
| in the hook, the `drop()` on a stale box | "goes back to rest when it is scrolled…" |
| `2.75rem` as `44px` in the label's `transform` | "grows with the reader's text size" |
| the current lamp's `height:3px` as `4px`, or its `opacity:1` taken out | "only the current page has a line…" |
| the label's `transform` at `data-side=bottom` as `0` | "at the top of a page its labels hang below it" |
| `flex-wrap` out of the list's classes; `size-11` of the icon as `size-9`; or `most` without its `now.lens ?` | "every label shows, in one row of five or two of seven" |
| `(min-width:640px)` out of the label's `@media` rule | the same check |
| `(hover:hover)` out of the same rule | "every label shows, and a tap grows nothing" |
| the rule that shows a label on `:hover` and `:focus-visible` without `data-following` | both "the label and the lamp still show…" |
| `screen and` out of the label's `@media` rule, or the transforms out of the print rule | "prints at rest, with every name" |
| `background:Highlight` taken out | "one line for the current page…" |
| `box-border` out of the classes of the two halves or of the label | "an app's reset changes nothing about its pieces" |

  Commit: `Check Dock in three browsers`.

#### The docs

- [ ] **Step 14: The examples.** Both have a margin above, for the labels. `dock-app-navigation.tsx`:

```tsx
import { Dock, DockItem } from "glowyx-ui";
import { FolderOpen, House, Inbox, Search, Settings } from "lucide-react";

export default function DockAppNavigation() {
  return (
    <Dock label="App" className="mt-6">
      <DockItem href="#home" label="Home" aria-current="page">
        <House />
      </DockItem>
      <DockItem href="#search" label="Search">
        <Search />
      </DockItem>
      <DockItem href="#projects" label="Projects">
        <FolderOpen />
      </DockItem>
      <DockItem href="#inbox" label="Inbox">
        <Inbox />
      </DockItem>
      <DockItem href="#settings" label="Settings">
        <Settings />
      </DockItem>
    </Dock>
  );
}
```

  `dock-tools.tsx`. The tools are toggles, so each says whether it is the one in use:

```tsx
"use client";

import { Dock, DockItem } from "glowyx-ui";
import { Eraser, PenLine, Square, Undo2 } from "lucide-react";
import { useState } from "react";

const tools = [
  { name: "Draw", icon: <PenLine /> },
  { name: "Shape", icon: <Square /> },
  { name: "Erase", icon: <Eraser /> },
];

export default function DockTools() {
  const [tool, setTool] = useState("Draw");

  return (
    <Dock
      label="Drawing tools"
      className="mt-6"
      // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
      render={<div role="group" />}
    >
      {tools.map(({ name, icon }) => (
        <DockItem
          key={name}
          label={name}
          aria-pressed={tool === name}
          className="aria-pressed:text-foreground"
          onClick={() => setTool(name)}
        >
          {icon}
        </DockItem>
      ))}
      <DockItem label="Undo" disabled>
        <Undo2 />
      </DockItem>
    </Dock>
  );
}
```

- [ ] **Step 15: Three notes** in `content/effects/dock.ts`, from the edge cases of §6.16. Leave out one that the entry has already:

```ts
notes: [
  {
    id: "placing-it",
    title: "Placing it",
    text: 'To keep it at the bottom of the window, give it `fixed inset-x-0 bottom-4 mx-auto w-fit max-w-[calc(100%-1rem)]`. Without Tailwind, set it in `style`. Leave space at the end of the page, so that it covers nothing. Use `side="bottom"` for a dock at the top.',
  },
  {
    id: "room-around-it",
    title: "Room around it",
    text: "The labels need about 40 pixels above the bar, and an ancestor with `overflow: hidden` cuts them off. Full growth needs 32 pixels on each side. With less, the icons grow less. The bar needs a solid background.",
  },
  {
    id: "how-many-items",
    title: "How many items",
    text: "Three to ten, and five at most on a phone. More than that wrap to a second row, and don't grow. If a page has two docks, give them different names.",
  },
],
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: the labels of the first example are whole above the bar, and in a window of 320 px they stand under the icons. Commit: `Show Dock in the docs`.
- [ ] **Step 16: Finish,** with the commands under "Finishing an effect", also for `dock-lens`. The budget is 5,500 B.

---

### Tasks 21 to 23: what the three share

Border Beam moves with the Web Animations API, Marquee with one CSS animation and a rate, Click Burst with React state and timers. They share no code but the hooks and `lib/` files of Task 1, and no file: each task can be done without the other two.

**Test first.** Each task starts with its scenes and its browser spec. They fail until the last piece is there, so run them again as the pieces come. The unit tests come in groups, each followed by the code that makes it pass.

**Unit tests**
- `testEffectContract` stands at the top of the file, in real time. A `beforeEach` that fakes the timers belongs inside a `describe`: at the top of the file it would hold for the contract too, and its accessibility check would never end.
- Where a test needs fake timers, name what they replace, as shown. `setImmediate` must stay real, because `act` may wait for it.
- Let `npx biome check --write` wrap the long lines.

**Seeing the browser checks fail.** They load the built package. So change one thing in `packages/ui/dist/components/effects/<slug>.js`, run the spec, read the failure, and run `npm run build` again. Take classes out this way, but don't add any: `dist/styles.css` holds none that the source didn't have. Each task has a table of changes, each with the test that must fail.

**The pause button** in the examples is the one of `aurora-hero.tsx`, with its state. Border Beam's stands below what moves. Marquee's stands before the rows, so that it is reached before the links in them.

**Finishing an effect.** The docs entry of each is final since Task 4b. Read it beside what you built, and change it only where it says something the effect doesn't do. The last step of each task runs these from the repository's root:

```
git grep -n "stub: milestone 6" -- "*<slug>*"            finds nothing
npm run build                                            ends with "size ok": the effect is in its budget
npx playwright test <slug> --project effects-chromium --project effects-firefox --project effects-webkit
npx playwright test cost --project effects-chromium -g <slug>      passes, and is no longer skipped
npx playwright test scope --project package              every piece with a class of ours has our mark
npm run registry:check                                   the copied file installs, builds and lints
npm run verify
```

---

### Task 21: Border Beam

Design §6.17, with §4.5 and §4.8. Thirteen lights follow one path round the element's edge, one behind another. The path is measured, and equal time is equal distance.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/border-beam.tsx`; `apps/docs/src/examples/border-beam-recommended-plan.tsx`, `border-beam-button.tsx`
- Create: `packages/ui/src/components/effects/border-beam.test.tsx`; `packages/ui/e2e/effects/border-beam.spec.ts`; `packages/ui/e2e/fixture/effects/border-beam.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/border-beam.ts`

**Interfaces:**
- Consumes: `useAttach`, `useRunning`, `useSpeed`, `pausedValue`, `useReducedMotion`; `within`; `cobalt`, `coral`, `sun`; `recordAnimate`, `triggerResize`, `triggerIntersection`, `setReducedMotion`; `testEffectContract`; `effectPage`, `testEffectPage`, `worstContrast`.
- Produces: `BorderBeam`, `BorderBeamOwnProps`, `BorderBeamProps`.

**What the design leaves to you, and what is easy to get wrong:**
- **The rule for `[data-border-beam-ring]` needs its `box-sizing:border-box`.** The ring has padding, so without it an app's reset changes a computed style, and "an app's reset changes nothing about its pieces" fails.
- **Colours don't go through `pickColors`,** which makes exactly three. `colorAt` takes any number; an empty array means the three glows.
- **`attach` depends on the pace, `length` and `width` only.** The lights' number follows from `length`. With `colors` or `paused` among its dependencies, a change of either would build everything again.
- **Keep the lap's duration in a variable** beside the animations. The recorded animations of the unit tests have no `effect` to read it from.
- **Leave early without `root.animate`:** no `inset`, no observer.
- **`currentTime` leaves out the delay.** Set it to the share of the lap times the new duration, the same for all thirteen.
- **`build()` ends in `settle()`,** also when nothing is paused. `settle` reads `moving` from a ref that an effect writes.

- [ ] **Step 1: The scenes,** `e2e/fixture/effects/border-beam.tsx`:

```tsx
import { BorderBeam, Button } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const card: CSSProperties = {
  position: "relative",
  boxSizing: "border-box",
  border: "1px solid var(--border)",
  borderRadius: 20,
  background: "var(--card)",
};

/** A card as wide as the page lets it be, so that a resize gives the light another way round. */
export function Plan() {
  const [paused, setPaused] = useState(false);
  return (
    <main style={{ padding: 40 }}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <div style={{ ...card, display: "flex", flexDirection: "column", gap: 20, padding: 20 }}>
        <p style={{ margin: 0 }}>Team plan</p>
        <Button onClick={() => document.body.setAttribute("data-chosen", "")}>Choose</Button>
        <BorderBeam paused={paused} />
      </div>
    </main>
  );
}

const shapes: Record<string, CSSProperties> = {
  card: { width: 420, height: 122 },
  tall: { width: 170, height: 240 },
  circle: { width: 104, height: 104, borderRadius: "50%" },
  pill: { width: 100, height: 40, borderRadius: 9999 },
  corners: { width: 240, height: 160, borderRadius: "48px 0 24px 8px" },
  strip: { width: 640, height: 44 },
  clipped: { width: 300, height: 120, overflow: "hidden" },
};
export function Shapes() {
  return (
    <main style={{ display: "flex", flexWrap: "wrap", gap: 40, padding: 40 }}>
      {Object.entries(shapes).map(([name, style]) => (
        <div key={name} data-testid={name} style={{ ...card, ...style }}>
          <BorderBeam />
        </div>
      ))}
    </main>
  );
}

/** The card that the design's contrast table was read from. The words' box stays clear of the lit line. */
export function Lit() {
  return (
    <main style={{ padding: 40 }}>
      <div style={{ ...card, width: 420, height: 122, padding: 8 }}>
        <div data-testid="words" style={{ height: "100%" }} />
        <BorderBeam />
      </div>
    </main>
  );
}

/** A beam that is mounted in a closed panel. */
export function Closed() {
  const [open, setOpen] = useState(false);
  return (
    <main style={{ padding: 40 }}>
      <button type="button" onClick={() => setOpen(!open)}>
        Details
      </button>
      <div style={{ display: open ? "block" : "none" }}>
        <div style={{ ...card, height: 120 }}>
          <BorderBeam />
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: The spec,** `e2e/effects/border-beam.spec.ts`:

```ts
import { expect, type Locator, test } from "@playwright/test";
import { effectPage, testEffectPage, worstContrast } from "./page.js";

const { open } = effectPage("border-beam");
testEffectPage("border-beam", open, { scene: "Plan", continuous: true });

/** The middle of each light, in pixels of the viewport. */
const middles = (root: Locator) =>
  root.locator("[data-border-beam-light]").evaluateAll((lights) =>
    lights.map((light) => {
      const { x, y, width, height } = light.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    }),
  );
const animations = (root: Locator) =>
  root.evaluate((el) =>
    el.getAnimations({ subtree: true }).map((one) => ({
      at: Number(one.currentTime),
      lap: Number(one.effect?.getComputedTiming().duration),
      state: one.playState,
    })),
  );

/** Steps the head of the light through equal parts of a lap: how far each took it, and whether the shape's edge is there. */
const lap = (host: Locator) =>
  host.evaluate((el) => {
    const light = el.querySelector("[data-border-beam-ring] [data-border-beam-light]");
    const animation = light?.getAnimations()[0];
    if (!light || !animation) throw new Error("No light moves");
    animation.pause();
    const duration = Number(animation.effect?.getComputedTiming().duration);
    // Firefox rounds a box to a sixtieth of a pixel, so a step is never much shorter than 2 px.
    const size = el.getBoundingClientRect();
    const parts = Math.min(400, size.width + size.height);
    const at = Array.from({ length: parts + 1 }, (_, i) => {
      animation.currentTime = (i / parts) * duration;
      const { x, y, width, height } = light.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
    const inside = (x: number, y: number) => el.contains(document.elementFromPoint(x, y));
    const steps: number[] = [];
    const off: string[] = [];
    for (let i = 1; i < parts; i++) {
      const [a, b, c] = [at[i - 1], at[i], at[i + 1]];
      if (!a || !b || !c) continue;
      const [dx, dy, ex, ey] = [b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y];
      const far = Math.hypot(dx, dy);
      // Not at a square corner, which a straight step cuts short.
      if (dx * ex + dy * ey < 0.7 * far * Math.hypot(ex, ey)) {
        i++;
        continue;
      }
      steps.push(far);
      // Clockwise, so outside is to the left: 5 px that way there is nothing of the shape, 5 px the other way there is.
      const [ox, oy] = [(dy / far) * 5, (-dx / far) * 5];
      if (inside(b.x + ox, b.y + oy) || !inside(b.x - ox, b.y - oy)) off.push(`${b.x}, ${b.y}`);
    }
    return { pace: Math.max(...steps) / Math.min(...steps), off, measured: steps.length / parts };
  });

for (const shape of ["card", "tall", "circle", "pill", "corners", "strip", "clipped"]) {
  test(`goes round at one pace, on the very edge: ${shape}`, async ({ page }) => {
    await open(page, "Shapes");
    const host = page.getByTestId(shape);
    await host.scrollIntoViewIfNeeded();
    const { pace, off, measured } = await lap(host);
    expect(measured).toBeGreaterThan(0.95);
    expect(off).toEqual([]);
    expect(pace).toBeLessThan(1.05);
  });
}

test("starts where the server drew it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Shapes", { hydrate: "never" });
  const drawn = await middles(page.getByTestId("tall"));
  await open(page, "Shapes");
  const tall = page.getByTestId("tall");
  await expect.poll(async () => (await animations(tall)).length).toBe(13);
  const built = await middles(tall);
  drawn.forEach(({ x, y }, i) => {
    expect(Math.hypot(x - (built[i]?.x ?? 0), y - (built[i]?.y ?? 0))).toBeLessThan(10);
  });
});

test("paused holds the light where it is, and it goes on from there", async ({ page }) => {
  const root = await open(page, "Plan");
  await expect.poll(async () => (await animations(root))[0]?.at ?? 0).toBeGreaterThan(300);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect
    .poll(async () => (await animations(root)).every(({ state }) => state === "paused"))
    .toBe(true);
  await page.waitForTimeout(100);
  const held = await animations(root);
  await page.waitForTimeout(400);
  expect(await animations(root)).toEqual(held);
  const start = Date.now();
  await page.getByRole("button", { name: "Resume motion" }).click();
  await page.waitForTimeout(100);
  const next = await animations(root);
  const passed = Date.now() - start + 100;
  next.forEach(({ at }, i) => {
    expect(at).toBeGreaterThan(held[i]?.at ?? Number.NaN);
    expect(at).toBeLessThan((held[i]?.at ?? 0) + passed);
  });
});

test("lies on its parent's border, takes no room and lets clicks through", async ({ page }) => {
  const root = await open(page, "Plan");
  await expect.poll(async () => (await animations(root)).length).toBe(13);
  const host = root.locator("..");
  expect(await root.boundingBox()).toEqual(await host.boundingBox());
  const height = await host.evaluate((el) => el.getBoundingClientRect().height);
  await root.evaluate((el) => {
    (el as HTMLElement).style.display = "none";
  });
  expect(await host.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
  await root.evaluate((el) => {
    (el as HTMLElement).style.display = "";
  });
  await page.getByRole("button", { name: "Choose" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-chosen", "");
});

test("comes on in a panel that was closed when the page loaded", async ({ page }) => {
  // Chromium and Firefox tell only the window about a ResizeObserver loop.
  await page.addInitScript(() =>
    window.addEventListener("error", ({ message }) => console.error(message)),
  );
  const root = await open(page, "Closed");
  await page.getByRole("button", { name: "Details" }).click();
  await expect
    .poll(async () => (await animations(root)).filter(({ state }) => state === "running").length)
    .toBe(13);
  await page.waitForTimeout(200);
});

for (const dark of [false, true]) {
  test(`muted text stays readable under it in ${dark ? "dark" : "light"} mode`, async ({
    page,
  }) => {
    await expect(await open(page, "Lit", { dark })).toBeVisible();
    // A lap of this card takes 7.5 s.
    const moments = Array.from({ length: 16 }, (_, i) => i / 2);
    const words = page.getByTestId("words");
    expect(
      await worstContrast(page, words, "var(--muted-foreground)", moments),
    ).toBeGreaterThanOrEqual(4.5);
  });
}

test("is gone in forced colours and on paper", async ({ page, browserName }) => {
  const root = await open(page, "Plan");
  await expect(root).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeHidden();
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await expect(root).toBeHidden();
});
```

- [ ] **Step 3: Run it.** `npm run build`, then `npx playwright test border-beam --project effects-chromium`. Every test but "fits a 320px screen" fails, because the stub draws nothing: there is no element with `data-glowyx-border-beam`.
- [ ] **Step 4: The failing unit tests of the light at rest,** `border-beam.test.tsx`. The file starts with what all its tests use:

```tsx
import { act, render } from "@testing-library/react";
import { type CSSProperties, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  type MockAnimation,
  recordAnimate,
  setReducedMotion,
  triggerIntersection,
  triggerResize,
} from "../../../test/observers.js";
import { BorderBeam, type BorderBeamProps } from "./border-beam.js";

testEffectContract({
  slug: "border-beam",
  render: (props) => <BorderBeam {...props} />,
  continuous: true,
  decorative: true,
});

/** What a layout would say about every element. `shown` is whether there is one at all. */
const box = { width: 400, height: 200, shown: true };

/** A host with a beam inside. The beam gets its corners here, because jsdom has no `rounded-[inherit]`. */
function show(props: BorderBeamProps = {}, host: CSSProperties = {}) {
  const card = ({ style, ...rest }: BorderBeamProps) => (
    <div style={host}>
      <BorderBeam style={{ borderRadius: 20, ...style }} {...rest} />
    </div>
  );
  const { container, rerender, unmount } = render(card(props));
  const find = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];
  return {
    host: container.firstElementChild as HTMLElement,
    beam: () => find("[data-glowyx-border-beam]")[0] as HTMLElement,
    ring: () => find("[data-border-beam-ring] [data-border-beam-light]"),
    spill: () => find("[data-border-beam-spill] [data-border-beam-light]"),
    set: (next: BorderBeamProps) => rerender(card(next)),
    unmount,
  };
}

/** The animations that have not been cancelled. */
const live = (made: MockAnimation[]) => made.filter((one) => !one.cancel.mock.calls.length);
/** Whether it moves. A new animation plays by itself, so one that nobody paused does. */
const plays = ({ play, pause }: MockAnimation) =>
  (play.mock.invocationCallOrder.at(-1) ?? 0.5) > (pause.mock.invocationCallOrder.at(-1) ?? 0);
const timing = (one: MockAnimation) => {
  const { duration, delay } = one.options as KeyframeAnimationOptions;
  return { duration: Number(duration), delay: Number(delay) };
};
/** Which part of the lap it is in, from 0 to 1. */
const share = (one: MockAnimation) => (Number(one.currentTime) / timing(one).duration) % 1;
/** Where a light is at each keyframe, in pixels, and when. */
const path = (one: MockAnimation) =>
  (one.keyframes as Keyframe[]).map(({ transform, offset }) => {
    const [x = 0, y = 0] = [...String(transform).matchAll(/-?[\d.]+(?=px)/g)].map(Number);
    return { x, y, offset: Number(offset) };
  });
const css = (el: HTMLElement, name: string) =>
  el.style.getPropertyValue(`--glowyx-border-beam-${name}`);

beforeEach(() => {
  Object.assign(box, { width: 400, height: 200, shown: true });
  const proto = HTMLElement.prototype;
  vi.spyOn(proto, "offsetWidth", "get").mockImplementation(() => box.width);
  vi.spyOn(proto, "offsetHeight", "get").mockImplementation(() => box.height);
  vi.spyOn(proto, "offsetParent", "get").mockImplementation(function (this: HTMLElement) {
    return box.shown ? this.parentElement : null;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});
```

  In a `describe("BorderBeam at rest", …)`:

| Test | Asserts |
|---|---|
| draws ten lights on the border and three on the surface, in the glow colours | the root is a `span`; 10 and 3; the first light's colour mixes 0% of `var(--glow-2, …)` into `var(--glow-1, …)`, the last ring light's 100% of `var(--glow-3, …)` into `var(--glow-2, …)` |
| a length of %s has %s lights and %s | 400 → 26 and 7; 1000 → 32 and 10; 0 → 3 and 3; `NaN` → 10 and 3 |
| a width of %s is %s | `--glowyx-border-beam-width`: 0 → `1px`, 60 → `20px`, `NaN` → `2px`, 3 → `3px` |
| takes any number of colours | the head's colour: `["red"]` → `color-mix(in oklab, red 0%, red)`; `["red", "blue", "lime", "gold"] as const` → `color-mix(in oklab, blue 0%, red)`; `[]` → that of a beam without `colors` |
| rests on the left side, head first, and gets fainter towards its end | `--…-rest` of the first two ring lights is `0px` and `15.6px`, of the last `140px`; `--…-alpha` of the first is `1`, of the last `0.15` |
| lies on its parent, in nobody's way, and is gone in forced colours and on paper | the root has `absolute`, `inset-0`, `pointer-events-none`, `rounded-[inherit]`, `forced-colors:hidden` and `print:hidden` |
| rests, with no error, where there is no animate | without `recordAnimate()`, report it on screen: ten ring lights, and nothing thrown |

- [ ] **Step 5: Run them.** `npx vitest run --project ui border-beam` fails, the contract's tests included: "No element with data-glowyx-border-beam".
- [ ] **Step 6: Write what stands still:** the props, the lights, `colorAt`, the CSS, and `data-paused` from `useSpeed`, `useRunning` and `pausedValue`. Run again: the contract and these tests pass. Commit: `Draw Border Beam's lights at rest`.
- [ ] **Step 7: The failing unit tests of the way round.** Three in code:

```tsx
it.each(["20px", "50%", "9999px", "48px 0px 24px 8px"])(
  "keeps one pace with corners of %s",
  (borderRadius) => {
    const made = recordAnimate();
    show({ style: { borderRadius } });
    const at = path(made[0] as MockAnimation);
    const paces = at.slice(1).flatMap((to, i) => {
      const from = at[i] as (typeof at)[number];
      const far = Math.hypot(to.x - from.x, to.y - from.y);
      // Corners that touch give two keyframes at one place.
      return far > 0.02 ? [far / (to.offset - from.offset)] : [];
    });
    expect(Math.max(...paces) / Math.min(...paces)).toBeLessThan(1.01);
    expect([at[0]?.offset, at.at(-1)?.offset]).toEqual([0, 1]);
    expect(
      Math.hypot((at.at(-1)?.x ?? 0) - (at[0]?.x ?? 9), (at.at(-1)?.y ?? 0) - (at[0]?.y ?? 9)),
    ).toBeLessThan(0.02);
  },
);

it("goes 140 pixels a second, and twice as far at speed 2", () => {
  const made = recordAnimate();
  const { set } = show();
  const lap = 2 * 360 + 2 * 160 + 2 * Math.PI * 19;
  const slow = timing(made[0] as MockAnimation).duration;
  expect(Math.abs(slow / ((lap / 140) * 1000) - 1)).toBeLessThan(0.01);
  set({ speed: 2 });
  expect(timing(live(made)[0] as MockAnimation).duration).toBeCloseTo(slow / 2, 3);
});

it("is as long as length says, up to 40% of the way round, and shrinks with a thin box", () => {
  const made = recordAnimate();
  /** Pixels between the first and the last light of the ring, and the size of a light. */
  const light = (props: BorderBeamProps) => {
    made.length = 0;
    const { beam, unmount } = show(props);
    const ring = made.filter((one) => one.target.closest("[data-border-beam-ring]")).map(timing);
    const { duration = 0, delay = 0 } = ring[0] ?? {};
    const found = [
      (((ring.at(-1)?.delay ?? 0) - delay) / duration) * (duration / 1000) * 140,
      Number.parseFloat(css(beam(), "ring-size")),
      Number.parseFloat(css(beam(), "spill-size")),
    ].map(Math.round);
    unmount();
    return found;
  };
  expect(light({})).toEqual([140, 40, 120]);
  Object.assign(box, { width: 100, height: 40 });
  const lap = 2 * 60 + 2 * Math.PI * 19;
  const [tail = 0, ring, spill] = light({ style: { borderRadius: 9999 } });
  expect(Math.abs(tail - 0.4 * lap)).toBeLessThan(1);
  expect([ring, spill]).toEqual([40, tail]);
  Object.assign(box, { width: 300, height: 16 });
  expect(light({})[1]).toBe(16);
});
```

| Test | Asserts |
|---|---|
| starts in the middle of the top left corner and goes clockwise, along the middle of the line | a 400 × 200 box with 20 px corners: the first keyframe is at `20 - 19 * Math.SQRT1_2` both ways, within .05 px; the smallest y is 1 and the largest x 399; the first keyframe with y = 1 has x under 21 |
| reaches a border of 1px, but not past a host that clips | `it.each`: a host with `border: 1px solid red` → `style.inset` is `-1px`; with `overflowX: "hidden"` or `"clip"` as well → `0px` |
| waits for a host that isn't there yet | `box.shown = false`: no animation. Then `true` and `triggerResize(host)`: 13 |

- [ ] **Step 8: The failing unit tests of stopping and going on.** All start with `const made = recordAnimate()`. "Seen" is `act(() => triggerIntersection(beam(), true))`.

| Test | Asserts |
|---|---|
| moves only once it is seen, all lights in one go | `live(made).filter(plays)` has 0, then 13 when seen, then 0 off screen |
| stays paused through a resize, at the same share of the lap | seen; every `currentTime` at 1.25 laps; `paused`: none plays. `box.width = 300` and `triggerResize(host)`: 26 made, 13 live, none plays, and each `share` is .25 |
| keeps its place when it gets %o | `it.each` with `{ speed: 3 }`, `{ width: 6 }`, `{ length: 160 }`: seen, every light at .7 of its lap; after `set(next)` the live ones are new, all play, and each `share` is .7 |
| only pauses at speed 0, and builds nothing for a new colour | from `speed={2}`, seen, to `speed={0}`, then with `colors={["red"]}` as well: still 13 made, none plays |
| watches the host and not itself, also when render changes its tag | `triggerResize(beam())` makes nothing. With `render={<em />}`: 13 live, each `target` inside the `em`, at the share they had. `triggerResize(host)` makes 13 more |
| is built and never played under reduced motion | `setReducedMotion(true)`, seen: 13 live, and no `play` was called on any |
| cancels everything when it goes, and has one set of lights in StrictMode | 13 live after mounting in `StrictMode`; none after `unmount()` |

- [ ] **Step 9: Run them.** The new ones fail: nothing calls `animate`, so `made` is empty.
- [ ] **Step 10: Write `trace`, `build` and `settle`** as in §6.17, "Behaviour". Run again until all pass. Then see four of them fail for their own reason, one change at a time, and undo each:

| Change | What fails |
|---|---|
| an offset of `i / (points.length - 1)` in place of the distance | "keeps one pace…", all four |
| no `0.4 * lap` in the tail | "is as long as length says…" |
| the progress not saved before `cancel()` | "stays paused through a resize…", "keeps its place…" |
| `observe(root)` in place of the host | "waits for a host…", "watches the host…" |

  Commit: `Move Border Beam round the edge at one pace`.
- [ ] **Step 11: Run the spec** in all three projects, after `npm run build`. It passes. Commit: `Test Border Beam in three engines`.
- [ ] **Step 12: See the browser checks fail:**

| Change in the built file | What fails |
|---|---|
| an offset by number in place of distance | "goes round at one pace, on the very edge: card": 51 where 1.05 is allowed |
| `transform:translate(0,var(--glowyx-border-beam-rest))` out of the CSS | "starts where the server drew it" |
| `.observe(host` as `.observe(root` | "comes on in a panel that was closed…": "ResizeObserver loop completed with undelivered notifications" |
| `0.5 - 0.08` in place of `0.2 - 0.08` for the spill | "muted text stays readable…", both modes: 3.7 and 2.8 |
| `box-sizing:border-box` out of the CSS | "an app's reset changes nothing about its pieces" |
| no `pause()` in `settle` | "paused holds the light where it is…", and `testEffectPage`'s two checks on `paused` and on scrolling |
| `pointer-events-none` out | "lies on its parent's border…": the click lands on the beam |
| `forced-colors:hidden` out | "is gone in forced colours and on paper" |

- [ ] **Step 13: The two examples.** `border-beam-recommended-plan.tsx`:

```tsx
"use client";

import {
  Badge,
  BorderBeam,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "glowyx-ui";
import { useState } from "react";

export default function BorderBeamRecommendedPlan() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <Card className="relative w-full">
        <CardHeader>
          <CardTitle>Team plan</CardTitle>
          <CardDescription>For teams that ship every week.</CardDescription>
          <CardAction>
            <Badge variant="secondary">Recommended</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <span className="font-semibold text-3xl">€24</span> a month for each person
        </CardContent>
        <CardFooter>
          <Button className="w-full">Choose Team</Button>
        </CardFooter>
        <BorderBeam paused={paused} />
      </Card>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
```

  `border-beam-button.tsx`, `BorderBeamButton`: the same state, and in a `div` with `className="flex flex-col items-center gap-6"` this button, with the same pause button after it:

```tsx
<Button variant="outline" className="relative">
  Start a project
  <BorderBeam length={64} paused={paused} />
</Button>
```

  `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px: the line lies on the card's own border, its tail fades from cobalt to sun, and nothing shows outside the corners. Commit: `Show Border Beam in the docs`.
- [ ] **Step 14: Finish,** with the commands under "Finishing an effect". The budget is 3,300 B.

---

### Task 22: Marquee

Design §6.18, with §4.4 and §4.5. The largest of the three. The row has two forms, running and still, and the work is in going from one to the other without a jump.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/marquee.tsx`; `apps/docs/src/examples/marquee-logos.tsx`, `marquee-quotes.tsx`
- Create: `packages/ui/src/components/effects/marquee.test.tsx`; `packages/ui/e2e/effects/marquee.spec.ts`; `packages/ui/e2e/fixture/effects/marquee.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/marquee.ts`

**Interfaces:**
- Consumes: `useAttach`, `useRunning`, `useSpeed`, `pausedValue`, `useFrame`, `useReducedMotion`; `within`; `setAnimations`, `triggerResize`, `triggerIntersection`; `testEffectContract`; `effectPage`, `testEffectPage`.
- Produces: `Marquee`, `MarqueeOwnProps`, `MarqueeProps`.

**What the design leaves to you, and what is easy to get wrong:**
- **One state object** holds what is rendered together:

```ts
interface Row {
  /** `false` on the server and until the first effect. */
  live: boolean;
  /** A row to scroll by hand: before hydration, and while `paused` is set. */
  still: boolean;
  /** Groups on the page, the caller's own included. */
  groups: number;
  rtl: boolean;
  /** Height of the scrollbar, in pixels. */
  bar: number;
  /** The row itself needs a Tab stop: it scrolls and nothing inside takes focus. */
  stop: boolean;
  /** A copy holds something only `inert` can keep out of the Tab order. */
  inert: boolean;
}
```

  It starts as `{ live: false, still: true, groups: 2, rtl: false, bar: 0, stop: false, inert: true }`. Its setter keeps the old object when nothing in it changes, or the `ResizeObserver` renders for ever.
- **`pace` is a ref, and whether it has arrived is state:** 0 or 1 when it rests there, -1 on the way. The frame loop runs while that isn't the goal. The function that says "held" or "not held" sets both states itself, not one inside the updater of the other.
- **The order of the layout effects** is part of the design. First: read `moved`, set `pace` to 0, set the state. Second, when `live` or `still` changed: put the row back, then measure. Then the one for `reverse`, then the one for the rate. A change of `paused` and `reverse` in one render must read the row before the clock is turned.
- **Values that callbacks read** (`rate`, `reverse`, `still`) are written to a ref in a layout effect without dependencies that stands before all of these.
- **The `MutationObserver` reports its own `tabIndex` changes.** So set `inert` only when the answer differs from the last one. Without that, each report renders again.
- **Call `root.scrollTo?.(…)`:** jsdom has none.
- **`onFocus` and `onBlur` are React's,** which bubble as `focusin` and `focusout` do.
- **The item to show** is found by walking up from the target to the group's direct child. Do nothing under reduced motion, where every item is in view.
- **The root's `tabIndex`** is `row.stop ? 0 : -1` when the row is live, still and motion isn't reduced, else `undefined`.
- **The children of the first group have no class of ours,** so nothing else needs a mark but the root, the track and each group.

- [ ] **Step 1: The scenes,** `e2e/fixture/effects/marquee.tsx`. The fixture has no Tailwind, so the row with a border of its own gets it through `style`:

```tsx
import { Marquee, type MarqueeProps } from "glowyx-ui";
import { type ReactNode, useState } from "react";

const names = ["Halden", "Fernmoor", "Quillet", "Ostrava", "Pikework", "Lumenry", "Tarnholt"];
const links = names.map((name) => (
  <a key={name} href={`#${name}`} style={{ padding: 4 }}>
    {name}
  </a>
));
const words = names.map((name) => <span key={name}>{name} ships with us</span>);

function Row({ children, ...props }: MarqueeProps & { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [reverse, setReverse] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <Marquee {...props} paused={paused} reverse={reverse}>
        {children}
      </Marquee>
      <button type="button" onClick={() => setReverse(!reverse)}>
        Turn
      </button>
    </main>
  );
}

export const Links = () => <Row>{links}</Row>;
export const Words = () => <Row>{words}</Row>;
/** The caller's own border and padding must not shift the row. */
export const Bordered = () => <Row style={{ border: "4px solid", paddingInline: 16 }}>{words}</Row>;
/** Buttons, because Safari's Tab key skips links. */
export const Buttons = () => (
  <Row>
    {names.map((name) => (
      <button key={name} type="button">
        {name}
      </button>
    ))}
  </Row>
);
/** One item wider than the window, with something to reach at its far end. */
export const Wide = () => (
  <Row>
    <div style={{ display: "flex", justifyContent: "space-between", width: 700 }}>
      <button type="button">First</button>
      <button type="button">Last</button>
    </div>
  </Row>
);
/** The row starts below the fold, in a parent that would grow with it. */
export const Below = () => (
  <main>
    <button type="button">Start</button>
    <div style={{ height: "150vh" }} />
    <div style={{ display: "grid" }}>
      <Marquee>
        {names.map((name) => (
          <button key={name} type="button">
            {name}
          </button>
        ))}
      </Marquee>
    </div>
  </main>
);
```

- [ ] **Step 2: The spec,** `e2e/effects/marquee.spec.ts`. The row's scrollbar takes room in Chromium only if the browser is started without `--hide-scrollbars`. A page that is taller than its window then has a scrollbar as well, so the scene for `testEffectPage` stays under 640 px high at a width of 320.

```ts
import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

// Playwright hides Chromium's scrollbars. Here the row's own is part of what is tested.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const { open } = effectPage("marquee");
testEffectPage("marquee", open, { scene: "Links", continuous: true });

/** How far the first group is past the place where it rests, in pixels, and the clock at that moment. */
const moved = (root: Locator) =>
  root.evaluate(async (el) => {
    await new Promise(requestAnimationFrame);
    const css = getComputedStyle(el);
    const row = el.getBoundingClientRect();
    const group = (el.querySelector("[data-marquee-group]") as Element).getBoundingClientRect();
    const px = Number.parseFloat;
    const by =
      css.direction === "rtl"
        ? group.right - (row.right - px(css.borderRightWidth) - px(css.paddingRight))
        : row.left + px(css.borderLeftWidth) + px(css.paddingLeft) - group.left;
    return { by, at: Number(document.timeline.currentTime), loop: group.width };
  });
/** Presses a button of the page, and says where the row and what follows it were before and after. */
const press = (page: Page, name: string) =>
  page.getByRole("button", { name }).evaluate(async (button) => {
    const root = document.querySelector("[data-glowyx-marquee]") as HTMLElement;
    const group = root.querySelector("[data-marquee-group]") as Element;
    const now = () => ({
      x: group.getBoundingClientRect().x,
      below: (root.nextElementSibling as Element).getBoundingClientRect().y,
    });
    await new Promise(requestAnimationFrame);
    const before = now();
    (button as HTMLElement).click();
    await Promise.resolve();
    const after = now();
    return { shift: Math.abs(after.x - before.x), drop: after.below - before.below };
  });
const running = (root: Locator) =>
  root.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((one) => one.playState === "running").length,
  );
/** Scrolls to each item of the first group in turn, and names those that don't come fully into view. */
const unreachable = (root: Locator) =>
  root.evaluate((el) => {
    const row = el.getBoundingClientRect();
    return [...(el.querySelector("[data-marquee-group]") as Element).children].flatMap((item) => {
      item.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "instant" });
      const { left, right } = item.getBoundingClientRect();
      return left >= row.left && right <= row.right ? [] : [item.textContent];
    });
  });
/** Whether the focused element is a real item, wholly inside the row and the window, with room for its ring. */
const focused = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const el = document.activeElement as Element;
    const root = el.closest("[data-glowyx-marquee]");
    if (!root) return "outside";
    if (el.closest("[aria-hidden]")) return "in a copy";
    const [row, item] = [root.getBoundingClientRect(), el.getBoundingClientRect()];
    const inside =
      item.left >= row.left + 5 &&
      item.right <= row.right - 5 &&
      item.top >= 0 &&
      item.bottom <= innerHeight;
    return inside ? el.textContent : `cut off: ${el.textContent}`;
  });

test("goes 40 pixels a second", async ({ page }) => {
  const root = await open(page, "Links");
  await page.waitForTimeout(800);
  const from = await moved(root);
  await page.waitForTimeout(1000);
  const to = await moved(root);
  const far = (to.by - from.by + from.loop) % from.loop;
  expect(Math.abs((far / (to.at - from.at)) * 1000 - 40)).toBeLessThan(1);
});

for (const [scene, dir] of [
  ["Words", "ltr"],
  ["Words", "rtl"],
  ["Bordered", "ltr"],
  ["Bordered", "rtl"],
] as const) {
  test(`pauses into a row to scroll by hand, and goes on from there: ${scene}, ${dir}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const root = await open(page, scene, { dir });
    await expect.poll(async () => (await moved(root)).by).toBeGreaterThan(20);
    const stop = await press(page, "Pause motion");
    // WebKit scrolls in whole pixels.
    expect(stop.shift).toBeLessThan(1.5);
    expect(stop.drop).toBe(0);
    expect(await running(root)).toBe(0);
    expect(await unreachable(root)).toEqual([]);

    await page.getByRole("button", { name: "Resume motion" }).focus();
    await page.keyboard.press("Tab");
    await expect(root).toBeFocused();
    await root.evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
    await page.keyboard.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight");
    await expect.poll(() => root.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(10);
    // The key scrolls smoothly: wait until it is done.
    await page.waitForTimeout(500);

    const go = await press(page, "Resume motion");
    expect(go.shift).toBeLessThan(1.5);
    expect(go.drop).toBe(0);
    const from = (await moved(root)).by;
    await expect.poll(async () => (await moved(root)).by).toBeGreaterThan(from + 10);
  });
}

test("has a scrollbar while it is paused, and only then", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Links");
  const bar = () => root.evaluate((el) => (el as HTMLElement).offsetHeight - el.clientHeight);
  expect(await bar()).toBe(0);
  const height = await root.evaluate((el) => el.getBoundingClientRect().height);
  await press(page, "Pause motion");
  await expect(root).toHaveAttribute("data-still", "hand");
  expect(await root.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
  // Firefox draws its bar over the row on some systems, and then it takes no room.
  if (browserName !== "firefox") expect(await bar()).toBe(6);
});

test("can be scrolled by hand without script, and goes on from there with it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Links", { hydrate: "never" });
  expect(await unreachable(root)).toEqual([]);
  await root.evaluate((el) => el.scrollTo({ left: 130, behavior: "instant" }));
  await page.addScriptTag({ url: `${page.url()}.js` });
  await expect(root).not.toHaveAttribute("data-still");
  const { by } = await moved(root);
  expect(by).toBeGreaterThanOrEqual(129);
  expect(by).toBeLessThan(200);
});

test("glides to a stop under the pointer, without a jump, and picks up again", async ({ page }) => {
  const root = await open(page, "Links");
  await page.waitForTimeout(800);
  const path = root.evaluate(async (el) => {
    const group = el.querySelector("[data-marquee-group]") as Element;
    await new Promise((done) => el.addEventListener("pointerenter", done, { once: true }));
    const found = [group.getBoundingClientRect().x];
    for (let after = 0; after < 10; ) {
      await new Promise(requestAnimationFrame);
      found.push(group.getBoundingClientRect().x);
      if (el.hasAttribute("data-paused")) after++;
    }
    return found;
  });
  const box = await root.boundingBox();
  if (!box) throw new Error("The row has no box");
  await page.mouse.move(box.x + 300, box.y + box.height / 2);
  const steps = (await path).slice(1).map((x, i, all) => (i ? (all[i - 1] ?? 0) : x) - x);
  const loop = (await moved(root)).loop;
  // The end of a loop starts the group again on the right.
  const forward = steps.map((step) => (step < -loop / 2 ? step + loop : step));
  expect(Math.min(...forward)).toBeGreaterThan(-0.1);
  const far = forward.reduce((sum, step) => sum + step, 0);
  expect(far).toBeGreaterThan(3);
  expect(far).toBeLessThan(25);
  await page.mouse.move(0, 0);
  await expect.poll(() => running(root)).toBe(1);
});

test("turns on the spot", async ({ page }) => {
  const root = await open(page, "Words");
  await expect.poll(async () => (await moved(root)).by).toBeGreaterThan(30);
  expect((await press(page, "Turn")).shift).toBeLessThan(1.5);
  const from = (await moved(root)).by;
  await expect.poll(async () => (await moved(root)).by).toBeLessThan(from - 10);
});

test("brings each item that Tab reaches into view, and stands still for it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Buttons");
  await page.getByRole("button", { name: "Pause motion" }).focus();
  for (const name of [
    "Halden",
    "Fernmoor",
    "Quillet",
    "Ostrava",
    "Pikework",
    "Lumenry",
    "Tarnholt",
  ]) {
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBe(name);
    expect(await running(root)).toBe(0);
    // The browser itself has not pushed the row aside.
    expect(await root.evaluate((el) => el.scrollLeft)).toBe(0);
  }
  await page.keyboard.press("Tab");
  expect(await focused(page)).toBe("outside");
  await expect.poll(() => running(root)).toBe(1);
  // Backwards, and while it is paused, it is the same.
  await press(page, "Pause motion");
  for (const name of ["Tarnholt", "Lumenry", "Pikework"]) {
    await page.keyboard.press("Shift+Tab");
    expect(await focused(page)).toBe(name);
  }
});

test("brings what has the focus into view in an item wider than the row", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Wide");
  await page.getByRole("button", { name: "Pause motion" }).focus();
  for (const name of ["First", "Last"]) {
    await page.keyboard.press("Tab");
    expect(await focused(page)).toBe(name);
  }
});

test("comes into view when Tab reaches it below the fold, and is no wider than its parent", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const root = await open(page, "Below");
  await page.getByRole("button", { name: "Start" }).focus();
  await page.keyboard.press("Tab");
  expect(await focused(page)).toBe("Halden");
  const wide = (el: Element) => el.getBoundingClientRect().width;
  expect(await root.evaluate(wide)).toBe(await root.locator("..").evaluate(wide));
  expect(await root.locator("[data-marquee-group]").count()).toBeLessThan(5);
});

test("follows a link in a repeat, and leaves the focus on the real one", async ({ page }) => {
  const root = await open(page, "Links");
  const box = await root.boundingBox();
  if (!box) throw new Error("The row has no box");
  await page.mouse.move(box.x + 300, box.y + box.height / 2);
  await expect(root).toHaveAttribute("data-paused", "");
  const link = root.locator("[data-marquee-copy] a").first();
  await expect(link).toBeInViewport({ ratio: 1 });
  await link.click();
  await expect(page).toHaveURL(/#Halden$/);
  expect(await page.evaluate(() => document.activeElement?.closest("[aria-hidden]") ?? null)).toBe(
    null,
  );
  // Focus from a mouse doesn't hold the row.
  await page.mouse.move(0, 0);
  await expect.poll(() => running(root)).toBe(1);
});

test("gives each item once when everything is selected", async ({ page }) => {
  await open(page, "Links");
  await page.keyboard.press("ControlOrMeta+A");
  const text = await page.evaluate(() => String(getSelection()));
  expect(text.match(/Halden|Tarnholt/g)).toEqual(["Halden", "Tarnholt"]);
});

test("shows every item once under reduced motion, at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const hydrate of ["never", "now"] as const) {
    const root = await open(page, "Words", { hydrate });
    const found = await root.evaluate((el) => {
      const [group, ...copies] = el.querySelectorAll<HTMLElement>("[data-marquee-group]");
      return {
        wide: (group?.offsetWidth ?? 0) - (el as HTMLElement).offsetWidth,
        copies: copies.filter((copy) => copy.checkVisibility()).length,
        out: [...(group?.children ?? [])].filter((item) => {
          const { left, right } = item.getBoundingClientRect();
          return left < 0 || right > 320;
        }).length,
      };
    });
    expect(found).toEqual({ wide: 0, copies: 0, out: 0 });
  }
});

test("fades its ends only while nobody has to read them", async ({ page, browserName }) => {
  const root = await open(page, "Buttons");
  const fades = () => root.evaluate((el) => getComputedStyle(el).maskImage !== "none");
  expect(await fades()).toBe(true);
  await page.getByRole("button", { name: "Pause motion" }).focus();
  await page.keyboard.press("Tab");
  expect(await fades()).toBe(false);
  await page.keyboard.press("Shift+Tab");
  expect(await fades()).toBe(true);
  if (browserName !== "webkit") {
    await page.emulateMedia({ forcedColors: "active" });
    expect(await fades()).toBe(false);
    await page.emulateMedia({ forcedColors: "none" });
  }
  await press(page, "Pause motion");
  await expect.poll(fades).toBe(false);
});
```

- [ ] **Step 3: Run it.** `npm run build`, then `npx playwright test marquee --project effects-chromium`. Every test but "fits a 320px screen" fails: the stub draws nothing.
- [ ] **Step 4: The failing unit tests of the row,** `marquee.test.tsx`. The file starts with:

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createElement, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations, triggerIntersection, triggerResize } from "../../../test/observers.js";
import { Marquee, type MarqueeProps } from "./marquee.js";

const links = (
  <>
    <a href="#one">One</a>
    <a href="#two">Two</a>
  </>
);

testEffectContract({
  slug: "marquee",
  render: (props) => <Marquee {...props}>{links}</Marquee>,
  continuous: true,
});

/** What a layout would say: the row is `C` px wide and one group `W`, and the first has moved `left` px. */
const size = { C: 1000, W: 300, left: 0, scrollWidth: 1200 };
/** The CSS animation, as `getAnimations()` finds it. */
const track = { animationName: "glowyx-marquee-scroll", currentTime: 0, playbackRate: 1 };

describe("Marquee", () => {
  beforeEach(() => {
    Object.assign(size, { C: 1000, W: 300, left: 0, scrollWidth: 1200 });
    Object.assign(track, { currentTime: 0, playbackRate: 1 });
    setAnimations([track as Partial<CSSAnimation>]);
    // Not setImmediate, which act() needs.
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "performance",
      ],
    });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => size.C);
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(() => size.scrollWidth);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return this.hasAttribute("data-marquee-group")
        ? new DOMRect(size.left, 0, size.W, 20)
        : new DOMRect(0, 0, size.C, 20);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function show(props: MarqueeProps = {}, children: ReactNode = links) {
    const row = (next: MarqueeProps, inside: ReactNode) => (
      <Marquee data-testid="row" {...next}>
        {inside}
      </Marquee>
    );
    const { rerender, unmount } = render(row(props, children));
    const root = () => screen.getByTestId("row");
    const groups = () => [...root().querySelectorAll<HTMLElement>("[data-marquee-group]")];
    return {
      root,
      groups,
      copies: () => groups().slice(1),
      first: () => groups()[0] as HTMLElement,
      link: (i: number) => (groups()[0] as HTMLElement).querySelectorAll("a")[i] as HTMLElement,
      see: (on = true) => act(() => triggerIntersection(root(), on)),
      set: (next: MarqueeProps, inside = children) => rerender(row(next, inside)),
      unmount,
    };
  }
  /** Lets `ms` pass, a frame at a time. */
  const pass = (ms: number) =>
    act(() => {
      for (let at = 0; at < ms; at += 16) vi.advanceTimersByTime(16);
    });
  /** Lets the MutationObserver report. */
  const settle = () => act(async () => {});
  const variable = (el: HTMLElement, name: string) =>
    el.style.getPropertyValue(`--glowyx-marquee-${name}`);
  /** Decides what `:focus-visible` says about an element: jsdom matches it for all that script focuses. */
  function focusVisible(el: HTMLElement, visible: boolean) {
    vi.spyOn(el, "matches").mockImplementation((selector) =>
      selector === ":focus-visible" ? visible : Element.prototype.matches.call(el, selector),
    );
  }
```

  All further tests are inside this `describe`.

| Test | Asserts |
|---|---|
| is a row to scroll by hand in the server's HTML, with one repeat that is out of reach | `renderToString` into a `div`. Look the root up by its attribute: React puts the `<style>` first. Two groups; `data-still=""`; `overflow-x-auto`; `--…-shift` is `-50%`; the second group has `aria-hidden="true"` and `inert` |
| covers any width, and moves by one group exactly | `C` 1000, `W` 300: 5 groups and `-20%`. `W` 600 and `triggerResize(root())`: 3. `W` 1 and `triggerResize` of the first group: 100 and `-1%` |
| changes nothing while it has no width | `W` 0 and a resize: still 5 and `-20%` |
| moves to the right in a right-to-left page | `style={{ direction: "rtl" }}`: `20%` |
| holds gap and fade in their range: %s | -1 → `0px`, `0px`; 2000 → `1000px`, `1000px`; `NaN` and `undefined` → `48px`, `64px` |
| shows every item once, wrapped, under reduced motion | the first group has `motion-reduce:flex-wrap` and `motion-reduce:w-full`, each copy `motion-reduce:hidden` and `select-none`, the root `motion-reduce:overflow-visible`; in the CSS the animation is inside `@media (prefers-reduced-motion: no-preference)` |

- [ ] **Step 5: Run them.** `npx vitest run --project ui marquee` fails: "No element with data-glowyx-marquee", and `getByTestId` finds no row.
- [ ] **Step 6: Write the row:** the props, the CSS, the classes, the state, `measureRow`, the number of groups, `data-paused` from the three hooks, and the first two layout effects, with `moved` taken as 0 for now. Run again: the contract and these tests pass. Commit: `Draw Marquee's row, and as many repeats as cover it`.
- [ ] **Step 7: The failing unit tests of the repeats:**

```tsx
it("are nothing to assistive tech and Tab, and work with a mouse", async () => {
  const onClick = vi.fn();
  const item = (
    <button type="button" onClick={onClick}>
      One
    </button>
  );
  const { copies, set } = show({}, item);
  expect(screen.getAllByRole("button")).toHaveLength(1);
  await settle();
  for (const copy of copies()) {
    expect(copy).toHaveAttribute("aria-hidden", "true");
    expect(copy).not.toHaveAttribute("inert");
  }
  fireEvent.click(copies()[1]?.querySelector("button") as HTMLElement);
  expect(onClick).toHaveBeenCalledTimes(1);
  set(
    {},
    <>
      {item}
      <button type="button">New</button>
    </>,
  );
  await settle();
  const reachable = copies().flatMap((copy) =>
    [...copy.querySelectorAll<HTMLElement>("*")].filter((el) => el.tabIndex >= 0),
  );
  expect(reachable).toEqual([]);
});
```

| Test | Asserts |
|---|---|
| stay inert with %s in them, which tabIndex can't silence | `it.each` with an `iframe`, a `video` with `controls`, a `p` with `contentEditable` and `createElement("x-map")`: after `settle()` every copy has `inert`. With links in their place none has. `console.error` was never called, which is where React would complain about `inert` |
| hand focus on to the same link in the first group | `focus()` on the second link of the second copy: `link(1)` has the focus |
| stay out of Tab in StrictMode, and in another element from render | in `StrictMode`, rerender with `render={<section />}`, `settle()`: there are links in the copies, and none has a `tabIndex` of 0 or more |

- [ ] **Step 8: Run them.** They fail: the copies keep `inert` whatever they hold, and the focus stays in the copy. Write the observers in one `useAttach`, and the hand-over in `onFocus`. Run again: they pass. Commit: `Keep Marquee's repeats out of Tab, and alive for the mouse`.
- [ ] **Step 9: The failing unit tests of the pace.** One group is 300 px and a loop 60 s, so 40 px a second is a rate of 8. `rate()` is `Number(track.playbackRate.toFixed(4))`.

```tsx
it("glides to a stop under a mouse, and picks up again; touch does nothing", () => {
  const { root, see } = show();
  see();
  pass(800);
  fireEvent.pointerEnter(root(), { pointerType: "touch" });
  pass(600);
  expect(root()).not.toHaveAttribute("data-paused");
  fireEvent.pointerEnter(root(), { pointerType: "mouse" });
  pass(200);
  expect(root()).not.toHaveAttribute("data-paused");
  expect(rate()).toBeLessThan(8);
  pass(400);
  expect(root()).toHaveAttribute("data-paused", "");
  expect(track.playbackRate).toBeGreaterThan(0);
  expect(vi.getTimerCount()).toBe(0);
  fireEvent.pointerLeave(root(), { pointerType: "mouse" });
  expect(root()).not.toHaveAttribute("data-paused");
  pass(800);
  expect(rate()).toBe(8);
});
```

| Test | Asserts |
|---|---|
| glides up to 40 pixels a second, whatever the row holds | seen; after 100 ms between 0 and 4; after 700 ms more 8; `W` 600 and a resize of the first group: 4 |
| takes a new speed without moving | at full pace, `track.currentTime = 12_345`, then `speed={2}`: a rate of 16, and the time is still 12,345 |
| turns round half-way from the pace it has | 200 ms into the glide `pointerleave`: after 64 ms the rate is above what it was, after 600 ms more 8 |
| runs backwards with reverse, and turns on the spot | `--…-direction` is `normal`; `track.currentTime` at 3.25 loops; with `reverse` it is `reverse`, and the time is at 3.75 loops |

- [ ] **Step 10: Run them.** They fail: `playbackRate` stays at 1, and nothing sets `data-paused`. Write the rate, the frame loop, the pointer's part of "held" and the effect for `reverse`. Run again: they pass. Commit: `Give Marquee its pace, and let it glide to a stop`.
- [ ] **Step 11: The failing unit tests of the keyboard.** `focusVisible(link, visible)` decides whether the ring shows.

```tsx
it("takes the focus back from a repeat after a key press, and stands still", async () => {
  const { copies, link, root, see } = show();
  see();
  pass(800);
  await settle();
  const twin = copies()[1]?.querySelectorAll("a")[1] as HTMLElement;
  focusVisible(twin, true);
  focusVisible(link(1), true);
  act(() => twin.focus());
  expect(link(1)).toHaveFocus();
  expect(root()).toHaveAttribute("data-paused", "");
});
```

| Test | Asserts |
|---|---|
| stops at once for visible focus, and goes on when it leaves | at full pace, focus on `link(0)`: `data-paused=""` with no time passed; after `blur()` it is gone |
| goes on after a click on another link, whose focus shows no ring | `link(0)` visible, `link(1)` not: focus the first, then the second: no `data-paused` |
| goes on when the focused item is taken away | focus on `link(1)`, visible: `data-paused=""`; rerender with the first link alone, `settle()`: no `data-paused` |
| draws its own ring at full strength | the root has `focus-visible:outline-3` and `focus-visible:outline-ring` |

- [ ] **Step 12: Run them.** The one in code fails at its last line, and the first and the third of the table fail too: focus doesn't stop the row. The second passes for the wrong reason, because nothing holds yet, and the last because step 6 brought the classes. Write the rest of `onFocus`, `onBlur`, the look at the active element, and the way to bring an item into view. Run again: all pass. jsdom has no layout, so the spec proves the last piece. Commit: `Stop Marquee for the keyboard, and show what has the focus`.
- [ ] **Step 13: The failing unit tests of the paused row:**

```tsx
it("stays where it stopped, and goes on from where it was scrolled", () => {
  const scrollTo = vi.fn();
  Object.defineProperty(Element.prototype, "scrollTo", { value: scrollTo, configurable: true });
  const { set } = show();
  size.left = -120;
  set({ paused: true });
  expect(scrollTo.mock.calls.at(-1)).toEqual([{ left: 120, behavior: "instant" }]);
  size.left = -210;
  set({});
  expect(track.currentTime / 60_000).toBeCloseTo(0.7, 4);
  set({ reverse: true });
  set({ reverse: true, paused: true });
  set({ reverse: true });
  expect(track.currentTime / 60_000).toBeCloseTo(0.3, 4);
  Reflect.deleteProperty(Element.prototype, "scrollTo");
});
```

| Test | Asserts |
|---|---|
| is a row to scroll by hand: %o | `it.each` with `{ paused: true }` and `{ speed: 0 }`: `data-still="hand"`, `data-paused="asked"`, `overflow-x-auto`, 4 groups. Without them: no `data-still`, `overflow-x-clip`, 5 groups |
| waits for the pointer to leave when it is resumed under it | `paused`, `pointerenter` with a mouse, then not paused: 800 ms later `data-paused=""`. After `pointerleave` and 800 ms the rate is 8 |
| keeps the repeats somebody has scrolled to, in a resize | `paused`: 4 groups. `scrollLeft` stubbed as 700 and a resize: 6 |
| is a Tab stop only when it scrolls and nothing in it takes focus | `paused` with a `p`: `tabindex` 0. With links and a resize: -1. Not paused: none |
| is still an empty strip without children | `W` 0, `paused`, no children: `data-still="hand"`, an empty first group, nothing thrown |

- [ ] **Step 14: Run them.** The one in code fails, because `scrollTo` is never called. So do "keeps the repeats…", with 4 groups, and "is a Tab stop only when…", with no `tabindex`. The other three pass at once: steps 6 and 10 brought what they check, and they keep it so. Write the way from one form to the other, `bar`, the scroll position in a resize, and the Tab stop. Run again: the whole file passes. Then see four of its tests fail, one change at a time, and undo each:

| Change | What fails |
|---|---|
| `pace` itself in place of `Math.max(pace, 0.001)` | "glides to a stop under a mouse…" |
| focus that is only ever set to `true` | "goes on after a click on another link…" |
| no look at the active element in the `MutationObserver` | "goes on when the focused item is taken away" |
| `moved` in place of the scroll position in a resize | "keeps the repeats somebody has scrolled to…" |

  Commit: `Turn a paused Marquee into a row to scroll by hand`.
- [ ] **Step 15: Run the spec** in all three projects, after `npm run build`. It passes. Commit: `Test Marquee in three engines`.
- [ ] **Step 16: See the browser checks fail:**

| Change in the built file | What fails |
|---|---|
| the call that puts the row back at `moved` out | "pauses into a row to scroll by hand…", all four |
| `start` as `box.left` alone | the same test for "Bordered, ltr" |
| no minus in the `scrollTo` for right-to-left | the same test for both `rtl` |
| `pb-3` in place of the bottom padding | "has a scrollbar while it is paused, and only then": the row grows by 6 px |
| no lower limit of 0.001 | "glides to a stop under the pointer, without a jump…" in Chromium |
| the clock not turned with `reverse` | "turns on the spot" |
| the call that brings the item into view out | "brings each item that Tab reaches into view…": "cut off: Ostrava" |
| `overflow-x-clip` as `overflow-x-auto` | the same test, at `scrollLeft` |
| the item brought into view even when it is wider than the row | "brings what has the focus into view in an item wider than the row": "cut off: First" |
| `contain-inline-size` out | "comes into view when Tab reaches it below the fold…": the row is thousands of pixels wide |
| `inert` on every copy | "follows a link in a repeat…": the click never lands |
| no hand-over of the focus | the same test, at `[aria-hidden]` |
| focus from a mouse holds the row | the same test, at its last line |
| `select-none` out | "gives each item once when everything is selected" |
| `box-border` out of the groups | "shows every item once under reduced motion…": 48 px too wide |
| `:not(:has(:focus-visible))` out of the CSS | "fades its ends only while nobody has to read them" |
| `44` in place of `40` for the pace | "goes 40 pixels a second" |

- [ ] **Step 17: The two examples.** `marquee-logos.tsx` is in §6.18, whole. `marquee-quotes.tsx`:

```tsx
"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Marquee,
} from "glowyx-ui";
import { useState } from "react";

const first = [
  { name: "Ana Silva", role: "Designer", text: "The handover took ten minutes, not two days." },
  { name: "Ben Okafor", role: "Engineer", text: "One place to look, and it is up to date." },
  { name: "Chloé Martin", role: "Founder", text: "We stopped asking each other for the file." },
];
const second = [
  { name: "Dev Patel", role: "Support", text: "I can answer while I am still on the call." },
  { name: "Elin Berg", role: "Product", text: "The plan and the work finally agree." },
  { name: "Femi Ade", role: "Finance", text: "Month end is a morning now." },
];

const cards = (people: typeof first) =>
  people.map(({ name, role, text }) => (
    <Card key={name} className="w-72">
      <CardHeader>
        <CardTitle>{name}</CardTitle>
        <CardDescription>{role}</CardDescription>
      </CardHeader>
      <CardContent>{text}</CardContent>
    </Card>
  ));

export default function MarqueeQuotes() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
      <Marquee role="group" aria-label="What people say, first row" gap={24} paused={paused}>
        {cards(first)}
      </Marquee>
      <Marquee
        role="group"
        aria-label="What people say, second row"
        gap={24}
        speed={0.75}
        reverse
        paused={paused}
      >
        {cards(second)}
      </Marquee>
    </div>
  );
}
```

  `cards` is a function, not a component, so that each card is a direct child of the row and `gap` goes between them. The people and their words are made up. `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode, at 320 and 1440 px, running, paused and with reduced motion: no jump on pausing or resuming, a thin scrollbar while paused, and every quote once when nothing moves. Commit: `Show Marquee in the docs`.
- [ ] **Step 18: Finish,** with the commands under "Finishing an effect". The budget is 4,200 B.

---

### Task 23: Click Burst

Design §6.19, with §4.8 and §4.14. Nothing runs until there is a click, and nothing is left 0.75 s after it.

**Files:**
- Modify (stubs from Task 4): `packages/ui/src/components/effects/click-burst.tsx`; `apps/docs/src/examples/click-burst-like.tsx`, `click-burst-save-button.tsx`
- Create: `packages/ui/src/components/effects/click-burst.test.tsx`; `packages/ui/e2e/effects/click-burst.spec.ts`; `packages/ui/e2e/fixture/effects/click-burst.tsx`
- Modify only if a sentence turns out wrong: `apps/docs/src/content/effects/click-burst.ts`

**Interfaces:**
- Consumes: `useReducedMotion`; `within`; `cobalt`, `coral`, `sun`; `setReducedMotion`; `testEffectContract`, `expectNoA11yViolations`; `effectPage`, `testEffectPage`.
- Produces: `ClickBurst`, `ClickBurstOwnProps`, `ClickBurstProps`.

**What the design leaves to you, and what is easy to get wrong:**
- **Count the bursts that are alive by their timers,** a `Set` in a ref. The state is that of the last render, and several clicks can come before the next one.
- **Ask `target instanceof Element`** before `closest` and `matches`.
- **`event.timeStamp` is the browser's clock,** and so is the 60 ms. Don't mix it with `Date.now()`.
- **The first burst must not be held back:** the time of the last one starts at minus infinity, not at 0.
- **The clean-up clears the timers, the set and the bursts,** or StrictMode's second run finds bursts that nobody will take away.
- **Colours don't go through `pickColors`:** any number of them is right. An empty array means the three glows.
- **The inner box of an ancestor** starts at its rectangle plus `clientLeft` and `clientTop`, and is `clientWidth` × `clientHeight`: a scrollbar and a border are outside it.
- **The layer's place is counted from the root at the click.** If the same click gives the button a narrower or wider label, the root moves, and the burst with it. The scenes give their button one width, so that they test the burst alone.
- **The layer has `glowyx` first.** The beads have no class.

- [ ] **Step 1: The scenes,** `e2e/fixture/effects/click-burst.tsx`:

```tsx
import { Button, ClickBurst, Toggle } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

/** One width, so that a new label moves neither the button nor the burst. */
function Counting() {
  const [count, setCount] = useState(0);
  return (
    <ClickBurst>
      <Button variant="outline" style={{ width: 120 }} onClick={() => setCount(count + 1)}>
        Saved {count}
      </Button>
    </ClickBurst>
  );
}

export const Save = () => (
  <main style={{ padding: 120 }}>
    <Counting />
  </main>
);

const corner: CSSProperties = { position: "absolute", right: 0, bottom: 0 };
/** One button in the corner of a page that just fits its window, and one in the corner of a panel that just fits its content. */
export const Corners = () => (
  <main style={{ position: "relative", height: "100vh" }}>
    <div
      data-testid="panel"
      style={{ position: "relative", width: 300, height: 150, overflow: "auto" }}
    >
      <div style={corner}>
        <Counting />
      </div>
    </div>
    <div style={corner} data-testid="page">
      <Counting />
    </div>
  </main>
);

export const Label = () => (
  <main style={{ padding: 120 }}>
    <ClickBurst>
      <label>
        <input type="checkbox" /> Send me news
      </label>
    </ClickBurst>
  </main>
);

export function Like() {
  const [liked, setLiked] = useState(false);
  return (
    <main style={{ padding: 120 }}>
      <ClickBurst enabled={!liked}>
        <Toggle aria-label="Like" pressed={liked} onPressedChange={setLiked}>
          <svg aria-hidden="true" width="16" height="16" />
        </Toggle>
      </ClickBurst>
    </main>
  );
}
```

- [ ] **Step 2: The spec,** `e2e/effects/click-burst.spec.ts`:

```ts
import { expect, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("click-burst");
testEffectPage("click-burst", open, { scene: "Save" });

const layers = (page: Page) => page.locator("[data-click-burst-layer]");

for (const place of ["page", "panel"]) {
  test(`gives a ${place} no scrollbar when the button is in its corner`, async ({ page }) => {
    await open(page, "Corners");
    const found = await page.getByTestId(place).evaluate(async (el, whole) => {
      const scroller = whole ? document.documentElement : el;
      const read = () => `${scroller.scrollWidth} × ${scroller.scrollHeight}`;
      const buttons = el.querySelectorAll("button");
      const button = buttons[buttons.length - 1] as HTMLElement;
      const { right, bottom } = button.getBoundingClientRect();
      const before = read();
      button.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          detail: 1,
          clientX: right - 2,
          clientY: bottom - 2,
        }),
      );
      const during = new Set<string>();
      let beads = 0;
      const start = performance.now();
      while (performance.now() - start < 1000) {
        await new Promise(requestAnimationFrame);
        during.add(read());
        beads = Math.max(beads, document.querySelectorAll("[data-click-burst-bead]").length);
      }
      return { grew: [...during].filter((size) => size !== before), beads };
    }, place === "page");
    expect(found).toEqual({ grew: [], beads: 18 });
    await expect(layers(page)).toHaveCount(0);
  });
}

test("lets 40 fast clicks through, shows six bursts at most, and leaves nothing", async ({
  page,
}) => {
  await open(page, "Save");
  const box = await page.getByRole("button").boundingBox();
  if (!box) throw new Error("The button has no box");
  const most = page.evaluate(async () => {
    let most = 0;
    const start = performance.now();
    while (performance.now() - start < 2500) {
      await new Promise(requestAnimationFrame);
      most = Math.max(most, document.querySelectorAll("[data-click-burst-layer]").length);
    }
    return most;
  });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 40; i++) {
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(20);
  }
  await expect(page.getByRole("button")).toHaveText("Saved 40");
  const seen = await most;
  expect(seen).toBeGreaterThan(1);
  expect(seen).toBeLessThanOrEqual(6);
  await page.waitForTimeout(900);
  await expect(layers(page)).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("starts where the pointer is, or in the middle of the button for a key", async ({ page }) => {
  await open(page, "Save");
  const button = page.getByRole("button");
  const box = await button.boundingBox();
  if (!box) throw new Error("The button has no box");
  /** How far the beads start from a point of the window, in pixels. */
  const off = async (px: number, py: number) => {
    const [x = 0, y = 0] = await layers(page).evaluate((el) => {
      const { x, y } = el.getBoundingClientRect();
      const css = (name: string) =>
        Number.parseFloat(getComputedStyle(el).getPropertyValue(`--glowyx-click-burst-${name}`));
      return [x + css("x"), y + css("y")];
    });
    return Math.hypot(x - px, y - py);
  };
  await page.mouse.click(box.x + 9, box.y + 7);
  expect(await off(box.x + 9, box.y + 7)).toBeLessThan(1);
  await expect(layers(page)).toHaveCount(0);
  for (const key of ["Enter", "Space"]) {
    await button.press(key);
    expect(await off(box.x + box.width / 2, box.y + box.height / 2)).toBeLessThan(1);
    await expect(layers(page)).toHaveCount(0);
  }
  expect(await button.boundingBox()).toEqual(box);
});

test("answers a click on a label once, and a like but not an unlike", async ({ page }) => {
  await open(page, "Label");
  await page.getByText("Send me news").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(layers(page)).toHaveCount(1);
  await open(page, "Like");
  const like = page.getByRole("button", { name: "Like" });
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(layers(page)).toHaveCount(1);
  await expect(layers(page)).toHaveCount(0);
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "false");
  // Looked at once: a burst would be gone before a repeated look gives up.
  expect(await layers(page).count()).toBe(0);
});

test("adds nothing under reduced motion, and shows nothing in forced colours", async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Save");
  await page.getByRole("button").click();
  await expect(page.getByRole("button")).toHaveText("Saved 1");
  expect(await layers(page).count()).toBe(0);
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
  await open(page, "Save");
  await page.getByRole("button").click();
  await expect(layers(page)).toHaveCount(1);
  expect(await layers(page).isVisible()).toBe(false);
});
```

- [ ] **Step 3: Run it.** `npm run build`, then `npx playwright test click-burst --project effects-chromium`. Every test but "fits a 320px screen" fails: the stub draws nothing, its button included.
- [ ] **Step 4: The failing unit tests,** `click-burst.test.tsx`. The file starts with:

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type MouseEvent as Click, StrictMode } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { Button } from "../ui/button.js";
import { ClickBurst, type ClickBurstProps } from "./click-burst.js";

testEffectContract({
  slug: "click-burst",
  render: (props) => (
    <ClickBurst {...props}>
      <button type="button">Like</button>
    </ClickBurst>
  ),
});

/** A click whose time is that of the fake clock, which also ends the burst. React swaps a time of 0 for its own. */
function click(target: Element, init: MouseEventInit = {}): MouseEvent {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    detail: 1,
    clientX: 500,
    clientY: 300,
    ...init,
  });
  Object.defineProperty(event, "timeStamp", { value: performance.now() + 1000 });
  fireEvent(target, event);
  return event;
}
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const layers = () => [...document.querySelectorAll<HTMLElement>("[data-click-burst-layer]")];
const beads = () => [...document.querySelectorAll<HTMLElement>("[data-click-burst-bead]")];
/** A number that the effect wrote into a custom property. */
const read = (el: HTMLElement | undefined, name: string) =>
  Number.parseFloat(el?.style.getPropertyValue(`--glowyx-click-burst-${name}`) ?? "");
const place = (el: HTMLElement | undefined) =>
  [el?.style.left, el?.style.top, el?.style.width, el?.style.height].map((side) =>
    Number.parseFloat(side ?? ""),
  );

describe("ClickBurst", () => {
  const onClick = vi.fn((event: Click) => event.stopPropagation());
  const show = (props: ClickBurstProps = {}) => {
    const { unmount } = render(
      <ClickBurst data-testid="root" {...props}>
        <button type="button" onClick={onClick}>
          Like
        </button>
      </ClickBurst>,
    );
    return { button: screen.getByRole("button"), root: screen.getByTestId("root"), unmount };
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    onClick.mockClear();
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return this.localName === "button"
        ? new DOMRect(410, 220, 100, 40)
        : new DOMRect(400, 200, 120, 80);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
```

  Four of the tests, all inside this `describe`:

```tsx
it("answers a click with 18 beads at that point, and takes them away again", async () => {
  const { button } = show();
  const event = click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(event.defaultPrevented).toBe(false);
  expect([layers().length, beads().length]).toEqual([1, 18]);
  expect(layers()[0]).toHaveAttribute("aria-hidden", "true");
  expect(layers()[0]?.classList[0]).toBe("glowyx");
  expect(layers()[0]).toHaveClass(
    "pointer-events-none",
    "motion-reduce:invisible",
    "forced-colors:invisible",
  );
  // 64 px each way from the click, counted from the root's corner.
  expect(place(layers()[0])).toEqual([36, 36, 128, 128]);
  expect([read(layers()[0], "x"), read(layers()[0], "y")]).toEqual([64, 64]);
  pass(749);
  expect(layers()).toHaveLength(1);
  pass(1);
  expect(layers()).toHaveLength(0);
});

it("stays inside the window, and inside an ancestor that clips", () => {
  const { button, unmount } = show();
  click(button, { clientX: 990, clientY: 790 });
  const [left = 0, top = 0, width = 0, height = 0] = place(layers()[0]);
  expect([400 + left + width, 200 + top + height]).toEqual([1000, 800]);
  unmount();
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(120);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(80);
  render(
    <div style={{ overflowX: "hidden" }}>
      <ClickBurst>
        <button type="button">Save</button>
      </ClickBurst>
    </div>,
  );
  click(screen.getByRole("button"));
  expect(place(layers()[0])).toEqual([36, 36, 84, 44]);
});

it("sends the first colour furthest, and every bead outwards", () => {
  const { button } = show({ colors: ["red", "lime", "blue"], distance: 20 });
  click(button);
  const furthest = (colour: string) =>
    Math.max(
      ...beads()
        .filter((b) => b.style.getPropertyValue("--glowyx-click-burst-color") === colour)
        .map((b) => read(b, "reach")),
    );
  expect(furthest("red")).toBeLessThanOrEqual(20);
  expect(furthest("red")).toBeGreaterThan(furthest("lime"));
  expect(furthest("lime")).toBeGreaterThan(furthest("blue"));
  expect(Math.min(...beads().map((b) => read(b, "reach")))).toBeGreaterThan(
    read(layers()[0], "start"),
  );
  for (const bead of beads()) {
    expect(read(bead, "size")).toBeGreaterThanOrEqual(11);
    expect(read(bead, "size")).toBeLessThanOrEqual(18);
  }
});

it("leaves no timer when it goes in mid-burst", () => {
  const { container, unmount } = render(
    <StrictMode>
      <ClickBurst>
        <button type="button">Go</button>
      </ClickBurst>
    </StrictMode>,
  );
  click(container.querySelector("button") as HTMLElement);
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
```

| Test | Does and asserts |
|---|---|
| has no accessibility violations in mid-burst | click, `vi.useRealTimers()`, then `await expectNoA11yViolations(document.body)` |
| sends no burst from the server | `renderToString` has no layer |
| lets every click through, and has six bursts at most | eleven clicks, 65 ms apart: `onClick` ran eleven times, and there are 6 layers |
| takes two clicks within 60 ms for one | the second after 59 ms: 1 layer; a third 1 ms later: 2 |
| starts from the middle of what a key pressed | `detail: 0` at (0, 0): the root's corner, the layer's place and `x`, `y` add up to (460, 240), the button's middle |
| draws in the glow colours without colors, or with none in it | `undefined` and `[]`: the first four beads have `--glow-1`, `-2`, `-3`, `-1` |
| a distance of %s counts as %s | the layer is `2 * (reach + 8)` wide: 200 → 75, -1 → 0, `NaN` → 56 |
| a count of %s gives %s beads | 2.6 → 3, 100 → 60, -1 → 0, `NaN` → 18 |
| adds nothing with enabled off, or under reduced motion | `onClick` ran both times, and there is no layer |
| leaves alone a click beside the button, and one on a button that is disabled or busy | click the root; click a `<Button loading>` and a `<Button disabled>`: no layer |
| leaves alone a click in something that is drawn elsewhere | a button that a child of the root draws into `document.body` with `createPortal`: no layer |
| answers a click on itself where render makes it the button | `render={<button type="button" />}`, click the root: 1 layer |

- [ ] **Step 5: Run them.** `npx vitest run --project ui click-burst` fails: "No element with data-glowyx-click-burst", and there is no button to find.
- [ ] **Step 6: Write the component** from §6.19. Run again: all pass. Then see four of them fail, one change at a time, and undo each:

| Change | What fails |
|---|---|
| the timers not cleared in the clean-up | "leaves no timer when it goes in mid-burst" |
| `start` always 18 px | "sends the first colour furthest, and every bead outwards" |
| no `closest` for disabled things, or no test for the wrapper itself | "leaves alone a click beside the button…" |
| no `root.contains(target)` | "leaves alone a click in something that is drawn elsewhere" |

  Commit: `Add Click Burst`.
- [ ] **Step 7: Run the spec** in all three projects, after `npm run build`. It passes. Commit: `Test Click Burst in three engines`.
- [ ] **Step 8: See the browser checks fail:**

| Change in the built file | What fails |
|---|---|
| the layer not cut to the viewport | "gives a page no scrollbar…": 1342 × 782 in a window of 1280 × 720 |
| the layer not cut to the ancestors | "gives a panel no scrollbar…" |
| `pointer-events-none` out | "lets 40 fast clicks through…": "Saved 1" |
| no limit of six | the same test |
| no look at `event.detail` | "starts where the pointer is, or in the middle of the button for a key" |
| no 60 ms between two bursts | "answers a click on a label once, and a like but not an unlike": two layers |
| no look at `enabled` | the same test, at its last line |
| no look at reduced motion | "adds nothing under reduced motion, and shows nothing in forced colours" |
| `forced-colors:invisible` out | the same test, at its last line |

- [ ] **Step 9: The two examples.** `click-burst-like.tsx`:

```tsx
"use client";

import { ClickBurst, Toggle } from "glowyx-ui";
import { Heart } from "lucide-react";
import { useState } from "react";

export default function ClickBurstLike() {
  const [liked, setLiked] = useState(false);

  return (
    <ClickBurst enabled={!liked}>
      <Toggle variant="outline" aria-label="Like" pressed={liked} onPressedChange={setLiked}>
        <Heart aria-hidden="true" className={liked ? "fill-current" : undefined} />
      </Toggle>
    </ClickBurst>
  );
}
```

  `click-burst-save-button.tsx`, `ClickBurstSaveButton`, returns `<ClickBurst><Button variant="outline">Save changes</Button></ClickBurst>`. `npx vitest run --project docs` passes. Look at the page after `npm run docs:build`, in light and dark mode: cobalt flies furthest and sun stays nearest, each bead is a small core in a soft halo, and the preview panel gets no scrollbar at 320 px. Commit: `Show Click Burst in the docs`.
- [ ] **Step 10: Finish,** with the commands under "Finishing an effect". The budget is 2,200 B.

---

### Task 24: All of it together

**Files:**
- Create: `.changeset/effects.md`; `packages/ui/e2e/fixture/effects/family.tsx`, `packages/ui/e2e/effects/family.spec.ts`; `scripts/media/effects.tsx`, `effects.css`; `.github/assets/effects-light.png`, `effects-dark.png`
- Modify: `packages/ui/e2e/effects/cost.spec.ts`; `apps/docs/e2e/smoke.spec.ts`; `scripts/media/shoot.ts`; `README.md`; `wiki/Component-Catalogue.md`, `wiki/Design-Principles.md`; `apps/docs/src/app/docs/getting-started/page.tsx`; `docs/visibility-plan.md`
- Any file of an effect in which this task finds a fault, in a commit of its own, with a test

**Interfaces:**
- Consumes: Tasks 1 to 23, all merged into `glowyx-ui-effects`.
- Produces: one pull request to `main`, which holds the whole of 0.2.0 but its version number.

**Before the first step:** 0.1.0 has to be out, or its release would take this changeset with it. `npm view glowyx-ui version` says `0.1.0` or a later `0.1.x`, and `.changeset/` on `main` holds no `first-release.md`. Then merge `main` into the milestone branch.

#### Finished, small and fast

- [ ] **Step 1: No stub is left.** `git grep -l "stub: milestone 6" -- packages apps` finds nothing. (The design and this plan name the words, so look only there.) Then take the line with `test.skip(… "not built yet")` out of `show` in `cost.spec.ts`: from now on a missing effect fails. Commit: `Count the cost of every effect, with none left out`.
- [ ] **Step 2: Sizes.** `npm run build` ends with `size ok (charts … B gzipped of 15000, effects … B of 30500)`. The 30,500 bytes are for all twenty-one. If a build is over its budget, look first for an import that doesn't belong there: the budget is 15% above what the effect was measured at. A budget is raised only with its reason in the commit.
- [ ] **Step 3: Three engines.** `npx playwright test --project effects-chromium --project effects-firefox --project effects-webkit`. Every test passes without a retry. The skipped ones are those that name their engine, and the measurement that needs `COST`.
- [ ] **Step 4: Main-thread time, by hand,** on a machine that is doing nothing else: `COST=1 npx playwright test cost --project effects-chromium --workers=1`. Run it three times and take the middle figure. Compare it with the "Cost" part of each effect's section:

| Effect | Milliseconds a second, CPU slowed four times |
|---|---|
| Aurora | 1.2, the one to compare with |
| Grid Pattern, Waves, Beams | 0.9, 1.1, 1.4 |
| Border Beam, Marquee | 1 to 2.2, 2.0 to 2.3 |
| Shimmer Text, Rotating Text | 73 to 153, 72 to 147 |
| Typewriter, several texts | 212 |
| Particles | 242 |

  Gradient Text has no figure yet: it repaints its text as Shimmer Text does, so expect about the same. An effect at more than twice its figure has a fault or a new reason. Fix the fault, or write the reason into the effect's motion text. The figures go into the pull request.
- [ ] **Step 5: Every example that moves can be stopped.** In `apps/docs/e2e/smoke.spec.ts`, extend the test "every example of ${slug} has a button that stops it" to each new page whose props table has `paused`, with the number of its examples that have a button. Three things need care:
  - Shimmer Text's "Working on it" has no pause button by design, because its own button finishes the work, so its page counts one. So does Typewriter's: a single text plays once.
  - Something else on the page may still move, so look only at the effects that were asked to stop.
  - Particles is drawn by script, and no animation tells whether it moves. `data-paused="asked"` on its root does.

```ts
for (const [slug, examples] of [
  ["aurora", 1],
  ["gradient-text", 2],
  ["typewriter", 1],
  ["shimmer-text", 1],
  ["rotating-text", 2],
  ["particles", 2],
  ["grid-pattern", 2],
  ["waves", 2],
  ["beams", 2],
  ["border-beam", 2],
  ["marquee", 2],
] as const) {
  test(`every example of ${slug} has a button that stops it`, async ({ page }) => {
    await page.goto(`/docs/components/${slug}/`);
    const pause = page.getByRole("button", { name: "Pause motion" });
    const asked = page.locator(`[data-glowyx-${slug}][data-paused="asked"]`);
    const running = () =>
      asked.evaluateAll(
        (roots) =>
          roots
            .flatMap((root) => root.getAnimations({ subtree: true }))
            .filter(({ playState }) => playState === "running").length,
      );
    await expect(pause).toHaveCount(examples);
    for (let left = examples; left > 0; left -= 1) {
      const before = await asked.count();
      await pause.first().scrollIntoViewIfNeeded();
      await pause.first().click();
      await expect(pause).toHaveCount(left - 1);
      await expect.poll(() => asked.count()).toBeGreaterThan(before);
      await expect.poll(running).toBe(0);
    }
  });
}
```

  After `npm run docs:build`, `npx playwright test smoke --project docs` passes. See it fail with `paused={paused}` taken out of one example. Commit: `Test that every moving example can be stopped`.

#### One family

- [ ] **Step 6: Look at all the pages.** Build the docs (`npm run docs:build`) and serve them (`node scripts/docs/serve-out.ts`). Take a picture of the home page and of the 21 effect pages, in light and dark mode, at 320 and 1440 px wide: 88 pictures. Put them side by side, one group at a time, then look at each page live. Nothing of this is committed. What to look for:
  - **The light behaves as one thing.** It has a front and cools behind it. Cobalt leads across a space, and coral leads in text (design §4.8, §4.10). No purple, no olive and no grey fringe where colours meet or end.
  - **Pace.** With the four backgrounds next to Aurora, none looks hurried. The reveals of Split Text, Blur Text and Animated List end at about the same time.
  - **Strength.** In dark mode no effect shouts beside the others, and in light mode none is lost.
  - **At rest.** Under reduced motion every preview is a finished picture, not an empty box.
  - **The page.** Every example with something that keeps moving has a button beside it, in the same words. At 320 px no button covers words, and no heading breaks inside a word. Example titles read well.
  - **The words.** Descriptions of the same kind of effect have the same shape. Units and defaults in the props tables read alike. No page shows a backtick.

  Each fault gets a commit of its own in the effect's files, with a test where a test can see it. A value of the design that changes here changes in the design's section too, in the same commit.
- [ ] **Step 7: All twenty-one at once.** A scene `Everything` in `fixture/effects/family.tsx` holds one of each effect, the backgrounds each in a section of its own, and one button "Pause motion" for all. In `family.spec.ts`, which starts like the other specs with `const { open } = effectPage("family")`:

```ts
test("one button stops all twenty-one, and nothing runs under reduced motion", async ({ page }) => {
  await open(page, "Everything");
  await expect(page.locator("[data-paused='asked']")).toHaveCount(0);
  await page.getByRole("button", { name: "Pause motion" }).click();
  const running = () =>
    page.evaluate(
      () => document.getAnimations().filter((animation) => animation.playState === "running").length,
    );
  await expect.poll(running).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Everything");
  await expect.poll(running).toBe(0);
});
```

  Before the scene exists it fails. It also fails if an effect logs an error or a warning next to the others. Commit: `Test all the effects on one page`.

#### What visitors see

- [ ] **Step 8: The pictures.** `scripts/media/shoot.ts` has a list of shots, each with its scene, mode, name, size, scale, `pose` and `faults`. Add `"effects"` to the type of `scene`, the files `scripts/media/effects.tsx` and `effects.css`, and two shots, `effects-light` and `effects-dark`, of 960 × 620 at scale 2. Their `pose` puts the pointer on the Spotlight Card; their `faults` are the ones below. Name the scene and its files in the comment at the top.  - `scripts/media/effects.tsx` is the scene "effects", 960 × 620 CSS pixels. Beams across the top half, with a large heading, "Build something brilliant", its last word in Gradient Text. Below it a row of three cards, each with a title and a line of text: a Spotlight Card, a Card with a Border Beam, a Tilt Card. At the bottom a Dock with five icons. There is no pause button: nobody can press one in a picture.
  - The pointer lights the Spotlight Card under reduced motion too, which is how every shot is taken. Faults: the page is larger than the picture; a line of text is cut off; the Spotlight Card's light is at an opacity of 0; Archivo didn't load.
  - No Particles: its canvas is drawn by script, and its specks look like noise at this size.

  Run `npm run media` twice, and `git status` shows no change after the second run. Look at all five pictures; the three of 0.1.0 have not changed. In `README.md`, below "Each name links to its page in the docs…":

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/effects-dark.png">
  <img src=".github/assets/effects-light.png" width="960" alt="Effects from Glowyx UI: a heading with a gradient under three beams of light, a card lit where the pointer is, a card with a light on its border, a tilting card, and a dock of icons.">
</picture>
```

  `wiki/Component-Catalogue.md` shows the same under "### Effects", with both addresses starting `https://raw.githubusercontent.com/chrisholloway5/glowyx-ui/main/.github/assets/`: a wiki page can't reach the repository's files by a relative path. The package README keeps its one picture. In `docs/visibility-plan.md`, the two rows that plan a screen recording for the README with 0.2.0 now say that still pictures in light and dark mode are there. A recording would move with no pause button of ours. Run `npx vitest run --project docs front-pages` and `npm run typecheck`. Commit: `Show the effects in the README and the wiki`.
- [ ] **Step 9: Read everything a visitor reads,** from the README to the last effect page, with the site open beside it. The names, links and counts were settled in Task 4, and `front-pages.test.ts` holds them. These sentences were written for two effects that never stop:
  - Getting started, "Reduced motion": "Every effect respects the system's reduced-motion setting. Text and lists are simply there, backgrounds hold still, and cards and buttons light up without moving. Effects that keep moving also pause when they scroll off screen or the tab is hidden, so they do no work while nobody is looking."
  - Getting started, "Style a part of a component": "The effects have an attribute with their own name instead, such as `[data-glowyx-aurora]`. Tilt Card and Spotlight Card have both, and their `data-slot` is `card`."
  - Getting started, "Change the theme": after "`--glow-1` to `--glow-3` for the effects" comes ", with `--glow-dark`, a number that is 0 in light mode and 1 in dark".
  - `wiki/Design-Principles.md`: "Effects also pause when…" becomes "Effects that keep moving also pause when they're off-screen or the tab is hidden, and take `paused`, so that a page can give people a button. The real text always stays readable by screen readers."
  - The same page, "**Backgrounds** show a still frame or a slow fade" becomes "**Backgrounds** show a still frame."

  `wiki/Roadmap.md` lists the nineteen under 0.2.0 and stays as it is until 0.2.0 is out. Commit: `Say how the new effects behave without motion`.
- [ ] **Step 10: The changelog entry,** `.changeset/effects.md`. It is the milestone's only one. Correct a line if the effect turned out differently:

```md
---
"glowyx-ui": minor
---

Nineteen new effects, which makes 65 components: text that arrives, backgrounds of light, and cards and buttons that answer the pointer.

- **Easy to stop.** Every effect that keeps moving takes `paused`, so one button can stop them all. [Getting started](https://chrisholloway5.github.io/glowyx-ui/docs/getting-started/#pausing-motion) has the code.
- **Calm when asked.** For people who prefer less motion, text is simply there and backgrounds hold still.
- **Readable first.** The words are in the page from the server on, and stay visible without JavaScript. Screen readers get them once, as ordinary text.
- **Light to load.** No animation library. Each effect adds at most 5.5 kB, gzipped, and only on the pages that use it.

### Text effects

- **Split Text**: text that lights up letter by letter, or word by word, and cools into its own colour.
- **Blur Text**: text that comes into focus word by word.
- **Typewriter**: types a text once, or several in turn.
- **Count Up**: a number that counts up to its value, in the reader's own format.
- **Scramble Text**: text that resolves out of static.
- **Shimmer Text**: muted text with a light that crosses it, for "Working on it".
- **Rotating Text**: one word at a time in the same place, for the end of a headline.

### Backgrounds

- **Particles**: specks of dust that glow as a light passes over them. The light can follow the pointer.
- **Grid Pattern**: dots or lines, lit from behind by a passing light.
- **Waves**: slow swells of light along the bottom of a section.
- **Beams**: three beams of light that hang above a section.

### Interactive effects

- **Animated List**: a list whose items arrive one by one, and make room for new ones.
- **Magnetic**: a wrapper that leans towards the pointer.
- **Tilt Card**: a card that turns towards the pointer, with a light sliding through it.
- **Spotlight Card**: a card with colour hidden in it, which the pointer lights up.
- **Dock**: a bar of icon links or buttons that grow under the pointer.
- **Border Beam**: a light that travels around the edge of a card or button.
- **Marquee**: a row of logos, quotes or links that scrolls without end.
- **Click Burst**: a small burst of light from the point you click.

### Changes to Aurora and Gradient Text

- **Aurora**: `colors` takes any number of colours and uses the first three. `blur` is held between 0 and 400 pixels, and the light no longer shows in print or in forced colours.
- **Gradient Text** draws the tails of letters such as g and y in tight lines. Made into a whole heading with `render`, it is 0.3em taller than before.
- **The theme** has a new number, `--glow-dark`: 0 in light mode and 1 in dark. The effects read it to set their strength. A theme without it gets the strengths of light mode.
```

  Nothing here needs a line that starts "Breaking:". Compare each line with the effect's page. Check that the notes make the version that is meant: `npx changeset status` names `glowyx-ui` with a minor bump. Commit: `Write the changelog entry for the effects`.

#### Out

- [ ] **Step 11: Everything, once more.** `npm run verify` passes on the merged branch. Run the `ui` project with React 18.3 as CI does, then restore: `npm install --no-save --legacy-peer-deps react@18.3.1 react-dom@18.3.1 @types/react@18.3 @types/react-dom@18.3`, `npx tsc -p packages/ui/tsconfig.build.json --noEmit`, `npx vitest run --project ui`, `npm ci`.
- [ ] **Step 12: The pull request** from `glowyx-ui-effects` to `main`, "Nineteen effects for 0.2.0". Its text has the changeset's list, the sizes of step 2, the figures of step 4, the design's accepted limits (§10, "Known and accepted"), and this list, with a box for each. Only a person with the device can tick one:
  - [ ] An iPhone, and a Mac with Safari: Blur Text and Aurora run smoothly; Tilt Card's lit rim has no step; Marquee's scrollbar, and its change from moving to scrolled
  - [ ] NVDA with Firefox and Chrome, VoiceOver with Safari: a text effect is read once and whole; Marquee, Dock, Animated List
  - [ ] Voice control: "Click Pause motion", and a Dock item by the name you see
  - [ ] A computer with a graphics card: Particles in light mode shows no rings; Beams in Firefox runs smoothly
  - [ ] Chrome 111, Safari 16.4 and Firefox 128: every effect's docs page
  - [ ] A pen on the four pointer effects
  - [ ] macOS with scrollbars always shown, in Firefox: a paused Marquee
  - [ ] A tab opened in the background: a reveal waits until the tab is looked at

  Until it merges, the docs are on nobody's phone: `npm run docs:build` writes them to `apps/docs/out`, a folder that any static file server on the local network can show to a device.

  All checks are green: both Node versions, React 18, CodeQL, dependency review.

**The owner decides when it merges.** Merging puts the docs, the copy registry and the wiki live at once, and they speak of 65 components while npm still has 46. So merge it on the day of the release, when the list above is ticked, or what is left is accepted.

#### The release, for the owner

These steps come after the merge and aren't part of building the milestone. `docs/releasing.md` has them in full; read 0.2.0 where it says 0.1.0.

1. Open the release pull request from a branch `release-0.2.0`: `npm ci`, then `npm run release:version`. The version is 0.2.0, `.changeset/effects.md` is gone, and `packages/ui/CHANGELOG.md` starts with its text. The heading "Minor Changes" can stay this time. Merge nothing else until the release is out.
2. Publish the GitHub Release `v0.2.0` from `main`. The workflow tests, packs and stages the version on npm.
3. Compare the SHASUM and approve the version on npmjs.com. No workflow does that.
4. `npm view glowyx-ui version` says `0.2.0`.
5. Only then: under "0.2.0: effects" in `wiki/Roadmap.md`, put "On npm since" and the date above "19 more effects:". Commit: `Say that 0.2.0 is out`. Close the GitHub milestone for the effects, and mark its row in issue #1.


# Glowyx UI: Charts and Dashboard (Milestone 5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Glowyx's own Line Chart, Bar Chart, Donut Chart and Sparkline, with five chart colour tokens, through the `glowyx-ui` package, the copy registry and the docs site, plus an installable `analytics-dashboard` block with its own docs page, all checked in CI, as milestones 1–4 shipped theirs.

**Architecture:**
- **Our own SVG and HTML, with no new dependency** (design §4, approach A).
  - The maths is pure and lives in a directive-free `lib/chart-utils.ts`: ticks, scales, paths, arcs, shares, label strides, formatters, and the colour and style lists.
  - Line Chart and the vertical Bar Chart share an internal `components/charts/chart-parts.tsx`. It holds the locale hook, the data cursor, the legend, the tooltip, the axes with label thinning, and the hidden table.
- **One props-driven component per chart.** Each is generic over the row type, built on a `usePart` root, and drawn complete in the server's HTML. After hydration, Line Chart and the vertical Bar Chart gain the cursor, the tooltip and label thinning.
- **The block** lives in `apps/docs/src/blocks/analytics-dashboard/` and imports from `"glowyx-ui"`, as the docs examples do.
  - A new registry build step splits those imports by source file.
  - So the CLI installs the block into `components/analytics-dashboard/`, together with every chart and component it uses.
- **Tasks:**
  - Task 1 lays the tokens and the maths, and Task 2 the shared parts.
  - Tasks 3–6 each ship one chart, with its registry item, docs entry, examples and prebuilt-styles checks, then pass `npm run verify`.
  - Tasks 7–9 ship the block, Task 10 the size budget, and Task 11 wraps up.

**Tech Stack:** as in milestone 4:
- Node 22+, npm workspaces, TypeScript 7.1, React 19.3 (peer `^18.2 || ^19`)
- `@base-ui/react` 1.10, Tailwind CSS 4.3, `class-variance-authority` 0.7, `cn` 0.5, `lucide-react`
- Vitest 5 + jsdom + Testing Library + axe-core, culori (token contrast), Biome 2.6
- Next.js 16.5, Playwright 1.66, shadcn CLI 4.24, Vite 8's `build` API (the size check)

**Spec:** this plan implements the approved design, which binds first:
- `docs/superpowers/specs/2026-12-23-glowyx-ui-charts-dashboard-design.md`
  - §5 for what every chart shares, §6 for each chart, §7 for the block, §8 for the docs, §9 for the tests
  - §10 for what it leaves to the builder
- Then the library spec, `docs/superpowers/specs/2026-12-22-glowyx-ui-library-design.md`:
  - §4 for the anti-goals ("Re-implementing someone else's specific visual design is not [fine]")
  - §6 and §7 for the lists and decisions, and §8 for milestone 5

The look is in `docs/superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md`, whose "Chart colours" table arrives with the design commit. Milestone 4's plan, `docs/superpowers/plans/2026-12-23-glowyx-ui-navigation-data.md`, shows the shape this plan repeats.

**Scope:** milestone 5 only. Out of scope:
- the design's non-goals (§2): stacked bars or areas, pie, scatter, radar, heatmap, funnel, gauge, map and candlestick charts
- dual, time and log axes, and y ranges that leave out zero (Sparkline aside)
- zoom, brush, pan, point selection, legend toggles and synced cursors
- streaming, canvas rendering, image or CSV export, entrance animations, and more blocks
- milestone 6's effects. Their registry items go in before the charts when they come (design §5.1).

## Global Constraints

Milestones 1–4's Global Constraints still hold:
- language, runtime dependencies, styling, theming, package exports, registry form and docs URLs, WCAG 2.2 AA, and no copying
- the four rules for every component: className last, ref, rest spread, `render`
- `"use client"` in `src/components/**` and `src/hooks/**`, and none in `src/lib/**`
- `data-slot` on every part. The root is named `<component>` and the other parts `<component>-<part>`.
- full-strength focus rings and milestone 2's states (`data-disabled:cursor-not-allowed data-disabled:opacity-50`)
- built-in names as props with English defaults
- 150 ms motion with `motion-reduce:transition-none`
- milestone 2's shipping recipe (steps 1–7), as milestones 3 and 4 changed it and as changed below

Milestone 3's rulings that carry:
- **R4:** a test the plan says passes at once is a regression pin. Report it as one; don't manufacture a failure.
- **R5:** every component that opens and closes runs axe both closed and open. Here, Line Chart and the vertical Bar Chart also run axe with the cursor focused and the tooltip shown.
- **R8:** lib style helpers stay out of the barrel.
- **R9:** `useRender` parts merge with `cn(base, className)` last. `mergeClassName` is for Base UI parts.
- **R10–R12:** the docs row helpers (`containerRow`, `sideRow` and the rest) are reused wherever a part takes those props. No part in this milestone does.

Milestone 4's rulings that carry are listed under "Carried findings".

What changes or is added, with exact values:

- **Branch, not main:** work on branch `glowyx-ui-charts-dashboard`, cut from `main` after milestone 4's PR merges.
  - The branch's first commit is the approved design, at `docs/superpowers/specs/2026-12-23-glowyx-ui-charts-dashboard-design.md`. The same commit adds the library spec's §6 charts line and the visual direction's "Chart colours" table.
  - This plan is the second commit. The controller makes both, and neither is a task.
  - Open a draft PR to `main` after Task 1's first push, so CI runs on every push.
  - Commits are authored as `chrisholloway5` only. Commit messages and the PR body carry **no `Co-Authored-By` and no AI attribution**. This overrides any tool's default attribution.
  - Push at the end of every task. Never force-push.
  - After each push, wait for CI to finish and read its conclusions with `gh pr checks`. A job still running is not a pass. Milestone 3 carried a failing Linux leg from its first task to its last unnoticed.
  - Commit subjects are short imperative sentences in sentence case: "Add Line Chart", "Document Line Chart".
  - Run `npx biome check --write` on the changed files before each commit.
  - Never run `npm publish`. The owner publishes `0.1.0` in milestone 8.
- **Tests run from the repo root:**
  - Unit tests: `npx vitest run --project ui <name>`.
  - Docs content and block tests: `npx vitest run --project docs`.
  - Registry tests: `npx vitest run --project scripts registry/lib`.
- **Notation:**
  - `Part<P, E>` means `React.ForwardRefExoticComponent<P & React.RefAttributes<E>>`.
  - `PartProps<T>` means `Omit<useRender.ComponentProps<T>, "ref">`, from `hooks/use-part.ts`.
  - **The one exception (design §5.2):** `forwardRef` drops generics, so Line Chart, Bar Chart and Donut Chart are each cast, through `unknown`, to `<T extends object>(props: XProps<T> & React.RefAttributes<HTMLElement>) => React.ReactNode`. Sparkline isn't generic, so it is a plain `Part<SparklineProps, HTMLElement>`.
- **className:**
  - A Base UI part merges with `mergeClassName(base, className)`, passing an array rather than wrapping `cn()` around it.
  - A Base UI part with no classes of its own passes `className` to Base UI untouched. It never calls `mergeClassName("", className)`.
  - A `useRender` part merges through `usePart`.
  - A chart's root is its one part that takes `render` and `className`. The parts inside it are plain elements with a `data-slot`, which callers style with `[&_[data-slot=…]]:`.
- **Refs:** a Base UI part forwards its element's type. A `useRender` part forwards `HTMLElement`, because `render` can swap the element. This settles milestone 3's Header/Footer ref minor for new code.
- **React 18's types:** CI's react18 job type-checks the package's sources against `@types/react` 18.3 with `npx tsc -p packages/ui/tsconfig.build.json --noEmit` (milestone 4's last fix wave). So no part reads `ref` from its props, and a `<style href precedence>`, should a later change need one, uses the spread form `<style {...{ href: "…", precedence: "default" }}>`, as `progress.tsx` does. Charts render no `<style>` (below).
- **No class is built from pieces.** A class name never comes from `${}` interpolation or concatenation, because Tailwind generates only classes that appear whole in the source. Milestone 3 lost the Drawer's swipe fade this way.
  - Variant maps are literal `Record`s, as `statusClasses` is.
  - Joining whole class strings with `cn()` is fine.
  - Series colours, positions and sizes travel as inline styles and custom properties (design §3). An element sets `--chart-color` or `--chart-x`, and a literal class such as `stroke-(--chart-color)` reads it.
- **Radius:**
  - Pills use `rounded-[calc(var(--radius)*4)]`, so the radius token controls them. These are Badge, TabsList and TabsTrigger, and Pagination's links through `buttonVariants`.
  - Circles stay `rounded-full`: Avatar, as the status chips do.
  - Bars are `rounded-full`, like Slider's track: Progress, and the scroll thumb.
  - Small boxes are `rounded-md` and keys `rounded-sm`.
  - Chart bars aren't Progress bars. Their value end takes `rounded-t-[calc(var(--radius)/4)]`, or `rounded-b-[calc(var(--radius)/4)]` below zero. Horizontal bars take `rounded-e-[calc(var(--radius)/4)]`, or `rounded-s-[calc(var(--radius)/4)]` when negative. Their base stays square.
- **Colours on `muted`:**
  - Text on `bg-muted` is `text-foreground` or `text-muted-foreground`. Both are pinned at 4.5:1.
  - A mark on `muted` is `ring` (a tab's focus ring) or `primary` (the progress fill), both pinned at 3:1.
  - `input` is 2.84:1 on `muted`, so it never marks anything there.
  - No chart draws a mark on `muted`, because light `chart-3` is 2.88:1 there. Tooltips sit on `popover`.
- **Right to left:**
  - A chevron that points along the line carries `rtl:rotate-180`. Text aligns with `text-start`, never `text-left`.
  - Plots don't mirror (design §5.8). Inside a plot, positions and the y labels' alignment are physical (`left`, `right`, `text-right`), and the data cursor has `dir="ltr"`.
  - The legend, the tooltip's text, the tables and the horizontal bar rows follow the page, with `text-start`.
- **No `biome.json` change:** none of these parts is a labelled form control.
- **Toast is not a dependency.** No task depends on Toast's internals. The fixture's and the docs layout's `<Toaster />` stay where they are.
- **What every chart follows** (design §3, §5):
  - **Roots and props:**
    - The root comes from `usePart` in `../../hooks/use-part.js`: a `figure` for Line, Bar and Donut, and a `span` for Sparkline.
    - Charts take no children: their props `Omit` `"children"`.
    - No chart prop is a function, so a server component can render a chart. chart-parts' internal props may be, since only the charts call them.
    - Series marks (lines, areas, points, dots and bars) carry `data-series="<key>"`, so `[&_[data-series=revenue]]:` styles one series (design §5.2).
    - Every part that only repeats what the table or the text says is `aria-hidden`: in Line and Bar Chart the legend, axes, tooltip, SVG, guide, dots and bars, and in Donut Chart the SVG, the centre and the swatches (design §5.6, §6.3).
  - **Values:**
    - A finite number is drawn. `null`, `undefined`, a missing field, `NaN`, ±`Infinity` and anything that isn't a number count as missing (`readValue`, Task 1).
    - Charts never sort.
  - **Colours:**
    - A series defaults to `chartColors[index % 5]`, which is `var(--chart-<n>, <light value>)`. Charts never use `bg-chart-<n>`.
    - Text never takes a chart colour. It stays `foreground` or `muted-foreground`.
    - Gridlines are `border`. The zero line is `foreground` at 30%, and only when the domain has negatives.
    - Donut's "Other" is `muted-foreground`.
    - The band behind the active category is `bg-foreground/2`. This is a ruling: the design's 3% leaves light `chart-3` at 2.997:1 on `background`. Task 4 pins it.
  - **Drawing:**
    - The SVG holds only lines, areas and gridlines. It uses `viewBox="0 0 100 100"`, `preserveAspectRatio="none"` and `[vector-effect:non-scaling-stroke]`.
    - HTML, placed in percentages, holds everything that must stay round or readable: dots, bars, labels, the tooltip and the guide.
    - Gradient and description ids come from `useId`.
    - **The prebuilt reset** in `build.css` sets only margin, padding and border, and only on `[data-slot]` elements. So an element with browser margins or padding carries a data-slot, and lists take `list-none`, as Breadcrumbs' does. The donut's legend table sets `border-collapse`, and its `th` cells `text-start font-normal`.
  - **Size:**
    - Line and vertical Bar roots are `@container flex h-64 min-w-0 flex-col gap-3 text-xs`. `text-xs` on the root makes every `ch` in the chart the labels' `ch`.
    - Donut's root is an `@container` too. Sparkline's is not.
  - **Locale:** charts format through `useChartLocale(locale)` (Task 2). Every docs example and the block pass `locale="en-US"`.
  - **Measuring:**
    - A ResizeObserver runs only in an effect, and a chart measures only inside its callback, which browsers call once on `observe`.
    - So with no ResizeObserver, or an inert one, the server's labels stay.
    - Nothing touches `window` or `document` at module scope.
  - **Motion:**
    - Nothing animates in, and nothing loops. Charts have no keyframes, so no `<style>` element.
    - Bars and donut segments name the properties they move, over 150 ms: `transition-[…] duration-150 motion-reduce:transition-none`.
    - Lines, areas, the tooltip, the guide and the dots change at once.
  - **Forced colours:**
    - Lines, the guide, dots, donut segments and Sparkline's line take `CanvasText` through `forced-colors:` classes.
    - Every bar keeps a border: `forced-colors:border forced-colors:border-[CanvasText]`.
    - A colour is never an inline `stroke`, `fill` or `background`, because an inline value would beat the `forced-colors:` classes.
  - **Long words:** the legend, the tooltip, Donut's legend and the horizontal bar labels take `wrap-break-word` and `min-w-0` (milestone 4's P2).
  - **Series limits:** Line Chart takes up to five series and Bar Chart up to three. Past that, styles repeat, with no runtime warning.
- **Built-in text is props with English defaults** (design §5.2):
  - `emptyLabel` and `noValueLabel` default to "No data".
  - `indexLabel` defaults to the index key, as written.
  - Donut's `otherLabel`, `totalLabel` and `shareLabel` default to "Other", "Total" and "Share".
  - `label` is required.
  - The docs rows read:
    - `label`: "Accessible name of the chart, and of its data cursor and table where it has them."
    - `emptyLabel`: "Text shown, and read, when there is no data."
    - `noValueLabel`: "Text shown, and read, for a missing value."
- **Every chart task (Tasks 3–6) ships by milestone 2's recipe,** with these changes:
  - **The recipe, in brief:**
    1. Write the tests.
    2. Watch them fail with `npx vitest run --project ui <name>`. Expected: FAIL, because the import does not resolve.
    3. Implement, and export from `index.ts`. Barrel blocks stay in file-path order, and `lib/` exports come last, after `buttonVariants`.
       - `components/charts/…` sorts before `components/effects/…`, so the chart blocks open the file.
    4. Run them again. Expected: PASS.
    5. Ship.
    6. Run `npm run verify`. Expected: exit 0.
    7. Commit and push. A chart's barrel, check-dist and registry lines land in its own "Add" commit.
  - **Shared tests:**
    - "merges className last and forwards ref"
    - "puts data-slot on every part". It asserts the exact, ordered list of `data-slot` values from `querySelectorAll("[data-slot]")`, written out in the test.
    - "server-renders without touching window". This is the one name for every new component's SSR test.
    - "has no axe violations", over `document.body`: with data, with none, and with one value.
  - **"hydrates without a mismatch in another locale"** (Line, Bar and Donut, and Task 2's harness):
    1. `renderToString` the chart with no `locale`. Expected: its HTML holds en-US numbers, such as "1,840".
    2. Put the HTML in a container in `document.body`.
    3. Stub `Intl.NumberFormat` so a call without a locale formats in `"de-DE"`. Restore it afterwards.
    4. Spy on `console.error`, then `hydrateRoot(container, chart, { onRecoverableError })` inside `act`.
    5. Expected: neither spy is called, and after `await act(async () => {})` the chart reads "1.840".

    It runs on React 18 too, in CI's react18 job, which is why it reads both spies rather than one version's warning text.
  - **Icons:** a test that checks an icon names it by its lucide class, such as `lucide-arrow-up`, not just by finding an `svg`.
  - **Docs:**
    - Category `charts`, titled "Charts and dashboard", goes after `interactive-effects`. Its entries are Line Chart, Bar Chart, Donut Chart, then Sparkline.
    - Examples are keyed `<slug>-<name>`, and `examples/index.ts` stays alphabetical.
    - Every example gives its chart `w-full` and a max width, because a chart is an inline-size container and the docs' preview frame is a flex row.
    - Examples write no headings (P5). Their data is about invented subjects, never the library's own.
    - Props come from `PropDocs<…OwnProps<object>>`, with `inherits: renderNote("figure")`, or `renderNote("span")` for Sparkline. Line, Bar and Donut add a series table.
    - Every chart entry's `notes` are its "Size and layout" note, then `chartColoursNote` (Task 3).
  - **registry.json:**
    - After `aurora`: `line-chart`, `bar-chart`, `donut-chart`, `sparkline`, then `chart-parts`.
    - `chart-utils` goes after `popup-styles`, and `analytics-dashboard` comes last.
    - Each item's description is its docs description, and file paths are full repo paths.
  - **check-dist:** list every value and every prop type the task exports in `api`, as one group in the design's order (§9.5). The build fails with `api lacks <Name>` otherwise.
  - **Registry fixture:** `scripts/registry/fixture/src/main.tsx` imports and renders the chart.
  - **Prebuilt checks:**
    - Each task's check in `packages/ui/e2e/prebuilt-styles.spec.ts` runs under both host conditions.
    - It is seen failing once: break the class it pins, run `npm run build && npx playwright test --project package -g "<its name>"`, then restore the class.
    - Sizes the fixture needs are inline styles. Only the package's own classes are in `dist/styles.css`.
    - A check that clicks or tabs first presses Escape, to close the fixture's open Dialog.
    - A check that measures a width must hold in any font. The fixture page asks for Georgia, which Linux CI lacks, and its fallback serif is wider. Give a fit check content that overflows without the fix in every font, and leave margin in what it expects.
    - A label check runs with the ResizeObserver live, and again inert, through `open(page, host, { resizeObserver: "inert" })` (Task 3). A live observer re-picks the stride from the labels' natural widths, which would hide a missing cap.
- **UI process:**
  - The checklist is `.superpowers/sdd/2026-12-23-glowyx-ui-charts-dashboard/ui-checklist.md`. The controller writes it with `ui-consistency:finding-patterns` before Task 1, starting from milestone 4's.
  - It goes to every task's implementer and reviewer.
  - That file is local and git-ignored. In Task 11, the controller runs `ui-consistency:verifying` against it.

## Review Focus

These are the failure modes the design implies that its own tests don't reach, most likely first. Each line's tests are in the task it names.

1. **Data that changes under a selected point:** a live refresh, or data that loses rows while one is selected.
   - Expected: the cursor moves to a point that exists, and the tooltip, value text and dots never read a row that's gone. With no rows left, the cursor goes and the empty text shows.
   - Task 2: "keeps the cursor on a real point when the data shrinks".
2. **Touch on a phone:**
   - Expected: a tap or a sideways slide shows the tooltip, and the page still scrolls vertically over the plot.
   - Expected: the tooltip stays after the finger lifts, even though browsers send `pointerleave` when a touch ends. A press elsewhere, or Escape, hides it.
   - Task 2: "keeps a touch's tooltip after the finger lifts, until a press elsewhere" and "lets the page scroll vertically over the plot".
3. **A chart inside a Dialog, Drawer or Popover:**
   - Expected: Escape on the chart hides its tooltip and leaves the dialog open. The next Escape closes the dialog.
   - Task 2: "hides its tooltip on Escape without closing a surrounding dialog".
4. **A chart that mounts hidden or with no width,** in a closed tab panel or a collapsed section:
   - Expected: it keeps the server's labels while it has no width, then thins them to fit once it's shown.
   - Task 1: "keeps the server's labels on an axis with no width". Task 2: "thins its labels once a hidden chart gets a width".
5. **Pressing the selected option of one of the dashboard's switches again:**
   - Base UI's ToggleGroup unpresses it. That would leave the dashboard with no period, and the revenue card with neither chart nor table.
   - Expected: both switches ignore the press.
   - Task 8: "keeps a period and a view selected when the selected one is pressed again".

## Carried findings

**Milestone 4's rulings that bind this plan's code:**
- **F2:** `usePart` lives in `hooks/use-part.ts`, with `"use client"`, as registry item `use-part`, and stays out of the barrel. Chart roots import it from `../../hooks/use-part.js`; copied charts import `@/hooks/use-part`.
- **F8:** `startsWithUseClient` lives in `scripts/registry/lib.ts`. Every directive check this plan adds uses it.
- **F9:** `nonTextPairs` is a list of spreads, and the chart rows are one more spread.
- **F11:** registry file paths are full repo paths.
- **P2:** long words wrap with `wrap-break-word` and `min-w-0`, pinned by a long-word prebuilt row (Task 4's horizontal bars).
- **P3 and P4:** motion notes use the family's string. Every transition names its properties, with `duration-150` and `motion-reduce:transition-none`.
- **P5, and Task 12's rulings:**
  - Examples write no headings.
  - Examples and the block are our own designs, and nothing comes from shadcn's chart demos (spec §4).
  - Example data never reads as the library's own history.
- **P7:** inherits notes read "Base UI <Component>". The charts use `renderNote`.
- **P8:** keyboard rows use the singular ("Moves to…").
- **Every task:**
  - Icon checks that assert `aria-hidden` are regression pins (R4).
  - A width check must fail without its fix in any font.
- **Task 6's rulings:**
  - Registry checks assert imports the code makes, never dead ones.
  - A helper a server component may call handles `NaN`. chart-utils treats it as missing (Task 1).
- **Fix round 2:** `scripts/repo/utf8.test.ts` fails on any tracked file that isn't valid UTF-8. The block's data uses "–", so save every file as UTF-8.
- **Task 12's split:** the wrap-up is split by who may do each step (Task 11).

**Folded in.** These are milestone 4's deferred minors that touch code this plan writes. Milestone 4 closed the Tabs props' `satisfies` minor itself, so it is not here.
- **check-dist's directive checks** (`check-dist.ts:36` and `:41`) test byte 0 only. Task 1 moves them onto `startsWithUseClient`.
- **check.ts's `"use client"` assertion on the installed hook** holds only because shadcn 4.24.1 keeps the directive under `rsc: false`. Task 1 adds a comment that says so, and what a failure would mean.
- **The e2e fixture's long-word comment** sits over `const sections`. Task 3 moves it back above `longUrl`.
- **Progress's and Spinner's barrel, check-dist and registry lines** landed in "Add Skeleton". Here, each chart's lines land in its own "Add" commit.

**Not touched by this milestone.** These stay on the final review's list, unless milestone 4's final review closed them:
- The overflowing Table container and Scroll Area viewport are focusable but have no role or name. The dashboard's orders table at 320px, and its revenue Table view, inherit this, and Table can't take a name on its container yet.
- check-dist's `api` order stays mixed. This plan adds each chart's names as one group.
- The ref casts in Alert, MenuShortcut, Badge and Kbd. (Kbd's `whitespace-nowrap` landed in milestone 4's last fix wave.)
- MenuShortcut's physical `ml-auto pl-4`, which is for later polish.
- The test gaps in Avatar, Tabs, Accordion, Collapsible, Breadcrumbs, Pagination and Scroll Area.
- Spinner and the Pagination parts discarding children.
- "Typing" and "Arrow keys" drawn as key boxes, which is milestone 7's.

---

## File Structure

```
packages/ui/src/
├─ lib/chart-utils.ts           ChartSeries, NumericKey; ticks, scales, paths, arcs, shares, label strides, formatters,
│                               colour and style lists (no directive; registry item "chart-utils"; the barrel exports the two types only)
├─ components/charts/
│  ├─ chart-parts.tsx           useChartLocale, ChartSwatch, ChartLegend, CartesianChart
│  │                            ("use client"; registry:component item "chart-parts"; not in the barrel)
│  ├─ line-chart.tsx            LineChart, LineChartOwnProps, LineChartProps, LineChartSeries
│  ├─ bar-chart.tsx             BarChart, BarChartOwnProps, BarChartProps
│  ├─ donut-chart.tsx           DonutChart, DonutChartOwnProps, DonutChartProps
│  └─ sparkline.tsx             Sparkline, SparklineOwnProps, SparklineProps
│                               (each with its .test.tsx; chart-utils with chart-utils.test.ts)
├─ styles/tokens.css, theme.css, tokens.test.ts    chart-1…chart-5
└─ index.ts
apps/docs/src/
├─ blocks/index.ts              blocks: slug → block component
├─ blocks/analytics-dashboard/  analytics-dashboard.tsx, analytics-dashboard-data.ts, analytics-dashboard.test.tsx
├─ content/                     types.ts, components.ts, components.test.ts, blocks.ts, blocks.test.ts, nav.ts
├─ app/docs/components/[slug]/page.tsx, app/docs/getting-started/page.tsx
├─ app/docs/blocks/[slug]/page.tsx, app/blocks/[slug]/page.tsx
├─ site/block-preview.tsx, site/block-frame.tsx, site/install-tabs.tsx
└─ examples/<slug>-<name>.tsx, examples/index.ts
apps/docs/e2e/smoke.spec.ts
packages/ui/e2e/fixture/main.tsx, prebuilt-styles.spec.ts
packages/ui/package.json (build script)
scripts/registry/lib.ts, lib.test.ts, build.ts, check.ts, fixture/src/main.tsx
scripts/package/check-dist.ts, check-size.ts
registry.json, README.md, wiki/
```

---

### Task 1: Chart tokens and chart utils

**Files:**
- Modify: `packages/ui/src/styles/tokens.css`, `theme.css`, `tokens.test.ts`
- Create: `packages/ui/src/lib/chart-utils.ts`, `chart-utils.test.ts`
- Modify: `packages/ui/src/index.ts`, `scripts/package/check-dist.ts`
- Modify: `scripts/registry/lib.ts`, `lib.test.ts`, `check.ts`, `registry.json`

**Interfaces:**
- Produces the tokens (design §5.4):

  | Token | `:root` | `.dark` |
  |---|---|---|
  | `--chart-1` | `oklch(0.5 0.22 265)` | `oklch(0.7 0.16 265)` |
  | `--chart-2` | `oklch(0.59 0.17 38)` | `oklch(0.72 0.15 38)` |
  | `--chart-3` | `oklch(0.65 0.13 82)` | `oklch(0.87 0.14 90)` |
  | `--chart-4` | `oklch(0.6 0.09 195)` | `oklch(0.8 0.1 190)` |
  | `--chart-5` | `oklch(0.42 0.14 330)` | `oklch(0.6 0.15 330)` |

  `theme.css` maps `--color-chart-1: var(--chart-1);` and so on to 5, after the glow lines. `tokens.css`'s header comment names the chart tokens.
- Produces `lib/chart-utils.ts`. It has no directive. The barrel exports only its two types, as `export type { ChartSeries, NumericKey } from "./lib/chart-utils.js";`, between `button-variants` and `pagination-range`.
```ts
export type NumericKey<T> = { [K in keyof T]-?: T[K] extends number | null | undefined ? K : never }[keyof T] & string;
export interface ChartSeries<K extends string = string> { key: K; label: string; color?: string }
/** A finite number, or null for null, undefined, a missing field, NaN, ±Infinity and anything not a number. */
export function readValue(row: object, key: string): number | null;
/** Three to six ticks at 1, 2, 2.5 or 5 × 10ⁿ, always spanning 0; all-zero data gets 0 to 1. */
export function niceTicks(min: number, max: number): number[];
/** Percent from the top for `value` on a [lo, hi] axis. */
export function yPercent(value: number, lo: number, hi: number): number;
/** x in percent: points run edge to edge, bands sit at their centres, and a single row sits at 50. */
export function xPercent(index: number, count: number, mode: "point" | "band"): number;
/** The row nearest a pointer at `fraction` (0–1) across the plot: round for points, floor for bands, clamped. */
export function indexAt(fraction: number, count: number, mode: "point" | "band"): number;
/** Stretches of consecutive values that aren't missing, each with the index it starts at. */
export function valueRuns(values: readonly (number | null)[]): { start: number; values: number[] }[];
export interface Point { x: number; y: number }
export interface CubicSegment { from: Point; c1: Point; c2: Point; to: Point }
/** Steffen's monotone cubic through every point (d3's monotoneX): each segment's control points stay within its ends. */
export function smoothSegments(points: readonly Point[]): CubicSegment[];
/** One run as an SVG path: "M…L…" for linear, "M…C…" for smooth. */
export function linePath(points: readonly Point[], curve: "smooth" | "linear"): string;
/** The same line, closed down to `baseline` (a y in viewBox units) with "Z". */
export function areaPath(points: readonly Point[], curve: "smooth" | "linear", baseline: number): string;
/** Each value's arc on a ring: its dash length and its offset from 12 o'clock, with `gap` after each arc; one value is a full ring. */
export function ringDashes(values: readonly number[], circumference: number, gap: number): { length: number; offset: number }[];
/** Whole percentages that add up to 100 (largest remainder, ties to the earlier); all 0 when the total isn't positive. */
export function shares(values: readonly number[]): number[];
/** The server's stride: Math.max(1, Math.ceil(count / 6)), so at most six labels. */
export function serverStride(count: number): number;
/** The rows labelled at `stride`, counted back from the latest, in ascending order. */
export function labelledIndices(count: number, stride: number): number[];
/** The share of the axis one label may take at `stride` (1 when one label shows). */
export function labelSlot(count: number, stride: number, mode: "point" | "band"): number;
/** The smallest stride whose labels all fit uncut with `gap` px between them; count when none does; null when the axis has no width. */
export function fitStride(widths: readonly number[], axisWidth: number, mode: "point" | "band", gap?: number): number | null; // gap 8
export function valueFormat(locale: Intl.LocalesArgument, format?: Intl.NumberFormatOptions): Intl.NumberFormat;
/** axisFormat as given, or else `{ ...format, notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 }`. */
export function tickFormat(locale: Intl.LocalesArgument, format?: Intl.NumberFormatOptions, axisFormat?: Intl.NumberFormatOptions): Intl.NumberFormat;
/** "var(--chart-1, oklch(0.5 0.22 265))" … "var(--chart-5, oklch(0.42 0.14 330))": the light values above. */
export const chartColors: readonly [string, string, string, string, string];
export function seriesColor(color: string | undefined, index: number): string;     // color ?? chartColors[index % 5]
/** stroke-dasharray by series: solid, "6 4", "2 3" (round caps), "12 4", "8 3 2 3". */
export const lineDashes: readonly ["", "6 4", "2 3", "12 4", "8 3 2 3"];
/** Bar fills as whole class strings, read through --chart-color: solid; the colour at 30% inside a 1.5px border; 135° stripes inside the same border. */
export const barFills: readonly [string, string, string];
```
  - Formatters are built fresh each call. Charts memoise them with `useMemo` on `(locale, format)`, so no module cache keeps a stubbed `Intl` between tests.
  - **`niceTicks`, an algorithm the tests only sample:**
    1. `lo = min(0, min)` and `hi = max(0, max)`. If both are 0, use 0 and 1.
    2. `raw = (hi − lo) / 4`, and `step` is the first of 1, 2, 2.5, 5 and 10 × `10 ** Math.floor(Math.log10(raw))` that is at least `raw × (1 − 1e-9)`.
    3. Ticks run from `floor(lo / step)` to `ceil(hi / step)` steps. Floor and ceil take a 1e-9 tolerance, and each tick is rounded with `Number(t.toPrecision(12))`.
  - **`labelSlot`:**
    - For a gap `d` between neighbouring anchors (a fraction of the axis: `stride / (count − 1)` for points, `stride / count` for bands), it returns `d / (1 + d)`.
    - A label capped at `labelSlot × axis − 8px` then keeps 8px clear of its neighbours, after the `translate: -x%` that keeps the first and last inside the axis.
  - **`fitStride`:** the CSS cap and `fitStride` use the same `labelSlot`, so a fitted stride never cuts a label.
- Produces the `cssVarsFor` rule in `scripts/registry/lib.ts`. A source matching `/--chart-[1-5]\b/` brings `chart-1`…`chart-5`, as the glow rule brings its three.
- Produces check-dist's export reader, which also reads `export type { … }` blocks. Its two directive checks use `startsWithUseClient` from `../registry/lib.ts`.
- Produces the registry item `chart-utils`:
  - type `registry:lib`, title "Chart utils"
  - description "Scales, ticks, paths, shares and number formats the charts share, as plain functions."
  - file `packages/ui/src/lib/chart-utils.ts`, of type `registry:lib`, after `popup-styles`

- [ ] **Step 1: Write the failing tests**
```ts
// tokens.test.ts
const chartTokens = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;
// colourTokens gains ...chartTokens. nonTextPairs gains one more spread, with the comment
// "chart marks on every surface a chart sits on (never muted: light chart-3 is 2.88:1 there)":
...chartTokens.flatMap((mark) => ["background", "card", "popover"].map((surface) => [mark, surface] as const)),
```
```ts
// chart-utils.test.ts
it.each([
  [0, 30, [0, 10, 20, 30]],
  [0, 48_920, [0, 20_000, 40_000, 60_000]],
  [0, 1_840, [0, 500, 1_000, 1_500, 2_000]],
  [-30, 50, [-40, -20, 0, 20, 40, 60]],
  [-50, -10, [-60, -40, -20, 0]],
  [7, 7, [0, 2, 4, 6, 8]],
  [0, 0, [0, 0.25, 0.5, 0.75, 1]],
  [0, 4.2e9, [0, 2e9, 4e9, 6e9]],
  [0, 0.003, [0, 0.001, 0.002, 0.003]],
])("picks nice ticks from %d to %d that include zero", (min, max, ticks) => {
  expect(niceTicks(min, max)).toEqual(ticks);
});
it("never picks fewer than three ticks or more than six", () => {
  /* 500 seeded random (min, max) pairs: 3 ≤ length ≤ 6, includes 0, first ≤ min(0, min) and last ≥ max(0, max),
     within 1e-9 of a step */
});
it("treats null, undefined, a missing field, NaN, Infinity and non-numbers as missing", () => {
  /* readValue({ a: 3 }, "a") is 3; "b" on it, { a: null }, { a: NaN }, { a: Infinity }, { a: "3" }: null */
});
it("splits runs at missing values", () => {
  expect(valueRuns([1, null, 2, 3, null, null, 4])).toEqual([
    { start: 0, values: [1] }, { start: 2, values: [2, 3] }, { start: 6, values: [4] },
  ]);
});
it("draws a smooth curve through every point that never overshoots", () => {
  /* 200 seeded runs of 2–12 points, x increasing, y random: each segment runs from point i to point i + 1;
     its c1 and c2 x lie within [from.x, to.x] and y within [min, max] of from.y and to.y (± 1e-9) */
});
it("writes straight or smooth paths, and closes areas to the baseline", () => {
  /* linePath of 3 points: "linear" has one M and two L; "smooth" one M and two C;
     areaPath(…, 100) ends at y 100 under the last and first points, then Z */
});
it("closes the circle with arcs plus gaps", () => {
  /* ringDashes([1, 1, 2], 100, 1): lengths [24, 24, 49], offsets rising from 0, Σ lengths + 3 gaps = 100;
     ringDashes([5], 100, 1): one full ring of length 100 */
});
it("rounds shares to add up to 100", () => {
  /* [1, 1, 1] → [34, 33, 33]; [2, 1] → [67, 33]; [50, 30, 20] → [50, 30, 20]; [0, 0] → [0, 0] */
});
it("keeps the latest point labelled at every stride", () => {
  /* serverStride: 30 → 5, 7 → 2, 6 → 1, 1 → 1, 0 → 1;
     labelledIndices(30, 5) → [4, 9, 14, 19, 24, 29]; (7, 2) → [0, 2, 4, 6]; (8, 3) → [1, 4, 7] */
});
it("fits labels with 8px between neighbours", () => {
  /* fitStride(Array(11).fill(40), 500, "point") → 2 (stride 1 leaves about 37px a label, stride 2 about 75px);
     fitStride(Array(10).fill(40), 500, "band") → 2; labelSlot(1, 1, "point") → 1;
     a single label wider than the axis: fitStride([600, 600], 500, "point") → 2 */
});
it("keeps the server's labels on an axis with no width", () => {   // Review Focus 4
  expect(fitStride(Array(11).fill(40), 0, "point")).toBeNull();
});
it("maps the pointer to the nearest point or band", () => {
  /* indexAt: (0.49, 5, "point") → 2; (1, 5, "point") → 4; (0.26, 4, "band") → 1; (1, 4, "band") → 3; (0.7, 1, …) → 0.
     xPercent: (0, 5, "point") → 0; (4, 5, "point") → 100; (0, 4, "band") → 12.5; (0, 1, "point") → 50 */
});
it("formats compact ticks in the given locale", () => {
  /* tickFormat("en-US", { style: "currency", currency: "USD" }).format(12_500) → "$12.5K";
     the same with minimumFractionDigits: 2 doesn't throw, and gives "$12.5K";
     tickFormat("de-DE", …).resolvedOptions(): locale "de-DE", notation "compact";
     an axisFormat is used as given */
});
it("falls back to the theme's light values", () => {
  /* reading ../styles/tokens.css: chartColors[n − 1] is `var(--chart-<n>, <:root value>)` for n = 1…5 */
});
it("keeps only number fields as series keys", () => {
  expectTypeOf<NumericKey<{ a: number; b: string; c?: number | null }>>().toEqualTypeOf<"a" | "c">();
});
```
```ts
// scripts/registry/lib.test.ts
it("brings all five chart tokens with a source that reads one", () => {
  /* cssVarsFor('style={{ color: "var(--chart-3, oklch(0.65 0.13 82))" }}', tokens): light and dark each hold
     chart-1…chart-5, with the fixture's values */
});
it("brings no chart tokens for another chart custom property", () => {
  expect(cssVarsFor("--chart-color: red", tokens)).toBeUndefined();
});
```
- [ ] **Step 2: Watch them fail**
  - `npx vitest run --project ui tokens chart-utils`. Expected: FAIL, with "--chart-1 in :root" undefined and `chart-utils` not resolving.
  - `npx vitest run --project scripts registry/lib`. Expected: FAIL in "brings all five chart tokens with a source that reads one".
- [ ] **Step 3: Implement** the tokens, `theme.css`, `chart-utils.ts`, the `cssVarsFor` rule and the barrel line.
- [ ] **Step 4:** Rerun Step 2's commands. Expected: PASS. The token rows pass at once (R4). The lowest is light `chart-3` against `background`, at 3.19.
- [ ] **Step 5: Ship**
  - **check-dist:**
    - Add `ChartSeries` and `NumericKey` to `api`.
    - Run `npm run build`. Expected: FAIL `dist/index.d.ts does not export ChartSeries`, because the reader skips `export type { … }`.
    - Widen the reader to `/export\s*(?:type\s*)?\{([^}]*)\}/g`, and move both directive checks onto `startsWithUseClient`.
    - Run `npm run build` again. Expected: `dist ok`.
  - **Registry:**
    - Add the `chart-utils` item.
    - The theme's description becomes "The default Glowyx UI colours and radius for light and dark mode, including the success, warning, info, glow and chart tokens."
  - **check.ts:**
    - The token loop over `src/index.css` gains `"chart-1"`…`"chart-5"`. Its comment adds that chart-utils must bring the chart colours.
    - `src/lib/chart-utils.ts` exists, and `startsWithUseClient` is false for it.
    - The comment on the `use-part` assertion says it holds because shadcn 4.24.1 keeps `"use client";` under `rsc: false`. If it fails, the CLI dropped the directive, and copied hooks would break in server components.
  - **Prove the token check can fail:**
    - Drop the chart rule from `cssVarsFor`, and run `npm run registry:check`. Expected: FAIL `src/index.css: lacks --chart-1`.
    - Restore the rule.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit,** pushing after each:
  - `Add the chart colour tokens`
  - `Add chart utils`
  - `Bring the chart tokens with any item that reads them`
  - `Read type-only exports and commented directives in check-dist`

  Then open the draft PR:
  ```bash
  gh pr create --draft --base main --head glowyx-ui-charts-dashboard --title "Charts and dashboard (milestone 5)"
  ```
  The body is a summary, plus a checklist of the four charts, the block and its docs page. It has no AI attribution.
- [ ] **Step 8: Recheck the parts the block uses,** now that milestone 4 is on `main` (design §10). This plan was written against milestone 4's last fix round, so compare what Task 8 consumes with the code:
  - Avatar's `size` (`"sm" | "md" | "lg"`), Badge's `variant` values and its `data-variant`
  - the Table parts and the `table-container` slot, and Progress, ProgressLabel and ProgressValue
  - ScrollArea, Skeleton, Toggle and ToggleGroup, and Card's parts

  Record any difference in the ledger, so the controller updates Task 8 before it starts.

---

### Task 2: The shared chart parts

**Files:**
- Create: `packages/ui/src/components/charts/chart-parts.tsx`, `chart-parts.test.tsx`
- Modify: `registry.json`, `scripts/registry/check.ts`, `scripts/registry/fixture/src/main.tsx`

**Interfaces:**
- Consumes:
  - Task 1's chart-utils
  - `popupClasses` from `../../lib/popup-styles.js`
  - in tests, Dialog and its parts from `../ui/dialog.js`
- Produces, internal to the charts and not in the barrel:
```ts
/** locale ?? ("en-US" until hydration ends, then undefined): useSyncExternalStore(subscribeNothing, () => true, () => false). */
export function useChartLocale(locale: Intl.LocalesArgument | undefined): Intl.LocalesArgument;
export interface ChartSeriesView { key: string; label: string; color: string }   // color already resolved
/** The series' line sample (lineDashes) or fill (barFills), aria-hidden. */
export function ChartSwatch(props: { swatch: "line" | "bar"; index: number; color: string }): React.ReactElement;
/** A ul of swatches and names, aria-hidden, wrapping long names; slot is its data-slot, e.g. "bar-chart-legend". */
export function ChartLegend(props: { slot: string; series: readonly ChartSeriesView[]; swatch: "line" | "bar" }): React.ReactElement;
export interface ChartMarksView {
  active: number | null;                               // the row the cursor or pointer is on, or null
  ticks: readonly { value: number; y: number }[];      // y in percent from the top
  y(value: number): number;                            // percent from the top
  x(index: number): number;                            // xPercent(index, rows.length, mode)
}
export interface CartesianChartProps {
  chart: "line-chart" | "bar-chart";                   // the data-slot prefix of every part it renders
  mode: "point" | "band";
  label: string;
  description?: string;
  descriptionId: string;                               // from the chart's useId; the root's aria-describedby uses it too
  rows: readonly string[];                             // String(row[index]) for each row
  series: readonly ChartSeriesView[];
  values: readonly (readonly (number | null)[])[];     // values[series][row]
  formatValue(value: number): string;                  // the tooltip, the value text and the table
  formatTick(value: number): string;                   // the y axis
  legend: boolean;
  swatch: "line" | "bar";
  indexLabel: string;
  noValueLabel: string;
  emptyLabel: string;
  children(view: ChartMarksView): React.ReactNode;     // the chart's own marks, drawn inside the plot
}
/** Everything inside a Line or vertical Bar root: legend, plot, x axis, description and table. */
export function CartesianChart(props: CartesianChartProps): React.ReactElement;
```
- **What CartesianChart renders, in DOM order:**
  - `<chart>-legend`, when `legend` is true and there is data.
  - `<chart>-plot`, the drawing area: `@container/plot relative min-h-0 flex-1 touch-pan-y rounded-md has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring`, with top room for the top tick label.
    - The gutter is `calc(<n>ch + 0.5rem)`, where n is the longest tick label's length plus 1, so it needs no measuring. CartesianChart sets it as `--chart-gutter` on the plot and on the x axis, which both take `ml-(--chart-gutter)`.
    - The plot holds, in order:
    - `<chart>-y-axis`, which sits in the gutter, absolutely at the plot's left (`right-full`, `w-(--chart-gutter)`, with the 0.5rem as its end padding). It holds a `<chart>-tick` per tick.
      - Each tick is a full-gutter-width block at `top: y%` with `translate: 0 -50%`: `text-right whitespace-nowrap tabular-nums text-muted-foreground`.
      - Because each tick fills the gutter, a label too long for it overflows its own box, and `scrollWidth > clientWidth` catches that.
    - The chart's `children(view)`.
    - `<chart>-cursor`: an `sr-only` `<input type="range">`, with:
      - `aria-label={label}`, `min=0`, `max=n−1`, `step=1`, `dir="ltr"`, no `name`, and `aria-describedby` set to the description id
      - value: the active row, or the latest when none is active
      - `aria-valuetext` such as "Fri: This week $1720, Last week $1650", with `noValueLabel` for a gap
    - `<chart>-tooltip`, only while a row shows. It is `aria-hidden`.
      - Its surface is `rounded-lg border border-border bg-popover text-popover-foreground`, `popupClasses.shadow`, `pointer-events-none`, `max-w-[min(16rem,100%)]`, and `wrap-break-word`.
      - A `font-medium` header holds the row. A row per series holds its `ChartSwatch`, its label and its value, `tabular-nums` and end-aligned.
  - `<chart>-x-axis`, `relative` and one line high, under the plot and aligned with it, holding a `<chart>-x-label` per row.
    - Each label is absolutely placed at `left: x%` with `-translate-x-(--chart-x)`. It is `truncate whitespace-nowrap text-muted-foreground`, capped at `max-w-[calc(100%*var(--chart-label-slot)-8px)]`.
    - The axis sets `--chart-label-slot` from `labelSlot`.
    - Labels off the stride carry `data-hidden` and `invisible`, so they keep a box to measure.
    - The axis gains `data-measured` after its first measurement.
  - `<chart>-description`: `<p className="sr-only" id={descriptionId}>`, when given.
  - `<chart>-table`: `<table className="sr-only">`.
    - `<caption>{label}</caption>`.
    - A header row: a `th scope="col"` for `indexLabel`, then one per series label.
    - A row per data row: a `th scope="row"`, then the formatted values, with `noValueLabel` for gaps.
- **The cursor's behaviour,** in an internal `useChartCursor` hook (design §5.1):
  - **Focus** selects the latest row. The input's own `onChange` covers the arrows, Home and End, and touch screen readers' swipes.
  - **Page Up and Page Down** move ± `Math.max(1, Math.round(n / 10))`, clamped, and call `preventDefault`.
  - **Escape, while the tooltip shows,** hides it, with `preventDefault` and `stopPropagation`.
    - With nothing showing, Escape bubbles, so a dialog around the chart closes.
    - The next other key, or a pointer move, shows the tooltip again.
  - **Pointer move,** for any pointer type, selects `indexAt` of the pointer's fraction across the plot's `getBoundingClientRect()`.
  - **Leaving the plot:**
    - A mouse or pen leaving hides the tooltip unless the input has focus.
    - A touch leaving keeps it. While a touch selection shows, a document `pointerdown` outside the plot hides it.
  - **Blur** hides the tooltip unless a mouse is over the plot.
  - **Rows shrinking:** the active row is clamped to `n − 1`. With no rows, nothing is active.
- **Placement,** by the plot's own width, so the design's 28rem holds exactly:
  - Below `@md/plot`, the tooltip runs along the top at `left: x%` with `-translate-x-(--chart-x)`.
  - At `@md/plot` and up, it sits beside the guide on the roomier side (`data-side`). Its max width is capped to that side's room, so it never leaves the plot.
- **Thinning:**
  - The server shows `labelledIndices(n, serverStride(n))`.
  - In an effect, a ResizeObserver watches the x axis. Its callback reads the axis's `clientWidth` and each label's `scrollWidth`, and sets `fitStride(…)` unless that returns null.
  - The chart reads layout nowhere else.
- **Empty:** when no value is finite, the plot holds `emptyLabel`, centred in `text-sm text-muted-foreground`. There is no legend, cursor, x axis or table.
- If Biome flags the plot's pointer handlers, ignore that line with the reason "Pointer hover mirrors the data cursor, which keyboard users reach".

- [ ] **Step 1: Write the failing tests**
```tsx
// chart-parts.test.tsx. Harness(props): <figure aria-label="Revenue"> around <CartesianChart chart="line-chart" mode="point"
//   label="Revenue" descriptionId="d" rows={["Mon", "Tue", "Wed", "Thu", "Fri"]}
//   series={[{ key: "now", label: "This week", color: "red" }, { key: "before", label: "Last week", color: "blue" }]}
//   values={[[1840, 1610, null, 2010, 1720], [1610, 1500, 1700, 1900, 1650]]} formatValue={(v) => `$${v}`}
//   formatTick={(v) => `$${v}`} legend swatch="line" indexLabel="Day" noValueLabel="No data" emptyLabel="No data"
//   {...props}>{() => null}</CartesianChart>. rows30: "Day 1"…"Day 30".
it("reads every value in a table named by label", () => {
  /* getByRole("table", { name: "Revenue" }); columnheaders Day, This week, Last week; rowheaders Mon…Fri;
     the Wed row reads "No data" for This week */
});
it("hides the legend, axes and tooltip from assistive tech", () => {
  /* focused: [data-slot=line-chart-legend], -y-axis, -x-axis and -tooltip each have aria-hidden "true" */
});
it("is one tab stop, named by label, that starts at the latest point", () => {
  /* one slider, name "Revenue", min "0", max "4"; focus: aria-valuetext "Fri: This week $1720, Last week $1650",
     and the tooltip shows "Fri" */
});
it("moves with the input's value, as the browser's arrows, Home and End set it", () => {
  /* fireEvent.change(slider, { target: { value: "1" } }): aria-valuetext starts "Tue:", the tooltip shows "Tue" */
});
it("reads noValueLabel for a gap", () => {
  /* value 2: "Wed: This week No data, Last week $1700"; noValueLabel="—" reads "Wed: This week —, …" */
});
it("jumps a tenth of the points with Page Up and Page Down, at least one", () => {
  /* five rows, from Fri: PageDown → Thu; four more → Mon (clamped); PageUp → Tue. rows30 from Day 30: PageDown → Day 27 */
});
it("hides the tooltip on Escape until the next key", () => {
  /* focus, Escape: no [data-slot=line-chart-tooltip], the slider keeps focus; keyDown ArrowLeft: the tooltip is back */
});
it("hides its tooltip on Escape without closing a surrounding dialog", async () => {   // Review Focus 3
  /* <Dialog defaultOpen><DialogContent><DialogTitle>Sales</DialogTitle><Harness /></DialogContent></Dialog>:
     focus the slider; user.keyboard("{Escape}"): no tooltip, getByRole("dialog") still there;
     user.keyboard("{Escape}") again: waitFor queryByRole("dialog") to be null */
});
it("follows a pointer to the nearest point, and hides when it leaves", () => {
  /* plot getBoundingClientRect stubbed to { left: 0, width: 400 }: pointerMove clientX 210 → "Wed";
     mode="band" → "Wed" (floor 2.6); pointerLeave (pointerType "mouse") → no tooltip */
});
it("keeps a touch's tooltip after the finger lifts, until a press elsewhere", () => {   // Review Focus 2
  /* pointerDown + pointerMove (pointerType "touch") at clientX 100 → "Tue"; pointerLeave (touch): still "Tue";
     pointerDown on document.body: no tooltip */
});
it("lets the page scroll vertically over the plot", () => {   // Review Focus 2
  /* [data-slot=line-chart-plot] has class touch-pan-y */
});
it("keeps the cursor on a real point when the data shrinks", () => {   // Review Focus 1
  /* focus (Fri, index 4); rerender with two rows: max "1", value "1", aria-valuetext starts "Tue:", the tooltip shows "Tue";
     rerender with no rows: no slider, "No data" shows */
});
it("keeps the server's labels without ResizeObserver", () => {
  /* vi.stubGlobal("ResizeObserver", undefined), rows30: the labels without data-hidden read Day 5, 10, 15, 20, 25, 30 */
});
it("thins its labels to fit once it measures", () => {
  /* a ResizeObserver stub that keeps its callback; 11 rows, so the server shows labels 1, 3, 5, 7, 9 and 11; each label's
     scrollWidth 40 (Element.prototype getters spied, as Table's tests do). The callback in act, with the x axis's
     clientWidth 1000: all 11 show. Again at 200: labels 3, 7 and 11 show */
});
it("thins its labels once a hidden chart gets a width", () => {   // Review Focus 4
  /* as above, but the first callback sees clientWidth 0: labels 1, 3, 5, 7, 9 and 11 stay; the next sees 200: 3, 7 and 11 */
});
it("shows emptyLabel, with no cursor, legend or table, without data", () => {
  /* every value null: text "No data"; no slider, table or legend; emptyLabel="Nothing yet" renames it */
});
it("hydrates without a mismatch in another locale", () => {
  /* the shared procedure, on a harness that prints new Intl.NumberFormat(useChartLocale(undefined)).format(1840) */
});
it("has no axe violations", async () => {
  /* the harness with data, with no data, with one row, and with the slider focused */
});
```
- [ ] **Steps 2–4:** follow the recipe, with `npx vitest run --project ui chart-parts`. There is no barrel line.
- [ ] **Step 5: Ship**
  - **Registry:** `chart-parts`, placed right after `aurora`. Tasks 3–6 insert each chart before it.
    - type `registry:component`, title "Chart parts"
    - description "The data cursor, legend, axes, tooltip and hidden table that Line Chart and Bar Chart share."
    - file `packages/ui/src/components/charts/chart-parts.tsx`, of type `registry:ui`, so it lands beside the charts
  - **check.ts:** `src/ui/chart-parts.tsx` starts with `"use client"` (`startsWithUseClient`), and imports `@/lib/chart-utils` and `@/lib/popup-styles`.
  - **Registry fixture:** `main.tsx` imports `useChartLocale` from `@/ui/chart-parts`, and calls it in a small component it renders. check.ts step 5c needs every `src/ui` file imported.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit** `Add the shared chart parts`. Then push.

---

### Task 3: Line Chart

**Files:**
- Create: `packages/ui/src/components/charts/line-chart.tsx`, `line-chart.test.tsx`
- Create: `apps/docs/src/examples/line-chart-basic.tsx`, `line-chart-comparison.tsx`, `line-chart-gaps.tsx`
- Modify: `apps/docs/src/content/types.ts`, `components.ts`, `components.test.ts`
- Modify: `apps/docs/src/app/docs/components/[slug]/page.tsx`, `apps/docs/src/app/docs/getting-started/page.tsx`, `apps/docs/e2e/smoke.spec.ts`
- Modify: the shipping files, with `packages/ui/e2e/prebuilt-styles.spec.ts` and `packages/ui/e2e/fixture/main.tsx`

**Interfaces:**
- Consumes:
  - `CartesianChart`, `ChartSeriesView` and `useChartLocale` (Task 2)
  - chart-utils (Task 1)
  - `usePart` and `PartProps`
- Produces:
```ts
export interface LineChartSeries<K extends string = string> extends ChartSeries<K> { area?: boolean }
export interface LineChartOwnProps<T extends object> {
  data: readonly T[]; index: keyof T & string; series: readonly LineChartSeries<NumericKey<T>>[];
  label: string; description?: string;
  curve?: "smooth" | "linear";     // default "smooth"
  legend?: boolean;                // default series.length > 1
  format?: Intl.NumberFormatOptions; axisFormat?: Intl.NumberFormatOptions; locale?: Intl.LocalesArgument;
  indexLabel?: string; noValueLabel?: string; emptyLabel?: string;
}
export type LineChartProps<T extends object> = LineChartOwnProps<T> & Omit<PartProps<"figure">, "children">;
export const LineChart: <T extends object>(props: LineChartProps<T> & React.RefAttributes<HTMLElement>) => React.ReactNode;
```
- **The root, "line-chart":** a `figure` with `aria-label={label}` and `aria-describedby`, and the root classes from the Global Constraints. A caller's `aria-labelledby` wins by the accessible-name rules. Its children are `CartesianChart chart="line-chart" mode="point" swatch="line"`.
- **The marks, in order:**
  - `line-chart-svg`: `absolute inset-0 size-full overflow-visible`, `aria-hidden`. In it:
    - a `line-chart-grid` line per tick, `stroke-border`. The zero line takes `data-zero` and `stroke-foreground/30` when the domain has negatives.
    - a `linearGradient` per area series. Its id comes from `useId`, and it runs from the series colour at 24% at the top to 0 at the base.
    - a `line-chart-area` per area series, filled from its gradient down to `y(0)`
    - a `line-chart-line` path per series, whose `d` holds a subpath per run of two or more values. Each takes `fill-none stroke-2 stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]`, the dash array from `lineDashes`, and round caps for series 3.
  - `line-chart-point`: for a value alone between gaps, a `size-1.5 rounded-full bg-(--chart-color)` dot.
  - While a row is active:
    - `line-chart-guide`: `w-px bg-foreground/20` at its x.
    - a `line-chart-dot` per series that has a value there: `size-2.5 rounded-full bg-(--chart-color)`, with a 2px `card` ring and a 6px halo of the colour at 20%.
    - Both take `forced-colors:bg-[CanvasText]`.
- `curve="smooth"` uses `smoothSegments` through `linePath` and `areaPath`. `"linear"` uses straight segments.

- [ ] **Step 1: Write the failing tests**
```tsx
// line-chart.test.tsx. visits: Mon…Fri { day, now, before } with one gap; series [{ key: "now", label: "This week", area: true },
// { key: "before", label: "Last week" }]; label "Revenue"; format { style: "currency", currency: "USD", maximumFractionDigits: 0 }.
it("names the figure, its cursor and its table by label, and describes them", () => {
  /* getByRole("figure", { name: "Revenue" }); slider and table named "Revenue"; description="Up 12% on last week"
     is the figure's and the slider's aria-describedby text; with <h2 id="t">Sales</h2> and aria-labelledby="t" the figure is "Sales" */
});
it("draws each series in its colour and line style", () => {
  /* the lines' style has --chart-color var(--chart-1, oklch(0.5 0.22 265)) then var(--chart-2, oklch(0.59 0.17 38));
     series 2 has stroke-dasharray "6 4", series 3 "2 3" with stroke-linecap "round"; a sixth series repeats the first's colour
     and dash; color: "var(--muted-foreground)" wins over the default; each line, area and dot has data-series set to its key */
});
it("fills an area from its own gradient", () => {
  /* the area's fill is url(#<id>) of a linearGradient in the same svg; two charts on a page use different ids */
});
it("splits the line at gaps, and draws a lone point as a dot", () => {
  /* [1, null, 3, 4, null, 6, null]: the line's d holds one M, for the run 3, 4; two line-chart-point dots stand for 1 and 6 */
});
it("fills areas to zero, with a stronger zero line, when values go negative", () => {
  /* values −20…40: the grid line with data-zero has class stroke-foreground/30; the area closes at y(0);
     all-positive data: no data-zero line */
});
it("draws a smooth line or a straight one", () => {
  /* default: the path holds "C"; curve="linear": no "C" */
});
it("shows a legend only for more than one series", () => {
  /* one series: no [data-slot=line-chart-legend]; two: the legend lists both names; legend={false} hides it */
});
it("renames its built-in text", () => {
  /* indexLabel="Weekday" heads the table's first column; the default is "day"; noValueLabel and emptyLabel too */
});
it("only takes a number field as a series key", () => {
  // @ts-expect-error "day" holds strings
  render(<LineChart data={[{ day: "Mon", visits: 3 }]} index="day" series={[{ key: "day", label: "Day" }]} label="x" />);
});
it("hydrates without a mismatch in another locale", () => { /* the shared procedure, with visits */ });
// Shared tests:
//   className="h-80" replaces h-64; ref is the figure
//   data-slot: the exact list for visits with a description, resting, then focused (guide and dots added)
//   SSR: the HTML holds <figure, the caption "Revenue", "$1,840" and at most six x labels without data-hidden, the latest included
//   axe: with data, none and one value, and with the slider focused (R5)
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `line-chart`, title "Line Chart", description "A trend over an ordered axis, with up to five series, any of which can fill the area beneath it."
  - **check.ts:** `src/ui/line-chart.tsx` imports `@/ui/chart-parts`, `@/lib/chart-utils` and `@/hooks/use-part`.
  - **Docs groundwork:**
    - `types.ts`:
      - `Category` gains `"charts"`, and `categoryTitles.charts` is "Charts and dashboard", last.
      - `ComponentDoc` gains `notes?: { id: string; title: string; text: string }[]`, "Sections shown after Usage, in order."
    - `components.ts`:
      - `PartElement` gains `"figure"`.
      - Each chart's first note is "Size and layout" (`id: "layout"`), from design §5.8. It says:
        - the chart's default size, and how `className` changes it
        - for Line, Bar and Donut, that a chart lays itself out by its own width, so in a flex row it needs `flex-1` or a width
        - that plots don't mirror in right-to-left pages, while the legend, tooltip, tables and horizontal bars follow the page
      - `chartColoursNote` is `{ id: "chart-colours", title: "Chart colours", text }`, with this exact text: "Charts draw their series in five colour tokens, --chart-1 to --chart-5. The Glowyx theme sets each one in light and dark mode at 3:1 or more against the card, background and popover colours, and adding a chart brings them. If your app already defines shadcn's chart tokens, the CLI keeps yours: check each at 3:1 against the surface your charts sit on."
      - `chartRows` holds the rows Line, Bar and Donut share (below).
    - `[slug]/page.tsx` renders each note as `<Section id={note.id} title={note.title}><P>{note.text}</P></Section>`, after Usage.
    - Getting started: after the theme command in "Copy with the shadcn CLI", a `P` holds the same note, with the token names in `InlineCode`.
    - Nav: run `npx vitest run --project docs` with the entry added. Expected: FAIL in "groups components under the spec's category names, in the spec's order". Add "Charts and dashboard" after "Background effects" in that test.
    - New test: "gives every chart page its layout and chart colours notes". Every `charts` doc's note ids are `["layout", "chart-colours"]`, and its last note is `chartColoursNote`.
  - **Docs entry:** slug `line-chart`, imports `["LineChart"]`. The usage is a `Visitors` function charting three days.
  - **Docs examples,** each with `locale="en-US"` and `className="w-full max-w-xl"`:
    - `line-chart-basic`: "Visitors per day", 14 rows "1 Dec"…"14 Dec", one series.
    - `line-chart-comparison`: revenue this week against last week, Mon–Sun, in USD.
      - This week has `area`. Last week has `color: "var(--muted-foreground)"`, and is dashed as series 2.
    - `line-chart-gaps`: "Net subscribers per day", 14 rows with `curve="linear"`. Two days are missing, one day sits alone between gaps, and three values are negative.
  - **Docs props:**
    - The LineChart table is `PropDocs<LineChartOwnProps<object>>`, with `renderNote("figure")`. Rows not shared:
      - `data`, `readonly T[]`: "One row per point, in the order they are drawn. The chart never sorts. It is built for up to a few hundred rows, so aggregate larger data first."
      - `index`, `keyof T & string`: "The field that names each row: shown as written on the x axis, in the tooltip and in the table. Format dates yourself, because there is no time scale."
      - `series`, `LineChartSeries[]`: "The number fields to draw, one line each, up to five. Their order sets the legend, the colours and the line styles. Past five they repeat, and the chart gets hard to read."
      - `curve`, default `"smooth"`: "smooth passes through every point without overshooting; linear joins them with straight lines."
      - `legend`, default "more than one series": "Shows the series' names above the plot."
      - `axisFormat`, default "format, compact, at most one decimal": "How the y axis writes its ticks."
    - `chartRows`:
      - `label`, `emptyLabel` and `noValueLabel`, as the Global Constraints say.
      - `description`: "What the chart shows, read after its name."
      - `format`: "How values are written as text, such as { style: "currency", currency: "USD" }."
      - `locale`, default "the visitor's": "The language numbers are written in. Without it they are in US English until the page hydrates, then in the visitor's language. Pass it to keep numbers in one language from the first paint."
      - `indexLabel`, default "the index field's name": "Header of the table's first column."
    - The "LineChart series" table is `PropDocs<LineChartSeries>`:
      - `key`: "The number field this series draws."
      - `label`: "Its name in the legend, tooltip, data cursor and table."
      - `color`, default `var(--chart-<n>)`: "Any CSS colour. Keep it at 3:1 against the surface the chart sits on."
      - `area`, default `false`: "Fills the area under the line, fading to its base."
  - **Keyboard** (design §8):

    | Keys | Action |
    |---|---|
    | Tab | Moves to the plot, at the latest point. |
    | Arrow Right or Arrow Up | Moves to the next point. |
    | Arrow Left or Arrow Down | Moves to the previous point. |
    | Page Up or Page Down | Jumps a tenth of the points. |
    | Home or End | Moves to the first or last point. |
    | Escape | Hides the tooltip. |

  - **Accessibility:** "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from point to point, and screen readers read each point's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, line style and legend order, never in colour alone. Without locale, numbers are in US English until the page hydrates, then in the visitor's language."
  - **Motion:** "Nothing animates in. The tooltip follows the pointer at once."
  - **Smoke test:** "the line chart example reads each point with the arrow keys". Add a local `tabTo` helper like the prebuilt spec's.
```ts
await page.goto("/docs/components/line-chart/");
const cursor = page.getByRole("slider", { name: "Visitors per day" });
await tabTo(page, cursor);
const latest = (await cursor.getAttribute("aria-valuetext")) ?? "";
await page.keyboard.press("ArrowLeft");
await expect(cursor).not.toHaveAttribute("aria-valuetext", latest);
await page.keyboard.press("Home");
await expect(cursor).toHaveAttribute("aria-valuetext", /^1 Dec: /);
await page.keyboard.press("End");
await expect(cursor).toHaveAttribute("aria-valuetext", latest);
await expect(page.locator("[data-slot=line-chart-tooltip]").first()).toBeVisible();
```
  - **check-dist:** `LineChart`, `LineChartOwnProps`, `LineChartProps`, `LineChartSeries`
  - **Prebuilt fixture:**
    - Move the long-word comment back above `longUrl`.
    - Add `<div data-testid="line-chart" style={{ width: "100%" }}>` holding a LineChart of 30 rows, "Week 1"…"Week 30".
      - Two series, in USD thousands. One has `area`; the other has one missing week.
      - `label="Sales by week"`, `locale="en-US"`.
  - **Prebuilt helper:** `open(page, host, options?: { resizeObserver?: "live" | "inert" })`. When inert, it runs `page.addScriptTag({ content: "window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };" })` before the fixture script.
  - **Prebuilt checks:**
```ts
test("a line chart stretches to its container without distorting its lines", async ({ page }) => {
  /* 1280px: [data-slot=line-chart-svg]'s box equals the plot's (±0.5), and the plot's right edge the container's;
     each line's computed vector-effect is "non-scaling-stroke" and stroke-width "2px";
     each visible x label lies inside the x axis (±0.5) */
});
for (const resizeObserver of ["live", "inert"] as const) {
  test(`chart labels never overlap or leave the chart, at 320 and 1280px, in any font (${resizeObserver})`, async ({ page }) => {
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, host, { resizeObserver });
      for (const chart of ["line-chart"]) {   // Task 4 adds "bar-chart"
        const root = page.getByTestId(chart);
        const axis = root.locator(`[data-slot=${chart}-x-axis]`);
        if (resizeObserver === "live") await expect(axis).toHaveAttribute("data-measured", "");
        /* visible labels sorted by left: each right ≤ the next left + 0.5; each inside the axis (±0.5);
           live: each fits uncut (scrollWidth ≤ clientWidth + 1).
           every [data-slot=<chart>-tick] fits the gutter: scrollWidth ≤ clientWidth */
      }
    }
  });
}
test("the data cursor takes one tab stop, rings the plot, and its tooltip stays inside the plot from the first point to the last", async ({ page }) => {
  /* at 320 and 1280px: Escape; tabTo the line chart's slider; ring(plot).ringAlpha is 1;
     after each of Home, ArrowRight and End, the tooltip's box lies inside the plot's (±0.5);
     Escape hides it; one more Tab leaves the chart (activeElement is outside the root) */
});
```
  - **Seen failing:**
    - The first check: drop `[vector-effect:non-scaling-stroke]`.
    - The second: drop the label max-width class. The inert run fails at 320px in any font.
    - The third: drop the narrow tooltip's `-translate-x-(--chart-x)`.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Line Chart`, `Document Line Chart`, `Check Line Chart in the prebuilt styles`. Then push.

---

### Task 4: Bar Chart

**Files:**
- Create: `packages/ui/src/components/charts/bar-chart.tsx`, `bar-chart.test.tsx`
- Create: `apps/docs/src/examples/bar-chart-basic.tsx`, `bar-chart-grouped.tsx`, `bar-chart-horizontal.tsx`, `bar-chart-negative.tsx`
- Modify: `packages/ui/src/styles/tokens.test.ts`, the shipping files

**Interfaces:**
- Consumes: as Task 3, plus `ChartLegend` for the horizontal list
- Produces:
```ts
export interface BarChartOwnProps<T extends object> {
  data: readonly T[]; index: keyof T & string; series: readonly ChartSeries<NumericKey<T>>[];   // one to three
  label: string; description?: string;
  orientation?: "vertical" | "horizontal";   // default "vertical"
  legend?: boolean;                          // default series.length > 1
  format?: Intl.NumberFormatOptions; axisFormat?: Intl.NumberFormatOptions /* vertical only */; locale?: Intl.LocalesArgument;
  indexLabel?: string; noValueLabel?: string; emptyLabel?: string;
}
export type BarChartProps<T extends object> = BarChartOwnProps<T> & Omit<PartProps<"figure">, "children">;
export const BarChart: <T extends object>(props: BarChartProps<T> & React.RefAttributes<HTMLElement>) => React.ReactNode;
```
- **Vertical:** the root is as Line's, rendering `CartesianChart chart="bar-chart" mode="band" swatch="bar"`. The marks:
  - `bar-chart-grid`: an svg of gridlines, as Line's grid, with the same `data-zero` rule.
  - `bar-chart-band`, while a category is active: its full band in `bg-foreground/2`, behind the bars.
  - A `bar-chart-group` per row: `absolute inset-y-0 flex items-end justify-center gap-[2px]`, with `left` = `(i + 0.1) / n` and `width` = `0.8 / n`. It holds a `bar-chart-bar` per series that has a value, in legend order:
    - A flex item, `relative min-w-0.5 max-w-12 flex-1`, so the group sets its width and gaps.
      - Its inline `height` runs from `y(0)` to `y(value)`, in percent.
      - Its inline `bottom` lifts it to the zero line, or to its value when negative. A relative box's percent `bottom` reads the group's height.
    - `data-sign="positive" | "negative"` and `data-series`. The value end takes `rounded-t-[calc(var(--radius)/4)]`, or `rounded-b-[calc(var(--radius)/4)]` when negative.
    - Its fill is `barFills[index % 3]`.
    - `forced-colors:border forced-colors:border-[CanvasText]`.
    - `transition-[height,bottom] duration-150 motion-reduce:transition-none`.
- **Horizontal:** no cursor, tooltip or hidden table. The root `bar-chart` holds:
  - `bar-chart-legend` (`ChartLegend`, when more than one series)
  - `bar-chart-list`, a `list-none` `ul` with a `bar-chart-row` `li` per row. Each row holds:
    - `bar-chart-row-label`: `line-clamp-2 wrap-break-word min-w-0 text-start`
    - per series, a `bar-chart-bar` (`aria-hidden`, with `data-series`) and a `bar-chart-value`. With more than one series, the value is preceded by an `sr-only` series name.
  - `bar-chart-description`, when given.
  - At the root's `@md` and up, a row is a grid: a 6–12rem label column, the bars, then an end-aligned value column. Narrower, the label sits above the bars.
  - A bar's `margin-inline-start` and `width` are percentages of its column, over the span from the lowest value (or 0) to the highest (or 0). So every bar starts or ends at the zero point.
    - A positive bar rounds its end with `rounded-e-[calc(var(--radius)/4)]`. A negative one grows toward the start, and rounds its start with `rounded-s-[calc(var(--radius)/4)]`.
    - Bars take `transition-[margin-inline-start,width] duration-150 motion-reduce:transition-none`.
  - The root grows with its rows, with no `h-64`.

- [ ] **Step 1: Write the failing tests**
```tsx
// bar-chart.test.tsx. customers: Jan…Jun { month, new, returning }, one month missing "returning", one negative "new".
it("steps category by category, reading every series", () => {
  /* slider max "5"; focus: aria-valuetext "Jun: New 120, Returning 85" */
});
it("rises from zero, and hangs a negative bar below it, rounded at its value end", () => {
  /* with y from niceTicks and yPercent: a positive bar has data-sign "positive", style.bottom `${100 − y(0)}%`,
     style.height `${y(0) − y(value)}%` and class rounded-t-[calc(var(--radius)/4)]; the negative one has data-sign
     "negative", style.bottom `${100 − y(value)}%` and class rounded-b-[calc(var(--radius)/4)] */
});
it("gives each series a fill: solid, outlined, then hatched", () => {
  /* series 1–3 carry barFills[0], [1], [2], and data-series their keys; a fourth repeats [0] */
});
it("bands the active category", () => {
  /* focus: one [data-slot=bar-chart-band] with class bg-foreground/2, at the latest band */
});
it("leaves a missing bar out, and reads noValueLabel", () => {
  /* that group holds one bar; its table cell and aria-valuetext read "No data" */
});
it("draws one row as one centred group, its bars at most 3rem wide", () => {
  /* one row: the group's left "10%" and width "80%"; each bar has class max-w-12 */
});
it("lists every row's label and value as text, with no cursor or tooltip, when horizontal", () => {
  /* orientation="horizontal": getByRole("list") with a listitem per row; each value's text is visible; no slider; no table */
});
it("names each value's series, visually hidden, when horizontal with more than one series", () => {
  /* two series: each value is preceded by a .sr-only span holding its series label; one series: no such span */
});
it("grows a negative horizontal bar toward the start", () => {
  /* its data-sign is "negative", and its margin-inline-start plus its width reach the zero point */
});
it("keeps long horizontal labels to two lines, with the full text in the page", () => {
  /* the label has class line-clamp-2, and textContent the whole name */
});
it("hydrates without a mismatch in another locale", () => { /* the shared procedure */ });
// Shared tests: className and ref; the data-slot lists for vertical (resting, then focused) and horizontal; SSR; axe
//   (vertical: data, none, one value, focused; horizontal: data)
```
```ts
// tokens.test.ts
it("chart marks keep 3:1 on the band behind the active category", () => {
  /* read bar-chart.tsx: its one bg-foreground/<n> class (expect exactly one match) gives the percent. For each mode and
     each of background, card and popover, blend foreground at that percent over the surface (sRGB, as the progress test
     does); every chart-n against that band ≥ 3 */
});
```
- [ ] **Steps 2–4:** follow the recipe.
  - The band test fails at 3%: light `chart-3` reaches only 2.997 against `background`.
  - At 2% the lowest is 3.059 (light `chart-3` on `background`). In dark mode the lowest is 3.970 (`chart-5` on `popover`).
- [ ] **Step 5: Ship**
  - **Registry:** `bar-chart`, title "Bar Chart", description "Bars that compare categories or periods, as columns or as ranked rows."
  - **check.ts:** `src/ui/bar-chart.tsx` imports `@/ui/chart-parts` and `@/lib/chart-utils`.
  - **Docs entry:** slug `bar-chart`, imports `["BarChart"]`. The usage is an `OrdersByDay` function.
  - **Docs examples,** with `locale="en-US"`; vertical ones take `className="w-full max-w-xl"`:
    - `bar-chart-basic`: orders by weekday.
    - `bar-chart-grouped`: new and returning customers, Jul–Dec.
    - `bar-chart-horizontal`: top pages by views, five long page titles, in `w-full max-w-lg`.
    - `bar-chart-negative`: profit by month in USD, with two losing months.
  - **Docs props:**
    - The BarChart table is `PropDocs<BarChartOwnProps<object>>`, with `chartRows` and `renderNote("figure")`. Its rows read as Line's, with "bar" for "point", plus:
      - `series`: "The number fields to draw, one bar in each group, up to three. Their order sets the legend, the colours and the fills. Past three they repeat, and the chart gets hard to read."
      - `orientation`, default `"vertical"`: "Columns over categories or time, or horizontal rows for ranked items with long names."
      - `axisFormat`: "How the y axis writes its ticks. Vertical only."
    - "BarChart series" is `PropDocs<ChartSeries>`: `key`, `label` and `color`, as Line's.
  - **Keyboard:** Task 3's table with "bar" for "point":
    - "Moves to the plot, at the latest bar."
    - "Moves to the next bar." and "Moves to the previous bar."
    - "Jumps a tenth of the bars." and "Moves to the first or last bar."
    - "Hides the tooltip."
  - **Accessibility:** Line's text with "bar" for "point", and "fill" for "line style" (bars have no line style). Then: "Horizontal bars show every label and value as text, so nothing waits behind hover, and they add no tab stop."
  - **Motion:** the design's family string, shared with Donut Chart as `chartMotionNote` (P3): "Bars or segments change over 150 ms when the data changes, and at once with reduced motion."
  - **check-dist:** `BarChart`, `BarChartOwnProps`, `BarChartProps`
  - **Prebuilt fixture,** all at `style={{ width: "100%" }}`:
    - `data-testid="bar-chart"`: a vertical chart of 12 rows, "Jan 2026"…"Dec 2026", with two series. One value is negative.
    - `data-testid="bar-chart-horizontal"`: five products, one named by a 60-character word with nowhere to break.
  - **Prebuilt checks:**
    - "bars rise from the zero line, and a negative bar hangs below it". At 1280px, zero is the centre y of `[data-slot=bar-chart-grid] [data-zero]`.
      - A positive bar's bottom lies within 1px of zero.
      - The negative bar's top lies within 1px of zero, and its bottom below it.
    - "horizontal bar labels wrap on a 320px phone, and every value stays visible". At 320px:
      - Each row label wraps rather than overflows (scrollWidth ≤ clientWidth + 1), and its box lies inside its row (±0.5).
      - Each value's right edge lies inside the container (+0.5).
      - The page doesn't overflow.
    - "marks stay visible in forced-colours mode". With `page.emulateMedia({ forcedColors: "active" })`:
      - Every bar has a solid top border at least 1px wide.
      - The line chart's lines have a computed `stroke` other than `none`, and unlike the colour of a probe element styled `background-color: Canvas`.
    - "charts change at once under reduced motion". A bar's computed `transition-duration` is `0.15s`, then `0s` after `page.emulateMedia({ reducedMotion: "reduce" })`.
    - The label check's chart list gains `"bar-chart"`.
  - **Seen failing:**
    - The first check: drop the vertical bars' inline `bottom`.
    - The second: drop `wrap-break-word` from the row label.
    - Forced colours: drop `forced-colors:border`. The line's row is a pin (R4), because Chromium may force SVG strokes itself.
    - Reduced motion: drop `motion-reduce:transition-none` from the bars.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Bar Chart`, `Document Bar Chart`, `Check Bar Chart in the prebuilt styles`. Then push.

---

### Task 5: Donut Chart

**Files:**
- Create: `packages/ui/src/components/charts/donut-chart.tsx`, `donut-chart.test.tsx`
- Create: `apps/docs/src/examples/donut-chart-basic.tsx`, `donut-chart-other.tsx`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `useChartLocale` (Task 2)
  - `ringDashes`, `shares`, `chartColors`, `readValue` and `valueFormat` (Task 1)
  - `usePart` and `PartProps`
- Produces:
```ts
export interface DonutChartOwnProps<T extends object> {
  data: readonly T[]; index: keyof T & string;
  series: Omit<ChartSeries<NumericKey<T>>, "color">;
  label: string; description?: string;
  colors?: readonly string[];          // per segment; default chartColors
  maxSegments?: number;                // default 5
  otherLabel?: string; totalLabel?: string; shareLabel?: string;   // "Other", "Total", "Share"
  format?: Intl.NumberFormatOptions; locale?: Intl.LocalesArgument;
  indexLabel?: string; noValueLabel?: string; emptyLabel?: string;
}
export type DonutChartProps<T extends object> = DonutChartOwnProps<T> & Omit<PartProps<"figure">, "children">;
export const DonutChart: <T extends object>(props: DonutChartProps<T> & React.RefAttributes<HTMLElement>) => React.ReactNode;
```
- **Segments:**
  - With more than `maxSegments` positive rows, the largest `maxSegments` stay, in data order. The rest merge into one "Other" row, placed last and coloured `var(--muted-foreground)`.
  - Rows that are zero, negative or missing stay listed in data order. They get no segment and no share; a missing one reads `noValueLabel`.
  - The total is the sum of the drawn values.
- **The root, "donut-chart":** `@container flex min-w-0 flex-col items-center gap-4 @sm:flex-row`. That puts the legend beside the ring from 24rem, and below it when narrower. It holds:
  - `donut-chart-ring`: `relative w-full max-w-48`, holding:
    - `donut-chart-svg`: `aspect-square w-full`, `viewBox="0 0 100 100"`, with the default `meet`, `aria-hidden`, rotated so segments start at 12 o'clock.
    - a `donut-chart-segment` `circle` per segment: `r=41`, `stroke-width=18`, a 1-unit gap (≈2px at 12rem).
      - Its `stroke-dasharray` and `stroke-dashoffset` come from `ringDashes`, set in `style` so they transition.
      - `stroke-(--chart-color) forced-colors:stroke-[CanvasText]`.
      - `transition-[stroke-dasharray,stroke-dashoffset,opacity] duration-150 motion-reduce:transition-none`.
      - `data-dimmed` and `opacity-35` while another segment is hovered.
    - `donut-chart-center`, `aria-hidden`: the total in `text-2xl font-semibold tabular-nums` over `totalLabel` in `text-xs text-muted-foreground`. While a segment or legend row is hovered, it shows that row's label and share instead. Hover is for pointers only.
  - `donut-chart-legend`: a `<table>`. Its header row, read but not shown, holds `indexLabel`, `series.label` and `shareLabel`.
    - A `donut-chart-row` per row: a `th scope="row"` holding a `donut-chart-swatch` (`aria-hidden`) and the label, then the value and the share.
    - A footer row, read but not shown, holds `totalLabel` and the total.
    - It wraps long labels.
  - `donut-chart-description`: `sr-only`, when given.
- **No data:** `emptyLabel` replaces the ring and the legend.
- **One row:** a full ring.

- [ ] **Step 1: Write the failing tests**
```tsx
// donut-chart.test.tsx. sources: Search 4200, Direct 2600, Social 1500, Email 700; series { key: "visits", label: "Visits" }.
it("is a figure whose legend is a table of every value and share", () => {
  /* getByRole("figure", { name: "Traffic sources" }); rowheaders Search…Email; the Search row reads "4,200" and "47%" */
});
it("rounds shares to add up to 100%", () => { /* three equal rows read 34%, 33%, 33% */ });
it("merges the smallest segments into Other past maxSegments", () => {
  /* eight rows: six legend rows, the last "Other" with the sum of the three smallest; its segment's --chart-color is
     var(--muted-foreground); maxSegments={8} keeps all eight; otherLabel renames it */
});
it("lists a zero, negative or missing value without drawing it", () => {
  /* rows 0, −5 and null: listed with "0", "-5" (en-US Intl writes a hyphen-minus) and "No data", with empty share cells
     and no segment for them */
});
it("shows the total in the centre", () => { /* the centre reads "9,000" and "Total"; totalLabel="All visits" renames it */ });
it("shows a hovered row's label and share in the centre, and dims the others", () => {
  /* pointerEnter the Social row: the centre reads "Social" and "17%"; the other three segments have data-dimmed */
});
it("draws a full ring for one row, and emptyLabel for none", () => { /* one segment with dasharray length 2πr; none: "No data" */ });
it("hydrates without a mismatch in another locale", () => { /* the shared procedure */ });
// Shared tests: className and ref; the data-slot list; SSR (the legend and "9,000" are in the HTML); axe
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `donut-chart`, title "Donut Chart", description "Parts of a whole as a ring, with a legend that lists each value and its share."
  - **check.ts:** `src/ui/donut-chart.tsx` imports `@/ui/chart-parts` and `@/lib/chart-utils`.
  - **Docs entry:** slug `donut-chart`, imports `["DonutChart"]`. The usage is a `TrafficSources` function.
  - **Docs examples,** `locale="en-US"`, `className="w-full max-w-md"`:
    - `donut-chart-basic`: traffic sources.
    - `donut-chart-other`: spending by category, eight categories, five of them shown plus Other.
  - **Docs props:** `PropDocs<DonutChartOwnProps<object>>`, with `chartRows` and `renderNote("figure")`, plus:
    - `index`: "The field that names each segment."
    - `series`: "The number field, and its column header in the legend." A "DonutChart series" table follows, with `key` and `label` as Line's.
    - `colors`, default "chart-1 to chart-5": "A colour per segment, in order."
    - `maxSegments`, default `5`: "How many segments to draw before the smallest of the rest merge into Other."
    - `otherLabel`, `totalLabel` and `shareLabel`: "Text shown, and read, for the merged segment / for the total / as the share column's header."
  - **Accessibility:** "The legend is a table of each segment's label, value and share, so the ring is never the only way in. Segments follow the legend's order, clockwise from the top. Hovering shows a segment in the centre, but nothing depends on it."
  - **Motion:** `chartMotionNote` (Task 4).
  - **check-dist:** `DonutChart`, `DonutChartOwnProps`, `DonutChartProps`
  - **Prebuilt fixture:** `<div data-testid="donut-chart" style={{ width: "100%" }}>`, with four segments.
  - **Prebuilt checks:**
    - "a donut's ring stays round, with its legend beside it when wide and below it when narrow". The svg's width equals its height (±0.5) at both widths.
      - At 1280px, the legend's left edge is at or past the ring's right edge.
      - At 320px, the legend's top is at or below the ring's bottom.
    - The forced-colours check gains the segments, whose stroke is unlike Canvas. This is a pin.
    - The reduced-motion check gains a segment's transition duration, 0.15s then 0s.
  - **Seen failing:** drop `aspect-square` from the svg.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Donut Chart`, `Document Donut Chart`, `Check Donut Chart in the prebuilt styles`. Then push.

---

### Task 6: Sparkline

**Files:**
- Create: `packages/ui/src/components/charts/sparkline.tsx`, `sparkline.test.tsx`
- Create: `apps/docs/src/examples/sparkline-basic.tsx`, `sparkline-area.tsx`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `linePath`, `areaPath`, `valueRuns` and `chartColors` (Task 1)
  - `usePart` and `PartProps`
- Produces:
```ts
export interface SparklineOwnProps {
  data: readonly (number | null)[];
  label?: string;   // given: role="img", named by it; omitted: aria-hidden
  area?: boolean;   // default false
  color?: string;   // default chartColors[0]
}
export type SparklineProps = SparklineOwnProps & Omit<PartProps<"span">, "children">;
export const Sparkline: Part<SparklineProps, HTMLElement>;
```
- **The root, "sparkline":** a `span`, `relative inline-block h-8 w-24 align-middle`. It is not a container.
  - With `label`, it has `role="img"` and `aria-label`. Without one, it is `aria-hidden="true"`.
  - Its own `color` prop is taken out of the rest, so it never lands on the span.
- **`sparkline-svg`** holds `sparkline-area` (when `area`) and `sparkline-line`.
  - The line is `stroke-[1.5]`, non-scaling, `stroke-(--chart-color) forced-colors:stroke-[CanvasText]`.
  - The y range runs from the data's minimum to its maximum. All-equal data draws at mid-height.
  - The drawing is inset by the dot's radius, so the dot stays inside the span.
- **`sparkline-dot`:** 6px, with a `card` ring, on the last finite value.
- **Edge cases:** one value is a centred dot, and no data draws nothing at the same size.

- [ ] **Step 1: Write the failing tests**
```tsx
it("is hidden from screen readers without a label", () => { /* aria-hidden "true", no role */ });
it("is an image named by its label", () => { /* getByRole("img", { name: "Revenue, rising over 30 days" }) */ });
it("leaves a gap for a missing value", () => { /* [1, 2, null, 3, 4]: the line's d holds two M commands */ });
it("draws a flat line at mid-height when every value is equal", () => { /* every y in the path is 50 */ });
it("puts the dot on the latest value", () => { /* [1, 3, null]: the dot's left and top match the point of value 3 */ });
it("draws one value as a centred dot, and nothing for no data, keeping its size", () => {
  /* [5]: no line, and the dot is centred; []: no svg paths and no dot, and the root keeps h-8 w-24 */
});
// Shared tests: className="h-6 w-16" replaces the size; ref; data-slot ["sparkline", "sparkline-svg", "sparkline-area",
//   "sparkline-line", "sparkline-dot"]; SSR; axe with and without a label
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `sparkline`, title "Sparkline", description "The shape of a trend, small enough to sit beside a number."
  - **check.ts:** `src/ui/sparkline.tsx` imports `@/lib/chart-utils` and `@/hooks/use-part`.
  - **Docs entry:** slug `sparkline`, imports `["Sparkline"]`. The usage is a `WeeklySales` function: a number with a decorative sparkline beside it.
  - **Docs examples:**
    - `sparkline-basic`: "$12,480" and "up 8% on last week" in text, with a decorative Sparkline between them.
    - `sparkline-area`: `area` and `label="Revenue, rising over 30 days"`.
  - **Docs props:** `PropDocs<SparklineOwnProps>`, with `renderNote("span")`:
    - `data`: "The values, oldest first. null leaves a gap."
    - `label`: "Accessible name. With it, the sparkline is an image named by it. Without it, it is hidden as decoration, so say the trend in text beside it."
    - `area`: "Fills a soft glow under the line."
    - `color`: "Any CSS colour."
  - **Accessibility:** "Without label it is decorative and hidden from assistive tech, so say the number and its trend in text beside it. With label it is an image with that name, so let the label say the trend, such as "Revenue, rising over 30 days"."
  - **Motion:** "It doesn't move."
  - **check-dist:** `Sparkline`, `SparklineOwnProps`, `SparklineProps`
  - **Prebuilt fixture:** `<p>Revenue <Sparkline data-testid="sparkline" data={[…]} /> $48,920</p>`
  - **Prebuilt check:** "a sparkline sits in line with text at its default size". Its display is `inline-block`, its box 96 × 32 (±0.5), and its `vertical-align` `middle`.
    - The forced-colours check gains its line. This is a pin.
  - **Seen failing:** drop `w-24`.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Sparkline`, `Document Sparkline`, `Check Sparkline in the prebuilt styles`. Then push.

---

### Task 7: Registry items from the docs' blocks

**Files:**
- Modify: `scripts/registry/lib.ts`, `lib.test.ts`, `build.ts`

**Interfaces:**
- Consumes: `ManifestItem`, `registryPathFor`, `collectDependencies` and `buildItem`, as they stand
- Produces:
```ts
export const BLOCKS_ROOT = "apps/docs/src/blocks";
/** Where a repo file is served: package sources at registryPathFor(...); block files at registry/glowyx/components/<block>/<file>. */
export function outputPathFor(repoPath: string): string;
export interface BarrelEntry { path: string; item: string }   // e.g. { path: "components/ui/card.tsx", item: "card" }
/** Every name packages/ui/src/index.ts exports (values and types, `export {…}` and `export type {…}`, over many lines). */
export function parseBarrel(indexSource: string, items: readonly ManifestItem[]): Map<string, BarrelEntry>;
/** Each `import … from "glowyx-ui"` becomes one import per source file, at @/registry/glowyx/<ui|hooks|lib>/<stem>. */
export function splitBarrelImports(
  source: string,
  repoPath: string,
  barrel: ReadonlyMap<string, BarrelEntry>,
): { content: string; registryNames: string[] };
```
  - Type-only imports stay type-only: `import type { … }` stays `import type`, and an inline `type` stays on its name.
  - `collectDependencies` now skips specifiers that start with `@/registry/`.
  - `buildItem`'s context gains `barrel`. For a file under `BLOCKS_ROOT`:
    - it splits the `glowyx-ui` imports instead of rewriting relative ones, and leaves relative imports as they are
    - it throws for a relative import that names a file outside its own item
    - it emits the file at `outputPathFor(path)`
  - `build.ts` builds `barrel` from `packages/ui/src/index.ts` and the manifest, and maps the index's file paths through `outputPathFor`.
  - **The error messages, exactly:**
    - `${repoPath} is outside packages/ui/src and apps/docs/src/blocks`
    - `${repoPath} imports "${name}" from glowyx-ui, which its barrel doesn't export`
    - `${repoPath} imports glowyx-ui in a form the registry can't split: ${statement}`, for default, namespace and side-effect imports, and for `export … from "glowyx-ui"`
    - `${repoPath} imports "${specifier}", which isn't a file of its item`
    - `${path} is exported from glowyx-ui, but no registry item ships it`
  - An item's name comes from its manifest entry, not its file stem, so `buttonVariants` maps to `button`.

- [ ] **Step 1: Write the failing tests**
```ts
// lib.test.ts. barrelSource: a three-block index (Card with its parts and CardPartProps over many lines;
// export { LineChart, type LineChartProps } from "./components/charts/line-chart.js";
// export type { ChartSeries, NumericKey } from "./lib/chart-utils.js"), with items card, line-chart and chart-utils.
it("maps every name the barrel exports to its file and item", () => {
  /* Card → { path: "components/ui/card.tsx", item: "card" }; LineChartProps → line-chart; ChartSeries → { "lib/chart-utils.ts",
     "chart-utils" }; a file in no item throws "… is exported from glowyx-ui, but no registry item ships it" */
});
it("splits a glowyx-ui import into one import per source file", () => {
  /* 'import { Card, CardContent, LineChart } from "glowyx-ui";' →
     'import { Card, CardContent } from "@/registry/glowyx/ui/card";' and
     'import { LineChart } from "@/registry/glowyx/ui/line-chart";'; registryNames ["card", "line-chart"] */
});
it("keeps type-only imports type-only", () => {
  /* 'import type { ChartSeries } from "glowyx-ui";' → 'import type { ChartSeries } from "@/registry/glowyx/lib/chart-utils";';
     'import { LineChart, type LineChartProps } from "glowyx-ui";' keeps "type LineChartProps" */
});
it("fails on a name the barrel doesn't export", () => { /* { Chart } throws the barrel message */ });
it("fails on a glowyx-ui import it can't split", () => {
  /* 'import * as G from "glowyx-ui";', 'import G from "glowyx-ui";', 'import "glowyx-ui";' each throw the form message */
});
it("puts block files under components/<block>/, and refuses other folders", () => {
  /* outputPathFor("apps/docs/src/blocks/analytics-dashboard/analytics-dashboard.tsx") →
     "registry/glowyx/components/analytics-dashboard/analytics-dashboard.tsx"; packages/ui/src/components/ui/card.tsx →
     "registry/glowyx/ui/card.tsx"; "apps/docs/src/examples/card-basic.tsx" throws the outside message */
});
it("skips imports already pointed at the registry", () => {
  /* collectDependencies('import { Card } from "@/registry/glowyx/ui/card";', …) → no dependencies, no registry names */
});
it("builds a block item from its imports", () => {
  /* a registry:block with two files (component and data, both registry:component): the component imports Card and LineChart
     from glowyx-ui, ArrowUpIcon from lucide-react and "./data"; registryDependencies are card and line-chart URLs;
     dependencies lucide-react@<range>; content holds the split imports and "./data" unchanged; paths under components/<block>/ */
});
it("refuses a block's relative import of a file outside its item", () => { /* "../../examples/card-basic" throws */ });
```
  - Existing `buildItem` tests pass `barrel: new Map()`.
  - The test for a file outside `SRC_ROOT` now expects the new outside message.
- [ ] **Step 2:** `npx vitest run --project scripts registry/lib`. Expected: FAIL, because `parseBarrel` is not exported.
- [ ] **Step 3: Implement.**
  - Match `import (type )?{ … } from "glowyx-ui";` statements, with names that may carry `type` and `as`. Any other statement naming `"glowyx-ui"` throws.
  - If shadcn 4.24.1 later places block files elsewhere, Task 8 sets each file's `target` instead (design §7.6).
- [ ] **Step 4:** Rerun. Expected: PASS. `npm run registry:check` still passes, and no item has changed.
- [ ] **Step 5:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 6: Commit:** `Serve registry files from the docs' blocks`, `Split glowyx-ui imports in copied blocks`. Then push.

---

### Task 8: The analytics dashboard block

**Files:**
- Create: `apps/docs/src/blocks/analytics-dashboard/analytics-dashboard-data.ts`, `analytics-dashboard.tsx`, `analytics-dashboard.test.tsx`
- Modify: `registry.json`, `scripts/registry/check.ts`, `scripts/registry/fixture/src/main.tsx`

**Interfaces:**
- Consumes: from `"glowyx-ui"`:
  - Card and its parts, `ToggleGroup` and `Toggle`, `Badge`, `Sparkline`, `LineChart`, `BarChart`, `DonutChart`
  - the Table parts, `ScrollArea`, `Progress`, `ProgressLabel`, `ProgressValue`, `Avatar` and `AvatarFallback`
  - `ArrowUpIcon` and `ArrowDownIcon` from `lucide-react`, and `cn`
- Produces:
```ts
// analytics-dashboard-data.ts: no directive; types and rows only
export const locale = "en-US";
export const currency = "USD";
export type PeriodKey = "7d" | "30d" | "12m";
export interface RevenueRow {
  label: string; revenue: number; previousRevenue: number; orders: number; previousOrders: number; refunds: number; previousRefunds: number;
}
export interface CustomerRow { label: string; new: number; returning: number }
export interface ChannelRow { channel: string; sales: number }
export interface ProductRow { name: string; revenue: number }
export interface PeriodData {
  name: string;          // "7 days", "30 days", "12 months"
  revenue: readonly RevenueRow[]; customers: readonly CustomerRow[]; channels: readonly ChannelRow[]; products: readonly ProductRow[];
  target: number; targetLabel: string;   // "Weekly target", "Monthly target", "Yearly target"
}
export const periods: Record<PeriodKey, PeriodData>;
export interface OrderRow { id: string; customer: string; initials: string; status: "Paid" | "Pending" | "Refunded" | "Failed"; amount: number }
export const recentOrders: readonly OrderRow[];   // five
// analytics-dashboard.tsx: "use client"
export type AnalyticsDashboardProps = Omit<React.ComponentPropsWithoutRef<"div">, "children">;
export function AnalyticsDashboard({ className, ...props }: AnalyticsDashboardProps): React.ReactElement;
```
- **The data** (design §7.4):
  - Revenue rows are daily for 7 and 30 days, and monthly for 12 months. Customer rows are per day, per five days ("1–5 Dec"), or per month. Labels are fixed strings, with no `new Date()`.
  - **30 days**, so the design's sample strings hold:
    - revenue sums to 48,920 against 43,523, which is +12.4%
    - orders 612 against 545, so the average order changes by under 0.5%: "No change"
    - refunds 13 against 14, so the refund rate falls by 0.4 pts: a success badge
    - the target is 60,000, "Monthly target"
  - **7 days:** revenue falls, so its badge is an error.
  - **Every period:** its channel sales add up to its revenue.
- **Computed in the component file** (design §7.4: everything else comes from the rows):
  - key numbers, changes, sparkline trends, target progress, and each chart's `description`, such as "Revenue was $48,920 in the last 30 days, up 12.4% on the 30 days before"
  - **Changes:**
    - Revenue, Orders and Average order are relative changes. Refund rate is in points.
    - Each is formatted with Intl and `signDisplay: "exceptZero"`: "+12.4%", "-0.4 pts".
    - "No change" is under 0.5%, or under 0.05 pts. A tone follows meaning: `success` good, `error` bad, `secondary` "No change".
    - Up shows `ArrowUpIcon`, down `ArrowDownIcon`, and "No change" no icon. Arrows are `aria-hidden`.
    - An `sr-only` " vs the previous 30 days" follows, or "7 days" / "12 months".
- **Layout** (design §7.1–7.3, 7.5):
  - The root is `cn("@container", className)`, a `div` with no padding. The inner wrapper is `grid gap-4 p-4 @2xl:grid-cols-2 @2xl:gap-6 @2xl:p-6 @4xl:grid-cols-3`.
  - **Head,** spanning every column:
    - `h1` "Overview", `font-extrabold font-stretch-expanded tracking-tight`
    - the subtitle "Sales for the last 30 days, against the 30 days before", in `aria-live="polite"`
    - `ToggleGroup aria-label="Period"`, controlled with `value={[period]}`, holding Toggles "7 days", "30 days" and "12 months". Its `onValueChange` ignores an empty value.
  - **Key numbers:** a `dl`, spanning every column, `grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-4`. It holds four Cards: Revenue, Orders, Average order and Refund rate.
    - Each Card's direct children are a `dt`, a `dd`, then a `dd`.
    - The first `dd` is a wrapping flex row of the value (`text-2xl font-semibold tabular-nums`) and an `area` Sparkline with no label.
    - The second holds the delta Badge and its `sr-only` text.
  - **The region cards,** in order, each a Card with `CardTitle render={<h2 />}`:
    - **Revenue** (`@2xl:col-span-2`):
      - A description, and in CardAction a `ToggleGroup aria-label="Revenue view"` with "Chart" and "Table". It ignores an empty value, like the period switch.
      - Chart: a LineChart `label="Revenue"`, of This period (`area`) and Previous period (`color: "var(--muted-foreground)"`), with `className="h-56 @4xl:h-72"`.
      - Table: a Table (`TableCaption className="sr-only"` "Revenue") in a ScrollArea of the same height.
    - **Sales by channel:** a DonutChart of Online store, Marketplace, In person and Social.
    - **New and returning customers:** a vertical BarChart of New and Returning, `h-56 @4xl:h-72`.
    - **Top products:** a horizontal BarChart of five products with long names.
    - **Target:** a Progress with a ProgressLabel (the period's `targetLabel`) and a ProgressValue, then a line such as "$48,920 of $60,000".
      - Its `value` is the revenue and its `max` the target. Base UI 1.10's ProgressValue reads any range as a percentage, so at 30 days it reads "82%".
      - It takes `locale` too.
    - **Recent orders** (`col-span-full`): a Table.
      - A `sr-only` caption "Recent orders", and the columns Order, Customer, Status and Amount (`text-end`).
      - Customer is an `aria-hidden` `Avatar size="sm"` with the initials, then the name.
      - Status badges: Paid `success`, Pending `warning`, Refunded `secondary`, Failed `error`.
  - Every chart passes `locale` and USD `format` from the data file.
- **The registry item** `analytics-dashboard`, last in `registry.json`:
  - type `registry:block`, title "Analytics dashboard"
  - description "A sales dashboard you install and make your own: key numbers, charts, a target and recent orders, built from Glowyx's charts and components."
  - Both files are `registry:component`, at `apps/docs/src/blocks/analytics-dashboard/…`.
  - Its built `registryDependencies` are avatar, badge, bar-chart, card, donut-chart, line-chart, progress, scroll-area, sparkline, table, toggle and toggle-group.
  - Its `dependencies` are `cn` and `lucide-react`, at the package's ranges.

- [ ] **Step 1: Write the failing tests**
```tsx
// analytics-dashboard.test.tsx. First line: // @vitest-environment jsdom. The docs project has no setup file:
// import { cleanup, render, screen } and call cleanup in afterEach; import expectNoA11yViolations from
// "../../../../../packages/ui/test/a11y"; use plain matchers (no jest-dom). If a part needs an API jsdom lacks, install
// packages/ui/test/observers.ts's doubles by relative import rather than copying them.
it("renders one h1 and an h2 per card, and has no axe violations", async () => {
  /* heading level 1 "Overview"; level-2 headings Revenue, Sales by channel, New and returning customers, Top products,
     Target, Recent orders; expectNoA11yViolations(document.body) */
});
it("reads each key number as a term and its value", () => {
  /* terms Revenue, Orders, Average order, Refund rate; the Revenue definitions hold "$48,920", "+12.4%" and
     "vs the previous 30 days" */
});
it("colours each change by its meaning, not its sign", () => {
  /* 30 days: Revenue's badge data-variant "success" with an aria-hidden lucide-arrow-up; Average order "No change",
     "secondary", no svg; Refund rate "-0.4 pts", "success", lucide-arrow-down. 7 days: Revenue "error" */
});
it("the period switch changes the subtitle, key numbers and charts", () => {
  /* press "7 days": the live region reads "Sales for the last 7 days, against the 7 days before"; Revenue's value
     changes; the slider "Revenue" has max "6"; the ProgressLabel reads "Weekly target" */
});
it("the view switch shows the revenue as a table", () => {
  /* press "Table": table "Revenue" has 30 body rows; no slider named "Revenue" */
});
it("keeps a period and a view selected when the selected one is pressed again", () => {   // Review Focus 5
  /* press "30 days" again: it stays aria-pressed "true", and the subtitle is unchanged; press "Chart" again: the slider
     "Revenue" is still there */
});
it("states every order's status in words", () => {
  /* table "Recent orders": rows hold Paid, Pending, Refunded and Failed badges with variants success, warning,
     secondary and error */
});
it("adds up: each period's channel sales equal its revenue", () => {
  /* for each of periods' keys: Σ channels.sales === Σ revenue.revenue */
});
it("server-renders without touching window", () => {
  /* renderToString(<AnalyticsDashboard />) holds "Overview" and "$48,920" */
});
```
- [ ] **Step 2:** `npx vitest run --project docs`. Expected: FAIL, because `analytics-dashboard` does not resolve.
- [ ] **Step 3: Implement** the two files.
- [ ] **Step 4:** Rerun. Expected: PASS.
- [ ] **Step 5: Ship**
  - **Registry:** add the item.
  - **check.ts:**
    - `src/components/analytics-dashboard/analytics-dashboard.tsx` imports `@/ui/card` and `@/ui/line-chart`, and holds neither `glowyx-ui` nor `@/registry/`.
    - `src/components/analytics-dashboard/analytics-dashboard-data.ts` exists, `startsWithUseClient` is false for it, and it holds neither.
    - If the files land elsewhere, set each file's `target` to `components/analytics-dashboard/<file>`, and record a ruling.
  - **Registry fixture:** `main.tsx` imports `AnalyticsDashboard` from `@/components/analytics-dashboard/analytics-dashboard`, and renders it, so step 6 compiles it.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add the analytics dashboard block`, `Install the dashboard block in the registry check`. Then push.

---

### Task 9: The block's docs page, full-page view and nav

**Files:**
- Modify: `apps/docs/src/content/types.ts`, `nav.ts`, `components.test.ts`
- Create: `apps/docs/src/content/blocks.ts`, `blocks.test.ts`, `apps/docs/src/blocks/index.ts`
- Create: `apps/docs/src/app/docs/blocks/[slug]/page.tsx`, `apps/docs/src/app/blocks/[slug]/page.tsx`
- Create: `apps/docs/src/site/block-preview.tsx`, `block-frame.tsx`
- Modify: `apps/docs/src/site/install-tabs.tsx`, `apps/docs/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `AnalyticsDashboard` (Task 8), and the docs' `Tabs`, `CodeBlock`, prose parts and `KeyboardTable`
- Produces:
```ts
// types.ts. The design's fields, plus category (for the nav) and makeItYours (its section's content).
export interface BlockDoc {
  slug: string; title: string; description: string; category: Category;
  registryName: string;                                    // a registry:block in registry.json
  files: string[];                                         // in apps/docs/src/blocks/<slug>/
  builtWith: { region: string; components: string[] }[];   // component slugs
  makeItYours: { text: string; code?: string }[];
  keyboard: { keys: string; action: string }[];
  accessibility: string;
  motion: string;
}
// content/blocks.ts
export const blockDocs: BlockDoc[];
// blocks/index.ts: the block components by slug, as examples/index.ts holds the examples
export const blocks: Record<string, React.ComponentType>;
// site/block-preview.tsx: a server component; Tabs "Preview" (BlockFrame around blocks[slug]) and "Code" (each file as it is, titled)
export function BlockPreview(props: { slug: string; files: string[]; label: string }): React.ReactElement;
// site/block-frame.tsx: "use client"
export function BlockFrame(props: { fullPage: string; label: string; children: React.ReactNode }): React.ReactElement;
// site/install-tabs.tsx
export function BlockInstallTabs(props: { block: BlockDoc }): React.ReactElement;
```
- **The analytics-dashboard entry:**
  - title "Analytics dashboard", category `charts`, and description the design's header sentence (§8.1)
  - files `analytics-dashboard.tsx` and `analytics-dashboard-data.ts`
  - **builtWith:**
    - Head: toggle-group
    - Key numbers: card, sparkline, badge
    - Revenue: card, toggle-group, line-chart, table, scroll-area
    - Sales by channel: donut-chart
    - New and returning customers and Top products: bar-chart
    - Target: progress
    - Recent orders: table, avatar, badge
  - **makeItYours,** in order:
    1. "The numbers live in analytics-dashboard-data.ts, one set of rows per period. Replace them with your own, from an API or a database, in the same shape."
    2. "Every total, change, sparkline and chart description is computed from those rows, so the page can't disagree with itself."
    3. "The locale and currency are set once, at the top of the data file."
    4. "While data loads, show Skeletons in the shape of the cards:", with code `<Skeleton className="h-56 w-full rounded-xl" />`.
    5. "A period with no data shows each chart's emptyLabel, "No data" by default."
  - **keyboard:**
    - Tab: "Moves through the period switch, the revenue view switch, the two charts and, while it scrolls, the orders table."
    - Arrow Left or Arrow Right: "Moves between a switch's options, or a chart's points."
    - Enter or Space: "Chooses the focused option."
    - Escape: "Hides a chart's tooltip."
  - **accessibility:** "The dashboard has one h1, and an h2 for each card. The key numbers are a description list, so each reads as its name, value and change, such as "Revenue: $48,920, +12.4% vs the previous 30 days". The root adds no landmark of its own, so it sits inside your page's main. Each chart is named by its card's title and described from the data, and every status and change is stated in words. The subtitle is a live region, so a screen reader hears the new period. On a narrow screen the orders table scrolls inside its container, which then joins the Tab order."
  - **motion:** "Charts change over 150 ms when the period changes, and at once with reduced motion."
- **The page, `/docs/blocks/<slug>/`,** in this order (design §8):
  1. `PageHeader`.
  2. `BlockPreview`, across the main column's full width, outside the components page's `max-w-3xl`.
     - BlockFrame holds a `ToggleGroup aria-label="Preview width"`, with "Full", "Tablet 768" and "Phone 360" giving 100%, 768px and 360px.
     - It also holds a link, "Open full page", to `/blocks/<slug>/`.
     - The frame is `role="group" aria-label="<title> preview"`, `max-w-full overflow-auto resize-x rounded-lg border border-border bg-background`, with no padding and no iframe.
  3. Installation, through `BlockInstallTabs`:
     - Package: the Tailwind-route note ("The block's layout is Tailwind utilities, so add glowyx-ui/theme.css to your Tailwind CSS, as Getting started shows"), `npm install glowyx-ui`, and the two files as they are.
     - CLI: `npx shadcn@latest add ${REGISTRY_URL}/<name>.json`, or `@glowyx/<name>` with the registry configured. A sentence says the files land in `components/<slug>/` and the components they use in the `ui` folder.
     - Manual: the theme note, `npm install` of the block's own packages, "Install these first:" with a link to each dependency's page (one with no page is named without a link), and the two files with shadcn's default aliases.
  4. "Built with": a list of each region, with its components linked.
  5. "Make it yours".
  6. "Keyboard and accessibility".
  7. "Motion and performance".
- **The full page, `/blocks/<slug>/`:**
  - It sits outside the docs layout, so it has no sidebar. It is under the root layout, so it keeps the site header and skip link.
  - It renders `<main id="content" tabIndex={-1} className="outline-hidden">` with the block alone, at the visitor's width.
  - Both routes take `generateStaticParams` from `blockDocs`, with `dynamicParams = false`, and the title from the doc.
- **Nav:** each category's group lists its component pages, then its block pages (`/docs/blocks/<slug>/`).

- [ ] **Step 1: Write the failing tests**
```ts
// blocks.test.ts
it("gives every registry block a page, and every page a real block item", () => {
  /* registry.json's registry:block names, sorted, equal blockDocs' registryNames, sorted */
});
it("points every block page at a real block and its files", () => {
  /* blocks[doc.slug] is a function; each of doc.files exists in src/blocks/<slug>/ */
});
it("links every component it is built with", () => { /* every builtWith slug is a componentDocs slug */ });
// components.test.ts
//   "lists every component page once, named like its page": the hrefs after Guides are the component pages plus the block pages
it("lists each block page after its category's components", () => {
  /* the "Charts and dashboard" group's titles: Line Chart, Bar Chart, Donut Chart, Sparkline, Analytics dashboard */
});
```
```ts
// smoke.spec.ts: the path list gains "/docs/blocks/analytics-dashboard/" and "/blocks/analytics-dashboard/",
// and the loop reads page.locator("main h1").first(), because the block page has two h1s.
test("the dashboard fits 320, 768 and 1280px, in one, two and three columns", async ({ page }) => {
  for (const [width, columns, tiles] of [[320, 1, 1], [768, 2, 2], [1280, 3, 4]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/blocks/analytics-dashboard/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await distinctLefts(page.locator("main [data-slot=card]:has(h2)"))).toBe(columns);
    expect(await distinctLefts(page.locator("main dl > [data-slot=card]"))).toBe(tiles);
    /* each key number's value fits its tile (scrollWidth ≤ clientWidth, its box inside the tile's); each chart's visible
       x labels don't overlap; at 320 the orders table's [data-slot=table-container] has tabindex "0" and scrolls */
  }
});
test("the period switch updates the numbers and the charts", async ({ page }) => {
  /* /blocks/analytics-dashboard/: press "7 days"; the subtitle reads "Sales for the last 7 days, against the 7 days before";
     Revenue's value changes; getByRole("slider", { name: "Revenue" }) has max "6" */
});
test("the block page previews the dashboard at phone width", async ({ page }) => {
  /* /docs/blocks/analytics-dashboard/ at 1280: press "Phone 360"; the group "Analytics dashboard preview" is 360px wide (±2);
     the region cards inside it share one left edge */
});
// distinctLefts(locator): the number of distinct Math.round(box.x) over its elements
```
- [ ] **Step 2:** `npx vitest run --project docs`. Expected: FAIL, because `./blocks` does not resolve.
- [ ] **Step 3: Implement** the types, content, index, nav, pages, preview, frame and install tabs.
- [ ] **Step 4:** Rerun. Expected: PASS. Then run `npm run docs:build && npx playwright test --project docs`. Expected: PASS.
- [ ] **Step 5:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 6: Commit:**
  - `Add the block docs page`
  - `Add the dashboard's full-page view`
  - `List the dashboard in the docs nav`
  - `Test the dashboard in the docs`

  Then push.

---

### Task 10: The size and tree-shaking check

**Files:**
- Create: `scripts/package/check-size.ts`
- Modify: `packages/ui/package.json` (the build script), `scripts/package/check-dist.ts`

**Interfaces:**
- Produces `node scripts/package/check-size.ts`, the last step of the package build, after check-dist.
  - It exits non-zero with one line per problem, or prints `size ok (charts <n> B gzipped of 15000)`.
  - **How it builds:**
    - It uses Vite's `build()` with `configFile: false`, `root` at the repo, `build.write: false` and `minify: true`, and silences the module-directive warnings.
    - Its two entries are virtual modules from a small inline plugin (`resolveId` and `load`).
    - They import `glowyx-ui` as an app does, through the workspace's `node_modules/glowyx-ui` link to `packages/ui/dist`. So the package's `exports` and `sideEffects` apply, as they do for a user.
  - **The Button build:** `import { Button } from "glowyx-ui"; export { Button };`. Problem: `the Button build contains chart code`, if its output holds `line-chart`.
  - **The chart build:** `import { BarChart, DonutChart, LineChart, Sparkline } from "glowyx-ui"; export { BarChart, DonutChart, LineChart, Sparkline };`.
    - react, react-dom, @base-ui/react, cn and lucide-react are external, including their subpaths.
    - Problem: `the charts are <n> B gzipped, over the 15000 B budget`, if `zlib.gzipSync` of its chunks exceeds 15,000 bytes.
- check-dist adds `dist/blocks must not exist` (no `dist/blocks`). This is a pin (R4).

- [ ] **Step 1: Write the script,** and append `&& node ../../scripts/package/check-size.ts` to the package's `build` script.
- [ ] **Step 2: See each check fail once:**
  - Set the budget to 1,000, and run `npm run build`. Expected: FAIL with the budget line. Restore 15,000.
  - Add `import { LineChart } from "../charts/line-chart.js"; void LineChart;` to `button.tsx`, and run `npm run build`. Expected: FAIL `the Button build contains chart code`. Restore the file.
- [ ] **Step 3:** Run `npm run build`. Expected: `size ok`. Record the measured size in the commit body.
- [ ] **Step 4:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 5: Commit** `Check the chart bundle size and tree-shaking`. Then push.

---

### Task 11: Milestone wrap-up

**Files:**
- Modify: `README.md`
  - The status line becomes "🚧 **Charts and dashboard live: 45 components and a dashboard block.**". 41 plus four is 45.
  - Its list names the earlier groups as it does now, then adds Line Chart, Bar Chart, Donut Chart, Sparkline and the analytics dashboard block.
  - Roadmap item 5 is checked: "**5. Charts and dashboard:** 4 charts and an installable dashboard block, 45 components in all".
- Modify: `wiki/Component-Catalogue.md`
  - It gains a "## Charts and dashboard" section after "Effects: interactive", with ✅ rows for Line Chart, Bar Chart, Donut Chart, Sparkline and Analytics dashboard (block).
- Modify: `wiki/Roadmap.md`
  - Row 5 becomes "✅ **Charts and dashboard** | Line Chart, Bar Chart, Donut Chart and Sparkline, and an analytics dashboard block you add with `npx shadcn add`".

Milestone 4's Task 12 ruling splits these steps by who may do each:

- [ ] **Step 1** (implementer): update the README and wiki. Commit `Update README and wiki for the charts and dashboard release`, then push.
- [ ] **Step 2** (controller): run `ui-consistency:verifying` against the checklist.
  - Its checker is a separate agent, never the author, and the dispatcher plants the calibration.
  - It covers the four chart pages, the block page, the full-page view, and Getting started's chart colours note.
  - An implementer fixes what it reports, one commit per fix, then pushes.
- [ ] **Step 3:** after the final review's fix wave, run the checks:
  - `npm run verify`. Expected: exit 0.
  - `gh pr checks`. Expected: all green, including both Node legs, React 18, CodeQL and Dependency review.
- [ ] **Step 4:** mark the PR ready with `gh pr ready`.
  - Its body lists the four chart pages and the block page, which go live when it merges. They are the milestone's demo.
  - It merges once its checks are green and the final review is clean. The owner has delegated that merge.

## After the owner merges

This section is not part of execution or of the final review. Run it once the PR is on `main`.
- `gh run list --branch main --limit 6`: CI, CodeQL, Docs site, OpenSSF Scorecard and Wiki all succeed.
- These return 200, with no console errors:
  - `https://chrisholloway5.github.io/glowyx-ui/docs/components/<slug>/` for the four charts
  - `/docs/blocks/analytics-dashboard/`, `/blocks/analytics-dashboard/` and `/r/analytics-dashboard.json`
  - On the Line Chart page, the arrow keys move the first chart's cursor.
- On issue #1, milestone 5's row becomes ✅. Edit the body, as for milestones 1–4, and post a short comment so subscribers hear.
- Close GitHub milestone 9, which is roadmap milestone 5. On 2026-12-23 it was titled "5. Charts and dashboard".
  ```bash
  gh api -X PATCH repos/chrisholloway5/glowyx-ui/milestones/9 -f state=closed
  ```
- Milestone 6, Effects, comes next. Its registry items go in before the charts (design §5.1).

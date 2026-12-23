# Glowyx UI: Navigation, Layout and Data Display (Milestone 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the spec's "Core: navigation and layout" list and the rest of "Core: data display" (Tabs, Accordion, Collapsible, Breadcrumbs, Pagination, Scroll Area, Avatar with groups, Badge, Table, Kbd, Separator, Skeleton, Progress and Spinner, plus one more Card example) in the `glowyx-ui` package, the copy registry and the docs site, all checked in CI, as milestones 1–3 shipped theirs.

**Architecture:**
- **Base UI parts:** Tabs, Accordion, Collapsible, Scroll Area, Avatar, Separator and Progress each wrap Base UI 1.10's parts in one file under `packages/ui/src/components/ui/`, as milestones 2 and 3 did.
- **Plain elements:** Breadcrumbs, Pagination, Table, Kbd, Badge, Skeleton and Spinner have no Base UI primitive, and need none.
  - Each part is the HTML element that already means the right thing: `nav` > `ol` > `li` > `a`; `nav` > `ul`; `table` and its sections; `kbd`; a `span` with `role="status"`. No ARIA stands in for what HTML gives.
  - They are built with Base UI's `useRender`, as Card, Label and Alert are. Every part then takes `render`, `ref` and `className` exactly as a Base UI part does, so the library has one way of building a part.
- **Shared pieces:**
  - `usePart`, from a new directive-free `lib/use-part.ts`. Every `useRender` part is built with it. It replaces Card's, Dialog's, Alert Dialog's and Drawer's copies (Task 1).
  - `paginationRange`, from a new directive-free `lib/pagination-range.ts`. It computes which pages to show, so a server component can call it.
  - Milestone 3's `statusClasses` colour Badge's statuses. `buttonVariants` draws Pagination's links. `labelClasses` styles ProgressLabel.
- **Docs chrome:** the docs' hand-written tabs move onto the library's Tabs (Task 2), and the keyboard tables onto Kbd (Task 8).
- **One task ships one component, or one group of same-shape pieces.** Each task adds its registry item, docs entry, examples and prebuilt-styles check, then passes `npm run verify`. Task 1 lays the groundwork and Task 12 wraps up.
  - Badge, Kbd and Separator share Task 8; Progress, Spinner and Skeleton share Task 11. Each group answers one review question: static marks drawn from the tokens, and loading states that announce themselves and hold still under reduced motion. Each piece is a few lines with no state of its own.

**Tech Stack:** as in milestones 2 and 3:
- Node 22+, npm workspaces, TypeScript 7.1, React 19.3 (peer `^18.2 || ^19`)
- `@base-ui/react` 1.10, Tailwind CSS 4.3, `class-variance-authority` 0.7, `cn` 0.5 (clsx plus tailwind-merge), `lucide-react`
- Vitest 5 + jsdom + Testing Library + axe-core, Biome 2.6
- Next.js 16.5, Playwright 1.66, shadcn CLI 4.24

Base UI documents each part in `node_modules/@base-ui/react/docs/react/components/<part>.md`. Read the part's file before wrapping it, including its "Usage guidelines". The docs pages' accessibility notes repeat those guidelines. Where a fact below differs from that file, follow the file and record a ruling.

**Spec:** `docs/superpowers/specs/2026-12-22-glowyx-ui-library-design.md`:
- §6 for the two lists
- §7 for the decisions
- §8 for milestone 4
- §4 for the anti-goals

The look is in `docs/superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md`. Milestone 2's plan, `docs/superpowers/plans/2026-12-22-glowyx-ui-forms.md`, defines the shipping recipe. Milestone 3's, `docs/superpowers/plans/2026-12-23-glowyx-ui-overlays.md`, shows the shape this plan repeats.

**Scope:** milestone 4 only. Out of scope:
- Base UI's Meter, Toolbar, Navigation Menu and Menubar, which §6 doesn't list
- Tabs' sliding indicator (`Tabs.Indicator`)
- sorting, filtering, selecting or virtualising a table's data. The data grid comes after 0.1.0.
- an overflow part for AvatarGroup. An Avatar holding "+3" does the job.
- groups of Kbd keys
- moving the docs' props tables onto Table, or the sidebar onto Collapsible. That is milestone 7's docs work.

## Global Constraints

Milestones 1–3's Global Constraints still hold:
- language, runtime dependencies, styling, theming, package exports, registry form and docs URLs, WCAG 2.2 AA, and no copying
- the four rules for every component: className last, ref, rest spread, `render`
- `"use client"` in `src/components/**` and `src/hooks/**`, and none in `src/lib/**`
- `data-slot` on every part. The root is named `<component>` and the other parts `<component>-<part>`.
- full-strength focus rings and milestone 2's states (`data-disabled:cursor-not-allowed data-disabled:opacity-50`)
- built-in names as props with English defaults
- 150 ms motion with `motion-reduce:transition-none`
- milestone 2's shipping recipe (steps 1–7), as milestone 3 changed it and as changed below

Milestone 3's rulings that carry:
- **R4:** a test the plan says passes at once is a regression pin. Report it as one; don't manufacture a failure.
- **R5:** every component that opens and closes runs axe both closed and open.
- **R8:** lib style helpers stay out of the barrel.
- **R9:** `useRender` parts merge with `cn(base, className)` last. `mergeClassName` is for Base UI parts.
- **R10–R12:** the docs row helpers (`containerRow`, `sideRow` and the rest) are reused wherever a part takes those props. No part in this milestone does.

What changes or is added, with exact values:

- **Branch, not main:** work on branch `glowyx-ui-navigation-data`, cut from `main` after milestone 3's PR merges.
  - Open a draft PR to `main` after Task 1's first push, so CI runs on every push.
  - Commits are authored as `chrisholloway5` only. Commit messages and the PR body carry **no `Co-Authored-By` and no AI attribution**. This overrides any tool's default attribution.
  - Push at the end of every task. Never force-push.
  - After each push, wait for CI to finish and read its conclusions with `gh pr checks`. A job still running is not a pass. Milestone 3 carried a failing Linux leg from its first task to its last unnoticed.
  - Commit subjects are short imperative sentences in sentence case: "Add Tabs", "Document Tabs".
  - Run `npx biome check --write` on the changed files before each commit.
- **Unit tests run from the repo root:** `npx vitest run --project ui <name>`. Docs content tests run with `npx vitest run --project docs`.
- **Notation:**
  - `Part<P, E>` means `React.ForwardRefExoticComponent<P & React.RefAttributes<E>>`.
  - `PartProps<T>` means `Omit<useRender.ComponentProps<T>, "ref">`.
- **className:**
  - A Base UI part merges with `mergeClassName(base, className)`, passing an array rather than wrapping `cn()` around it.
  - A Base UI part with no classes of its own passes `className` to Base UI untouched. It never calls `mergeClassName("", className)`.
  - A `useRender` part merges through `usePart`.
- **Refs:** a Base UI part forwards its element's type. A `useRender` part forwards `HTMLElement`, because `render` can swap the element. This settles milestone 3's Header/Footer ref minor for new code.
- **No class is built from pieces.** A class name never comes from `${}` interpolation or concatenation, because Tailwind generates only classes that appear whole in the source. Milestone 3 lost the Drawer's swipe fade this way.
  - Variant maps are literal `Record`s, as `statusClasses` is.
  - Joining whole class strings with `cn()` is fine.
- **Radius:**
  - Pills use `rounded-[calc(var(--radius)*4)]`, so the radius token controls them. These are Badge, TabsList and TabsTrigger, and Pagination's links through `buttonVariants`.
  - Circles stay `rounded-full`: Avatar, as the status chips do.
  - Bars are `rounded-full`, like Slider's track: Progress, and the scroll thumb.
  - Small boxes are `rounded-md` and keys `rounded-sm`.
- **Colours on `muted`:**
  - Text on `bg-muted` is `text-foreground` or `text-muted-foreground`. Both are pinned at 4.5:1.
  - A mark on `muted` is `ring` (a tab's focus ring) or `primary` (the progress fill). Tasks 2 and 11 pin them at 3:1.
  - `input` is 2.84:1 on `muted`, so it never marks anything there.
- **Motion:**
  - Panels open and close by animating height through Base UI's `--accordion-panel-height` and `--collapsible-panel-height`, over 150 ms.
  - Spinner, Skeleton and the indeterminate progress bar stop under `motion-reduce:`.
  - Progress ships its keyframes in a `<style href="glowyx-progress" precedence="default">`, as the effects ship theirs (spec §7, effects rules). React 19 hoists it and keeps one copy.
- **Built-in names are props with English defaults:**
  - Breadcrumbs `label` "Breadcrumbs"; Pagination `label` "Pagination"
  - PaginationPrevious `label` "Previous"; PaginationNext `label` "Next"
  - BreadcrumbsEllipsis and PaginationEllipsis `label` "More pages"
  - Spinner `label` "Loading"

  Each docs row describes one as "Accessible name of …", milestone 3's wording for `closeLabel`.
- **Right to left:** a chevron that points along the line carries `rtl:rotate-180`. These are the breadcrumb separator, Previous and Next. Text aligns with `text-start`, never `text-left`.
- **Every component task (Tasks 2–11) ships by milestone 2's recipe,** with these changes:
  - **The recipe, in brief:**
    1. Write the tests.
    2. Watch them fail with `npx vitest run --project ui <name>`. Expected: FAIL, because the import does not resolve.
    3. Implement, and export from `index.ts`. Barrel blocks stay in file-path order, and `lib/` exports come last, after `buttonVariants`.
    4. Run them again. Expected: PASS.
    5. Ship.
    6. Run `npm run verify`. Expected: exit 0.
    7. Commit and push.
  - **Shared tests:**
    - "merges className last and forwards ref"
    - "puts data-slot on every part". It asserts the exact, ordered list of `data-slot` values from `querySelectorAll("[data-slot]")`, not just that one exists.
    - "server-renders without touching window". This is the one name for every new component's SSR test, whatever it renders.
    - "has no axe violations", over `document.body`. Accordion and Collapsible run it closed and open.
  - **Icons:** a test that checks an icon names it by its lucide class, such as `lucide-chevron-right`, not just by finding an `svg`.
  - **Docs:**
    - Category `navigation`, in spec §6 order, after Context Menu and before Gradient Text: Tabs, Accordion, Collapsible, Breadcrumbs, Pagination, Scroll Area.
    - Category `data-display`, in §6 order around Card: Avatar, Badge, Card, Table, Kbd, Separator, Skeleton, Progress, Spinner.
    - Examples are keyed `<slug>-<name>`, and `examples/index.ts` stays alphabetical (Task 1 pins it). An example that passes a function to a client component starts with `"use client"`.
    - A props table's `inherits` note uses `renderNote(<element>)` for a `useRender` part and `everyPropOf(<part>, "Base UI's <Part>")` for a Base UI part.
  - **registry.json:**
    - Data-display items go around `card` in §6 order: `avatar`, `badge`, `card`, `table`, `kbd`, `separator`, `skeleton`, `progress`, `spinner`, then milestone 3's `alert`.
    - Navigation items go after `context-menu` and before `gradient-text`: `tabs`, `accordion`, `collapsible`, `breadcrumbs`, `pagination`, `scroll-area`.
    - Lib items go after the hooks. Each item's description is its docs description.
  - **check-dist:** list every value and every prop type the task exports in `api`. The build fails with `api lacks <Name>` otherwise.
  - **Registry fixture:** `scripts/registry/fixture/src/main.tsx` imports and renders the component.
  - **Prebuilt checks:**
    - Each task's check in `packages/ui/e2e/prebuilt-styles.spec.ts` runs under both host conditions.
    - It is seen failing once: break the class it pins, run `npm run build && npx playwright test --project package -g "<its name>"`, then restore the class.
    - Sizes the fixture needs are inline styles. Only the package's own classes are in `dist/styles.css`.
    - A check that clicks or tabs first presses Escape, to close the fixture's open Dialog.
    - A check that measures a width must hold in any font. The fixture page asks for Georgia, which Linux CI lacks: its fallback serif is wider, so text and fields there take more room than on Windows or macOS. Give a fit check content that overflows without the fix in every font, as milestone 3's long-URL rows do, and leave margin in what it expects.
  - **No `biome.json` change:** none of these parts is a labelled form control.
- **Toast is not a dependency.** No task depends on Toast's internals. The fixture's and the docs layout's `<Toaster />` stay where milestone 3 put them.
- **Milestone 3's triage:** its final review left three library-wide minors to this milestone. Task 1 adds `usePart` and passes `className` through at every `mergeClassName("", className)` call. The docs build's static export stays the only Node render of the examples, because it already server-renders every one. "Carried findings" lists the three.
- **UI process:**
  - The checklist is `.superpowers/sdd/2026-12-23-glowyx-ui-navigation-data/ui-checklist.md`. The controller writes it with `ui-consistency:finding-patterns` before Task 1, starting from milestone 3's.
  - It goes to every task's implementer and reviewer.
  - That file is local and git-ignored. Task 12 runs `ui-consistency:verifying` against it.

## Review Focus

Failure modes the spec implies that no component's own behaviour tests reach, most likely first. Each line's tests are in the task it names.

1. **A tab list wider than its container** (six tabs on a phone, tabs in a sidebar): the list scrolls inside its own box, without widening the page or squashing the tabs, and the arrow keys, Home and End reach every tab and bring it into view. Task 2: the prebuilt check "a tab list wider than its container scrolls inside it, and End brings the last tab into view".
2. **A table wider than a phone screen:** it scrolls sideways inside its container without widening the page, a keyboard user can reach and scroll that container, and a table that fits adds no tab stop. Task 10: "lets the keyboard reach a table wider than its container", "adds no tab stop to a table that fits", and the prebuilt check "a table wider than a 320px phone scrolls inside its container, which the keyboard can reach".
3. **A sortable column, as a screen reader hears it:** only the sorted column's header carries `aria-sort`, the sort button is named by its column alone whatever the sort, and pressing it inside a form doesn't submit the form. Task 10: "announces the sorted column, and only that one", "names the sort button after its column, whatever the sort", "doesn't submit a surrounding form".
4. **Breadcrumbs and Pagination on a 320px phone:** a long trail and a ten-page pagination fit without widening the page, and Previous and Next keep their names when only their arrows show. Task 5: "a long breadcrumb trail wraps on a 320px phone instead of widening the page"; Task 6: "a ten-page pagination fits a 320px phone, and Previous and Next keep their names".
5. **Text in a closed Accordion section** (a FAQ): find in page and search engines must reach it, which Base UI's default of leaving closed panels out of the page prevents, so Accordion defaults `hiddenUntilFound` to true. Task 3: "keeps closed panels in the page, hidden until found", its SSR test, and the prebuilt check "a closed accordion panel is hidden until found, and opens when the browser finds its text".

## Carried findings

**Folded in.** These are milestone 3's deferred minors that touch code this plan writes:
- **`examples/index.ts` keys out of order** (`context-menu-basic`). Task 1 moves it, and adds "lists the examples in alphabetical order".
- **`check.ts`'s `"use client"` regex matches only at byte 0.** Task 1 gives it one helper that skips leading comments, and proves it can fail.
- **SSR test names vary.** Every new component uses "server-renders without touching window".
- **data-slot assertions check only that a slot exists.** Every new component asserts the exact list.
- **`mergeClassName("", className)`.** New code never calls it. Task 4's "passes a className function through to Base UI" pins the pass-through.
- **`cn()` run before `mergeClassName()`** (Preview Card). New code passes `mergeClassName` an array.
- **Icon tests that find only an `svg`.** New icon tests name the lucide class.
- **Prebuilt checks never seen failing.** Every new check is seen failing once.
- **Label rows' wording.** New built-in name rows read "Accessible name of …".
- **Header/Footer refs typed `HTMLElement`.** This is now the rule for every `useRender` part (see Refs above).

**Library-wide, as milestone 3's final review triaged them:**
- **Duplicated `useRender` part helpers** (`useCardPart`, `useDialogPart`, `useAlertDialogPart`, `useDrawerPart`). Task 1 adds `usePart`, and this milestone's thirty-odd plain-element parts use it.
- **`mergeClassName("", className)`.** Milestone 3's minors name Popover, Tooltip, Menu and Context Menu, but on 2026-12-23 there were 15 calls in nine files: `alert-dialog.tsx` (2), `combobox.tsx`, `context-menu.tsx`, `dialog.tsx` (2), `drawer.tsx` (2), `menu.tsx` (3), `popover.tsx` (2), `select.tsx` and `tooltip.tsx`. Task 1 passes `className` through at every one.
- **SSR tests under jsdom can't catch a `window` access.** Not taken up: the docs build's static export server-renders every example in Node, inside `npm run verify`, which the final review judged enough.

**Not touched by this milestone.** Left for the final review's list:
- PopoverContent's `w-72` has no `max-w` cap.
- The drawer popup repeats `bg-popover text-popover-foreground`.
- check-dist's reverse check reads only `export {…}` blocks, and its `api` order is mixed.
- The 20rem cap test is upper-bound only.
- The container tests don't assert `collisionPadding` or `anchor`.
- No test passes `container` to AlertDialogContent.
- The tooltip's SSR and aria-label tests are weak.
- The Escape-in-Dialog focus test checks only that focus is inside the dialog.
- Own props are typed `Record<string, unknown>` in Card, Label and Alert. `usePart` keeps that type.
- Alert's 20px body sits about 2px off the chip's centre, as designed.
- Toast: `pending` grows without bound if no Toaster ever mounts, including a `toast()` called during a server render.
- Toast: the root has no `outline-hidden` and no project ring, so the browser's own focus outline shows.
- `toast.tsx`'s local `Status` type shadows the shared one, and `add()` keeps a redundant alias.

---

## File Structure

```
packages/ui/src/
├─ lib/
│  ├─ use-part.ts           PartProps, usePart (directive-free; registry item "use-part"; not in the barrel)
│  └─ pagination-range.ts   PaginationRangeItem, PaginationRangeOptions, paginationRange
│                           (directive-free; ships in the "pagination" item, as button-variants ships in "button"; in the barrel)
├─ components/ui/
│  ├─ tabs.tsx              Tabs, TabsList, TabsTrigger, TabsContent
│  ├─ accordion.tsx         Accordion, AccordionItem, AccordionTrigger, AccordionContent
│  ├─ collapsible.tsx       Collapsible, CollapsibleTrigger, CollapsibleContent
│  ├─ breadcrumbs.tsx       Breadcrumbs, BreadcrumbsList, BreadcrumbsItem, BreadcrumbsLink, BreadcrumbsPage,
│  │                        BreadcrumbsSeparator, BreadcrumbsEllipsis
│  ├─ pagination.tsx        Pagination, PaginationList, PaginationItem, PaginationLink, PaginationPrevious,
│  │                        PaginationNext, PaginationEllipsis
│  ├─ scroll-area.tsx       ScrollArea
│  ├─ badge.tsx, kbd.tsx, separator.tsx           Badge; Kbd; Separator
│  ├─ avatar.tsx            Avatar, AvatarImage, AvatarFallback, AvatarGroup
│  ├─ table.tsx             Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell,
│  │                        TableCaption, TableSortButton
│  ├─ progress.tsx, spinner.tsx, skeleton.tsx     Progress, ProgressLabel, ProgressValue; Spinner; Skeleton
│  └─ card.tsx, dialog.tsx, alert-dialog.tsx, drawer.tsx   onto usePart
│     and every file with a mergeClassName("", className) call   className passed through
│                           (each component with its .test.tsx; lib files with their .test.ts)
├─ styles/tokens.test.ts    ring and primary against muted
└─ index.ts                 every export above, except those marked "not in the barrel"
apps/docs/src/site/tabs.tsx (onto the library's Tabs), site/props-table.tsx (Kbd)
apps/docs/src/content/components.ts, components.test.ts, examples/<slug>-<name>.tsx, examples/index.ts
apps/docs/e2e/smoke.spec.ts
packages/ui/e2e/fixture/main.tsx, prebuilt-styles.spec.ts
scripts/registry/fixture/src/main.tsx, scripts/registry/check.ts, scripts/package/check-dist.ts
registry.json, README.md, wiki/
```

---

### Task 1: Groundwork for fourteen more components

**Files:**
- Modify: `scripts/registry/check.ts`
- Modify: `apps/docs/src/content/components.test.ts`, `components.ts` (`renderNote`), `apps/docs/src/examples/index.ts`
- Create: `packages/ui/src/lib/use-part.ts`, `use-part.test.tsx`
- Modify: `card.tsx`, `dialog.tsx`, `alert-dialog.tsx`, `drawer.tsx`, `registry.json`
- Modify: `alert-dialog.tsx`, `combobox.tsx`, `context-menu.tsx`, `dialog.tsx`, `drawer.tsx`, `menu.tsx`, `popover.tsx`, `select.tsx`, `tooltip.tsx`. `grep -n 'mergeClassName(""' packages/ui/src` finds them all.

**Interfaces:**
- Produces:
```ts
// lib/use-part.ts: no directive; not in the barrel
export type PartProps<Tag extends keyof React.JSX.IntrinsicElements> = Omit<useRender.ComponentProps<Tag>, "ref">;
/** A part on a plain element: its data-slot, our classes then the caller's className, our attributes then the caller's props. */
export function usePart<Tag extends keyof React.JSX.IntrinsicElements>(
  tag: Tag,                                 // useRender's defaultTagName
  slot: string,                             // data-slot
  classes: string,                          // cn(classes, props.className): the caller wins a Tailwind conflict
  props: PartProps<Tag>,                    // render is taken out; the rest merge after `own`, so the caller wins
  ref: React.ForwardedRef<HTMLElement>,
  own?: Record<string, unknown>,            // what the part sets itself, such as role, aria-current, type or data-variant
): React.ReactElement;
// A part that adds children of its own passes them in props: usePart(tag, slot, classes, { ...props, children: <>…</> }, ref, own).
// card.tsx keeps exporting CardPartProps, now PartProps<"div">.
```
  - Produces the registry item `use-part`:
    - type `registry:lib`
    - title "Use part"
    - description "Builds a component part on a plain element: its data-slot and classes, then the caller's className and props."
    - file `lib/use-part.ts`, of type `registry:lib`, placed after `popup-styles`
- Produces `startsWithUseClient(text: string): boolean` in `check.ts`. It skips leading whitespace, `//` comments and `/* */` comments, then tests for `"use client"` or `'use client'`. Every lib check in this milestone uses it.
- Produces `renderNote(element: string)` in `components.ts`. It takes any element name, such as `"nav"`, `"ol"`, `"table"` or `"button"`.

- [ ] **Step 1: Write the failing tests**
```ts
// apps/docs/src/content/components.test.ts
it("lists the examples in alphabetical order", () => {
  const keys = Object.keys(examples);
  expect(keys).toEqual([...keys].sort());
});
```
```tsx
// lib/use-part.test.tsx. Helper: const Part = forwardRef<HTMLElement, PartProps<"div">>((props, ref) =>
//   usePart("div", "thing", "flex px-4", props, ref, { role: "status" }));
it("renders its element with data-slot, its classes, then the caller's", () => {
  /* <Part className="mt-2" />: a DIV, data-slot "thing", class "flex px-4 mt-2" */
});
it("lets the caller's class win a Tailwind conflict", () => { /* className="px-2": class "flex px-2" */ });
it("renders another element with render, keeping its slot and classes", () => {
  /* render={<section />}: a SECTION with data-slot "thing" and class "flex px-4" */
});
it("sets its own attributes, and the caller's props win", () => {
  /* role is "status"; with role="alert" it is "alert" */
});
it("forwards the ref", () => { /* ref.current is the element */ });
```
- [ ] **Step 2: Watch them fail**
  - Run `npx vitest run --project docs`. Expected: FAIL in "lists the examples in alphabetical order", at `context-menu-basic`.
  - Run `npx vitest run --project ui use-part`. Expected: FAIL, because `use-part` does not resolve.
- [ ] **Step 3: Implement**
  - Move `"context-menu-basic"` to its alphabetical place in the `examples` Record.
  - Widen `renderNote`'s parameter to `string`.
  - **check.ts:** add `startsWithUseClient` and use it in the three lib checks in place of `/^\s*["']use client["']/`.
  - **use-part.ts.** Card, Dialog, Alert Dialog and Drawer drop their local `use*Part` helpers for it. Their parts keep every class, slot and attribute they have, and their tests pass unchanged.
  - **className passed through:** each part `grep -n 'mergeClassName(""' packages/ui/src` finds passes `className` to Base UI untouched. Afterwards the grep finds nothing, and their tests pass unchanged.
- [ ] **Step 4:** Rerun Step 2's commands. Expected: PASS.
- [ ] **Step 5: Ship**
  - **Prove the regex fix can fail:**
    - Make the first two lines of `packages/ui/src/lib/merge-class-name.ts` `// note` and `"use client";`.
    - Run `npm run registry:check`, which builds the registry from the sources itself. Expected: FAIL `src/lib/merge-class-name.ts: must not start with "use client"`. Before the fix this passed.
    - Restore the file.
  - **Registry:** add the `use-part` item. In `check.ts`:
    - assert that `src/ui/card.tsx` imports `@/lib/use-part`
    - assert that `startsWithUseClient` is false for `src/lib/use-part.ts`
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit,** pushing after each:
  - `Keep the docs examples in alphabetical order`
  - `Find a "use client" directive after leading comments`
  - `Let render notes name any element`
  - `Share one helper for plain-element parts`
  - `Pass className through on parts with no classes`

  Then open the draft PR:
  ```bash
  gh pr create --draft --base main --head glowyx-ui-navigation-data --title "Navigation, layout and data display (milestone 4)"
  ```
  The body is a summary plus a checklist of the fourteen components and Card's example. It has no AI attribution.

---

### Task 2: Tabs

**Files:**
- Create: `packages/ui/src/components/ui/tabs.tsx`, `tabs.test.tsx`
- Create: `apps/docs/src/examples/tabs-basic.tsx`, `tabs-vertical.tsx`
- Modify: `apps/docs/src/site/tabs.tsx`, `apps/docs/src/content/components.test.ts` (nav), `packages/ui/src/styles/tokens.test.ts`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `Tabs as BaseTabs` from `"@base-ui/react/tabs"`
  - `mergeClassName`
- Produces:
```ts
export type TabsProps = BaseTabs.Root.Props;
export const Tabs: Part<TabsProps, HTMLDivElement>;
//   "tabs": flex min-w-0 gap-3 data-[orientation=horizontal]:flex-col
export type TabsListProps = BaseTabs.List.Props;
export const TabsList: Part<TabsListProps, HTMLDivElement>;
//   activateOnFocus defaults to true, where Base UI's default is false: the arrow keys show each tab's panel as they reach it.
//   "tabs-list": inline-flex w-fit max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-[calc(var(--radius)*4)]
//     bg-muted p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
//     data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:rounded-xl
export type TabsTriggerProps = BaseTabs.Tab.Props;
export const TabsTrigger: Part<TabsTriggerProps, HTMLButtonElement>;
//   "tabs-trigger": inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap
//     rounded-[calc(var(--radius)*4)] px-3.5 font-medium text-muted-foreground text-sm outline-hidden transition-colors
//     hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring
//     data-active:bg-background data-active:text-foreground data-active:shadow-xs data-active:shadow-foreground/6
//     data-disabled:cursor-not-allowed data-disabled:opacity-50 data-[orientation=vertical]:justify-start
//     motion-reduce:transition-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0
export type TabsContentProps = BaseTabs.Panel.Props;
export const TabsContent: Part<TabsContentProps, HTMLDivElement>;
//   "tabs-content": min-w-0 flex-1 rounded-md outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring
```
- The selected tab draws its own pill, so there is no `Tabs.Indicator`. That keeps it right in the server's HTML, before any script runs, and while the list scrolls. jsdom never measures an indicator.
- The look comes from the docs' existing tabs, which this task replaces. A list too wide for its container scrolls sideways with its scrollbar hidden. Focusing a tab scrolls it into view natively, because Base UI's focus doesn't pass `preventScroll`.
- `apps/docs/src/site/tabs.tsx` keeps `Tabs({ label, items }: { label: string; items: TabItem[] })` and `TabItem`, so `preview.tsx` and `install-tabs.tsx` don't change. It imports the library's root as `Tabs as TabsRoot`, and renders:
  - `TabsRoot` with `defaultValue={0}`
  - `TabsList aria-label={label}`
  - one `TabsTrigger value={index}` per item
  - one `TabsContent value={index} keepMounted className="rounded-lg"` per item. `keepMounted` keeps every panel in the static HTML, and `rounded-lg` keeps the site's focus ring on the radius of its code blocks.

  Its comment drops "The library's own Tabs replace this in milestone 4".

- [ ] **Step 1: Write the failing tests**
```tsx
// tabs.test.tsx. Example(props): <Tabs defaultValue="account" {...props}> with tabs Account, Password and Billing
// (values "account", "password", "billing") in a TabsList aria-label="Settings", each with a TabsContent holding "<Name> panel".
it("shows the default tab's panel and leaves the others out", () => {
  /* defaultValue="password": tab Password has aria-selected="true"; tabpanel "Password" holds "Password panel";
     no tabpanel named "Account" */
});
it("shows each tab's panel as the arrow keys reach it", async () => {
  /* click Account, press ArrowRight: Password has focus and aria-selected="true", and its panel shows.
     End: Billing is focused and selected. Home: Account. */
});
it("waits for Enter or Space with activateOnFocus={false}", async () => {
  /* ArrowRight: Password has focus, Account is still selected. Enter: Password is selected. */
});
it("works controlled", async () => {
  /* value="account" onValueChange={spy}: click Password, spy's first argument is "password", Account stays selected */
});
it("keeps every panel in the page with keepMounted", () => {
  /* keepMounted on each TabsContent: three tabpanels in the DOM ({ hidden: true }), two with the hidden attribute */
});
it("moves with Arrow Down when vertical", async () => {
  /* orientation="vertical": the tablist has aria-orientation="vertical"; ArrowDown from Account selects Password */
});
// Shared tests:
//   className and ref on Tabs and TabsTrigger
//   data-slot ["tabs", "tabs-list", "tabs-trigger", "tabs-trigger", "tabs-trigger", "tabs-content"]
//   SSR: renderToString(<Example defaultValue="password" />) holds "Password panel" but not "Account panel",
//     and the Password tab's aria-selected="true"
//   axe
```
```ts
// tokens.test.ts: append to nonTextPairs, with the comment "a tab's focus ring on its list"
["ring", "muted"] as const,
```
- [ ] **Steps 2–4:** follow the recipe. The token row passes at once, at 4.49 light and 6.04 dark (R4).
- [ ] **Step 5: Ship**
  - **Registry:** `tabs`, title "Tabs", description "Panels of content shown one at a time, chosen from a row of tabs."
  - **Docs migration:** `site/tabs.tsx` as the Interfaces say. The smoke tests below must pass unchanged, because they pin the automatic activation:
    - "install tabs switch with the arrow keys"
    - "shows a preview, install tabs and props"
    - "the code toggle shows an example's source"
  - **Docs nav:** this is the first `navigation` entry.
    - Run `npx vitest run --project docs` with the entry added. Expected: FAIL in "groups components under the spec's category names, in the spec's order", because a new group appears.
    - Add "Navigation and layout" between "Overlays and feedback" and "Text effects" in that test.
  - **Docs entry:**
    - slug `tabs`, imports `["Tabs", "TabsContent", "TabsList", "TabsTrigger"]`
    - The usage is an `AccountTabs` function with two tabs, Profile and Password, and their panels.
  - **Docs examples:**
    - `tabs-basic`: `defaultValue="overview"` in `w-full max-w-md`, with the list `aria-label="Project"`. The panels:
      - Overview: "Three tasks are due this week, and one is waiting for review."
      - Activity: "The last change was merged two hours ago."
      - Settings: "Choose who can see this project and who can edit it."
    - `tabs-vertical`: `orientation="vertical"`, with the list `aria-label="Account settings"`. Tabs General, Notifications and Privacy, each with one sentence.
  - **Docs props:**
    - Tabs: `value`, `defaultValue`, `onValueChange`, `orientation`, with `everyPropOf("tabs", "Base UI's Tabs.Root")`
    - TabsList: `activateOnFocus`, default `true`, "Shows a tab's panel as soon as the arrow keys reach it. Set false to wait for Enter or Space."; and `loopFocus`, default `true`, "Moves focus from the last tab to the first, and back."
    - TabsTrigger: `value`, `disabled`
    - TabsContent: `value`, `keepMounted`
  - **Keyboard:**
    - Arrow keys: "Move to the previous or next tab and show its panel."
    - Home or End: "Moves to the first or last tab."
  - **Accessibility:** "Name the list with aria-label, or with aria-labelledby pointing at a heading. Only the selected tab is in the Tab order. The arrow keys move between tabs and show each panel as they reach it; pass activateOnFocus={false} when a panel is slow to show, so Enter or Space chooses it. A list too wide for its container scrolls sideways, and the focused tab scrolls into view."
  - **Smoke test:** "the Tabs example shows the panel of the tab you choose". Click Activity: "The last change was merged two hours ago." is visible.
  - **check-dist:** `Tabs`, `TabsContent`, `TabsContentProps`, `TabsList`, `TabsListProps`, `TabsProps`, `TabsTrigger`, `TabsTriggerProps`
  - **Prebuilt fixture:** `<div data-testid="tabs-narrow" style={{ width: 240 }}>` holding Tabs with `defaultValue="1"`, a `TabsList aria-label="Sections"` with eight tabs "Section 1"…"Section 8" (values "1"…"8"), and their panels.
  - **Prebuilt checks:**
```ts
test("a tab list wider than its container scrolls inside it, and End brings the last tab into view", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, host);
  await page.keyboard.press("Escape");
  const wrapper = page.getByTestId("tabs-narrow");
  const list = wrapper.locator("[data-slot=tabs-list]");
  const outer = await wrapper.boundingBox();
  const box = await list.boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual((outer?.x ?? 0) + (outer?.width ?? 0) + 0.5);
  expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await wrapper.getByRole("tab", { name: "Section 1" }).click();
  await page.keyboard.press("End");
  const last = wrapper.getByRole("tab", { name: "Section 8" });
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute("aria-selected", "true");
  const tab = await last.boundingBox();
  const view = await list.boundingBox();
  expect(tab?.x ?? 0).toBeGreaterThanOrEqual((view?.x ?? 0) - 0.5);
  expect((tab?.x ?? 0) + (tab?.width ?? 0)).toBeLessThanOrEqual((view?.x ?? 0) + (view?.width ?? 0) + 0.5);
});
test("the selected tab is drawn on its own fill inside the pill-shaped list", async ({ page }) => {
  /* Section 1's background is neither transparent nor the list's; Section 2's is transparent;
     the list's border-top-left-radius ≥ half its height */
});
```
  - **Seen failing:**
    - Drop `overflow-x-auto` and `max-w-full` from the list. Expected: the first check fails.
    - Drop `data-active:bg-background`. Expected: the second fails.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Tabs`, `Move the docs tabs onto the library's Tabs`, `Document Tabs`, `Check tabs in the prebuilt styles`. Then push.

---

### Task 3: Accordion

**Files:**
- Create: `packages/ui/src/components/ui/accordion.tsx`, `accordion.test.tsx`
- Create: `apps/docs/src/examples/accordion-basic.tsx`, `accordion-multiple.tsx`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `Accordion as BaseAccordion` from `"@base-ui/react/accordion"`
  - `mergeClassName`
  - `ChevronDownIcon` from `lucide-react`
- Produces:
```ts
export type AccordionProps = BaseAccordion.Root.Props; // Value = any, as RadioGroupProps does it
export const Accordion: Part<AccordionProps, HTMLDivElement>;
//   hiddenUntilFound defaults to true, where Base UI's default is false (Review Focus 5).
//   "accordion": flex w-full flex-col
export type AccordionItemProps = BaseAccordion.Item.Props;
export const AccordionItem: Part<AccordionItemProps, HTMLDivElement>;   // "accordion-item": border-border border-b last:border-b-0
export interface AccordionTriggerProps extends BaseAccordion.Trigger.Props {
  /** The level of the heading that holds the trigger. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}
export const AccordionTrigger: Part<AccordionTriggerProps, HTMLButtonElement>;
//   Header "accordion-header", rendered from a literal Record { 2: <h2 />, 3: <h3 />, … 6: <h6 /> }: flex
//   > Trigger "accordion-trigger" (gets the ref, className and rest): flex flex-1 cursor-pointer items-start justify-between
//       gap-4 rounded-md py-4 text-start font-medium text-sm outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring
//       data-disabled:cursor-not-allowed data-disabled:opacity-50
//       [&>svg]:text-muted-foreground hover:[&>svg]:text-foreground data-panel-open:[&>svg]:rotate-180
//     > children, then <ChevronDownIcon aria-hidden="true"
//         className="size-4 shrink-0 translate-y-0.5 transition-transform duration-150 motion-reduce:transition-none" />
export type AccordionContentProps = BaseAccordion.Panel.Props;
export const AccordionContent: Part<AccordionContentProps, HTMLDivElement>;
//   "accordion-content": h-(--accordion-panel-height) overflow-hidden text-sm transition-[height] duration-150 ease-out
//     data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none
//   > <div data-slot="accordion-body" className="pb-4"> holding the children (padding outside it would show when closed)
```
- Base UI 1.10's Accordion has no roving focus, following the APG update. Tab moves between triggers, and its `loopFocus` and `orientation` are deprecated, so the wrapper doesn't document them.
- Base UI sets `--accordion-panel-height` in pixels while a panel moves, and to `auto` once it is open. An open panel therefore grows with its content.
- With `hiddenUntilFound`, a closed panel stays mounted. Base UI sets `hidden="until-found"` on it in a layout effect; the server renders a plain `hidden`. Base UI opens the section on the browser's `beforematch` event.

- [ ] **Step 1: Write the failing tests**
```tsx
// accordion.test.tsx. Example(props): items "free" (Is there a free plan? / The free plan covers one project.),
// "cancel" (Can I cancel at any time? / You keep access until the end of the billing period.) and
// "refunds" (How do refunds work? / Ask within 14 days and we refund the payment in full.).
it("opens and closes a section from its trigger", async () => {
  /* click "Is there a free plan?": aria-expanded="true", and getByRole("region", { name: "Is there a free plan?" })
     shows the answer. Click again: aria-expanded="false", and the answer is not visible */
});
it("opens one section at a time unless multiple", async () => {
  /* open free, then cancel: free closes. With multiple, both stay open */
});
it("keeps closed panels in the page, hidden until found", () => {   // Review Focus 5
  render(<Example />);
  const answer = screen.getByText("Ask within 14 days and we refund the payment in full.");
  const panel = answer.closest("[data-slot=accordion-content]");
  expect(panel).toHaveAttribute("hidden", "until-found");
  expect(answer).not.toBeVisible();
  cleanup();
  render(<Example hiddenUntilFound={false} />);
  expect(screen.queryByText("Ask within 14 days and we refund the payment in full.")).toBeNull();
});
it("wraps each trigger in a heading at headingLevel", () => {
  /* by default, three headings at level 3; with headingLevel={2} on the first trigger,
     getByRole("heading", { level: 2, name: "Is there a free plan?" }) */
});
it("works controlled", async () => {
  /* value={["free"]} onValueChange={spy}: click cancel, spy's first argument is ["cancel"], and free stays open */
});
it("turns its chevron when open", async () => {
  /* the trigger holds an aria-hidden svg with class lucide-chevron-down; once open the trigger has data-panel-open */
});
// Shared tests:
//   className and ref on Accordion, and on AccordionTrigger, whose ref is the button
//   data-slot with the first section open: "accordion", then for each of the three items
//     "accordion-item", "accordion-header", "accordion-trigger", "accordion-content", "accordion-body"
//   SSR (Review Focus 5): renderToString(<Example defaultValue={["free"]} />) holds all three answers
//   axe, closed and open
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `accordion`, title "Accordion", description "A stack of sections that each open to show more."
  - **Docs entry:**
    - slug `accordion`, imports `["Accordion", "AccordionContent", "AccordionItem", "AccordionTrigger"]`
    - The usage is a `Faq` function with two items.
  - **Docs examples:**
    - `accordion-basic`: the three test items, in `w-full max-w-md`
    - `accordion-multiple`: `multiple` with `defaultValue={["shipping"]}`. The sections:
      - Shipping: "Orders ship within two working days."
      - Returns: "Returns are free for 30 days."
      - Warranty: "Every product has a two-year warranty."
  - **Docs props:**
    - Accordion: `value`, `defaultValue`, `onValueChange`, `multiple`, `hiddenUntilFound` (default `true`), `disabled`, with `everyPropOf("accordion", "Base UI's Accordion.Root")`
      - The `hiddenUntilFound` row: "Keeps closed panels in the page, hidden until found, so find in page and search engines reach their text. Set false to leave closed panels out."
    - AccordionItem: `value`, `disabled`
    - AccordionTrigger: `headingLevel`, default `3`
  - **Keyboard:**
    - Enter or Space: "Opens or closes the focused section."
    - Tab: "Moves to the next trigger, or into an open section."
  - **Accessibility:** "Each trigger is a button inside a heading, level 3 unless you set headingLevel to fit your page. Closed panels stay in the page, hidden until found, so the browser's find in page and search engines reach their text; pass hiddenUntilFound={false} to leave them out."
  - **Motion:** "A section opens and closes over 150 ms, and its arrow turns; with reduced motion both happen at once."
  - **Smoke test:** "the Accordion example opens a section and shows its answer"
  - **check-dist:** `Accordion`, `AccordionContent`, `AccordionContentProps`, `AccordionItem`, `AccordionItemProps`, `AccordionProps`, `AccordionTrigger`, `AccordionTriggerProps`
  - **Prebuilt fixture:** `<div data-testid="accordion" style={{ width: 300 }}>` holding an Accordion with two items:
    - Returns: "Returns are free for 30 days."
    - Details: a small `GrowingPanel` component whose "Show more" button adds a `<p style={{ height: 200 }}>`
  - **Prebuilt checks:**
```ts
test("a closed accordion panel is hidden until found, and opens when the browser finds its text", async ({ page }) => {
  await open(page, host);
  await page.keyboard.press("Escape");
  const accordion = page.getByTestId("accordion");
  const panel = accordion.locator("[data-slot=accordion-content]", { hasText: "Returns are free for 30 days." });
  await expect(panel).toHaveAttribute("hidden", "until-found");
  await expect(panel).toBeHidden();
  await panel.evaluate((el) => el.dispatchEvent(new Event("beforematch")));
  await expect(panel).toBeVisible();
  await expect(accordion.getByRole("button", { name: "Returns" })).toHaveAttribute("aria-expanded", "true");
});
test("an open accordion panel grows with its content", async ({ page }) => {
  /* open Details; poll until the panel's --accordion-panel-height is "auto"; click "Show more":
     the panel's clientHeight equals its scrollHeight, and is over 200 */
});
```
  - If Chromium gives the closed panel a box, so that `toBeHidden()` fails with the attribute in place, assert that its `clientHeight` is 0 instead, and record a ruling.
  - **Seen failing:**
    - Drop the `hiddenUntilFound` default. Expected: the first check fails, because the panel isn't in the page.
    - Add `max-h-24` to the panel. Expected: the second fails.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Accordion`, `Document Accordion`, `Check the accordion in the prebuilt styles`. Then push.

---

### Task 4: Collapsible

**Files:**
- Create: `packages/ui/src/components/ui/collapsible.tsx`, `collapsible.test.tsx`, `apps/docs/src/examples/collapsible-basic.tsx`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `Collapsible as BaseCollapsible` from `"@base-ui/react/collapsible"`
  - `mergeClassName`
  - in the example: `Button`
- Produces:
```ts
export type CollapsibleProps = BaseCollapsible.Root.Props;
export const Collapsible: Part<CollapsibleProps, HTMLDivElement>;
//   "collapsible": no classes, so className goes to Base UI untouched
export type CollapsibleTriggerProps = BaseCollapsible.Trigger.Props;
export const CollapsibleTrigger: Part<CollapsibleTriggerProps, HTMLButtonElement>;
//   "collapsible-trigger": outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring
//   It has no shape or colour, so render={<Button … />} keeps the Button's look.
export type CollapsibleContentProps = BaseCollapsible.Panel.Props;
export const CollapsibleContent: Part<CollapsibleContentProps, HTMLDivElement>;
//   "collapsible-content": h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-150 ease-out
//     data-starting-style:h-0 data-ending-style:h-0 motion-reduce:transition-none
```
- Collapsible keeps Base UI's defaults, so closed content unmounts. It often holds form fields, and a hidden-until-found field would still submit with the form.

- [ ] **Step 1: Write the failing tests**
```tsx
// Example(props): Collapsible > CollapsibleTrigger "Show items" + CollapsibleContent "Notebook, pen set and desk lamp."
it("opens and closes its content from the trigger", async () => {
  /* aria-expanded="false" and no content; click: aria-expanded="true" and the content shows; click: gone */
});
it("works controlled", async () => {
  /* open={false} onOpenChange={spy}: click calls spy with true first, and the content stays closed */
});
it("passes a className function through to Base UI", async () => {
  /* className={(state) => (state.open ? "is-open" : "is-closed")}: the root has class "is-closed"; click: "is-open" */
});
it("keeps its content in the page with keepMounted", () => {
  /* keepMounted on CollapsibleContent: the content is in the DOM with the hidden attribute */
});
// Shared tests:
//   className and ref on Collapsible (a string) and CollapsibleTrigger
//   data-slot, open: ["collapsible", "collapsible-trigger", "collapsible-content"]
//   SSR: renderToString(<Example defaultOpen />) holds the content
//   axe, closed and open
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `collapsible`, title "Collapsible", description "One section that opens and closes from a trigger."
  - **Docs entry:**
    - slug `collapsible`, imports `["Collapsible", "CollapsibleContent", "CollapsibleTrigger"]`
    - The usage is an `OrderItems` function.
  - **Docs example:** `collapsible-basic`.
    - "Order #4021", with `CollapsibleTrigger render={<Button variant="ghost" size="sm" />}` "Show items".
    - The content is a list of Notebook, Pen set and Desk lamp.
  - **Docs props:**
    - Collapsible: `open`, `defaultOpen`, `onOpenChange`, `disabled`, with `everyPropOf("collapsible", "Base UI's Collapsible.Root")`
    - CollapsibleContent: `keepMounted`, and `hiddenUntilFound` (default `false`)
  - **Keyboard:** Enter or Space: "Opens or closes the content."
  - **Accessibility:** "The trigger is a button that tells screen readers whether the content is open. Name it after what it shows; its name needn't change when it opens."
  - **Motion:** "The content opens and closes over 150 ms; with reduced motion it appears and goes at once."
  - **Smoke test:** "the Collapsible example shows its content when opened"
  - **check-dist:** `Collapsible`, `CollapsibleContent`, `CollapsibleContentProps`, `CollapsibleProps`, `CollapsibleTrigger`, `CollapsibleTriggerProps`
  - **Prebuilt fixture:** `<div data-testid="collapsible" style={{ width: 300 }}>` holding a Collapsible whose content is three lines of text.
  - **Prebuilt check:** "an open collapsible shows all of its content, and none once closed".
    - Click the trigger. Poll until `--collapsible-panel-height` is "auto". Expected: the content's clientHeight equals its scrollHeight, and is over 0.
    - Click again. Expected: the content is hidden.
    - Seen failing: add `max-h-4` to the content.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Collapsible`, `Document Collapsible`, `Check the collapsible in the prebuilt styles`. Then push.

---

### Task 5: Breadcrumbs

**Files:**
- Create: `packages/ui/src/components/ui/breadcrumbs.tsx`, `breadcrumbs.test.tsx`
- Create: `apps/docs/src/examples/breadcrumbs-basic.tsx`, `breadcrumbs-collapsed.tsx`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `usePart` and `PartProps`
  - `ChevronRightIcon` and `EllipsisIcon` from `lucide-react`
  - in an example: Menu's parts
- Produces:
```ts
export interface BreadcrumbsOwnProps {
  /** Accessible name of the navigation landmark. Default "Breadcrumbs". */
  label?: string;
}
export type BreadcrumbsProps = BreadcrumbsOwnProps & PartProps<"nav">;
export const Breadcrumbs: Part<BreadcrumbsProps, HTMLElement>;          // "breadcrumbs": nav, aria-label={label}; no classes
export type BreadcrumbsListProps = PartProps<"ol">;
export const BreadcrumbsList: Part<BreadcrumbsListProps, HTMLElement>;
//   "breadcrumbs-list": ol, flex list-none flex-wrap items-center gap-1.5 wrap-break-word text-muted-foreground text-sm
//   (list-none, because the prebuilt stylesheet has no preflight to take the numbers off)
export type BreadcrumbsItemProps = PartProps<"li">;
export const BreadcrumbsItem: Part<BreadcrumbsItemProps, HTMLElement>;  // "breadcrumbs-item": li, inline-flex min-w-0 items-center gap-1.5
export type BreadcrumbsLinkProps = PartProps<"a">;
export const BreadcrumbsLink: Part<BreadcrumbsLinkProps, HTMLElement>;
//   "breadcrumbs-link": a, rounded-sm outline-hidden transition-colors hover:text-foreground
//     focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none
export type BreadcrumbsPageProps = PartProps<"span">;
export const BreadcrumbsPage: Part<BreadcrumbsPageProps, HTMLElement>;  // "breadcrumbs-page": span, aria-current="page"; text-foreground
export type BreadcrumbsSeparatorProps = PartProps<"li">;
export const BreadcrumbsSeparator: Part<BreadcrumbsSeparatorProps, HTMLElement>;
//   "breadcrumbs-separator": li, role="presentation" aria-hidden="true"; flex items-center [&>svg]:size-3.5 rtl:[&>svg]:rotate-180;
//   children default to <ChevronRightIcon />
export interface BreadcrumbsEllipsisOwnProps {
  /** Accessible name of the pages it stands for. Default "More pages". */
  label?: string;
}
export type BreadcrumbsEllipsisProps = BreadcrumbsEllipsisOwnProps & PartProps<"span">;
export const BreadcrumbsEllipsis: Part<BreadcrumbsEllipsisProps, HTMLElement>;
//   "breadcrumbs-ellipsis": span, flex size-5 items-center justify-center [&>svg]:size-4;
//   children: <EllipsisIcon aria-hidden="true" /> and <span className="sr-only">{label}</span>
```
- A separator is an `li` hidden from screen readers. axe's list rule skips children that are hidden from screen readers, so the `ol` stays valid.

- [ ] **Step 1: Write the failing tests**
```tsx
// Example: Home (href "/") › Components (href "/components/") › Breadcrumbs (BreadcrumbsPage), separated by BreadcrumbsSeparator.
it("is a navigation landmark named Breadcrumbs, with the current page marked", () => {
  /* getByRole("navigation", { name: "Breadcrumbs" }); label="Fil d'Ariane" renames it; getByRole("list").tagName is "OL";
     links Home (href "/") and Components; "Breadcrumbs" has aria-current="page" and is not a link */
});
it("hides its separators from screen readers", () => {
  /* each [data-slot=breadcrumbs-separator] has aria-hidden="true" and role="presentation";
     getAllByRole("listitem") has 3 entries; the default separator is an svg with class lucide-chevron-right;
     <BreadcrumbsSeparator>/</BreadcrumbsSeparator> shows "/" and no svg */
});
it("names the ellipsis for screen readers", () => {
  /* "More pages" sits in a .sr-only span; the svg (lucide-ellipsis) is aria-hidden; label="Plus de pages" renames it */
});
// Shared tests:
//   className and ref on Breadcrumbs and BreadcrumbsLink
//   data-slot ["breadcrumbs", "breadcrumbs-list", "breadcrumbs-item", "breadcrumbs-link", "breadcrumbs-separator",
//     "breadcrumbs-item", "breadcrumbs-link", "breadcrumbs-separator", "breadcrumbs-item", "breadcrumbs-page"]
//   SSR, axe
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `breadcrumbs`, title "Breadcrumbs", description "The trail of pages that leads to the current one."
  - **Docs entry:**
    - slug `breadcrumbs`
    - imports `["Breadcrumbs", "BreadcrumbsItem", "BreadcrumbsLink", "BreadcrumbsList", "BreadcrumbsPage", "BreadcrumbsSeparator"]`
    - The usage is the test's trail.
  - **Docs examples:**
    - `breadcrumbs-basic`: Home › Components › Breadcrumbs. Links point at `#`.
    - `breadcrumbs-collapsed`: Home › … › Components › Breadcrumbs.
      - The ellipsis sits inside a `MenuTrigger`, which it names "More pages". MenuTrigger has no classes of its own, so it takes BreadcrumbsLink's: `rounded-sm outline-hidden transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none`.
      - The Menu holds MenuLinkItems "Guides" and "Getting started".
  - **Docs props:**
    - Breadcrumbs: `label`, from `PropDocs<BreadcrumbsOwnProps>`. Its inherits note is `renderNote("nav")`, with text "Every part also takes render, className and any attribute of its element. More on render in".
    - BreadcrumbsSeparator: `children`, type `ReactNode`, default "a chevron", "The mark between two items."
    - BreadcrumbsEllipsis: `label`
  - **Accessibility:** "Breadcrumbs is a navigation landmark named "Breadcrumbs" (set label to rename it) holding an ordered list. BreadcrumbsPage marks the current page with aria-current. Separators are hidden from screen readers, and their chevrons point the other way in right-to-left pages."
  - **check-dist:**
    - `Breadcrumbs`, `BreadcrumbsEllipsis`, `BreadcrumbsEllipsisOwnProps`, `BreadcrumbsEllipsisProps`
    - `BreadcrumbsItem`, `BreadcrumbsItemProps`, `BreadcrumbsLink`, `BreadcrumbsLinkProps`
    - `BreadcrumbsList`, `BreadcrumbsListProps`, `BreadcrumbsOwnProps`, `BreadcrumbsPage`, `BreadcrumbsPageProps`
    - `BreadcrumbsProps`, `BreadcrumbsSeparator`, `BreadcrumbsSeparatorProps`
  - **Prebuilt fixture:** `<div data-testid="breadcrumbs-long">`, with no width of its own. It holds a trail of five long items, the last a BreadcrumbsPage:
    - Workspace settings
    - Billing and invoices
    - Payment methods
    - Corporate cards
    - Add a new card
  - **Prebuilt check (Review Focus 4):** "a long breadcrumb trail wraps on a 320px phone instead of widening the page"
    - Use a 320×640 viewport, and press Escape.
    - Expected:
      - The last item's top is below the first item's, because the trail wrapped.
      - The last item's right edge is ≤ 320.
      - `document.documentElement.scrollWidth <= window.innerWidth`.
      - The list's computed `list-style-type` is "none", so no item shows a number.
    - Seen failing: drop `flex-wrap` from the list and `min-w-0` from the items.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Breadcrumbs`, `Document Breadcrumbs`, `Check breadcrumbs on a phone in the prebuilt styles`. Then push.

---

### Task 6: Pagination

**Files:**
- Create: `packages/ui/src/lib/pagination-range.ts`, `pagination-range.test.ts`
- Create: `packages/ui/src/components/ui/pagination.tsx`, `pagination.test.tsx`, `apps/docs/src/examples/pagination-basic.tsx`
- Modify: `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `usePart` and `PartProps`
  - `buttonVariants`, imported from `./button.js` as Dialog and Toast do, so the registry item depends on `button`
  - `ChevronLeftIcon`, `ChevronRightIcon` and `EllipsisIcon`
- Produces:
```ts
// lib/pagination-range.ts: no directive, so a server component can call it; in the barrel
export type PaginationRangeItem = number | "ellipsis";
export interface PaginationRangeOptions {
  /** The current page, counting from 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** How many pages to show on each side of the current one. Default 1. */
  siblings?: number;
}
/** The pages to show: the first, the last, the current one and its siblings, with "ellipsis" in each gap. */
export function paginationRange(options: PaginationRangeOptions): PaginationRangeItem[];
```
```
slots = 2 × siblings + 5; page is clamped to 1…pageCount
pageCount ≤ slots                  → 1 … pageCount
page ≤ siblings + 3                → 1 … (2 × siblings + 3), "ellipsis", pageCount
page ≥ pageCount − siblings − 2    → 1, "ellipsis", (pageCount − 2 × siblings − 2) … pageCount
otherwise                          → 1, "ellipsis", page − siblings … page + siblings, "ellipsis", pageCount
```
- Past `slots` pages, every list has exactly `slots` entries, so the control keeps its width as the page changes. An ellipsis always stands for two or more pages.
```ts
// pagination.tsx
export interface PaginationOwnProps {
  /** Accessible name of the navigation landmark. Default "Pagination". */
  label?: string;
}
export type PaginationProps = PaginationOwnProps & PartProps<"nav">;
export const Pagination: Part<PaginationProps, HTMLElement>;      // "pagination": nav, aria-label={label}; flex w-full justify-center
export type PaginationListProps = PartProps<"ul">;
export const PaginationList: Part<PaginationListProps, HTMLElement>;
//   "pagination-list": ul, flex list-none flex-wrap items-center justify-center gap-1
//   (list-none, because the prebuilt stylesheet has no preflight to take the bullets off)
export type PaginationItemProps = PartProps<"li">;
export const PaginationItem: Part<PaginationItemProps, HTMLElement>;   // "pagination-item": li; no classes
export interface PaginationLinkOwnProps {
  /** Marks the current page: aria-current="page", in the outline style. */
  current?: boolean;
  /** Dims the link and takes it out of use: no href, role="link", aria-disabled="true" and data-disabled.
   *  On a part rendered as a button, put disabled on the button instead. */
  disabled?: boolean;
}
export type PaginationLinkProps = PaginationLinkOwnProps & PartProps<"a">;
export const PaginationLink: Part<PaginationLinkProps, HTMLElement>;
//   "pagination-link": a, cn(buttonVariants({ variant: current ? "outline" : "ghost" }),
//     "h-9 min-w-9 px-2.5 tabular-nums sm:h-10 sm:min-w-10 sm:px-3 disabled:cursor-not-allowed disabled:opacity-50")
export interface PaginationStepOwnProps {
  /** Accessible name, and the text shown from the sm breakpoint up. Default "Previous", or "Next". */
  label?: string;
  /** As on PaginationLink. */
  disabled?: boolean;
}
export type PaginationPreviousProps = PaginationStepOwnProps & PartProps<"a">;
export const PaginationPrevious: Part<PaginationPreviousProps, HTMLElement>;
//   "pagination-previous": a, cn(buttonVariants({ variant: "ghost" }),
//     "h-9 min-w-9 gap-1 px-2.5 sm:h-10 disabled:cursor-not-allowed disabled:opacity-50");
//   children: <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />,
//     then <span className="sr-only sm:not-sr-only">{label}</span>
export type PaginationNextProps = PaginationStepOwnProps & PartProps<"a">;
export const PaginationNext: Part<PaginationNextProps, HTMLElement>;
//   "pagination-next": as PaginationPrevious, with the text first and <ChevronRightIcon … className="rtl:rotate-180" /> after it
export interface PaginationEllipsisOwnProps {
  /** Accessible name of the pages it stands for. Default "More pages". */
  label?: string;
}
export type PaginationEllipsisProps = PaginationEllipsisOwnProps & PartProps<"span">;
export const PaginationEllipsis: Part<PaginationEllipsisProps, HTMLElement>;
//   "pagination-ellipsis": span, flex size-9 items-center justify-center text-muted-foreground sm:size-10 [&>svg]:size-4;
//   children: <EllipsisIcon aria-hidden="true" /> and <span className="sr-only">{label}</span>
```
- `buttonVariants`' `data-disabled:` classes give a disabled link its look. The `disabled:` classes cover a part rendered as a native `<button disabled>`.

- [ ] **Step 1: Write the failing tests**
```ts
// lib/pagination-range.test.ts
it("lists every page when they fit", () => {
  expect(paginationRange({ page: 3, pageCount: 5 })).toEqual([1, 2, 3, 4, 5]);
});
it("shortens a long range around the current page", () => {
  expect(paginationRange({ page: 1, pageCount: 10 })).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
  expect(paginationRange({ page: 5, pageCount: 10 })).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
  expect(paginationRange({ page: 10, pageCount: 10 })).toEqual([1, "ellipsis", 6, 7, 8, 9, 10]);
  expect(paginationRange({ page: 5, pageCount: 10, siblings: 0 })).toEqual([1, "ellipsis", 5, "ellipsis", 10]);
});
it("keeps one length on every page, and never hides a single page behind an ellipsis", () => {
  for (const siblings of [0, 1, 2]) {
    for (let page = 1; page <= 20; page += 1) {
      const range = paginationRange({ page, pageCount: 20, siblings });
      expect(range).toHaveLength(2 * siblings + 5);
      for (const [i, item] of range.entries()) {
        if (item === "ellipsis") expect(Number(range[i + 1]) - Number(range[i - 1])).toBeGreaterThanOrEqual(3);
      }
    }
  }
});
it("clamps the page, and gives no pages for none", () => {
  expect(paginationRange({ page: 0, pageCount: 10 })).toEqual(paginationRange({ page: 1, pageCount: 10 }));
  expect(paginationRange({ page: 99, pageCount: 10 })).toEqual(paginationRange({ page: 10, pageCount: 10 }));
  expect(paginationRange({ page: 1, pageCount: 0 })).toEqual([]);
});
```
```tsx
// pagination.test.tsx. Example: Previous, pages from paginationRange({ page: 5, pageCount: 10 }) with page 5 current,
// ellipses, Next; links href={`?page=${n}`}.
it("is a navigation landmark named Pagination, with the current page marked", () => {
  /* getByRole("navigation", { name: "Pagination" }); label="Pages" renames it; link "5" has aria-current="page";
     link "4" has no aria-current */
});
it("names Previous and Next on every screen size", () => {
  /* links named "Previous" and "Next"; each name sits in a span with classes sr-only and sm:not-sr-only;
     their chevrons are aria-hidden (lucide-chevron-left, lucide-chevron-right); label="Précédent" renames Previous */
});
it("takes a disabled link out of use", () => {
  /* <PaginationPrevious disabled href="?page=4" />: getByRole("link", { name: "Previous" }) has aria-disabled="true"
     and data-disabled, and no href */
});
it("says what the ellipsis stands for", () => { /* "More pages" in .sr-only; the svg is aria-hidden; label renames */ });
it("renders a page as a button with render", async () => {
  /* <PaginationLink current render={<button type="button" onClick={spy} />}>3</PaginationLink>:
     button "3" with aria-current="page"; click calls spy once */
});
// Shared tests:
//   className and ref on Pagination and PaginationLink
//   data-slot: "pagination", "pagination-list", then "pagination-item" followed by its child's slot for each of
//     previous, link (1), ellipsis, link (4), link (5), link (6), ellipsis, link (10), next
//   SSR, axe
```
- [ ] **Steps 2–4:** follow the recipe, running both test files.
- [ ] **Step 5: Ship**
  - **Registry:** `pagination`, title "Pagination", description "Links to the pages of a long list, with the current page marked."
    - Its files are `components/ui/pagination.tsx` (`registry:ui`) and `lib/pagination-range.ts` (`registry:lib`), as `button` carries `button-variants`.
  - **check.ts:**
    - `src/ui/pagination.tsx` imports `@/lib/pagination-range` and `@/ui/button`.
    - `startsWithUseClient` is false for `src/lib/pagination-range.ts`.
  - **Docs entry:**
    - slug `pagination`
    - imports `["Pagination", "PaginationEllipsis", "PaginationItem", "PaginationLink", "PaginationList", "PaginationNext", "PaginationPrevious", "paginationRange"]`
    - The usage is a server-friendly `ResultsPages({ page })`. It maps `paginationRange({ page, pageCount: 12 })` to links `href={`?page=${n}`}`, and Previous and Next are `disabled` at the ends.
  - **Docs example:** `pagination-basic`, starting with `"use client"`.
    - It holds `useState(5)` over ten pages.
    - Each page is `PaginationLink render={<button type="button" onClick={…} />}`, with `current` on the current one.
    - Previous and Next are buttons too. Each carries `disabled` on its button at its end.
  - **Docs props:**
    - Pagination: `label`. Its inherits note is `renderNote("nav")`, with text "Every part also takes render, className and any attribute of its element. More on render in".
    - PaginationLink: `current`, `disabled`
    - "PaginationPrevious and PaginationNext": `label`, `disabled`
    - PaginationEllipsis: `label`
    - "paginationRange()": `page`, `pageCount`, `siblings` (default `1`), from `PropDocs<PaginationRangeOptions>`
  - **Accessibility:** "Pagination is a navigation landmark named "Pagination" (set label to rename it). Mark the current page with current, which sets aria-current="page". On small screens Previous and Next show only their arrows and keep their names. A disabled link is announced as unavailable. paginationRange keeps the number of entries steady, so the control doesn't change width from page to page."
  - **Smoke test:** "the Pagination example moves to the page you press". Click "6": it has `aria-current="page"`.
  - **check-dist:**
    - `Pagination`, `PaginationEllipsis`, `PaginationEllipsisOwnProps`, `PaginationEllipsisProps`
    - `PaginationItem`, `PaginationItemProps`, `PaginationLink`, `PaginationLinkOwnProps`, `PaginationLinkProps`
    - `PaginationList`, `PaginationListProps`, `PaginationNext`, `PaginationNextProps`, `PaginationOwnProps`
    - `PaginationPrevious`, `PaginationPreviousProps`, `PaginationProps`, `PaginationStepOwnProps`
    - `paginationRange`, `PaginationRangeItem`, `PaginationRangeOptions`
  - **Prebuilt fixture:** a Pagination from `paginationRange({ page: 5, pageCount: 10 })`, with links `href="#"`. Previous and Next included, page 5 current, and no width of its own.
  - **Prebuilt check (Review Focus 4):**
```ts
test("a ten-page pagination fits a 320px phone, and Previous and Next keep their names", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, host);
  await page.keyboard.press("Escape");
  const nav = page.getByRole("navigation", { name: "Pagination" });
  const previous = nav.getByRole("link", { name: "Previous" });
  await expect(previous).toBeVisible();
  await expect(nav.getByRole("link", { name: "Next" })).toBeVisible();
  expect((await previous.boundingBox())?.width).toBeLessThanOrEqual(36.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await nav.locator("[data-slot=pagination-list]").evaluate((el) => getComputedStyle(el).listStyleType)).toBe("none");
  await page.setViewportSize({ width: 1280, height: 720 });
  expect((await previous.boundingBox())?.width).toBeGreaterThan(60);
});
```
  - **Seen failing:** drop `flex-wrap` from the list. Nine 36px items don't fit in 320px.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add a pagination range helper`, `Add Pagination`, `Document Pagination`, `Check pagination on a phone in the prebuilt styles`. Then push.

---

### Task 7: Scroll Area

**Files:**
- Create: `packages/ui/src/components/ui/scroll-area.tsx`, `scroll-area.test.tsx`
- Create: `apps/docs/src/examples/scroll-area-basic.tsx`, `scroll-area-horizontal.tsx`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `ScrollArea as BaseScrollArea` from `"@base-ui/react/scroll-area"`
  - `mergeClassName`
- Produces:
```ts
export interface ScrollAreaProps extends BaseScrollArea.Root.Props {
  /** A ref to the scrolling element, for scrolling it from code. */
  viewportRef?: React.Ref<HTMLDivElement>;
}
export const ScrollArea: Part<ScrollAreaProps, HTMLDivElement>;
//   Root "scroll-area" (ref, className, rest): relative flex min-h-0 flex-col
//   > Viewport "scroll-area-viewport" (ref viewportRef): min-h-0 flex-auto rounded-[inherit] outline-hidden
//       focus-visible:ring-[3px] focus-visible:ring-ring
//     > Content "scroll-area-content", holding the children
//   > Scrollbar "scroll-area-scrollbar" with orientation "vertical", then another with "horizontal":
//       flex touch-none select-none p-0.5 data-[orientation=horizontal]:h-2.5 data-[orientation=vertical]:w-2.5
//     > Thumb "scroll-area-thumb": rounded-full bg-input data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full
//   > Corner "scroll-area-corner"
```
- The caller sets the size, as in `className="h-72"` or `max-h-72`. The flex column lets the viewport fill a fixed height and shrink under a maximum.
- Base UI renders a scrollbar only while its axis overflows, positions it absolutely and sizes the thumb through `--scroll-area-thumb-*`. Both scrollbars are always declared.
- The viewport joins the Tab order only once it overflows, which is Base UI's `tabIndex`.
- The scrollbar stays visible whenever there is overflow; it doesn't wait for a hover, so the overflow can be seen. The thumb is `input`, which is pinned at 3:1 against `background`, `card` and `popover`. `border` would be 1.31:1.

- [ ] **Step 1: Write the failing tests**
```tsx
// Example: <ScrollArea className="h-40"> holding 30 lines "Release 1"…"Release 30".
it("renders its children inside the scrolling viewport", () => {
  /* "Release 1" is inside [data-slot=scroll-area-viewport] > [data-slot=scroll-area-content];
     the viewport's style has overflow "scroll" */
});
it("gives viewportRef the scrolling element", () => { /* ref.current is [data-slot=scroll-area-viewport] */ });
it("keeps the viewport out of the Tab order while nothing overflows", () => {
  /* jsdom measures no overflow: the viewport's tabIndex is -1 (Base UI's behaviour, pinned here) */
});
// Shared tests:
//   className and ref on ScrollArea, whose ref is the root
//   data-slot ["scroll-area", "scroll-area-viewport", "scroll-area-content"]; scrollbars render only once a browser measures overflow
//   SSR, axe
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `scroll-area`, title "Scroll Area", description "A scrolling region with a slim scrollbar drawn in the theme."
  - **Docs entry:** slug `scroll-area`, imports `["ScrollArea"]`. The usage is a `Releases` list in `h-72 w-48 rounded-md border border-border`.
  - **Docs examples:**
    - `scroll-area-basic`: "Releases", 40 rows from "v2.40" down to "v2.1", in `h-72 w-48 rounded-md border border-border`, with `p-4` content
    - `scroll-area-horizontal`: twelve `w-36 shrink-0` tiles in a row, in `w-full max-w-md rounded-md border border-border`
  - **Docs props:** ScrollArea: `viewportRef`, with `everyPropOf("scroll-area", "Base UI's ScrollArea.Root")`.
  - **Keyboard:**
    - Arrow keys: "Scroll the focused region."
    - Page Up or Page Down: "Scroll it by about a screen."
    - Home or End: "Scroll to the start or the end."
  - **Accessibility:** "Once its content overflows, the scrolling region joins the Tab order, so keyboard users can scroll it. The scrollbar is for the pointer and is hidden from screen readers."
  - **check-dist:** `ScrollArea`, `ScrollAreaProps`
  - **Prebuilt fixture:** `<ScrollArea data-testid="scroll-area" style={{ height: 120, width: 240 }}>` with 30 lines.
  - **Prebuilt check:** "a scroll area that overflows takes focus, shows its ring, scrolls with the arrow keys and draws its thumb"
    - Press Escape, then `tabTo` the viewport. Expected: `ring(viewport).ringAlpha` is 1.
    - Press ArrowDown three times. Expected: `expect.poll` sees the viewport's `scrollTop` above 0, since keyboard scrolling can be smooth.
    - Expected: the vertical `[data-slot=scroll-area-thumb]` is visible, between 10px and 120px tall, and not transparent.
    - Seen failing: drop `bg-input` from the thumb.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Scroll Area`, `Document Scroll Area`, `Check the scroll area in the prebuilt styles`. Then push.

---

### Task 8: Badge, Kbd and Separator

**Files:**
- Create in `packages/ui/src/components/ui/`: `badge.tsx`, `kbd.tsx`, `separator.tsx`, each with its `.test.tsx`
- Create: `apps/docs/src/examples/badge-variants.tsx`, `kbd-basic.tsx`, `separator-basic.tsx`
- Modify: `apps/docs/src/site/props-table.tsx`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `usePart` and `PartProps`
  - `statusClasses` from `lib/status-styles.ts`
  - `Separator as BaseSeparator` from `"@base-ui/react/separator"`, and `mergeClassName`
- Produces:
```ts
// badge.tsx
export interface BadgeOwnProps {
  /** Default "default". */
  variant?: "default" | "secondary" | "outline" | "info" | "success" | "warning" | "error";
}
export type BadgeProps = BadgeOwnProps & PartProps<"span">;
export const Badge: Part<BadgeProps, HTMLElement>;
//   "badge": span, data-variant; inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap
//     rounded-[calc(var(--radius)*4)] border border-transparent px-2 py-0.5 font-medium text-xs tabular-nums outline-hidden
//     focus-visible:ring-[3px] focus-visible:ring-ring [&>svg]:pointer-events-none [&>svg]:size-3 [&>svg]:shrink-0,
//   plus a literal Record: default "bg-primary text-primary-foreground" · secondary "bg-secondary text-secondary-foreground"
//     · outline "border-border text-foreground" · info, success, warning, error: statusClasses[the same name]

// kbd.tsx
export type KbdProps = PartProps<"kbd">;
export const Kbd: Part<KbdProps, HTMLElement>;
//   "kbd": kbd, inline-flex h-5 min-w-5 items-center justify-center gap-1 rounded-sm border border-border bg-muted px-1.5
//     font-medium font-mono text-foreground text-xs [&>svg]:size-3

// separator.tsx
export type SeparatorProps = BaseSeparator.Props;
export const Separator: Part<SeparatorProps, HTMLDivElement>;
//   "separator": shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full
//     data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch
```
- Kbd's look follows the docs keyboard tables' `<kbd>`, with a fixed height and a minimum width so a row of keys lines up, and medium weight so the small mono type holds up. Every pair is already pinned:
  - Badge: `primary-foreground` on `primary`, `secondary-foreground` on `secondary`, `foreground` on `background`, and each status pair
  - Kbd: `foreground` on `muted`
- Base UI's Separator always has `role="separator"` and `aria-orientation`.

- [ ] **Step 1: Write the failing tests**
```tsx
// badge.test.tsx
it.each([
  ["default", "bg-primary"], ["secondary", "bg-secondary"], ["outline", "border-border"], ["info", "bg-info"],
  ["success", "bg-success"], ["warning", "bg-warning"], ["error", "bg-destructive"],
] as const)("draws the %s variant", (variant, fill) => {
  /* <Badge variant={variant}>Paid</Badge>: data-variant is variant, and the class list holds fill */
});
it("renders as a link with render", () => {
  /* render={<a href="/inbox" />}: getByRole("link", { name: "3 new" }) with data-slot "badge" */
});
// Shared tests: className and ref; data-slot ["badge"]; SSR; axe for every variant
// kbd.test.tsx
it("renders a kbd element", () => { /* <Kbd>Ctrl</Kbd>: a KBD holding "Ctrl" */ });
// Shared tests: className and ref; data-slot ["kbd"]; SSR; axe
// separator.test.tsx
it("is a horizontal separator by default", () => {
  /* getByRole("separator") has aria-orientation="horizontal" and data-orientation="horizontal" */
});
it("turns vertical", () => { /* orientation="vertical": aria-orientation="vertical" */ });
// Shared tests: className and ref; data-slot ["separator"]; SSR; axe
```
- [ ] **Steps 2–4:** follow the recipe for each file.
- [ ] **Step 5: Ship**
  - **Registry:**
    - `badge`, title "Badge", description "A short label for a status, a count or a category."
    - `kbd`, title "Kbd", description "A key or shortcut, set in the keyboard's own type."
    - `separator`, title "Separator", description "A thin line between sections, across or down."
  - **check.ts:** `src/ui/badge.tsx` imports `@/lib/status-styles`, so a copied badge brings `--success`, `--warning`, `--info` and `--destructive-foreground`.
  - **Docs migration:** `site/props-table.tsx`'s `Keys` renders each key as `<Kbd>{key}</Kbd>`, in place of its hand-styled `<kbd>`.
  - **Docs entries:**
    - `badge`: imports `["Badge"]`
    - `kbd`: imports `["Kbd"]`
    - `separator`: imports `["Separator"]`

    Each usage is one line of its example.
  - **Docs examples:**
    - `badge-variants`: Default "New", Secondary "Draft", Outline "Archived", Info "Beta", Success "Paid", Warning "Pending", Error "Overdue"
    - `kbd-basic`: "Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to search."
    - `separator-basic`:
      - "Glowyx UI" and "Components you copy or install."
      - a horizontal Separator
      - Docs, Components and GitHub, with vertical Separators between them, in `flex h-5 items-center gap-4 text-sm`
  - **Docs props:**
    - Badge: `variant`, from `PropDocs<BadgeOwnProps>`, with `renderNote("span")`
    - Kbd: `render`, `className`, with `renderNote("kbd")`
    - Separator: `orientation`, default `"horizontal"`, with `everyPropOf("separator", "Base UI's Separator")`
  - **Accessibility:**
    - Badge: "A badge is plain text. Its colour adds meaning but can't carry it alone, so say the status in its words."
    - Kbd: "Kbd renders a kbd element. Write keys as people say them, such as Ctrl or Shift; screen readers read symbols such as ⌘ unpredictably."
    - Separator: "It has role separator and its orientation. When it only decorates, aria-hidden takes it out of what screen readers read."
  - **check-dist:** `Badge`, `BadgeOwnProps`, `BadgeProps`, `Kbd`, `KbdProps`, `Separator`, `SeparatorProps`
  - **Prebuilt fixture:**
    - Badge `data-testid="badge"` and `variant="outline" data-testid="badge-outline"`
    - `<Kbd data-testid="kbd">Ctrl</Kbd>`
    - `<div style={{ width: 300 }}><Separator data-testid="separator" /></div>`
    - `<div style={{ display: "flex", height: 40 }}><Separator orientation="vertical" data-testid="separator-vertical" /></div>`
  - **Prebuilt checks:**
    - "a badge is a pill with its fill and the page's font"
      - `badge`: background not transparent, border radius ≥ half its height, `paddingLeft` 8px, `fontFamily` contains Georgia
      - `badge-outline`: border 1px solid, background transparent
    - "a kbd draws its border and muted fill in a monospace font": border 1px solid, background not transparent, `fontFamily` lacks Georgia
    - "a separator draws a 1px line across its container, and down it when vertical"
      - 1×300 horizontal, and 40 tall by 1 wide vertical
      - backgrounds not transparent
    - Seen failing:
      - the badge: drop `rounded-[calc(var(--radius)*4)]`
      - the kbd: drop `border`
      - the separator: drop `data-[orientation=horizontal]:h-px`
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:**
  - `Add Badge`, `Add Kbd`, `Add Separator`
  - `Document Badge, Kbd and Separator`
  - `Use Kbd in the docs keyboard tables`
  - `Check badges, keys and separators in the prebuilt styles`

  Then push.

---

### Task 9: Avatar

**Files:**
- Create: `packages/ui/src/components/ui/avatar.tsx`, `avatar.test.tsx`
- Create: `apps/docs/src/examples/avatar-basic.tsx`, `avatar-group.tsx`, `card-team.tsx`
- Modify: the Card entry in `components.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `Avatar as BaseAvatar` from `"@base-ui/react/avatar"`
  - `mergeClassName`, and `usePart`
  - in `card-team`: Card's parts, Badge and Button
- Produces:
```ts
export interface AvatarProps extends BaseAvatar.Root.Props {
  /** Default "md". */
  size?: "sm" | "md" | "lg";
}
export const Avatar: Part<AvatarProps, HTMLSpanElement>;
//   "avatar": data-size; relative flex shrink-0 select-none overflow-hidden rounded-full, plus a literal Record:
//     sm "size-8 text-xs" · md "size-10 text-sm" · lg "size-12 text-base"
export interface AvatarImageProps extends BaseAvatar.Image.Props {
  /** The person's name, or "" when the name is written next to the avatar. */
  alt: string;
}
export const AvatarImage: Part<AvatarImageProps, HTMLImageElement>;      // "avatar-image": aspect-square size-full object-cover
export type AvatarFallbackProps = BaseAvatar.Fallback.Props;
export const AvatarFallback: Part<AvatarFallbackProps, HTMLSpanElement>;
//   "avatar-fallback": flex size-full items-center justify-center rounded-full bg-muted font-medium text-muted-foreground
export type AvatarGroupProps = PartProps<"div">;
export const AvatarGroup: Part<AvatarGroupProps, HTMLElement>;
//   "avatar-group": div, flex items-center [&>[data-slot=avatar]]:ring-2 [&>[data-slot=avatar]]:ring-background
//     [&>[data-slot=avatar]:not(:first-child)]:-ms-2
```
- Base UI renders the image only once it has loaded, preloading it with `new window.Image()` in an effect. Until then, or if it fails, or with no `src`, the fallback shows, so the server's HTML holds the initials.
- jsdom never loads an image, so the image tests stub `Image`.
- The group's overlap sits on a selector with class-level specificity. The prebuilt stylesheet is unlayered, so a host reset of `*{margin:0}` can't undo it.

- [ ] **Step 1: Write the failing tests**
```tsx
// FakeImage: vi.stubGlobal("Image", FakeImage). Setting src queues onload in a microtask, or onerror when the src
// contains "broken"; complete stays false. Example(src?): <Avatar><AvatarImage src={src} alt="Ada Lovelace" />
// <AvatarFallback>AL</AvatarFallback></Avatar>.
it("shows the picture once it loads, and drops the initials", async () => {
  /* FakeImage, src "/ada.png": findByRole("img", { name: "Ada Lovelace" }); no "AL" */
});
it("shows the initials when the picture fails, with no broken image", async () => {
  /* FakeImage, src "/broken.png": findByText("AL"); queryByRole("img") is null */
});
it("shows the initials at once when there is no src", () => { /* no stub: getByText("AL"); no img */ });
it.each([["sm", "size-8"], ["md", "size-10"], ["lg", "size-12"]] as const)("takes the %s size", (size, box) => {
  /* data-size is size, and the class list holds box; with no size, data-size is "md" */
});
// Shared tests:
//   className and ref on Avatar and AvatarGroup
//   data-slot ["avatar", "avatar-fallback"] with no image, and ["avatar", "avatar-image"] once FakeImage loads it
//   SSR: the HTML holds "AL" and no <img
//   axe with the initials, and with the loaded picture
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `avatar`, title "Avatar", description "A person's picture, with their initials when there is no picture, alone or in a group."
  - **Docs entry:** slug `avatar`, imports `["Avatar", "AvatarFallback", "AvatarImage"]`. The usage is a `UserAvatar({ user })`.
  - **Docs examples:** there are no external images, and no broken `src`: a 404 would be a console error on the page.
    - `avatar-basic`: three sizes.
      - `lg` holds an image from an inline `data:image/svg+xml` portrait, alt "Jo Doyle", with the fallback "JD".
      - `md` holds only the fallback "AL".
      - `sm` holds only the fallback "MK".
    - `avatar-group`: an AvatarGroup of three fallback avatars, then an Avatar whose fallback is "+2"
  - **Card's refinement:** the Card entry's examples become `["card-basic", "card-team"]`. Card's code doesn't change, apart from Task 1's move onto `usePart`.
    - `card-team` shows every Card part. The header:
      - CardTitle `render={<h2 />}` "Team"
      - CardDescription "Three people can edit this project."
      - CardAction holding a secondary Badge "3 members"
    - CardContent lists Ana Silva (Owner), Ben Okafor (Editor) and Chloé Martin (Viewer). Each row is `flex items-center gap-3`: an `sm` Avatar with initials and `aria-hidden`, the name, and an outline Badge with the role.
    - CardFooter holds an outline `sm` Button "Invite".
  - **Docs props:**
    - Avatar: `size`, with `everyPropOf("avatar", "Base UI's Avatar.Root")`
    - AvatarImage: `src`, and `alt`, with no default, "The person's name, or an empty string when the name is next to the avatar."
    - AvatarFallback: `delay`
    - AvatarGroup: `render`, `className`, with `renderNote("div")`
  - **Accessibility:** "Give AvatarImage an alt with the person's name. Until the picture loads, or if it fails, the fallback's initials show instead. When the name is written next to the avatar, pass alt="" and aria-hidden on Avatar so the name isn't read twice."
  - **check-dist:** `Avatar`, `AvatarFallback`, `AvatarFallbackProps`, `AvatarGroup`, `AvatarGroupProps`, `AvatarImage`, `AvatarImageProps`, `AvatarProps`
  - **Prebuilt fixture:** `<AvatarGroup data-testid="avatar-group">` holding three avatars:
    - one with an inline SVG data URI image and fallback "IM"
    - one with `src="data:image/png;base64,broken"` and fallback "BK"
    - one with fallback "FB" only
  - **Prebuilt check:** "avatars in a group overlap, each ringed in the page's background, and a failed image shows its initials"
    - The second avatar's left edge is left of the first's right edge.
    - Each avatar's `boxShadow` isn't "none".
    - The first shows a visible `img`. The second has no `img` and reads "BK".
    - Seen failing: drop the `-ms-2` selector.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Avatar`, `Document Avatar`, `Show a team card on the Card page`, `Check avatars in the prebuilt styles`. Then push.

---

### Task 10: Table

**Files:**
- Create: `packages/ui/src/components/ui/table.tsx`, `table.test.tsx`
- Create: `apps/docs/src/examples/table-basic.tsx`, `table-sortable.tsx`
- Modify: the shipping files

**Interfaces:**
- Consumes:
  - `usePart` and `PartProps`
  - `ArrowUpIcon`, `ArrowDownIcon` and `ArrowUpDownIcon`
  - in examples: Badge
- Produces:
```ts
export type TableProps = PartProps<"table">;
export const Table: Part<TableProps, HTMLElement>;
//   <div data-slot="table-container"> relative w-full overflow-x-auto rounded-md outline-hidden
//     focus-visible:ring-[3px] focus-visible:ring-ring
//   > "table": table, w-full border-collapse text-start text-sm. className, ref, render and the rest go here.
export type TableHeaderProps = PartProps<"thead">;      export const TableHeader: Part<TableHeaderProps, HTMLElement>;   // "table-header"; no classes
export type TableBodyProps = PartProps<"tbody">;        export const TableBody: Part<TableBodyProps, HTMLElement>;       // "table-body": [&>tr:last-child]:border-b-0
export type TableFooterProps = PartProps<"tfoot">;      export const TableFooter: Part<TableFooterProps, HTMLElement>;
//   "table-footer": border-border border-t bg-muted/50 font-medium [&>tr:last-child]:border-b-0
export type TableRowProps = PartProps<"tr">;            export const TableRow: Part<TableRowProps, HTMLElement>;         // "table-row": border-border border-b
export interface TableHeadOwnProps {
  /** How this column is sorted, when it is the sorted one. Sets aria-sort; leave it out on every other column. */
  sort?: "ascending" | "descending";
}
export type TableHeadProps = TableHeadOwnProps & PartProps<"th">;
export const TableHead: Part<TableHeadProps, HTMLElement>;
//   "table-head": th, aria-sort={sort}; h-10 whitespace-nowrap px-3 text-start align-middle font-medium text-muted-foreground
export type TableCellProps = PartProps<"td">;           export const TableCell: Part<TableCellProps, HTMLElement>;       // "table-cell": px-3 py-2.5 align-middle
export type TableCaptionProps = PartProps<"caption">;   export const TableCaption: Part<TableCaptionProps, HTMLElement>; // "table-caption": pb-3 text-start font-medium
export type TableSortButtonProps = PartProps<"button">;
export const TableSortButton: Part<TableSortButtonProps, HTMLElement>;
//   "table-sort-button": button, type="button", data-sort from the TableHead around it (a private context);
//     -mx-2 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 font-medium outline-hidden transition-colors
//     hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-sort:text-foreground
//     motion-reduce:transition-none [&>svg]:size-3.5 [&>svg]:shrink-0
//   children, then an aria-hidden ArrowUpIcon (ascending), ArrowDownIcon (descending) or ArrowUpDownIcon (no sort)
```
- **The sortable-header helper is these two parts.** TableHead's `sort` sets `aria-sort` on the sorted column only, as the APG's sortable table does. TableSortButton is the button inside it, named by its text alone, so the name holds still as the sort changes.
  - The data's order stays the caller's.
- **The container takes a tab stop only while it overflows.** It is `tabIndex={0}` only while `scrollWidth > clientWidth`.
  - It measures after mount, and again whenever a ResizeObserver on the container and on the table sees a size change.
  - If Biome flags the conditional tabIndex, use the props table's biome-ignore reason.

- [ ] **Step 1: Write the failing tests**
```tsx
// Example({ sort }): TableCaption "Recent orders"; header Order, Customer, Status, and Amount, whose TableHead has
// sort={sort} and holds <TableSortButton>Amount</TableSortButton>; four rows of four plain-text cells;
// a footer row of <TableCell colSpan={3}>Total</TableCell> and <TableCell>$429.50</TableCell>.
it("is a table named by its caption", () => {
  /* getByRole("table", { name: "Recent orders" }); four columnheaders; the footer row holds "Total" */
});
it("announces the sorted column, and only that one", () => {   // Review Focus 3
  render(<Example sort="descending" />);
  expect(screen.getByRole("columnheader", { name: "Amount" })).toHaveAttribute("aria-sort", "descending");
  for (const name of ["Order", "Customer", "Status"]) {
    expect(screen.getByRole("columnheader", { name })).not.toHaveAttribute("aria-sort");
  }
});
it("names the sort button after its column, whatever the sort", () => {   // Review Focus 3
  /* sort undefined, then rerender "ascending", then "descending": getByRole("button", { name: "Amount" }) each time
     (an exact name); its svg is aria-hidden with class lucide-arrow-up-down, then lucide-arrow-up, then lucide-arrow-down;
     data-sort is absent, then "ascending", then "descending" */
});
it("doesn't submit a surrounding form", async () => {   // Review Focus 3
  /* inside <form onSubmit={spy}>, click "Amount": spy is never called */
});
it("lets the keyboard reach a table wider than its container", () => {   // Review Focus 2
  /* vi.spyOn(Element.prototype, "scrollWidth", "get") → 800 and (Element.prototype, "clientWidth", "get") → 300
     before render, restored after: [data-slot=table-container] has tabindex "0" */
});
it("adds no tab stop to a table that fits", () => {   // Review Focus 2
  /* no stubs (jsdom measures 0 and 0): the container has no tabindex */
});
// Shared tests:
//   className and ref on Table, whose ref is the table element, and on TableSortButton
//   data-slot: "table-container", "table", "table-caption", "table-header", "table-row", "table-head" × 4 with
//     "table-sort-button" after the fourth, "table-body", then ("table-row", "table-cell" × 4) × 4,
//     then "table-footer", "table-row", "table-cell", "table-cell"
//   SSR: the HTML holds the caption and no tabindex
//   axe
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `table`, title "Table", description "A semantic table with a caption, header, body, footer and sortable columns."
  - **Docs entry:**
    - slug `table`
    - imports `["Table", "TableBody", "TableCaption", "TableCell", "TableHead", "TableHeader", "TableRow"]`
    - The usage is an `Orders` table.
  - **Docs examples:**
    - `table-basic`: "Recent orders", with columns Order, Customer, Status (a Badge) and Amount (`text-end` head and cells). The rows:

      | Order | Customer | Status | Amount |
      |---|---|---|---|
      | #1042 | Ana Silva | Paid (success) | $120.00 |
      | #1041 | Ben Okafor | Pending (warning) | $64.50 |
      | #1040 | Chloé Martin | Paid (success) | $210.00 |
      | #1039 | Dev Patel | Overdue (error) | $35.00 |

      The footer reads "Total" across three cells, then $429.50.
    - `table-sortable`, starting with `"use client"`: the same rows, sortable by Customer and Amount.
      - The state is `{ column, direction } | null`. It starts as `null`, with the rows in the order above.
      - A press on the sorted column flips its direction. A press on another column sorts it ascending.
  - **Docs props:**
    - Table: `render`, `className`, with `renderNote("table")` and text "Every part also takes render, className and any attribute of its element. More on render in"
    - TableHead: `sort`, from `PropDocs<TableHeadOwnProps>`
    - TableSortButton: `render`, `className`, with `renderNote("button")`
  - **Keyboard:**
    - Enter or Space: "On a sort button, sorts its column."
    - Arrow keys: "Scroll a table that is wider than its container, once the table has focus."
  - **Accessibility:** "Name the table with TableCaption, and use TableHead for header cells. In a sortable column, sort on TableHead sets aria-sort, and TableSortButton is the button that changes it; its arrow is hidden from screen readers. A table wider than its container scrolls sideways, and joins the Tab order so keyboard users can scroll it."
  - **Smoke test:** "the sortable Table example sorts by a column"
    - Click "Amount". Expected: columnheader "Amount" has `aria-sort="ascending"`, and the first body row holds "$35.00".
  - **check-dist:**
    - `Table`, `TableBody`, `TableBodyProps`, `TableCaption`, `TableCaptionProps`, `TableCell`, `TableCellProps`
    - `TableFooter`, `TableFooterProps`, `TableHead`, `TableHeader`, `TableHeaderProps`, `TableHeadOwnProps`, `TableHeadProps`
    - `TableProps`, `TableRow`, `TableRowProps`, `TableSortButton`, `TableSortButtonProps`
  - **Prebuilt fixture:** `<div data-testid="table-wide">`, with no width of its own, holding `<Table style={{ minWidth: 576 }}>`. It has caption "Orders", five columns and three rows.
  - **Prebuilt check (Review Focus 2):**
```ts
test("a table wider than a 320px phone scrolls inside its container, which the keyboard can reach", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, host);
  await page.keyboard.press("Escape");
  const container = page.getByTestId("table-wide").locator("[data-slot=table-container]");
  await expect(container).toHaveAttribute("tabindex", "0");
  await tabTo(page, container);
  expect((await ring(container)).ringAlpha).toBe(1);
  for (let presses = 0; presses < 4; presses += 1) await page.keyboard.press("ArrowRight");
  await expect.poll(() => container.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(container).not.toHaveAttribute("tabindex");
});
```
  - **Seen failing:** drop `overflow-x-auto` from the container.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Table`, `Document Table`, `Check a wide table on a phone in the prebuilt styles`. Then push.

---

### Task 11: Progress, Spinner and Skeleton

**Files:**
- Create in `packages/ui/src/components/ui/`: `progress.tsx`, `spinner.tsx`, `skeleton.tsx`, each with its `.test.tsx`
- Create: `apps/docs/src/examples/progress-basic.tsx`, `progress-indeterminate.tsx`, `spinner-basic.tsx`, `skeleton-basic.tsx`
- Modify: `packages/ui/src/styles/tokens.test.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `Progress as BaseProgress` from `"@base-ui/react/progress"`
  - `mergeClassName`, and `labelClasses` from `./label.js`, as SliderLabel does
  - `usePart` and `PartProps`
  - `LoaderCircleIcon`
- Produces:
```ts
// progress.tsx
export type ProgressProps = BaseProgress.Root.Props;   // value: number | null; null is indeterminate
export const Progress: Part<ProgressProps, HTMLDivElement>;
//   Root "progress" (ref, className, rest): flex w-full flex-col gap-2
//   > "progress-header", only when there are children: flex items-center justify-between gap-3, holding them
//   > Track "progress-track": relative h-2 w-full overflow-hidden rounded-full bg-muted
//     > Indicator "progress-indicator": h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none
//         data-indeterminate:w-2/5 data-indeterminate:animate-[glowyx-progress-indeterminate_1.5s_ease-in-out_infinite]
//         motion-reduce:data-indeterminate:w-full motion-reduce:data-indeterminate:animate-none
//         motion-reduce:data-indeterminate:opacity-50
//   > only while value is null: <style href="glowyx-progress" precedence="default">{keyframes}</style>, where
//     keyframes = "@keyframes glowyx-progress-indeterminate{from{transform:translateX(-100%)}to{transform:translateX(250%)}}"
export type ProgressLabelProps = BaseProgress.Label.Props;
export const ProgressLabel: Part<ProgressLabelProps, HTMLSpanElement>;   // "progress-label": labelClasses
export type ProgressValueProps = BaseProgress.Value.Props;
export const ProgressValue: Part<ProgressValueProps, HTMLSpanElement>;   // "progress-value": text-muted-foreground text-sm tabular-nums

// spinner.tsx
export interface SpinnerOwnProps {
  /** Accessible name. Default "Loading". */
  label?: string;
}
export type SpinnerProps = SpinnerOwnProps & PartProps<"span">;
export const Spinner: Part<SpinnerProps, HTMLElement>;
//   "spinner": span, role="status"; inline-flex size-4 shrink-0 [&>svg]:size-full
//   children: <LoaderCircleIcon aria-hidden="true" className="animate-spin motion-reduce:animate-none" />,
//     then <span className="sr-only">{label}</span>
//   It takes its colour from the text, and className="size-6" resizes it.

// skeleton.tsx
export type SkeletonProps = PartProps<"div">;
export const Skeleton: Part<SkeletonProps, HTMLElement>;
//   "skeleton": div, aria-hidden="true" (the caller's wins); animate-pulse rounded-md bg-muted motion-reduce:animate-none
```
- Base UI gives the indicator `width: <n>%` inline while it has a value, and nothing while indeterminate, so the classes size it then.
- Under reduced motion an indeterminate bar holds still at half strength across the whole track. A still 40% segment would read as "40% done".
- The keyframes ship with the component, so all three routes animate with no theme CSS. Under a strict Content Security Policy that needs a nonce or `'unsafe-inline'` styles, as the effects do.

- [ ] **Step 1: Write the failing tests**
```tsx
// progress.test.tsx. Example({ value }): <Progress value={value}><ProgressLabel>Uploading</ProgressLabel><ProgressValue /></Progress>
it("shows its value as a bar and as text", () => {
  /* value 60: getByRole("progressbar", { name: "Uploading" }) has aria-valuenow "60";
     [data-slot=progress-indicator] has style width "60%"; [data-slot=progress-value] reads "60%" (Base UI's format) */
});
it("is indeterminate with value null", () => {
  /* no aria-valuenow; aria-valuetext "indeterminate progress"; the indicator has data-indeterminate */
});
it("formats its text with a children function", () => {
  /* <ProgressValue>{(formatted) => `${formatted} done`}</ProgressValue>: "60% done" */
});
it.skipIf(Number(version.split(".")[0]) < 19)("ships its keyframes once, however many bars", () => {
  /* two indeterminate bars: document.head holds exactly one style[data-href="glowyx-progress"] (React 19's hoisted
     form, checked against react-dom 19.3.1), containing "@keyframes glowyx-progress-indeterminate" */
});
it("leaves its keyframes out while it has a value", () => {
  /* Through renderToString, because React 19 keeps a hoisted style in <head> after the bar that needed it unmounts:
     renderToString(<Progress value={60} />) doesn't contain "glowyx-progress";
     renderToString(<Progress value={null} />) contains "@keyframes glowyx-progress-indeterminate" (on React 18 and 19) */
});
// Shared tests:
//   className and ref on Progress
//   data-slot ["progress", "progress-header", "progress-label", "progress-value", "progress-track", "progress-indicator"]
//   SSR, axe with a value and with null
// spinner.test.tsx
it("says Loading in a status region", () => {
  /* getByRole("status") has text "Loading"; its svg is aria-hidden with class lucide-loader-circle;
     label="Chargement" renames it */
});
// Shared tests: className and ref; data-slot ["spinner"]; SSR; axe
// skeleton.test.tsx
it("is hidden from screen readers", () => { /* aria-hidden="true" */ });
// Shared tests: className and ref; data-slot ["skeleton"]; SSR; axe
```
```ts
// tokens.test.ts: append to nonTextPairs, with the comment "the progress fill on its track"
["primary", "muted"] as const,
```
- [ ] **Steps 2–4:** follow the recipe for each file. The token row passes at once, at 5.59 light and 6.04 dark (R4).
- [ ] **Step 5: Ship**
  - **Registry:**
    - `progress`, title "Progress", description "A bar that shows how far a task has got, or that it is under way."
    - `spinner`, title "Spinner", description "A spinning mark that says something is loading."
    - `skeleton`, title "Skeleton", description "A placeholder in the shape of content that is still loading."
  - **check.ts:** `src/ui/progress.tsx` imports `@/ui/label`.
  - **Docs entries:**
    - `progress`: imports `["Progress", "ProgressLabel", "ProgressValue"]`
    - `spinner`: imports `["Spinner"]`
    - `skeleton`: imports `["Skeleton"]`
  - **Docs examples:**
    - `progress-basic`: "Uploading report" at 60, with ProgressValue, in `w-full max-w-sm`
    - `progress-indeterminate`: "Preparing your download", `value={null}`
    - `spinner-basic`: three spinners with `size-4`, `size-6` and `size-8`
    - `skeleton-basic`: a `size-10 rounded-full` Skeleton beside `h-4 w-48` and `h-4 w-32` lines
  - **Docs props:**
    - Progress: `value`, `min`, `max`, `format`, with `everyPropOf("progress", "Base UI's Progress.Root")`
      - The `value` row: `number | null`, "How far the task has got. null shows a bar that slides, for a task whose length isn't known."
    - ProgressValue: `children`, `(formattedValue, value) => ReactNode`
    - Spinner: `label`, with `renderNote("span")`
    - Skeleton: `render`, `className`, with `renderNote("div")`
  - **Accessibility:**
    - Progress: "Name every bar with a ProgressLabel, or with aria-label on Progress. Screen readers read the value as a percentage, and a bar with no value as "indeterminate progress"."
    - Spinner: "It has role status and is named "Loading" (set label to rename it). Next to text that already says so, pass aria-hidden."
    - Skeleton: "Skeletons are hidden from screen readers. Mark the region that is loading with aria-busy, and say in text what is loading if it takes long."
  - **Motion:**
    - Progress: "The bar moves to a new value over 150 ms. A bar with no value slides back and forth; with reduced motion it holds still at half strength across the track."
    - Spinner: "It spins; with reduced motion it holds still."
    - Skeleton: "It pulses; with reduced motion it holds still."
  - **check-dist:** `Progress`, `ProgressLabel`, `ProgressLabelProps`, `ProgressProps`, `ProgressValue`, `ProgressValueProps`, `Skeleton`, `SkeletonProps`, `Spinner`, `SpinnerOwnProps`, `SpinnerProps`
  - **Prebuilt fixture:**
    - `<div style={{ width: 300 }}>` holding `<Progress value={60} data-testid="progress" aria-label="Upload" />`
    - `<Progress value={null} data-testid="progress-indeterminate" aria-label="Download" />`
    - `<Spinner data-testid="spinner" />`
    - `<Skeleton data-testid="skeleton" style={{ width: 120, height: 16 }} />`
  - **Prebuilt checks:** each counts running animations with `el.getAnimations().length`. That proves the keyframes exist; `animation-name` is set even when they don't.
    - "a progress bar fills to its value, and an indeterminate one slides unless motion is reduced"
      - The indicator's width is within 1px of 0.6 × the track's.
      - The indeterminate indicator has 1 animation.
      - After `page.emulateMedia({ reducedMotion: "reduce" })` it has 0, its width equals the track's, and its opacity is "0.5".
    - "a spinner spins and a skeleton pulses, and both hold still under reduced motion"
      - The spinner's svg and the skeleton have 1 animation each.
      - Under reduced motion they have 0.
    - Seen failing:
      - Progress: drop the `<style>` element.
      - The second check: drop `animate-pulse`.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:**
  - `Add Progress`, `Add Spinner`, `Add Skeleton`
  - `Document Progress, Spinner and Skeleton`
  - `Check loading states in the prebuilt styles`

  Then push.

---

### Task 12: Milestone wrap-up

**Files:**
- Modify: `README.md`
  - The status line becomes "Navigation, layout and data display live: 41 components", in the form milestone 3 left it. 27 plus 14 is 41. Where the line names components, add the fourteen.
  - Roadmap item 4 is checked: "**4. Navigation, layout and data display:** 14 more components, 41 in all".
- Modify: `wiki/Component-Catalogue.md`: the eight new data-display rows and the six navigation rows become ✅.
- Modify: `wiki/Roadmap.md`: milestone 4 becomes ✅.

- [ ] **Step 1:** Update the README and wiki. Commit `Update README and wiki for the navigation and data display release`, then push.
- [ ] **Step 2:** Run `ui-consistency:verifying` against the checklist.
  - It covers the fourteen new pages, the Card page, and the docs chrome's tabs on every page.
  - Fix what it reports, one commit per fix, then push.
- [ ] **Step 3:** Run the checks.
  - `npm run verify`. Expected: exit 0.
  - `gh pr checks`. Expected: all green, including both Node legs, React 18, CodeQL and Dependency review.
- [ ] **Step 4:** Mark the PR ready with `gh pr ready`.
  - Its body lists the fourteen new docs pages, which go live when it merges. They are the milestone's demo.
  - It merges once its checks are green and the final review is clean. The owner has delegated that merge.

## After the owner merges

This section is not part of execution or of the final review. Run it once the PR is on `main`.
- `gh run list --branch main --limit 6`: CI, CodeQL, Docs site, OpenSSF Scorecard and Wiki all succeed.
- The fourteen pages `https://chrisholloway5.github.io/glowyx-ui/docs/components/<slug>/` and `/r/table.json` return 200, with no console errors.
  - The Tabs page's install tabs switch with the arrow keys.
  - The Accordion page's text is found by the browser's find in page while its section is closed.
- On issue #1, milestone 4's row becomes ✅. Edit the body, as for milestones 1–3. Post a short comment, so subscribers hear.
- Close GitHub milestone 5, which is roadmap milestone 4. On 2026-12-23, GitHub milestone 5 was titled "4. Navigation, layout and data display". Milestone 3's renames touch only 6, 7 and 8.
  ```bash
  gh api -X PATCH repos/chrisholloway5/glowyx-ui/milestones/5 -f state=closed
  ```
- Milestone 5, Charts and dashboard, has its design written and approved before it is planned (spec §8). The owner delegated that approval on 2026-12-23.

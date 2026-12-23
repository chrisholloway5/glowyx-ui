# Glowyx UI: Overlays and Feedback (Milestone 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the spec's "Core: overlays and feedback" list end to end, as milestones 1 and 2 shipped theirs:
- in the `glowyx-ui` package
- in the copy registry
- on the docs site

All of it is checked in CI.

Nine components are new: Alert, Toast, Alert Dialog, Drawer, Popover, Tooltip, Preview Card, Menu and Context Menu. Dialog, from milestone 1, is brought up to the same conventions.

With them, an app can:
- say what happened, with Alert and Toast
- ask before it acts, with Alert Dialog
- keep actions and detail one press away, with Drawer, Popover, Tooltip, Preview Card, Menu and Context Menu

**Architecture:**
- **Components:** each one wraps Base UI 1.10's parts in one file under `packages/ui/src/components/ui/`, styled with the existing tokens and conventions.
- **Shared pieces:**
  - `mergeClassName`, from a new directive-free `lib/merge-class-name.ts`. Every wrapper merges `className` through it. It replaces four local copies and every inline merge (Task 1).
  - `popupClasses`, from milestone 2's `lib/popup-styles.ts`. It styles every anchored popup: Select, Combobox, Popover, Preview Card, Menu and Context Menu. Tooltip shares only its motion.
  - `dialogClasses`, exported from `dialog.tsx` but not from the barrel. It holds the backdrop, frame, header, footer, title, description and close button that Dialog, Alert Dialog and Drawer share.
  - `statusClasses` and `statusIcons`, from a new directive-free `lib/status-styles.ts`. They give Alert and Toast one look per status.
- **Toast:** `toast()` is a module-level function over Base UI's `createToastManager()`. `<Toaster />`, rendered once, shows the toasts. A call made before any Toaster has mounted waits in a queue.
- **One task ships one component.** Each task adds its registry item, docs entry, examples and prebuilt-styles check, then passes `npm run verify`. Task 1 lays the groundwork and Task 11 wraps up.

**Tech Stack:** as in milestone 2:
- Node 22+, npm workspaces, TypeScript 7.1, React 19.3 (peer `^18.2 || ^19`)
- `@base-ui/react` 1.10, Tailwind CSS 4.3, `class-variance-authority` 0.7, `cn` 0.5 (clsx plus tailwind-merge), `lucide-react`
- Vitest 5 + jsdom + Testing Library + axe-core, Biome 2.6
- Next.js 16.5, Playwright 1.66, shadcn CLI 4.24

Base UI documents each part in `node_modules/@base-ui/react/docs/react/components/<part>.md`. Read the part's file before wrapping it, including its "Usage guidelines". The docs pages' accessibility notes repeat those guidelines.

**Spec:** `docs/superpowers/specs/2026-12-22-glowyx-ui-library-design.md`:
- §6 for the list
- §7 for the decisions
- §8 for milestone 3
- §4 for the anti-goals

The look is in `docs/superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md`. Milestone 2's plan, `docs/superpowers/plans/2026-12-22-glowyx-ui-forms.md`, shows the pattern this plan repeats.

**Scope:** milestone 3 only. Out of scope:
- Base UI's Menubar, Navigation Menu, and the filterable menu (`Menu.Input`, `useFilter`)
- detached triggers and handles (`createHandle`), popup arrows, and Popover's backdrop
- Drawer snap points, the indent effect, swipe-to-open areas, nested drawer stacking and the virtual-keyboard provider
- anchored toasts, which appear next to an element
- the docs chrome using these components, beyond the site-wide Toaster. Search, menus and the theme toggle are milestone 7.

## Global Constraints

Milestones 1 and 2's Global Constraints still hold:
- language, runtime dependencies, styling, theming, package exports, registry form and docs URLs, WCAG 2.2 AA, and no copying
- the four rules for every component: className last, ref, rest spread, `render`
- `"use client"` in `src/components/**` and `src/hooks/**`, and none in `src/lib/**`
- `data-slot` on every part. The root is named `<component>` and the other parts `<component>-<part>`.
- full-strength focus rings, milestone 2's states, built-in names as props, and 150 ms motion with `motion-reduce:transition-none`
- milestone 2's shipping recipe (steps 1–7), changed as below

What changes or is added, with exact values:

- **Branch, not main:** work on branch `glowyx-ui-overlays`.
  - Open a draft PR to `main` after Task 1's first push, so CI runs on every push. The owner merges.
  - Commits are authored as `chrisholloway5` only. Commit messages and the PR body carry **no `Co-Authored-By` and no AI attribution**.
  - Push at the end of every task.
- **Notation:** `Part<P, E>` means `React.ForwardRefExoticComponent<P & React.RefAttributes<E>>`.
- **className:** every wrapper merges `className` with `mergeClassName(base, className)` from `lib/merge-class-name.ts` (Task 1).
  - No file defines its own copy, and no file inlines `typeof className === "function"`.
- **Layers:**
  - Dialog, Alert Dialog, Drawer and every popup sit at `z-50`. A popup opened from inside another overlay is portalled after it, so at the same z-index it paints above by DOM order.
  - Toasts sit at `z-60`, above every overlay. A toast then stays visible over a modal's backdrop and can still be pressed.
- **Popup placement:**
  - These are the popup content parts: SelectContent, ComboboxContent, PopoverContent, TooltipContent, PreviewCardContent, MenuContent and ContextMenuContent.
  - Each one takes its Positioner's `side`, `sideOffset`, `align`, `alignOffset`, `collisionPadding` and `anchor`, where that Positioner has them, and its Portal's `container`.
  - Only `sideOffset` gets a Glowyx default, 4. ContextMenuContent opens at the pointer and keeps Base UI's offsets. Every other default is Base UI's.
- **Surfaces:**
  - **Anchored popups:** `popupClasses.surface`. Popover and Preview Card pad it to `p-4`.
  - **Dialog, Alert Dialog and Drawer:** `dialogClasses`, which is `bg-popover text-popover-foreground` with the popups' shadow.
  - **Tooltip:** inverted, `bg-foreground text-background`. Contrast is symmetric, so the pinned `foreground` on `background` row already holds it.
- **Status colours** appear only as fills behind their own `-foreground`. They are never a text or icon colour on a surface: light `warning` on `popover` is 1.65:1.
  - The statuses are `info`, `success`, `warning` and `error`, which is drawn in `destructive`.
  - Alert and Toast take them from `statusClasses` (Task 2), as a filled 24px circle holding the status icon.
- **Motion:**
  - Each transition takes 150 ms and carries `motion-reduce:transition-none`.
  - Popups fade and scale from 95%, through `popupClasses`.
  - Dialog and Alert Dialog keep milestone 1's fade and scale.
  - Drawer slides in from its edge.
  - Toasts fade in and slide 8px in from their edge.
  - A swipe follows the finger through Base UI's CSS variables and is not animated.
- **Built-in names are props with English defaults:**
  - `closeLabel` defaults to "Close", on DialogContent, DrawerContent and Toaster.
  - `label` defaults to "Notifications", on Toaster.
- **Every component task (Tasks 2–10) ships by milestone 2's recipe,** with these changes:
  - **Shared tests:**
    - "merges className last and forwards ref"
    - "puts data-slot on every part", with the popup open
    - "server-renders without touching window"
    - "has no axe violations", closed and open, over `document.body`
  - **Popups and modals (Tasks 3–9)** also add "Escape inside a Dialog closes the <part> but not the dialog". This is Review Focus 1.
  - **Docs:**
    - Category `overlays`, in spec §6 order: Alert, Toast, Dialog, Alert Dialog, Drawer, Popover, Tooltip, Preview Card, Menu, Context Menu.
    - Examples are framed as milestone 2's checklist says.
    - An example that passes a function to a client component starts with `"use client"`.
  - **registry.json:**
    - Components go in spec §6 order: `alert` and `toast` before `dialog`, the rest after it.
    - Lib items go after the hooks, where milestone 2 put `popup-styles`.
  - **check-dist:** from Task 1 on, `npm run build` fails on any export that `api` leaves out. List every value and every prop type the task exports.
  - **Registry fixture:** `scripts/registry/fixture/src/main.tsx` imports and renders the component.
  - **Prebuilt checks:** where the task names one, add its row to Task 1's `insideDialog` table. Run its own check under both host conditions.
  - **No `biome.json` change:** none of these parts is a labelled form control.
- **UI process:**
  - Before Task 1, run `ui-consistency:finding-patterns`. It writes the conventions to `.superpowers/sdd/2026-12-23-glowyx-ui-overlays/ui-checklist.md`, starting from milestone 2's checklist.
  - That file is local and git-ignored.
  - Task 11 runs `ui-consistency:verifying` against it.

## Review Focus

These are failure modes the spec implies that each component's own behaviour tests do not reach. The first is the most likely to bite. Each has its test in the task named.

1. **An overlay opened inside another overlay.** Examples are a Select, Menu, Popover or Tooltip inside an open Dialog, or an Alert Dialog over a Dialog.
   - The inner one must paint above. Escape must close only the innermost. Focus must return to the inner trigger.
   - Pinned in Task 1:
     - the prebuilt check "a <part> opened inside the open dialog paints above it, and Escape closes only it", with Select and Combobox rows
     - Combobox's "Escape inside a Dialog closes the list but not the dialog"
   - Tasks 3, 5, 6 and 8 add rows for Alert Dialog, Popover, Tooltip and Menu. Every popup and modal task adds the unit test too.
2. **A toast while a modal Dialog or Drawer is open.** The toast must paint above the backdrop, and pressing it must not close the dialog. Base UI counts a press on a toast as an outside press, which closes the dialog.
   - Pinned in Task 10:
     - "pressing a toast's action keeps an open Dialog open", and the same for a Drawer
     - the prebuilt check "a toast paints above an open dialog and closes without closing it"
3. **`toast()` before any Toaster has mounted.** This happens in an effect that runs before the layout's Toaster mounts, or in a component that renders above the Toaster. The toast must still show once the Toaster mounts. Base UI's provider subscribes only in an effect, so earlier calls are lost.
   - Pinned in Task 10: "shows a toast() fired before the Toaster mounted".
4. **Small screens and long content.**
   - A Drawer on a 320px phone must leave a strip to tap outside, and must scroll its own content.
   - A Menu longer than the screen must stay inside it and scroll.
   - Pinned in Task 4, by the prebuilt check "a drawer fits a 320px phone screen and scrolls its content".
   - Pinned in Task 8, by the prebuilt check "a long menu stays inside the viewport and scrolls".
5. **The copy route without the Glowyx theme.** An app that installs only `alert` must still get `--success`, `--warning` and `--info`, plus their `--color-*` names in `@theme inline`. Without them, `bg-success` silently draws nothing.
   - Pinned in Task 2: `scripts/registry/check.ts` asserts it before the theme is installed.

**Settled here from milestone 2's deferred list** (its final review's M1–M10), all in Task 1:
- M1: no Combobox Escape-in-Dialog test
- M2: no real-browser check of popups over a dialog
- M4: the Select and Combobox popups overflow the available height by 10px
- M5 and M6: prop types missing from `index.ts` and from check-dist
- M7: four copies of `mergeClassName`
- M8: no placement or portal props on the popups
- from milestone 2's checklist: Dialog's fixed "Close", and dialog-basic's hand-written label

M3, M9, M10 and the task-level minors stay deferred. PR #4's "Deferred items" lists them.

---

## File Structure

```
packages/ui/src/
├─ lib/
│  ├─ merge-class-name.ts   ClassName, mergeClassName (directive-free; registry item "merge-class-name")
│  ├─ popup-styles.ts       gains popupClasses.motion
│  └─ status-styles.ts      Status, statusClasses, statusIcons (directive-free; registry item "status-styles")
├─ components/ui/
│  ├─ alert.tsx             Alert, AlertTitle, AlertDescription
│  ├─ toast.tsx             Toaster, toast
│  ├─ dialog.tsx            DialogContent's closeLabel; Dialog becomes a function that keeps it open on a toast press;
│  │                        dialogClasses and keepOpenOnToastPress (not in the barrel)
│  ├─ alert-dialog.tsx      AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader,
│  │                        AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogClose
│  ├─ drawer.tsx            Drawer, DrawerTrigger, DrawerContent, DrawerHeader, DrawerFooter,
│  │                        DrawerTitle, DrawerDescription, DrawerClose
│  ├─ popover.tsx           Popover, PopoverTrigger, PopoverContent, PopoverTitle, PopoverDescription, PopoverClose
│  ├─ tooltip.tsx           TooltipProvider, Tooltip, TooltipTrigger, TooltipContent
│  ├─ preview-card.tsx      PreviewCard, PreviewCardTrigger, PreviewCardContent
│  ├─ menu.tsx              Menu, MenuTrigger, MenuContent, MenuItem, MenuLinkItem, MenuCheckboxItem,
│  │                        MenuRadioGroup, MenuRadioItem, MenuGroup, MenuGroupLabel, MenuSeparator,
│  │                        MenuSub, MenuSubTrigger, MenuShortcut; menuContentClasses (not in the barrel)
│  └─ context-menu.tsx      ContextMenu, ContextMenuTrigger, ContextMenuContent      (each with its .test.tsx)
├─ styles/build.css         links join the prebuilt reset
└─ index.ts                 every export above, except those marked "not in the barrel"
apps/docs/src/app/layout.tsx                    renders <Toaster />
apps/docs/src/examples/<slug>-<name>.tsx, examples/index.ts, content/components.ts
apps/docs/e2e/smoke.spec.ts
packages/ui/e2e/fixture/main.tsx, prebuilt-styles.spec.ts
scripts/registry/fixture/src/main.tsx, scripts/registry/check.ts, scripts/package/check-dist.ts
packages/ui/src/styles/tokens.test.ts, registry.json, README.md, wiki/
```

---

### Task 1: Groundwork for nine more components

**Files:**
- Create: `packages/ui/src/lib/merge-class-name.ts`, `merge-class-name.test.ts`
- Modify these files in `packages/ui/src/components/ui/`: `button`, `checkbox`, `combobox`, `dialog`, `field`, `input`, `number-field`, `radio-group`, `select`, `slider`, `switch`, `textarea`, `toggle`, `toggle-group` (all `.tsx`)
- Modify: `select.test.tsx`, `combobox.test.tsx`, `dialog.test.tsx`
- Modify: `packages/ui/src/index.ts`, `scripts/package/check-dist.ts`
- Modify: `apps/docs/src/examples/dialog-basic.tsx`, and the Dialog, Select and Combobox entries in `components.ts`
- Modify: `packages/ui/e2e/fixture/main.tsx`, `prebuilt-styles.spec.ts`
- Modify: `registry.json`, `scripts/registry/check.ts`

**Interfaces:**
- Produces:
```ts
// lib/merge-class-name.ts: no directive
export type ClassName<State> = string | ((state: State) => string | undefined) | undefined;
/** Our classes first, then the caller's, whether they passed a string or Base UI's state function. */
export function mergeClassName<State>(
  base: string | string[],
  className: ClassName<State>,
): (state: State) => string; // cn(base, the caller's class): the caller wins a Tailwind conflict

// select.tsx: SelectContentProps also picks "collisionPadding" and "anchor" from BaseSelect.Positioner.Props,
//   and "container" from BaseSelect.Portal.Props. New exports: SelectGroupProps, SelectGroupLabelProps,
//   SelectSeparatorProps.
// combobox.tsx: ComboboxContentProps likewise. New exports: ComboboxListProps, ComboboxItemProps,
//   ComboboxEmptyProps, ComboboxGroupProps, ComboboxGroupLabelProps, ComboboxSeparatorProps.
// dialog.tsx: DialogContentProps gains closeLabel?: string, default "Close": the close button's aria-label.
```
- Produces the registry item `merge-class-name`:
  - type `registry:lib`
  - title "Merge className"
  - description "Joins a component's classes with the caller's className, whether a string or Base UI's state function."
  - file `lib/merge-class-name.ts`, of type `registry:lib`
  - It goes before `popup-styles`. Every component item that imports it gains it as a registry dependency.
- Produces a check-dist that fails with `api lacks <Name>` for any name `dist/index.d.ts` exports that `api` leaves out.
- Produces `insideDialog` in `prebuilt-styles.spec.ts`, the table later tasks add rows to:
  ```ts
  { name: string; open(page: Page): Promise<void>; popup(page: Page): Locator; trigger(page: Page): Locator }
  ```
  - Each row's trigger lives inside the fixture's open Dialog.
  - Its test opens the popup and checks that `document.elementFromPoint` at the popup's centre lies inside the popup.
  - It then presses Escape and checks three things: the popup is hidden, testid `dialog` is still visible, and the trigger has focus.

- [ ] **Step 1: Write the failing tests**
```ts
// lib/merge-class-name.test.ts
it("puts the caller's string after the base", () => {
  expect(mergeClassName("flex px-4", "mt-2")({})).toBe("flex px-4 mt-2");
});
it("calls the caller's function with Base UI's state", () => {
  const className = vi.fn((state: { open: boolean }) => (state.open ? "ring-2" : undefined));
  expect(mergeClassName("flex", className)({ open: true })).toBe("flex ring-2");
  expect(className).toHaveBeenCalledWith({ open: true });
});
it("lets the caller's class win a Tailwind conflict", () => {
  expect(mergeClassName(["px-4", "rounded-lg"], "px-2")({})).toBe("rounded-lg px-2");
});
```
```tsx
// dialog.test.tsx
it("names the close button with closeLabel", () => {
  /* by default the close button is named "Close"; with closeLabel="Fermer" it is named "Fermer",
     and no button is named "Close" */
});
// combobox.test.tsx (M1): "Escape inside a Dialog closes the list but not the dialog", as Select's test is written.
// select.test.tsx and combobox.test.tsx (M8):
it("portals into container and passes placement to the positioner", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  /* SelectContent container={host} side="top" alignItemWithTrigger={false} collisionPadding={12}. Open it:
     the listbox is inside host, and [data-slot=select-positioner] has data-side="top".
     Combobox: the same with ComboboxContent. */
});
```
```ts
// prebuilt-styles.spec.ts (M2 and M4)
for (const row of insideDialog) {
  test(`a ${row.name} opened inside the open dialog paints above it, and Escape closes only it`, async ({ page }) => {
    /* as the Interfaces block says */
  });
}
// rows: "select" (a SelectTrigger with data-testid="dialog-select") and
//       "combobox" (a ComboboxInput with data-testid="dialog-combobox"), both added inside the fixture's Dialog
test("a long Select or Combobox popup ends inside the viewport", async ({ page }) => {
  /* 320×480 viewport. Press Escape to close the dialog. Open the fixture's long Select, then a new 40-option
     Combobox, each from a trigger near the top. Each popup's bottom edge ≤ window.innerHeight. */
});
```
- [ ] **Step 2: Watch them fail**
  - Run: `npx vitest run packages/ui/src/lib packages/ui/src/components/ui/dialog.test.tsx packages/ui/src/components/ui/select.test.tsx packages/ui/src/components/ui/combobox.test.tsx`.
    - Expected: FAIL. `merge-class-name` is not found. The closeLabel test finds "Close". The container tests find the listbox outside `host`.
    - Combobox's Escape test passes at once: it pins behaviour that milestone 2's final review probed.
  - Run: `npm run build && npx playwright test --project package -g "inside the open dialog|ends inside the viewport"`.
    - Expected: "ends inside the viewport" fails, because each popup ends past `innerHeight`.
    - The inside-dialog rows pass, because they pin DOM order.
  - Prove the rows can fail:
    - Drop `z-50` from `popupClasses.positioner`, rebuild and rerun. Expected: both rows FAIL.
    - Restore it.
- [ ] **Step 3: Implement**
  - **merge-class-name.ts.** Use `mergeClassName` in the fourteen files, in place of the four local definitions and every inline merge.
    - Afterwards, `grep -rln 'typeof className' packages/ui/src` prints only `lib/merge-class-name.ts`.
  - **Placement and portal props** on SelectContent and ComboboxContent.
  - **M4:** each popup caps its own height, and its list scrolls inside it.
    - The Popup gets `flex max-h-(--available-height) flex-col`.
    - The list gets `min-h-0 flex-1 overflow-y-auto` and drops its own `max-h`.
    - The border and padding then count against the cap, because of `border-box`.
  - **Dialog:** add `closeLabel` to DialogContent.
  - **dialog-basic:** use Field, FieldLabel and Input in place of the hand-written `<label>`.
  - **Exports:** export the nine new prop types from `index.ts`.
- [ ] **Step 4:** Rerun Step 2's commands. Expected: PASS.
- [ ] **Step 5: Ship**
  - **check-dist:**
    - Push `api lacks <Name>` for every name in `declared` that `api` leaves out.
    - Run `npm run build`. Expected: FAIL with one line per missing name: the 30 that milestone 2's list skipped, starting with `api lacks AuroraProps`, plus the nine new types.
    - Add them all to `api`, then run `npm run build` again. Expected: `dist ok`.
  - **Registry:**
    - Add the `merge-class-name` item.
    - In `check.ts`, assert that the installed `src/ui/input.tsx` imports `@/lib/merge-class-name`.
    - Also assert that `src/lib/merge-class-name.ts` does not start with `"use client"`.
  - **Docs rows:**
    - DialogContent: `closeLabel`
    - SelectContent and ComboboxContent: `collisionPadding` and `container`
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit,** pushing after each:
  - `Share one className merge helper across components`
  - `Let Select and Combobox popups take placement and portal props`
  - `Keep Select and Combobox popups inside the viewport`
  - `Name the dialog close button with a closeLabel prop`
  - `Use Field in the dialog example`
  - `Check popups inside an open dialog in the prebuilt styles`
  - `Export every part's prop types and fail the build on an unlisted export`

  Then open the draft PR:
  ```bash
  gh pr create --draft --base main --head glowyx-ui-overlays --title "Overlays and feedback (milestone 3)"
  ```
  The body is a summary plus a checklist of the nine components and Dialog's changes. It has no AI attribution.

---

### Task 2: Alert

**Files:**
- Create: `packages/ui/src/lib/status-styles.ts`, `packages/ui/src/components/ui/alert.tsx`, `alert.test.tsx`
- Create: `apps/docs/src/examples/alert-basic.tsx`, `alert-status.tsx`
- Modify: `packages/ui/src/styles/tokens.test.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `useRender` and `mergeProps` from Base UI
  - `InfoIcon`, `CircleCheckIcon`, `TriangleAlertIcon` and `CircleXIcon` from `lucide-react`
- Produces:
```ts
// lib/status-styles.ts: no directive
export type Status = "default" | "info" | "success" | "warning" | "error";
/** A filled chip: each status colour behind its own -foreground. */
export const statusClasses: Record<Status, string>;
//   default bg-muted text-foreground · info bg-info text-info-foreground · success bg-success text-success-foreground
//   warning bg-warning text-warning-foreground · error bg-destructive text-destructive-foreground
export const statusIcons: Record<Exclude<Status, "default">, LucideIcon>;
//   info InfoIcon · success CircleCheckIcon · warning TriangleAlertIcon · error CircleXIcon

// alert.tsx
export interface AlertOwnProps {
  /** Default "default". */
  variant?: Status;
  /** The icon in the status chip. The four statuses show their own; null shows none. */
  icon?: React.ReactNode;
}
export type AlertProps = AlertOwnProps & Omit<useRender.ComponentProps<"div">, "ref">;
export const Alert: Part<AlertProps, HTMLDivElement>;
//   "alert": role="alert" unless the caller passes a role; data-variant;
//     flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm
//   > "alert-icon", only when there is an icon: aria-hidden,
//     flex size-6 shrink-0 items-center justify-center rounded-full [&>svg]:size-3.5, plus statusClasses[variant]
//   > "alert-content": flex min-w-0 flex-1 flex-col gap-1, holding the children
export type AlertTitleProps = Omit<useRender.ComponentProps<"div">, "ref">;
export const AlertTitle: Part<AlertTitleProps, HTMLDivElement>;             // "alert-title": font-medium leading-6
export type AlertDescriptionProps = Omit<useRender.ComponentProps<"div">, "ref">;
export const AlertDescription: Part<AlertDescriptionProps, HTMLDivElement>; // "alert-description": text-muted-foreground
```
- `leading-6` lines the title's first line up with the 24px chip.

- [ ] **Step 1: Write the failing tests**
```tsx
it("is announced as an alert with its title and description", () => {
  render(
    <Alert variant="success">
      <AlertTitle>Payment received</AlertTitle>
      <AlertDescription>We emailed you a receipt.</AlertDescription>
    </Alert>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Payment receivedWe emailed you a receipt.");
});
it.each(["info", "success", "warning", "error"] as const)("shows the %s icon in a filled chip", (variant) => {
  /* [data-slot=alert-icon] is aria-hidden, holds an svg, and has statusClasses[variant]'s classes */
});
it("shows no chip by default, a custom icon when given one, and none with icon={null}", () => {
  /* default: no alert-icon. icon={<span data-testid="mark" />}: inside alert-icon.
     variant="success" icon={null}: no alert-icon */
});
it("takes another role", () => {
  /* role="status": getByRole("status"), and no alert */
});
// Shared tests: className and ref on Alert; data-slot on every part; SSR; axe for every variant.
```
```ts
// tokens.test.ts, added to pairs:
["foreground", "muted"],       // the default chip
["muted-foreground", "card"],  // AlertDescription
```
- [ ] **Steps 2–4:** follow the recipe. The two token rows pass at once, at 16.50/15.09 and 6.83/7.72.
- [ ] **Step 5: Ship**
  - **Registry:**
    - `status-styles`: type `registry:lib`, title "Status styles", description "The filled status chips Alert and Toast share.", placed after `merge-class-name`
    - `alert`: title "Alert", description "A message that stands out from the page, with an optional status."
  - **check.ts.** These assertions run before the theme is installed (Review Focus 5):
    - `src/ui/alert.tsx` imports `@/lib/status-styles`.
    - `src/lib/status-styles.ts` does not start with `"use client"`.
    - For each of `success`, `warning` and `info`, `src/index.css` has `--<name>:` inside `:root` and inside `.dark`, and has `--color-<name>: var(--<name>)` inside `@theme inline`.
    - After `vite build`, the built CSS contains `.bg-success`.
    - shadcn 4.24 writes the `--color-*` line itself for any colour cssVar, so the registry builder needs no change.
    - Prove the check can fail:
      - Set `statusClasses.success` to `bg-primary text-primary-foreground`.
      - Run `npm run registry:check`. Expected: FAIL `src/index.css lacks --success`.
      - Restore it.
  - **Docs examples:**
    - `alert-basic`: info, "New sign-in", with "Someone signed in to your account from a new browser."
    - `alert-status`: one alert per status in a `flex w-full max-w-md flex-col gap-3`:
      - "Update available": "Version 2.4 is ready to install."
      - "Payment received": "We emailed you a receipt."
      - "Storage almost full": "You've used 9 GB of your 10 GB."
      - "Upload failed": "The file is larger than 25 MB."
  - **Docs props:** Alert's `variant` and `icon`, from `PropDocs<AlertOwnProps>`. There is no keyboard table.
  - **Accessibility:** "Alert has role alert, so screen readers announce it when it appears. For a message that is part of the page from the start, or isn't urgent, pass role="status". The icon is decorative, so say what happened in AlertTitle."
  - **Prebuilt check:** "an alert draws its border, and its status chip is a 24px circle".
    - The alert's border is `1px`.
    - The chip is 24×24 and round.
    - The chip's background differs from the alert's.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add status styles for alerts and toasts`, `Add Alert`, `Document Alert`, `Check the alert in the prebuilt styles`. Then push.

---

### Task 3: Alert Dialog

**Files:**
- Create: `packages/ui/src/components/ui/alert-dialog.tsx`, `alert-dialog.test.tsx`, `apps/docs/src/examples/alert-dialog-basic.tsx`
- Modify: `dialog.tsx`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `AlertDialog as BaseAlertDialog` from `"@base-ui/react/alert-dialog"`
  - in tests: Dialog, DialogContent and DialogTitle
- Produces:
```ts
// dialog.tsx: not in the barrel. DialogContent and Dialog's parts move onto it, unchanged.
export const dialogClasses: {
  backdrop: string;    // milestone 1's Backdrop classes
  viewport: string;    // milestone 1's Viewport classes
  popup: string;       // milestone 1's Popup classes, max-w-lg included
  header: string;      // flex flex-col gap-1.5 (DialogHeader adds pr-10 to clear its close button)
  footer: string;      // flex flex-col-reverse gap-2 sm:flex-row sm:justify-end
  title: string;       // font-semibold text-lg leading-snug tracking-tight
  description: string; // text-muted-foreground text-sm
  close: string;       // buttonVariants ghost icon + absolute top-4 right-4 size-8 text-muted-foreground hover:text-foreground
};

// alert-dialog.tsx
export const AlertDialog: typeof BaseAlertDialog.Root;
export type AlertDialogProps = BaseAlertDialog.Root.Props;
export type AlertDialogTriggerProps = BaseAlertDialog.Trigger.Props;
export const AlertDialogTrigger: Part<AlertDialogTriggerProps, HTMLButtonElement>;    // "alert-dialog-trigger"
export interface AlertDialogContentProps
  extends BaseAlertDialog.Popup.Props, Pick<BaseAlertDialog.Portal.Props, "container"> {}
export const AlertDialogContent: Part<AlertDialogContentProps, HTMLDivElement>;
//   Portal > Backdrop "alert-dialog-backdrop" + Viewport "alert-dialog-viewport" > Popup "alert-dialog-content":
//   dialogClasses, with max-w-md and no close button
export type AlertDialogPartProps = Omit<useRender.ComponentProps<"div">, "ref">;
export const AlertDialogHeader: Part<AlertDialogPartProps, HTMLDivElement>;   // "alert-dialog-header"
export const AlertDialogFooter: Part<AlertDialogPartProps, HTMLDivElement>;   // "alert-dialog-footer"
export type AlertDialogTitleProps = BaseAlertDialog.Title.Props;
export const AlertDialogTitle: Part<AlertDialogTitleProps, HTMLHeadingElement>;                // "alert-dialog-title"
export type AlertDialogDescriptionProps = BaseAlertDialog.Description.Props;
export const AlertDialogDescription: Part<AlertDialogDescriptionProps, HTMLParagraphElement>;  // "alert-dialog-description"
export type AlertDialogCloseProps = BaseAlertDialog.Close.Props;
export const AlertDialogClose: Part<AlertDialogCloseProps, HTMLButtonElement>;
//   "alert-dialog-close": no classes of its own; the actions use render={<Button … />}, as Dialog's examples do
```

- [ ] **Step 1: Write the failing tests**
```tsx
// Demo: a trigger "Delete project"; title "Delete this project?"; a description; footer AlertDialogClose
// "Cancel", then AlertDialogClose "Delete" with an onClick.
it("opens as an alertdialog named by its title and described by its description", async () => {
  /* click the trigger: getByRole("alertdialog", { name: "Delete this project?" }) has the description */
});
it("starts focus on the first button and returns it to the trigger when an action closes it", async () => {
  /* "Cancel" has focus; clicking "Delete" calls onClick, closes it, and focuses the trigger */
});
it("stays open on an outside press", async () => {
  /* userEvent.click(document.body): the alertdialog is still there */
});
it("closes on Escape", async () => { /* ... */ });
it("Escape inside a Dialog closes the alert dialog but not the dialog", async () => {
  /* an AlertDialog whose trigger sits inside <Dialog defaultOpen><DialogContent><DialogTitle>Order</DialogTitle> */
});
// Shared tests: className and ref on AlertDialogContent; data-slot on every part, open; SSR closed; axe open.
```
- [ ] **Steps 2–4:** follow the recipe. Dialog's own tests must pass unchanged once its parts use `dialogClasses`.
- [ ] **Step 5: Ship**
  - **Registry:** `alert-dialog`, title "Alert Dialog", description "Asks the user to confirm before an action happens.", after `dialog`. In `check.ts`, assert that `src/ui/alert-dialog.tsx` imports `@/ui/dialog`.
  - **Docs example:** `alert-dialog-basic`.
    - The trigger is "Delete project".
    - The title is "Delete this project?", with "Its files and settings are removed for good. This can't be undone."
    - The actions are "Cancel" (outline) and "Delete" (destructive).
  - **Docs props:**
    - AlertDialog: `open`, `defaultOpen`, `onOpenChange`, inheriting from Base UI Alert Dialog
    - AlertDialogContent: `container`
  - **Keyboard:**
    - Tab: "Moves between the dialog's buttons. Focus stays inside."
    - Escape: "Closes it, as Cancel does."
  - **Accessibility:** "Read as an alert dialog, named by AlertDialogTitle and described by AlertDialogDescription. It doesn't close when the user clicks outside, so they have to choose. Focus starts on the first button, so put the safe choice first."
  - **Motion:** as Dialog's.
  - **Prebuilt:** add the `insideDialog` row "alert dialog". Its trigger is an AlertDialogTrigger "Discard changes" with `data-testid="dialog-alert-dialog"`, inside the fixture's Dialog.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Share the dialog frame's classes`, `Add Alert Dialog`, `Document Alert Dialog`, `Check an alert dialog over the dialog in the prebuilt styles`. Then push.

---

### Task 4: Drawer

**Files:**
- Create: `packages/ui/src/components/ui/drawer.tsx`, `drawer.test.tsx`
- Create: `apps/docs/src/examples/drawer-basic.tsx`, `drawer-sides.tsx`
- Modify: `apps/docs/e2e/smoke.spec.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `Drawer as BaseDrawer` from `"@base-ui/react/drawer"`
  - `dialogClasses` and `XIcon`
- Produces:
```ts
export type DrawerSide = "top" | "right" | "bottom" | "left";
export interface DrawerProps extends Omit<BaseDrawer.Root.Props, "swipeDirection"> {
  /** The edge it slides in from, and the way it is swiped away. Default "right". */
  side?: DrawerSide;
}
/** BaseDrawer.Root with swipeDirection: top → "up", right → "right", bottom → "down", left → "left". */
export function Drawer(props: DrawerProps): React.JSX.Element;
export type DrawerTriggerProps = BaseDrawer.Trigger.Props;
export const DrawerTrigger: Part<DrawerTriggerProps, HTMLButtonElement>;   // "drawer-trigger"
export interface DrawerContentProps
  extends BaseDrawer.Popup.Props, Pick<BaseDrawer.Portal.Props, "container"> {
  showCloseButton?: boolean; // default true
  closeLabel?: string;       // default "Close"
}
export const DrawerContent: Part<DrawerContentProps, HTMLDivElement>;
//   Portal > Backdrop "drawer-backdrop": dialogClasses.backdrop, its opacity falling with --drawer-swipe-progress
//   + Viewport "drawer-viewport": fixed inset-0 z-50
//   > Popup "drawer-content": fixed flex flex-col bg-popover text-popover-foreground, the popups' shadow, outline-hidden.
//     It is placed by its own data-swipe-direction, which Base UI copies from the root:
//       right / left:  inset-y-0 right-0 / left-0, w-[min(24rem,calc(100vw-3rem))], rounded-l-xl / rounded-r-xl
//       down / up:     inset-x-0 bottom-0 / top-0, max-h-[calc(100dvh-3rem)], rounded-t-xl / rounded-b-xl
//     It slides in from and out to its edge (a 100% translate on data-starting-style and data-ending-style) over 150 ms,
//     and follows a swipe through --drawer-swipe-movement-x / -y.
//   > Content "drawer-inner": flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-6, holding
//     the children. Base UI's Content keeps text selectable without starting a swipe.
//   With showCloseButton, the close button is a DrawerClose with dialogClasses.close, aria-label={closeLabel} and
//   XIcon, as DialogContent's is.
export type DrawerPartProps = Omit<useRender.ComponentProps<"div">, "ref">;
export const DrawerHeader: Part<DrawerPartProps, HTMLDivElement>;   // "drawer-header": dialogClasses.header pr-10
export const DrawerFooter: Part<DrawerPartProps, HTMLDivElement>;   // "drawer-footer": dialogClasses.footer mt-auto
export type DrawerTitleProps = BaseDrawer.Title.Props;
export const DrawerTitle: Part<DrawerTitleProps, HTMLHeadingElement>;                 // "drawer-title"
export type DrawerDescriptionProps = BaseDrawer.Description.Props;
export const DrawerDescription: Part<DrawerDescriptionProps, HTMLParagraphElement>;   // "drawer-description"
export type DrawerCloseProps = BaseDrawer.Close.Props;
export const DrawerClose: Part<DrawerCloseProps, HTMLButtonElement>;                  // "drawer-close"
```

- [ ] **Step 1: Write the failing tests**
```tsx
it("opens as a dialog named by its title and described by its description", async () => { /* ... */ });
it.each([
  ["top", "up"],
  ["right", "right"],
  ["bottom", "down"],
  ["left", "left"],
] as const)("slides from the %s edge", (side, direction) => {
  /* <Drawer side={side} defaultOpen>: [data-slot=drawer-content] has data-swipe-direction={direction} */
});
it("slides from the right by default", () => { /* ... */ });
it("closes with its close button, named by closeLabel", async () => {
  /* named "Close" by default; closeLabel="Fermer" names it "Fermer" */
});
it("hides the close button with showCloseButton={false}", () => { /* ... */ });
it("Escape closes it and returns focus to the trigger", async () => { /* ... */ });
it("Escape inside a Dialog closes the drawer but not the dialog", async () => { /* ... */ });
// Shared tests: className and ref on DrawerContent; data-slot on every part, open; SSR closed; axe open.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `drawer`, title "Drawer", description "A panel that slides in from an edge of the screen and can be swiped away.", after `alert-dialog`. In `check.ts`, assert that `src/ui/drawer.tsx` imports `@/ui/dialog`.
  - **Docs examples:**
    - `drawer-basic`, sliding in from the right:
      - trigger "Filters"
      - header "Filters", with "Narrow the list of results."
      - a Fieldset "Status" holding Checkboxes "Open", "In progress" and "Done"
      - footer: a DrawerClose rendering Button "Apply filters", and an outline "Clear filters"
    - `drawer-sides`: four triggers, "Top", "Right", "Bottom" and "Left". Each opens a Drawer from that edge, titled with its edge.
  - **Docs props:**
    - Drawer: `side`, `open`, `defaultOpen`, `onOpenChange`, inheriting from Base UI Drawer
    - DrawerContent: `showCloseButton`, `closeLabel`, `container`
  - **Keyboard:**
    - Tab: "Moves between controls. Focus stays inside."
    - Escape: "Closes the drawer."
  - **Accessibility:** "Read as a dialog named by DrawerTitle. Focus moves in when it opens and back to the trigger when it closes. Swiping is extra: the close button and Escape always work."
  - **Motion:** "Slides in from its edge over 150 ms. With reduced motion it appears at once. A swipe moves it with the finger, and the backdrop fades as it goes."
  - **Smoke test:** "the Drawer example opens from the right and Escape returns focus to its trigger".
  - **Prebuilt check (Review Focus 4):** "a drawer fits a 320px phone screen and scrolls its content".
    - Use a 320×640 viewport. Press Escape to close the dialog, then open the fixture's new Drawer, which holds 40 paragraphs.
    - The popup's right edge is at 320 and its width is at most 272.
    - `[data-slot=drawer-inner]` has `scrollHeight > clientHeight`. After setting `scrollTop = 200`, its `scrollTop` is 200.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Drawer`, `Document Drawer`, `Check the drawer on a phone screen in the prebuilt styles`. Then push.

---

### Task 5: Popover

**Files:**
- Create: `packages/ui/src/components/ui/popover.tsx`, `popover.test.tsx`, `apps/docs/src/examples/popover-basic.tsx`
- Modify: `apps/docs/e2e/smoke.spec.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes: `Popover as BasePopover` from `"@base-ui/react/popover"`, and `popupClasses`.
- Produces:
```ts
export const Popover: typeof BasePopover.Root;
export type PopoverProps = BasePopover.Root.Props;
export type PopoverTriggerProps = BasePopover.Trigger.Props;
export const PopoverTrigger: Part<PopoverTriggerProps, HTMLButtonElement>;   // "popover-trigger"
export interface PopoverContentProps
  extends BasePopover.Popup.Props,
    Pick<BasePopover.Positioner.Props, "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor">,
    Pick<BasePopover.Portal.Props, "container"> {}
export const PopoverContent: Part<PopoverContentProps, HTMLDivElement>;
//   Portal > Positioner "popover-positioner" (popupClasses.positioner, sideOffset 4)
//   > Popup "popover-content": popupClasses.surface, w-72 p-4, flex flex-col gap-3
export type PopoverTitleProps = BasePopover.Title.Props;
export const PopoverTitle: Part<PopoverTitleProps, HTMLHeadingElement>;   // "popover-title": font-medium text-sm leading-snug
export type PopoverDescriptionProps = BasePopover.Description.Props;
export const PopoverDescription: Part<PopoverDescriptionProps, HTMLParagraphElement>; // "popover-description": text-muted-foreground text-sm
export type PopoverCloseProps = BasePopover.Close.Props;
export const PopoverClose: Part<PopoverCloseProps, HTMLButtonElement>;   // "popover-close": no classes of its own
```

- [ ] **Step 1: Write the failing tests**
```tsx
it("opens as a dialog named by its title and described by its description", async () => { /* ... */ });
it("moves focus inside, and Escape returns it to the trigger", async () => { /* ... */ });
it("closes on an outside press", async () => { /* ... */ });
it("portals into container and passes placement to the positioner", async () => {
  /* container={host} side="top": the dialog is inside host, and [data-slot=popover-positioner] has data-side="top" */
});
it("Escape inside a Dialog closes the popover but not the dialog", async () => { /* ... */ });
// Shared tests: className and ref on PopoverContent; data-slot on every part, open; SSR closed; axe open.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `popover`, title "Popover", description "Extra content or controls in a panel that opens from a button.", after `drawer`. In `check.ts`, assert that `src/ui/popover.tsx` imports `@/lib/popup-styles`.
  - **Docs example:** `popover-basic`.
    - The trigger is "Invite".
    - The title is "Invite people", with "They get an email with a link to this project."
    - It holds a Field "Email" with an Input, and a PopoverClose rendering Button "Send invite".
  - **Docs props:**
    - Popover: `open`, `defaultOpen`, `onOpenChange`, `modal`
    - PopoverTrigger: `openOnHover`, `delay`
    - PopoverContent: `side`, `sideOffset`, `align`, `collisionPadding`, `container`
  - **Keyboard:**
    - Enter or Space on the trigger: "Opens the popover and moves focus into it."
    - Escape: "Closes it and returns focus to the trigger."
  - **Accessibility:** "Read as a dialog named by PopoverTitle. With openOnHover it also opens on hover. Keyboard and touch users open it by pressing the trigger."
  - **Motion:** as Select's.
  - **Smoke test:** "the Popover example opens and Escape returns focus to its trigger".
  - **Prebuilt:**
    - Add the `insideDialog` row "popover", with a PopoverTrigger that has `data-testid="dialog-popover"`.
    - Add the check "a popover pads the popup surface to 16px": padding is `16px` and the border is `1px`.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Popover`, `Document Popover`, `Check a popover in the prebuilt styles`. Then push.

---

### Task 6: Tooltip

**Files:**
- Create: `packages/ui/src/components/ui/tooltip.tsx`, `tooltip.test.tsx`
- Create: `apps/docs/src/examples/tooltip-basic.tsx`, `tooltip-toolbar.tsx`
- Modify: `packages/ui/src/lib/popup-styles.ts`, `apps/docs/e2e/smoke.spec.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes: `Tooltip as BaseTooltip` from `"@base-ui/react/tooltip"`, and `popupClasses`.
- Produces:
```ts
// popup-styles.ts: popupClasses gains
motion: string; // origin-(--transform-origin), the fade and scale from 95% over 150 ms on data-starting-style and
                // data-ending-style, motion-reduce:transition-none. popupClasses.surface is the frame plus motion.

// tooltip.tsx
export const TooltipProvider: typeof BaseTooltip.Provider;   // lets neighbouring tooltips share their delay
export type TooltipProviderProps = BaseTooltip.Provider.Props;
export const Tooltip: typeof BaseTooltip.Root;
export type TooltipProps = BaseTooltip.Root.Props;
export type TooltipTriggerProps = BaseTooltip.Trigger.Props;
export const TooltipTrigger: Part<TooltipTriggerProps, HTMLButtonElement>;   // "tooltip-trigger"
export interface TooltipContentProps
  extends BaseTooltip.Popup.Props,
    Pick<BaseTooltip.Positioner.Props, "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor">,
    Pick<BaseTooltip.Portal.Props, "container"> {}
export const TooltipContent: Part<TooltipContentProps, HTMLDivElement>;
//   Portal > Positioner "tooltip-positioner" (popupClasses.positioner, sideOffset 4)
//   > Popup "tooltip-content": popupClasses.motion, max-w-xs rounded-md bg-foreground px-2.5 py-1 text-background text-xs
```

- [ ] **Step 1: Write the failing tests**
```tsx
// Demo: <Tooltip><TooltipTrigger delay={0} aria-label="Bold">B</TooltipTrigger><TooltipContent>Bold</TooltipContent></Tooltip>
it("shows on keyboard focus and hides on Escape, keeping focus on the trigger", async () => { /* ... */ });
it("shows on hover", async () => { /* ... */ });
it("leaves the trigger named by its own aria-label", async () => {
  /* getByRole("button", { name: "Bold" }), with the tip closed and open */
});
it("Escape inside a Dialog closes the tooltip but not the dialog", async () => { /* ... */ });
// Shared tests: className and ref on TooltipContent; data-slot on every part, open; SSR closed; axe open.
```
- [ ] **Steps 2–4:** follow the recipe. The Select, Combobox and Popover tests must pass unchanged once `surface` includes `motion`.
- [ ] **Step 5: Ship**
  - **Registry:** `tooltip`, title "Tooltip", description "A short visual label that appears when a control is hovered or focused.", after `popover`. In `check.ts`, assert that `src/ui/tooltip.tsx` imports `@/lib/popup-styles`.
  - **Docs examples:**
    - `tooltip-basic`: an outline icon Button with `aria-label="Add item"` and PlusIcon, used as `render` of the TooltipTrigger. The tip reads "Add item".
    - `tooltip-toolbar`: a TooltipProvider around three icon buttons, "Bold", "Italic" and "Underline".
  - **Docs props:**
    - TooltipProvider: `delay`, `closeDelay`, `timeout`
    - Tooltip: `open`, `defaultOpen`, `onOpenChange`, `disabled`
    - TooltipTrigger: `delay`, `closeDelay`
    - TooltipContent: `side`, `sideOffset`, `align`, `container`
  - **Keyboard:**
    - Tab to the trigger: "Shows the tooltip."
    - Escape: "Hides it."
  - **Accessibility:** "A tooltip is a visual label only: screen readers don't read it, and touch screens never show it. Give the trigger an aria-label with the same words, and never put the only copy of something in a tooltip."
  - **Motion:** as Select's.
  - **Smoke test:** "the Tooltip example shows its tip on keyboard focus".
  - **Prebuilt:** add the `insideDialog` row "tooltip". Its `open` focuses a TooltipTrigger with `data-testid="dialog-tooltip"` and `delay={0}`.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Share the popups' fade and scale`, `Add Tooltip`, `Document Tooltip`, `Check a tooltip inside the dialog in the prebuilt styles`. Then push.

---

### Task 7: Preview Card

**Files:**
- Create: `packages/ui/src/components/ui/preview-card.tsx`, `preview-card.test.tsx`, `apps/docs/src/examples/preview-card-basic.tsx`
- Modify: `packages/ui/src/styles/build.css`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes: `PreviewCard as BasePreviewCard` from `"@base-ui/react/preview-card"`, and `popupClasses`.
- Produces:
```ts
export const PreviewCard: typeof BasePreviewCard.Root;
export type PreviewCardProps = BasePreviewCard.Root.Props;
export type PreviewCardTriggerProps = BasePreviewCard.Trigger.Props;
export const PreviewCardTrigger: Part<PreviewCardTriggerProps, HTMLAnchorElement>;
//   "preview-card-trigger", an <a>: font-medium underline underline-offset-4, the colour inherited,
//   rounded-xs outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring
export interface PreviewCardContentProps
  extends BasePreviewCard.Popup.Props,
    Pick<BasePreviewCard.Positioner.Props, "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor">,
    Pick<BasePreviewCard.Portal.Props, "container"> {}
export const PreviewCardContent: Part<PreviewCardContentProps, HTMLDivElement>;
//   Portal > Positioner "preview-card-positioner" (sideOffset 4) > Popup "preview-card-content": popupClasses.surface, w-80 p-4
```
- **build.css:** `:where(a[data-slot])` inherits `color` and `text-decoration`, written the same way as the existing button and input rule. Without it, the no-Tailwind route draws this trigger, and Task 8's MenuLinkItem, in the browser's link blue.

- [ ] **Step 1: Write the failing tests**
```tsx
it("is a link to its href", () => { /* getByRole("link", { name: "Base UI" }) has the href */ });
it("shows the preview on hover and hides it when the pointer leaves", async () => {
  /* delay={0} closeDelay={0} */
});
it("Escape inside a Dialog closes the preview card but not the dialog", async () => { /* ... */ });
// Shared tests: className and ref on PreviewCardContent; data-slot on every part, open; SSR closed; axe open.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `preview-card`, title "Preview Card", description "A preview of a link's destination that appears on hover.", after `tooltip`. In `check.ts`, assert that `src/ui/preview-card.tsx` imports `@/lib/popup-styles`.
  - **Docs example:** `preview-card-basic`.
    - The text reads "Glowyx UI is built on Base UI.", with "Base UI" as the trigger, linking to `https://base-ui.com`.
    - The card shows "Base UI", with "Unstyled, accessible components for building React apps."
  - **Docs props:**
    - PreviewCard: `open`, `defaultOpen`, `onOpenChange`
    - PreviewCardTrigger: `href`, `delay`, `closeDelay`
    - PreviewCardContent: `side`, `sideOffset`, `align`, `container`
  - **Keyboard:**
    - Tab to the link: "Shows the preview. Focus stays on the link."
    - Enter: "Follows the link."
  - **Accessibility:** "The preview is for sighted mouse and keyboard users. Screen readers and touch screens get only the link, so put nothing in the card that the linked page doesn't also have."
  - **Motion:** as Select's.
  - **Prebuilt check:** "a preview card link inherits the text colour and keeps its underline".
    - Its `color` equals its parent's.
    - Its `textDecorationLine` is `underline`.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Reset links in the prebuilt styles`, `Add Preview Card`, `Document Preview Card`, `Check the preview card link in the prebuilt styles`. Then push.

---

### Task 8: Menu

**Files:**
- Create: `packages/ui/src/components/ui/menu.tsx`, `menu.test.tsx`
- Create: `apps/docs/src/examples/menu-basic.tsx`, `menu-checkbox-radio.tsx`, `menu-submenu.tsx`
- Modify: `packages/ui/src/styles/tokens.test.ts`, `apps/docs/e2e/smoke.spec.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `Menu as BaseMenu` from `"@base-ui/react/menu"`
  - `popupClasses`
  - `CheckIcon`, `CircleIcon` and `ChevronRightIcon`
- Produces:
```ts
export const Menu: typeof BaseMenu.Root;
export type MenuProps = BaseMenu.Root.Props;
export type MenuTriggerProps = BaseMenu.Trigger.Props;
export const MenuTrigger: Part<MenuTriggerProps, HTMLButtonElement>;   // "menu-trigger": no classes; style it with render={<Button … />}
/** Not in the barrel: ContextMenuContent's popup uses it too. */
export const menuContentClasses: string;  // popupClasses.surface + min-w-32 max-h-(--available-height) overflow-y-auto
export interface MenuContentProps
  extends BaseMenu.Popup.Props,
    Pick<BaseMenu.Positioner.Props, "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor">,
    Pick<BaseMenu.Portal.Props, "container"> {}
export const MenuContent: Part<MenuContentProps, HTMLDivElement>;
//   Portal > Positioner "menu-positioner" (popupClasses.positioner, sideOffset 4) > Popup "menu-content": menuContentClasses.
//   The popup itself scrolls, so its border and padding sit inside the cap (unlike milestone 2's M4). A MenuSub's
//   content is a MenuContent too.
export interface MenuItemProps extends BaseMenu.Item.Props {
  variant?: "default" | "destructive"; // default "default"
}
export const MenuItem: Part<MenuItemProps, HTMLDivElement>;
//   "menu-item": popupClasses.item with pr-2, [&_svg]:size-4 [&_svg]:shrink-0; destructive adds text-destructive;
//   data-variant
export type MenuLinkItemProps = BaseMenu.LinkItem.Props;
export const MenuLinkItem: Part<MenuLinkItemProps, HTMLAnchorElement>;   // "menu-link-item": as MenuItem
export type MenuCheckboxItemProps = BaseMenu.CheckboxItem.Props;
export const MenuCheckboxItem: Part<MenuCheckboxItemProps, HTMLDivElement>;
//   "menu-checkbox-item": popupClasses.item; then CheckboxItemIndicator "menu-checkbox-item-indicator"
//   (popupClasses.itemIndicator) holding CheckIcon
export type MenuRadioGroupProps = BaseMenu.RadioGroup.Props;
export const MenuRadioGroup: Part<MenuRadioGroupProps, HTMLDivElement>;   // "menu-radio-group"
export type MenuRadioItemProps = BaseMenu.RadioItem.Props;
export const MenuRadioItem: Part<MenuRadioItemProps, HTMLDivElement>;
//   "menu-radio-item": popupClasses.item; then RadioItemIndicator "menu-radio-item-indicator" holding
//   CircleIcon size-2 fill-current
export type MenuGroupProps = BaseMenu.Group.Props;
export const MenuGroup: Part<MenuGroupProps, HTMLDivElement>;             // "menu-group"
export type MenuGroupLabelProps = BaseMenu.GroupLabel.Props;
export const MenuGroupLabel: Part<MenuGroupLabelProps, HTMLDivElement>;   // "menu-group-label": popupClasses.groupLabel
export type MenuSeparatorProps = BaseMenu.Separator.Props;
export const MenuSeparator: Part<MenuSeparatorProps, HTMLDivElement>;     // "menu-separator": popupClasses.separator
export const MenuSub: typeof BaseMenu.SubmenuRoot;
export type MenuSubProps = BaseMenu.SubmenuRoot.Props;
export type MenuSubTriggerProps = BaseMenu.SubmenuTrigger.Props;
export const MenuSubTrigger: Part<MenuSubTriggerProps, HTMLDivElement>;
//   "menu-sub-trigger": as MenuItem, plus data-popup-open:bg-muted; ends with ChevronRightIcon ml-auto (aria-hidden)
export type MenuShortcutProps = Omit<useRender.ComponentProps<"span">, "ref">;
export const MenuShortcut: Part<MenuShortcutProps, HTMLSpanElement>;
//   "menu-shortcut": ml-auto pl-4 text-muted-foreground text-xs tracking-widest
```
- A highlighted item is `bg-muted`. Its text pairs on that fill:
  - `popover-foreground` on `muted` and `muted-foreground` on `muted` are already pinned.
  - `destructive` on `muted` is new: 5.16 light, 5.02 dark.

- [ ] **Step 1: Write the failing tests**
```tsx
it("opens from its trigger and runs an item's action", async () => {
  /* click "Options": getByRole("menu"); click menuitem "Duplicate": onClick once, the menu closes, the trigger has focus */
});
it("opens with the keyboard, moves with the arrow keys and closes with Escape", async () => {
  /* focus the trigger; ArrowDown opens it with the first item highlighted; ArrowDown highlights the second;
     Escape closes it and focuses the trigger */
});
it("checks a checkbox item and chooses a radio item", async () => {
  /* menuitemcheckbox "Grid" gets aria-checked="true"; MenuRadioGroup's onValueChange gets "date" */
});
it("opens a submenu with ArrowRight and closes it with ArrowLeft", async () => { /* ... */ });
it("renders a link item as a link in the menu", () => {
  /* MenuLinkItem href="/settings": a menuitem that is an <a href="/settings"> */
});
it("marks a destructive item", () => { /* variant="destructive": data-variant="destructive" and text-destructive */ });
it("Escape inside a Dialog closes the menu but not the dialog", async () => { /* ... */ });
// Shared tests: className and ref on MenuContent and MenuItem; data-slot on every part, open with the submenu open;
// SSR closed; axe open.
```
```ts
// tokens.test.ts, added to pairs: ["destructive", "muted"],   // a highlighted destructive item
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `menu`, title "Menu", description "A list of actions that opens from a button.", after `preview-card`. In `check.ts`, assert that `src/ui/menu.tsx` imports `@/lib/popup-styles`.
  - **Docs examples:**
    - `menu-basic`: a trigger "Options", then:
      - "Edit" (⌘E)
      - "Duplicate" (⌘D)
      - a separator
      - "Archive"
      - "Delete" (destructive)
    - `menu-checkbox-radio`: a trigger "View", then:
      - a group "Show" with checkbox items "Grid" and "Rulers"
      - a separator
      - a group "Sort by" holding a radio group: "Name", "Date" and "Size"
    - `menu-submenu`: a trigger "Share", then "Copy link" and a submenu "Send to" holding "Email" and "Messages".
  - **Docs props:**
    - Menu: `open`, `defaultOpen`, `onOpenChange`, `modal`
    - MenuTrigger: `openOnHover`, `delay`
    - MenuContent: `side`, `sideOffset`, `align`, `alignOffset`, `collisionPadding`, `container`
    - MenuItem: `variant`, `onClick`, `closeOnClick`, `disabled`
    - MenuCheckboxItem: `checked`, `defaultChecked`, `onCheckedChange`, `closeOnClick`
    - MenuRadioGroup: `value`, `defaultValue`, `onValueChange`
  - **Keyboard:**
    - Enter, Space or Arrow Down on the trigger: "Opens the menu."
    - Arrow Up and Arrow Down: "Move between items."
    - Arrow Right and Arrow Left: "Open and close a submenu."
    - Typing: "Jumps to the item that starts with the letters typed."
    - Enter or Space: "Chooses the item."
    - Escape: "Closes the menu."
  - **Accessibility:** "Read as a menu of menu items. Checkbox and radio items say whether they're checked. Name the trigger with its text or an aria-label. Use MenuLinkItem for an item that goes to another page."
  - **Motion:** as Select's.
  - **Smoke test:** "the Menu example opens with the keyboard and returns focus on Escape".
  - **Prebuilt:**
    - Add the `insideDialog` row "menu", with a MenuTrigger that has `data-testid="dialog-menu"`.
    - Add "a long menu stays inside the viewport and scrolls" (Review Focus 4).
      - Use a 320×480 viewport. Press Escape to close the dialog, then open the fixture's new 40-item menu.
      - The popup's bottom edge is at most `innerHeight`, and its `scrollHeight > clientHeight`.
    - Add "a menu link item looks like the other items": its `color` equals a MenuItem's, and its `textDecorationLine` is `none`.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Menu`, `Document Menu`, `Check menus in the prebuilt styles`. Then push.

---

### Task 9: Context Menu

**Files:**
- Create: `packages/ui/src/components/ui/context-menu.tsx`, `context-menu.test.tsx`, `apps/docs/src/examples/context-menu-basic.tsx`
- Modify: `apps/docs/e2e/smoke.spec.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `ContextMenu as BaseContextMenu` from `"@base-ui/react/context-menu"`
  - `menuContentClasses`, and Menu's item parts
  - Base UI's ContextMenu reuses Menu's parts for everything but Root, Trigger and Positioner. Menu's wrappers therefore work inside a context menu, and this task aliases none of them.
- Produces:
```ts
export const ContextMenu: typeof BaseContextMenu.Root;
export type ContextMenuProps = BaseContextMenu.Root.Props;
export type ContextMenuTriggerProps = BaseContextMenu.Trigger.Props;
export const ContextMenuTrigger: Part<ContextMenuTriggerProps, HTMLDivElement>;   // "context-menu-trigger": no classes
export interface ContextMenuContentProps
  extends BaseContextMenu.Popup.Props,
    Pick<BaseContextMenu.Positioner.Props, "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding">,
    Pick<BaseContextMenu.Portal.Props, "container"> {}
export const ContextMenuContent: Part<ContextMenuContentProps, HTMLDivElement>;
//   Portal > ContextMenu.Positioner "context-menu-positioner" (popupClasses.positioner; Base UI's offsets)
//   > Popup "context-menu-content": menuContentClasses
```

- [ ] **Step 1: Write the failing tests**
```tsx
it("opens at the pointer on right-click and runs an item's action", async () => {
  /* fireEvent.contextMenu(trigger, { clientX: 40, clientY: 50 }): getByRole("menu");
     click menuitem "Rename": onClick once, and the menu closes */
});
it("takes Menu's checkbox items and submenus", async () => {
  /* inside ContextMenuContent: clicking MenuCheckboxItem "Show hidden files" sets aria-checked="true";
     ArrowRight on MenuSubTrigger "Share" opens a second menu */
});
it("closes on Escape", async () => { /* ... */ });
it("Escape inside a Dialog closes the context menu but not the dialog", async () => { /* ... */ });
// Shared tests: className and ref on ContextMenuContent; data-slot on every part, open; SSR closed; axe open.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship**
  - **Registry:** `context-menu`, title "Context Menu", description "A menu of actions that opens at the pointer on right-click or long press.", after `menu`. In `check.ts`, assert that `src/ui/context-menu.tsx` imports `@/ui/menu`.
  - **Docs example:** `context-menu-basic`.
    - The trigger is a file card, "Q3 report.pdf", drawn as `flex h-36 w-full max-w-sm items-center justify-center rounded-lg border border-dashed`, with the hint "Right-click or long-press".
    - The items are "Open", "Rename", "Duplicate", a separator, and "Delete" (destructive).
  - **Docs props:**
    - ContextMenu: `open`, `defaultOpen`, `onOpenChange`
    - ContextMenuContent: `side`, `align`, `collisionPadding`, `container`
    - Items: a note pointing to Menu's parts
  - **Keyboard,** once open:
    - Arrow Up and Arrow Down: "Move between items."
    - Enter: "Chooses the item."
    - Escape: "Closes the menu."
  - **Accessibility:** "A context menu is an extra path. Keyboard and touch users may never find it, so put each of its actions somewhere visible too, such as a Menu on a button."
  - **Motion:** as Menu's.
  - **Smoke test:** "the Context Menu example opens on right-click".
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:** `Add Context Menu`, `Document Context Menu`. Then push.

---

### Task 10: Toast

**Files:**
- Create: `packages/ui/src/components/ui/toast.tsx`, `toast.test.tsx`
- Create: `apps/docs/src/examples/toast-basic.tsx`, `toast-status.tsx`, `toast-action.tsx`, `toast-promise.tsx`
- Modify: `dialog.tsx`, `dialog.test.tsx`, `drawer.tsx`, `drawer.test.tsx`, `apps/docs/src/app/layout.tsx`, `apps/docs/e2e/smoke.spec.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `Toast as BaseToast` from `"@base-ui/react/toast"`
  - `statusClasses` and `statusIcons`
  - `buttonVariants` from `"./button.js"`, as Dialog imports it
  - `LoaderCircleIcon` and `XIcon`
  - Dialog and Drawer
- Produces:
```ts
// dialog.tsx: keepOpenOnToastPress is not in the barrel
/** Wraps onOpenChange so a modal stays open when the press that would close it landed on a toast. */
export function keepOpenOnToastPress<Details extends { reason: string; event: Event; cancel(): void }>(
  onOpenChange?: (open: boolean, details: Details) => void,
): (open: boolean, details: Details) => void;
//   on (false, reason "outside-press") with event.target inside [data-slot="toast-viewport"]: details.cancel(), and stop;
//   otherwise call onOpenChange
export type DialogProps = BaseDialog.Root.Props;
export function Dialog(props: DialogProps): React.JSX.Element; // BaseDialog.Root, onOpenChange={keepOpenOnToastPress(props.onOpenChange)}
// drawer.tsx: Drawer passes its onOpenChange through keepOpenOnToastPress the same way.

// toast.tsx
export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
export interface ToasterProps {
  position?: ToastPosition; // default "bottom-right"
  limit?: number;           // default 3
  timeout?: number;         // default 5000; 0 keeps toasts until they are closed
  label?: string;           // default "Notifications": the landmark's name
  closeLabel?: string;      // default "Close"
  className?: string;       // merged onto the viewport
}
export function Toaster(props: ToasterProps): React.JSX.Element;
//   Provider (the module's manager, limit, timeout) > Portal > Viewport "toast-viewport":
//     fixed z-60 flex gap-2 w-[calc(100vw-2rem)] sm:w-90 outline-hidden; aria-label={label}
//     top-*: top-4 sm:top-6 flex-col; bottom-*: bottom-4 sm:bottom-6 flex-col-reverse;
//     -left: left-4 sm:left-6; -right: right-4 sm:right-6; -center: left-1/2 -translate-x-1/2
//   > one Root "toast" per toast, from useToastManager().toasts:
//     relative flex items-start gap-3 rounded-lg border border-border bg-popover p-4 pr-10 text-popover-foreground,
//     the popups' shadow; data-limited:hidden; swipeDirection follows position:
//       top-left up+left · top-center up · top-right up+right · bottom-left down+left · bottom-center down ·
//       bottom-right down+right
//     It enters fading and sliding 8px from its edge and leaves fading, over 150 ms. It follows a swipe through
//     --toast-swipe-movement-x / -y.
//     > "toast-icon" (Alert's chip) for type info, success, warning or error, from statusClasses and statusIcons;
//       for type "loading", the default chip holding LoaderCircleIcon animate-spin motion-reduce:animate-none
//     > Content "toast-content": flex min-w-0 flex-1 flex-col gap-1
//       > Title "toast-title": font-medium text-sm; Description "toast-description": text-muted-foreground text-sm
//       > Action "toast-action": buttonVariants outline sm, self-start, mt-2
//     > Close "toast-close": buttonVariants ghost icon, absolute top-3 right-3 size-7, aria-label={closeLabel}, XIcon
export interface ToastOptions {
  description?: React.ReactNode;
  action?: { label: React.ReactNode; onClick: () => void };
  timeout?: number;
  priority?: "low" | "high";
  id?: string;
  onClose?: () => void;
}
export interface ToastPromiseMessages<T> {
  loading: React.ReactNode;
  success: React.ReactNode | ((value: T) => React.ReactNode);
  error: React.ReactNode | ((error: unknown) => React.ReactNode);
}
export interface Toast {
  (title: React.ReactNode, options?: ToastOptions): string; // the toast's id
  info(title: React.ReactNode, options?: ToastOptions): string;
  success(title: React.ReactNode, options?: ToastOptions): string;
  warning(title: React.ReactNode, options?: ToastOptions): string;
  error(title: React.ReactNode, options?: ToastOptions): string; // priority "high" unless the options say otherwise
  /** Shows loading, then the outcome, in one toast. Returns the promise it was given. */
  promise<T>(promise: Promise<T>, messages: ToastPromiseMessages<T>): Promise<T>;
  dismiss(id?: string): void; // no id: every toast
}
export const toast: Toast;
```
- **The queue** is the one algorithm here that the signatures leave open (Review Focus 3):
```ts
const manager = BaseToast.createToastManager(); // a plain emitter: safe at module scope and on the server
let mountedToasters = 0;
let pending: AddOptions[] = []; // calls made while no Toaster is mounted, oldest first, each with its id
// add():     id = options.id ?? a new "glowyx-toast-<n>". With no Toaster mounted, replace or append the id's entry in
//            pending; otherwise manager.add({ ...options, id }). Return id.
// update():  the same split. A pending entry takes the changes; otherwise manager.update. toast.promise uses it.
// dismiss(): drop the id from pending, or empty pending with no id; then manager.close(id).
// Toaster:   useEffect(() => { mountedToasters++; flush pending into manager.add; return () => { mountedToasters--; }; }, []);
//            The flush runs after Toast.Provider has subscribed, because the Provider is Toaster's child and React runs
//            a child's effects before its parent's.
```

- [ ] **Step 1: Write the failing tests**
```tsx
// toast.test.tsx. Toasts are module state: afterEach(() => act(() => toast.dismiss())).
it("shows a toast with its title and description in the Notifications region", async () => {
  render(<Toaster />);
  act(() => {
    toast("Saved", { description: "Your profile is up to date." });
  });
  const region = screen.getByRole("region", { name: "Notifications" });
  expect(await within(region).findByText("Saved")).toBeInTheDocument();
  expect(within(region).getByText("Your profile is up to date.")).toBeInTheDocument();
});
it.each(["info", "success", "warning", "error"] as const)("shows a %s toast with its chip", async (status) => {
  /* toast[status]("Done"): [data-slot=toast-icon] has statusClasses[status]'s classes */
});
it("reads an error at once", async () => {
  /* toast.error("Payment failed"): getByRole("alertdialog", { name: "Payment failed" }) (Base UI's high priority) */
});
it("runs its action, then closes", async () => { /* action { label: "Undo", onClick }: onClick once; the toast goes */ });
it("closes with its close button, named by closeLabel", async () => { /* "Close" by default; closeLabel="Fermer" */ });
it("closes after its timeout", async () => { /* timeout: 1000, fake timers: gone after 1000 ms */ });
it("shows loading, then the outcome, for toast.promise", async () => {
  /* a deferred promise: "Uploading…" with the spinning chip; resolve it: "Upload complete" in the same toast */
});
it("dismisses one toast, or every toast", async () => { /* ... */ });
it("puts at most limit toasts on screen", async () => {
  /* limit={2} and three toasts: exactly one has data-limited */
});
it("shows a toast() fired before the Toaster mounted", async () => {   // Review Focus 3
  act(() => {
    toast("Welcome back");
  });
  render(<Toaster />);
  expect(await screen.findByText("Welcome back")).toBeInTheDocument();
});
it("pressing a toast's action keeps an open Dialog open", async () => {   // Review Focus 2
  /* <Dialog defaultOpen><DialogContent><DialogTitle>Edit profile</DialogTitle>… plus <Toaster />;
     toast("Copied", { action: { label: "Undo", onClick } }); click "Undo": onClick once, and
     getByRole("dialog", { name: "Edit profile" }) is still there */
});
it("pressing a toast's action keeps an open Drawer open", async () => { /* the same with Drawer */ });
// Shared tests: className on the viewport (Toaster takes no ref); data-slot on every part with a toast showing;
// SSR of <Toaster />; axe with a toast showing.
```
```tsx
// dialog.test.tsx
it("still closes on an outside press that isn't on a toast", async () => {
  /* <Dialog defaultOpen onOpenChange={spy}>: an outside press calls spy with false, and the dialog closes */
});
```
- [ ] **Steps 2–4:** follow the recipe. Dialog's, Drawer's and Alert Dialog's existing tests must pass unchanged once Dialog is a function.
- [ ] **Step 5: Ship**
  - **Registry:** `toast`, title "Toast", description "Short messages at the edge of the screen that go away on their own.", after `alert`. In `check.ts`, assert that `src/ui/toast.tsx` imports `@/lib/status-styles` and `@/ui/button`.
  - **Docs entry:** slug `toast`, imports `["Toaster", "toast"]`. The usage renders `<Toaster />` once in the root layout, then calls `toast.success("Changes saved")` from a button's `onClick`. A comment lists `info`, `warning`, `error`, `promise` and `dismiss`.
  - **Docs examples,** each starting with `"use client"`:
    - `toast-basic`: "Save changes" calls `toast.success("Changes saved", { description: "Your profile is up to date." })`.
    - `toast-status`: four outline buttons. Each shows one status with Alert's copy: "Update available", "Payment received", "Storage almost full" and "Upload failed".
    - `toast-action`: "Archive" calls `toast("Message archived", { action: { label: "Undo", onClick: () => toast("Message restored") } })`.
    - `toast-promise`: "Upload" calls `toast.promise` on a two-second promise, with "Uploading…", "Upload complete" and "Upload failed".
  - **Docs props:**
    - Toaster: `PropDocs<ToasterProps>`
    - toast(): `PropDocs<ToastOptions>`, with `component: "toast()"`. The page template captions it "toast() props".
  - **Keyboard:**
    - F6: "Moves focus to the newest toast, and back."
    - Tab: "Moves between a toast's buttons."
  - **Accessibility:** "Toasts sit in a landmark named by label ("Notifications") and are read politely. toast.error and priority "high" are read at once. A toast waits while the pointer or focus is on it. It goes away, so don't make it the only way to do something."
  - **Motion:** "Toasts fade and slide in from their edge over 150 ms, and can be swiped away toward it. With reduced motion they appear and go at once."
  - **Docs layout:** `apps/docs/src/app/layout.tsx` renders `<Toaster />` after `{children}`, so every example's toasts show.
  - **Smoke test:** "the Toast example shows a toast in the Notifications region".
  - **Prebuilt check (Review Focus 2):** "a toast paints above an open dialog and closes without closing it".
    - The fixture renders `<Toaster />`. Inside its dialog it gets a button "Show toast" (`data-testid="dialog-toast"`) that calls `toast("Saved")`.
    - Click "Show toast". Expected: `elementFromPoint` at the toast's centre lies inside `[data-slot=toast]`.
    - Press the toast's "Close". Expected: the toast is hidden, and testid `dialog` is still visible.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit:**
  - `Keep dialogs and drawers open when a toast is pressed`
  - `Add Toast`
  - `Document Toast and show toasts on every docs page`
  - `Check a toast over the dialog in the prebuilt styles`

  Then push.

---

### Task 11: Milestone wrap-up

**Files:**
- Modify: `README.md`
  - the status line becomes "Overlays and feedback live: 27 components", with the docs link
  - roadmap item 3 is checked
- Modify: `wiki/Component-Catalogue.md`: the nine rows become ✅, and Dialog's row names its close label
- Modify: `wiki/Roadmap.md`: milestone 3 is ✅

- [ ] **Step 1:** Update the README and wiki. Commit `Update README and wiki for the overlays release`, then push.
- [ ] **Step 2:** Run `ui-consistency:verifying` against the checklist, over the nine new component pages and the Dialog page, which Task 1 changed. Fix what it reports, one commit per fix, then push.
- [ ] **Step 3:** Run the checks.
  - `npm run verify`. Expected: exit 0.
  - `gh pr checks`. Expected: all green, including both Node legs, React 18, CodeQL and Dependency review.
- [ ] **Step 4:** Mark the PR ready with `gh pr ready`.
  - Its body lists the nine new docs pages, which go live when it merges. They are the milestone's demo.
  - The owner reviews and merges.

## After the owner merges

This section is not part of execution or of the final review. Run it once the PR is on `main`.
- `gh run list --branch main --limit 6`: CI, CodeQL, Docs site, OpenSSF Scorecard and Wiki all succeed.
- The nine pages `https://chrisholloway5.github.io/glowyx-ui/docs/components/<slug>/` and `/r/menu.json` return 200, with no console errors.
  - The Toast page's "Save changes" shows a toast.
- On issue #1, milestone 3's row becomes ✅. Edit the body, as for milestones 1 and 2. Post a short comment, as for milestone 2, so subscribers hear.
- Close GitHub milestone 4, which is roadmap milestone 3:
  ```bash
  gh api -X PATCH repos/chrisholloway5/glowyx-ui/milestones/4 -f state=closed
  ```
- Bring the GitHub milestones in line with the roadmap, which gained "5. Charts and dashboard" on 2026-12-23 (spec §8, §10).
  - Rename milestones 8, 7 and 6, in that order, to "8. First release (0.1.0)", "7. Docs complete" and "6. Effects": `gh api -X PATCH repos/chrisholloway5/glowyx-ui/milestones/<n> -f title="<title>"`.
  - Create "5. Charts and dashboard": `gh api -X POST repos/chrisholloway5/glowyx-ui/milestones -f title="5. Charts and dashboard" -f description="Chart components and an installable dashboard block, in Glowyx's own design"`.
  - On issue #1, the same edit of the body adds milestone 5's row and renumbers the rows after it.

# Glowyx UI: Forms and Inputs (Milestone 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the twelve remaining components from the spec's "Core: forms and inputs" list end to end, as milestone 1 shipped its six:
- in the `glowyx-ui` package
- in the copy registry
- on the docs site

All of it is checked in CI. The twelve are Textarea, Label, Field, Checkbox, Radio Group, Switch, Slider, Select, Combobox, Toggle, Toggle Group and Number Field. With them, a developer can build a whole accessible form from Glowyx UI.

**Architecture:**
- **Components:** each one wraps Base UI 1.10's parts in one file under `packages/ui/src/components/ui/`, styled with milestone 1's tokens and conventions.
- **Field:** Field and Fieldset wrap Base UI's Field and Fieldset. A label, description or error inside a Field wires itself to whichever control sits there.
- **Shared pieces:**
  - `labelClasses` (from `label.tsx`) styles every label-like part.
  - `popupClasses` (from a new directive-free `lib/popup-styles.ts`) styles the Select and Combobox popups.
  - A style context in `toggle.tsx` lets Toggle Group set its toggles' variant and size.
- **One task ships one component.** Each component task adds the component, its registry item, its docs entry and examples, and its prebuilt-styles check. Then it passes the full gate, `npm run verify`.
- **Infrastructure:** milestone 1's is reused. Task 1 makes it pick up new components on its own where it can.

**Tech Stack:**
- Node 22+, npm workspaces, TypeScript 7.1, React 19.3 (peer `^18.2 || ^19`)
- `@base-ui/react` 1.10, Tailwind CSS 4.3, `class-variance-authority` 0.7, `cn` 0.5, `lucide-react`
- Vitest 5 + jsdom + Testing Library + axe-core, Biome 2.6
- Next.js 16.5, Playwright 1.66, shadcn CLI 4.24

Base UI documents each part in `node_modules/@base-ui/react/docs/react/components/<part>.md`. Read the part's file before wrapping it. The forms guide, `docs/react/handbook/forms.md` ("Naming form controls"), shows how each control takes a label.

**Spec:** `docs/superpowers/specs/2026-12-22-glowyx-ui-library-design.md`: §6 for the forms list, §7 for the decisions and §8 for milestone 2. The look is in `docs/superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md`. Milestone 1's plan, `docs/superpowers/plans/2026-12-22-glowyx-ui-foundation.md`, shows the pattern this plan repeats.

**Scope:** milestone 2 only. Out of scope:
- multiple selection with chips in Combobox. Base UI supports it, and a follow-up can add the chip parts.
- Base UI's Autocomplete, which keeps free text that matches no option. The spec's "searchable select / autocomplete" is the Combobox here: typing filters the options, and the value is always one of them.
- Base UI's OTP field and password field
- the docs' ⌘K search, which is milestone 6

## Global Constraints

Milestone 1's Global Constraints still hold:
- language
- runtime dependencies
- styling
- theming
- the four rules for every component (className last, ref, rest spread, `render`)
- `"use client"` in `src/components/**` and `src/hooks/**`, and none in `src/lib/**`
- package exports
- registry form and docs URLs
- WCAG 2.2 AA
- no copying

What changes or is added, with exact values:

- **Branch, not main:** work on branch `glowyx-ui-forms`.
  - Open a draft PR to `main` after Task 1's first push, so CI runs on every push. The owner merges.
  - Commits are authored as `chrisholloway5` only. Commit messages and the PR body carry **no `Co-Authored-By` and no AI attribution**.
  - Push at the end of every task.
- **Notation:** `Part<P, E>` below means `React.ForwardRefExoticComponent<P & React.RefAttributes<E>>`. Every Base UI wrapper merges `className` whether the caller passes a string or Base UI's state function, as `input.tsx` does.
- **`data-slot` on every part.** The prebuilt stylesheet's reset targets `[data-slot]`. The root is named `<component>` and the other parts `<component>-<part>`, for example `select-trigger`.
- **Focus rings are full strength:** `focus-visible:ring-[3px] focus-visible:ring-ring`, never with an opacity modifier. `scripts/a11y/focus-rings.test.ts` enforces it.
  - Controls drawn as a filled shape add `ring-offset-2 ring-offset-background`, as Button does. They are Toggle, Checkbox, Radio, Switch and the Slider thumb.
  - Field frames add `border-ring` instead, as Input does. They are Textarea, the Select trigger, and the Combobox and Number Field frames.
  - A frame around a focused inner input uses `focus-within:`.
- **Field frames** look like Input:
  - `h-10`; Textarea is `min-h-20`
  - `rounded-md`, `border border-input`, `bg-background`, `px-3`, `shadow-xs`
  - `text-base sm:text-sm`, `placeholder:text-muted-foreground`
- **States:**
  - disabled: `disabled:` or `data-disabled:` → `cursor-not-allowed opacity-50`
  - invalid: `aria-invalid:` or `data-invalid:` → `border-destructive` plus `ring-[3px] ring-destructive/25`
  - checked (Checkbox, Radio, Switch): `data-checked:` → `bg-primary`, `border-primary`, with marks in `primary-foreground`
  - pressed (Toggle): `data-pressed:` → `bg-accent text-accent-foreground border-accent-foreground`
  - a highlighted option in a list: `data-highlighted:bg-muted`, the hover colour Button's ghost and outline variants use
  - error text: `text-destructive text-sm`
- **Overlays sit at `z-50`.** This covers Dialog and the Select and Combobox popups, so page chrome with a z-index cannot cover them. Popups use `popupClasses` (Task 8) and a `sideOffset` of 4.
- **Built-in accessible names are props.** Any label a component writes for the user, such as "Clear selection", has a prop with that English default.
- **Motion:** state transitions take 150 ms and carry `motion-reduce:transition-none`.
- **Labels:** every label-like part uses `labelClasses` from `label.tsx`. Those parts are Label, FieldLabel, FieldsetLegend, SelectLabel and SliderLabel. `labelClasses` is not exported from the barrel.
- **Every component task (Tasks 2–11) ships the same way, in this order:**
  1. **Tests first,** in `<name>.test.tsx`: the task's own tests, plus these for every component.
     - "merges className last and forwards ref", on the part the task names
     - "puts data-slot on every part"
     - "server-renders without touching window": `renderToString` of the task's first example does not throw
     - "has no axe violations": `expectNoA11yViolations` over the states the task lists
     - for form controls, Review Focus 1 and 2: "submits its value under its name in a native form" and "is named and described inside a Field"
  2. **Watch them fail:** `npx vitest run packages/ui/src/components/ui/<name>.test.tsx` → FAIL (module not found).
  3. **Implement** the component. Export it and its prop types from `packages/ui/src/index.ts`.
  4. **The same command → PASS.** If Base UI behaves unlike a test's assumption, follow the part's Base UI doc and ledger a ruling. An initial highlight or a key binding are examples. Never weaken a Review Focus test's intent.
  5. **Ship it:**
     - `registry.json`: the item the task gives, placed in spec §6 order.
     - Docs: run `npx vitest run apps/docs` → FAIL "documents every registry item that is a component". Then add the `componentDocs` entry, in spec §6 order with category `forms`, and add its examples to `apps/docs/src/examples/` and `examples/index.ts` → PASS.
       - Props tables use `PropDocs<…OwnProps>` for own props. They use `satisfies Partial<PropDocs<…Props>>` for the Base UI props the task names, with an `inherits` link to the Base UI page, as Input does.
       - An example that passes a function to a client component starts with `"use client"`.
     - `scripts/package/check-dist.ts`: add the task's exported names to `api`.
     - `scripts/registry/fixture/src/main.tsx`: import and render the component. From Task 1 on, the registry check fails otherwise.
     - `biome.json`: add the task's controls to `noLabelWithoutControl`'s `inputComponents`.
     - `packages/ui/e2e/fixture/main.tsx` and `prebuilt-styles.spec.ts`: the check the task names, run under both host conditions.
  6. **Gate:** `npm run verify` → exit 0.
  7. **Commit** as the task says, then push.
- **UI process:** the component and docs-page conventions are in `.superpowers/sdd/2026-12-22-glowyx-ui-forms/ui-checklist.md`. That file is local and git-ignored, as the ui-consistency skills require. Task 13 runs `ui-consistency:verifying` against it.

## Review Focus

These are failure modes the spec implies that a component's own behaviour tests do not reach. The first is the most likely to bite. Each has its test in the task named.

1. **A plain `<form>`, or a Next.js Server Action, reads the controls through `FormData`.** Each control must submit its value under its `name`, through Base UI's hidden inputs.
   - Pinned in Tasks 3–9 and 11: "submits its value under its name in a native form".
2. **A control sits inside `Field`.** Whatever the control, FieldLabel must name it, and FieldDescription and FieldError must describe it. The controls take their label in different ways:
   - Textarea, Combobox and Number Field: FieldLabel
   - Checkbox and Switch: an enclosing FieldLabel
   - RadioGroup: Fieldset's legend
   - Slider: SliderLabel
   - Select: SelectLabel

   Pinned in Tasks 3–9 and 11: "is named and described inside a Field".
3. **A React 18.2 app,** which the peer range promises. Nothing runs the components on React 18 today, and milestone 1's final review found a bug that only React 18 showed.
   - Pinned in Task 12: a CI job runs the ui tests on React 18.3.
4. **A popup inside a Dialog, on a page with a sticky header.** The list must appear above both. Escape must close the list without closing the dialog.
   - Pinned in Task 1: "an open dialog covers the sticky site header".
   - Pinned in Task 8: "Escape inside a Dialog closes the list but not the dialog".
5. **The no-Tailwind route.** `glowyx-ui/styles.css` must draw the new native elements correctly, both with no host reset and under one. These are textareas, fieldsets, and the buttons and inner inputs inside frames.
   - Pinned in each task's prebuilt-styles check.

**Settled here from milestone 1's deferred list:**
- the React 18 leg (Task 12)
- the wiki's claim that Input has sizes (Task 13)
- English-only built-in labels, for new components (Global Constraints)

The other deferred items stay deferred; PR #2 lists them.

---

## File Structure

```
packages/ui/src/
├─ components/ui/
│  ├─ label.tsx          Label; labelClasses (shared, not in the barrel)
│  ├─ field.tsx          Field, FieldLabel, FieldDescription, FieldError, FieldItem, Fieldset, FieldsetLegend
│  ├─ textarea.tsx       Textarea (Base UI's Input rendered as a <textarea>)
│  ├─ checkbox.tsx       Checkbox, CheckboxGroup
│  ├─ radio-group.tsx    RadioGroup, RadioGroupItem
│  ├─ switch.tsx         Switch
│  ├─ slider.tsx         Slider, SliderLabel, SliderValue
│  ├─ select.tsx         Select, SelectLabel, SelectTrigger, SelectValue, SelectContent, SelectItem,
│  │                     SelectGroup, SelectGroupLabel, SelectSeparator
│  ├─ combobox.tsx       Combobox, ComboboxInput, ComboboxContent, ComboboxList, ComboboxItem,
│  │                     ComboboxEmpty, ComboboxGroup, ComboboxGroupLabel, ComboboxSeparator
│  ├─ toggle.tsx         Toggle; toggleVariants and ToggleStyleContext (not in the barrel)
│  ├─ toggle-group.tsx   ToggleGroup
│  └─ number-field.tsx   NumberField          (each with its .test.tsx)
├─ lib/popup-styles.ts   popupClasses (directive-free; registry item "popup-styles", type registry:lib)
├─ styles/build.css      textarea joins the prebuilt form-control rule
└─ index.ts              every export above, except the three marked "not in the barrel"
apps/docs/src/examples/<slug>-<name>.tsx, examples/index.ts, content/components.ts
apps/docs/e2e/smoke.spec.ts                        slugs and names from componentDocs
packages/ui/e2e/fixture/main.tsx, prebuilt-styles.spec.ts
scripts/registry/fixture/src/main.tsx, scripts/registry/check.ts, scripts/package/check-dist.ts
registry.json, biome.json, package.json, CONTRIBUTING.md, .github/workflows/ci.yml
```

---

### Task 1: Groundwork for twelve more components

**Files:**
- Modify: `package.json` (script `verify`), `CONTRIBUTING.md`
- Modify: `apps/docs/e2e/smoke.spec.ts`
- Modify: `scripts/registry/check.ts`
- Modify: `packages/ui/src/styles/tokens.test.ts`
- Modify: `packages/ui/src/components/ui/dialog.tsx`
- Modify: `docs/superpowers/specs/2026-12-22-glowyx-ui-visual-direction.md`

**Interfaces:**
- Produces `npm run verify`, every later task's gate:
  `npm run lint && npm run typecheck && npm test && npm run build && npm run registry:check && npm run docs:build && npm run test:e2e`.
- Produces docs smoke tests that take their slugs and sidebar names from `componentDocs`. A new entry is smoke-tested with no edit to the spec file.
- Produces a registry check that fails with `src/main.tsx does not import @/ui/<name>`, or `@/hooks/<name>`, for any installed file the fixture's `main.tsx` leaves out.
- Produces these additions to `tokens.test.ts`:
  - text pairs at 4.5:1:
    - `destructive` on `background`, `card` and `popover`, for FieldError
    - `muted-foreground` on `popover`, for group labels and empty lists
    - `popover-foreground` on `muted`, for a highlighted option
  - 3:1 marks: `primary`, for checked fills and the slider, and `accent-foreground`, for a pressed toggle's border
  - the comment over `nonTextPairs` also names a switch's off track. Its thumb is `background` on `input`, and contrast is symmetric, so the existing `input` against `background` row already holds it at 3:1.

- [ ] **Step 1: Write the failing tests**
```ts
// apps/docs/e2e/smoke.spec.ts
import { componentDocs } from "../src/content/components";
const componentSlugs = componentDocs.map((doc) => doc.slug); // replaces the hard-coded list
// "the sidebar lists every component page and marks the current one" loops over componentDocs' titles.

test("an open dialog covers the sticky site header", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  await page.getByRole("button", { name: "Edit profile" }).first().click();
  await expect(page.getByRole("dialog", { name: "Edit profile" })).toBeVisible();
  const covered = await page.evaluate(() => {
    const box = document.querySelector("header")?.getBoundingClientRect();
    if (!box) return false;
    return !document.elementFromPoint(box.left + 8, box.top + 8)?.closest("header");
  });
  expect(covered).toBe(true);
});
```
```ts
// packages/ui/src/styles/tokens.test.ts
const pairs = [
  // …the existing twelve, then:
  ["destructive", "background"],
  ["destructive", "card"],
  ["destructive", "popover"],
  ["muted-foreground", "popover"],
  ["popover-foreground", "muted"],
] as const;
const nonTextPairs = ["ring", "destructive", "input", "primary", "accent-foreground"].flatMap(/* as now */);
```
- [ ] **Step 2:** Run `npm run build && npm run docs:build && npx playwright test --project docs`.
  - Expected: FAIL in "an open dialog covers the sticky site header" only. The header's `sticky z-20` paints over the dialog's backdrop.
  - The new token rows pass at once, because the tokens already meet them. Prove they can fail: in `tokens.css`, set light `--destructive` to `oklch(0.62 0.21 27)`, about 3.9:1 on the light surfaces, and run `npx vitest run packages/ui/src/styles`.
  - Expected: FAIL in exactly four rows: the three new `destructive on …` rows and `destructive-foreground on destructive`. The 3:1 marks still pass. Then restore the value.
- [ ] **Step 3:** Add `z-50` to Dialog's backdrop and viewport, then rerun Step 2's Playwright command. Expected: PASS.
- [ ] **Step 4:** In `check.ts`, after the shadcn installs, list `src/ui/*.tsx` and `src/hooks/*.ts`. Require `from "@/ui/<stem>"` or `from "@/hooks/<stem>"` in `src/main.tsx`.
  - Prove it can fail: remove the `@/ui/input` import from the fixture's `main.tsx`, then run `npm run registry:check`. Expected: FAIL with `src/main.tsx does not import @/ui/input`.
  - Restore the import and run it again. Expected: `registry check passed (10 items)`.
- [ ] **Step 5:** Add the `verify` script, then make these documentation edits.
  - In `CONTRIBUTING.md`:
    - In "Development setup", drop the "once the foundation lands" note.
    - Replace `npm run dev` with `npm run docs:dev`.
    - Add `npm run verify  # everything CI runs`.
    - Correct the effects path to `packages/ui/src/components/effects/`.
    - Mark the changeset step "(from milestone 7; skip it until then)".
  - In the visual-direction doc:
    - The Focus line becomes the full-strength rule from Global Constraints, including Button's offset.
    - The `input` row becomes `oklch(0.65 0.015 265)` in light and `oklch(0.52 0.015 265)` in dark.
    - A short "Form controls" section records the states from Global Constraints.
- [ ] **Step 6:** Run `npm run verify`. Expected: exit 0.
- [ ] **Step 7: Commit**, pushing after each:
  - `Keep dialogs above sticky page chrome`
  - `Run the docs smoke tests for every documented component`
  - `Fail the registry check when the fixture skips an installed item`
  - `Pin the contrast of form-control states`
  - `Add a verify script and fix the contributing setup steps`
  - `Record full-strength focus rings and form-control states in the visual direction`

  Then open the draft PR:
  ```bash
  gh pr create --draft --base main --head glowyx-ui-forms --title "Forms and inputs (milestone 2)"
  ```
  The body is a summary plus a checklist of the twelve components, with no AI attribution.

---

### Task 2: Label and Field

**Files:**
- Create: `packages/ui/src/components/ui/label.tsx`, `label.test.tsx`, `field.tsx`, `field.test.tsx`
- Create: `apps/docs/src/examples/label-basic.tsx`, `field-basic.tsx`, `field-error.tsx`, `field-fieldset.tsx`
- Modify: `apps/docs/src/examples/input-basic.tsx`, `input-invalid.tsx`, and the Input entry in `components.ts`
- Modify: the shipping files from the Global Constraints, and `scripts/registry/check.ts`

**Interfaces:**
- Consumes: `useRender` and `mergeProps` from Base UI. `Field as BaseField` from `"@base-ui/react/field"`. `Fieldset as BaseFieldset` from `"@base-ui/react/fieldset"`.
- Produces:
```ts
// label.tsx
export const labelClasses: string;
//   inline-flex items-center gap-2 font-medium text-sm leading-snug text-foreground select-none;
//   opacity-50 and cursor-not-allowed when it holds a disabled control (has-disabled:, has-data-disabled:)
export type LabelProps = Omit<useRender.ComponentProps<"label">, "ref">;
export const Label: Part<LabelProps, HTMLElement>;                  // <label data-slot="label">

// field.tsx
export type FieldProps = BaseField.Root.Props;
export const Field: Part<FieldProps, HTMLDivElement>;               // "field": flex flex-col gap-1.5
export type FieldLabelProps = BaseField.Label.Props;
export const FieldLabel: Part<FieldLabelProps, HTMLLabelElement>;   // "field-label": labelClasses + data-disabled:opacity-50
export type FieldDescriptionProps = BaseField.Description.Props;
export const FieldDescription: Part<FieldDescriptionProps, HTMLParagraphElement>; // "field-description": text-muted-foreground text-sm
export type FieldErrorProps = BaseField.Error.Props;
export const FieldError: Part<FieldErrorProps, HTMLDivElement>;     // "field-error": text-destructive text-sm
export type FieldItemProps = BaseField.Item.Props;
export const FieldItem: Part<FieldItemProps, HTMLDivElement>;       // "field-item": flex flex-col gap-1
export type FieldsetProps = BaseFieldset.Root.Props;
export const Fieldset: Part<FieldsetProps, HTMLFieldSetElement>;    // "fieldset": flex min-w-0 flex-col gap-3
export type FieldsetLegendProps = BaseFieldset.Legend.Props;
export const FieldsetLegend: Part<FieldsetLegendProps, HTMLDivElement>; // "fieldset-legend": labelClasses
```
- **FieldItem** holds one checkbox or radio option. The option uses Base UI's enclosing pattern: `<FieldLabel><Checkbox /> Daily</FieldLabel>`, then an optional FieldDescription. That description is indented to line up under the label's text: `[&>[data-slot=field-description]]:pl-6`, which is a 16px control plus an 8px gap.
- **`min-w-0` on Fieldset** cancels the browser's `min-inline-size: min-content`.

- [ ] **Step 1: Write the failing tests**
```tsx
// label.test.tsx
it("names the control it points at or holds", () => {
  render(
    <>
      <Label htmlFor="name">Name</Label>
      <input id="name" />
      <Label>
        <input type="checkbox" /> Subscribe
      </Label>
    </>,
  );
  expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Subscribe" })).toBeInTheDocument();
});
it("renders as another element through the render prop", () => {
  /* render={<span />}: a span with data-slot="label" */
});
// Shared tests: className and ref on the label element; data-slot; SSR; axe.

// field.test.tsx
it("names its control with FieldLabel and describes it with FieldDescription", () => {
  render(
    <Field>
      <FieldLabel>Email</FieldLabel>
      <Input type="email" />
      <FieldDescription>We send receipts here.</FieldDescription>
    </Field>,
  );
  expect(screen.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
    "We send receipts here.",
  );
});
it("shows FieldError and marks the control invalid when the field is invalid", () => {
  render(
    <Field invalid>
      <FieldLabel>Email</FieldLabel>
      <Input />
      <FieldError>Enter an email address.</FieldError>
    </Field>,
  );
  const input = screen.getByRole("textbox", { name: "Email" });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription(expect.stringContaining("Enter an email address."));
});
it("shows a constraint's FieldError once the control loses focus", async () => {
  render(
    <Field validationMode="onBlur">
      <FieldLabel>Name</FieldLabel>
      <Input required />
      <FieldError match="valueMissing">Enter your name.</FieldError>
    </Field>,
  );
  expect(screen.queryByText("Enter your name.")).toBeNull();
  await userEvent.click(screen.getByRole("textbox", { name: "Name" }));
  await userEvent.tab();
  expect(await screen.findByText("Enter your name.")).toBeVisible();
});
it("disables its control and marks its label when disabled", () => {
  render(
    <Field disabled>
      <FieldLabel>Name</FieldLabel>
      <Input />
    </Field>,
  );
  expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
  expect(screen.getByText("Name")).toHaveAttribute("data-disabled");
});
it("names a Fieldset by its FieldsetLegend", () => {
  render(
    <Fieldset>
      <FieldsetLegend>Shipping address</FieldsetLegend>
      <Input aria-label="Street" />
    </Fieldset>,
  );
  expect(screen.getByRole("group", { name: "Shipping address" })).toBeInTheDocument();
});
// Shared tests:
// - className and ref on Field and Fieldset
// - data-slot on all seven parts
// - SSR
// - axe over a valid field, an invalid field with its error, a disabled field and a fieldset
```
- [ ] **Steps 2–4:** follow the recipe. Each file gets its own Vitest run.
- [ ] **Step 5: Ship.**
  - **Registry:**
    - `label`: title "Label", description "A form label that dims when its control is disabled.", file `components/ui/label.tsx`
    - `field`: title "Field", description "Wires a control to its label, description and error message, and groups controls in a fieldset.", file `components/ui/field.tsx`. Its registryDependencies come out as `label`.
  - **Docs, Label page:**
    - Example: `label-basic`, a Label beside an Input through `htmlFor`.
    - Props: `render` and `className`, with an `inherits` note for the label element (extend `renderNote` to take `"label"`).
    - Accessibility: "Use Label outside a Field. Inside a Field, use FieldLabel: it finds its control by itself."
  - **Docs, Field page:**
    - Examples:
      - `field-basic`: email with a description
      - `field-error`: `invalid` with a FieldError
      - `field-fieldset`: a "Shipping address" fieldset with street and city
    - Props:
      - Field: `invalid`, `disabled`, `name`, `validationMode`
      - FieldError: `match`
      - both inherit from Base UI Field
    - Accessibility: "FieldLabel names the control. FieldDescription and FieldError are read after its name. FieldError shows when the field is invalid: set invalid from your own checks, or let a constraint such as required decide."
  - **Input page.** Field is now the shared piece for labelled fields, so the page uses it:
    - rewrite `input-basic` with Field and FieldLabel
    - rewrite `input-invalid` with `<Field invalid>` and FieldError
    - Input's usage snippet uses Field
    - Input's accessibility note points to Field instead of hand-wired `aria-describedby`
  - **check-dist:** `Label`, `LabelProps`, `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldItem`, `Fieldset`, `FieldsetLegend`, `FieldProps`, `FieldErrorProps`.
  - **check.ts:** `src/ui/field.tsx` imports `@/ui/label`.
  - **biome.json:** `labelComponents: ["Label"]`.
  - **Prebuilt checks:**
    - "a fieldset draws no browser frame and fits its container": border `0px`, padding `0px`, margin `0px 0px`, width ≤ 300
    - "a label around a disabled control is dimmed": opacity `0.5`. Add `opacity` to the spec's `style()` helper.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**:
  - `Add Label`
  - `Add Field and Fieldset`
  - `Document Label and Field, and build the Input examples on Field`
  - `Check fieldsets and labels in the prebuilt styles`

  Then push.

---

### Task 3: Textarea

**Files:** create `packages/ui/src/components/ui/textarea.tsx`, `textarea.test.tsx`, and `apps/docs/src/examples/textarea-basic.tsx`, `textarea-auto-grow.tsx`. Modify `packages/ui/src/styles/build.css` and the shipping files.

**Interfaces:**
- Consumes: `Input as BaseInput` from `"@base-ui/react/input"`. Tests use Label and the Field parts from Task 2.
- Produces:
```ts
export interface TextareaOwnProps {
  /** Grows with its content instead of scrolling, where the browser supports CSS field-sizing. Default `false`. */
  autoGrow?: boolean;
}
export type TextareaProps = Omit<BaseInput.Props, "type"> &
  Pick<React.ComponentProps<"textarea">, "rows" | "cols" | "wrap"> &
  TextareaOwnProps;
export const Textarea: Part<TextareaProps, HTMLTextAreaElement>; // data-slot "textarea"
```
- **Rendering:** `BaseInput` with `render={<textarea />}`, so it works inside Field as Input does. A caller's `render` replaces the textarea.
- **Classes:** the field-frame classes plus `min-h-20 py-2 resize-y`. `autoGrow` adds `field-sizing-content` and `data-auto-grow`.
- **`build.css`:** `textarea[data-slot]` joins the `:where(button[data-slot], input[data-slot])` rule.

- [ ] **Step 1: Write the failing tests**
```tsx
it("is a multi-line text field named by its label", () => {
  render(
    <>
      <Label htmlFor="bio">Bio</Label>
      <Textarea id="bio" rows={4} />
    </>,
  );
  const box = screen.getByRole("textbox", { name: "Bio" });
  expect(box).toBeInstanceOf(HTMLTextAreaElement);
  expect(box).toHaveAttribute("rows", "4");
});
it("accepts typing, new lines included, and calls onValueChange", async () => {
  const onValueChange = vi.fn();
  render(<Textarea aria-label="Bio" onValueChange={onValueChange} />);
  await userEvent.type(screen.getByLabelText("Bio"), "Hi{Enter}there");
  expect(onValueChange).toHaveBeenLastCalledWith("Hi\nthere", expect.anything());
});
it("grows with its content only when autoGrow is set", () => {
  render(
    <>
      <Textarea aria-label="A" autoGrow />
      <Textarea aria-label="B" />
    </>,
  );
  expect(screen.getByLabelText("A")).toHaveAttribute("data-auto-grow");
  expect(screen.getByLabelText("A").className).toContain("field-sizing-content");
  expect(screen.getByLabelText("B").className).not.toContain("field-sizing-content");
});
it("submits its value under its name in a native form", () => {
  /* name="bio" defaultValue="Hello" → FormData.get("bio") === "Hello" */
});
it("is named and described inside a Field", () => {
  render(
    <Field>
      <FieldLabel>Bio</FieldLabel>
      <Textarea />
      <FieldDescription>Two or three sentences.</FieldDescription>
    </Field>,
  );
  expect(screen.getByRole("textbox", { name: "Bio" })).toHaveAccessibleDescription(
    "Two or three sentences.",
  );
});
// Shared tests: className (beats border-input) and ref on the textarea; data-slot; SSR;
// axe over normal, disabled and invalid.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:** `textarea`, title "Textarea", description "A multi-line text field that can grow with its content."
  - **Docs examples:**
    - `textarea-basic`: "Message" in a Field, with a description
    - `textarea-auto-grow`: with `max-h-60`
  - **Docs props:** `PropDocs<TextareaOwnProps>`, plus `rows`, `onValueChange` and `aria-invalid`, inheriting from Base UI Input.
  - **Accessibility:** "Label it like Input. autoGrow uses CSS field-sizing; in browsers without it, the field keeps its height and scrolls. Give it a max height so it cannot push the page down without limit."
  - **Motion:** as Input.
  - **check-dist:** `Textarea`, `TextareaProps`, `TextareaOwnProps`.
  - **biome:** `Textarea`.
  - **Prebuilt check:** "the textarea fills its container, uses the page's font and draws its own border": width 300, Georgia, border `1px`.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add Textarea`, `Document Textarea`, `Draw textareas in the prebuilt styles`. Then push.

---

### Task 4: Checkbox

**Files:** create `packages/ui/src/components/ui/checkbox.tsx`, `checkbox.test.tsx`, and `apps/docs/src/examples/checkbox-basic.tsx`, `checkbox-group.tsx`, `checkbox-description.tsx`. Modify the shipping files.

**Interfaces:**
- Consumes:
  - `Checkbox as BaseCheckbox` from `"@base-ui/react/checkbox"`
  - `CheckboxGroup as BaseCheckboxGroup` from `"@base-ui/react/checkbox-group"`
  - `CheckIcon` and `MinusIcon` from `lucide-react`
  - in tests: Label, plus the Field, FieldLabel, FieldDescription, FieldItem, Fieldset and FieldsetLegend parts
- Produces:
```ts
export type CheckboxProps = BaseCheckbox.Root.Props;
export const Checkbox: Part<CheckboxProps, HTMLElement>;
//   Root "checkbox" > Indicator "checkbox-indicator" holding CheckIcon, or MinusIcon while indeterminate
export type CheckboxGroupProps = BaseCheckboxGroup.Props;
export const CheckboxGroup: Part<CheckboxGroupProps, HTMLDivElement>; // "checkbox-group": flex flex-col gap-3
```
- **Look:**
  - `size-4`, `border border-input bg-background shadow-xs`
  - radius `calc(var(--radius) / 3)`: 5.33px at the default 1rem, square at 0
  - checked and indeterminate states as Global Constraints
  - icons `size-3.5`
  - focus with the offset

- [ ] **Step 1: Write the failing tests**
```tsx
it("checks and unchecks with a click and with Space", async () => {
  render(<Checkbox aria-label="Subscribe" />);
  const box = screen.getByRole("checkbox", { name: "Subscribe" });
  await userEvent.click(box);
  expect(box).toBeChecked();
  await userEvent.keyboard(" ");
  expect(box).not.toBeChecked();
});
it("toggles from an enclosing Label", async () => {
  render(
    <Label>
      <Checkbox /> Email me
    </Label>,
  );
  await userEvent.click(screen.getByText("Email me"));
  expect(screen.getByRole("checkbox", { name: "Email me" })).toBeChecked();
});
it("is controlled through checked and onCheckedChange", async () => {
  /* checked={false}; a click calls onCheckedChange(true, details), and the box stays unchecked */
});
it("reports mixed and shows a dash when indeterminate", () => {
  /* aria-checked="mixed"; the indicator holds the minus icon */
});
it("checks every option from a parent checkbox, which is mixed while only some are", async () => {
  render(
    <CheckboxGroup aria-label="Toppings" allValues={["ham", "kale"]} defaultValue={["ham"]}>
      <Label>
        <Checkbox parent /> All toppings
      </Label>
      <Label>
        <Checkbox value="ham" /> Ham
      </Label>
      <Label>
        <Checkbox value="kale" /> Kale
      </Label>
    </CheckboxGroup>,
  );
  const all = screen.getByRole("checkbox", { name: "All toppings" });
  expect(all).toHaveAttribute("aria-checked", "mixed");
  await userEvent.click(all);
  expect(screen.getByRole("checkbox", { name: "Kale" })).toBeChecked();
});
it("submits its value under its name in a native form", () => {
  /* name="terms" defaultChecked → "on" */
});
it("is named and described inside a Field", () => {
  render(
    <Field>
      <FieldLabel>
        <Checkbox /> Accept the terms
      </FieldLabel>
      <FieldDescription>You can leave at any time.</FieldDescription>
    </Field>,
  );
  expect(screen.getByRole("checkbox", { name: "Accept the terms" })).toHaveAccessibleDescription(
    "You can leave at any time.",
  );
});
// Shared tests:
// - className (beats border-input) and ref on the root
// - data-slot on all three parts
// - SSR
// - axe over unchecked, checked, indeterminate, disabled, and a group in a Fieldset of FieldItems
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:** `checkbox`, title "Checkbox", description "A checkbox with an indeterminate state, and a group a parent checkbox can check all at once."
  - **Docs examples:**
    - `checkbox-basic`: a Label around "Email me about new components"
    - `checkbox-group`: `<Fieldset render={<CheckboxGroup allValues=… />}>` with a parent "All notifications" and three options in FieldItems
    - `checkbox-description`: in a Field, with a description
  - **Docs props:**
    - Checkbox: `checked`, `defaultChecked`, `onCheckedChange`, `indeterminate`, `parent`, `name`, `value`
    - CheckboxGroup: `value`, `defaultValue`, `onValueChange`, `allValues`
  - **Keyboard:** Space, "Checks or unchecks the box."
  - **Accessibility:** "Name it with an enclosing Label or FieldLabel. Indeterminate is read as mixed. Put a group in a Fieldset with a FieldsetLegend so the group has a name."
  - **Motion:** "Colours change over 150 ms; at once with reduced motion."
  - **check-dist:** `Checkbox`, `CheckboxProps`, `CheckboxGroup`, `CheckboxGroupProps`.
  - **biome:** `Checkbox`.
  - **Prebuilt check:** "a checkbox is a 16px box with its own border": 16 × 16, border `1px`.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add Checkbox and CheckboxGroup`, `Document Checkbox`, `Check checkboxes in the prebuilt styles`. Then push.

---

### Task 5: Radio Group

**Files:** create `packages/ui/src/components/ui/radio-group.tsx`, `radio-group.test.tsx`, and `apps/docs/src/examples/radio-group-basic.tsx`, `radio-group-description.tsx`. Modify the shipping files.

**Interfaces:**
- Consumes: `RadioGroup as BaseRadioGroup` from `"@base-ui/react/radio-group"` and `Radio as BaseRadio` from `"@base-ui/react/radio"`. Tests use the Field parts.
- Produces:
```ts
export type RadioGroupProps = BaseRadioGroup.Props;
export const RadioGroup: Part<RadioGroupProps, HTMLDivElement>;       // "radio-group": flex flex-col gap-3
export type RadioGroupItemProps = BaseRadio.Root.Props;
export const RadioGroupItem: Part<RadioGroupItemProps, HTMLElement>;
//   Root "radio-group-item" > Indicator "radio-group-indicator", a size-2 dot in primary-foreground
```
- **Look:** `size-4 rounded-full`, since a radio stays round at any radius. Border and fill follow Global Constraints. Focus with the offset.

- [ ] **Step 1: Write the failing tests**
```tsx
it("checks one option at a time", async () => {
  /* click B: B is checked and A is not */
});
it("moves to and checks the next option with the arrow keys", async () => {
  /* defaultValue "a"; focus A; ArrowDown → B is focused and checked */
});
it("is controlled through value and onValueChange", async () => {
  /* value="a": clicking B calls onValueChange with "b", and A stays checked */
});
it("submits its value under its name in a native form", () => {
  /* name="plan" defaultValue="pro" → "pro" */
});
it("is named and described inside a Field", () => {
  render(
    <Field>
      <Fieldset render={<RadioGroup defaultValue="ssd" />}>
        <FieldsetLegend>Storage</FieldsetLegend>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="ssd" /> SSD
          </FieldLabel>
          <FieldDescription>Faster</FieldDescription>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="hdd" /> HDD
          </FieldLabel>
        </FieldItem>
      </Fieldset>
    </Field>,
  );
  expect(screen.getByRole("radiogroup", { name: "Storage" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "SSD" })).toHaveAccessibleDescription("Faster");
});
// Shared tests: className and ref on RadioGroup and RadioGroupItem; data-slot; SSR;
// axe over checked, a disabled option and invalid.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:** `radio-group`, title "Radio Group", description "A set of options where only one can be chosen."
  - **Docs examples:**
    - `radio-group-basic`: Starter, Pro and Team plans in a Fieldset
    - `radio-group-description`: each option has a description
  - **Docs props:**
    - RadioGroup: `value`, `defaultValue`, `onValueChange`, `name`, `disabled`
    - RadioGroupItem: `value`, `disabled`
  - **Keyboard:**
    - Tab: "Moves into the group, to the checked option."
    - Arrow keys: "Move to the next or previous option and check it."
    - Space: "Checks the focused option."
  - **Accessibility:** "Name the group with a Fieldset's FieldsetLegend, and each option with an enclosing FieldLabel or Label."
  - **check-dist:** `RadioGroup`, `RadioGroupProps`, `RadioGroupItem`, `RadioGroupItemProps`.
  - **biome:** `RadioGroupItem`.
  - **Prebuilt check:** "a radio is a 16px circle with its own border": 16 × 16, border `1px`.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add RadioGroup`, `Document Radio Group`, `Check radios in the prebuilt styles`. Then push.

---

### Task 6: Switch

**Files:** create `packages/ui/src/components/ui/switch.tsx`, `switch.test.tsx`, and `apps/docs/src/examples/switch-basic.tsx`, `switch-description.tsx`. Modify the shipping files.

**Interfaces:**
- Consumes: `Switch as BaseSwitch` from `"@base-ui/react/switch"`. Tests use Label and the Field parts.
- Produces:
```ts
export type SwitchProps = BaseSwitch.Root.Props;
export const Switch: Part<SwitchProps, HTMLElement>; // Root "switch" > Thumb "switch-thumb"
```
- **Track:**
  - `h-6 w-10 p-0.5`, shaped like Button: `rounded-[calc(var(--radius)*4)]`, a pill at the default radius and square at 0
  - `bg-input` when off and `bg-primary` when on
- **Thumb:**
  - `size-5`, with the same radius
  - `bg-background` when off and `bg-primary-foreground` when on
  - `translate-x-4` when on, with `transition-transform duration-150 motion-reduce:transition-none`
- **Focus** with the offset.

- [ ] **Step 1: Write the failing tests**
```tsx
it("turns on and off with a click and with Space", async () => {
  /* role switch; aria-checked flips */
});
it("is controlled through checked and onCheckedChange", async () => {
  /* checked={false}: a click calls onCheckedChange with true, and the switch stays off */
});
it("toggles from an enclosing Label", async () => {
  /* <Label><Switch /> Wi-Fi</Label>: clicking "Wi-Fi" turns on the switch named "Wi-Fi" */
});
it("submits its value under its name in a native form", () => {
  /* name="wifi" defaultChecked → "on" */
});
it("is named and described inside a Field", () => {
  /* <Field><FieldLabel><Switch /> Wi-Fi</FieldLabel>
     <FieldDescription>Joins known networks automatically.</FieldDescription></Field>
     → the switch "Wi-Fi" has that description */
});
// Shared tests: className (beats h-6) and ref on the root; data-slot; SSR; axe over off, on and disabled.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:** `switch`, title "Switch", description "An on/off control for settings that take effect at once."
  - **Docs examples:**
    - `switch-basic`: a Label around "Airplane mode"
    - `switch-description`: in a Field, with a description
  - **Docs props:** `checked`, `defaultChecked`, `onCheckedChange`, `name`, `disabled`.
  - **Keyboard:** Space, "Turns it on or off."
  - **Accessibility:** "A switch changes a setting at once. For a choice saved with a form's submit button, use a Checkbox."
  - **Motion:** "The thumb slides over 150 ms; with reduced motion it jumps."
  - **check-dist:** `Switch`, `SwitchProps`.
  - **biome:** `Switch`.
  - **Prebuilt check:** "a switch keeps its 40 by 24 track": width 40, height 24.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add Switch`, `Document Switch`, `Check switches in the prebuilt styles`. Then push.

---

### Task 7: Slider

**Files:** create `packages/ui/src/components/ui/slider.tsx`, `slider.test.tsx`, and `apps/docs/src/examples/slider-basic.tsx`, `slider-range.tsx`. Modify the shipping files.

**Interfaces:**
- Consumes: `Slider as BaseSlider` from `"@base-ui/react/slider"` and `labelClasses` from Task 2. Tests use the Field parts.
- Produces:
```ts
export interface SliderOwnProps {
  /** An accessible name for each thumb, in order. Needed for range sliders, and when there is no SliderLabel. */
  thumbLabels?: string[];
}
export type SliderProps = BaseSlider.Root.Props & SliderOwnProps;
export const Slider: Part<SliderProps, HTMLDivElement>;
//   Root "slider"
//   > a "slider-header" div holding the children, rendered only when there are children
//   > Control "slider-control" > Track "slider-track" > Indicator "slider-range"
//     + one Thumb "slider-thumb" per value
//   One thumb per entry of `value ?? defaultValue` when that is an array, else one.
//   thumbAlignment defaults to "edge".
export type SliderLabelProps = BaseSlider.Label.Props;
export const SliderLabel: Part<SliderLabelProps, HTMLDivElement>;   // "slider-label": labelClasses
export type SliderValueProps = BaseSlider.Value.Props;
export const SliderValue: Part<SliderValueProps, HTMLOutputElement>; // "slider-value": text-muted-foreground text-sm tabular-nums
```
- **Header:** `flex items-center justify-between gap-3`, with SliderLabel on the left and SliderValue on the right.
- **Control:** `py-2`, for touch.
- **Track:** `h-1.5 w-full rounded-full bg-input`. The range is `bg-primary`.
- **Thumb:**
  - `size-5 rounded-full border-2 border-primary bg-background shadow-xs`
  - The focus ring uses `has-[:focus-visible]:`, because the thumb's inner range input takes focus. It carries the offset.
- **Vertical:** the control is `h-40`, and the track `w-1.5 h-full`, through `data-[orientation=vertical]:`.

- [ ] **Step 1: Write the failing tests**
```tsx
it("steps with the arrow keys and jumps with Page Up and End", async () => {
  render(<Slider defaultValue={50} thumbLabels={["Volume"]} />);
  const thumb = screen.getByRole("slider", { name: "Volume" });
  thumb.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(thumb).toHaveProperty("value", "51");
  await userEvent.keyboard("{PageUp}");
  expect(thumb).toHaveProperty("value", "61");
  await userEvent.keyboard("{End}");
  expect(thumb).toHaveProperty("value", "100");
});
it("is named by SliderLabel and shows its value in SliderValue", () => {
  render(
    <Slider defaultValue={30}>
      <SliderLabel>Zoom</SliderLabel>
      <SliderValue />
    </Slider>,
  );
  expect(screen.getByRole("slider", { name: "Zoom" })).toBeInTheDocument();
  expect(screen.getByText("30")).toHaveAttribute("data-slot", "slider-value");
});
it("renders one named thumb per value for a range", () => {
  render(<Slider defaultValue={[20, 80]} thumbLabels={["Minimum price", "Maximum price"]} />);
  expect(screen.getAllByRole("slider").map((thumb) => thumb.getAttribute("aria-label"))).toEqual([
    "Minimum price",
    "Maximum price",
  ]);
});
it("is controlled through value and onValueChange", async () => {
  /* value={50}: ArrowRight calls onValueChange with 51, and the thumb stays at 50 */
});
it("lays out vertically when orientation is vertical", () => {
  /* root data-orientation="vertical"; the thumb's input has aria-orientation="vertical" */
});
it("submits its value under its name in a native form", () => {
  /* name="volume" defaultValue={40} → "40" */
});
it("is named and described inside a Field", () => {
  render(
    <Field>
      <Slider defaultValue={50}>
        <SliderLabel>Zoom</SliderLabel>
      </Slider>
      <FieldDescription>Sizes the whole interface.</FieldDescription>
    </Field>,
  );
  expect(screen.getByRole("slider", { name: "Zoom" })).toHaveAccessibleDescription(
    "Sizes the whole interface.",
  );
});
// Shared tests: className and ref on the root; data-slot on every part; SSR;
// axe over a labelled single, a range with thumbLabels, and disabled.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:** `slider`, title "Slider", description "Pick a value or a range by dragging or with the arrow keys."
  - **Docs examples:**
    - `slider-basic`: "Volume", with SliderLabel and SliderValue
    - `slider-range`: a price range with `thumbLabels` and a USD `format`
  - **Docs props:** `PropDocs<SliderOwnProps>`, plus `value`, `defaultValue`, `onValueChange`, `min`, `max`, `step`, `largeStep`, `format`, `orientation` and `name`.
  - **Keyboard:**
    - Arrow keys: "Change the value by one step."
    - Page Up or Page Down: "Change it by largeStep, 10 by default."
    - Home or End: "Jump to the minimum or maximum."
  - **Accessibility:** "Name it with SliderLabel. Without a visible label, and for every thumb of a range, pass thumbLabels."
  - **check-dist:** `Slider`, `SliderProps`, `SliderOwnProps`, `SliderLabel`, `SliderValue`.
  - **Prebuilt check:** "a slider's thumb is a 20px circle on a 6px track": thumb 20 × 20, track height 6.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add Slider`, `Document Slider`, `Check sliders in the prebuilt styles`. Then push.

---

### Task 8: Select

**Files:**
- Create: `packages/ui/src/lib/popup-styles.ts`, `packages/ui/src/components/ui/select.tsx`, `select.test.tsx`
- Create: `apps/docs/src/examples/select-basic.tsx`, `select-groups.tsx`
- Modify: `packages/ui/test/setup.ts`, only to stub a DOM API jsdom lacks that Base UI calls. An example is `Element.prototype.scrollIntoView ??= () => {}`, next to the `getAnimations` stub.
- Modify: `apps/docs/e2e/smoke.spec.ts`, `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes:
  - `Select as BaseSelect` from `"@base-ui/react/select"`
  - `labelClasses`
  - `ChevronDownIcon`, `ChevronUpIcon` and `CheckIcon`
  - in tests: Dialog, DialogContent and DialogTitle, plus the Field parts
- Produces:
```ts
// lib/popup-styles.ts: no directive
export const popupClasses: {
  positioner: string;    // z-50 outline-hidden
  surface: string;       // bg-popover text-popover-foreground border border-border rounded-lg p-1, the dialog's shadow,
                         // origin-(--transform-origin), fades and scales from 95% over 150 ms on
                         // data-starting-style and data-ending-style, motion-reduce:transition-none
  item: string;          // relative flex cursor-default select-none items-center gap-2 rounded-sm py-1.5 pr-8 pl-2
                         // text-sm outline-hidden data-highlighted:bg-muted data-disabled:pointer-events-none
                         // data-disabled:opacity-50
  itemIndicator: string; // absolute right-2 flex size-4 items-center justify-center
  groupLabel: string;    // px-2 py-1.5 font-medium text-muted-foreground text-xs
  separator: string;     // -mx-1 my-1 h-px bg-border
};

// select.tsx
export const Select: typeof BaseSelect.Root;
export type SelectProps<Value = unknown> = BaseSelect.Root.Props<Value>;
export type SelectLabelProps = BaseSelect.Label.Props;
export const SelectLabel: Part<SelectLabelProps, HTMLDivElement>;        // "select-label": labelClasses
export type SelectTriggerProps = BaseSelect.Trigger.Props;
export const SelectTrigger: Part<SelectTriggerProps, HTMLButtonElement>;
//   "select-trigger": a field frame, justify-between gap-2;
//   its children, then Select.Icon "select-icon" holding ChevronDownIcon (aria-hidden)
export type SelectValueProps = BaseSelect.Value.Props;
export const SelectValue: Part<SelectValueProps, HTMLSpanElement>;      // "select-value": truncate data-placeholder:text-muted-foreground
export interface SelectContentProps
  extends BaseSelect.Popup.Props,
    Pick<
      BaseSelect.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "alignItemWithTrigger"
    > {}
export const SelectContent: Part<SelectContentProps, HTMLDivElement>;
//   Portal > Positioner "select-positioner" > Popup "select-content" (min-w-(--anchor-width))
//   > ScrollUpArrow + List "select-list" + ScrollDownArrow
export type SelectItemProps = BaseSelect.Item.Props;
export const SelectItem: Part<SelectItemProps, HTMLDivElement>;
//   "select-item": ItemText holding the children, then ItemIndicator holding CheckIcon
export const SelectGroup: Part<BaseSelect.Group.Props, HTMLDivElement>;           // "select-group"
export const SelectGroupLabel: Part<BaseSelect.GroupLabel.Props, HTMLDivElement>; // "select-group-label"
export const SelectSeparator: Part<BaseSelect.Separator.Props, HTMLDivElement>;   // "select-separator"
```

- [ ] **Step 1: Write the failing tests**
```tsx
const fruits = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];
function Demo(props: Partial<SelectProps<string>>) {
  return (
    <Select items={fruits} {...props}>
      <SelectLabel>Fruit</SelectLabel>
      <SelectTrigger>
        <SelectValue placeholder="Pick a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
it("opens from its trigger and shows the chosen option's label", async () => {
  render(<Demo />);
  const trigger = screen.getByRole("combobox", { name: /Fruit/ });
  expect(trigger).toHaveTextContent("Pick a fruit");
  await userEvent.click(trigger);
  await userEvent.click(await screen.findByRole("option", { name: "Pear" }));
  expect(trigger).toHaveTextContent("Pear");
});
it("opens and chooses with the keyboard", async () => {
  /* focus the trigger; ArrowDown opens the listbox; move to "Pear" with the arrow keys;
     Enter chooses it; the listbox closes and the trigger shows "Pear" */
});
it("is controlled through value and onValueChange", async () => {
  /* value="apple": choosing "Pear" calls onValueChange with "pear", and the trigger still shows "Apple" */
});
it("submits its value under its name in a native form", () => {
  /* <Demo name="fruit" defaultValue="pear" /> → "pear" */
});
it("is named and described inside a Field", () => {
  render(
    <Field>
      <Demo />
      <FieldDescription>We ship it fresh.</FieldDescription>
    </Field>,
  );
  expect(screen.getByRole("combobox", { name: /Fruit/ })).toHaveAccessibleDescription(
    "We ship it fresh.",
  );
});
it("Escape inside a Dialog closes the list but not the dialog", async () => {
  render(
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Order</DialogTitle>
        <Demo />
      </DialogContent>
    </Dialog>,
  );
  await userEvent.click(await screen.findByRole("combobox", { name: /Fruit/ }));
  await screen.findByRole("listbox");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
});
it("renders no options on the server while closed", () => {
  expect(renderToString(<Demo />)).not.toContain("Pear");
});
// Shared tests: className and ref on SelectTrigger and SelectContent; data-slot on every part,
// with the list open; axe closed and open (over document.body).
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:**
    - `popup-styles`: type `registry:lib`, title "Popup styles", description "Shared classes for the Select and Combobox popups.", file `lib/popup-styles.ts` of type `registry:lib`
    - `select`: title "Select", description "Pick one option from a list that opens from a button."
  - **Docs examples:**
    - `select-basic`: "Fruit"
    - `select-groups`: SelectGroup, SelectGroupLabel and SelectSeparator
  - **Docs props:**
    - Select: `items`, `value`, `defaultValue`, `onValueChange`, `name`, `disabled`, inheriting from Base UI Select
    - SelectContent: `alignItemWithTrigger`, `side`, `sideOffset`
    - SelectValue: `placeholder`
  - **Keyboard:**
    - Enter, Space or Arrow Down on the trigger: "Opens the list."
    - Arrow keys: "Move between options."
    - Typing: "Jumps to the option that starts with the letters typed."
    - Enter or Space: "Chooses the option."
    - Escape: "Closes the list."
  - **Accessibility:** "Name it with SelectLabel, or with aria-label on SelectTrigger. The trigger is read as a combobox with its value."
  - **Motion:** "The list fades and scales in over 150 ms; with reduced motion it appears at once. With a mouse, the open list lines the chosen option up with the trigger; set alignItemWithTrigger={false} to open it below."
  - **check-dist:** `Select`, `SelectProps`, `SelectLabel`, `SelectTrigger`, `SelectValue`, `SelectValueProps`, `SelectContent`, `SelectContentProps`, `SelectItem`, `SelectGroup`, `SelectGroupLabel`, `SelectSeparator`.
  - **check.ts:** `src/ui/select.tsx` imports `@/lib/popup-styles` and `@/ui/label`.
  - **Smoke test:** "the Select example opens with the keyboard and closes with Escape". Focus the trigger and press ArrowDown: the listbox is visible. Press Escape: it is hidden and the trigger has focus.
  - **Prebuilt check:** "the select trigger matches the input's frame and font": height 40, Georgia, border `1px`.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add popup styles for list popups`, `Add Select`, `Document Select`, `Check the select trigger in the prebuilt styles`. Then push.

---

### Task 9: Combobox

**Files:** create `packages/ui/src/components/ui/combobox.tsx`, `combobox.test.tsx`, and `apps/docs/src/examples/combobox-basic.tsx`, `combobox-field.tsx`. Modify `scripts/registry/check.ts` and the shipping files.

**Interfaces:**
- Consumes:
  - `Combobox as BaseCombobox` from `"@base-ui/react/combobox"`
  - `popupClasses` from Task 8
  - `ChevronDownIcon`, `XIcon` and `CheckIcon`
  - in tests: Label and the Field parts
- Produces:
```ts
export const Combobox: typeof BaseCombobox.Root;
export type ComboboxProps<Value = unknown> = BaseCombobox.Root.Props<Value>;
export interface ComboboxInputProps extends BaseCombobox.Input.Props {
  /** Shows a button that clears the choice. Default `false`. */
  showClear?: boolean;
  /** Accessible name of the clear button. Default `"Clear selection"`. */
  clearLabel?: string;
  /** Accessible name of the button that opens the list. Default `"Show options"`. */
  triggerLabel?: string;
}
export const ComboboxInput: Part<ComboboxInputProps, HTMLInputElement>;
//   InputGroup "combobox-frame": a field frame with a focus-within ring. It takes className.
//   > Input "combobox-input": borderless and transparent. It takes the ref and every other prop.
//   + Clear "combobox-clear" (XIcon), when showClear
//   + Trigger "combobox-trigger" (ChevronDownIcon)
//   Both buttons are size-7 ghost icon buttons.
export interface ComboboxContentProps
  extends BaseCombobox.Popup.Props,
    Pick<BaseCombobox.Positioner.Props, "side" | "sideOffset" | "align" | "alignOffset"> {}
export const ComboboxContent: Part<ComboboxContentProps, HTMLDivElement>;
//   Portal > Positioner "combobox-positioner" > Popup "combobox-content" (w-(--anchor-width))
export const ComboboxList: Part<BaseCombobox.List.Props, HTMLDivElement>;
//   "combobox-list": max-h-[min(var(--available-height),20rem)] overflow-y-auto data-empty:p-0
export const ComboboxItem: Part<BaseCombobox.Item.Props, HTMLDivElement>;
//   "combobox-item": the children, then ItemIndicator holding CheckIcon
export const ComboboxEmpty: Part<BaseCombobox.Empty.Props, HTMLDivElement>;
//   "combobox-empty": px-2 py-1.5 text-muted-foreground text-sm
export const ComboboxGroup: Part<BaseCombobox.Group.Props, HTMLDivElement>;           // "combobox-group"
export const ComboboxGroupLabel: Part<BaseCombobox.GroupLabel.Props, HTMLDivElement>; // "combobox-group-label"
export const ComboboxSeparator: Part<BaseCombobox.Separator.Props, HTMLDivElement>;   // "combobox-separator"
```

- [ ] **Step 1: Write the failing tests**
```tsx
const fruits = ["Apple", "Apricot", "Banana"];
function Demo(props: Partial<ComboboxProps<string>>) {
  return (
    <Combobox items={fruits} {...props}>
      <Label htmlFor="fruit">Fruit</Label>
      <ComboboxInput id="fruit" showClear />
      <ComboboxContent>
        <ComboboxEmpty>No fruit found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
it("filters the options as the user types and chooses one with Enter", async () => {
  render(<Demo />);
  const input = screen.getByRole("combobox", { name: "Fruit" });
  await userEvent.type(input, "ap");
  expect(await screen.findAllByRole("option")).toHaveLength(2);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(input).toHaveValue("Apple");
});
it("says so when nothing matches", async () => {
  /* type "kiwi" → "No fruit found." is visible */
});
it("opens from its trigger button", async () => {
  /* click the "Show options" button → three options */
});
it("clears the choice with its clear button", async () => {
  /* defaultValue "Banana"; click "Clear selection" → the input is empty */
});
it("names its buttons with triggerLabel and clearLabel", () => {
  /* defaultValue "Banana", showClear, triggerLabel "Afficher", clearLabel "Effacer": those two name the buttons */
});
it("is controlled through value and onValueChange", async () => {
  /* value="Apple": choosing "Banana" calls onValueChange with "Banana", and "Apple" is still the selected option when the list reopens */
});
it("submits its value under its name in a native form", () => {
  /* name="fruit" defaultValue="Banana" → "Banana" */
});
it("is named and described inside a Field", () => {
  /* <Field><FieldLabel>Fruit</FieldLabel><Combobox …><ComboboxInput />…</Combobox>
     <FieldDescription>Pick one.</FieldDescription></Field>
     → the combobox "Fruit" has that description */
});
// Shared tests:
// - className lands on the frame, and ref is the input
// - data-slot on every part, with the list open
// - SSR
// - axe closed and open
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:** `combobox`, title "Combobox", description "A select you can type in to filter the options."
  - **Docs examples.** Both start with `"use client"`, because the list takes a function child.
    - `combobox-basic`: a fruit list
    - `combobox-field`: in a Field, with a description and `showClear`
  - **Docs props:**
    - Combobox: `items`, `value`, `defaultValue`, `onValueChange`, `name`, inheriting from Base UI Combobox
    - ComboboxInput: `PropDocs<Pick<ComboboxInputProps, "showClear" | "clearLabel" | "triggerLabel">>`, with "Every other prop goes to the input; className styles the frame."
  - **Keyboard:**
    - Typing: "Filters the options."
    - Arrow Down or Arrow Up: "Opens the list and moves between options."
    - Enter: "Chooses the highlighted option."
    - Escape: "Closes the list."
  - **Accessibility:** "Label the input with FieldLabel or a Label's htmlFor. Put a ComboboxEmpty in the list so people hear when nothing matches."
  - **Motion:** as Select.
  - **check-dist:** `Combobox`, `ComboboxProps`, `ComboboxInput`, `ComboboxInputProps`, `ComboboxContent`, `ComboboxList`, `ComboboxItem`, `ComboboxEmpty`, `ComboboxGroup`, `ComboboxGroupLabel`, `ComboboxSeparator`.
  - **check.ts:** `src/ui/combobox.tsx` imports `@/lib/popup-styles`.
  - **biome:** `ComboboxInput`.
  - **Prebuilt check:** "the combobox frame matches the input's, and its inner input draws no border": frame height 40, inner input border `0px`, Georgia.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add Combobox`, `Document Combobox`, `Check the combobox frame in the prebuilt styles`. Then push.

---

### Task 10: Toggle and Toggle Group

**Files:**
- Create: `packages/ui/src/components/ui/toggle.tsx`, `toggle.test.tsx`, `toggle-group.tsx`, `toggle-group.test.tsx`
- Create: `apps/docs/src/examples/toggle-basic.tsx`, `toggle-outline.tsx`, `toggle-group-basic.tsx`, `toggle-group-multiple.tsx`
- Modify: `scripts/registry/check.ts`, the shipping files

**Interfaces:**
- Consumes: `Toggle as BaseToggle` from `"@base-ui/react/toggle"`, `ToggleGroup as BaseToggleGroup` from `"@base-ui/react/toggle-group"`, and `cva`.
- Produces:
```ts
// toggle.tsx
export interface ToggleOwnProps {
  /** "default" has no border until pressed; "outline" has an input-coloured border. Default "default". */
  variant?: "default" | "outline";
  /** Height: sm 32px, md 40px, lg 44px. An icon-only toggle is square. Default "md". */
  size?: "sm" | "md" | "lg";
}
export type ToggleProps = BaseToggle.Props & ToggleOwnProps;
export const Toggle: Part<ToggleProps, HTMLButtonElement>; // "toggle", with data-variant and data-size
export const toggleVariants: (options?: ToggleOwnProps & { className?: string }) => string; // module export only
export const ToggleStyleContext: React.Context<ToggleOwnProps>;                            // module export only; default {}

// toggle-group.tsx
export type ToggleGroupProps = BaseToggleGroup.Props & ToggleOwnProps;
export const ToggleGroup: Part<ToggleGroupProps, HTMLDivElement>;
//   "toggle-group": flex items-center gap-1, data-[orientation=vertical]:flex-col;
//   provides ToggleStyleContext with its variant and size
```
- **Look:**
  - Button's pill radius
  - `border border-transparent`; outline is `border-input bg-background shadow-xs`
  - hover `bg-muted`; pressed as Global Constraints
  - focus with the offset
  - sizes: `h-8 min-w-8 px-2`, `h-10 min-w-10 px-2.5`, `h-11 min-w-11 px-3`
  - icons `size-4`
- A toggle's own `variant` and `size` win over its group's.
- Toggles submit no form value, since Base UI's Toggle has no form input. So these tasks have no form-control tests.

- [ ] **Step 1: Write the failing tests**
```tsx
// toggle.test.tsx
it("is pressed and released with a click, Enter and Space", async () => {
  /* aria-pressed flips each time */
});
it("is controlled through pressed and onPressedChange", async () => {
  /* pressed={false}: a click calls onPressedChange with true, and aria-pressed stays "false" */
});
it("renders data-variant and data-size for default and outline", () => {
  /* no props: data-variant "default" and data-size "md"; variant="outline" size="sm": "outline" and "sm" */
});
it.each(variantsBySizes)("%s %s has no classes that cn would drop", (variant, size) => {
  /* as button-variants.test.ts */
});
it("draws its focus ring clear of its fill", () => {
  /* toggleVariants() includes focus-visible:ring-offset-2 and focus-visible:ring-offset-background */
});
it("an icon-only toggle is named by its aria-label", async () => {
  /* getByRole("button", { name }) and axe */
});

// toggle-group.test.tsx
it("keeps one toggle pressed at a time by default", async () => {
  /* press "Left", then "Right": Right is pressed and Left is not */
});
it("lets several be pressed when multiple", async () => {
  /* multiple: press "Bold" and "Italic": both are pressed */
});
it("moves focus between its toggles with the arrow keys", async () => {
  /* focus the first toggle; ArrowRight focuses the second */
});
it("is controlled through value and onValueChange", async () => {
  /* value={["left"]}: pressing "Right" calls onValueChange with ["right"], and Left stays pressed */
});
it("gives its toggles its variant and size unless they set their own", () => {
  render(
    <ToggleGroup aria-label="Align" variant="outline" size="sm">
      <Toggle value="left" aria-label="Left" />
      <Toggle value="right" aria-label="Right" size="lg" />
    </ToggleGroup>,
  );
  const left = screen.getByRole("button", { name: "Left" });
  expect(left).toHaveAttribute("data-variant", "outline");
  expect(left).toHaveAttribute("data-size", "sm");
  expect(screen.getByRole("button", { name: "Right" })).toHaveAttribute("data-size", "lg");
});
// Shared tests, in both files: className and ref; data-slot; SSR;
// axe over pressed, not pressed and disabled, and a named group.
```
- [ ] **Steps 2–4:** follow the recipe, once per file.
- [ ] **Step 5: Ship.**
  - **Registry:**
    - `toggle`: title "Toggle", description "A button that stays pressed until it is pressed again."
    - `toggle-group`: title "Toggle Group", description "A row of toggles where one or several can be pressed."
  - **Docs examples:**
    - `toggle-basic`: an icon toggle, "Bold", named by `aria-label`
    - `toggle-outline`: an outline toggle with text
    - `toggle-group-basic`: text alignment, one at a time
    - `toggle-group-multiple`: bold, italic and underline
  - **Docs props:**
    - Toggle: `PropDocs<ToggleOwnProps>`, plus `pressed`, `defaultPressed`, `onPressedChange`
    - ToggleGroup: `variant`, `size`, `value`, `defaultValue`, `onValueChange`, `multiple`, `orientation`
  - **Keyboard:**
    - Toggle: Enter or Space, "Presses or releases it."
    - Toggle Group: Arrow keys, "Move between toggles."
    - Toggle Group: Enter or Space, "Presses or releases the focused toggle."
  - **Accessibility:** "Give an icon-only toggle an aria-label, and the group one too. A toggle is not a form field: use Switch or Checkbox for values a form submits."
  - **Motion:** "Colours change over 150 ms; at once with reduced motion."
  - **check-dist:** `Toggle`, `ToggleProps`, `ToggleOwnProps`, `ToggleGroup`, `ToggleGroupProps`.
  - **check.ts:** `src/ui/toggle-group.tsx` imports `@/ui/toggle`.
  - **Prebuilt check:** "an unpressed toggle has no browser fill, and a pressed one shows the accent": transparent, then not transparent, both in Georgia.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add Toggle`, `Add ToggleGroup`, `Document Toggle and Toggle Group`, `Check toggles in the prebuilt styles`. Then push.

---

### Task 11: Number Field

**Files:** create `packages/ui/src/components/ui/number-field.tsx`, `number-field.test.tsx`, and `apps/docs/src/examples/number-field-basic.tsx`, `number-field-currency.tsx`. Modify the shipping files.

**Interfaces:**
- Consumes: `NumberField as BaseNumberField` from `"@base-ui/react/number-field"`, and `MinusIcon` and `PlusIcon`. Tests use the Field parts.
- Produces:
```ts
export interface NumberFieldOwnProps {
  /** Accessible name of the minus button. Default "Decrease". */
  decrementLabel?: string;
  /** Accessible name of the plus button. Default "Increase". */
  incrementLabel?: string;
  /** Shown while the input is empty. */
  placeholder?: string;
}
export type NumberFieldProps = BaseNumberField.Root.Props & NumberFieldOwnProps;
export const NumberField: Part<NumberFieldProps, HTMLDivElement>;
//   Root "number-field"
//   > Group "number-field-group": a field frame with a focus-within ring
//   > Decrement "number-field-decrement" + Input "number-field-input" + Increment "number-field-increment"
```
- **Prop routing:** `aria-label`, `aria-labelledby`, `aria-describedby` and `placeholder` go to the input, because the input is the element with the role. Every other prop goes to the root. The docs say so.
- **Input:** `min-w-0 flex-1 bg-transparent text-center tabular-nums outline-hidden`.
- **Steppers:** `size-8` ghost icon buttons, `hover:bg-muted data-disabled:opacity-50`. Base UI takes them out of the tab order.

- [ ] **Step 1: Write the failing tests**
```tsx
it("steps with its buttons and the arrow keys", async () => {
  render(<NumberField aria-label="Guests" defaultValue={2} />);
  const input = screen.getByRole("textbox", { name: "Guests" });
  await userEvent.click(screen.getByRole("button", { name: "Increase" }));
  expect(input).toHaveValue("3");
  input.focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(input).toHaveValue("2");
});
it("stops at min and max", () => {
  /* min={1} defaultValue={1} → the "Decrease" button is disabled */
});
it("formats its value with Intl options", () => {
  /* locale="en-US" format={{ style: "currency", currency: "USD" }} defaultValue={5}
     → the input shows "$5.00" */
});
it("names its buttons with decrementLabel and incrementLabel", () => {
  /* decrementLabel="Moins" and incrementLabel="Plus" name the two buttons */
});
it("is controlled through value and onValueChange", async () => {
  /* value={2}: clicking "Increase" calls onValueChange with 3, and the input still shows "2" */
});
it("submits its value under its name in a native form", () => {
  /* name="guests" defaultValue={4} → "4" */
});
it("is named and described inside a Field", () => {
  /* FieldLabel "Guests" and FieldDescription "Up to ten." → the textbox "Guests" has that description */
});
// Shared tests: className and ref on the root; data-slot on every part; SSR;
// axe over empty, filled, disabled and invalid.
```
- [ ] **Steps 2–4:** follow the recipe.
- [ ] **Step 5: Ship.**
  - **Registry:** `number-field`, title "Number Field", description "A number input with minus and plus buttons, limits and formatting."
  - **Docs examples:**
    - `number-field-basic`: "Guests", 1 to 10, in a Field
    - `number-field-currency`: a USD price with `locale="en-US"`
  - **Docs props:** `PropDocs<NumberFieldOwnProps>`, plus `value`, `defaultValue`, `onValueChange`, `min`, `max`, `step`, `format`, `locale` and `name`.
  - **Keyboard:**
    - Arrow Up or Arrow Down: "Adds or subtracts one step."
    - Shift with Arrow Up or Arrow Down: "Ten steps (largeStep)."
    - Home or End: "The minimum or maximum, when set."

    Confirm each against `number-field.md` before writing it.
  - **Accessibility:** "Label it with FieldLabel, or with a Label whose htmlFor matches the id you pass. Tab skips the minus and plus buttons; the arrow keys do the same job. Pass locale when the page renders on the server, so the server and the browser format the number the same way."
  - **check-dist:** `NumberField`, `NumberFieldProps`, `NumberFieldOwnProps`.
  - **biome:** `NumberField`.
  - **Prebuilt check:** "the number field's frame matches the input's, and its inner input draws no border": group height 40, inner input border `0px`.
- [ ] **Step 6:** `npm run verify` → exit 0.
- [ ] **Step 7: Commit**: `Add NumberField`, `Document Number Field`, `Check number fields in the prebuilt styles`. Then push.

---

### Task 12: Component tests on React 18

**Files:**
- Modify: `.github/workflows/ci.yml`
- Modify, only as Step 2 decides: component tests that assert behaviour only React 19 has

**Interfaces:**
- Produces a CI job, `react18`, named "Component tests (React 18)":
```yaml
react18:
  name: Component tests (React 18)
  needs: detect
  if: needs.detect.outputs.has_code == 'true'
  runs-on: ubuntu-latest
  steps:
    # checkout and setup-node: the same pinned SHAs as the build job, persist-credentials false, Node 22, npm cache
    - run: npm ci
    - run: npm install --no-save --legacy-peer-deps react@18.3.1 react-dom@18.3.1
    - run: npx vitest run --project ui
```

- [ ] **Step 1:** In a scratch worktree, run the job's three commands. Create it with `git worktree add <scratchpad>/react18 HEAD` so the main tree keeps React 19.
  - Expected: a list of failures, or PASS. This run is the failing test.
- [ ] **Step 2:** Sort each failure.
  - **A component bug:** fix it in the main tree. Its RED test must fail in the React 18 worktree.
  - **A test of a feature only React 19 has,** such as `<style precedence>` hoisting: use `it.skipIf(Number(version.split(".")[0]) < 19)` and name the feature in a comment.
  - Ledger a ruling for each.
- [ ] **Step 3:** Add the job and push. Expected: "Component tests (React 18)" is green on the PR, beside the Node 22 and 24 jobs.
- [ ] **Step 4: Commit** `Run the component tests on React 18 in CI`, plus one commit per fix. Then push.

---

### Task 13: Milestone wrap-up

**Files:**
- Modify: `README.md`
  - the status line becomes "Forms and inputs live: 18 components", with the docs link
  - roadmap item 2 is checked
  - the line about npm says what npm actually holds
- Modify: `wiki/Component-Catalogue.md`
  - the twelve rows become ✅
  - Input's row becomes "Text input with focus and invalid states"; it has no sizes
- Modify: `wiki/Roadmap.md`: milestone 2 is ✅

- [ ] **Step 1:** Update the README and wiki. Commit `Update README and wiki for the forms release`, then push.
- [ ] **Step 2:** Run `ui-consistency:verifying` against the checklist, over the twelve new component pages and the Input page that Task 2 changed. Fix what it reports, one commit per fix, then push.
- [ ] **Step 3:** Run `npm run verify` → exit 0. Run `gh pr checks` → all green: both Node legs, React 18, CodeQL and Dependency review.
- [ ] **Step 4:** Mark the PR ready with `gh pr ready`. Its body lists the twelve new docs pages, which go live when it merges; that is the milestone's demo. The owner reviews and merges.

## After the owner merges

This section is not part of execution or of the final review. Run it once the PR is on `main`.
- `gh run list --branch main --limit 6`: CI, CodeQL, Docs site, OpenSSF Scorecard and Wiki all succeed.
- The twelve pages `https://chrisholloway5.github.io/glowyx-ui/docs/components/<slug>/` and `/r/select.json` return 200, with no console errors.
- On issue #1, milestone 2's row becomes ✅.
- Close GitHub milestone 3, which is roadmap milestone 2:
  ```bash
  gh api -X PATCH repos/chrisholloway5/glowyx-ui/milestones/3 -f state=closed
  ```

import { render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { defaultClasses } from "../../test/default-classes.js";
import { Combobox, ComboboxInput } from "../components/ui/combobox.js";
import { Input } from "../components/ui/input.js";
import { NumberField } from "../components/ui/number-field.js";
import { Select, SelectTrigger, SelectValue } from "../components/ui/select.js";
import { Textarea } from "../components/ui/textarea.js";
import type { FieldVariant } from "../lib/field-variants.js";
import { FieldVariantProvider } from "./field-variant-provider.js";

interface Look {
  variant?: FieldVariant | undefined;
}

const controls: [string, string, (props: Look) => ReactElement][] = [
  ["Input", "input", (props) => <Input aria-label="City" {...props} />],
  ["Textarea", "textarea", (props) => <Textarea aria-label="Notes" {...props} />],
  ["NumberField", "number-field", (props) => <NumberField aria-label="Guests" {...props} />],
  [
    "SelectTrigger",
    "select-trigger",
    (props) => (
      <Select>
        <SelectTrigger aria-label="Plan" {...props}>
          <SelectValue />
        </SelectTrigger>
      </Select>
    ),
  ],
  [
    "ComboboxInput",
    "combobox-frame",
    (props) => (
      <Combobox items={["Berlin"]}>
        <ComboboxInput aria-label="City" {...props} />
      </Combobox>
    ),
  ],
];

/** Without a `fields-…` class on the page. */
const fill = {
  outline: "[--field-bg:var(--background)]",
  soft: "[--field-bg:var(--muted)]",
  plain: "[--field-bg:transparent]",
};

function classesOf(slot: string, children: ReactNode) {
  const { container, unmount } = render(children);
  const { classList } = container.querySelector(`[data-slot="${slot}"]`) as Element;
  const classes = defaultClasses([...classList].join(" "));
  unmount();
  return classes;
}

describe.each(controls)("the look of %s", (_name, slot, control) => {
  it("is the outline by itself", () => {
    const classes = classesOf(slot, control({}));
    expect(classes).toContain(fill.outline);
    expect(classes).toContain("border-(color:--field-line)");
    expect(classes).toContain("[--field-line:--theme(--color-input)]");
    expect(classes).toContain("shadow-[shadow:--theme(--shadow-xs,0_1px_2px_0_rgb(0_0_0_/_0.05))]");
    // Asked for, it is the same, and it takes back what a `fields-…` class of the page says.
    const asked = classesOf(slot, control({ variant: "outline" }));
    expect(asked).toEqual(expect.arrayContaining(classes));
    for (const name of asked.filter((name) => !classes.includes(name)))
      expect(name).toMatch(/^\[--glowyx-fields-[\w-]+:initial\]$/);
  });

  it("comes from its variant", () => {
    expect(classesOf(slot, control({ variant: "soft" }))).toContain(fill.soft);
    expect(classesOf(slot, control({ variant: "plain" }))).toContain(fill.plain);
  });

  it("comes from the provider around it, unless it has one of its own", () => {
    const inSoft = (props: Look) =>
      classesOf(slot, <FieldVariantProvider variant="soft">{control(props)}</FieldVariantProvider>);
    expect(inSoft({})).toContain(fill.soft);
    expect(inSoft({ variant: undefined })).toContain(fill.soft);
    expect(inSoft({ variant: "plain" })).toContain(fill.plain);
    expect(inSoft({ variant: "outline" })).toContain(fill.outline);
  });
});

describe("FieldVariantProvider", () => {
  it("draws nothing itself, and the nearest one counts", () => {
    const { container } = render(
      <FieldVariantProvider variant="soft">
        <FieldVariantProvider variant="plain">
          <Input aria-label="City" />
        </FieldVariantProvider>
      </FieldVariantProvider>,
    );
    expect(container.children).toHaveLength(1);
    expect(container.firstElementChild).toHaveClass(fill.plain);
  });
});

// An app upgraded from Tailwind v3 holds bare numbers in --muted: read raw, the button would show no hover.
it.each([
  ["a Number Field", "number-field-increment", <NumberField key="n" aria-label="Guests" />],
  [
    "a Combobox",
    "combobox-trigger",
    <Combobox key="c" items={["Berlin"]}>
      <ComboboxInput aria-label="City" />
    </Combobox>,
  ],
])("the buttons in %s take their hover from the app's own @theme", (_name, slot, control) => {
  expect(classesOf(slot, control)).toContain("hover:bg-(--field-hover,--theme(--color-muted))");
});

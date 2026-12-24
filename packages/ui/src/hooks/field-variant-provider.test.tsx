import { render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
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

/** Input alone has a variable of its own for it. */
const outlineFill = (slot: string) =>
  slot === "input"
    ? "[--field-bg:var(--glowyx-input-bg,var(--background))]"
    : "[--field-bg:var(--background)]";

const fill = {
  soft: "[--field-bg:var(--muted)]",
  plain: "[--field-bg:transparent]",
};

function classesOf(slot: string, children: ReactNode) {
  const { container, unmount } = render(children);
  const { classList } = container.querySelector(`[data-slot="${slot}"]`) as Element;
  const classes = [...classList];
  unmount();
  return classes;
}

describe.each(controls)("the look of %s", (_name, slot, control) => {
  it("is the outline by itself", () => {
    const classes = classesOf(slot, control({}));
    expect(classes).toContain(outlineFill(slot));
    expect(classes).toContain("border-input");
    expect(classes).toContain("shadow-xs");
    expect(classesOf(slot, control({ variant: "outline" }))).toEqual(classes);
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
    expect(inSoft({ variant: "outline" })).toContain(outlineFill(slot));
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

import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { defaultClasses } from "../../test/default-classes.js";
import { chipClasses } from "./chip-styles.js";
import { type FieldSize, fieldClasses } from "./field-styles.js";
import { fieldVariants } from "./field-variants.js";

const sizes: FieldSize[] = ["sm", "md", "lg"];

/** The number in the one class that starts with `name`: a quarter of a rem each, 4px. Of a `min()` the first one, which holds at Input's usual height. */
const steps = (classes: string, name: string) => {
  const found = defaultClasses(classes).filter((each) => each.startsWith(`${name}-`));
  expect(found, name).toHaveLength(1);
  const value = found[0]?.slice(name.length + 1) ?? "";
  return Number(value.match(/^\[min\(--spacing\(([\d.]+)\)/)?.[1] ?? value) * 4;
};

describe("chipClasses", () => {
  it.each(sizes)("fills a field to the height of Input with one row of chips: %s", (size) => {
    const input = steps(fieldClasses.height[size], "h");
    const room = 2 * steps(chipClasses.row[size], "py") + 2; // The field's border.
    expect(steps(chipClasses.size[size], "h") + room).toBe(input);
    expect(steps(chipClasses.row[size], "min-h")).toBe(input);
  });

  it("gives the remove button a target of 24px", () => {
    const drawn = steps(chipClasses.remove, "size");
    expect(drawn + 2 * steps(chipClasses.remove, "after:-inset")).toBeGreaterThanOrEqual(24);
  });

  it.each(sizes)("keeps the targets of two rows of chips apart: %s", (size) => {
    const pitch = steps(chipClasses.size[size], "h") + steps(chipClasses.row[size], "gap-y");
    expect(pitch).toBeGreaterThanOrEqual(24);
  });

  it("takes the place of the tone when it is wrong", () => {
    const { chip, tone, size, invalid } = chipClasses;
    const classes = defaultClasses(cn(chip, tone.default, size.md, invalid));
    expect(classes).toEqual(expect.arrayContaining(["border", ...invalid.split(" ")]));
    expect(classes).not.toContain("border-border");
    expect(classes).not.toContain("text-foreground");
    // The red has 4.5:1 on the page, but not on the fill of a chip in a soft field.
    expect(classes).toContain("bg-background");
    expect(classes).not.toContain("bg-(--chip-bg,var(--muted))");
  });

  it("stands out from a soft field, whose fill is the chip's own", () => {
    expect(fieldVariants.soft).toMatch(/\[--chip-bg:color-mix\(/);
    expect(chipClasses.tone.default).toContain("bg-(--chip-bg,var(--muted))");
  });
});

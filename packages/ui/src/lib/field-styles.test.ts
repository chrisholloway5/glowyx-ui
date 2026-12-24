import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { defaultClasses } from "../../test/default-classes.js";
import { buttonVariants } from "./button-variants.js";
import { type FieldSize, fieldClasses } from "./field-styles.js";

const sizes: FieldSize[] = ["sm", "md", "lg"];

describe("fieldClasses", () => {
  // As each control puts them together: the raw string must survive cn unchanged, or a class is lost.
  it.each(
    sizes.flatMap((size) => [
      [`a box that takes the focus itself, ${size}`, size, fieldClasses.states],
      [`a frame round an input, ${size}`, size, fieldClasses.frameStates],
    ]),
  )("holds no class that another one overrides: %s", (_name, size, states) => {
    const raw = [
      fieldClasses.box,
      fieldClasses.height[size as FieldSize],
      fieldClasses.padding[size as FieldSize],
      fieldClasses.text[size as FieldSize],
      fieldClasses.typing,
      states,
    ].join(" ");
    expect(cn(raw).split(" ").sort()).toEqual(raw.split(" ").sort());
  });

  it.each(sizes)("is as high as a button of the same size: %s", (size) => {
    expect(defaultClasses(buttonVariants({ size }))).toEqual(
      expect.arrayContaining(defaultClasses(fieldClasses.height[size])),
    );
  });

  it.each(sizes)("keeps its text at 16px under a finger, so iOS doesn't zoom in: %s", (size) => {
    const classes = fieldClasses.text[size].split(" ");
    const base = size === "lg" ? "--theme(--text-base)" : "1rem";
    expect(classes).toContain(`[--field-text:${base}]`);
    // It undoes the smaller step from a breakpoint up.
    expect(classes).toContain(`pointer-coarse:[--field-text:${base}]`);
  });
});

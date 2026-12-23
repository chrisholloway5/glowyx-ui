import { cn } from "cn";
import { describe, expect, it } from "vitest";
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
    expect(buttonVariants({ size }).split(" ")).toContain(fieldClasses.height[size]);
  });

  it.each(sizes)("keeps its text at 16px under a finger, so iOS doesn't zoom in: %s", (size) => {
    const classes = fieldClasses.text[size].split(" ");
    expect(classes).toContain("text-base");
    // Any smaller step from a breakpoint up needs the coarse-pointer class to undo it.
    if (classes.some((name) => /^\w+:text-/.test(name)))
      expect(classes).toContain("pointer-coarse:text-base");
  });
});

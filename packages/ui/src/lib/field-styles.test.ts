import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "@tailwindcss/node";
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

  // `shadow-red-500` gives the colour in a variable of Tailwind's, which only its own shadows read by themselves.
  it("lets a caller colour its shadow", () => {
    const shadow = fieldClasses.box.split(" ").find((name) => name.startsWith("shadow-"));
    expect(shadow).toContain("0_1px_2px_0_var(--tw-shadow-color,#0000),");
    expect(cn(shadow, "shadow-red-500").split(" ")).toEqual([shadow, "shadow-red-500"]);
  });

  it.each(sizes)("is as high as a button of the same size: %s", (size) => {
    expect(defaultClasses(buttonVariants({ size }))).toEqual(
      expect.arrayContaining(defaultClasses(fieldClasses.height[size])),
    );
  });

  it.each(sizes)("keeps its text at 16px under a finger, so iOS doesn't zoom in: %s", (size) => {
    const classes = fieldClasses.text[size].split(" ");
    // A --text-base of the app's own is for `lg` alone, which has that size on every screen.
    const base =
      size === "lg"
        ? "max(1rem,--theme(--text-base))"
        : "max(1rem,1rem*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))";
    expect(classes).toContain(`[--field-text:${base}]`);
    // It undoes the smaller step from a breakpoint up.
    expect(classes).toContain(`pointer-coarse:[--field-text:${base}]`);
  });

  // An app upgraded from Tailwind v3 holds bare numbers in --input and wraps them in --color-input: read
  // raw they are no colour, and the edge would be as dark as the text.
  it("takes its edge and its shadow from the app's own @theme", async () => {
    const styles = join(import.meta.dirname, "..", "styles");
    const theme = readFileSync(join(styles, "theme.css"), "utf8").replace(
      /@(import|source)[^;]+;/g,
      "",
    );
    const app = "@theme { --color-input: hsl(var(--input)); --shadow-xs: 3px 3px 0 0 #000; }";
    const { build } = await compile(`@import "tailwindcss"; ${theme} ${app}`, {
      base: process.cwd(),
      onDependency: () => {},
    });
    const css = build(`${fieldClasses.box} ${fieldClasses.area}`.split(" "));
    const rules = css.slice(css.indexOf("@layer utilities"));
    expect(rules).toContain("--field-line: var(--glowyx-fields-line,var(--color-input));");
    expect(rules).toContain("var(--glowyx-fields-line-below,var(--color-input));");
    expect(rules).not.toContain("var(--input)");
    expect(rules).toMatch(/var\(--glowyx-shadow-control,[^;]*,\s*var\(--shadow-xs,/);
  });
});

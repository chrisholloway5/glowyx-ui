import { compile } from "@tailwindcss/node";
import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { defaultClasses } from "../../test/default-classes.js";
import { buttonVariants } from "./button-variants.js";

const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;
const sizes = ["sm", "md", "default", "lg", "icon-xs", "icon-sm", "icon", "icon-lg"] as const;

describe("buttonVariants", () => {
  // A link styled with the raw class string must match <Button>, which runs it through cn.
  // Two classes for one property would leave the winner to the stylesheet's order instead.
  it.each(variants.flatMap((variant) => sizes.map((size) => [variant, size] as const)))(
    "%s %s has no classes that cn would drop",
    (variant, size) => {
      const raw = buttonVariants({ variant, size }).split(" ").sort();
      expect(cn(buttonVariants({ variant, size })).split(" ").sort()).toEqual(raw);
    },
  );

  // A link styled with these classes has no data-slot, so this is what marks it as ours.
  it("starts with the class glowyx", () => {
    expect(buttonVariants().split(" ")[0]).toBe("glowyx");
  });

  // shadcn/ui calls its middle size "default", and its own components pass that and the icon sizes.
  it("takes default as another name for md", () => {
    expect(buttonVariants({ size: "default" })).toBe(buttonVariants({ size: "md" }));
    expect(buttonVariants({ size: "default" })).toBe(buttonVariants());
  });

  it.each([
    ["icon-xs", "size-6"],
    ["icon-sm", "size-8"],
    ["icon", "size-10"],
    ["icon-lg", "size-11"],
  ] as const)("%s is a square of %s without padding", (size, square) => {
    const classes = defaultClasses(buttonVariants({ size }));
    expect(classes).toContain(square);
    expect(classes.filter((name) => /^(p|px|h)-/.test(name))).toEqual([]);
  });

  // A theme may hold bare HSL channels in --primary and wrap them in --color-primary: read raw, they
  // are no colour, and the fill would vanish.
  it.each(variants)(
    "%s reads its colours from the theme, not from the tokens behind it",
    (variant) => {
      expect(buttonVariants({ variant })).not.toMatch(/var\(--(?!radius\)|glowyx-|tw-leading)/);
    },
  );

  // The ring is about the colour of a filled button (1.2:1 on Default, the same colour on
  // Destructive), so a gap in the page colour keeps it 3:1 against what sits next to it.
  it.each(variants)("%s draws its focus ring clear of its fill", (variant) => {
    const classes = defaultClasses(buttonVariants({ variant }));
    expect(classes).toContain("focus-visible:ring-offset-2");
    expect(classes).toContain("focus-visible:ring-offset-background");
  });

  // Nothing merges these on a link, so the later rule in the stylesheet wins: that has to be the caller's.
  it("lets a class that stands beside it win", async () => {
    const { build } = await compile('@import "tailwindcss";', {
      base: process.cwd(),
      onDependency: () => {},
    });

    for (const [own, property] of [
      ["px-0", "padding-inline"],
      ["h-9", "height"],
      ["gap-1", "gap"],
      ["rounded-none", "border-radius"],
    ] as const) {
      // The rules of single classes, not those for what is inside.
      const saidBy = (classes: string) =>
        [...build(classes.split(" ")).matchAll(/^ {2}\.\S+ \{\n((?: {4}[^{}\n]*\n)*) {2}\}/gm)]
          .flatMap(([, rule = ""]) => rule.split("\n"))
          .filter((line) => line.startsWith(`    ${property}: `))
          .at(-1);
      const wanted = saidBy(own);
      expect(wanted, own).toBeDefined();
      expect(saidBy(buttonVariants({ className: own })), own).toBe(wanted);
    }
  });
});

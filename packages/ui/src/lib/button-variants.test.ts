import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { buttonVariants } from "./button-variants.js";

const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;
const sizes = ["sm", "md", "lg", "icon"] as const;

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

  // The ring is about the colour of a filled button (1.2:1 on Default, the same colour on
  // Destructive), so a gap in the page colour keeps it 3:1 against what sits next to it.
  it.each(variants)("%s draws its focus ring clear of its fill", (variant) => {
    const classes = buttonVariants({ variant }).split(" ");
    expect(classes).toContain("focus-visible:ring-offset-2");
    expect(classes).toContain("focus-visible:ring-offset-background");
  });
});

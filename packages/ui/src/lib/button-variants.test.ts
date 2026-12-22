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
});

import { describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  findVariant,
  nearestVariant,
  optionStates,
  type ProductOption,
  type ProductVariant,
} from "./variant-options.js";

const option = (name: string, ...values: string[]): ProductOption => ({
  name,
  values: values.map((value) => ({ value })),
});

const shirt = [option("Colour", "Red", "Blue"), option("Size", "M", "L", "XL")];
const make = (Colour: string, Size: string, available?: boolean) => ({
  id: `${Colour}-${Size}`,
  options: { Colour, Size },
  available,
});
// No blue shirt was made in XL, and the red one is sold out in L.
const shirts = [
  make("Red", "M"),
  make("Red", "L", false),
  make("Red", "XL", true),
  make("Blue", "M"),
  make("Blue", "L"),
];

describe("findVariant", () => {
  it("finds the exact one, with its own fields", () => {
    const variants = shirts.map((variant, index) => ({ ...variant, weight: index }));
    const found = findVariant(variants, { Size: "XL", Colour: "Red", Gift: "yes" });
    expect(found).toBe(variants[2]);
    expectTypeOf(found?.weight).toEqualTypeOf<number | undefined>();
  });

  it("finds nothing for a choice that isn't complete or doesn't exist", () => {
    expect(findVariant(shirts, { Colour: "Red" })).toBeUndefined();
    expect(findVariant(shirts, { Colour: "Red", Size: null })).toBeUndefined();
    expect(findVariant(shirts, { Colour: "Blue", Size: "XL" })).toBeUndefined();
    expect(findVariant([], { Colour: "Blue" })).toBeUndefined();
  });

  it("takes the first of two with the same options, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const variants = [make("Red", "M"), { ...make("Red", "M"), id: "again" }];
    expect(findVariant(variants, { Colour: "Red", Size: "M" })).toBe(variants[0]);
    findVariant(variants, {});
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.lastCall?.[0]).toContain("again can't be chosen");
    warn.mockRestore();
  });
});

describe("optionStates", () => {
  it("tells a sold-out value from one that was never made", () => {
    expect(optionStates(shirt, shirts, { Colour: "Red", Size: "L" })).toEqual({
      Colour: { Red: "sold-out", Blue: "available" },
      Size: { M: "available", L: "sold-out", XL: "available" },
    });
    expect(optionStates(shirt, shirts, { Colour: "Blue", Size: "XL" })).toEqual({
      Colour: { Red: "available", Blue: "missing" },
      Size: { M: "available", L: "available", XL: "missing" },
    });
  });

  it("goes by what is chosen so far", () => {
    expect(optionStates(shirt, shirts, {}).Size).toEqual({
      M: "available",
      L: "available",
      XL: "available",
    });
    expect(optionStates(shirt, shirts, { Colour: "Blue" }).Size?.XL).toBe("missing");
    expect(optionStates(shirt, shirts, { Colour: "Green" }).Size?.M).toBe("missing");
  });

  it("treats an empty list as everything exists", () => {
    expect(optionStates(shirt, [], { Colour: "Red" })).toEqual({
      Colour: { Red: "available", Blue: "available" },
      Size: { M: "available", L: "available", XL: "available" },
    });
  });

  it("answers for 2,000 variants without looking at all of them again", () => {
    const names = (prefix: string, count: number) =>
      Array.from({ length: count }, (_, index) => `${prefix}${index}`);
    let looks = 0;
    const variants: ProductVariant[] = names("c", 20).flatMap((Colour) =>
      names("s", 10).flatMap((Size) =>
        names("l", 10).map((Length) => ({
          id: `${Colour}${Size}${Length}`,
          options: {
            get Colour() {
              looks++;
              return Colour;
            },
            Size,
            Length,
          },
        })),
      ),
    );
    const options = [
      option("Colour", ...names("c", 20)),
      option("Size", ...names("s", 10)),
      option("Length", ...names("l", 10)),
    ];
    const chosen = { Colour: "c7", Size: "s3", Length: "l9" };
    findVariant(variants, chosen);
    looks = 0;
    expect(optionStates(options, variants, chosen).Size?.s4).toBe("available");
    expect(findVariant(variants, chosen)?.id).toBe("c7s3l9");
    expect(looks).toBeLessThan(1000);
  });
});

describe("nearestVariant", () => {
  const trousers = [option("Colour", "Red"), option("Waist", "30", "32"), option("Length", "32")];
  const pair = (id: string, Colour: string, Waist: string, Length: string, available = true) => ({
    id,
    options: { Colour, Waist, Length },
    available,
  });
  const chosen = { Colour: "Red", Waist: "30", Length: "34" };

  it("keeps the changed option and gives up the last one first", () => {
    const variants = [
      pair("other-waist", "Red", "32", "34"),
      pair("other-length", "Red", "30", "32", false),
      pair("not-red", "Blue", "30", "34"),
    ];
    expect(nearestVariant(variants, trousers, chosen, "Colour")?.id).toBe("other-length");
  });

  it("keeps as many of the others as it can", () => {
    const more = [...trousers, option("Fit", "Slim", "Wide")];
    const variants = [
      { id: "waist", options: { Colour: "Red", Waist: "30", Length: "32", Fit: "Wide" } },
      { id: "both", options: { Colour: "Red", Waist: "32", Length: "34", Fit: "Slim" } },
    ];
    expect(nearestVariant(variants, more, { ...chosen, Fit: "Slim" }, "Colour")?.id).toBe("both");
  });

  it("prefers a variant in stock, then the order of the list", () => {
    const variants = [
      pair("sold-out", "Red", "30", "30", false),
      pair("first", "Red", "30", "32"),
      pair("second", "Red", "30", "36"),
    ];
    expect(nearestVariant(variants, trousers, chosen, "Colour")?.id).toBe("first");
  });

  it("stays with what was chosen when that exists, sold out or not", () => {
    const variants = [pair("other", "Red", "30", "32"), pair("same", "Red", "30", "34", false)];
    expect(nearestVariant(variants, trousers, chosen, "Colour")?.id).toBe("same");
  });

  it("finds nothing in a value that nothing is made in", () => {
    expect(nearestVariant(shirts, shirt, { Colour: "Green" }, "Colour")).toBeUndefined();
    expect(nearestVariant([], shirt, { Colour: "Red" }, "Colour")).toBeUndefined();
  });
});

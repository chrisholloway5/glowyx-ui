import { describe, expect, it } from "vitest";
import {
  type AllergenChoice,
  allergenCode,
  allergenCount,
  allergenFit,
  euAllergens,
} from "./allergen-facts.js";

const nuts: AllergenChoice = { without: ["nuts", "milk"] };
const verdict = (...args: Parameters<typeof allergenFit>) => allergenFit(...args).verdict;

describe("allergenFit", () => {
  it("is out with what they leave out, and says what it is", () => {
    expect(allergenFit({ contains: ["gluten", "milk"], traces: ["nuts"] }, nuts)).toEqual({
      verdict: "out",
      contains: ["milk"],
      traces: ["nuts"],
      diets: [],
    });
    expect(verdict({ contains: ["gluten"] }, nuts)).toBe("fits");
    expect(verdict({ contains: [] }, nuts)).toBe("fits");
  });

  it("never fits where nobody has said what is in it", () => {
    expect(verdict(undefined, nuts)).toBe("unknown");
    expect(verdict(null, nuts)).toBe("unknown");
    expect(verdict({}, nuts)).toBe("unknown");
    expect(verdict({ contains: null }, nuts)).toBe("unknown");
    // Traces of something else are no word on what is in it.
    expect(verdict({ traces: ["celery"] }, nuts)).toBe("unknown");
    // What is known against it says enough.
    expect(verdict({ traces: ["nuts"] }, nuts)).toBe("out");
    expect(verdict({ traces: ["nuts"] }, nuts, { strict: false })).toBe("unknown");
  });

  it("counts traces as long as it is strict, and always names them", () => {
    const dish = { contains: ["gluten"], traces: ["nuts"] };
    expect(verdict(dish, nuts)).toBe("out");
    expect(allergenFit(dish, nuts, { strict: false })).toMatchObject({
      verdict: "fits",
      traces: ["nuts"],
    });
    // Both lists have it, and it is said once.
    expect(allergenFit({ contains: ["nuts"], traces: ["nuts"] }, nuts)).toMatchObject({
      contains: ["nuts"],
      traces: [],
    });
  });

  it("takes a diet from the kitchen's word alone", () => {
    const vegan: AllergenChoice = { without: [], diets: ["vegan"] };
    expect(verdict({ contains: [], suits: ["vegan", "vegetarian"] }, vegan)).toBe("fits");
    expect(allergenFit({ contains: [], suits: ["vegetarian"] }, vegan)).toMatchObject({
      verdict: "out",
      diets: ["vegan"],
    });
    // Without milk, eggs and fish it could still be a steak.
    expect(verdict({ contains: [] }, vegan)).toBe("unknown");
    expect(verdict({ suits: ["vegan"] }, { ...vegan, without: ["soya"] })).toBe("unknown");
  });

  it("fits whoever eats everything", () => {
    expect(verdict(undefined, { without: [] })).toBe("fits");
    expect(verdict({ contains: ["milk"], suits: [] }, { without: [], diets: [] })).toBe("fits");
  });
});

it("counts what fits and what isn't said", () => {
  const dishes = [{ contains: [] }, { contains: ["milk"] }, undefined, { contains: ["fish"] }];
  expect(allergenCount(dishes, nuts)).toEqual({ all: 4, fit: 2, unknown: 1 });
  expect(allergenCount(dishes, { without: [] })).toEqual({ all: 4, fit: 4, unknown: 0 });
  expect(allergenCount([], nuts)).toEqual({ all: 0, fit: 0, unknown: 0 });
});

it("has letters of its own for each of the fourteen", () => {
  expect(euAllergens).toHaveLength(14);
  expect(new Set(euAllergens.map(allergenCode)).size).toBe(14);
  expect(allergenCode({ id: "o", label: "Öl" })).toBe("Öl");
  expect(allergenCode({ id: "a", label: "Almonds", code: "8a" })).toBe("8a");
});

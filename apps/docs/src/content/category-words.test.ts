import { describe, expect, it } from "vitest";
import { items } from "../lists/items.ts";
import { allOf, categoryHeading, categoryWords, countOf, hasWords } from "./category-words.ts";
import { categories, isDrawn } from "./kinds.ts";

describe("the words of a category", () => {
  it("count one, two and many the way people say it", () => {
    expect(countOf("charts", 1)).toBe("1 chart");
    expect(countOf("charts", 1245)).toBe("1,245 charts");
    expect([1, 2, 95].map((count) => allOf("charts", count))).toEqual([
      "The one chart",
      "Both charts",
      "All 95 charts",
    ]);
    expect(categoryHeading("charts", 95)).toBe("95 React charts");
    expect(categoryHeading("ai", 1)).toBe("1 React chat and AI component");
  });

  it("are there for every category with something drawn in it", () => {
    for (const { category, id } of items.filter(isDrawn)) expect(hasWords(category), id).toBe(true);
    expect(hasWords("toString")).toBe(false);
  });

  it("belong to a category that exists, and lead with a whole sentence", () => {
    for (const [id, { lead }] of Object.entries(categoryWords)) {
      expect(categories).toHaveProperty(id);
      expect(lead, id).toMatch(/^[A-Z].*\.$/);
    }
  });
});

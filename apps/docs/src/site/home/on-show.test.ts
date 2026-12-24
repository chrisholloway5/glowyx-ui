import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { numberWord, onShow } from "./on-show.ts";

const form = readFileSync(join(import.meta.dirname, "reorder-form.tsx"), "utf8");

describe("what the order form is made of", () => {
  it("names components that the form holds, and that have a page", () => {
    const missing = onShow
      // Button draws the Spinner, and `toast` is what the page's Toaster shows.
      .filter(({ title }) => title !== "Spinner" && title !== "Toast")
      .filter(({ title }) => !new RegExp(`<${title.replaceAll(" ", "")}\\b`).test(form))
      .map(({ title }) => title);
    expect(missing).toEqual([]);
    expect(form).toContain("toast.success(");
    expect(form).toContain("loading={");
    expect(onShow.map(({ href }) => href)).toContain("/docs/components/number-field/");
  });

  it("says how many in a word", () => {
    expect(numberWord(onShow.length)).toBe("Sixteen");
    expect([numberWord(12), numberWord(20)]).toEqual(["Twelve", "Twenty"]);
    expect(() => numberWord(21)).toThrow("No word for 21");
  });
});

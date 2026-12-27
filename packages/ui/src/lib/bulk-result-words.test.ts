import { describe, expect, it } from "vitest";
import { bulkResultWords } from "./bulk-result-words.js";

const verb = { done: "changed", failed: "couldn’t be changed" };
const summary = (done: number, skipped: number, failed: number) =>
  bulkResultWords.summary(
    { done: String(done), skipped: String(skipped), failed: String(failed) },
    { done, skipped, failed },
    verb,
  );

describe("bulkResultWords", () => {
  it("names only what there is in the heading", () => {
    expect(summary(337, 4, 12)).toBe("337 changed, 4 left out, 12 couldn’t be changed");
    expect(summary(0, 0, 12)).toBe("0 changed, 12 couldn’t be changed");
    expect(summary(0, 0, 0)).toBe("Nothing was done");
  });
});

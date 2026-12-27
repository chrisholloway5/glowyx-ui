import { describe, expect, it } from "vitest";
import { dryRunWords } from "./dry-run-words.js";

describe("dryRunWords", () => {
  it("makes one sentence of the counts", () => {
    const parts = [
      { kind: "add", count: 12, text: "12" },
      { kind: "remove", count: 3, text: "3" },
    ] as const;
    expect(dryRunWords.summary(parts)).toBe("Adds 12, removes 3");
  });
});

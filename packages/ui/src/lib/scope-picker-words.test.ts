import { describe, expect, it } from "vitest";
import { scopePickerWords } from "./scope-picker-words.js";

describe("scopePickerWords", () => {
  it("makes one sentence of what is chosen", () => {
    const sales = { name: "Sales", below: true };
    const porto = { name: "Porto", below: false };
    expect(scopePickerWords.sentence([sales], [porto], "12 people")).toBe(
      "Sales and all below, except Porto: 12 people",
    );
    expect(scopePickerWords.sentence([porto], [], null)).toBe("Porto");
  });
});

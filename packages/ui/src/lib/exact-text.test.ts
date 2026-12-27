import { describe, expect, it } from "vitest";
import { exactText, looksLike } from "./exact-text.js";

describe("exactText", () => {
  it.each([
    ["plain", "plain", '"plain"'],
    ["two words", "two words", '"two words"'],
    ["", "", '""'],
    [" before", '" before"', '" before"'],
    ["after ", '"after "', '"after "'],
    ["two  blanks", '"two  blanks"', '"two  blanks"'],
    ["a\nb", '"a\\nb"', '"a\\nb"'],
    // A language that needs such a sign inside its words keeps it, until it makes a difference.
    ["می\u200cخواهم", "می\u200cخواهم", '"می\\u200cخواهم"'],
    ["1\u00a0000", "1\u00a0000", '"1\\u00a0000"'],
    ['say "no"', 'say "no"', '"say \\"no\\""'],
  ])("%j", (text, alone, alike) => {
    expect(exactText(text, false)).toBe(alone);
    expect(exactText(text, true)).toBe(alike);
  });

  it("knows which texts look the same", () => {
    for (const other of ["key ", "\tkey", "k\u200bey", "\ufeffkey", "\uff4bey"]) {
      expect(looksLike("key", other), JSON.stringify(other)).toBe(true);
    }
    expect(looksLike("a b", "a\u00a0\n b")).toBe(true);
    expect(looksLike("key", "Key")).toBe(false);
    expect(looksLike("a b", "ab")).toBe(false);
  });
});

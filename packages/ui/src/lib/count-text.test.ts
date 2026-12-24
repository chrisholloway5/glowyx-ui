import { afterEach, describe, expect, it, vi } from "vitest";
import { countText } from "./count-text.js";

afterEach(() => vi.unstubAllGlobals());

const family = "👨‍👩‍👧‍👦";

describe("countText", () => {
  it.each([
    ["", 0],
    ["Hello", 5],
    [family, 1],
    ["🇩🇪🇫🇷", 2],
    ["👍🏽", 1],
    ["é", 1],
    ["e\u0301", 1],
    ["नमस्ते", 3],
    ["a b\t", 4],
  ])("counts %j as people see it", (text, count) => {
    expect(countText(text)).toBe(count);
  });

  it("counts a line break once, however it is written", () => {
    for (const unit of ["characters", "code-units", "bytes"] as const) {
      expect(countText("one\r\ntwo\r\n", unit)).toBe(8);
      expect(countText("one\ntwo\n", unit)).toBe(8);
    }
    expect(countText("é\r\né")).toBe(3);
  });

  it("counts JavaScript's length and the bytes of UTF-8", () => {
    expect(countText(family, "code-units")).toBe(11);
    expect(countText(family, "bytes")).toBe(25);
    expect(countText("Grüße €", "bytes")).toBe(11);
  });

  it.each([
    ["", 0],
    ["  \n ", 0],
    ["Don't stop, it's 3.14 – really!", 5],
    ["これは日本語です", 4],
    ["สวัสดีครับ", 2],
  ])("counts the words of %j", (text, count) => {
    expect(countText(text, "words")).toBe(count);
  });

  it("gives plain ASCII the count the segmenter gives", () => {
    let seed = 7;
    const random = (below: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % below;
    };
    const segmenter = new Intl.Segmenter("en");
    for (let run = 0; run < 500; run++) {
      const text = Array.from({ length: random(40) }, () =>
        String.fromCharCode(random(6) ? random(128) : [10, 13][random(2)] || 10),
      ).join("");
      const slow = [...segmenter.segment(text)].length;
      expect(countText(text), JSON.stringify(text)).toBe(slow);
    }
  });

  it("falls back to code points and spaces without a segmenter", () => {
    vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    expect(countText("👍 ok")).toBe(4);
    expect(countText("one – two, three", "words")).toBe(3);
  });

  it("takes a locale, a list or an Intl.Locale", () => {
    for (const locale of ["th", ["ja", "en"], new Intl.Locale("de")]) {
      expect(countText("zwei Wörter", "words", locale)).toBe(2);
    }
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { codeOf, letterCheck, letterLines, lettersOf, sampleOf } from "./font-specimen-letters.js";

describe("lettersOf", () => {
  it("gives the alphabet of the script that a font is made for", () => {
    expect(lettersOf(["letters"], undefined).join("")).toBe(
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
    );
    const greek = lettersOf(["letters"], ["Greek", "Latin"]);
    expect(greek).toHaveLength(24 + 25);
    expect(lettersOf(["letters"], ["Hebrew"])).toHaveLength(27);
    expect(lettersOf(["letters"], ["Arabic"])).toContain("ض");
    expect(lettersOf(["letters"], ["Thai"])[0]).toBe("ก");
  });

  it("takes the signs of the sentence where there are thousands", () => {
    expect(lettersOf(["letters"], ["Simplified Chinese"]).slice(0, 3)).toEqual(["人", "生", "而"]);
  });

  it("takes a text for its letters, each once and with their accents", () => {
    expect(lettersOf(["figures", "0ge\u0301 g"], undefined).slice(-2)).toEqual(["g", "e\u0301"]);
    expect(lettersOf(["toString"], undefined)).toHaveLength(7);
  });

  it("has no sign twice, and none of arithmetic among the accents", () => {
    expect(lettersOf(["accents"], undefined)).not.toContain("×");
    expect(lettersOf(["punctuation"], undefined)).toContain("×");
  });
});

it("names a letter by its code, and one of two parts by both", () => {
  expect(codeOf("g")).toBe("U+0067");
  expect(codeOf("e\u0301")).toBe("U+0065 U+0301");
  expect(codeOf("𝔸")).toBe("U+1D538");
});

it("finds words for a script, and Latin ones for a script that has none here", () => {
  expect(sampleOf(["Arabic", "Latin"])).toMatchObject({ lang: "ar", dir: "rtl" });
  expect(sampleOf(["Khmer", "Latin"])).toMatchObject({ lang: "en", dir: "ltr" });
  expect(sampleOf(undefined).lang).toBe("en");
});

/** A canvas on which every font draws a letter as wide as its own number says. */
function drawWith(fonts: Record<string, (letter: string) => number | undefined>) {
  vi.stubGlobal("CanvasRenderingContext2D", class {});
  const pen = {
    font: "",
    measureText(letter: string) {
      const names = pen.font.replace("200px ", "").split(", ");
      let width = letter === "\u{10FFFD}" ? 99 : undefined;
      for (const name of names) width ??= fonts[name.replaceAll('"', "")]?.(letter);
      return { width: width ?? 0, actualBoundingBoxAscent: letter === "x" ? 100 : 140 };
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as never);
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("letterCheck", () => {
  const serif = (letter: string) => (letter === "ሀ" ? 7 : 50);
  const monospace = (letter: string) => (letter === "ሀ" ? 7 : 60);

  it("tells a letter that the font has from one that another font lends", () => {
    drawWith({ serif, monospace, Own: (letter) => (/[a-zH]/.test(letter) ? 40 : undefined) });
    const has = letterCheck('"Own", Georgia, serif', false);
    expect(has?.("g")).toBe(true);
    expect(has?.("ő")).toBe(false);
    // Both of the others take this one from a third font.
    expect(has?.("ሀ")).toBe(false);
  });

  it("believes a font that is itself the browser's serif", () => {
    drawWith({ serif, monospace, Times: serif });
    expect(letterCheck("Times", false)?.("g")).toBe(true);
  });

  it("looks at all fonts of a stack", () => {
    drawWith({ serif, monospace, One: () => undefined, Two: () => 30 });
    expect(letterCheck("One, Two, sans-serif", true)?.("g")).toBe(true);
  });

  it("says nothing about a font that isn't there, or without a canvas", () => {
    expect(letterCheck("Own", false)).toBeNull();
    expect(letterLines("Own")).toBeNull();
    drawWith({ serif, monospace });
    expect(letterCheck("Own", false)).toBeNull();
  });
});

it("measures the small and the capital letters", () => {
  drawWith({ Own: () => 40 });
  expect(letterLines("Own")).toEqual({ xHeight: 0.5, capitals: 0.7 });
});

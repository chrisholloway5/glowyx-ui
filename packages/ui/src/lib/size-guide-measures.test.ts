import { describe, expect, it } from "vitest";
import {
  endsOf,
  findSize,
  inchesOf,
  readLength,
  type SizeGuideRange,
  type SizeGuideSize,
  splitInches,
  writeInches,
} from "./size-guide-measures.js";

const sizesOf = (
  measures: Record<string, readonly (SizeGuideRange | null)[]>,
  names = ["S", "M", "L", "XL"],
): SizeGuideSize[] =>
  names.map((id, index) => ({
    id,
    labels: { INT: id },
    measures: Object.fromEntries(
      Object.entries(measures).map(([name, all]) => [name, all[index] ?? null]),
    ),
  }));

const written = (sizes: SizeGuideSize[], measure = "chest") =>
  inchesOf(sizes, measure).map((ends) => ends?.map((end) => writeInches(end)).join(" to "));

describe("inches", () => {
  it("are written as people read them", () => {
    const texts = [37.5, 37, 0.5, 36.875, 1200.25].map((inches) => writeInches(inches, "en"));
    expect(texts).toEqual(["37½", "37", "½", "36⅞", "1,200¼"]);
    expect(splitInches(95 / 2.54)).toEqual({ whole: 37, eighths: 3 });
  });

  it("are rounded to halves: 95 cm is 37½", () => {
    expect(written(sizesOf({ chest: [90, 95, 100, 106] }))).toEqual([
      "35½ to 35½",
      "37½ to 37½",
      "39½ to 39½",
      "41½ to 41½",
    ]);
  });

  it("leave no gap between ranges, and don't overlap", () => {
    for (const chest of [
      [
        [88, 92],
        [92, 96],
        [96, 102],
        [102, 110],
      ],
      [
        [86, 89],
        [90, 93],
        [94, 97],
        [98, 101],
      ],
    ] as const) {
      const all = inchesOf(sizesOf({ chest }), "chest");
      for (const [index, ends] of all.slice(1).entries()) expect(ends?.[0]).toBe(all[index]?.[1]);
      for (const ends of all) expect(ends?.[1]).toBeGreaterThan(ends?.[0] as number);
    }
  });

  it("are finer where two sizes would come out the same, as in shoes", () => {
    const foot = [23, 23.5, 24.1, 24.7];
    const all = inchesOf(sizesOf({ foot }), "foot").map((ends) => ends?.[0]);
    expect(all).toEqual([9, 9.25, 9.5, 9.75]);
  });

  it("don't become finer for sizes that are the same anyway", () => {
    expect(written(sizesOf({ chest: [80, 80, 82, null] }))).toEqual([
      "31½ to 31½",
      "31½ to 31½",
      "32½ to 32½",
      undefined,
    ]);
  });
});

describe("endsOf", () => {
  it("takes millimetres, and ends the wrong way round", () => {
    const [size] = sizesOf({ foot: [[245, 240]], chest: [Number.NaN] }) as [SizeGuideSize];
    expect(endsOf(size, "foot", "mm")).toEqual([24, 24.5]);
    expect(endsOf(size, "chest")).toBeNull();
    expect(endsOf(size, "waist")).toBeNull();
  });
});

describe("readLength", () => {
  it.each([
    ["95", 95],
    ["95 cm", null],
    ["37.5", 37.5],
    ["37½", 37.5],
    ["37 ½", 37.5],
    ["37 1/2", 37.5],
    ["37-3/4", 37.75],
    ["½", 0.5],
    ["1/2", 0.5],
    ["37 3/2", null],
    ["", null],
    ["0", null],
    ["-4", null],
    ["wide", null],
  ])("reads %j as %j", (text, length) => {
    expect(readLength(text, "en")).toBe(length);
  });

  it("reads a long row of spaces at once", () => {
    const began = performance.now();
    expect(readLength(" ".repeat(100_000), "en")).toBeNull();
    expect(readLength(`37${" ".repeat(100_000)}½`, "en")).toBe(37.5);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("reads a comma where the language writes one", () => {
    expect(readLength("37,5", "de")).toBe(37.5);
  });
});

describe("findSize", () => {
  const sizes = sizesOf({
    chest: [
      [88, 92],
      [93, 97],
      [98, 102],
      [103, 108],
    ],
    waist: [74, 79, 84, 90],
    sleeve: [64, 64, 66, 66],
  });
  const find = (lengths: Record<string, number>, fit?: "close" | "regular" | "loose") => {
    const answer = findSize(sizes, lengths, fit);
    return answer && [answer.reason, answer.size, answer.between];
  };

  it("finds the size that all measures agree on", () => {
    expect(find({ chest: 95 })).toEqual(["fits", "M", null]);
    expect(find({ chest: 95, waist: 80 })).toEqual(["fits", "M", null]);
    expect(find({ chest: 95, waist: 80 }, "close")).toEqual(["fits", "M", null]);
    expect(find({ chest: 95 }, "loose")).toEqual(["fits", "L", null]);
    expect(find({ chest: 105 }, "loose")).toEqual(["fits", "XL", null]);
  });

  it("names both sizes when a measure lies between them", () => {
    expect(find({ chest: 97.5 })).toEqual(["between", "L", ["M", "L"]]);
    expect(find({ chest: 97.5 }, "close")).toEqual(["between", "M", ["M", "L"]]);
    expect(find({ waist: 81.5 }, "loose")).toEqual(["between", "L", ["M", "L"]]);
    // Near to the middle of a size it is that size.
    expect(find({ waist: 80 })).toEqual(["fits", "M", null]);
    expect(find({ waist: 83 })).toEqual(["fits", "L", null]);
  });

  it("is between two that share an end", () => {
    const shared = sizesOf({
      chest: [
        [88, 92],
        [92, 96],
      ],
    });
    expect(findSize(shared, { chest: 92 })).toMatchObject({
      reason: "between",
      between: ["S", "M"],
    });
  });

  it("doesn't hide that measures point to different sizes", () => {
    const answer = findSize(sizes, { chest: 95, waist: 84 });
    expect(answer).toEqual({
      reason: "differs",
      size: "L",
      between: ["M", "L"],
      matches: [
        { measure: "chest", sizes: ["M"], between: false, outside: null },
        { measure: "waist", sizes: ["L"], between: false, outside: null },
      ],
    });
    expect(find({ chest: 95, waist: 84 }, "close")).toEqual(["differs", "M", ["M", "L"]]);
  });

  it("says when a measure is outside of the table", () => {
    expect(findSize(sizes, { chest: 130, waist: 84 })).toMatchObject({
      reason: "outside",
      size: null,
      matches: [
        { measure: "chest", sizes: [], outside: "above" },
        { measure: "waist", sizes: ["L"], outside: null },
      ],
    });
    expect(find({ waist: 60 })).toEqual(["outside", null, null]);
    // Half a step below the first number is still the first size.
    expect(find({ waist: 72 })).toEqual(["fits", "S", null]);
  });

  it("asks for more when a measure is the same in several sizes", () => {
    expect(find({ sleeve: 64 })).toEqual(["unclear", null, null]);
    expect(find({ sleeve: 64, chest: 95 })).toEqual(["fits", "M", null]);
  });

  it("needs a length, and a measure that the table has", () => {
    expect(findSize(sizes, {})).toBeNull();
    expect(findSize(sizes, { chest: null, waist: 0 })).toBeNull();
    expect(findSize(sizes, { neck: 40 })).toBeNull();
    expect(findSize([], { chest: 95 })).toBeNull();
  });
});

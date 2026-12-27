import { describe, expect, it } from "vitest";
import { type BarcodeFormat, checkDigit, encodeBarcode } from "./barcode-encode.js";

/*
 * A reader, written from the standards' side and with tables of its own: a mistake in the encoder's
 * tables shows here. It throws when a sign isn't known or a sum is wrong.
 */

const runs = (bars: string) => (bars.match(/1+|0+/g) ?? []).map((run) => run.length);
const known = <Value>(value: Value | undefined, what: string): Value => {
  if (value === undefined) throw new Error(`Not known: ${what}`);
  return value;
};

/** EAN and UPC, as modules: the right half is the left one turned over, and G is that read backwards. */
const L = "0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011".split(
  " ",
);
const R = L.map((sign) => sign.replace(/./g, (bit) => (bit === "0" ? "1" : "0")));
const G = R.map((sign) => [...sign].reverse().join(""));
const firstDigits = "LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL".split(
  " ",
);

function readEan(bars: string): string {
  const half = (bars.length - 11) / 2;
  expect([bars.slice(0, 3), bars.slice(3 + half, 8 + half), bars.slice(-3)]).toEqual([
    "101",
    "01010",
    "101",
  ]);
  let sets = "";
  const left = (bars.slice(3, 3 + half).match(/.{7}/g) ?? []).map((sign) => {
    const set = L.includes(sign) ? L : G;
    sets += set === L ? "L" : "G";
    return set.indexOf(sign);
  });
  const right = (bars.slice(8 + half, -3).match(/.{7}/g) ?? []).map((sign) => R.indexOf(sign));
  expect([...left, ...right]).not.toContain(-1);
  const first = half === 42 ? String(firstDigits.indexOf(sets)) : "";
  return first + [...left, ...right].join("");
}

/** Nine bits for each sign of Code 39, bars and gaps in turns, 1 for a wide one. The last is the star. */
const code39 = [
  0x034, 0x121, 0x061, 0x160, 0x031, 0x130, 0x070, 0x025, 0x124, 0x064, 0x109, 0x049, 0x148, 0x019,
  0x118, 0x058, 0x00d, 0x10c, 0x04c, 0x01c, 0x103, 0x043, 0x142, 0x013, 0x112, 0x052, 0x007, 0x106,
  0x046, 0x016, 0x181, 0x0c1, 0x1c0, 0x091, 0x190, 0x0d0, 0x085, 0x184, 0x0c4, 0x0a8, 0x0a2, 0x08a,
  0x02a, 0x094,
];

function readCode39(bars: string): string {
  const widths = runs(bars);
  let text = "";
  for (let at = 0; at < widths.length; at += 10) {
    const sign = widths
      .slice(at, at + 9)
      .reduce((bits, width) => bits * 2 + (width > 1 ? 1 : 0), 0);
    // A thin gap parts two signs.
    expect(widths[at + 9] ?? 1).toBe(1);
    text += known(
      "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*"[code39.indexOf(sign)],
      sign.toString(2),
    );
  }
  expect(text).toMatch(/^\*[^*]*\*$/);
  return text.slice(1, -1);
}

function readItf(bars: string): string {
  const widths = runs(bars);
  expect(widths.slice(0, 4)).toEqual([1, 1, 1, 1]);
  expect(widths.slice(-3)).toEqual([3, 1, 1]);
  const signs = widths.slice(4, -3);
  let text = "";
  for (let at = 0; at < signs.length; at += 10) {
    for (const start of [at, at + 1]) {
      const wide = [0, 1, 2, 3, 4].filter((step) => signs[start + step * 2] === 3);
      expect(wide).toHaveLength(2);
      // The five places stand for 1, 2, 4, 7 and nothing. 4 and 7 together are 0.
      text += wide.reduce((sum, place) => sum + known([1, 2, 4, 7, 0][place], "place"), 0) % 11;
    }
  }
  return text;
}

/** The 106 signs of Code 128, eleven modules each, as hexadecimal numbers. */
const code128 =
  "6cc66c66649848c44c4c84c446464864462459c4dc4ce5cc4ec4e667265c64e6e467476e74c72c7267647347326d86c663651845844658846846268862862" +
  "25b858e46e5d85c647677668e62e6e86e26ee75874671676876271a77a64278a53050c4b048642c4265905844d04c24344326126507ba61447a53c4bc49e5e" +
  "44f44f27a47947926de6f67b657851e45e5e85e27a87a25de5ee75e7ae68469069c";
const signs128 = (code128.match(/.{3}/g) ?? []).map((sign) =>
  Number.parseInt(sign, 16).toString(2),
);

function codesOf(bars: string): number[] {
  expect(bars.slice(-13)).toBe("1100011101011");
  const codes = (bars.slice(0, -13).match(/.{11}/g) ?? []).map((sign) => signs128.indexOf(sign));
  expect(codes).not.toContain(-1);
  const sum = codes.slice(0, -1).reduce((before, code, at) => before + code * (at || 1), 0);
  expect(codes.at(-1)).toBe(sum % 103);
  return codes.slice(0, -1);
}

function readCode128(bars: string): string {
  const [start, ...codes] = codesOf(bars);
  let set = known({ 103: "A", 104: "B", 105: "C" }[start ?? 0], `start ${start}`);
  let text = "";
  for (const code of codes) {
    const next = { 99: "C", 100: "B", 101: "A" }[code];
    if (next && next !== set && !(set === "C" && code === 99)) set = next;
    else if (set === "C") text += String(code).padStart(2, "0");
    else text += String.fromCharCode(code + 32);
  }
  return text;
}

const read = (bars: string, format: BarcodeFormat): string => {
  if (format === "code-128") return readCode128(bars);
  if (format === "code-39") return readCode39(bars);
  return format === "itf-14" ? readItf(bars) : readEan(bars);
};

/** The same numbers in each run. */
function dice(seed: number) {
  let state = seed;
  return (sides: number) => {
    state = (state * 48271) % 2147483647;
    return state % sides;
  };
}

describe("encodeBarcode", () => {
  it.each<[BarcodeFormat, string]>([
    ["ean-13", "4006381333931"],
    ["ean-13", "9783161484100"],
    ["ean-8", "73513537"],
    ["itf-14", "15400141288763"],
    ["code-39", "SHELF A-12"],
    ["code-39", "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%"],
    ["code-128", "PJJ123C"],
    ["code-128", "00340434161094042557"],
    ["code-128", Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)).join("")],
  ])("is read again as %s: %s", (format, value) => {
    const { bars, text } = encodeBarcode(value, format);
    expect(text).toBe(value);
    expect(bars).toMatch(/^1[01]*1$/);
    expect(read(bars, format)).toBe(value);
  });

  it("writes a UPC-A as the EAN-13 with a 0 before it", () => {
    const { bars, text } = encodeBarcode("036000291452", "upc-a");
    expect(text).toBe("036000291452");
    expect(bars).toBe(encodeBarcode("0036000291452", "ean-13").bars);
    expect(read(bars, "upc-a")).toBe("0036000291452");
  });

  it("reads every first digit of an EAN-13, and a hundred numbers of each length", () => {
    const roll = dice(7);
    for (const [format, length] of [
      ["ean-13", 13],
      ["ean-8", 8],
      ["itf-14", 14],
    ] as const) {
      for (let turn = 0; turn < 100; turn += 1) {
        const others =
          String(turn % 10) + Array.from({ length: length - 2 }, () => roll(10)).join("");
        const { bars, text } = encodeBarcode(others, format);
        expect(text.slice(0, -1)).toBe(others);
        expect(read(bars, format)).toBe(text);
      }
    }
  });

  it("says how wide the code and its empty edges are, as the standards have them", () => {
    const sizes = (value: string, format: BarcodeFormat) => {
      const { bars, quiet } = encodeBarcode(value, format);
      return [bars.length, ...quiet];
    };
    expect(sizes("4006381333931", "ean-13")).toEqual([95, 11, 7]);
    expect(sizes("73513537", "ean-8")).toEqual([67, 7, 7]);
    expect(sizes("036000291452", "upc-a")).toEqual([95, 9, 9]);
    expect(sizes("15400141288763", "itf-14")).toEqual([135, 10, 10]);
    expect(sizes("A", "code-39")).toEqual([47, 10, 10]);
    expect(sizes("A", "code-128")).toEqual([46, 10, 10]);
  });

  it("changes the set of a Code 128 for digits, where that makes it shorter", () => {
    const codes = (value: string) => codesOf(encodeBarcode(value).bars);
    // 105 starts in the set of pairs, 104 in that of letters. 99 and 100 change between them.
    expect(codes("1234")).toEqual([105, 12, 34]);
    expect(codes("123456A")).toEqual([105, 12, 34, 56, 100, 33]);
    expect(codes("A123456B")).toEqual([104, 33, 99, 12, 34, 56, 100, 34]);
    expect(codes("AB123456")).toEqual([104, 33, 34, 99, 12, 34, 56]);
    expect(codes("AB12")).toEqual([104, 33, 34, 17, 18]);
    expect(codes("12AB")).toEqual([104, 17, 18, 33, 34]);
  });

  it("finds the shortest Code 128 for letters and digits in any order", () => {
    /** Goes every way at once, sign by sign, until one of them is at the end. */
    const least = (value: string): number => {
      let places = new Set(["0 B", "0 C"]);
      for (let signs = 1; ; signs += 1) {
        const next = new Set<string>();
        for (const place of places) {
          const [at, set] = [Number.parseInt(place, 10), place.slice(-1)];
          if (at === value.length) return signs;
          next.add(`${at} ${set === "B" ? "C" : "B"}`);
          if (set === "B") next.add(`${at + 1} B`);
          else if (/^\d\d/.test(value.slice(at))) next.add(`${at + 2} C`);
        }
        places = next;
      }
    };
    const roll = dice(11);
    for (let turn = 0; turn < 300; turn += 1) {
      const value = Array.from({ length: 1 + roll(24) }, () =>
        roll(3) ? String(roll(10)) : String.fromCharCode(65 + roll(58)),
      ).join("");
      expect(read(encodeBarcode(value).bars, "code-128")).toBe(value);
      expect(codesOf(encodeBarcode(value).bars), value).toHaveLength(least(value));
    }
  });

  it("takes a thousand letters, and as many digits", () => {
    for (const value of ["Ab".repeat(500), "1".repeat(1001)]) {
      expect(read(encodeBarcode(value).bars, "code-128")).toBe(value);
    }
  });

  it("adds a check digit, and refuses one that is wrong", () => {
    expect(encodeBarcode("400638133393", "ean-13").text).toBe("4006381333931");
    expect(encodeBarcode("7351353", "ean-8").text).toBe("73513537");
    expect(encodeBarcode("03600029145", "upc-a").text).toBe("036000291452");
    expect(encodeBarcode("1540014128876", "itf-14").text).toBe("15400141288763");
    expect(() => encodeBarcode("4006381333932", "ean-13")).toThrow(
      new RangeError(
        "A digit of 4006381333932 is wrong: if all others are right, the last one is 1.",
      ),
    );
  });

  it("notices every single digit that is wrong", () => {
    for (const [value, format] of [
      ["4006381333931", "ean-13"],
      ["73513537", "ean-8"],
      ["036000291452", "upc-a"],
      ["15400141288763", "itf-14"],
    ] as const) {
      for (let at = 0; at < value.length; at += 1) {
        const other = String((Number(value[at]) + 3) % 10);
        const wrong = value.slice(0, at) + other + value.slice(at + 1);
        expect(() => encodeBarcode(wrong, format), wrong).toThrow(RangeError);
      }
    }
  });

  it("leaves out spaces and hyphens between the digits of a number, and nothing else", () => {
    expect(encodeBarcode("978-3-16-148410-0", "ean-13").text).toBe("9783161484100");
    expect(encodeBarcode(" 4 006381 333931 ", "ean-13").text).toBe("4006381333931");
    expect(() => encodeBarcode("-400638133393", "ean-13")).toThrow('"-"');
    expect(encodeBarcode("12-34 ").text).toBe("12-34 ");
  });

  it.each<[string, BarcodeFormat | undefined, string]>([
    ["", undefined, "A barcode needs a value, and this one is empty."],
    [
      "Bücher für 3 €",
      undefined,
      'Code 128 has letters without accents, digits and the signs of a keyboard, and this value has "ü", "€".',
    ],
    ["a\tb", "code-128", '"\\t"'],
    ["مرحبا بك يا", "code-128", 'has "م", "ر", "ح", "ب", "ا".'],
    ["📦", "code-128", 'has "📦".'],
    [
      "shelf",
      "code-39",
      'Code 39 has capital letters, digits, spaces and - . $ / + %, and this value has "s", "h", "e", "l", "f".',
    ],
    ["A*B", "code-39", 'has "*".'],
    ["40063813339x", "ean-13", 'EAN-13 has only digits, and this value has "x".'],
    ["٤٠٠٦٣٨١٣٣٣٩٣١", "ean-13", 'EAN-13 has only digits, and this value has "٤"'],
    ["12345", "ean-13", "EAN-13 has 13 digits, or 12 without its check digit. This value has 5."],
    [" ", "upc-a", "UPC-A has 12 digits, or 11 without its check digit. This value has 0."],
    ["400638133393", "itf-14", "ITF-14 has 14 digits, or 13 without its check digit."],
    ["400638133393", "gtin" as BarcodeFormat, 'There is no barcode format "gtin".'],
  ])("says what is wrong with %j as %s", (value, format, message) => {
    let said: unknown;
    try {
      encodeBarcode(value, format);
    } catch (error) {
      said = error;
    }
    expect(said).toBeInstanceOf(RangeError);
    expect((said as RangeError).message.replaceAll("\u00a0", " ")).toContain(message);
  });
});

describe("checkDigit", () => {
  it("works out the last digit of a number, with or without the one it has", () => {
    expect(checkDigit("400638133393", "ean-13")).toBe("1");
    expect(checkDigit("4006381333939", "ean-13")).toBe("1");
    expect(checkDigit("978-0-306-40615", "ean-13")).toBe("7");
    expect(checkDigit("7351353", "ean-8")).toBe("7");
    expect(checkDigit("03600029145", "upc-a")).toBe("2");
    expect(checkDigit("1540014128876", "itf-14")).toBe("3");
    expect(checkDigit("0000000", "ean-8")).toBe("0");
  });

  it("refuses what isn't such a number", () => {
    expect(() => checkDigit("4006381", "ean-13")).toThrow(RangeError);
    expect(() => checkDigit("7351353A", "ean-8")).toThrow(RangeError);
  });
});

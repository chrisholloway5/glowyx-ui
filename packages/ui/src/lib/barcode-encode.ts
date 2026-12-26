/**
 * `code-128` for parcels, tickets and any other text, `ean-13`, `ean-8` and `upc-a` for products,
 * `itf-14` for cartons of them, `code-39` for older scanners.
 */
export type BarcodeFormat = "code-128" | "ean-13" | "ean-8" | "upc-a" | "code-39" | "itf-14";

/** The formats of numbers whose last digit is worked out from the others. */
type NumberFormat = Exclude<BarcodeFormat, "code-128" | "code-39">;

export interface EncodedBarcode {
  /** The code from left to right, one sign for the width of the thinnest bar: `1` is dark, `0` light. */
  bars: string;
  /** What a scanner reads: the value, with its check digit. */
  text: string;
  /** The empty edge that a scanner needs on the left and on the right, in widths of the thinnest bar. */
  quiet: readonly [left: number, right: number];
}

/*
 * The standards are ISO/IEC 15417 (Code 128), 15420 (EAN and UPC), 16388 (Code 39) and 16390 (ITF).
 * All tables hold widths, which are dark and light in turns.
 */

/** How many digits a number has, with the check digit. */
const lengths: Record<NumberFormat, number> = {
  "ean-13": 13,
  "ean-8": 8,
  "upc-a": 12,
  "itf-14": 14,
};

/** EAN and UPC, 0 to 9. */
const eanDigits = "3211222121221411113212311114131212133112";
/** Which of the six digits on the left are mirrored, as bits: so an EAN-13 says its first digit. */
const mirrored = [0, 11, 13, 14, 19, 25, 28, 21, 22, 26];

/** Two of five are wide: the bars or the gaps of ITF, and the bars of Code 39. 0 to 9. */
const twoOfFive = "11331311131311333111113133131113311111333113113131";
const code39Signs = "1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ-. *$/+%";

/** Code 128, 0 to 105. */
const code128Signs =
  "212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222" +
  "123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321" +
  "232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121" +
  "313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224" +
  "111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111" +
  "111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113" +
  "114311411113411311113141114131311141411131211412211214211232";

/** The sign at a place of one of these tables. */
const signAt = (table: string, at: number, width: number) =>
  table.slice(at * width, (at + 1) * width);

/** The letters that a format hasn't got, each once, for a message. */
const strangers = (value: string, allowed: RegExp) =>
  [...new Set([...value].filter((sign) => !allowed.test(sign)))]
    .slice(0, 5)
    .map((sign) => JSON.stringify(sign))
    .join(", ");

/** The digits of a number that may lack its last one. Spaces and hyphens between them are left out. */
function digitsOf(value: string, format: NumberFormat): string {
  const length = lengths[format];
  // It may come from a database.
  if (!length) throw new RangeError(`There is no barcode format ${JSON.stringify(format)}.`);
  const digits = value.trim().replace(/(\d)[ -](?=\d)/g, "$1");
  const name = format.toUpperCase();
  const wrong = strangers(digits, /\d/);
  if (wrong) throw new RangeError(`${name} has only digits, and this value has ${wrong}.`);
  if (digits.length !== length && digits.length !== length - 1) {
    throw new RangeError(
      `${name} has ${length} digits, or ${length - 1} without its check digit. This value has ${digits.length}.`,
    );
  }
  return digits;
}

/**
 * The last digit of a product's number, which shows a scanner that it has read the others right. Give it
 * the number without that digit, or with one that isn't sure.
 *
 * @example checkDigit("400638133393", "ean-13") // "1"
 */
export function checkDigit(value: string, format: NumberFormat): string {
  const others = digitsOf(value, format).slice(0, lengths[format] - 1);
  // From the right every other digit counts three times.
  const sum = [...others].reduceRight(
    (before, digit, at) => before + Number(digit) * ((others.length - at) % 2 ? 3 : 1),
    0,
  );
  return String((sum * 9) % 10);
}

function code128(text: string): string {
  const sign = String.fromCharCode;
  // The shortest ways to write what comes behind a letter: for a scanner that stands in the set B, which
  // has all letters, and in C, which has pairs of digits. From the end, so that each is known when needed.
  let [inB, inC, later] = ["", "", ""];
  for (let at = text.length - 1; at >= 0; at -= 1) {
    const two = text.slice(at, at + 2);
    const letter = sign(text.charCodeAt(at) - 32) + inB;
    const pair = /^\d\d$/.test(two) ? sign(Number(two)) + later : undefined;
    later = inC;
    // 99 and 100 change the set.
    inB = pair && pair.length + 1 < letter.length ? sign(99) + pair : letter;
    inC = pair ?? sign(100) + letter;
  }
  const codes = [...(inC.length < inB.length ? sign(105) + inC : sign(104) + inB)].map((it) =>
    it.charCodeAt(0),
  );
  const sum = codes.reduce((before, code, at) => before + code * Math.max(1, at), 0);
  return `${[...codes, sum % 103].map((code) => signAt(code128Signs, code, 6)).join("")}2331112`;
}

function code39(text: string): string {
  // A star at both ends says where it starts and that it ends.
  const signs = [...`*${text}*`].map((sign) => {
    const at = code39Signs.indexOf(sign);
    // Four signs have three wide gaps and no wide bar. All others have one wide gap.
    const special = at > 39;
    const bars = special ? "11111" : signAt(twoOfFive, (at + 1) % 10, 5);
    const other = special ? 43 - at : Math.floor(at / 10 + 1) % 4;
    // The fifth gap parts it from the next sign.
    return [...bars]
      .map((bar, gap) => bar + (gap < 4 && (gap === other) !== special ? 3 : 1))
      .join("");
  });
  return signs.join("").slice(0, -1);
}

/** Pairs of digits: the first is in the bars, the second in the gaps between them. */
const itf = (digits: string) =>
  `1111${digits.replace(/../g, (pair) => {
    const gaps = signAt(twoOfFive, Number(pair[1]), 5);
    return [...signAt(twoOfFive, Number(pair[0]), 5)]
      .map((bar, at) => bar + gaps.charAt(at))
      .join("");
  })}311`;

function ean(digits: string): string {
  const turned = digits.length === 13 ? (mirrored[Number(digits[0])] ?? 0) : 0;
  // The first of 13 digits isn't drawn: how the next six are drawn says which it is.
  const drawn = [...digits.slice(digits.length % 2)].map((digit, at) => {
    const sign = signAt(eanDigits, Number(digit), 4);
    return at < 6 && (turned >> (5 - at)) & 1 ? [...sign].reverse().join("") : sign;
  });
  const half = drawn.length / 2;
  return `111${drawn.slice(0, half).join("")}11111${drawn.slice(half).join("")}111`;
}

/**
 * The bars of a value, to draw them yourself or to know how wide a code will be. A product's number gets
 * its check digit when it has none. Throws a RangeError that says what is wrong with a value.
 */
export function encodeBarcode(value: string, format: BarcodeFormat = "code-128"): EncodedBarcode {
  let text = value;
  let widths: string;
  let quiet: EncodedBarcode["quiet"] = [10, 10];
  if (value === "") throw new RangeError("A barcode needs a value, and this one is empty.");
  if (format === "code-128") {
    const wrong = strangers(value, /^[ -~]$/);
    if (wrong) {
      throw new RangeError(
        `Code 128 has letters without accents, digits and the signs of a keyboard, and this value has ${wrong}.`,
      );
    }
    widths = code128(value);
  } else if (format === "code-39") {
    const wrong = strangers(value, /^[\dA-Z. $/+%-]$/);
    if (wrong) {
      throw new RangeError(
        `Code 39 has capital letters, digits, spaces and -\u00a0.\u00a0$\u00a0/\u00a0+\u00a0%, and this value has ${wrong}.`,
      );
    }
    widths = code39(value);
  } else {
    const digits = digitsOf(value, format);
    const last = checkDigit(digits, format);
    const others = digits.slice(0, lengths[format] - 1);
    text = others + last;
    if (digits.length === text.length && digits !== text) {
      throw new RangeError(
        `A digit of ${digits} is wrong: if all others are right, the last one is ${last}.`,
      );
    }
    widths = format === "itf-14" ? itf(text) : ean(format === "upc-a" ? `0${text}` : text);
    if (format === "ean-13") quiet = [11, 7];
    else if (format === "ean-8") quiet = [7, 7];
    else if (format === "upc-a") quiet = [9, 9];
  }
  const bars = widths.replace(/./g, (width, at) => (at % 2 ? "0" : "1").repeat(Number(width)));
  return { bars, text, quiet };
}

/** What people type and paste into a field: numbers, money, phone numbers, times, colours, schedules. */
import { converter } from "culori";
import * as fc from "fast-check";
import { expect } from "vitest";
import {
  type AnyColor,
  contrastRatio,
  convertColor,
  formatColor,
  parseColor,
} from "../../src/lib/color-math.js";
import { type CronSchedule, formatCron, parseCron } from "../../src/lib/cron.js";
import {
  asciiDigits,
  compareDecimals,
  formatDecimal,
  parseDecimal,
  roundDecimal,
} from "../../src/lib/decimal-text.js";
import { formatDuration, parseDuration } from "../../src/lib/duration-format.js";
import { formatClock, parseClock } from "../../src/lib/media-time.js";
import { fromMinor, percentOff, splitMoney, sumMoney, toMinor } from "../../src/lib/money.js";
import { cleanPhone, readPhone } from "../../src/lib/phone-entry.js";
import { formatPhoneNumber, isPossiblePhone, parsePhone } from "../../src/lib/phone-number.js";
import { phoneHref } from "../../src/lib/place-facts.js";
import { applyMask, caretAfter, isMaskComplete, unmask } from "../../src/lib/text-mask.js";
import { holds, reads, textOf } from "./fuzz.js";

const locales = [
  "en",
  "de",
  "fr",
  "pl",
  "de-CH",
  "en-IN",
  "ar-EG",
  "fa",
  "hi",
  "ja",
  "pt-BR",
  "sv",
];
const locale = fc.constantFrom(...locales);

const digits = (maxLength: number, minLength = 1) =>
  fc.string({ unit: fc.constantFrom(..."0123456789"), minLength, maxLength });
/** A decimal as the library writes it, of any length. */
const decimal = fc
  .tuple(fc.boolean(), fc.oneof(digits(3), digits(25)), fc.oneof(fc.constant(""), digits(12)))
  .map(([negative, whole, rest]) => {
    const integer = whole.replace(/^0+(?=\d)/, "");
    const sign = negative && /[1-9]/.test(integer + rest) ? "-" : "";
    return `${sign}${integer}${rest && `.${rest}`}`;
  });

const numbers = [
  ..."0123456789.,' -+()€$ek",
  "\u00a0",
  "\u202f",
  "٣",
  "１",
  "٫",
  "EUR",
  "Fr.",
  "−",
];
reads("parseDecimal", numbers, (text) => {
  for (const each of ["en", "de", "ar-EG"]) {
    const value = parseDecimal(text, each);
    if (value !== null) expect(value).toMatch(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/);
  }
});
holds("parseDecimal reads what formatDecimal writes", [decimal, locale], (value, locale) => {
  expect(parseDecimal(formatDecimal(value, { locale }), locale)).toBe(value);
});
holds(
  "parseDecimal reads money as formatDecimal writes it",
  [decimal, locale, fc.constantFrom("EUR", "USD", "JPY", "CHF", "INR", "SEK", "KWD", "PLN")],
  (value, locale, currency) => {
    const read = parseDecimal(formatDecimal(value, { locale, currency }), locale);
    expect(read).not.toBeNull();
    expect(compareDecimals(read ?? "0", value)).toBe(0);
  },
);
holds("asciiDigits turns every digit into the one it is", [fc.nat(), locale], (value, locale) => {
  const text = new Intl.NumberFormat(locale, { useGrouping: false }).format(value);
  expect(asciiDigits(text)).toBe(String(value));
});
holds(
  "roundDecimal goes to the nearest, and halves away from zero",
  [decimal, fc.nat(14)],
  (value, places) => {
    const scale = (text: string) => {
      const [whole = "", rest = ""] = text.split(".");
      return BigInt(whole.replace("-", "") + rest.padEnd(14, "0"));
    };
    const rounded = roundDecimal(value, places);
    const step = BigInt(10) ** BigInt(14 - places);
    const [exact, near] = [scale(value), scale(rounded)];
    expect(near % step).toBe(BigInt(0));
    const off = near - exact;
    expect(off * BigInt(2) <= step && off * BigInt(2) > -step).toBe(true);
  },
);
holds("compareDecimals puts decimals in one order", [decimal, decimal, decimal], (a, b, c) => {
  expect(compareDecimals(a, a)).toBe(0);
  expect(compareDecimals(a, b) + compareDecimals(b, a)).toBe(0);
  if (compareDecimals(a, b) <= 0 && compareDecimals(b, c) <= 0)
    expect(compareDecimals(a, c)).toBeLessThanOrEqual(0);
});

const cents = fc.integer({ min: -1e12, max: 1e12 });
const currency = fc.constantFrom("EUR", "JPY", "KWD", "USD");
holds("toMinor and fromMinor go there and back", [cents, currency], (minor, currency) => {
  expect(toMinor(fromMinor(minor, currency), currency)).toBe(minor);
});
holds(
  "splitMoney loses no cent and is fair",
  [
    cents,
    fc.oneof(fc.integer({ min: 1, max: 40 }), fc.array(fc.nat(50), { minLength: 1, maxLength: 9 })),
    currency,
  ],
  (minor, parts, currency) => {
    if (Array.isArray(parts)) fc.pre(parts.some((weight) => weight > 0));
    const split = splitMoney(fromMinor(minor, currency), parts, currency);
    expect(sumMoney(split, currency)).toBe(fromMinor(minor, currency));
    const weights = Array.isArray(parts) ? parts : new Array<number>(parts).fill(1);
    const all = weights.reduce((sum, weight) => sum + weight, 0);
    for (const [i, part] of split.entries()) {
      const fair = (minor / all) * (weights[i] ?? 0);
      expect(Math.abs(toMinor(part, currency) - fair)).toBeLessThan(1.001);
    }
  },
);
holds("percentOff never promises too much", [fc.nat(1e9), fc.nat(1e9)], (now, was) => {
  const off = percentOff(now, was);
  if (now >= was) expect(off).toBeNull();
  else if (off !== null) {
    expect(BigInt(off) * BigInt(was) <= BigInt(100) * BigInt(was - now)).toBe(true);
    expect(BigInt(off + 1) * BigInt(was) > BigInt(100) * BigInt(was - now)).toBe(true);
  }
});

const phone = [..."0123456789+()-./ x", "00", "+49", "(0)", "tel:", "ext", "٣", ";ext=1", "+1"];
reads("parsePhone", phone, (text) => {
  for (const number of [parsePhone(text), parsePhone(text, "DE"), parsePhone(text, "US")])
    if (number) expect(number.value).toMatch(/^\+\d+$/);
});
reads("cleanPhone", [...phone, "Tel. ", "\n"], (text) => {
  for (const isPasted of [false, true]) {
    const clean = cleanPhone(text, isPasted);
    expect(cleanPhone(clean, isPasted)).toBe(clean);
    expect(readPhone(clean, "DE").value).toMatch(/^(?:\+\d+)?$/);
  }
});
reads("phoneHref", phone, (text) => {
  let href: string;
  try {
    href = phoneHref(text);
  } catch (error) {
    // It refuses what isn't one number, since a wrong link would call a stranger.
    if (error instanceof RangeError && error.message.endsWith("in digits")) return;
    throw error;
  }
  expect(href).toMatch(/^tel:[+*]?\d+(?:;ext=\d+)?$/);
  // It dials what stands there, but for a 0 in brackets.
  const plain = asciiDigits(text.normalize("NFKC"));
  if (!/[([]\s*0\s*[)\]]/.test(plain))
    expect(href.replace(/\D/g, "")).toBe(plain.replace(/\D/g, ""));
});
holds(
  "parsePhone reads whatever formatPhoneNumber writes",
  [
    fc.tuple(
      fc.constantFrom("+1", "+44", "+49", "+33", "+39", "+7", "+351", "+852", "+225"),
      digits(12, 4),
    ),
    fc.constantFrom("international" as const, "national" as const),
  ],
  ([code, rest], style) => {
    const number = parsePhone(code + rest);
    // Nobody's number begins as a call abroad does at home: 00, 011 in America, 8 10 in Russia.
    fc.pre(
      number?.isPossible === true &&
        number.country !== null &&
        isPossiblePhone(number.value) &&
        !/^(?:00|011|10)/.test(number.national),
    );
    if (!number?.country) return;
    const { value, country } = number;
    const text = formatPhoneNumber(value, { style, country });
    expect(parsePhone(text, country)?.value).toBe(value);
  },
);

const lengths = [
  ..."0123456789.,: -+",
  "h",
  "min",
  "PT",
  "M",
  "S",
  "d",
  "hours",
  "½",
  "and",
  "٣",
  "\n",
];
reads("parseDuration", lengths, (text) => {
  for (const locale of ["en", "de", "ar-EG", "ja"]) {
    const { value } = parseDuration(text, { locale });
    if (value !== undefined) expect(value).toBeGreaterThanOrEqual(0);
  }
});
holds(
  "parseDuration reads whatever formatDuration writes",
  [
    fc.oneof(fc.nat(100_000), fc.nat(100_000_000)),
    locale,
    fc.constantFrom("long", "short", "narrow", "clock", "iso"),
  ],
  (value, locale, style) => {
    const units = ["day", "hour", "minute", "second"] as const;
    const text = formatDuration(value, { locale, style, units });
    expect(parseDuration(text, { locale, units, unit: "second" })).toEqual({ value });
  },
);
reads("parseClock", lengths, parseClock);
holds("parseClock reads what formatClock writes", [fc.nat(1_000_000)], (seconds) => {
  expect(parseClock(formatClock(seconds))).toBe(seconds);
});

const colors = [
  ..."#0123456789abcdef(),./% -+e",
  ...["rgb(", "rgba(", "hsl(", "oklch(", "deg", "turn", "none", "red", "NaN", "1e999", "calc("],
];
reads("parseColor", colors, (text) => {
  const color = parseColor(text);
  if (!color) return;
  for (const part of [color.s, color.v, color.alpha]) {
    expect(part).toBeGreaterThanOrEqual(0);
    expect(part).toBeLessThanOrEqual(1);
  }
  expect(Number.isFinite(color.h)).toBe(true);
});
const byte = fc.nat(255);
const rgb = fc
  .record({ r: byte, g: byte, b: byte })
  .map((all): AnyColor => ({ ...all, space: "rgb", alpha: 1 }));
const hexOf = (color: AnyColor) => formatColor(color);
holds(
  "parseColor reads the same colour from every form that formatColor writes",
  [rgb, fc.constantFrom("hex", "rgb", "hsl", "oklch")],
  (color, format) => {
    expect(hexOf(parseColor(formatColor(color, format)) as AnyColor)).toBe(hexOf(color));
  },
);
const toOklch = converter("oklch");
holds("convertColor agrees with another library about OKLCH", [rgb], (color) => {
  const own = convertColor(color, "oklch");
  const other = toOklch(hexOf(color));
  expect(own.l).toBeCloseTo(other?.l ?? 0, 4);
  expect(own.c).toBeCloseTo(other?.c ?? 0, 4);
});
holds("contrastRatio is the same from both sides, from 1 to 21", [rgb, rgb], (a, b) => {
  const ratio = contrastRatio(a, b);
  expect(contrastRatio(b, a)).toBeCloseTo(ratio, 10);
  expect(ratio).toBeGreaterThanOrEqual(1);
  expect(ratio).toBeLessThanOrEqual(21.0001);
});

const cron = [
  ..."0123456789*/,-?L#W ",
  "MON",
  "jan",
  "@daily",
  "@",
  "\t",
  "1-5",
  "*/5",
  " * * * *",
];
/** Some numbers of a range, in order, or a star. */
const part = (min: number, max: number) =>
  fc.oneof(
    fc.constant(null),
    fc
      .uniqueArray(fc.integer({ min, max }), { minLength: 1, maxLength: max - min })
      .map((all) => all.sort((a, b) => a - b)),
  );
const schedule: fc.Arbitrary<CronSchedule> = fc.record({
  minute: part(0, 59),
  hour: part(0, 23),
  dayOfMonth: part(1, 31),
  month: part(1, 12),
  weekday: part(0, 6),
});
reads("parseCron", cron, (text) => {
  const { schedule } = parseCron(text);
  // What it takes for a schedule it can write, and that is the same schedule.
  if (schedule) expect(parseCron(formatCron(schedule)).schedule).toEqual(schedule);
});
holds("parseCron reads whatever formatCron writes", [schedule], (schedule) => {
  expect(parseCron(formatCron(schedule))).toEqual({ schedule });
});

const mask = fc.constantFrom(
  "00/00/0000",
  "aa00 0000[ 0000]",
  "+49 000 000",
  "(***) \\0-00",
  "a-0-*",
);
holds(
  "applyMask and unmask agree",
  [mask, textOf([..."0123456789", ..."abzÄ", ..."/-+() ", "٣"], 20)],
  (mask, typed) => {
    const raw = unmask(mask, typed);
    const { text, raw: kept, complete } = applyMask(mask, raw);
    expect(raw.startsWith(kept) || kept.length <= raw.length).toBe(true);
    // What a masked field shows is what it holds, also after a second look.
    expect(applyMask(mask, unmask(mask, text)).text).toBe(text);
    expect(isMaskComplete(mask, kept)).toBe(complete);
    // Some letters are two characters long, and the caret can't stand between them.
    let count = 0;
    for (const char of ["", ...kept]) {
      count += char.length;
      const caret = caretAfter(text, count, mask);
      expect(caret).toBeGreaterThanOrEqual(0);
      expect(caret).toBeLessThanOrEqual(text.length);
      expect(unmask(mask, text.slice(0, caret))).toHaveLength(count);
    }
  },
);

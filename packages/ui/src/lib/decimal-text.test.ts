import { describe, expect, it, vi } from "vitest";
import {
  asciiDigits,
  compareDecimals,
  decimalParts,
  formatDecimal,
  parseDecimal,
  roundDecimal,
} from "./decimal-text.js";

const locales = ["en-US", "de-DE", "de-CH", "fr-FR", "en-IN", "ar-EG", "ja-JP"];

describe("parseDecimal", () => {
  it.each([
    // What each locale writes.
    ["1,234.50", "en-US", "1234.50"],
    ["1.234,50", "de-DE", "1234.50"],
    ["1'234.50", "de-CH", "1234.50"],
    ["1’234.50", "de-CH", "1234.50"],
    ["1\u202f234,50", "fr-FR", "1234.50"],
    ["12,34,567.5", "en-IN", "1234567.5"],
    ["١٬٢٣٤٫٥٠", "ar-EG", "1234.50"],
    ["１，２３４．５", "ja-JP", "1234.5"],
    ["۱۲٫۵", "fa-IR", "12.5"],
    ["१२.५", "hi-IN", "12.5"],
    // Two separators, or one that can't be grouping, say it themselves.
    ["1.234,50", "en-US", "1234.50"],
    ["1,234.50", "de-DE", "1234.50"],
    ["1 234,567", "en-US", "1234.567"],
    ["12,5", "en-US", "12.5"],
    ["12.5", "de-DE", "12.5"],
    ["1.2345", "de-DE", "1.2345"],
    ["0.125", "de-DE", "0.125"],
    ["1234.567", "de-DE", "1234.567"],
    ["1.234.567", "en-US", "1234567"],
    // One separator and three digits: the locale decides.
    ["1.234", "de-DE", "1234"],
    ["1.234", "en-US", "1.234"],
    ["1,234", "de-DE", "1.234"],
    ["1,234", "en-US", "1234"],
    ["1.234", "ar-EG", "1.234"],
    ["1٫234", "de-DE", "1.234"],
    // Signs.
    ["-5", "en-US", "-5"],
    ["\u22125", "sv-SE", "-5"],
    ["+5", "en-US", "5"],
    ["12.50-", "en-US", "-12.50"],
    ["(12.00)", "en-US", "-12.00"],
    ["$(12.00)", "en-US", "-12.00"],
    ["-0.00", "en-US", "0.00"],
    // Currencies.
    ["€ 12", "de-DE", "12"],
    ["12 EUR", "de-DE", "12"],
    ["12eur", "en-US", "12"],
    ["-$12", "en-US", "-12"],
    ["$-12", "en-US", "-12"],
    ["$12 USD", "en-US", "12"],
    ["R$ 12,50", "pt-BR", "12.50"],
    ["12,50 kr.", "da-DK", "12.50"],
    ["Fr.5", "de-CH", "5"],
    ["12,50 zł", "pl-PL", "12.50"],
    ["S/ 1,234.50", "es-PE", "1234.50"],
    // What people type, though Intl writes another sign.
    ["1,234円", "ja-JP", "1234"],
    ["1234元", "zh-CN", "1234"],
    ["5,000원", "ko-KR", "5000"],
    ["5.000 đ", "vi-VN", "5000"],
    ["5 TL", "tr-TR", "5"],
    // Loose ends.
    ["$.50", "en-US", "0.50"],
    ["US$.50", "en-US", "0.50"],
    [",5", "de-DE", "0.5"],
    ["5.", "en-US", "5"],
    ["1.234,", "de-DE", "1234"],
    ["12,-", "de-DE", "12"],
    ["12.– CHF", "de-CH", "12"],
    ["007", "en-US", "7"],
    ["  42\n", "en-US", "42"],
  ])("reads %j in %s as %s", (text, locale, value) => {
    expect(parseDecimal(text, locale)).toBe(value);
  });

  it.each([
    "",
    "  ",
    "-",
    ".",
    "€",
    "abc",
    "1e5",
    "12%",
    "5k",
    "5K",
    "5M",
    "5m",
    "5 Mio",
    "5 mln",
    "5 k€",
    "5 M$",
    "5 MM$",
    "3 kg",
    "5 L",
    "5 km",
    "5 KM",
    "5²",
    "1½",
    "--5",
    "-5-",
    "(-5)",
    "(5",
    "5)",
    "5+",
    "1 2",
    "1,23,45",
    "1,234,56",
    "1.234.567,89.1",
    "1.2.3",
    "12-34",
    "2026-12-24",
    "12:30",
    "0,123,456",
    ".1,234",
    "Infinity",
  ])("refuses %j", (text) => {
    for (const locale of locales) expect(parseDecimal(text, locale), locale).toBeNull();
  });

  it("works without a locale", () => {
    expect(parseDecimal("12.5")).toBe("12.5");
  });
});

describe("formatDecimal", () => {
  it("makes one formatter for a long column of numbers", () => {
    const made = vi.spyOn(Intl, "NumberFormat");
    const texts = Array.from({ length: 300 }, (_, at) =>
      formatDecimal(`${at}.5`, { locale: "sv-SE" }),
    );
    expect(texts.slice(0, 2)).toEqual(["0,5", "1,5"]);
    expect(made).toHaveBeenCalledTimes(1);
    // Other languages and digits get their own, also when there are very many.
    for (let digits = 0; digits < 101; digits++) {
      formatDecimal("1", { locale: "de", minimumFractionDigits: digits });
    }
    expect(formatDecimal("1.5", { locale: "en" })).toBe("1.5");
    expect(formatDecimal("1.5", { locale: "sv-SE" })).toBe("1,5");
    made.mockRestore();
  });

  it("keeps every digit", () => {
    expect(formatDecimal("12345678901234567890.123456", { locale: "en-US" })).toBe(
      "12,345,678,901,234,567,890.123456",
    );
    expect(formatDecimal("1234.50", { locale: "de-DE" })).toBe("1.234,50");
  });

  it("writes money with its usual digits, and with more rather than another amount", () => {
    const usd = (value: string) => formatDecimal(value, { locale: "en-US", currency: "USD" });
    expect(["12", "12.5", "12.500", "0.125"].map(usd)).toEqual([
      "$12.00",
      "$12.50",
      "$12.50",
      "$0.125",
    ]);
    expect(formatDecimal("1234.00", { locale: "ja-JP", currency: "JPY" })).toBe("￥1,234");
    expect(formatDecimal("12.5", { locale: "en-US", currency: "HUF" })).toMatch(/12\.50$/);
  });

  it("writes a value with more digits than Intl takes", () => {
    const long = `0.${"1".repeat(150)}`;
    expect(formatDecimal(long, { locale: "en-US" })).toBe(`0.${"1".repeat(100)}`);
    expect(formatDecimal(long, { locale: "en-US", currency: "USD" })).toBe(`$0.${"1".repeat(100)}`);
  });

  it("follows the options", () => {
    const write = (value: string, options: object) =>
      formatDecimal(value, { locale: "en-US", ...options });
    expect(write("2.345", { maximumFractionDigits: 2 })).toBe("2.35");
    expect(write("2", { maximumFractionDigits: 2 })).toBe("2");
    expect(write("2", { minimumFractionDigits: 2 })).toBe("2.00");
    expect(write("19.99", { currency: "EUR", maximumFractionDigits: 0 })).toBe("€20");
    expect(write("1234", { useGrouping: false })).toBe("1234");
    expect(write("5", { signDisplay: "always" })).toBe("+5");
    expect(write("5", { currency: "EUR", currencyDisplay: "code" })).toBe("EUR\u00a05.00");
    expect(write("-0.001", { maximumFractionDigits: 2 })).toBe("0");
    expect(write("-0.001", { currency: "USD", maximumFractionDigits: 2 })).toBe("$0.00");
  });

  it("writes nothing for what isn't a decimal", () => {
    for (const value of ["", "abc", "1,5", "NaN"]) expect(formatDecimal(value)).toBe("");
  });

  it("writes what parseDecimal reads back", () => {
    const values = ["0", "0.05", "1234.5", "-1234.56", "1234567.891", "-98765432109876543210.12"];
    const more = ["sv-SE", "da-DK", "pl-PL", "pt-BR", "ar-AE", "fa-IR", "bg-BG", "es-PE", "he-IL"];
    for (const locale of [...locales, ...more]) {
      for (const value of values) {
        expect(parseDecimal(formatDecimal(value, { locale }), locale), locale).toBe(value);
        for (const currency of [
          "EUR",
          "USD",
          "CHF",
          "EGP",
          "SEK",
          "DKK",
          "PLN",
          "AED",
          "BRL",
          "ZAR",
          "HUF",
        ]) {
          for (const currencyDisplay of ["symbol", "narrowSymbol", "code"] as const) {
            const text = formatDecimal(value, { locale, currency, currencyDisplay });
            const back = parseDecimal(text, locale);
            expect(back && compareDecimals(back, value), `${locale} ${text}`).toBe(0);
          }
        }
      }
    }
  });
});

describe("roundDecimal", () => {
  it.each([
    ["2.345", 2, "2.35"],
    ["-2.345", 2, "-2.35"],
    ["1.005", 2, "1.01"],
    ["2.344999", 2, "2.34"],
    ["9.999", 2, "10.00"],
    ["1.5", 0, "2"],
    ["0.4", 0, "0"],
    ["-0.004", 2, "0.00"],
    ["2", 2, "2.00"],
    ["0.05", 1, "0.1"],
    ["99999999999999999999.995", 2, "100000000000000000000.00"],
  ])("makes %s with %i digits %s", (value, digits, rounded) => {
    expect(roundDecimal(value, digits)).toBe(rounded);
  });

  it("refuses what it can't round", () => {
    expect(() => roundDecimal("1,5", 2)).toThrow('"1,5" isn\'t a decimal');
    expect(() => roundDecimal("1.5", -1)).toThrow(RangeError);
  });
});

describe("compareDecimals", () => {
  it.each([
    ["1.5", "1.50", 0],
    ["-0", "0", 0],
    ["9", "10", -1],
    ["-9", "-10", 1],
    ["0.1", "0.09", 1],
    ["12345678901234567890.1", "12345678901234567890.2", -1],
  ])("compares %s with %s: %i", (a, b, order) => {
    expect(compareDecimals(a, b)).toBe(order);
  });
});

describe("decimalParts", () => {
  it("takes a decimal apart", () => {
    expect(decimalParts("-1234.50")).toEqual({ negative: true, integer: "1234", fraction: "50" });
    expect(decimalParts("-0.0")).toEqual({ negative: false, integer: "0", fraction: "0" });
    for (const value of ["", ".5", "5.", "+5", "1,5"]) expect(decimalParts(value)).toBeNull();
    expect(decimalParts("007")?.integer).toBe("7");
    expect(decimalParts("000")?.integer).toBe("0");
  });

  it("refuses a very long text at once", () => {
    const start = performance.now();
    expect(decimalParts(`${"0".repeat(100_000)}x`)).toBeNull();
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("asciiDigits", () => {
  it("knows the digits of every script", () => {
    expect(asciiDigits("０９ ٠٩ ۰۹ ०९ ๐๙ 𝟎𝟗𝟘𝟡 x")).toBe("09 09 09 09 09 0909 x");
  });
});

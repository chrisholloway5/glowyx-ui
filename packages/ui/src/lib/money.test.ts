import { describe, expect, it, vi } from "vitest";
import {
  formatMoney,
  formatMoneyRange,
  fromMinor,
  minorDigits,
  multiplyMoney,
  percentOff,
  splitMoney,
  sumMoney,
  taxIn,
  toMinor,
} from "./money.js";

const euros = { currency: "EUR", locale: "en-US" };

describe("whole cents", () => {
  it("have the digits of ISO 4217, not those of the browser", () => {
    expect(["EUR", "eur", "HUF", "IDR", "JPY", "KWD", "CLF"].map(minorDigits)).toEqual([
      2, 2, 2, 2, 0, 3, 4,
    ]);
  });

  it("are read by the currency", () => {
    expect(fromMinor(500, "JPY")).toBe("500");
    expect(fromMinor(500, "HUF")).toBe("5.00");
    expect(fromMinor(500, "KWD")).toBe("0.500");
    expect(fromMinor(-5, "EUR")).toBe("-0.05");
    expect(fromMinor(-0, "EUR")).toBe("0.00");
  });

  it("are read by a provider's own digits", () => {
    expect(fromMinor(500, "HUF", 0)).toBe("500");
    expect(toMinor(500, "ISK", 2)).toBe(50_000);
  });

  it("come from amounts without the errors of a float", () => {
    expect(toMinor(19.99, "EUR")).toBe(1999);
    expect(toMinor("1.10", "USD")).toBe(110);
    expect(toMinor(1.1 * 3, "USD")).toBe(330);
    expect(toMinor(1.005, "USD")).toBe(101);
    expect(toMinor(-1.005, "USD")).toBe(-101);
    expect(toMinor(1e-7, "USD")).toBe(0);
  });

  it("are refused when they aren't exact", () => {
    expect(() => toMinor("90071992547409.93", "EUR")).toThrow(RangeError);
    expect(() => fromMinor(19.99, "EUR")).toThrow("isn't a whole number of cents");
  });
});

describe("sums", () => {
  it("add 0.1 and 0.2 to exactly 0.30", () => {
    expect(sumMoney([0.1, 0.2], "EUR")).toBe("0.30");
    expect(sumMoney(["12345678901234567.89", 0.01], "EUR")).toBe("12345678901234567.90");
    expect(sumMoney(["10.00", "-10"], "EUR")).toBe("0.00");
    expect(sumMoney([], "EUR")).toBe("0.00");
    expect(sumMoney([], "JPY")).toBe("0");
  });

  it("round once, at the end", () => {
    expect(sumMoney(["0.004", "0.004"], "EUR")).toBe("0.01");
    expect(multiplyMoney("0.0149", 100, "USD")).toBe("1.49");
  });

  it("multiply by weights and lengths", () => {
    expect(multiplyMoney(19.9, 0.335, "EUR")).toBe("6.67");
    expect(multiplyMoney("1.10", 3, "EUR")).toBe("3.30");
    expect(multiplyMoney("19.90", "-1", "EUR")).toBe("-19.90");
    expect(multiplyMoney("19.90", 0, "EUR")).toBe("0.00");
  });

  it("throw for what isn't an amount or a currency", () => {
    for (const wrong of ["", "abc", "1,50", Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => sumMoney([wrong], "EUR")).toThrow(TypeError);
    }
    expect(() => sumMoney([1], "euro")).toThrow('"euro" isn\'t a currency');
    expect(() => sumMoney([1], "EUR", 1.5)).toThrow(RangeError);
  });
});

describe("splitMoney", () => {
  it("loses no cent", () => {
    expect(splitMoney("100.00", 3, "EUR")).toEqual(["33.34", "33.33", "33.33"]);
    expect(splitMoney(0.02, 3, "EUR")).toEqual(["0.01", "0.01", "0.00"]);
    expect(splitMoney(100, 3, "JPY")).toEqual(["34", "33", "33"]);
    expect(splitMoney(5, 1, "EUR")).toEqual(["5.00"]);
  });

  it("goes by weights, and gives nothing for a weight of 0", () => {
    expect(splitMoney("10.00", [2, 1, 0], "EUR")).toEqual(["6.67", "3.33", "0.00"]);
    expect(splitMoney("10.00", [1, 2], "EUR")).toEqual(["3.33", "6.67"]);
    expect(splitMoney("0.01", [0, 1, 1], "EUR")).toEqual(["0.00", "0.01", "0.00"]);
    expect(splitMoney("10.00", ["0.5", 1.5], "EUR")).toEqual(["2.50", "7.50"]);
  });

  it("splits a refund as it split the payment", () => {
    expect(splitMoney("-100.00", 3, "EUR")).toEqual(["-33.34", "-33.33", "-33.33"]);
    expect(splitMoney("-0.01", 2, "EUR")).toEqual(["-0.01", "0.00"]);
  });

  it("refuses parts that can't be", () => {
    for (const parts of [0, -1, 1.5, Number.NaN, [], [0, 0], [2, -1]]) {
      expect(() => splitMoney(10, parts, "EUR")).toThrow(RangeError);
    }
  });
});

describe("percentOff", () => {
  it("never promises more than there is", () => {
    expect(percentOff(80.1, 100)).toBe(19);
    expect(percentOff("70.00", "100.00")).toBe(30);
    expect(percentOff(0, 100)).toBe(100);
  });

  it("is null without a saving worth a per cent", () => {
    expect(percentOff(100, 80)).toBeNull();
    expect(percentOff(80, 80)).toBeNull();
    expect(percentOff(99.5, 100)).toBeNull();
    expect(percentOff(0, 0)).toBeNull();
  });
});

describe("taxIn", () => {
  it("finds the tax inside a price", () => {
    expect(taxIn(119, 19, "EUR")).toBe("19.00");
    expect(taxIn("9.99", "5.5", "EUR")).toBe("0.52");
    expect(taxIn("-119.00", 19, "EUR")).toBe("-19.00");
    expect(taxIn(1100, 10, "JPY")).toBe("100");
    expect(taxIn(50, 0, "EUR")).toBe("0.00");
    expect(() => taxIn(50, -1, "EUR")).toThrow(RangeError);
  });
});

describe("formatMoney", () => {
  it("writes the whole price as the locale does", () => {
    expect(formatMoney("1234.5", euros)).toBe("€1,234.50");
    expect(formatMoney(1234.5, { currency: "EUR", locale: "de-DE" })).toBe("1.234,50\u00a0€");
    expect(formatMoney(5, { ...euros, currencyDisplay: "code", signDisplay: "always" })).toBe(
      "+EUR\u00a05.00",
    );
  });

  it("has the currency's digits, or yours", () => {
    expect(formatMoney(500, { currency: "HUF", locale: "en-US" })).toBe("HUF\u00a0500.00");
    expect(formatMoney(500, { currency: "HUF", locale: "en-US", digits: 0 })).toBe("HUF\u00a0500");
    expect(formatMoney("0.0149", { ...euros, digits: 4 })).toBe("€0.0149");
  });

  it("leaves out cents that are zero, and only those", () => {
    const trim = { ...euros, trimZeros: true };
    expect(["20.00", 19.5, 19.999, 0].map((amount) => formatMoney(amount, trim))).toEqual([
      "€20",
      "€19.50",
      "€20",
      "€0",
    ]);
  });

  it("loses no digit of a long amount", () => {
    expect(formatMoney("12345678901234567.89", euros)).toBe("€12,345,678,901,234,567.89");
  });

  it("writes no narrow space, and no minus before a zero", () => {
    const french = formatMoney(1234567.5, { currency: "EUR", locale: "fr-FR" });
    expect(french).toBe("1\u00a0234\u00a0567,50\u00a0€");
    expect(formatMoney(-0.001, euros)).toBe("€0.00");
    expect(formatMoney(-0, euros)).toBe("€0.00");
  });

  it("is empty for what isn't an amount or a currency", () => {
    for (const wrong of [Number.NaN, "", "abc"]) expect(formatMoney(wrong, euros)).toBe("");
    expect(formatMoney(5, { currency: "€" })).toBe("");
    expect(formatMoney(null as unknown as number, euros)).toBe("");
  });

  it("makes a formatter once, and keeps a hundred at most", () => {
    const made = vi.spyOn(Intl, "NumberFormat");
    const priceIn = (digits: number, locale: string) =>
      formatMoney(5, { currency: "NOK", locale, digits });
    for (let count = 0; count < 60; count++) priceIn(2, "nb-NO");
    expect(made).toHaveBeenCalledTimes(1);
    const locales = ["en-US", "de-DE", "fr-FR", "sv-SE", "da-DK", "fi-FI"];
    for (const locale of locales)
      for (let digits = 0; digits < 17; digits++) priceIn(digits, locale);
    made.mockClear();
    priceIn(2, "nb-NO");
    expect(made).toHaveBeenCalledTimes(1);
    made.mockRestore();
  });
});

describe("formatMoneyRange", () => {
  it("writes both ends, with the same digits", () => {
    expect(formatMoneyRange(20, 35, euros)).toMatch(/^€20\.00\s–\s€35\.00$/);
    const trim = { ...euros, trimZeros: true };
    expect(formatMoneyRange(20, 35, trim)).toMatch(/^€20\s–\s€35$/);
    expect(formatMoneyRange(20, 35.5, trim)).toMatch(/^€20\.00\s–\s€35\.50$/);
  });

  it("is one price when both ends look the same", () => {
    expect(formatMoneyRange(3, "3.001", euros)).toBe("€3.00");
    expect(formatMoneyRange(3, "", euros)).toBe("");
  });
});

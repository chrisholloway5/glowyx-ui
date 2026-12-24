import { describe, expect, it } from "vitest";
import { formatCost, formatElapsed, formatTokens } from "./format-usage.js";

/** With plain spaces: Intl writes some that don't break. */
const plain = (text: string) => text.replace(/\s/g, " ");
const en = { locale: "en-US" };
const de = { locale: "de-DE" };

const nothing = [null, undefined, Number.NaN, Number.POSITIVE_INFINITY];

describe("formatTokens", () => {
  it.each([
    [0, "0"],
    [-0, "0"],
    [-12, "0"],
    [1, "1"],
    [840, "840"],
    [999.6, "1K"],
    [1000, "1K"],
    [12_840, "12.8K"],
    [999_960, "1M"],
    [1_250_000, "1.3M"],
  ])("writes %d as %s", (tokens, text) => {
    expect(formatTokens(tokens, en)).toBe(text);
  });

  it("has words for a screen reader, and other languages", () => {
    expect(formatTokens(12_840, { ...en, long: true })).toBe("12.8 thousand");
    expect(plain(formatTokens(1_250_000, { ...de, long: true }))).toBe("1,3 Millionen");
    expect(plain(formatTokens(1_250_000, { locale: "fr-FR" }))).toBe("1,3 M");
  });

  it.each(nothing)("writes a dash for %s", (tokens) => {
    expect(formatTokens(tokens, en)).toBe("—");
    expect(formatTokens(tokens, { ...en, unknown: "not counted" })).toBe("not counted");
  });
});

describe("formatElapsed", () => {
  it.each([
    [0, "0s"],
    [-0, "0s"],
    [-5000, "0s"],
    [0.4, "<1s"],
    [999, "<1s"],
    [1000, "1s"],
    [4999, "4s"],
    [59_999, "59s"],
    [60_000, "1m"],
    [72_000, "1m 12s"],
    [3_599_999, "59m 59s"],
    [3_600_000, "1h"],
    [7_530_000, "2h 5m"],
    [86_399_999, "23h 59m"],
    [97_200_000, "1d 3h"],
  ])("writes %d ms as %s", (ms, text) => {
    expect(plain(formatElapsed(ms, en))).toBe(text);
  });

  it("has words that know one from many", () => {
    const long = (ms: number) => plain(formatElapsed(ms, { ...en, long: true }));
    expect(long(1000)).toBe("1 second");
    expect(long(72_000)).toBe("1 minute 12 seconds");
    expect(long(121_000)).toBe("2 minutes 1 second");
    expect(long(400)).toBe("less than 1 second");
    expect(plain(formatElapsed(72_000, { ...de, long: true }))).toMatch(/1 Minute.*12 Sekunden/);
  });

  it("takes your own words for what is less than a second", () => {
    const lessThan = (least: string) => `unter ${least}`;
    const text = formatElapsed(400, { ...de, long: true, lessThan });
    expect(plain(text)).toBe("unter 1 Sekunde");
  });

  it.each(nothing)("writes a dash for %s", (ms) => {
    expect(formatElapsed(ms, en)).toBe("—");
  });
});

describe("formatCost", () => {
  it.each([
    [0, "$0.00"],
    [-0, "$0.00"],
    [0.0004, "$0.0004"],
    [0.0042, "$0.0042"],
    [0.00426, "$0.0043"],
    [0.0123, "$0.012"],
    [0.01, "$0.01"],
    [0.0099999, "$0.01"],
    [0.1, "$0.10"],
    [0.256, "$0.26"],
    [0.996, "$1.00"],
    [1.3, "$1.30"],
    [1234.5, "$1,234.50"],
    [0.000001, "$0.000001"],
    [0.0000004, "<$0.000001"],
    [-0.0042, "-$0.0042"],
    ["0.0042", "$0.0042"],
    ["4.2e-3", "$0.0042"],
    ["4.2E-7", "<$0.000001"],
    ["12345678901234567.89", "$12,345,678,901,234,567.89"],
  ])("writes %s as %s", (amount, text) => {
    expect(formatCost(amount, "USD", en)).toBe(text);
  });

  it("knows how many digits each currency has", () => {
    expect(plain(formatCost(12, "JPY", { locale: "ja-JP" }))).toMatch(/^[¥￥]12$/);
    expect(plain(formatCost(0.42, "JPY", { locale: "en-US" }))).toBe("¥0.42");
    expect(plain(formatCost(0.0042, "EUR", de))).toBe("0,0042 €");
  });

  it("has words for a screen reader", () => {
    expect(formatCost(0.0042, "USD", { ...en, long: true })).toBe("0.0042 US dollars");
    expect(formatCost(1e-9, "USD", { ...en, long: true })).toBe("less than 0.000001 US dollars");
  });

  it.each([...nothing, "", " ", "free"])("writes a dash for %j", (amount) => {
    expect(formatCost(amount, "USD", en)).toBe("—");
  });
});

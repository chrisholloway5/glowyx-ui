import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  callingCodes,
  countryCodes,
  countryCurrency,
  countryName,
  currencyCodes,
  currencyDigits,
  currencyName,
  sortByName,
} from "./region-data.js";

afterEach(() => vi.unstubAllGlobals());

describe("the codes", () => {
  it("are the 249 of ISO 3166-1 and Kosovo, and the browser knows each", () => {
    expect(countryCodes).toHaveLength(250);
    expect([...countryCodes].sort()).toEqual(countryCodes);
    const names = countryCodes.map((code) => countryName(code, "en"));
    expect(names.filter((name) => /^[A-Z]{2}$/.test(name))).toEqual([]);
    expect(new Set(names).size).toBe(250);
  });

  it("have a calling code each", () => {
    expect(Object.keys(callingCodes)).toEqual(countryCodes);
    for (const code of countryCodes) expect(callingCodes[code]).toMatch(/^[1-9]\d{0,2}$/);
    expect([callingCodes.DE, callingCodes.CA, callingCodes.KZ, callingCodes.XK]).toEqual([
      "49",
      "1",
      "7",
      "383",
    ]);
  });

  it("have a currency each, but for Antarctica", () => {
    expect(countryCodes.filter((code) => countryCurrency(code) === null)).toEqual(["AQ"]);
    expect([countryCurrency("DE"), countryCurrency("JP"), countryCurrency("BG")]).toEqual([
      "EUR",
      "JPY",
      "EUR",
    ]);
    expect(currencyCodes).toContain("GBP");
    expect(new Set(currencyCodes).size).toBe(currencyCodes.length);
    expect(currencyCodes.filter((code) => currencyName(code, "en") === code)).toEqual([]);
  });

  it("bring no names, and stay small", () => {
    const source = readFileSync(join(import.meta.dirname, "region-data.ts"), "utf8");
    const data = source.slice(source.indexOf("{"), source.indexOf("}"));
    expect(data).not.toMatch(/[a-z]/);
    expect(source.length).toBeLessThan(10_000);
    expect(gzipSync(source).length).toBeLessThan(4_000);
  });
});

describe("names", () => {
  it("come in the language asked for", () => {
    expect(["en", "de", "ja"].map((locale) => countryName("DE", locale))).toEqual([
      "Germany",
      "Deutschland",
      "ドイツ",
    ]);
    expect(currencyName("JPY", "de")).toBe("Japanischer Yen");
  });

  it("are the code when nobody knows it", () => {
    for (const code of ["QQ", "x", ""]) expect(countryName(code, "en")).toBe(code);
    for (const code of ["QQQ", "€"]) expect(currencyName(code, "en")).toBe(code);
    vi.stubGlobal("Intl", { ...Intl, DisplayNames: undefined });
    expect(countryName("DE", "en")).toBe("DE");
  });
});

describe("currencyDigits", () => {
  it.each([
    ["EUR", 2],
    ["JPY", 0],
    ["KWD", 3],
    ["CLF", 4],
    ["HUF", 2],
    ["IDR", 2],
  ])("follows ISO 4217 for %s: %i", (code, digits) => {
    expect(currencyDigits(code)).toBe(digits);
  });
});

describe("sortByName", () => {
  it("sorts as the language does", () => {
    const codes = ["ZW", "AT", "PL", "NO"] as const;
    expect(sortByName(codes, "de")).toEqual(["NO", "AT", "PL", "ZW"]);
    expect(sortByName(codes, "en")).toEqual(["AT", "NO", "PL", "ZW"]);
    // Swedish has Ö after Z.
    expect(sortByName(["AT", "ZW"], "sv")).toEqual(["ZW", "AT"]);
  });

  it("puts the first ones on top, once, and only those in the list", () => {
    expect(sortByName(["DE", "AT", "FR"], "en", { first: ["FR", "FR", "GB" as "FR"] })).toEqual([
      "FR",
      "AT",
      "DE",
    ]);
  });

  it("sorts by the names given, and leaves the list alone", () => {
    const codes = ["AT", "DE"] as const;
    expect(sortByName(codes, "en", { names: { DE: "Aaa" } })).toEqual(["DE", "AT"]);
    expect(codes).toEqual(["AT", "DE"]);
  });

  it("sorts currencies too", () => {
    expect(sortByName(["USD", "GBP", "EUR"], "en")).toEqual(["GBP", "EUR", "USD"]);
  });
});

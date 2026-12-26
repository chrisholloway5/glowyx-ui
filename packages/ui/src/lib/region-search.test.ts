import { describe, expect, it, vi } from "vitest";
import {
  type CountryCode,
  type CurrencyCode,
  countryCodes,
  countryName,
  currencyCodes,
  currencyName,
  sortByName,
} from "./region-data.js";
import { regionSearch } from "./region-search.js";

const countries = (locale = "en") =>
  regionSearch<CountryCode>("country", sortByName(countryCodes, locale), (code) =>
    countryName(code, locale),
  );
const currencies = () =>
  regionSearch<CurrencyCode>("currency", sortByName(currencyCodes, "en"), (code) =>
    currencyName(code, "en"),
  );

describe("regionSearch", () => {
  it.each([
    ["Germany", "DE"],
    ["germ", "DE"],
    ["DE", "DE"],
    ["+49", "DE"],
    ["0049", "DE"],
    ["Deutschland", "DE"],
    ["UK", "GB"],
    ["England", "GB"],
    ["Holland", "NL"],
    ["USA", "US"],
    ["u.s.", "US"],
    ["America", "US"],
    ["+1", "US"],
    ["turkey", "TR"],
    ["Saint Lucia", "LC"],
    ["St Lucia", "LC"],
    ["trinidad and", "TT"],
    ["cote d'iv", "CI"],
    ["Ivory", "CI"],
    ["aland", "AX"],
    ["日本", "JP"],
    ["Ελλαδα", "GR"],
  ])("finds %s first as %s", (typed, code) => {
    expect(countries().search(typed)[0]).toBe(code);
  });

  it("finds a country by its English and its own name on a page in a third language", () => {
    for (const typed of ["Allemagne", "Germany", "Deutschland", "de"]) {
      expect(countries("fr").search(typed)[0]).toBe("DE");
    }
  });

  it("puts names that begin with the text before those with a word that does", () => {
    const found = countries().search("gu");
    // Guam's own code is "GU".
    expect(found.slice(0, 3)).toEqual(["GU", "GP", "GT"]);
    expect(found).toContain("GF"); // French Guiana
    expect(found.indexOf("GF")).toBeGreaterThan(found.indexOf("GY"));
  });

  it("finds St. Lucia from the first two letters on", () => {
    for (const typed of ["st", "st.", "st. l", "sain"]) {
      expect(countries().search(typed)).toContain("LC");
    }
  });

  it("looks inside words only when nothing begins with the text", () => {
    expect(countries().search("man")).toEqual(["IM"]);
    expect(countries().search("erland")).toContain("CH");
    expect(countries().search("xyz")).toEqual([]);
    expect(countries().search("???")).toEqual([]);
  });

  it("gives all, as they came, for nothing", () => {
    expect(countries().search(" ")).toHaveLength(countryCodes.length);
  });

  it.each([
    ["euro", "EUR"],
    ["€", "EUR"],
    ["$", "USD"],
    ["¥", "JPY"],
    ["£", "GBP"],
    ["chf", "CHF"],
    ["yuan", "CNY"],
    ["Germany", "EUR"],
    ["Sweden", "SEK"],
  ])("finds the currency %s first as %s", (typed, code) => {
    expect(currencies().search(typed)[0]).toBe(code);
  });

  it("matches a whole name or a code, for what a browser fills in", () => {
    const { find } = countries();
    expect(["de", "Germany", "UNITED STATES", "Deutschland"].map(find)).toEqual([
      "DE",
      "DE",
      "US",
      "DE",
    ]);
    expect(["Germ", "", "+49", "Hamburg"].map(find)).toEqual(Array(4).fill(undefined));
  });

  // Intl's own name is "Hong Kong SAR China" but in Chromium, and nobody writes that.
  it("knows the short form of a name, in English and in the country's own language", () => {
    const { find, search } = countries();
    expect(["Hong Kong", "香港", "Macao", "Macau", "澳门", "Bosnia"].map(find)).toEqual([
      "HK",
      "HK",
      "MO",
      "MO",
      "MO",
      "BA",
    ]);
    expect(search("hong k")[0]).toBe("HK");
  });

  it("knows it in the visitor's languages too", () => {
    const languages = vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-AT", "fr"]);
    const { find } = countries("de");
    expect(["Hongkong", "Palästina", "Palestine"].map(find)).toEqual(["HK", "PS", "PS"]);
    languages.mockRestore();
  });

  // A browser fills in the code, and "RU" is short for the United Kingdom in Spanish.
  it.each([
    ["es", "RU", "GB"],
    ["id", "AS", "US"],
  ])("takes a code for its own country before a short name (%s, %s)", (language, code, other) => {
    const languages = vi.spyOn(navigator, "languages", "get").mockReturnValue([language]);
    const { find, search } = countries(language);
    expect(find(code)).toBe(code);
    expect(search(code).slice(0, 2)).toEqual([code, other]);
    languages.mockRestore();
  });
});

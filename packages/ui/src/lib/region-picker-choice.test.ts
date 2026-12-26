import { describe, expect, it } from "vitest";
import {
  currencySign,
  firstChoice,
  isSameChoice,
  languageName,
  moveToCountry,
  type RegionPickerRegion,
  regionOptions,
} from "./region-picker-choice.js";

const regions: RegionPickerRegion[] = [
  { country: "CH", languages: ["de", "fr"], currencies: ["CHF", "EUR"] },
  { country: "GB", languages: ["en"], currencies: ["GBP"] },
  { country: "CH", languages: ["it", "de"], currencies: ["CHF"] },
  { country: "BR", languages: ["pt-BR", "en-US"], currencies: ["BRL", "USD"] },
];

describe("regionOptions", () => {
  it("has each once, also for a country that comes twice", () => {
    expect(regionOptions(regions, "country")).toEqual(["CH", "GB", "BR"]);
    expect(regionOptions(regions, "language", "CH")).toEqual(["de", "fr", "it"]);
    expect(regionOptions(regions, "currency", "CH")).toEqual(["CHF", "EUR"]);
    expect(regionOptions(regions, "currency")).toEqual(["CHF", "EUR", "GBP", "BRL", "USD"]);
    // Where nothing is delivered, nobody is stuck with an empty list.
    expect(regionOptions(regions, "currency", "XX")).toEqual(regionOptions(regions, "currency"));
  });
});

describe("moveToCountry", () => {
  const value = { country: "CH", language: "en", currency: "EUR" };

  it("keeps language and currency when the new country has them", () => {
    const home = { country: "BR", language: "de", currency: "EUR" };
    expect(moveToCountry(regions, home, "CH")).toEqual({ ...home, country: "CH" });
  });

  it("takes the usual ones when it hasn't, and the same language in another form before that", () => {
    expect(moveToCountry(regions, value, "BR")).toEqual({
      country: "BR",
      language: "en-US",
      currency: "BRL",
    });
    expect(moveToCountry(regions, { ...value, language: "fr" }, "GB")).toEqual({
      country: "GB",
      language: "en",
      currency: "GBP",
    });
  });

  it("changes nothing else for a country that nobody described", () => {
    expect(moveToCountry(regions, value, "XX")).toEqual({ ...value, country: "XX" });
  });
});

describe("the names", () => {
  it("calls a language what its readers call it", () => {
    expect(languageName("de", "de")).toBe("Deutsch");
    expect(languageName("fr", "fr")).toBe("Français");
    expect(languageName("fr", "en")).toBe("French");
    expect(languageName("no way", "en")).toBe("no way");
  });

  it("knows the sign of a currency, and falls back to the code", () => {
    expect(currencySign("EUR", "en")).toBe("€");
    expect(currencySign("CHF", "en")).toBe("CHF");
    expect(currencySign("nothing", "en")).toBe("nothing");
  });
});

it("begins with the first region, or with nothing", () => {
  expect(firstChoice(regions)).toEqual({ country: "CH", language: "de", currency: "CHF" });
  expect(firstChoice([])).toEqual({ country: "", language: "", currency: "" });
  expect(isSameChoice(firstChoice(regions), firstChoice(regions))).toBe(true);
  expect(isSameChoice(firstChoice(regions), firstChoice([]))).toBe(false);
});

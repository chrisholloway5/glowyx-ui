import { describe, expect, it } from "vitest";
import { normalizeTaxId, taxIdCountry, taxIdFormat } from "./tax-id.js";

const eu = "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(
  " ",
);
const all = [...eu, ..."XI GB CH NO IS AU NZ IN CA MX BR".split(" ")];

describe("taxIdFormat", () => {
  it("knows the 27 countries of the EU and eleven more", () => {
    expect(eu).toHaveLength(27);
    for (const country of all) expect(taxIdFormat(country), country).not.toBeNull();
  });

  it.each(all)("has an example for %s that fits its own pattern and stays as it is", (country) => {
    const format = taxIdFormat(country);
    expect(format?.example).toMatch(format?.pattern as RegExp);
    expect(normalizeTaxId(format?.example ?? "", country)).toBe(format?.example);
  });

  it("wants EL for Greece, by either of its codes", () => {
    expect(taxIdFormat("GR")?.prefix).toBe("EL");
    expect(taxIdFormat("el")).toEqual(taxIdFormat("GR"));
  });

  it("gives null for a country it doesn't know, and for a word that every object has", () => {
    for (const country of ["US", "", "constructor", "toString"]) {
      expect(taxIdFormat(country)).toBeNull();
    }
  });

  it.each([
    ["ES", "ESX1234567X"],
    ["ES", "ES12345678X"],
    ["GB", "GBGD123"],
    ["GB", "GB123456789012"],
    ["IE", "IE1A12345B"],
    ["IE", "IE1+12345B"],
    ["LT", "LT123456789012"],
    ["RO", "RO12"],
    ["MX", "ABCD010203XY9"],
    ["MX", "Ñ&A010203XY9"],
    ["BR", "12ABC34501DE35"],
  ])("takes the other shape of %s: %s", (country, id) => {
    expect(normalizeTaxId(id, country)).toMatch(taxIdFormat(country)?.pattern as RegExp);
  });

  it.each([
    ["ES", "ES123456789"],
    ["DE", "DE12345678"],
    ["BE", "BE2123456789"],
    ["GB", "GB1234567890"],
    ["LT", "LT1234567890"],
  ])("refuses %s %s", (country, id) => {
    expect(normalizeTaxId(id, country)).not.toMatch(taxIdFormat(country)?.pattern as RegExp);
  });
});

describe("normalizeTaxId", () => {
  it.each([
    ["at u12345678", "AT", "ATU12345678"],
    ["u 1234 5678", "AT", "ATU12345678"],
    ["ATATU12345678", "AT", "ATU12345678"],
    ["VAT No.: GB 123 4567 89", "GB", "GB123456789"],
    ["GR 123.456.789", "GR", "EL123456789"],
    ["123456789", "GR", "EL123456789"],
    ["CHE-123.456.789 MWST", "CH", "CHE123456789"],
    ["CH CHE 123456789 tva", "CH", "CHE123456789"],
    ["123 456 789 MVA", "NO", "123456789"],
    ["NO123456789MVA", "NO", "123456789"],
    ["AU 12 345 678 901", "AU", "12345678901"],
    ["12.345.678/0001-90", "BR", "12345678000190"],
    ["DE\u00a0123\u2009456\u2011789\u200b", "DE", "DE123456789"],
    ["ＤＥ１２３４５６７８９", "DE", "DE123456789"],
    ["ATU١٢٣٤٥٦٧٨", "AT", "ATU12345678"],
  ])("makes of %j in %s %s", (text, country, id) => {
    expect(normalizeTaxId(text, country)).toBe(id);
    expect(normalizeTaxId(id, country)).toBe(id);
  });

  it("keeps a number that itself begins with the letters of its country", () => {
    expect(normalizeTaxId("FRFR345678901", "FR")).toBe("FRFR345678901");
    expect(normalizeTaxId("BR345678000190", "BR")).toBe("BR345678000190");
  });

  it("makes no whole number of a French one whose two signs behind FR are missing", () => {
    expect(normalizeTaxId("FR 345 678 901", "FR")).toBe("FR345678901");
    expect(taxIdFormat("FR")?.pattern.test("FR345678901")).toBe(false);
  });

  it("adds no letters to half a number, nor to one of another country", () => {
    expect(normalizeTaxId("u1234", "AT")).toBe("U1234");
    expect(normalizeTaxId("at u1234", "AT")).toBe("ATU1234");
    expect(normalizeTaxId("gr 123", "GR")).toBe("EL123");
    expect(normalizeTaxId("de 123 456 789", "AT")).toBe("DE123456789");
    expect(normalizeTaxId("pt 123 456 789", "FR")).toBe("PT123456789");
    expect(normalizeTaxId("", "AT")).toBe("");
    expect(normalizeTaxId("AT", "AT")).toBe("AT");
  });

  it("only tidies where it knows no shape", () => {
    expect(normalizeTaxId(" 12-3456789 ", "US")).toBe("123456789");
  });
});

describe("taxIdCountry", () => {
  it("reads the country from the first letters", () => {
    expect(taxIdCountry("DE123456789")).toBe("DE");
    expect(taxIdCountry("EL123456789")).toBe("GR");
    expect(taxIdCountry("CHE123456789")).toBe("CH");
    expect(taxIdCountry("XI123456789")).toBe("XI");
  });

  it("gives null for half a number and for one without letters", () => {
    for (const id of ["DE1234", "123456789", ""]) expect(taxIdCountry(id)).toBeNull();
  });
});

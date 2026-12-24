import { describe, expect, it } from "vitest";
import { type Address, addressFormat, addressLines } from "./address-formats.js";

const lines = (address: Address, from = address.country) => addressLines(address, { from });

describe("addressLines", () => {
  it.each<[string, Address, string[]]>([
    [
      "the postcode before the city in Germany",
      {
        name: "Jana Weber",
        company: "Weber Optik",
        line1: "Lindenallee 12",
        postalCode: "10115",
        city: "Berlin",
        country: "DE",
      },
      ["Weber Optik", "Jana Weber", "Lindenallee 12", "10115 Berlin"],
    ],
    [
      "the postcode after the state in the United States",
      {
        name: "Ann Lee",
        line1: "8 Mill Road",
        line2: "Apt 4",
        city: "Austin",
        region: "TX",
        postalCode: "78701",
        country: "US",
      },
      ["Ann Lee", "8 Mill Road", "Apt 4", "Austin, TX 78701"],
    ],
    [
      "each part on a line of its own in Britain",
      { line1: "3 Park Lane", city: "Leeds", postalCode: "LS1 4AP", country: "GB" },
      ["3 Park Lane", "Leeds", "LS1 4AP"],
    ],
    [
      "the city before the street in Hungary",
      { line1: "Kossuth utca 4", city: "Pécs", postalCode: "7621", country: "HU" },
      ["Pécs", "Kossuth utca 4", "7621"],
    ],
    [
      "the state behind a dash in Brazil",
      {
        line1: "Rua das Flores, 20",
        district: "Centro",
        city: "Curitiba",
        region: "Paraná",
        postalCode: "80020-000",
        country: "BR",
      },
      ["Rua das Flores, 20", "Centro", "Curitiba - PR", "80020-000"],
    ],
    [
      "from large to small in Japan",
      {
        name: "山田花子",
        line1: "桜町1-2-3",
        city: "千代田区",
        region: "13",
        postalCode: "100-0001",
        country: "JP",
      },
      ["〒100-0001", "東京都千代田区", "桜町1-2-3", "山田花子"],
    ],
    [
      "from small to large in Japan in Latin letters",
      {
        name: "Hanako Yamada",
        line1: "1-2-3 Sakuracho",
        city: "Chiyoda-ku",
        region: "13",
        postalCode: "100-0001",
        country: "JP",
      },
      ["Hanako Yamada", "1-2-3 Sakuracho", "Chiyoda-ku, Tokyo 100-0001"],
    ],
    [
      "the city's name in Singapore, which nobody types",
      { line1: "10 Garden Road", postalCode: "018956", country: "SG" },
      ["10 Garden Road", "Singapore 018956"],
    ],
    [
      "a province once when it is called like the city",
      { line1: "Calle Sol 5", city: "Madrid", region: "M", postalCode: "28013", country: "ES" },
      ["Calle Sol 5", "28013 Madrid"],
    ],
  ])("writes %s", (_, address, expected) => {
    expect(lines(address)).toEqual(expected);
  });

  it("leaves no empty line, stray comma or double space for missing parts", () => {
    expect(lines({ city: "Austin", country: "US" })).toEqual(["Austin"]);
    expect(lines({ region: "TX", postalCode: "78701", country: "US" })).toEqual(["TX 78701"]);
    expect(lines({ city: "Austin", postalCode: "78701", country: "US" })).toEqual(["Austin 78701"]);
    expect(
      lines({ line1: "  8  Mill Road\n\nApt 4 ", line2: " ", city: "Bonn", country: "DE" }),
    ).toEqual(["8 Mill Road", "Apt 4", "Bonn"]);
    expect(lines({ country: "DE" })).toEqual([]);
  });

  it("puts the country last, and leaves it out when it is the sender's", () => {
    const address = { line1: "Lindenallee 12", city: "Bonn", country: "de" };
    const last = (from: string, locale: string) => addressLines(address, { from, locale }).slice(2);
    expect(last("US", "en")).toEqual(["Germany"]);
    expect(last("US", "fr")).toEqual(["Allemagne"]);
    expect(last("DE", "en")).toEqual([]);
  });

  it("is one line when asked, with the comma of the script", () => {
    const address = { line1: "3 Park Lane", city: "Leeds", postalCode: "LS1 4AP", country: "GB" };
    expect(addressLines(address, { single: true, locale: "en" })).toEqual([
      "3 Park Lane, Leeds, LS1 4AP, United Kingdom",
    ]);
    const arabic = { line1: "شارع الملك فهد", city: "الرياض", country: "SA" };
    expect(addressLines(arabic, { single: true, from: "SA" })).toEqual(["شارع الملك فهد، الرياض"]);
    expect(addressLines({ country: "" }, { single: true })).toEqual([]);
  });

  it("uses the general format for an unknown code, and shows the code", () => {
    const address = { line1: "Dock 4", city: "Port", region: "East", country: "ZZZZ" };
    expect(addressLines(address)).toEqual(["Dock 4", "Port, East", "ZZZZ"]);
  });

  it("takes a format of your own", () => {
    const format = { ...addressFormat("DE"), lines: [["line1", "city"]] as const };
    const address = { line1: "Tor 3", city: "Bonn", country: "DE" };
    expect(addressLines(address, { format, from: "DE" })).toEqual(["Tor 3 Bonn"]);
  });
});

describe("addressFormat", () => {
  it("requires only what the mail needs", () => {
    expect(addressFormat("US").required).toEqual(["line1", "city", "region", "postalCode"]);
    expect(addressFormat("DK").required).toEqual(["line1", "city", "postalCode"]);
    expect(addressFormat("HK").required).toEqual(["line1", "city"]);
    expect(addressFormat("SG").required).toEqual(["line1", "postalCode"]);
    expect(addressFormat("ZZ").required).toEqual(["line1", "city"]);
    expect(addressFormat("constructor").required).toEqual(["line1", "city"]);
  });

  it("calls things by the words of the place", () => {
    const names = ["US", "GB", "IE", "IN", "PE"].map(
      (code) => addressFormat(code).labels.postalCode,
    );
    expect(names).toEqual(["ZIP code", "Postcode", "Eircode", "PIN code", "Postal code"]);
  });

  it("holds together in every country", () => {
    const codes = Array.from({ length: 26 * 26 }, (_, index) =>
      String.fromCharCode(65 + Math.floor(index / 26), 65 + (index % 26)),
    );
    const known = codes.filter((code) => addressFormat(code) !== addressFormat("ZZ"));
    expect(known.length).toBeGreaterThanOrEqual(45);
    for (const code of known) {
      const format = addressFormat(code);
      const fields = format.lines.flat();
      expect(new Set(fields).size, code).toBe(fields.length);
      expect([...addressFormat(code, "latin").lines.flat()].sort(), code).toEqual(
        [...fields].sort(),
      );
      for (const field of format.required) expect(fields, code).toContain(field);
      expect(format.required.includes("region"), code).toBe(format.regions !== undefined);
      expect(fields.includes("postalCode"), code).toBe(format.postalPattern !== undefined);
      if (format.postalPattern) expect(format.postalExample, code).toMatch(format.postalPattern);
      const regions = format.regions ?? [];
      expect(new Set(regions.map((region) => region.code)).size, code).toBe(regions.length);
      for (const region of regions) expect(region.code && region.name, code).toBeTruthy();
    }
  });

  it("knows all the regions where it lists them", () => {
    const count = (code: string) => addressFormat(code).regions?.length;
    expect(["US", "CA", "AU", "BR", "IN", "IT", "ES", "MX", "JP"].map(count)).toEqual([
      59, 13, 8, 27, 36, 107, 52, 32, 47,
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { type AddressLine, compareAddresses } from "./address-check-diff.js";
import type { Address } from "./address-formats.js";

const vienna: Address = {
  line1: "Mariahilfer Straße 21",
  postalCode: "1060",
  city: "Wien",
  country: "AT",
};
const london: Address = {
  line1: "21 Mill Lane",
  city: "London",
  postalCode: "NW6 1NA",
  country: "GB",
};
const austin: Address = {
  line1: "401 Congress Avenue",
  city: "Austin",
  region: "TX",
  postalCode: "78701",
  country: "US",
};

/** The lines with what is marked in brackets. */
const written = (lines: AddressLine[]) =>
  lines.map((line) => line.map(({ text, marked }) => (marked ? `[${text}]` : text)).join(""));

const between = (address: Address, entered: Partial<Address>, suggested: Partial<Address>) =>
  compareAddresses({ ...address, ...entered }, { ...address, ...suggested }, { locale: "en" });

describe("compareAddresses", () => {
  it.each<[string, Address, Partial<Address>, Partial<Address>]>([
    ["capitals and spaces", vienna, { city: " WIEN ", line1: "mariahilfer  strasse 21" }, {}],
    ["Str.", vienna, { line1: "Mariahilfer Str. 21" }, {}],
    ["-straße in one word", vienna, { line1: "Müllerstr. 4" }, { line1: "Muellerstraße 4" }],
    ["accents", vienna, { line1: "Rue Moliere 4" }, { line1: "Rue Molière 4" }],
    ["ü as u", vienna, { city: "Zurich" }, { city: "Zürich" }],
    ["a letter after a space", vienna, { line1: "Gasse 10 a" }, { line1: "Gasse 10A" }],
    ["two words in one", vienna, { line1: "Kasteel straat 3" }, { line1: "Kasteelstraat 3" }],
    ["St. and Street", london, { line1: "8 St. John St." }, { line1: "8 Saint John Street" }],
    ["the number behind", london, { line1: "Mill Lane 21" }, {}],
    ["spaces in a postcode", london, { postalCode: "nw61na" }, {}],
    [
      "the flat on another line",
      london,
      { line1: "Flat 3", line2: "21 Mill Lane" },
      { line1: "Flat 3, 21 Mill Lane" },
    ],
    ["a region's name", austin, { region: "Texas" }, {}],
    ["four more digits of a ZIP code", austin, {}, { postalCode: "78701-4099" }],
    ["who lives there, when only one says it", london, { name: "Ana Reyes" }, {}],
    ["a region that isn't written there", london, { region: "Greater London" }, {}],
  ])("counts for nothing: %s", (_, address, entered, suggested) => {
    const { differences, ...lines } = between(address, entered, suggested);
    expect(differences).toEqual([]);
    expect(written([...lines.entered, ...lines.suggested]).join("")).not.toContain("[");
  });

  it("marks a postcode as a whole", () => {
    const found = between(vienna, {}, { postalCode: "1070" });
    expect(found.differences).toEqual([{ part: "postalCode", entered: "1060", suggested: "1070" }]);
    expect(written(found.entered)).toEqual(["Mariahilfer Straße 21", "[1060] Wien", "Austria"]);
    expect(written(found.suggested)).toEqual(["Mariahilfer Straße 21", "[1070] Wien", "Austria"]);
  });

  it("tells a house number from a street, and names what counts most first", () => {
    const found = between(
      london,
      { line1: "12 Mill Lane", city: "Lundon" },
      { postalCode: "NW6 1NB" },
    );
    expect(found.differences.map(({ part }) => part)).toEqual([
      "postalCode",
      "houseNumber",
      "city",
    ]);
    expect(found.differences[1]).toEqual({ part: "houseNumber", entered: "12", suggested: "21" });
    expect(between(london, { line1: "21 Hill Lane" }, {}).differences).toEqual([
      { part: "line1", entered: "Hill", suggested: "Mill" },
    ]);
  });

  it("knows a flat from a house when their numbers change places", () => {
    const found = between(
      london,
      { line1: "Flat 3, 21 Mill Lane" },
      { line1: "Flat 21, 3 Mill Lane" },
    );
    expect(found.differences).toHaveLength(1);
  });

  it("marks the right line when one address has a line more", () => {
    const found = between(london, {}, { line1: "Flat 4 B", line2: "21 Mill Lane" });
    expect(written(found.entered)).toEqual(["21 Mill Lane", "London", "NW6 1NA", "United Kingdom"]);
    expect(written(found.suggested)[0]).toBe("[Flat 4 B]");
    expect(written(found.suggested)[1]).toBe("21 Mill Lane");
    expect(found.differences).toEqual([{ part: "line1", entered: "", suggested: "Flat 4 B" }]);
  });

  it("marks each line of what runs over a line's end", () => {
    const found = between(
      london,
      {},
      { line1: "Rose House", line2: "Back Yard", line3: "21 Mill Lane" },
    );
    expect(written(found.suggested).slice(0, 3)).toEqual([
      "[Rose House]",
      "[Back Yard]",
      "21 Mill Lane",
    ]);
  });

  it("marks a region between its commas, and one that is missing", () => {
    const found = between(austin, { region: "Oklahoma" }, {});
    expect(written(found.entered)[1]).toBe("Austin, [OK] 78701");
    expect(between(austin, { region: "" }, {}).differences).toEqual([
      { part: "region", entered: "", suggested: "TX" },
    ]);
  });

  it("shows both countries when they differ, also the one it is sent from", () => {
    const found = compareAddresses(
      vienna,
      { ...vienna, country: "DE" },
      { from: "AT", locale: "en" },
    );
    expect(written(found.entered).at(-1)).toBe("[Austria]");
    expect(written(found.suggested).at(-1)).toBe("[Germany]");
  });

  it("leaves out what you say doesn't count", () => {
    const ignore = (a: string, b: string) => a === "Wien" && b === "Vienna";
    const found = compareAddresses(vienna, { ...vienna, city: "Vienna" }, { ignore });
    expect(found.differences).toEqual([]);
    expect(written(found.suggested)[1]).toBe("1060 Vienna");
  });
});

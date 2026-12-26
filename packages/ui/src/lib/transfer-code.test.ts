import { describe, expect, it } from "vitest";
import { isCreditorReference, transferCode } from "./transfer-code.js";

const transfer = {
  name: "Lindenhof Garden Supplies",
  iban: "DE89 3704 0044 0532 0130 00",
  amount: "64.90",
};

describe("transferCode", () => {
  it("writes the lines as the rules say, without a break at the end", () => {
    expect(transferCode({ ...transfer, bic: "cobadeffxxx", text: "Order 20417" })).toBe(
      "BCD\n002\n1\nSCT\nCOBADEFFXXX\nLindenhof Garden Supplies\nDE89370400440532013000\nEUR64.90\n\n\nOrder 20417",
    );
    expect(transferCode({ ...transfer, reference: "RF18539007547034" })).toBe(
      "BCD\n002\n1\nSCT\n\nLindenhof Garden Supplies\nDE89370400440532013000\nEUR64.90\n\nRF18539007547034",
    );
    expect(transferCode(transfer).endsWith("\nEUR64.90")).toBe(true);
    expect(transferCode({ ...transfer, amount: undefined }).endsWith("3000")).toBe(true);
  });

  it.each([
    [64.9, "EUR64.90"],
    [1000, "EUR1000.00"],
    ["999999999.99", "EUR999999999.99"],
    [0.01, "EUR0.01"],
  ])("writes %s as %s", (amount, line) => {
    expect(transferCode({ ...transfer, amount }).split("\n")[7]).toBe(line);
  });

  it.each([
    [{ name: "A".repeat(71) }, "the name has 71 letters, and at most 70 are allowed"],
    [{ name: " " }, "the name is missing"],
    [{ name: "Lindenhof\nGarden" }, "the name has a line break in it"],
    [{ iban: "DE88 3704 0044 0532 0130 00" }, "isn't an IBAN"],
    [{ iban: "" }, "isn't an IBAN"],
    [{ bic: "COBADE" }, "isn't a BIC"],
    [{ amount: 0 }, "from 0.01 to 999999999.99, not 0"],
    [{ amount: -5 }, "from 0.01 to 999999999.99, not -5"],
    [{ amount: "1000000000" }, "from 0.01 to 999999999.99"],
    [{ text: "é".repeat(141) }, "the text has 141 letters"],
    [{ text: "Order 1", reference: "RF18539007547034" }, "not both"],
    [{ text: "é".repeat(140), name: "é".repeat(70) }, "at most 331 are allowed"],
  ])("refuses %o with a reason", (wrong, reason) => {
    expect(() => transferCode({ ...transfer, ...wrong })).toThrow(reason);
  });

  it("counts letters, and not the halves of an emoji", () => {
    expect(() => transferCode({ ...transfer, name: "🌱".repeat(36) })).not.toThrow();
  });
});

describe("isCreditorReference", () => {
  it.each([
    ["RF18 5390 0754 7034", true],
    ["rf18539007547034", true],
    ["RF19539007547034", false],
    ["Order 20417", false],
  ])("%s: %s", (text, is) => {
    expect(isCreditorReference(text)).toBe(is);
  });
});

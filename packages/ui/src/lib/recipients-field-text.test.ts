import { describe, expect, it } from "vitest";
import {
  hasSeparator,
  isFinished,
  parseRecipients,
  recipientsFieldLabels,
  writeRecipient,
} from "./recipients-field-text.js";

describe("parseRecipients", () => {
  it.each([
    ["a plain address", "ana@example.com", [{ address: "ana@example.com" }]],
    [
      "name and address",
      "Ana Silva <ana@example.com>",
      [{ name: "Ana Silva", address: "ana@example.com" }],
    ],
    [
      "a comma inside quotes",
      '"Silva, Ana" <ana@example.com>',
      [{ name: "Silva, Ana", address: "ana@example.com" }],
    ],
    ["semicolons", "a@x.de; b@x.de", [{ address: "a@x.de" }, { address: "b@x.de" }]],
    ["line ends", "a@x.de\r\nb@x.de", [{ address: "a@x.de" }, { address: "b@x.de" }]],
    ["a trailing comma", "a@x.de,", [{ address: "a@x.de" }]],
    ["a name without address", "Ana Silva", [{ address: "Ana Silva" }]],
    [
      "a name with empty brackets",
      "Ana <>, b@x.de",
      [{ address: "Ana <>" }, { address: "b@x.de" }],
    ],
    [
      "a quote that nothing closes",
      'a@x.de; Ana "Annie <b@x.de>; c@x.de',
      [{ address: "a@x.de" }, { name: 'Ana "Annie', address: "b@x.de" }, { address: "c@x.de" }],
    ],
    [
      "commas of other scripts",
      "a@x.de，b@x.de، c@x.de",
      [{ address: "a@x.de" }, { address: "b@x.de" }, { address: "c@x.de" }],
    ],
    [
      "a comma inside the brackets, and a sign of them inside quotes",
      '"a < b" <a@x.de,>, "b > c, d" <b@x.de>',
      [
        { name: "a < b", address: "a@x.de," },
        { name: "b > c, d", address: "b@x.de" },
      ],
    ],
    [
      "a sign of the brackets in the quotes of the one before",
      '"a < b", "c, d" <c@x.de>',
      [{ address: '"a < b"' }, { name: "c, d", address: "c@x.de" }],
    ],
    [
      "a bracket that nothing closes",
      "Ana <a@x.de; b@x.de",
      [{ address: "Ana <a@x.de" }, { address: "b@x.de" }],
    ],
    ["brackets without a name", "<a@x.de>", [{ address: "a@x.de" }]],
    ["blanks between addresses", "a@x.de b@x.de", [{ address: "a@x.de" }, { address: "b@x.de" }]],
  ])("reads %s", (_, text, expected) => {
    expect(parseRecipients(text)).toEqual(expected);
  });

  it("writes a name with a comma in quotes, so that it reads the same again", () => {
    for (const name of ["Silva, Ana", "Ana <3", "Ana Silva"]) {
      const one = { name, address: "ana@example.com" };
      expect(parseRecipients(writeRecipient(one))).toEqual([one]);
    }
    expect(writeRecipient({ name: "Ana Silva", address: "a@x.de" })).toBe("Ana Silva <a@x.de>");
    expect(writeRecipient({ address: "a@x.de" })).toBe("a@x.de");
  });

  it("knows a text with several from one that is being typed", () => {
    expect(hasSeparator("a@x.de, b@x.de")).toBe(true);
    expect(hasSeparator("a@x.de,")).toBe(true);
    expect(hasSeparator("Silva Ana")).toBe(false);
    expect(hasSeparator('"Silva, Ana')).toBe(false);
    expect(isFinished("a@x.de; ")).toBe(true);
    expect(isFinished("a@x.de, b")).toBe(false);
    expect(isFinished('"Silva,')).toBe(false);
    expect(isFinished(",")).toBe(false);
  });
});

describe("recipientsFieldLabels", () => {
  const { chip, added, outsiders } = recipientsFieldLabels;

  it("says who a chip is, with whatever is known", () => {
    expect(chip("Ana", "a@x.de")).toBe("Ana, a@x.de");
    expect(chip(undefined, "a@x.de")).toBe("a@x.de");
    expect(chip("Team", "")).toBe("Team");
  });

  it("counts one and several", () => {
    expect(added(1, 0)).toBe("Added 1 address");
    expect(added(3, 1)).toBe("Added 3 addresses, 1 isn't an address");
    expect(added(3, 2)).toBe("Added 3 addresses, 2 aren't addresses");
    expect(outsiders(1, undefined)).toBe("1 person outside");
    expect(outsiders(2, "example.com")).toBe("2 people outside example.com");
  });
});

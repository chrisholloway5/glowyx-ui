import { describe, expect, it } from "vitest";
import {
  hasSeparator,
  isFinished,
  parseRecipients,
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
    ["blanks between addresses", "a@x.de b@x.de", [{ address: "a@x.de" }, { address: "b@x.de" }]],
  ])("reads %s", (_, text, expected) => {
    expect(parseRecipients(text)).toEqual(expected);
  });

  it("writes a name with a comma in quotes, so that it reads the same again", () => {
    const one = { name: "Silva, Ana", address: "ana@example.com" };
    expect(parseRecipients(writeRecipient(one))).toEqual([one]);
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

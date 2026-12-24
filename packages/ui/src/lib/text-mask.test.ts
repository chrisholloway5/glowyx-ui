import { describe, expect, it } from "vitest";
import { applyMask, caretAfter, isMaskComplete, type Mask, masks, unmask } from "./text-mask.js";

const date = "00/00/0000";
const phone = "+49 000 000";

describe("applyMask", () => {
  it.each<[Mask, string, string, boolean, number]>([
    [date, "", "", false, 0],
    [date, "12", "12", false, 0],
    [date, "123", "12/3", false, 0],
    [date, "24122026", "24/12/2026", true, 0],
    [date, "241220261", "24/12/2026", true, 1],
    [date, "1a2", "12", false, 1],
    [date, "24.12.2026", "24/12/2026", true, 0],
    [date, "٢٤١٢", "24/12", false, 0],
    [date, "２４１２", "24/12", false, 0],
    ["(000) 000", "1", "(1", false, 0],
    ["(000) 000", "1234", "(123) 4", false, 0],
    ["aa-**", "éB1c", "éB-1c", true, 0],
    ["aa", "e\u0301x", "éx", true, 0],
    ["\\a\\00\\\\0", "12", "a01\\2", true, 0],
    ["00[-00]", "12", "12", true, 0],
    ["00[-00]", "123", "12-3", false, 0],
    ["00[-00]", "1234", "12-34", true, 0],
    ["0[0][0]", "12", "12", true, 0],
    [phone, "123456", "+49 123 456", true, 0],
    [phone, "491234", "+49 491 234", true, 0],
  ])("fits into %j the raw %j as %j", (mask, raw, text, complete, refused) => {
    expect(applyMask(mask, raw)).toMatchObject({ text, complete, refused });
  });

  it("asks a function for the pattern, without what was refused", () => {
    expect(applyMask(masks.creditCardSpacing, "x3712345").text).toBe("3712 345");
    expect(applyMask(masks.creditCardSpacing, "371234567890123").text).toBe("3712 345678 90123");
  });

  it("isn't misled by an expression that remembers where it was", () => {
    expect(applyMask({ pattern: "****", allow: /[a-f]/g }, "abcd").raw).toBe("abcd");
  });
});

describe("unmask", () => {
  it.each<[Mask, string, string]>([
    [date, "24/12/2026", "24122026"],
    [date, "24-12 2026", "24122026"],
    [phone, "+49 123 456", "123456"],
    [phone, "+49", ""],
    [phone, "49 123 456", "123456"],
    [phone, "491234", "491234"],
    [phone, "4", "4"],
    ["\\a\\b00", "ab12", "12"],
    ["00h 00", "12h 3", "123"],
  ])("takes out of %j from %j the raw %j", (mask, text, raw) => {
    expect(unmask(mask, text)).toBe(raw);
  });

  it("gives back what applyMask was given", () => {
    for (const mask of [date, phone, "(000) 000", masks.hexColor, masks.isbn] as Mask[]) {
      for (let length = 0; length <= 6; length++) {
        const raw = "491234".slice(0, length);
        expect(unmask(mask, applyMask(mask, raw).text)).toBe(raw);
      }
    }
  });
});

describe("typing", () => {
  /** What a masked field does with the text after a change, and where it puts the caret. */
  function change(mask: Mask, text: string, caret: number) {
    const count = unmask(mask, text.slice(0, caret)).length;
    const next = applyMask(mask, unmask(mask, text)).text;
    return [next, caretAfter(next, count, mask)];
  }

  it("deletes back to nothing, over every separator", () => {
    for (const mask of [date, "(000) 000", phone] as const) {
      let text = applyMask(mask, "123456").text;
      for (let presses = 0; presses < 6; presses++) {
        text = change(mask, text.slice(0, -1), text.length - 1)[0] as string;
      }
      expect(text).toBe("");
    }
  });

  it("keeps the caret at the character that was edited", () => {
    // A 9 typed after the 1 of 12/34.
    expect(change(date, "192/34", 2)).toEqual(["19/23/4", 2]);
    // The 2 deleted, which moves the separator.
    expect(change(date, "1/34", 1)).toEqual(["13/4", 1]);
    // The third digit brings a separator before it, and the caret goes along.
    expect(change(date, "123", 3)).toEqual(["12/3", 4]);
    // A refused letter changes nothing.
    expect(change(date, "12x/34", 3)).toEqual(["12/34", 2]);
  });
});

describe("caretAfter", () => {
  it.each<[string, number, Mask | undefined, number]>([
    ["12/34", 0, undefined, 0],
    ["12/34", 2, undefined, 2],
    ["12/34", 3, undefined, 4],
    ["12/34", 9, undefined, 5],
    ["(12", 0, undefined, 1],
    ["", 0, undefined, 0],
    ["+49 123", 0, phone, 4],
    ["+49 123", 1, phone, 5],
  ])("in %j after %i raw characters", (text, count, mask, caret) => {
    expect(caretAfter(text, count, mask)).toBe(caret);
  });
});

describe("masks", () => {
  it.each<[keyof typeof masks, string, string, boolean]>([
    ["iban", "DE89370400440532013000", "DE89 3704 0044 0532 0130 00", true],
    ["iban", "de8937040044053201300", "de89 3704 0044 0532 0130 0", false],
    ["iban", "NO9386011117947", "NO93 8601 1117 947", true],
    ["iban", "ZZ9386011117947", "ZZ93 8601 1117 947", true],
    ["iban", "ZZ938601111794", "ZZ93 8601 1117 94", false],
    ["isbn", "9783161484100", "978-3161484100", true],
    ["isbn", "080442957X", "080442957X", true],
    ["isbn", "97831614841", "978-31614841", false],
    ["macAddress", "00:1A-2b3c.4d5E", "00:1A:2b:3c:4d:5E", true],
    ["creditCardSpacing", "4242424242424242", "4242 4242 4242 4242", true],
    ["creditCardSpacing", "30569309025904", "3056 930902 5904", true],
    ["creditCardSpacing", "6212345678901234567", "6212 3456 7890 1234 567", true],
    ["hexColor", "#fff", "#fff", true],
    ["hexColor", "7c3ae", "#7c3ae", false],
    ["hexColor", "7c3aed", "#7c3aed", true],
    ["hexColor", "7c3aed80", "#7c3aed80", true],
    ["hexColor", "ghi", "", false],
  ])("%s writes %s as %s", (name, raw, text, complete) => {
    expect(applyMask(masks[name], raw)).toMatchObject({ text, complete });
  });
});

describe("isMaskComplete", () => {
  it("wants all of it and nothing more", () => {
    expect(isMaskComplete(date, "24122026")).toBe(true);
    expect(isMaskComplete(date, "2412202")).toBe(false);
    expect(isMaskComplete(date, "241220261")).toBe(false);
    expect(isMaskComplete(date, "x24122026")).toBe(false);
    // An IBAN has the letters from A to Z only.
    expect(isMaskComplete(masks.iban, "NO93é6011117947")).toBe(false);
  });
});

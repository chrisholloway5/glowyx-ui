import { describe, expect, it } from "vitest";
import {
  cleanPhone,
  groupPhone,
  movePhone,
  phoneProblem,
  readPhone,
  showPhone,
} from "./phone-entry.js";
import type { CountryCode } from "./region-data.js";

const paste = (text: string, country: CountryCode | null = "DE") =>
  readPhone(cleanPhone(text, true), country);

describe("phone entry", () => {
  it.each<[string, CountryCode | null, string, CountryCode | null]>([
    ["030 1234567", "DE", "+49301234567", "DE"],
    ["+49 (0)30 / 123 45-67", "AT", "+49301234567", "DE"],
    ["0049.30.1234567", "FR", "+49301234567", "DE"],
    ["011 49 30 1234567", "US", "+49301234567", "DE"],
    ["tel:+49-30-1234567", null, "+49301234567", "DE"],
    ["Tel. (030) 1234567, office", "DE", "+49301234567", "DE"],
    ["030 1234567 ext. 5", "DE", "+49301234567", "DE"],
    ["\u202a+44 7700 900123\u202c", "DE", "+447700900123", "GB"],
    ["＋４９ ３０ １２３４５６７", null, "+49301234567", "DE"],
    ["06 1234 5678", "IT", "+390612345678", "IT"],
    ["030 1234567", null, "", null],
    ["no number", "DE", "", "DE"],
  ])("reads %s written in %s", (text, country, value, owner) => {
    const entry = paste(text, country);
    expect([entry.value, entry.country]).toEqual([value, owner]);
  });

  it("takes out letters that are typed, and leaves what stands behind them", () => {
    expect(cleanPhone("030a 12", false)).toBe("030 12");
    expect(cleanPhone("030 ", false)).toBe("030 ");
  });

  it("finds the number at once in a pasted text with a long row of spaces", () => {
    const spaces = " ".repeat(100_000);
    const began = performance.now();
    expect(cleanPhone(`Call${spaces}me${spaces}(${spaces}030) 12`, true)).toBe(`(${spaces}030) 12`);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("keeps the country that was chosen until the digits decide", () => {
    const after = (text: string, country: CountryCode) => readPhone(text, country).country;
    expect(after("+", "CA")).toBe("CA");
    expect(after("+1", "CA")).toBe("CA");
    expect(after("+1 21", "CA")).toBe("CA");
    expect(after("+1 212", "CA")).toBe("US");
    expect(after("+1 416", "CA")).toBe("CA");
    expect(after("+1", "DE")).toBe("US");
    expect(after("+7 9", "KZ")).toBe("KZ");
    expect(after("+44 77", "JE")).toBe("JE");
    // Without a plus the number is one of the country beside it.
    expect(after("212 555 0123", "CA")).toBe("CA");
  });

  it("groups a whole number as it was written, and nothing else", () => {
    const grouped = (text: string, country: CountryCode) =>
      groupPhone(readPhone(text, country)).text;
    expect(grouped("0301234567", "DE")).toBe("030 123 4567");
    expect(grouped("+49301234567", "DE")).toBe("+49 30 123 4567");
    expect(grouped("004930 1234567", "DE")).toBe("+49 30 123 4567");
    expect(grouped("2125550123", "US")).toBe("(212) 555-0123");
    expect(grouped("0612345678", "IT")).toBe("06 1234 5678");
    expect(grouped("03", "DE")).toBe("03");
  });

  it("shows a stored number with its code only where no country stands beside it", () => {
    expect(showPhone("+49301234567", null, false)).toEqual({
      text: "030 123 4567",
      country: "DE",
      value: "+49301234567",
    });
    expect(showPhone("+49301234567", "FR", true).text).toBe("+49 30 123 4567");
    // As somebody wrote it once.
    expect(showPhone("+49 (0)30 1234567", null, false).value).toBe("+49301234567");
    expect(showPhone("030 1234567", "DE", false).value).toBe("+49301234567");
    expect(showPhone("unknown", "DE", false)).toMatchObject({ text: "unknown", value: "" });
    expect(showPhone("", "FR", false)).toEqual({ text: "", country: "FR", value: "" });
  });

  it("keeps the digits when the country changes", () => {
    expect(movePhone(readPhone("030 1234567", "DE"), "AT")).toMatchObject({
      country: "AT",
      value: "+43301234567",
    });
    expect(movePhone(readPhone("+49 30 1234567", "DE"), "AT")).toMatchObject({
      country: "AT",
      value: "+43301234567",
    });
    expect(movePhone(readPhone("+1 212 555 0123", "US"), "CA").country).toBe("CA");
    expect(movePhone(readPhone("+49", "DE"), "FR").text).toBe("+33");
    expect(movePhone(readPhone("", null), "FR")).toEqual({ text: "", country: "FR", value: "" });
  });

  it("says what is wrong", () => {
    const wrong = (text: string, country: CountryCode | null, ...rest: unknown[]) =>
      phoneProblem(
        readPhone(text, country),
        rest[0] as CountryCode[] | undefined,
        rest[1] as undefined,
      );
    expect(wrong("", "GB")).toBeNull();
    expect(wrong("07700 900123", "GB")).toBeNull();
    expect(wrong("0", "GB")).toBe("short");
    expect(wrong("+", null)).toBe("short");
    expect(wrong("0+44 7700 900123", "GB")).toBe("other");
    expect(wrong("07700 900", "GB")).toBe("short");
    expect(wrong("07700 900123 45", "GB")).toBe("long");
    expect(wrong("07700 900123", null)).toBe("country");
    expect(wrong("+44 7700 900123", null, ["DE"])).toBe("unsupported");
    expect(wrong("+999 123", null)).toBe("other");
    expect(wrong("07700 900123", "GB", undefined, () => false)).toBe("other");
  });
});

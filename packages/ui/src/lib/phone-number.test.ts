import { describe, expect, it } from "vitest";
import { formatPhoneNumber, isPossiblePhone, parsePhone } from "./phone-number.js";
import { type CountryCode, callingCodes, countryCodes } from "./region-data.js";

const read = (text: string, country?: CountryCode) => parsePhone(text, country)?.value ?? null;

/** What people write, in whose country, and what it is. */
const written: [text: string, country: CountryCode | undefined, value: string][] = [
  // Germany
  ["030 1234567", "DE", "+49301234567"],
  ["030/1234567", "DE", "+49301234567"],
  ["(030) 123 45-67", "DE", "+49301234567"],
  ["+49 30 1234567", undefined, "+49301234567"],
  ["+49 (0)30 1234567", undefined, "+49301234567"],
  ["+49 (0) 30 / 12 34 56 7", "FR", "+49301234567"],
  ["+49 030 1234567", undefined, "+49301234567"],
  ["0049 30 1234567", undefined, "+49301234567"],
  ["0049 (0)30 1234567", "DE", "+49301234567"],
  ["(+49) 171 1234567", undefined, "+491711234567"],
  ["0171.123.45.67", "DE", "+491711234567"],
  ["tel:+49-171-1234567", undefined, "+491711234567"],
  ["tel:%2B491711234567", undefined, "+491711234567"],
  ["011 49 30 1234567", "US", "+49301234567"],
  ["0011 49 30 1234567", "AU", "+49301234567"],
  ["8 10 49 30 1234567", "RU", "+49301234567"],
  // United States and Canada
  ["(415) 555-0100", "US", "+14155550100"],
  ["415.555.0100", "US", "+14155550100"],
  ["1-415-555-0100", "US", "+14155550100"],
  ["+1 (415) 555–0100", undefined, "+14155550100"],
  ["001 415 555 0100", "DE", "+14155550100"],
  ["010 1 415 555 0100", "JP", "+14155550100"],
  ["416 555 0100", "CA", "+14165550100"],
  // Great Britain
  ["020 7946 0958", "GB", "+442079460958"],
  ["(020) 7946-0958", "GB", "+442079460958"],
  ["+44 (0) 20 7946 0958", undefined, "+442079460958"],
  ["07700 900123", "GB", "+447700900123"],
  ["447700900123", "GB", "+447700900123"],
  // France
  ["06 12 34 56 78", "FR", "+33612345678"],
  ["06.12.34.56.78", "FR", "+33612345678"],
  ["+33 (0)6 12 34 56 78", undefined, "+33612345678"],
  ["33612345678", "FR", "+33612345678"],
  // Italy keeps its 0
  ["06 6982 1234", "IT", "+390669821234"],
  ["+39 06 6982 1234", undefined, "+390669821234"],
  ["0039 06 6982 1234", undefined, "+390669821234"],
  ["347 123 4567", "IT", "+393471234567"],
  ["393471234567", "IT", "+393471234567"],
  // Spain has none, and gets none
  ["612 34 56 78", "ES", "+34612345678"],
  ["+34 (0)912 345 678", undefined, "+34912345678"],
  // Russia and Kazakhstan
  ["8 (912) 345-67-89", "RU", "+79123456789"],
  ["+7 912 345-67-89", undefined, "+79123456789"],
  ["912 345 67 89", "RU", "+79123456789"],
  ["8 (701) 234-56-78", "KZ", "+77012345678"],
  // Japan
  ["０９０－１２３４－５６７８", "JP", "+819012345678"],
  ["03-1234-5678", "JP", "+81312345678"],
  ["090ー1234ー5678", "JP", "+819012345678"],
  // Arabic, Persian and Hindi digits
  ["٠٥٠ ١٢٣ ٤٥٦٧", "AE", "+971501234567"],
  ["+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹", undefined, "+989123456789"],
  ["०९८७६५ ४३२१०", "IN", "+919876543210"],
  // Others with something of their own
  ["06 1 234 5678", "HU", "+3612345678"],
  ["06 30 123 4567", "HU", "+36301234567"],
  ["8 029 123-45-67", "BY", "+375291234567"],
  ["8 612 34567", "LT", "+37061234567"],
  ["0 612 34567", "LT", "+37061234567"],
  ["01 23 45 67 89", "CI", "+2250123456789"],
  ["(11) 91234-5678", "BR", "+5511912345678"],
  ["138 1234 5678", "CN", "+8613812345678"],
  ["010 6552 9988", "CN", "+861065529988"],
  ["12 34 56 78", "DK", "+4512345678"],
  // What a contact card puts around a number and nobody sees
  ["\u202a+49 171 1234567\u202c", undefined, "+491711234567"],
];

describe("parsePhone", () => {
  it.each(written)("reads %s in %s", (text, country, value) => {
    expect(parsePhone(text, country)).toMatchObject({ value, isPossible: true });
  });

  it("gives the parts of a number", () => {
    expect(parsePhone("030 1234567", "DE")).toEqual({
      value: "+49301234567",
      country: "DE",
      national: "301234567",
      isPossible: true,
    });
  });

  it("tells apart the countries that share a code, where the number does", () => {
    const country = (text: string, asked?: CountryCode) => parsePhone(text, asked)?.country;
    expect(country("+1 416 555 0100", "US")).toBe("CA");
    expect(country("+1 415 555 0100", "CA")).toBe("US");
    expect(country("+1 787 555 0100")).toBe("PR");
    expect(country("+1 829 555 0100")).toBe("DO");
    expect(country("+7 701 234 56 78", "RU")).toBe("KZ");
    expect(country("+7 912 345 67 89", "KZ")).toBe("RU");
    expect(country("+44 1534 123456")).toBe("JE");
    expect(country("+44 20 7946 0958", "JE")).toBe("GB");
    expect(country("+39 06 698 12345")).toBe("VA");
    // A freephone number belongs to nobody, so whoever asks may have it.
    expect(country("+1 800 555 0100")).toBeNull();
    expect(country("+1 800 555 0100", "CA")).toBe("CA");
    expect(country("+590 590 27 12 34", "BL")).toBe("BL");
  });

  it("refuses an extension, a word and two numbers", () => {
    for (const text of [
      "030 1234567 ext. 12",
      "030 1234567x12",
      "030 1234567 #12",
      "tel:+49301234567;ext=12",
      "+1 800 FLOWERS",
      "030 1234567, 040 1234567",
      "+49 30 1234567 +49 40 1234567",
      "anna@example.com",
      "",
      " ",
      "+",
      "-",
    ])
      expect(parsePhone(text, "DE"), text).toBeNull();
  });

  it("needs a country for a number without its code", () => {
    expect(parsePhone("030 1234567")).toBeNull();
  });

  it("says when a number is too short, too long or of no country", () => {
    expect(parsePhone("0612 34", "FR")).toMatchObject({ value: "+3361234", isPossible: false });
    expect(parsePhone("+33 6 12 34 56 78 9")).toMatchObject({ isPossible: false });
    expect(parsePhone("+999 123 456")).toEqual({
      value: "+999123456",
      country: null,
      national: "999123456",
      isPossible: false,
    });
  });
});

describe("isPossiblePhone", () => {
  it("takes the one form that is stored, with as many digits as it needs", () => {
    expect(isPossiblePhone("+33612345678")).toBe(true);
    for (const value of [
      "+3361234567",
      "+336123456789",
      "+999123456",
      "0612345678",
      "",
      "+33 612345678",
      "+330612345678",
    ])
      expect(isPossiblePhone(value), value).toBe(false);
  });
});

describe("formatPhoneNumber", () => {
  it("writes numbers as people there do", () => {
    for (const [value, abroad, home] of [
      ["+14155550100", "+1 415 555 0100", "(415) 555-0100"],
      ["+442079460958", "+44 20 7946 0958", "020 7946 0958"],
      ["+447700900123", "+44 7700 900123", "07700 900123"],
      ["+33612345678", "+33 6 12 34 56 78", "06 12 34 56 78"],
      ["+49301234567", "+49 30 123 4567", "030 123 4567"],
      ["+4915112345678", "+49 151 1234 5678", "0151 1234 5678"],
      ["+390669821234", "+39 06 6982 1234", "06 6982 1234"],
      ["+34612345678", "+34 612 345 678", "612 345 678"],
      ["+79123456789", "+7 912 345 67 89", "8 912 345 67 89"],
      ["+5511912345678", "+55 11 91234-5678", "(11) 91234-5678"],
      ["+61412345678", "+61 412 345 678", "0412 345 678"],
      ["+611300123456", "+61 1300 123 456", "1300 123 456"],
      ["+8613812345678", "+86 138 1234 5678", "138 1234 5678"],
      ["+819012345678", "+81 90 1234 5678", "090 1234 5678"],
      ["+919876543210", "+91 98765 43210", "98765 43210"],
      ["+36301234567", "+36 30 123 4567", "06 30 123 4567"],
    ] as const) {
      expect(formatPhoneNumber(value)).toBe(abroad);
      expect(formatPhoneNumber(value, { style: "national" })).toBe(home);
    }
  });

  it("writes a number from elsewhere in full, even at home", () => {
    const options = { style: "national", country: "DE" } as const;
    expect(formatPhoneNumber("+49301234567", options)).toBe("030 123 4567");
    expect(formatPhoneNumber("+33612345678", options)).toBe("+33 6 12 34 56 78");
  });

  it("falls back to groups of three and four, and leaves what is no number", () => {
    expect(formatPhoneNumber("+3726123456")).toBe("+372 612 3456");
    expect(formatPhoneNumber("+358401234567")).toBe("+358 401 234 567");
    expect(formatPhoneNumber("+3361234")).toBe("+33 61 234");
    expect(formatPhoneNumber("+999123456")).toBe("+999123456");
    expect(formatPhoneNumber("ask at the desk")).toBe("ask at the desk");
    expect(formatPhoneNumber("")).toBe("");
  });

  it("is read back by parsePhone, whatever it wrote", () => {
    for (const [, , value] of written) {
      const country = parsePhone(value)?.country as CountryCode;
      expect(read(formatPhoneNumber(value))).toBe(value);
      expect(read(formatPhoneNumber(value, { style: "national" }), country)).toBe(value);
    }
  });
});

it("knows the plan of every calling code", () => {
  for (const country of countryCodes) {
    const { [country]: code } = callingCodes;
    // Some number of digits is possible with each.
    const digits = Array.from({ length: 13 }, (_, i) => `+${code}${"2".repeat(i + 1)}`);
    expect(digits.some(isPossiblePhone), country).toBe(true);
  }
});

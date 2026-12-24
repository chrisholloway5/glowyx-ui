import { describe, expect, it } from "vitest";
import { type FormatBytesOptions, formatBytes } from "./file-size.js";

/** With plain spaces: Intl writes some that don't break. */
const plain = (bytes: number, options: FormatBytesOptions = {}) =>
  formatBytes(bytes, { locale: "en-US", ...options }).replace(/\s/g, " ");

describe("formatBytes", () => {
  it.each([
    [0, "0 bytes"],
    [-0, "0 bytes"],
    [1, "1 byte"],
    [999, "999 bytes"],
    [1000, "1 kB"],
    [1240, "1.2 kB"],
    [9940, "9.9 kB"],
    [9960, "10 kB"],
    [12_400, "12 kB"],
    [248_000, "248 kB"],
    [1_200_000, "1.2 MB"],
    [3_400_000_000, "3.4 GB"],
    [2e12, "2 TB"],
    [5e15, "5 PB"],
  ])("writes %d as %s", (bytes, text) => {
    expect(plain(bytes)).toBe(text);
  });

  it("takes the next unit before rounding would write a thousand of one", () => {
    expect(plain(999_499)).toBe("999 kB");
    expect(plain(999_500)).toBe("1 MB");
    expect(plain(999_950)).toBe("1 MB");
    expect(plain(999_500, { digits: 3 })).toBe("1 MB");
    expect(plain(999.6)).toBe("1 kB");
    expect(plain(1024 * 1023.6, { base: 1024 })).toBe("1 MiB");
  });

  it("stays with the largest unit it knows", () => {
    expect(plain(2e18)).toBe("2,000 PB");
  });

  it.each([null, undefined, Number.NaN, -1, Number.POSITIVE_INFINITY])(
    "is empty for %s",
    (bytes) => {
      expect(formatBytes(bytes)).toBe("");
    },
  );

  it("counts in 1,024 with the names that belong to it", () => {
    expect(plain(1000, { base: 1024 })).toBe("1,000 bytes");
    expect(plain(1024, { base: 1024 })).toBe("1 KiB");
    expect(plain(1_572_864, { base: 1024 })).toBe("1.5 MiB");
    expect(plain(1023 * 1024, { base: 1024 })).toBe("1,023 KiB");
  });

  it("spells the unit out for screen readers", () => {
    expect(plain(248_000, { style: "long" })).toBe("248 kilobytes");
    expect(plain(1_000_000, { style: "long" })).toBe("1 megabyte");
    expect(plain(1024, { style: "long", base: 1024 })).toBe("1 kibibyte");
    expect(plain(3_145_728, { style: "long", base: 1024 })).toBe("3 mebibytes");
  });

  it("writes as many digits as asked below 10, and none from there", () => {
    expect(plain(1_256_000, { digits: 2 })).toBe("1.26 MB");
    expect(plain(1_256_000, { digits: 0 })).toBe("1 MB");
    expect(plain(12_560_000, { digits: 2 })).toBe("13 MB");
  });

  it("follows the language in number, unit and order", () => {
    expect(plain(1_200_000, { locale: "de" })).toBe("1,2 MB");
    expect(plain(1, { locale: "de" })).toBe("1 Byte");
    expect(plain(1_200_000, { locale: "fr" })).toBe("1,2 Mo");
    expect(plain(1_200_000, { locale: ["fr", "en"] })).toBe("1,2 Mo");
  });

  it("names the units of 1,024 in other languages too", () => {
    expect(plain(2048, { locale: "fr", base: 1024 })).toBe("2 Kio");
    expect(plain(2 ** 21, { locale: "fr", base: 1024, style: "long" })).toBe("2 mébioctets");
    expect(plain(2 ** 21, { locale: "de", base: 1024, style: "long" })).toBe("2 Mebibyte");
    expect(plain(2048, { locale: "ru", base: 1024 })).toBe("2 КиБ");
    // Where the name can't be made from the language's own, the sign is still the right one.
    expect(plain(2048, { locale: "ar-EG-u-nu-latn", base: 1024 })).toContain("KiB");
    expect(plain(2048, { locale: "ja", base: 1024, style: "long" })).toContain("KiB");
  });
});

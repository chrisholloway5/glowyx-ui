import { describe, expect, it } from "vitest";
import { hostInText } from "./host-in-text.js";

describe("hostInText", () => {
  it("sets a host off in Hebrew and in Arabic, wherever it stands", () => {
    expect(hostInText("אל 163.com, כן 163.com", ["163.com"])).toBe(
      "אל \u2066163.com\u2069, כן \u2066163.com\u2069",
    );
    expect(hostInText("إلى 163.com", ["163.com"])).toBe("إلى \u2066163.com\u2069");
  });

  it("leaves every other sentence as it is", () => {
    expect(hostInText("It leads to 163.com.", ["163.com"])).toBe("It leads to 163.com.");
    expect(hostInText("אל האתר", ["", "163.com"])).toBe("אל האתר");
    expect(hostInText("אל האתר", [""])).toBe("אל האתר");
  });

  it("takes the longer one of two that begin alike, and a point for a point", () => {
    expect(hostInText("כתוב 1.io, אל 1.io.evil.example", ["1.io", "1.io.evil.example"])).toBe(
      "כתוב \u20661.io\u2069, אל \u20661.io.evil.example\u2069",
    );
    expect(hostInText("גרסה 1-io", ["1.io"])).toBe("גרסה 1-io");
  });
});

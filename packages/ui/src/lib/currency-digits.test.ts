import { describe, expect, it } from "vitest";
import { currencyDigits } from "./currency-digits.js";
import { currencyDigits as fromRegionData } from "./region-data.js";

describe("currencyDigits", () => {
  it.each([
    ["EUR", 2],
    ["JPY", 0],
    ["KWD", 3],
    ["CLF", 4],
    ["HUF", 2],
    ["IDR", 2],
  ])("follows ISO 4217 for %s: %i", (code, digits) => {
    expect(currencyDigits(code)).toBe(digits);
  });

  it("comes from `glowyx-ui/region-data` too, where it stood before", () => {
    expect(fromRegionData).toBe(currencyDigits);
  });
});

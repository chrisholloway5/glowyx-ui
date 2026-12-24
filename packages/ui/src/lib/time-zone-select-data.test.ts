import { describe, expect, it } from "vitest";
import { timeZones } from "./time-zone.js";
import {
  otherNames,
  renamedZones,
  zoneCountries,
  zoneShortNames,
} from "./time-zone-select-data.js";

describe("the places of time zones", () => {
  it("knows a country for every zone that is known here", () => {
    const without = timeZones()
      .map((zone) => renamedZones.get(zone) ?? zone)
      .filter((zone) => zone !== "UTC" && !zoneCountries.has(zone));
    expect(without).toEqual([]);
  });

  it("holds real zones and real countries only", () => {
    const names = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
    expect([...new Set(zoneCountries.values())].filter((code) => !names.of(code))).toEqual([]);
    for (const zone of [...zoneShortNames.keys(), ...otherNames.keys(), ...renamedZones.values()]) {
      expect(zoneCountries.get(zone), zone).toMatch(/^[A-Z]{2}$/);
    }
  });

  it("reads the short form of its list", () => {
    expect(zoneCountries.get("America/New_York")).toBe("US");
    expect(zoneCountries.get("America/Indiana/Knox")).toBe("US");
    expect(zoneCountries.get("Pacific/Honolulu")).toBe("US");
    expect(zoneCountries.get("Asia/Kolkata")).toBe("IN");
    expect(zoneShortNames.get("Asia/Tokyo")).toEqual(["JST"]);
    expect(otherNames.get("Asia/Dubai")).toEqual(["UAE", "Abu Dhabi"]);
    expect(renamedZones.get("Asia/Calcutta")).toBe("Asia/Kolkata");
  });
});

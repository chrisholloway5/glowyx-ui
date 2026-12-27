import { describe, expect, it } from "vitest";
import { firstLength, localTime, muteFault, muteFrom } from "./mute-window-value.js";

const now = new Date(2026, 4, 4, 9, 5).getTime();
const value = { from: null, to: now + 5_400_000, reason: "", exceptCritical: true };

describe("mute window value", () => {
  it("writes a moment as its field wants it, and reads the same back", () => {
    expect(localTime(now)).toBe("2026-05-04T09:05");
    expect(localTime(null)).toBe("");
    const fields = { from: localTime(now), minutes: 30, reason: " Works ", exceptCritical: false };
    expect(muteFrom(fields, 0)).toEqual({
      from: now,
      to: now + 1_800_000,
      reason: "Works",
      exceptCritical: false,
    });
  });

  it("counts from now without a beginning", () => {
    const fields = { from: "", minutes: 60, reason: "", exceptCritical: true };
    expect(muteFrom(fields, now)).toMatchObject({ from: null, to: now + 3_600_000 });
  });

  it("begins with the length that is given, else with an hour, else with the first", () => {
    expect(firstLength(value, [30], now)).toBe(90);
    expect(firstLength({ ...value, from: now + 3_600_000 }, [30], now)).toBe(30);
    expect(firstLength(undefined, [30, 60], now)).toBe(60);
    expect(firstLength({ ...value, to: now - 1 }, [30, 240], now)).toBe(30);
    expect(firstLength(undefined, [], now)).toBe(60);
  });

  it.each([
    [{ reason: "x" }, null],
    [{}, "noReason"],
    [{ to: now + 7_200_001 }, "tooLong"],
    [{ from: now + 3_600_000, to: now + 10_800_000, reason: "x" }, null],
    [{ from: now - 2, to: now }, "past"],
  ])("finds in %o the fault %s", (part, fault) => {
    expect(muteFault({ ...value, ...part }, 2, now)).toBe(fault);
  });
});

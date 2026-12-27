import { describe, expect, it } from "vitest";
import { fieldTime, firstLength, muteFault, muteFrom } from "./mute-window-value.js";

const zone = "Europe/Berlin";
const now = Date.parse("2026-05-04T07:05:00Z");
const value = { from: null, to: now + 5_400_000, reason: "", exceptCritical: true };

describe("mute window value", () => {
  it("writes a moment as its field wants it, and reads the same back", () => {
    expect(fieldTime(now, zone)).toBe("2026-05-04T09:05");
    expect(fieldTime(null, zone)).toBe("");
    const from = fieldTime(now, zone);
    const fields = { from, minutes: 30, reason: " Works ", exceptCritical: false };
    expect(muteFrom(fields, 0, zone)).toEqual({
      from: now,
      to: now + 1_800_000,
      reason: "Works",
      exceptCritical: false,
    });
  });

  it("lasts as long as it says over a change of the clocks", () => {
    // In the night to 29 March 2026 Berlin goes from 2:00 to 3:00.
    const fields = { from: "2026-03-29T01:30", minutes: 60, reason: "x", exceptCritical: true };
    const { from, to } = muteFrom(fields, 0, zone);
    expect(to - (from ?? 0)).toBe(3_600_000);
    expect(fieldTime(to, zone)).toBe("2026-03-29T03:30");
  });

  it("sends nothing that is no moment", () => {
    const fields = { from: "20260-05-04T09:05", minutes: 60, reason: "x", exceptCritical: true };
    expect(muteFault(muteFrom(fields, now, zone), 72, now)).toBe("past");
  });

  it("counts from now without a beginning", () => {
    const fields = { from: "", minutes: 60, reason: "", exceptCritical: true };
    expect(muteFrom(fields, now, zone)).toMatchObject({ from: null, to: now + 3_600_000 });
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

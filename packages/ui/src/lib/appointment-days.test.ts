import { expect, it, vi } from "vitest";
import { coversDays, momentsOf, readSlots, slotsByDay } from "./appointment-days.js";

const starts = (days: ReturnType<typeof slotsByDay>) =>
  Object.fromEntries([...days].map(([day, slots]) => [day, slots.map(({ start }) => start)]));

it("covers days in moments of a zone, with a day more at either end when asked", () => {
  expect(momentsOf("2026-12-01", "2026-12-31", "Europe/Berlin")).toEqual({
    start: "2026-11-30T23:00:00.000Z",
    end: "2026-12-31T23:00:00.000Z",
  });
  expect(momentsOf("2026-12-01", "2026-12-31", "Europe/Berlin", 1)).toEqual({
    start: "2026-11-29T23:00:00.000Z",
    end: "2027-01-01T23:00:00.000Z",
  });
});

it("begins and ends with the day where the clocks change on its edge", () => {
  // 25 October has 25 hours in Berlin, 29 March has 23.
  const hours = ({ start, end }: { start: string; end: string }) =>
    (Date.parse(end) - Date.parse(start)) / 3_600_000;
  expect(hours(momentsOf("2026-10-25", "2026-10-25", "Europe/Berlin"))).toBe(25);
  expect(hours(momentsOf("2026-03-29", "2026-03-29", "Europe/Berlin"))).toBe(23);
});

it("knows whether what was loaded for one zone is enough for another", () => {
  const loaded = momentsOf("2026-12-01", "2026-12-31", "Europe/Berlin", 1);
  const needed = (zone: string) => momentsOf("2026-12-01", "2026-12-31", zone);
  expect(coversDays(loaded, needed("America/Los_Angeles"))).toBe(true);
  expect(coversDays(loaded, needed("Pacific/Kiritimati"))).toBe(true);
  // From one side of the date line to the other it is more than a day.
  const west = momentsOf("2026-12-01", "2026-12-31", "Pacific/Pago_Pago", 1);
  expect(coversDays(west, needed("Pacific/Kiritimati"))).toBe(false);
});

it("sorts slots, takes the free one of two at one moment, and leaves out what is no moment", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const slots = readSlots([
    "2026-12-24T15:00:00Z",
    { start: "2026-12-24T14:00:00Z", disabled: true },
    { start: "2026-12-24T15:00:00+01:00", note: "with Ines" },
    { start: "2026-12-24T16:00:00Z", seats: 0 },
    "14:00",
  ]);
  expect(slots.map(({ start, isFree }) => [start, isFree])).toEqual([
    ["2026-12-24T15:00:00+01:00", true],
    ["2026-12-24T15:00:00Z", true],
    ["2026-12-24T16:00:00Z", false],
  ]);
  expect(slots[0]).toMatchObject({ note: "with Ines", at: Date.UTC(2026, 11, 24, 14) });
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('"14:00"'));
  warn.mockRestore();
});

it("puts a slot on the day that the zone has at that moment", () => {
  const slots = readSlots(["2026-12-24T22:30:00Z", "2026-12-24T23:30:00Z", "2026-12-24T03:00:00Z"]);
  expect(starts(slotsByDay(slots, "Europe/Berlin"))).toEqual({
    "2026-12-24": ["2026-12-24T03:00:00Z", "2026-12-24T22:30:00Z"],
    "2026-12-25": ["2026-12-24T23:30:00Z"],
  });
  expect(starts(slotsByDay(slots, "America/New_York"))).toEqual({
    "2026-12-23": ["2026-12-24T03:00:00Z"],
    "2026-12-24": ["2026-12-24T22:30:00Z", "2026-12-24T23:30:00Z"],
  });
});

it("counts the hour that comes twice as two slots", () => {
  const slots = readSlots(["2026-10-25T00:30:00Z", "2026-10-25T01:30:00Z"]);
  expect(slotsByDay(slots, "Europe/Berlin").get("2026-10-25")).toHaveLength(2);
});

it("works each list out once for a zone", () => {
  const slots = readSlots(["2026-12-24T22:30:00Z"]);
  expect(slotsByDay(slots, "Europe/Berlin")).toBe(slotsByDay(slots, "Europe/Berlin"));
  expect(slotsByDay(slots, "Asia/Tokyo").has("2026-12-25")).toBe(true);
  expect(slotsByDay(slots, "Europe/Berlin").has("2026-12-24")).toBe(true);
});

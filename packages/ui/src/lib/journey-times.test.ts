import { describe, expect, it } from "vitest";
import { isWithoutPlace, journeyFacts } from "./journey-times.js";

const leg = (leaves: string, arrives: string, more = {}) => ({ leaves, arrives, ...more });

describe("journeyFacts", () => {
  it("shows the clocks of each place, and isn't bent by the zones between them", () => {
    // Three hours by the clocks, and eight in the air.
    const facts = journeyFacts([
      leg("2026-12-24T10:00:00+00:00", "2026-12-24T13:05:00-05:00", { mode: "plane" }),
    ]);
    expect(facts?.leaves.expected).toBe("2026-12-24T10:00");
    expect(facts?.arrives.expected).toBe("2026-12-24T13:05");
    expect(facts?.minutes).toBe(8 * 60 + 5);
    expect(facts?.days).toBe(0);
    expect(facts?.changes).toEqual([]);
  });

  it("takes zones for texts in UTC, over a change of the clocks too", () => {
    // In the night to 25 October 2026 the clocks in Vienna go back at three.
    const facts = journeyFacts([
      leg("2026-10-24T20:10:00Z", "2026-10-25T07:25:00Z", {
        fromZone: "Europe/Vienna",
        toZone: "Europe/Berlin",
      }),
    ]);
    expect(facts?.leaves.expected).toBe("2026-10-24T22:10");
    expect(facts?.arrives.expected).toBe("2026-10-25T08:25");
    expect(facts?.minutes).toBe(11 * 60 + 15);
    expect(facts?.days).toBe(1);
  });

  it("can arrive on the day before", () => {
    const facts = journeyFacts([
      leg("2026-12-24T01:00:00+13:00", "2026-12-23T09:00:00-10:00", { mode: "plane" }),
    ]);
    expect(facts).toMatchObject({ days: -1, minutes: 7 * 60 });
  });

  it("says how long there is for a change, and when that is tight", () => {
    const at = (minute: string) => `2026-12-24T12:${minute}:00+01:00`;
    const facts = journeyFacts([
      leg("2026-12-24T10:00:00+01:00", at("00")),
      leg(at("25"), at("40")),
      leg(at("49"), at("55")),
      leg(at("55"), "2026-12-24T13:30:00+01:00"),
    ]);
    expect(facts?.changes).toEqual([
      { minutes: 25, state: "fine" },
      { minutes: 9, state: "tight" },
      { minutes: 0, state: "tight" },
    ]);
  });

  it("wants more time before and after a flight, unless you say how much", () => {
    const legs = [
      leg("2026-12-24T08:00:00+01:00", "2026-12-24T09:00:00+01:00", { mode: "train" }),
      leg("2026-12-24T09:45:00+01:00", "2026-12-24T11:00:00+01:00", { mode: "plane" }),
    ];
    expect(journeyFacts(legs)?.changes).toEqual([{ minutes: 45, state: "tight" }]);
    expect(journeyFacts(legs, 30)?.changes).toEqual([{ minutes: 45, state: "fine" }]);
  });

  it("takes a walk for no change, and the time after it for the next one", () => {
    const at = (time: string) => `2026-12-24T${time}:00+01:00`;
    const walk = { mode: "walk" };
    const ride = (delay?: number) =>
      journeyFacts([
        leg(at("09:50"), at("10:00"), walk),
        leg(at("10:02"), at("12:00"), { mode: "train", delay }),
        leg(at("12:00"), at("12:08"), walk),
        leg(at("12:20"), at("14:00"), { mode: "bus" }),
        leg(at("14:00"), at("14:05"), walk),
      ]);
    expect(ride()?.changes).toEqual([null, null, { minutes: 12, state: "fine" }, null]);
    // Whoever is late walks later.
    const late = ride(20);
    expect(late?.legs[2]).toMatchObject({
      leaves: { expected: "2026-12-24T12:20", late: 20 },
      arrives: { expected: "2026-12-24T12:28" },
      minutes: 8,
    });
    expect(late?.changes).toEqual([null, null, { minutes: -8, state: "missed" }, null]);
    expect(late?.arrives).toMatchObject({ expected: "2026-12-24T14:05", late: 0 });
  });

  it("wants more time after a flight when one walks to the train, too", () => {
    const facts = journeyFacts([
      leg("2026-12-24T08:00:00+01:00", "2026-12-24T09:00:00+01:00", { mode: "plane" }),
      leg("2026-12-24T09:00:00+01:00", "2026-12-24T09:10:00+01:00", { mode: "walk" }),
      leg("2026-12-24T09:50:00+01:00", "2026-12-24T11:00:00+01:00", { mode: "train" }),
    ]);
    expect(facts?.changes).toEqual([null, { minutes: 40, state: "tight" }]);
  });

  it("counts a delay into the length, the day and the change after it", () => {
    const facts = journeyFacts([
      leg("2026-12-24T22:10:00+01:00", "2026-12-24T23:45:00+01:00", { delay: 25 }),
      leg("2026-12-25T00:05:00+01:00", "2026-12-25T06:00:00+01:00"),
    ]);
    expect(facts?.leaves).toMatchObject({
      planned: "2026-12-24T22:10",
      expected: "2026-12-24T22:35",
      late: 25,
    });
    expect(facts?.legs[0]?.arrives.expected).toBe("2026-12-25T00:10");
    expect(facts?.changes).toEqual([{ minutes: -5, state: "missed" }]);
    expect(facts?.minutes).toBe(7 * 60 + 25);
  });

  it("can make up for a delay on the way, and takes no other number for one", () => {
    const times = ["2026-12-24T10:00:00+01:00", "2026-12-24T12:00:00+01:00"] as const;
    expect(journeyFacts([leg(...times, { delay: 20, arrivalDelay: 5 })])).toMatchObject({
      minutes: 105,
      arrives: { expected: "2026-12-24T12:05", late: 5 },
    });
    for (const delay of [Number.NaN, -10, 0])
      expect(journeyFacts([leg(...times, { delay })])?.leaves.late).toBe(0);
  });

  it("knows nothing without a leg, and refuses a time without a zone", () => {
    expect(journeyFacts([])).toBeNull();
    expect(() => journeyFacts([leg("2026-12-24T10:00", "2026-12-24T12:00")])).toThrow(RangeError);
  });
});

it("tells a time in UTC from one at a place", () => {
  expect(isWithoutPlace("2026-12-24T10:00:00Z")).toBe(true);
  expect(isWithoutPlace("2026-12-24T10:00:00+00:00")).toBe(false);
});

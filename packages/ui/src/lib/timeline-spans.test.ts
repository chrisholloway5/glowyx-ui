import { describe, expect, it } from "vitest";
import {
  itemAt,
  itemInNextLane,
  laneTracks,
  spanLength,
  type TimelineSpan,
  timelineItems,
  timelineRows,
  timelineStates,
  timelineSum,
} from "./timeline-spans.js";

const span = (lane: number, from: number, to: number, state = 0): TimelineSpan => ({
  row: 0,
  lane,
  from,
  to,
  state,
  moment: from === to,
});
const itemsOf = (spans: TimelineSpan[], range: [number, number], pixel: number, merge = false) =>
  timelineItems(spans, laneTracks(spans, 2).tracks, range, pixel, merge);
const ends = (items: { from: number; to: number }[]) => items.map(({ from, to }) => [from, to]);

describe("laneTracks", () => {
  it("keeps to one track what follows, and gives what overlaps the first free one", () => {
    const spans = [span(0, 0, 10), span(0, 10, 20), span(0, 5, 12), span(0, 12, 15), span(1, 0, 3)];
    const { tracks, counts } = laneTracks(spans, 3);
    expect(spans.map((one) => tracks.get(one))).toEqual([0, 0, 1, 1, 0]);
    expect(counts.slice(0, 2)).toEqual([2, 1]);
  });
});

describe("timelineItems", () => {
  it("keeps long spans as they are, whatever they touch", () => {
    const spans = [span(0, 0, 50), span(0, 50, 100), span(0, 100, 150, 1)];
    expect(ends(itemsOf(spans, [0, 150], 1))).toEqual([
      [0, 50],
      [50, 100],
      [100, 150],
    ]);
  });

  it("makes one of short ones that lie close, but only of one state", () => {
    const spans = [span(0, 0, 1), span(0, 2, 3), span(0, 4, 5, 1), span(0, 90, 91)];
    const items = itemsOf(spans, [0, 100], 1);
    expect(items.map((item) => [item.spans.length, item.state])).toEqual([
      [2, 0],
      [1, 1],
      [1, 0],
    ]);
    // Seen from near they are apart.
    expect(itemsOf(spans, [0, 10], 0.01)).toHaveLength(3);
  });

  it("joins close moments of any state, and says that they are mixed", () => {
    const [group, alone] = itemsOf([span(0, 0, 0), span(0, 5, 5, 1), span(0, 60, 60)], [0, 100], 1);
    expect(group).toMatchObject({ moment: true, state: -1, from: 0, to: 5 });
    expect(alone?.spans).toHaveLength(1);
  });

  it("leaves out what lies beyond the stretch or only touches it", () => {
    const spans = [span(0, 0, 10), span(0, 10, 20), span(0, 20, 30), span(0, 20, 20)];
    expect(ends(itemsOf(spans, [10, 20], 0.001))).toEqual([
      [10, 20],
      [20, 20],
    ]);
  });

  it("merges all that meet in one state when it is told to", () => {
    const spans = [span(0, 0, 50), span(0, 40, 80), span(0, 45, 60, 1), span(0, 90, 99)];
    expect(ends(itemsOf(spans, [0, 100], 1, true))).toEqual([
      [0, 80],
      [45, 60],
      [90, 99],
    ]);
  });
});

describe("itemInNextLane", () => {
  const items = [span(0, 0, 10), span(1, 0, 4), span(1, 4, 9), span(3, 20, 30)];

  it("goes to the one at the same time, or else the nearest", () => {
    expect(itemInNextLane(items, 0, 1, 2)).toBe(1);
    expect(itemInNextLane(items, 0, 1, 4)).toBe(2);
    expect(itemInNextLane(items, 0, 1, 10)).toBe(2);
    expect(itemInNextLane(items, 1, -1, 7)).toBe(0);
  });

  it("passes over an empty lane, and ends at the last", () => {
    expect(itemInNextLane(items, 1, 1, 7)).toBe(3);
    expect(itemInNextLane(items, 3, 1, 25)).toBeNull();
  });
});

describe("spanLength", () => {
  it("writes the two largest units, and long ones in years", () => {
    const second = 1000;
    const hour = 3600 * second;
    const day = 24 * hour;
    expect(spanLength(second, "en-US")).toBe("1 second");
    expect(spanLength(0.75 * hour, "en-US")).toBe("45 minutes");
    expect(spanLength(3 * hour + 20 * 60 * second, "en-US")).toMatch(/^3 hours,? 20 minutes$/);
    expect(spanLength(12 * day, "en-US")).toBe("12 days");
    expect(spanLength(87 * 365.25 * day, "en-US")).toBe("87 years");
  });
});

describe("timelineRows", () => {
  const data = [
    { lane: "B", from: 5, to: 9, state: "on" },
    { lane: "A", from: 1, to: null, state: "off" },
    { lane: "B", from: 5, to: 2, state: "" },
    { lane: "B", from: null, to: 3, state: "on" },
  ];
  const read = (options: { now?: number; laneOrder?: "given" | "first" | "longest" } = {}) =>
    timelineRows(data, {
      keys: {
        laneKey: "lane",
        startKey: "from",
        endKey: "to",
        stateKey: "state",
        nameKey: undefined,
        idKey: undefined,
      },
      states: [{ value: "off", label: "Off" }],
      events: [{ lane: "C", at: 12, label: "Van" }],
      now: options.now ?? null,
      laneOrder: options.laneOrder ?? "given",
      read: (at) => at as number | null,
    });

  it("leaves out what can't be drawn, and ends what is open where the data does", () => {
    const { spans, all, first, last } = read();
    expect(ends(spans)).toEqual([
      [5, 9],
      [1, 12],
      [12, 12],
    ]);
    expect(all).toHaveLength(5);
    expect([first, last]).toEqual([1, 12]);
    expect(ends(read({ now: 20 }).spans)[1]).toEqual([1, 20]);
  });

  it("adds states and lanes that nobody listed, and tells rows apart", () => {
    const { states, laneNames, spans, all } = read();
    expect(states.map(({ label }) => label)).toEqual(["Off", "on"]);
    expect(laneNames).toEqual(["B", "A", "C"]);
    expect(spans.map(({ state }) => state)).toEqual([1, 0, -1]);
    expect(new Set(all.map(({ id }) => id)).size).toBe(5);
  });

  it("orders the lanes, and the spans with them", () => {
    const { lanes, spans } = read({ laneOrder: "first" });
    expect(lanes.map(({ name }) => name)).toEqual(["A", "B", "C"]);
    expect(spans.map(({ lane }) => lane)).toEqual([1, 0, 2]);
    expect(read({ laneOrder: "longest" }).lanes[0]?.name).toBe("A");
  });
});

it("names a span by its lane and its start, a Date as the same text on every device", () => {
  const start = new Date(Date.UTC(2026, 2, 10, 6));
  const { all } = timelineRows([{ lane: "A", from: start }], {
    keys: {
      laneKey: "lane",
      startKey: "from",
      endKey: undefined,
      stateKey: undefined,
      nameKey: undefined,
      idKey: undefined,
    },
    states: [{ value: "", label: "" }],
    events: [],
    now: null,
    laneOrder: "given",
    read: (at) => (at as Date).getTime(),
  });
  expect(all[0]?.id).toBe("A 2026-03-10T06:00:00.000Z");
});

describe("what an item holds", () => {
  it("counts time that overlaps once, and gaps not at all", () => {
    expect(timelineSum({ spans: [span(0, 0, 10), span(0, 5, 12), span(0, 20, 25)] })).toBe(17);
  });

  it("counts its spans by state", () => {
    expect(timelineStates({ spans: [span(0, 0, 0, 1), span(0, 1, 1), span(0, 2, 2, 1)] })).toEqual([
      { state: 1, count: 2 },
      { state: 0, count: 1 },
    ]);
  });
});

describe("itemAt", () => {
  const marks = [
    { x: 50, y: 50, width: 100, height: 20 },
    { x: 30, y: 50, width: 1, height: 20 },
    { x: 50, y: 90, width: 10, height: 10 },
  ];
  const plot = { width: 200, height: 100 };

  it("takes the shorter of two under the pointer", () => {
    expect(itemAt(marks, { ...plot, x: 60, y: 50 })).toBe(1);
    expect(itemAt(marks, { ...plot, x: 63, y: 50 })).toBe(1);
    expect(itemAt(marks, { ...plot, x: 100, y: 50 })).toBe(0);
  });

  it("takes the nearest within 24 pixels, and none beyond", () => {
    expect(itemAt(marks, { ...plot, x: 100, y: 80 })).toBe(2);
    expect(itemAt(marks, { ...plot, x: 100, y: 10 })).toBeNull();
  });
});

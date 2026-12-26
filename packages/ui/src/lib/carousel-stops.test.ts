import { describe, expect, it } from "vitest";
import {
  type CarouselSpot,
  restsOf,
  slideAt,
  stepFrom,
  stopOf,
  stopsOf,
} from "./carousel-stops.js";

/** So many slides of one size in a row, as a browser would lay them out. */
function row(count: number, { size = 100, gap = 10, room = 100 } = {}) {
  const spots: CarouselSpot[] = Array.from({ length: count }, (_, at) => ({
    start: at * (size + gap),
    size,
  }));
  const whole = count * size + (count - 1) * gap;
  return { spots, view: { room, max: Math.max(0, whole - room) } };
}

describe("restsOf", () => {
  it("gives each slide its place, and no more than there is to scroll", () => {
    const { spots, view } = row(5, { room: 320 });
    // Three fit: the fourth and the fifth never get to the start.
    expect(restsOf(spots, view)).toEqual([0, 110, 220, 220, 220]);
  });

  it("centres them, but for those at the ends", () => {
    const { spots, view } = row(4, { room: 200 });
    expect(restsOf(spots, view, "center")).toEqual([0, 60, 170, 230]);
  });
});

describe("stopsOf", () => {
  const stops = (count: number, room: number, perMove?: number | "page") => {
    const { spots, view } = row(count, { room });
    return stopsOf(spots, restsOf(spots, view), view, perMove);
  };

  it("is every slide where one shows at a time", () => {
    expect(stops(4, 100)).toEqual([0, 1, 2, 3]);
  });

  it("ends with the first slide that stands at the end", () => {
    expect(stops(5, 320)).toEqual([0, 1, 2]);
  });

  it("goes on by several, and takes the last step as short as it is", () => {
    expect(stops(8, 100, 3)).toEqual([0, 3, 6, 7]);
    expect(stops(8, 320, 3)).toEqual([0, 3, 5]);
  });

  it("goes on by what is wholly in view", () => {
    expect(stops(8, 320, "page")).toEqual([0, 3, 5]);
    // Two and a half show: the third isn't whole, so it is the next.
    expect(stops(6, 270, "page")).toEqual([0, 2, 4]);
    // None is whole: one at a time.
    expect(stops(3, 80, "page")).toEqual([0, 1, 2]);
  });

  it("is one stop when all fit, and with one slide or none", () => {
    expect(stops(3, 320)).toEqual([0]);
    expect(stops(1, 100)).toEqual([0]);
    expect(stops(0, 100)).toEqual([0]);
  });

  it("counts two that stand at the same place once", () => {
    const { spots, view } = row(6, { room: 320 });
    const rests = restsOf(spots, view, "center");
    // The second is in the middle already while the first is at the start.
    expect(rests.slice(0, 3)).toEqual([0, 0, 110]);
    expect(stopsOf(spots, rests, view)).toEqual([0, 2, 3, 4]);
  });

  it.each([0, -2, Number.NaN, 1.5])("takes a step of %s for one of one", (perMove) => {
    expect(stops(3, 100, perMove)).toEqual([0, 1, 2]);
  });

  it("reaches the last one at widths that are no whole pixels", () => {
    const { spots } = row(7, { size: 333.33, gap: 16 });
    // The browser gives whole numbers for what it scrolls.
    const view = { room: 333, max: Math.round(7 * 333.33 + 6 * 16) - 333 };
    expect(stopsOf(spots, restsOf(spots, view), view)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

describe("slideAt", () => {
  const rests = [0, 110, 220, 220, 220];

  it("is the nearest one", () => {
    expect(slideAt(rests, 50, 0)).toBe(0);
    expect(slideAt(rests, 60, 0)).toBe(1);
    expect(slideAt(rests, 219.4, 1)).toBe(2);
  });

  it("stays with the one that was asked for while it is in its place", () => {
    expect(slideAt(rests, 220, 4)).toBe(4);
    expect(slideAt(rests, 110, 4)).toBe(1);
  });

  it("is the first one of an empty row", () => {
    expect(slideAt([], 0, 3)).toBe(0);
  });
});

describe("stepFrom and stopOf", () => {
  const stops = [0, 3, 5];

  it("goes from stop to stop, also from a slide between two", () => {
    expect(stepFrom(stops, 0, 1)).toBe(3);
    expect(stepFrom(stops, 1, 1)).toBe(3);
    expect(stepFrom(stops, 4, -1)).toBe(3);
    expect(stepFrom(stops, 3, -1)).toBe(0);
  });

  it("ends, or goes round", () => {
    expect(stepFrom(stops, 5, 1)).toBeUndefined();
    expect(stepFrom(stops, 0, -1)).toBeUndefined();
    expect(stepFrom(stops, 5, 1, true)).toBe(0);
    expect(stepFrom(stops, 0, -1, true)).toBe(5);
  });

  it("takes a slide after the last stop for that stop", () => {
    expect(stepFrom(stops, 7, 1)).toBeUndefined();
    expect(stepFrom(stops, 7, -1)).toBe(3);
  });

  it("says which stop a slide belongs to", () => {
    expect([0, 1, 3, 4, 5, 7].map((slide) => stopOf(stops, slide))).toEqual([0, 0, 1, 1, 2, 2]);
    expect(stopOf([], 2)).toBe(0);
  });
});

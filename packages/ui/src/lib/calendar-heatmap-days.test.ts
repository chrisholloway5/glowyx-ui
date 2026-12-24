import { describe, expect, it } from "vitest";
import {
  dayBlocks,
  dayInBlock,
  dayStep,
  monthStarts,
  placeInBlock,
  readDays,
  sumDays,
} from "./calendar-heatmap-days.js";

const MONDAY = 1;
const range = (from: string, to: string) => readDays([], from, to);

describe("readDays", () => {
  it("has every day between the first and the last, in order", () => {
    const days = readDays([
      { date: "2026-01-02", value: 3 },
      { date: "2025-12-30", value: 1 },
    ]);
    expect(days.map(({ date }) => date)).toEqual([
      "2025-12-30",
      "2025-12-31",
      "2026-01-01",
      "2026-01-02",
    ]);
    expect(days.map(({ recorded }) => recorded)).toEqual([true, false, false, true]);
  });

  it("adds up two rows of one day, and keeps a missing value missing", () => {
    const days = readDays([
      { date: "2026-03-01", value: 2 },
      { date: "2026-03-01", value: 3 },
      { date: "2026-03-01", value: null },
      { date: "2026-03-02", value: null },
    ]);
    expect(days.map(({ value }) => value)).toEqual([5, null]);
    expect(days[1]?.recorded).toBe(true);
  });

  it("knows leap days", () => {
    expect(range("2024-01-01", "2024-12-31")).toHaveLength(366);
    expect(range("2024-02-28", "2024-03-01")[1]?.date).toBe("2024-02-29");
    expect(range("2026-02-28", "2026-03-01")).toHaveLength(2);
  });

  it("passes over what isn't a day", () => {
    const days = readDays([
      { date: "2026-02-30", value: 1 },
      { date: "2026-03-01T23:00:00Z", value: 1 },
      { date: "2026-03-02", value: 1 },
    ]);
    expect(days.map(({ date }) => date)).toEqual(["2026-03-02"]);
    expect(readDays([{ date: "yesterday" }])).toEqual([]);
  });

  it("turns a range round, draws one day, and nothing where the data ends before", () => {
    expect(range("2026-03-03", "2026-03-01")).toHaveLength(3);
    expect(range("2026-03-03", "2026-03-03")).toHaveLength(1);
    expect(readDays([{ date: "2026-01-01", value: 1 }], "2026-02-01")).toEqual([]);
  });

  it("keeps the last ten years of a range with a mistyped year", () => {
    const days = range("0202-01-01", "2026-12-31");
    expect(days).toHaveLength(3660);
    expect(days.at(-1)?.date).toBe("2026-12-31");
  });
});

describe("dayBlocks", () => {
  // 1 January 2026 was a Thursday.
  const year = range("2026-01-01", "2026-12-31");

  it("puts the days in weeks that begin where they are told to", () => {
    expect(dayBlocks(year, "weeks", MONDAY)).toEqual([
      { id: "weeks", from: 0, count: 365, lead: 3, weeks: 53 },
    ]);
    expect(dayBlocks(year, "weeks", 0)[0]?.lead).toBe(4);
    // A leap year that begins on the last day of a week.
    expect(dayBlocks(range("2028-01-01", "2028-12-31"), "weeks", 0)[0]?.weeks).toBe(54);
  });

  it("has a block for each month, also for a part of one", () => {
    const blocks = dayBlocks(range("2025-12-30", "2026-02-02"), "months", MONDAY);
    expect(blocks.map(({ id, count }) => [id, count])).toEqual([
      ["2025-12", 2],
      ["2026-01", 31],
      ["2026-02", 2],
    ]);
  });

  it("finds a day by its place, and nothing outside", () => {
    const [block] = dayBlocks(year, "weeks", MONDAY);
    if (!block) throw new Error("no block");
    for (const day of [0, 3, 4, 200, 364]) {
      const { week, weekday } = placeInBlock(block, day);
      expect(dayInBlock(block, week, weekday)).toBe(day);
    }
    expect(dayInBlock(block, 0, 2)).toBeNull();
    expect(dayInBlock(block, 52, 6)).toBeNull();
  });
});

describe("monthStarts", () => {
  const starts = (from: string, to: string, room = 2) => {
    const days = range(from, to);
    const [block] = dayBlocks(days, "weeks", MONDAY);
    return block ? monthStarts(days, block, () => room) : [];
  };

  it("stands over the first whole week of a month", () => {
    expect(starts("2026-01-01", "2026-03-31")).toEqual([
      { week: 0, month: "2026-01" },
      { week: 5, month: "2026-02" },
      { week: 9, month: "2026-03" },
    ]);
  });

  it("drops the first name where it would touch the next", () => {
    const from = ["2026-01-26", "2026-03-31"] as const;
    expect(starts(...from, 1)[0]?.month).toBe("2026-01");
    expect(starts(...from, 2)[0]?.month).toBe("2026-02");
  });

  it("names the month of a single day", () => {
    expect(starts("2026-03-29", "2026-03-29")).toEqual([{ week: 0, month: "2026-03" }]);
  });
});

describe("dayStep", () => {
  const days = readDays(
    [
      { date: "2026-01-20", value: 4 },
      { date: "2026-02-10", value: 0 },
      { date: "2026-02-11", value: 2 },
    ],
    "2026-01-01",
    "2026-02-28",
  );
  const step = (view: "weeks" | "months", from: string, key: string, rtl = false) => {
    const at = dayStep(
      days,
      dayBlocks(days, view, MONDAY),
      view,
      rtl,
    )(
      days.findIndex(({ date }) => date === from),
      key,
    );
    return at === null ? null : days[at]?.date;
  };

  it("goes as the weeks lie: sideways by a week, up and down by a day of it", () => {
    expect(step("weeks", "2026-01-13", "ArrowRight")).toBe("2026-01-20");
    expect(step("weeks", "2026-01-13", "ArrowLeft")).toBe("2026-01-06");
    expect(step("weeks", "2026-01-13", "ArrowDown")).toBe("2026-01-14");
    expect(step("weeks", "2026-01-13", "ArrowUp")).toBe("2026-01-12");
  });

  it("stops at the edges of the picture", () => {
    // A Sunday is the lowest cell, and a Monday the highest.
    expect(step("weeks", "2026-01-18", "ArrowDown")).toBe("2026-01-18");
    expect(step("weeks", "2026-01-12", "ArrowUp")).toBe("2026-01-12");
    expect(step("weeks", "2026-01-02", "ArrowLeft")).toBe("2026-01-02");
    expect(step("weeks", "2026-02-27", "ArrowRight")).toBe("2026-02-27");
  });

  it("goes the other way in months, and on into the next one", () => {
    expect(step("months", "2026-01-31", "ArrowRight")).toBe("2026-02-01");
    expect(step("months", "2026-01-31", "ArrowDown")).toBe("2026-02-07");
    expect(step("months", "2026-01-13", "End")).toBe("2026-01-31");
  });

  it("follows the picture in a right-to-left page", () => {
    expect(step("weeks", "2026-01-13", "ArrowRight", true)).toBe("2026-01-06");
    expect(step("months", "2026-01-13", "ArrowLeft", true)).toBe("2026-01-14");
  });

  it("goes to the ends of a row, and to the first and the last day", () => {
    expect(step("weeks", "2026-01-20", "Home")).toBe("2026-01-06");
    expect(step("weeks", "2026-01-20", "End")).toBe("2026-02-24");
    expect(step("weeks", "2026-01-20", "Control+Home")).toBe("2026-01-01");
    expect(step("months", "2026-01-20", "Control+End")).toBe("2026-02-28");
  });

  it("goes with the Page keys to the next day that has something", () => {
    expect(step("weeks", "2026-01-20", "PageDown")).toBe("2026-02-11");
    expect(step("weeks", "2026-02-11", "PageUp")).toBe("2026-01-20");
    expect(step("weeks", "2026-02-11", "PageDown")).toBe("2026-02-11");
    expect(step("weeks", "2026-01-20", "Backspace")).toBeNull();
  });
});

describe("sumDays", () => {
  it("adds up what is known and names the first of the highest days", () => {
    const days = readDays([
      { date: "2026-01-01", value: 4 },
      { date: "2026-01-02", value: null },
      { date: "2026-01-03", value: 4 },
    ]);
    expect(sumDays(days)).toEqual({ sum: 8, best: days[0] });
  });

  it("has no highest day where nothing is known, and one where all are below 0", () => {
    expect(sumDays(range("2026-01-01", "2026-01-03"))).toEqual({ sum: 0, best: null });
    expect(sumDays(readDays([{ date: "2026-01-01", value: -2 }])).best?.value).toBe(-2);
  });
});

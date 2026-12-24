import { describe, expect, it } from "vitest";
import { readRows } from "./chart-row-names.js";

describe("readRows", () => {
  it("keeps labels as they are written, in the order of the data", () => {
    const rows = [{ day: "Mon" }, { day: 2 }, { day: null }];
    expect(readRows(rows, "day", { locale: "en-US" })).toEqual({
      names: ["Mon", "2", ""],
      order: [0, 1, 2],
    });
  });

  it("writes dates as exactly as the rows need, and one that is none as it is", () => {
    const names = (days: (string | null)[]) =>
      readRows(
        days.map((day) => ({ day })),
        "day",
        { kind: "time", locale: "en-US" },
      ).names;
    expect(names(["2026-01-01", "2026-02-01", "2026-03-01"])[1]).toBe("February 2026");
    const days = names(["2026-01-01", "soon", "2026-01-03"]);
    expect(days[0]).toContain("1");
    expect(days[1]).toBe("soon");
  });

  it("orders dates from the earliest on, without a row that has none", () => {
    const rows = ["2026-01-03", "soon", "2026-01-01"].map((day) => ({ day }));
    expect(readRows(rows, "day", { kind: "time", locale: "en-US" }).order).toEqual([2, 0]);
  });

  it("writes numbers in the language of the chart", () => {
    const rows = [{ week: 1.5 }, { week: 1000 }];
    expect(readRows(rows, "week", { kind: "number", locale: "de-DE" }).names).toEqual([
      "1,5",
      "1.000",
    ]);
  });
});

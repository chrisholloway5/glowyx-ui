import { describe, expect, it } from "vitest";
import { rowNames } from "./chart-row-names.js";

describe("rowNames", () => {
  it("keeps labels as they are written", () => {
    const rows = [{ day: "Mon" }, { day: 2 }, { day: null }];
    expect(rowNames(rows, "day", { locale: "en-US" })).toEqual(["Mon", "2", ""]);
  });

  it("writes dates as exactly as the rows need, and one that is none as it is", () => {
    const names = (days: (string | null)[]) =>
      rowNames(
        days.map((day) => ({ day })),
        "day",
        { kind: "time", locale: "en-US" },
      );
    expect(names(["2026-01-01", "2026-02-01", "2026-03-01"])[1]).toBe("February 2026");
    const days = names(["2026-01-01", "soon", "2026-01-03"]);
    expect(days[0]).toContain("1");
    expect(days[1]).toBe("soon");
  });

  it("writes numbers in the language of the chart", () => {
    const rows = [{ week: 1.5 }, { week: 1000 }];
    expect(rowNames(rows, "week", { kind: "number", locale: "de-DE" })).toEqual(["1,5", "1.000"]);
  });
});

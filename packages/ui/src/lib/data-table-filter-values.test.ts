import { describe, expect, it } from "vitest";
import {
  choiceFilter,
  chosenValues,
  editorFilter,
  orderedRange,
  rangeFilter,
  rangeText,
  withFilter,
} from "./data-table-filter-values.js";

describe("the values of Data Table Filters", () => {
  it("turns ticks into a condition and back", () => {
    for (const [chosen, multiple] of [
      [["paid", "late"], false],
      [["new"], true],
      [[""], false],
    ] as const) {
      expect(chosenValues(choiceFilter(chosen, { multiple }) ?? undefined)).toEqual(chosen);
    }
    expect(choiceFilter([])).toBeNull();
    expect(choiceFilter(["new"], { multiple: true })?.operator).toBe("include");
    // What another control has made isn't shown as if it were ticked.
    expect(chosenValues({ operator: "is-not", value: ["paid"] })).toEqual([]);
  });

  it("turns two ends into a condition and back", () => {
    expect(rangeFilter("number", ["10", "20"])).toEqual({ operator: "between", value: [10, 20] });
    expect(rangeFilter("number", ["0", ""])).toEqual({ operator: "at-least", value: 0 });
    expect(rangeFilter("date", ["", "2026-01-31"])).toEqual({
      operator: "until",
      value: "2026-01-31",
    });
    expect(rangeFilter("date", ["", ""])).toBeNull();
    for (const range of [
      ["10", "20"],
      ["0", ""],
      ["", "5"],
    ] as const) {
      expect(rangeText(rangeFilter("number", range) ?? undefined)).toEqual(range);
    }
    expect(rangeText({ operator: "is", value: 7 })).toEqual(["7", "7"]);
    expect(rangeText({ operator: "more", value: 7 })).toEqual(["", ""]);
  });

  it("puts a range the right way round, numbers by their size", () => {
    expect(orderedRange("number", ["100", "20"])).toEqual(["20", "100"]);
    expect(orderedRange("number", ["20", "100"])).toEqual(["20", "100"]);
    expect(orderedRange("number", ["100", ""])).toEqual(["100", ""]);
    expect(orderedRange("date", ["2026-02-01", "2026-01-01"])).toEqual([
      "2026-01-01",
      "2026-02-01",
    ]);
  });

  it("finds the operator for what an editor of one's own gives", () => {
    expect(editorFilter({ kind: "date" }, ["2026-01-01", "2026-01-31"])).toEqual({
      operator: "between",
      value: ["2026-01-01", "2026-01-31"],
    });
    expect(editorFilter({ kind: "date" }, ["2026-01-01", null])?.operator).toBe("from");
    expect(editorFilter({ kind: "text" }, "ada")?.operator).toBe("contains");
    expect(editorFilter({ kind: "number", operators: ["more"] }, 3)?.operator).toBe("more");
    expect(editorFilter({ kind: "text" }, "")).toBeNull();
  });

  it("puts one filter in the place of all on its column", () => {
    const filters = [
      { id: "1", field: "a", operator: "is", value: ["x"] },
      { id: "2", field: "b", operator: "is", value: ["y"] },
      { id: "3", field: "a", operator: "is-not", value: ["z"] },
    ];
    expect(withFilter(filters, "a", { operator: "empty", value: undefined })).toEqual([
      { id: "1", field: "a", operator: "empty", value: undefined },
      filters[1],
    ]);
    expect(withFilter(filters, "a", null)).toEqual([filters[1]]);
    expect(withFilter([], "c", { operator: "is", value: 1 })).toEqual([
      { id: "c", field: "c", operator: "is", value: 1 },
    ]);
  });
});

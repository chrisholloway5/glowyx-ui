import { describe, expect, it } from "vitest";
import { type ChartNumbers, chartToCsv } from "./chart-export-csv.js";

const numbers = (more: Partial<ChartNumbers> = {}): ChartNumbers => ({
  rows: ["Jan", "Feb"],
  series: [{ label: "Online" }, { label: "Shop" }],
  values: [
    [1840.5, null],
    [1261, 1194.25],
  ],
  ...more,
});
const csv = (chart: ChartNumbers | Element, options = {}) =>
  chartToCsv(chart, { bom: false, ...options });

describe("chartToCsv", () => {
  it("writes raw numbers, and nothing for a missing one", () => {
    expect(csv(numbers(), { indexLabel: "Month" })).toBe(
      "Month,Online,Shop\r\nJan,1840.5,1261\r\nFeb,,1194.25\r\n",
    );
    expect(chartToCsv(numbers()).startsWith("\uFEFF")).toBe(true);
  });

  it("quotes commas, quotes and line breaks, and runs no formula", () => {
    expect(
      csv(
        numbers({
          rows: ["Bread, sliced", '=HYPERLINK("x")'],
          series: [{ label: "Sold\nin a day" }, { label: 'The "other"' }],
        }),
      ),
    ).toBe(
      ',"Sold\nin a day","The ""other"""\r\n"Bread, sliced",1840.5,1261\r\n"\'=HYPERLINK(""x"")",,1194.25\r\n',
    );
  });

  it("has only what shows", () => {
    expect(csv(numbers({ series: [{ label: "Online", hidden: true }, { label: "Shop" }] }))).toBe(
      ",Shop\r\nJan,1261\r\nFeb,1194.25\r\n",
    );
    expect(csv(numbers({ visible: [1] }))).toBe(",Online,Shop\r\nFeb,,1194.25\r\n");
    expect(csv(numbers({ visible: [] }))).toBe(",Online,Shop\r\n");
  });

  it("writes times as spreadsheets read them, in the chart's zone", () => {
    const noon = Date.UTC(2026, 0, 1, 12);
    const at = (...values: (number | null)[]) =>
      csv(numbers({ indexScale: { values, unit: "day" } }))
        .split("\r\n")
        .slice(1, -1)
        .map((line) => line.split(",")[0]);
    expect(at(Date.UTC(2026, 0, 1), Date.UTC(2026, 0, 2))).toEqual(["2026-01-01", "2026-01-02"]);
    expect(at(noon, null)).toEqual(["2026-01-01 12:00:00", ""]);
    expect(
      csv(numbers({ indexScale: { values: [noon, noon], unit: "hour" }, timeZone: "Asia/Tokyo" })),
    ).toContain("2026-01-01 21:00:00");
  });

  it("writes the numbers of an axis of numbers, not their texts", () => {
    const index = { values: [1000, 2000] };
    expect(
      csv(numbers({ rows: ["1,000", "2,000"], ids: ["1000", "2000"], indexScale: index })),
    ).toContain("\r\n1000,1840.5");
  });

  it("writes tabs for the clipboard", () => {
    expect(chartToCsv(numbers(), { format: "tsv" })).toMatch(
      /^\tOnline\tShop\r?\nJan\t1840.5\t1261/,
    );
  });

  it("reads the hidden table of an element", () => {
    const chart = document.createElement("figure");
    chart.innerHTML =
      "<table><thead><tr><th>month</th><th>Online</th></tr></thead><tbody><tr><th>Jan</th><td>$1,841</td></tr><tr><td colspan='2'>And 40 more</td></tr></tbody></table>";
    expect(csv(chart)).toBe('month,Online\r\nJan,"$1,841"\r\n');
    expect(csv(chart, { indexLabel: "Month" })).toMatch(/^Month,/);
  });

  it("says what to do when there is none", () => {
    expect(() => chartToCsv(document.createElement("div"))).toThrow(/Give them to `data`/);
  });
});

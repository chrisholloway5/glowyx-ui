import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Histogram, type HistogramProps } from "./histogram.js";

interface Row {
  group: string;
  ms: number | null;
}
const rows = (values: readonly (number | null)[], group = "A"): Row[] =>
  values.map((ms) => ({ group, ms }));
/** 0.5, 1.5 and so on: a value in the middle of each whole step. */
const halves = (count: number, group = "A") =>
  rows(
    Array.from({ length: count }, (_, i) => i + 0.5),
    group,
  );

type Given = Partial<Extract<HistogramProps<Row>, { data: readonly Row[] }>>;
const chart = (props: Given = {}) => (
  <Histogram
    data={halves(40)}
    valueKey="ms"
    binWidth={10}
    label="Times"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="histogram-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Times" });
const figure = () => screen.getByRole("figure");
const heights = (series?: string) =>
  slots("bar")
    .filter((bar) => series === undefined || bar.dataset.series === series)
    .map((bar) => Number.parseFloat(bar.style.height));
/** What the slider says on each bar, from the left. */
const said = () =>
  Array.from({ length: Number(slider().getAttribute("max")) + 1 }, (_, i) => {
    fireEvent.change(slider(), { target: { value: String(i) } });
    return slider().getAttribute("aria-valuetext");
  });
const table = () =>
  screen
    .getAllByRole("row")
    .map((row) => Array.from(row.querySelectorAll("th,td")).map((cell) => cell.textContent));
const ticks = () => slots("index-label").map((tick) => tick.textContent);

describe("Histogram", () => {
  it("counts a value on an edge once, in the range that begins there", () => {
    render(chart({ data: rows([0, 9.5, 10, 10, 19.5, 20, 30]) }));
    expect(said()).toEqual([
      "0 to under 10: Values 2 28.6%",
      "10 to under 20: Values 3 42.9%",
      "20 to 30: Values 2 28.6%",
    ]);
  });

  it("lists every range with its count and its share", () => {
    render(chart({ countLabel: "Requests" }));
    expect(table()).toEqual([
      ["Range", "Requests", "Share"],
      ["0 to under 10", "10", "25%"],
      ["10 to under 20", "10", "25%"],
      ["20 to under 30", "10", "25%"],
      ["30 to 40", "10", "25%"],
    ]);
    expect(figure()).toHaveAccessibleDescription(
      "40 values from 0.5 to 39.5, median 20, middle half 10.25 to 29.75.",
    );
  });

  it("leaves out what isn't a number", () => {
    render(chart({ data: [...halves(20), ...rows([null, Number.NaN, Number.POSITIVE_INFINITY])] }));
    expect(figure()).toHaveAccessibleDescription(/^20 values/);
  });

  it("counts what lies outside of its limits, and says so", () => {
    render(chart({ data: rows([-5, 1, 2, 3, 50, 99]), min: 0, max: 40, binWidth: 20 }));
    expect(said()).toHaveLength(2);
    expect(figure()).toHaveAccessibleDescription(/^3 values .* 3 more outside the range shown\.$/);
  });

  it("gives up to twenty whole numbers a bar each, with the number below it", () => {
    render(chart({ data: rows([1, 2, 2, 5]), binWidth: undefined }));
    expect(said().map((words) => words?.split(":")[0])).toEqual(["1", "2", "3", "4", "5"]);
    expect(ticks()).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("has its ticks at the edges of all others", () => {
    render(chart());
    expect(ticks()).toEqual(["0", "10", "20", "30", "40"]);
  });

  it("never has more than 200 bars", () => {
    render(chart({ data: halves(1000), binWidth: 0.1 }));
    expect(slots("bar").length).toBeLessThanOrEqual(200);
    expect(slots("bar").length).toBeGreaterThan(50);
  });

  it("draws equal values as one bar", () => {
    render(chart({ data: rows([7, 7, 7]), binWidth: undefined }));
    expect(slots("bar")).toHaveLength(1);
    expect(said()).toEqual(["7: Values 3 100%"]);
  });

  it("names a range of decimals by its edges, also around a whole number", () => {
    render(chart({ data: rows([0.7, 1.2, 2.4]), binWidth: undefined, edges: [0.5, 1.5, 2.5] }));
    expect(said()).toEqual(["0.5 to under 1.5: Values 2 66.7%", "1.5 to 2.5: Values 1 33.3%"]);
    expect(ticks()).toEqual(["0.5", "1.5", "2.5"]);
  });

  it("takes no notice of a limit or an edge that is no number", () => {
    const { rerender } = render(chart({ min: Number.NaN, max: Number.NaN }));
    expect(slots("bar")).toHaveLength(4);
    rerender(chart({ edges: [0, Number.NaN, 20, 40] }));
    expect(said()).toEqual(["0 to under 20: Values 20 50%", "20 to 40: Values 20 50%"]);
  });

  it("has no half values on its axis", () => {
    const steps = () => slots("tick").map((tick) => tick.textContent);
    const { rerender } = render(chart({ data: rows([5]) }));
    expect(steps()).toEqual(["0", "1"]);
    rerender(chart({ data: rows([5, 6, 15]) }));
    expect(steps()).toEqual(["0", "1", "2"]);
    rerender(chart({ data: halves(10) }));
    expect(steps()).toEqual(["0", "2", "4", "6", "8", "10"]);
    rerender(chart({ data: halves(10), valueAxis: { ticks: 1 } }));
    expect(steps()).toEqual(["0", "10"]);
  });

  it("goes by about as many bars as asked for, and by the width first", () => {
    const { rerender } = render(chart({ binWidth: undefined, bins: 8 }));
    expect(slots("bar")).toHaveLength(8);
    rerender(chart({ binWidth: 20, bins: 8 }));
    expect(slots("bar")).toHaveLength(2);
    rerender(chart({ binWidth: -1, bins: 8 }));
    expect(slots("bar")).toHaveLength(8);
  });

  it("draws ranges of different widths by how closely the values lie", () => {
    render(chart({ edges: [0, 10, 40] }));
    // As many values in each unit: 10 in 10, and 30 in 30.
    const [narrow = 0, wide = 0] = heights();
    expect(narrow).toBeGreaterThan(50);
    expect(wide).toBeCloseTo(narrow, 5);
    expect(said()).toEqual(["0 to under 10: Values 10 25%", "10 to 40: Values 30 75%"]);
    expect(document.querySelector('[data-slot="histogram-value-axis"]')).toBeNull();
  });

  it("writes shares on its axis with percent", () => {
    render(chart({ measure: "percent" }));
    const axis = document.querySelector('[data-slot="histogram-value-axis"]') as HTMLElement;
    expect(axis).toHaveTextContent("20%");
  });

  describe("with ranges that are counted already", () => {
    const ranges = [
      { from: 20, to: 60, count: 40 },
      { from: 0, to: 20, count: 10 },
      { from: 60, to: 60, count: 99 },
      { from: 60, to: 80, count: Number.NaN },
    ];
    const counted = (
      <Histogram ranges={ranges} label="Times" locale="en-US" animate="none" countLabel="People" />
    );

    it("puts them in order, and leaves out what is no range", () => {
      render(counted);
      expect(said()).toEqual([
        "0 to under 20: People 10 20%",
        "20 to under 60: People 40 80%",
        "60 to 80: People 0 0%",
      ]);
      expect(figure()).toHaveAccessibleDescription("50 values, most of them in 20 to under 60.");
    });

    it.each([
      ["without a range", []],
      ["with nothing in any", [{ from: 0, to: 20, count: 0 }]],
    ])("says so when there are no values, %s", (_, none) => {
      render(<Histogram ranges={none} label="Times" />);
      expect(screen.queryByRole("slider")).toBeNull();
      expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
    });

    it("writes their edges, for nobody knows whether they hold whole numbers", () => {
      render(<Histogram ranges={[{ from: 0.5, to: 1.5, count: 3 }]} label="Times" />);
      expect(said()).toEqual(["0.5 to 1.5: Values 3 100%"]);
    });
  });

  describe("with groups", () => {
    const data = [...halves(10, "a"), ...halves(40, "b")];

    it("draws them in the same ranges, each by its own share", () => {
      render(chart({ data, groupKey: "group", measure: "percent" }));
      const [a = 0, ...rest] = heights("a");
      const [b = 0] = heights("b");
      expect(a / b).toBeCloseTo(4, 5);
      expect(rest.every((height) => height === 0)).toBe(true);
      expect(said()[0]).toBe("0 to under 10: a 10 100%, b 10 25%");
      expect(table()[0]).toEqual(["Range", "a", "a: Share", "b", "b: Share"]);
      expect(figure()).toHaveAccessibleDescription(/a: 10 values.*b: 40 values/);
    });

    it("puts them on one another", () => {
      render(chart({ data, groupKey: "group", layout: "stacked" }));
      const [a, b] = ["a", "b"].map(
        (key) => slots("bar").find((bar) => bar.dataset.series === key) as HTMLElement,
      );
      expect(Number.parseFloat(a?.style.bottom ?? "")).toBe(0);
      expect(b?.style.bottom).toBe(a?.style.height);
    });

    it("takes their names, colours and order from series, and leaves out the others", () => {
      render(
        chart({
          data: [...data, ...halves(5, "c")],
          groupKey: "group",
          series: [
            { key: "b", label: "New" },
            { key: "a", label: "Old", color: "red" },
          ],
        }),
      );
      const names = Array.from(document.querySelectorAll('[data-slot="chart-legend-label"]'));
      expect(names.map((name) => name.textContent)).toEqual(["New", "Old"]);
      expect(said()[0]).toMatch(/New 10 25%, Old 10 100%$/);
    });

    it("takes the curve and the markers of a group away with it", () => {
      const props = {
        data,
        groupKey: "group",
        curve: true,
        markers: ["median"],
        series: [
          { key: "a", label: "Old" },
          { key: "b", label: "New" },
        ],
      } as const;
      const { rerender } = render(chart(props));
      expect(slots("path").map((line) => line.dataset.series)).toEqual(["a", "b"]);
      expect(figure()).toHaveTextContent("Old: Median");
      rerender(chart({ ...props, hiddenSeries: ["a"] }));
      expect(slots("path")).toHaveLength(1);
      expect(within(slots("plot")[0] ?? figure()).queryByText("Old: Median")).toBeNull();
      expect(figure()).toHaveTextContent("New: Median");
    });
  });

  it("draws the one curve of a stack only while all of it shows", () => {
    const props = {
      data: [...halves(40, "a"), ...halves(20, "b")],
      groupKey: "group",
      curve: true,
    } as const;
    const { rerender } = render(chart({ ...props, layout: "stacked" }));
    expect(slots("path")).toHaveLength(1);
    rerender(chart({ ...props, layout: "stacked", hiddenSeries: ["b"] }));
    expect(slots("path")).toHaveLength(0);
  });

  it("draws a curve with the area of its bars", () => {
    render(chart({ curve: true, min: 0, max: 40 }));
    const points = (slots("path")[0]?.getAttribute("d") ?? "")
      .split(/[ML]/)
      .filter(Boolean)
      .map((pair) => pair.trim().split(" ").map(Number) as [number, number]);
    const area = points.slice(1).reduce((all, [x, y], i) => {
      const [before = 0, level = 0] = points[i] ?? [];
      return all + (x - before) * (100 - (y + level) / 2);
    }, 0);
    // Four bars of the same height across the plot of 100.
    expect(area / ((heights()[0] ?? 0) * 100)).toBeCloseTo(1, 1);
  });

  it("marks the median and the mean, in other words too", () => {
    render(chart({ markers: ["median", "mean"], markerLabels: { mean: "Average" } }));
    expect(figure()).toHaveTextContent("Median");
    expect(figure()).toHaveTextContent("Average");
  });

  it("takes other words", () => {
    render(
      chart({
        data: rows([1, 11, 30, 99]),
        max: 40,
        underText: "{from} bis unter {to}",
        rangeLabel: "Bereich",
        shareLabel: "Anteil",
        countLabel: "Werte",
        groupText: ({ countText }) => `${countText} Werte.`,
        outsideText: "{count} ausserhalb.",
      }),
    );
    expect(said()[0]).toBe("0 bis unter 10: Werte 1 33.3%");
    expect(table()[0]).toEqual(["Bereich", "Werte", "Anteil"]);
    expect(figure()).toHaveAccessibleDescription("3 Werte. 1 ausserhalb.");
  });

  it("says so when there is nothing to draw", () => {
    render(chart({ data: [], curve: true, markers: ["mean"] }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
  });

  it("renders on a server", () => {
    expect(renderToString(chart({ curve: true, markers: ["mean"] }))).toContain("histogram-bar");
  });
});

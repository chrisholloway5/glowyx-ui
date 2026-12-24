import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { LineChart, type LineChartProps, type LineChartSeries } from "./line-chart.js";

interface Row {
  day: string;
  value: number | null;
  other: number | null;
  before: string;
}
const rowsOf = (values: (number | null)[], others: (number | null)[] = []): Row[] =>
  values.map((value, i) => ({
    day: `2026-03-${String(i + 1).padStart(2, "0")}`,
    value,
    other: others[i] ?? null,
    before: `Feb ${i + 1}`,
  }));
const one: LineChartSeries<"value">[] = [{ key: "value", label: "Value" }];
const two: LineChartSeries<"value" | "other">[] = [...one, { key: "other", label: "Other" }];

function Chart(props: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={rowsOf([10, 20, 40, 30])}
      index="day"
      series={one}
      label="Values"
      locale="en-US"
      curve="linear"
      {...props}
    />
  );
}

const all = (slot: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=line-chart-${slot}]`));
const paths = () => all("line").map((line) => line.getAttribute("d") ?? "");
const slider = () => screen.getByRole("slider");
const said = () => slider().getAttribute("aria-valuetext");
const cells = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );

describe("LineChart with a frame", () => {
  it("has one as soon as one of its props is there, whatever its value, and none without", () => {
    const { rerender } = render(<Chart legend className="h-20" id="x" />);
    expect(all("stage")).toHaveLength(0);
    rerender(<Chart size={undefined} />);
    expect(all("stage")).toHaveLength(0);
    for (const props of [
      { gaps: "break" },
      { curve: "step" },
      { legend: "toggle" },
      { series: [{ key: "value", label: "Value", muted: false }] },
    ] satisfies Partial<LineChartProps<Row>>[]) {
      rerender(<Chart {...props} />);
      expect(all("stage"), Object.keys(props)[0]).toHaveLength(1);
    }
  });

  it("only takes a date as its index with an axis of times", () => {
    const data = [{ at: new Date(0), value: 1 }];
    const props = { data, series: [{ key: "value", label: "Value" }] as const, label: "x" };
    render(
      <>
        <LineChart {...props} index="at" indexScale="time" />
        {/* @ts-expect-error "at" holds dates */}
        <LineChart {...props} index="at" indexScale="label" />
      </>,
    );
  });

  it("puts rows at their true distance in time: a week is seven days wide", () => {
    const data = [
      { ...rowsOf([1])[0], day: "2026-03-01" },
      { ...rowsOf([2])[0], day: "2026-03-02" },
      { ...rowsOf([3])[0], day: "2026-03-09" },
    ] as Row[];
    render(<Chart data={data} indexScale="time" max={4} />);
    expect(paths()).toEqual(["M0 75L12.5 50L100 25"]);
  });

  it("draws steps", () => {
    render(<Chart data={rowsOf([10, 20])} curve="step" max={20} />);
    expect(paths()).toEqual(["M0 50L100 50L100 0"]);
  });

  it("keeps one spike among 5,000 rows at its full height", () => {
    const data = Array.from({ length: 5000 }, (_, i) => ({
      day: String(i),
      value: i === 3210 ? 90 : 10,
      other: null,
      before: "",
    }));
    render(<Chart data={data} max={100} />);
    const [d = ""] = paths();
    expect(d).toMatch(/L64\.213 10[L ]/);
    expect(d.split("L").length).toBeLessThanOrEqual(500);
  });
});

describe("gaps", () => {
  it("leads over a gap with a thin dashed piece, which shows only there", () => {
    const data = rowsOf([10, null, 20, 20]);
    const { rerender } = render(<Chart data={data} gaps="break" />);
    expect(all("piece")).toHaveLength(0);
    rerender(<Chart data={data} gaps="join" />);
    const [piece] = all("piece");
    expect(piece?.style.clipPath).toContain("66.667%");
    const [thin, line] = all("line");
    expect(piece).toContainElement(thin as HTMLElement);
    expect(thin).toHaveAttribute("stroke-width", "1");
    expect(thin).toHaveAttribute("stroke-dasharray", "3 3");
    // The line itself still breaks: a value nobody measured isn't drawn as one.
    expect(line?.getAttribute("d")).toMatch(/^M66\.667/);
  });
});

describe("forecast", () => {
  const series: LineChartSeries<"value">[] = [
    { key: "value", label: "Value", forecastFrom: "2026-03-03" },
  ];

  it("is dotted from the last certain value on, and says so", () => {
    render(<Chart series={series} />);
    const [certain, expected] = all("piece");
    expect(certain?.style.clipPath).toContain("calc(66.667% - 4px)");
    expect(expected?.style.clipPath).toContain("calc(33.333% + 4px)");
    expect(expected).toHaveAttribute("data-forecast");
    // The same line in both, so that a curve goes on as it was.
    expect(new Set(paths()).size).toBe(1);
    expect(expected?.querySelector("path")).toHaveAttribute("stroke-dasharray", "1 5");
    expect(said()).toMatch(/Value 30 forecast$/);
    expect(cells().flat()).toEqual(["10", "20", "40 (forecast)", "30 (forecast)"]);
  });

  it("goes by time on an axis of times", () => {
    render(
      <Chart
        indexScale="time"
        series={[{ key: "value", label: "Value", forecastFrom: "2026-03-03T12:00" }]}
        forecastLabel="erwartet"
      />,
    );
    expect(cells().flat()).toEqual(["10", "20", "40", "30 (erwartet)"]);
  });

  it("is all of a line that has no certain value, and nothing for a row that isn't there", () => {
    const { rerender } = render(
      <Chart series={[{ key: "value", label: "Value", forecastFrom: "2026-03-01" }]} />,
    );
    expect(all("piece")).toHaveLength(1);
    rerender(<Chart series={[{ key: "value", label: "Value", forecastFrom: "Never" }]} />);
    expect(all("piece")).toHaveLength(0);
    expect(cells().flat()).toEqual(["10", "20", "40", "30"]);
  });
});

describe("labels", () => {
  it("writes the names at the ends in place of the legend, and leaves room for them", () => {
    render(
      <Chart data={rowsOf([1, 2], [1, 2])} series={two} labels="ends" legendPlacement="top" />,
    );
    expect(all("end-label").map((label) => label.textContent)).toEqual(["Value", "Other"]);
    // Two that end in one place stand below each other.
    const tops = all("end-label").map((label) => label.style.top);
    expect(tops[0]).not.toBe(tops[1]);
    expect(all("point")).toHaveLength(2);
    // The legend waits for a narrow chart.
    expect(screen.getByRole("figure").className).toContain("[data-slot=chart-legend]");
  });

  it("writes the highest and the lowest value at their points", () => {
    render(<Chart labels="extremes" />);
    expect(all("dot-label").map((label) => [label.textContent, label.style.left])).toEqual([
      ["40", "66.667%"],
      ["10", "0%"],
    ]);
  });
});

describe("rebase", () => {
  it("draws each line as its change, with the true value beside it", () => {
    render(<Chart data={rowsOf([10, 15], [200, 100])} series={two} rebase="percent" />);
    expect(said()).toBe("2026-03-02: Value +50% 15, Other -50% 100");
    expect(cells()).toEqual([
      ["0% (10)", "0% (200)"],
      ["+50% (15)", "-50% (100)"],
    ]);
  });

  it("starts anew at the first row in sight", () => {
    const { rerender } = render(<Chart rebase="index" range={[1, 3]} />);
    expect(cells().flat()).toEqual(["50 (10)", "100 (20)", "200 (40)", "150 (30)"]);
    rerender(<Chart rebase="index" range={null} />);
    expect(cells().flat()).toEqual(["100 (10)", "200 (20)", "400 (40)", "300 (30)"]);
  });

  it("says why a line that starts at 0 isn't there", () => {
    render(<Chart data={rowsOf([0, 15], [200, 100])} series={two} rebase="percent" />);
    expect(paths()[0]).toBe("");
    expect(
      screen.getByText("Value starts at 0, so its change can't be shown."),
    ).toBeInTheDocument();
    expect(all("note")).toHaveLength(1);
  });
});

describe("zones", () => {
  it("changes the line's colour at the limit, also between two rows", () => {
    render(
      <Chart
        data={rowsOf([0, 10])}
        zones={[{ from: 8, tone: "error", label: "Too warm" }]}
        max={10}
      />,
    );
    const [below, above] = all("piece");
    expect(below?.style.clipPath).toBe("inset(20% -1rem -1rem)");
    expect(above?.style.clipPath).toBe("inset(-1rem -1rem 80%)");
    expect(above).toHaveAttribute("data-tone", "error");
    expect(above?.querySelector("path")?.style.getPropertyValue("--chart-color")).toContain(
      "--destructive",
    );
    expect(said()).toMatch(/10 Too warm$/);
    // The limit has a line with its name.
    expect(all("annotation-label").map((label) => label.textContent)).toEqual(["Too warm"]);
  });

  it("has none in a chart with several lines", () => {
    render(
      <Chart series={two} zones={[{ from: 8, tone: "error", label: "Too warm" }]} size="md" />,
    );
    expect(all("piece")).toHaveLength(0);
    expect(all("annotation-label")).toHaveLength(0);
  });
});

describe("series", () => {
  it("fills no area on an axis without zero", () => {
    const series: LineChartSeries<"value">[] = [{ key: "value", label: "Value", area: true }];
    const data = rowsOf([910, 920, 940]);
    const { rerender } = render(<Chart data={data} series={series} baseline="zero" />);
    expect(all("area")).toHaveLength(1);
    rerender(<Chart data={data} series={series} baseline="data" />);
    expect(all("area")).toHaveLength(0);
    rerender(<Chart data={data} series={series} valueScale="log" />);
    expect(all("area")).toHaveLength(0);
  });

  it("draws muted lines behind the others, and leaves them out of the tooltip but not of the table", () => {
    render(
      <Chart
        data={rowsOf([1, 2], [3, 4])}
        series={[
          { key: "other", label: "Other" },
          { key: "value", label: "Value", muted: true },
        ]}
      />,
    );
    expect(all("line").map((line) => line.dataset.series)).toEqual(["value", "other"]);
    // One line that matters needs no legend.
    expect(document.querySelector("[data-slot=chart-legend]")).toBeNull();
    act(() => slider().focus());
    expect(said()).toBe("2026-03-02: Other 4");
    expect(cells()).toEqual([
      ["3", "1"],
      ["4", "2"],
    ]);
  });

  it("shows a muted line's grey in the legend, whatever colour it was given", () => {
    render(
      <Chart
        series={[
          one[0] as (typeof one)[0],
          { ...(two[1] as (typeof two)[0]), color: "red", muted: true },
        ]}
        legend
      />,
    );
    const legend = document.querySelector<HTMLElement>("[data-slot=chart-legend]");
    expect(legend).toHaveTextContent("Other");
    expect(legend?.innerHTML).toContain("--muted-foreground");
    expect(legend?.innerHTML).not.toContain("red");
  });

  it.each(["label", "time"] as const)("sums up the lines that matter, with rows by %s", (kind) => {
    const others = ["c1", "c2", "c3", "c4", "c5"];
    const data = rowsOf([1, 2]).map((row) => ({
      ...row,
      ...Object.fromEntries(others.map((key) => [key, 90])),
    }));
    render(
      <Chart
        data={data}
        indexScale={kind}
        series={[
          ...one,
          ...others.map((key) => ({ key: key as "value", label: `Country ${key}`, muted: true })),
        ]}
      />,
    );
    const id = screen.getByRole("figure").getAttribute("aria-describedby") ?? "";
    const day = kind === "label" ? "2026-03-02" : "Mar 2, 2026";
    expect(document.getElementById(id)?.textContent).toMatch(
      new RegExp(`^Value: from 1 to 2, highest 2 at ${day}, lowest 1 at [^.]*\\.$`),
    );
  });

  it("gives each series its own name for the row", () => {
    render(
      <Chart
        data={rowsOf([1, 2], [3, 4])}
        series={[
          one[0] as (typeof one)[0],
          { key: "other", label: "Before", rowLabelKey: "before" },
        ]}
      />,
    );
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(said()).toBe("2026-03-01: Value 1, Before 3 Feb 1");
    expect(cells()[1]).toEqual(["2", "4 (Feb 2)"]);
  });

  it("reads one on a second axis, with a format of its own", () => {
    render(
      <Chart
        data={rowsOf([1, 2], [300, 400])}
        series={[
          one[0] as (typeof one)[0],
          {
            key: "other",
            label: "Cost",
            axis: "end",
            format: { style: "currency", currency: "USD" },
          },
        ]}
      />,
    );
    expect(said()).toBe("2026-03-02: Value 2, Cost $400.00");
    expect(paths().every((d) => d.length > 0)).toBe(true);
  });
});

it("has no axe violations", async () => {
  render(
    <Chart
      data={rowsOf([1, null, 3, 4], [2, 3, 4, 5])}
      series={[{ key: "value", label: "Value", forecastFrom: "2026-03-04" }, two[1] as never]}
      labels="ends"
      gaps="join"
    />,
  );
  act(() => slider().focus());
  await expectNoA11yViolations(document.body);
});

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { LineChart, type LineChartProps, type LineChartSeries } from "./line-chart.js";

interface Visit {
  day: string;
  now: number | null;
  before: number;
}

const visits: Visit[] = [
  { day: "Mon", now: 1840, before: 1610 },
  { day: "Tue", now: 1610, before: 1500 },
  { day: "Wed", now: null, before: 1700 },
  { day: "Thu", now: 2010, before: 1900 },
  { day: "Fri", now: 1720, before: 1650 },
];
const visitSeries: LineChartSeries<"now" | "before">[] = [
  { key: "now", label: "This week", area: true },
  { key: "before", label: "Last week" },
];
const money: Intl.NumberFormatOptions = {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
};

function Visits(props: Partial<LineChartProps<Visit>>) {
  return (
    <LineChart
      data={visits}
      index="day"
      series={visitSeries}
      label="Revenue"
      format={money}
      locale="en-US"
      {...props}
    />
  );
}

interface Row {
  label: string;
  value: number | null;
}
const rowsOf = (values: (number | null)[]): Row[] =>
  values.map((value, i) => ({ label: `D${i + 1}`, value }));
const one: LineChartSeries<"value">[] = [{ key: "value", label: "Value" }];

const slider = () => screen.getByRole("slider");
const all = (slot: string) => Array.from(document.querySelectorAll(`[data-slot=${slot}]`));
const slotsOf = (root: Element) =>
  Array.from(root.querySelectorAll("[data-slot]")).map((el) => el.getAttribute("data-slot"));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LineChart", () => {
  it("names the figure, its cursor and its table by label, and describes them", () => {
    const { rerender } = render(<Visits />);
    const figure = screen.getByRole("figure", { name: "Revenue" });
    expect(slider()).toHaveAccessibleName("Revenue");
    expect(screen.getByRole("table", { name: "Revenue" })).toBeInTheDocument();
    // No description, no aria-describedby anywhere.
    expect(figure).not.toHaveAttribute("aria-describedby");
    expect(slider()).not.toHaveAttribute("aria-describedby");

    rerender(<Visits description="Up 12% on last week" />);
    expect(screen.getByRole("figure", { name: "Revenue" })).toHaveAccessibleDescription(
      "Up 12% on last week",
    );
    expect(slider()).toHaveAccessibleDescription("Up 12% on last week");
  });

  it("is named by aria-labelledby when the caller gives one", () => {
    render(
      <>
        <h2 id="t">Sales</h2>
        <Visits aria-labelledby="t" />
      </>,
    );
    expect(screen.getByRole("figure", { name: "Sales" })).toBeInTheDocument();
  });

  it("sets no description reference while there is no data", () => {
    render(
      <LineChart
        data={rowsOf([null])}
        index="label"
        series={one}
        label="Empty"
        description="Nothing"
      />,
    );
    expect(screen.getByRole("figure", { name: "Empty" })).not.toHaveAttribute("aria-describedby");
  });

  it("draws each series in its colour and line style", () => {
    interface Wide {
      x: string;
      a: number;
      b: number;
      c: number;
      d: number;
      e: number;
      f: number;
    }
    const data: Wide[] = [
      { x: "1", a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 },
      { x: "2", a: 2, b: 3, c: 4, d: 5, e: 6, f: 7 },
    ];
    const keys = ["a", "b", "c", "d", "e", "f"] as const;
    const { rerender } = render(
      <LineChart
        data={data}
        index="x"
        label="Wide"
        locale="en-US"
        series={keys.map((key) => ({ key, label: key.toUpperCase(), area: key === "a" }))}
      />,
    );
    const lines = all("line-chart-line") as SVGElement[];
    const colour = (el: Element) => (el as SVGElement).style.getPropertyValue("--chart-color");
    expect(colour(lines[0] as Element)).toBe("var(--chart-1, oklch(0.5 0.22 265))");
    expect(colour(lines[1] as Element)).toBe("var(--chart-2, oklch(0.59 0.17 38))");
    expect(lines[0]).not.toHaveAttribute("stroke-dasharray");
    expect(lines[1]).toHaveAttribute("stroke-dasharray", "6 4");
    expect(lines[2]).toHaveAttribute("stroke-dasharray", "2 3");
    expect(lines[2]).toHaveAttribute("stroke-linecap", "round");
    expect(lines[1]).not.toHaveAttribute("stroke-linecap");
    // A sixth series repeats the first's colour and dash.
    expect(colour(lines[5] as Element)).toBe(colour(lines[0] as Element));
    expect(lines[5]).not.toHaveAttribute("stroke-dasharray");
    for (const [i, key] of keys.entries()) expect(lines[i]).toHaveAttribute("data-series", key);
    // The legend and the tooltip show each line as it is drawn: without colour, its dashes are all it has.
    act(() => slider().focus());
    const drawn = (mark: Element | null) =>
      ["stroke-dasharray", "stroke-linecap"].map((name) => mark?.getAttribute(name) ?? "");
    for (const place of ["legend", "tooltip"]) {
      const swatches = document.querySelectorAll(
        `[data-slot=line-chart-${place}] [data-slot=line-chart-swatch]`,
      );
      expect(swatches, place).toHaveLength(keys.length);
      for (const [i, swatch] of swatches.entries()) {
        const [dashes, cap] = drawn(swatch.querySelector("line"));
        const [lineDashes, lineCap] = drawn(lines[i] as Element);
        expect(dashes, `${place}, series ${i}`).toBe(lineDashes);
        // SVG's own default.
        expect(cap, `${place}, series ${i}`).toBe(lineCap || "butt");
        expect(colour(swatch)).toBe(colour(lines[i] as Element));
      }
    }
    expect(all("line-chart-area")[0]).toHaveAttribute("data-series", "a");

    rerender(
      <LineChart
        data={data}
        index="x"
        label="Wide"
        locale="en-US"
        series={[{ key: "a", label: "A", color: "var(--muted-foreground)" }]}
      />,
    );
    expect(colour(all("line-chart-line")[0] as Element)).toBe("var(--muted-foreground)");
  });

  it("gives the dots the series' data-series", () => {
    render(<Visits />);
    act(() => slider().focus());
    expect(all("line-chart-dot").map((dot) => dot.getAttribute("data-series"))).toEqual([
      "now",
      "before",
    ]);
  });

  it("draws no dot for a series with no value on the active row", () => {
    render(<Visits />);
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Wed: This week No data,/);
    expect(all("line-chart-dot").map((dot) => dot.getAttribute("data-series"))).toEqual(["before"]);
  });

  it("puts the guide on the active row, and each line and dot at its series' values", () => {
    const data = [
      { day: "Mon", in: 5, out: 40 },
      { day: "Tue", in: 25, out: 30 },
      { day: "Wed", in: 45, out: 15 },
      { day: "Thu", in: 35, out: 5 },
      { day: "Fri", in: 20, out: 10 },
      { day: "Sat", in: 10, out: 20 },
    ];
    render(
      <LineChart
        data={data}
        index="day"
        series={[
          { key: "in", label: "In" },
          { key: "out", label: "Out" },
        ]}
        label="Stock"
        locale="en-US"
      />,
    );
    fireEvent.change(slider(), { target: { value: "2" } });
    const percent = (el: Element | undefined, side: "left" | "top") =>
      Number.parseFloat((el as HTMLElement).style[side]);
    // Six rows leave five equal steps from edge to edge, and Wed is two of them in.
    const left = (2 / 5) * 100;
    expect(percent(all("line-chart-guide")[0], "left")).toBeCloseTo(left, 3);
    // The ticks run 0, 20, 40, 60, so a value v sits (60 - v) sixtieths of the way down.
    // Each line starts at its own series' first value: 5 and 40.
    const starts = all("line-chart-line").map((line) => line.getAttribute("d")?.split("C")[0]);
    expect(starts).toEqual(["M0 91.667", "M0 33.333"]);
    const [into, out] = all("line-chart-dot");
    expect(into).toHaveAttribute("data-series", "in");
    expect(percent(into, "left")).toBeCloseTo(left, 3);
    expect(percent(into, "top")).toBeCloseTo(((60 - 45) / 60) * 100, 3);
    expect(out).toHaveAttribute("data-series", "out");
    expect(percent(out, "left")).toBeCloseTo(left, 3);
    expect(percent(out, "top")).toBeCloseTo(((60 - 15) / 60) * 100, 3);
  });

  it("lets the pointer through its guide and dots, which can go while the mouse is on them", () => {
    render(<Visits />);
    act(() => slider().focus());
    const marks = [...all("line-chart-guide"), ...all("line-chart-dot")];
    expect(marks).toHaveLength(3);
    for (const mark of marks) expect(mark).toHaveClass("pointer-events-none");
  });

  it("fills an area from its own gradient", () => {
    const { container } = render(
      <>
        <Visits />
        <Visits />
      </>,
    );
    const areas = all("line-chart-area");
    const ids = areas.map((area) => /^url\(#(.+)\)$/.exec(area.getAttribute("fill") ?? "")?.[1]);
    expect(ids[0]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);
    for (const [i, area] of areas.entries()) {
      const gradient = container.querySelector(`[id="${ids[i]}"]`);
      expect(gradient?.tagName.toLowerCase()).toBe("lineargradient");
      expect(area.closest("svg")?.contains(gradient)).toBe(true);
      const stops = Array.from(gradient?.querySelectorAll("stop") ?? []);
      expect(
        stops.map((stop) => (stop as SVGElement).style.getPropertyValue("stop-opacity")),
      ).toEqual(["0.24", "0"]);
    }
  });

  it("fades each area from its series' colour", () => {
    render(
      <Visits
        series={[
          { key: "now", label: "This week", area: true },
          { key: "before", label: "Last week", area: true, color: "rebeccapurple" },
        ]}
      />,
    );
    // From each area to the gradient its fill names.
    const colours = all("line-chart-area").map((area) => {
      const id = /^url\(#(.+)\)$/.exec(area.getAttribute("fill") ?? "")?.[1];
      return Array.from(document.querySelectorAll(`[id="${id}"] stop`), (stop) =>
        (stop as SVGElement).style.getPropertyValue("stop-color"),
      );
    });
    const first = "var(--chart-1, oklch(0.5 0.22 265))";
    expect(colours).toEqual([
      [first, first],
      ["rebeccapurple", "rebeccapurple"],
    ]);
  });

  it("splits the line at gaps, and draws a lone point as a dot", () => {
    render(
      <LineChart
        data={rowsOf([1, null, 3, 4, null, 6, null])}
        index="label"
        series={one}
        label="Gaps"
        locale="en-US"
      />,
    );
    const d = all("line-chart-line")[0]?.getAttribute("d") ?? "";
    expect(d.match(/M/g)).toHaveLength(1);
    const points = all("line-chart-point") as HTMLElement[];
    expect(points).toHaveLength(2);
    expect(Number.parseFloat(points[0]?.style.left ?? "")).toBe(0);
    expect(Number.parseFloat(points[1]?.style.left ?? "")).toBeCloseTo(83.333, 2);
    for (const point of points) {
      expect(point).toHaveAttribute("aria-hidden", "true");
      expect(point).toHaveAttribute("data-series", "value");
      // New rows can take it from under a mouse.
      expect(point).toHaveClass("pointer-events-none");
    }
  });

  it("draws no line for a series that only has lone points", () => {
    render(<LineChart data={rowsOf([5])} index="label" series={one} label="One" locale="en-US" />);
    expect(all("line-chart-line")[0]?.getAttribute("d")).toBe("");
    expect(all("line-chart-point")).toHaveLength(1);
  });

  it("fills areas to zero, with a stronger zero line, when values go negative", () => {
    const { unmount } = render(
      <LineChart
        data={rowsOf([-20, 10, 40, 5])}
        index="label"
        series={[{ key: "value", label: "Value", area: true }]}
        label="Net"
        locale="en-US"
      />,
    );
    const zero = document.querySelectorAll("[data-slot=line-chart-grid][data-zero]");
    expect(zero).toHaveLength(1);
    expect(zero[0]).toHaveClass("stroke-foreground/30");
    // Ticks run -20, 0, 20, 40, so zero sits two thirds of the way down.
    expect(zero[0]?.getAttribute("y1")).toBe("66.667");
    expect(all("line-chart-area")[0]?.getAttribute("d")).toMatch(/L100 66\.667L0 66\.667Z$/);
    for (const line of all("line-chart-grid").filter((el) => !el.hasAttribute("data-zero"))) {
      expect(line).toHaveClass("stroke-border");
    }
    unmount();

    render(<Visits />);
    expect(document.querySelector("[data-zero]")).toBeNull();
    for (const line of all("line-chart-grid")) expect(line).toHaveClass("stroke-border");
  });

  it("draws a smooth line or a straight one", () => {
    const data = rowsOf([3, 8, 4, 9]);
    const { rerender } = render(
      <LineChart data={data} index="label" series={one} label="Curve" locale="en-US" />,
    );
    expect(all("line-chart-line")[0]?.getAttribute("d")).toContain("C");
    rerender(
      <LineChart
        data={data}
        index="label"
        series={one}
        label="Curve"
        locale="en-US"
        curve="linear"
      />,
    );
    const d = all("line-chart-line")[0]?.getAttribute("d") ?? "";
    expect(d).not.toContain("C");
    expect(d).toContain("L");
  });

  it("keeps every line stretched without distorting its stroke", () => {
    render(<Visits />);
    const svg = document.querySelector("[data-slot=line-chart-svg]");
    expect(svg).toHaveAttribute("viewBox", "0 0 100 100");
    expect(svg).toHaveAttribute("preserveAspectRatio", "none");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    for (const line of all("line-chart-line")) {
      expect(defaultClasses(line)).toEqual(
        expect.arrayContaining([
          "fill-none",
          "stroke-2",
          "stroke-(--chart-color)",
          "[vector-effect:non-scaling-stroke]",
          "forced-colors:stroke-[CanvasText]",
        ]),
      );
    }
  });

  it("shows a legend only for more than one series", () => {
    const { rerender } = render(
      <LineChart
        data={visits}
        index="day"
        series={[{ key: "before", label: "Last week" }]}
        label="R"
        locale="en-US"
      />,
    );
    expect(document.querySelector("[data-slot=line-chart-legend]")).toBeNull();
    rerender(<Visits />);
    const legend = document.querySelector("[data-slot=line-chart-legend]") as HTMLElement;
    expect(legend).toHaveTextContent("This week");
    expect(legend).toHaveTextContent("Last week");
    rerender(<Visits legend={false} />);
    expect(document.querySelector("[data-slot=line-chart-legend]")).toBeNull();
    rerender(
      <LineChart
        data={visits}
        index="day"
        series={[{ key: "before", label: "Last week" }]}
        label="R"
        locale="en-US"
        legend
      />,
    );
    expect(document.querySelector("[data-slot=line-chart-legend]")).not.toBeNull();
  });

  it("renames its built-in text", () => {
    const { rerender } = render(<Visits />);
    const table = () => screen.getByRole("table", { name: "Revenue" });
    expect(within(table()).getAllByRole("columnheader")[0]).toHaveTextContent("day");
    expect(within(table()).getByRole("rowheader", { name: "Wed" }).closest("tr")).toHaveTextContent(
      "No data",
    );
    rerender(<Visits indexLabel="Weekday" noValueLabel="–" />);
    expect(within(table()).getAllByRole("columnheader")[0]).toHaveTextContent("Weekday");
    expect(within(table()).getByRole("rowheader", { name: "Wed" }).closest("tr")).toHaveTextContent(
      "–",
    );
    rerender(<Visits data={[]} />);
    expect(screen.getByText("No data")).toBeInTheDocument();
    rerender(<Visits data={[]} emptyLabel="Nothing yet" />);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("only takes a number field as a series key", () => {
    render(
      <LineChart
        data={[{ day: "Mon", visits: 3 }]}
        index="day"
        // @ts-expect-error "day" holds strings
        series={[{ key: "day", label: "Day" }]}
        label="x"
      />,
    );
  });

  it("only takes a text or number field as its index", () => {
    // A date reads differently on the server and in each visitor's time zone, so the page formats it.
    const data = [{ at: new Date(0), paid: true, week: 1, day: "Mon", visits: 3 }];
    const props = { data, series: [{ key: "visits", label: "Visits" }] as const, label: "x" };
    render(
      <>
        <LineChart {...props} index="day" />
        <LineChart {...props} index="week" />
        {/* @ts-expect-error "at" holds dates */}
        <LineChart {...props} index="at" />
        {/* @ts-expect-error "paid" holds booleans */}
        <LineChart {...props} index="paid" />
      </>,
    );
  });

  it("leaves a missing name empty", () => {
    const data: { day?: string; visits: number }[] = [{ day: "Mon", visits: 2 }, { visits: 3 }];
    const { container } = render(
      <LineChart
        data={data}
        index="day"
        series={[{ key: "visits", label: "Visits" }]}
        label="x"
        locale="en-US"
      />,
    );
    expect(container).not.toHaveTextContent("undefined");
    expect(slider().getAttribute("aria-valuetext")).not.toContain("undefined");
  });

  it("formats values in the given locale", () => {
    render(<Visits locale="de-DE" />);
    expect(slider()).toHaveAttribute("aria-valuetext", expect.stringContaining("This week 1.720"));
  });

  it("writes the y axis' ticks with the digits their step takes, or as axisFormat says", () => {
    const shares = [
      { day: "Mon", share: 0.0002 },
      { day: "Tue", share: 0.0009 },
    ];
    const chart = (axisFormat?: Intl.NumberFormatOptions) => (
      <LineChart
        data={shares}
        index="day"
        series={[{ key: "share", label: "Share" }]}
        label="Share of visits"
        locale="en-US"
        format={{ style: "percent" }}
        axisFormat={axisFormat}
      />
    );
    const ticks = () =>
      Array.from(document.querySelectorAll("[data-slot=line-chart-tick]"), (t) => t.textContent);
    const { rerender } = render(chart());
    expect(ticks()).toEqual(["0.000%", "0.025%", "0.050%", "0.075%", "0.100%"]);
    rerender(chart({ style: "percent", maximumFractionDigits: 1 }));
    expect(ticks()).toEqual(["0%", "0%", "0.1%", "0.1%", "0.1%"]);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(
      <LineChart
        ref={ref}
        className="h-80"
        data={visits}
        index="day"
        series={visitSeries}
        label="Revenue"
      />,
    );
    const figure = screen.getByRole("figure", { name: "Revenue" });
    expect(defaultClasses(figure)).toEqual(
      expect.arrayContaining([
        "h-80",
        "relative",
        "@container",
        "flex",
        "min-w-0",
        "flex-col",
        "gap-3",
        "text-xs",
      ]),
    );
    expect(figure).not.toHaveClass("h-(--glowyx-chart-frame-height,--spacing(64))");
    expect(ref.current).toBe(figure);
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Visits description="Up 12% on last week" />);
    const figure = screen.getByRole("figure", { name: "Revenue" });
    expect(figure).toHaveAttribute("data-slot", "line-chart");
    const resting = [
      "line-chart",
      "line-chart-legend",
      ...Array(2)
        .fill(["line-chart-legend-item", "line-chart-swatch", "line-chart-legend-label"])
        .flat(),
      "line-chart-plot",
      "line-chart-y-axis",
      ...Array(4).fill("line-chart-tick"),
      "line-chart-svg",
      ...Array(4).fill("line-chart-grid"),
      "line-chart-area",
      "line-chart-line",
      "line-chart-line",
      "line-chart-cursor",
      "line-chart-x-axis",
      ...Array(5).fill("line-chart-x-label"),
      "line-chart-description",
      "line-chart-table",
    ];
    expect(slotsOf(container)).toEqual(resting);

    act(() => slider().focus());
    const focused = [...resting];
    focused.splice(
      focused.indexOf("line-chart-cursor"),
      1,
      "line-chart-guide",
      "line-chart-dot",
      "line-chart-dot",
      "line-chart-cursor",
      "line-chart-tooltip",
      "line-chart-tooltip-title",
      "line-chart-tooltip-list",
      ...Array(2)
        .fill([
          "line-chart-tooltip-row",
          "line-chart-tooltip-name",
          "line-chart-swatch",
          "line-chart-tooltip-label",
          "line-chart-tooltip-value",
        ])
        .flat(),
    );
    expect(slotsOf(container)).toEqual(focused);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Visits locale={undefined} />);
    expect(html).toContain("<figure");
    expect(html).toContain("<caption>Revenue</caption>");
    expect(html).toContain("$1,840");
    const labels = html.match(/data-slot="line-chart-x-label"[^>]*>/g) ?? [];
    const shown = labels.filter((label) => !label.includes("data-hidden"));
    expect(shown.length).toBeLessThanOrEqual(6);
    expect(shown.length).toBeGreaterThan(0);
    expect(() =>
      renderToString(<LineChart data={[] as Row[]} index="label" series={one} label="x" />),
    ).not.toThrow();
  });

  it("keeps the latest row's label in the server's HTML", () => {
    const data = Array.from({ length: 30 }, (_, i) => ({ week: `Week ${i + 1}`, sales: i * 10 }));
    const html = renderToString(
      <LineChart
        data={data}
        index="week"
        series={[{ key: "sales", label: "Sales" }]}
        label="Sales"
      />,
    );
    const labels = html.match(/data-slot="line-chart-x-label"[^>]*>[^<]*/g) ?? [];
    const shown = labels.filter((label) => !label.includes("data-hidden"));
    expect(shown.length).toBeLessThanOrEqual(6);
    expect(shown[shown.length - 1]).toContain("Week 30");
  });

  it("hydrates without a mismatch in another locale", async () => {
    const chart = <Visits locale={undefined} />;
    const html = renderToString(chart);
    expect(html).toContain("1,840");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    // Also when the test fails, or what it leaves would break the next one.
    onTestFinished(() => container.remove());

    const Original = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser might.
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, chart, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("1.840");
  });

  it("keeps the row that a keyboard reached before React did", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Visits />);
    document.body.append(container);
    onTestFinished(() => container.remove());
    // The server's slider works by itself: Home and Arrow Right.
    slider().focus();
    (slider() as HTMLInputElement).value = "1";
    await act(async () => {
      hydrateRoot(container, <Visits />);
    });
    expect(slider()).toHaveFocus();
    expect(slider()).toHaveValue("1");
    expect(slider()).toHaveAttribute("aria-valuetext", expect.stringMatching(/^Tue: /));
    expect(document.querySelector("[data-slot=line-chart-tooltip-title]")).toHaveTextContent("Tue");
  });

  it("has no axe violations", async () => {
    const { container, rerender } = render(<Visits description="Up 12% on last week" />);
    await expectNoA11yViolations(document.body);
    act(() => slider().focus());
    await expectNoA11yViolations(document.body);
    rerender(<Visits data={[visits[0] as Visit]} />);
    await expectNoA11yViolations(document.body);
    rerender(<Visits data={[]} />);
    await expectNoA11yViolations(container);
  });
});

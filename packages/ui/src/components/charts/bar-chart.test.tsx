import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import {
  barFills,
  type ChartSeries,
  chartColors,
  niceTicks,
  yPercent,
} from "../../lib/chart-utils.js";
import { BarChart, type BarChartProps } from "./bar-chart.js";

interface Month {
  month: string;
  new: number | null;
  returning: number | null;
}

const customers: Month[] = [
  { month: "Jan", new: 80, returning: 60 },
  { month: "Feb", new: 95, returning: null },
  { month: "Mar", new: -30, returning: 70 },
  { month: "Apr", new: 110, returning: 75 },
  { month: "May", new: 105, returning: 90 },
  { month: "Jun", new: 120, returning: 85 },
];
const customerSeries: ChartSeries<"new" | "returning">[] = [
  { key: "new", label: "New" },
  { key: "returning", label: "Returning" },
];

function Customers(props: Partial<BarChartProps<Month>>) {
  return (
    <BarChart
      data={customers}
      index="month"
      series={customerSeries}
      label="Customers"
      locale="en-US"
      {...props}
    />
  );
}

interface Page {
  title: string;
  views: number | null;
}
const longTitle =
  "How to choose a kettle that suits your kitchen, your hob and the way you make tea";
const pages: Page[] = [
  { title: "Kettles", views: 1840 },
  { title: longTitle, views: 920 },
  { title: "Teapots", views: 460 },
];

function Views(props: Partial<BarChartProps<Page>>) {
  return (
    <BarChart
      data={pages}
      index="title"
      series={[{ key: "views", label: "Views" }]}
      label="Top pages"
      orientation="horizontal"
      locale="en-US"
      {...props}
    />
  );
}

const slider = () => screen.getByRole("slider");
const all = (slot: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot=${slot}]`));
const slotsOf = (root: Element) =>
  Array.from(root.querySelectorAll("[data-slot]")).map((el) => el.getAttribute("data-slot"));
const colour = (el: Element | undefined) =>
  (el as HTMLElement).style.getPropertyValue("--chart-color");
/** A percentage from an element's style attribute, as a number. */
const percent = (el: Element | undefined, property: string) => {
  const value = (el as HTMLElement).style.getPropertyValue(property);
  expect(value, property).toMatch(/^-?[\d.]+%$/);
  return Number.parseFloat(value);
};

const roundedTop = "rounded-t-[calc(var(--radius)/4)]";
const roundedBottom = "rounded-b-[calc(var(--radius)/4)]";
const roundedEnd = "rounded-e-[calc(var(--radius)/4)]";
const roundedStart = "rounded-s-[calc(var(--radius)/4)]";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BarChart", () => {
  it("names the figure, its cursor and its table by label, and describes them", () => {
    const { rerender } = render(<Customers />);
    const figure = screen.getByRole("figure", { name: "Customers" });
    expect(slider()).toHaveAccessibleName("Customers");
    expect(screen.getByRole("table", { name: "Customers" })).toBeInTheDocument();
    expect(figure).not.toHaveAttribute("aria-describedby");

    rerender(<Customers description="New customers fell in March" />);
    expect(figure).toHaveAccessibleDescription("New customers fell in March");
    expect(slider()).toHaveAccessibleDescription("New customers fell in March");
  });

  it("is named by aria-labelledby when the caller gives one", () => {
    render(
      <>
        <h2 id="t">Who came back</h2>
        <Customers aria-labelledby="t" />
      </>,
    );
    expect(screen.getByRole("figure", { name: "Who came back" })).toBeInTheDocument();
  });

  it("steps category by category, reading every series", () => {
    render(<Customers />);
    expect(slider()).toHaveAttribute("max", "5");
    act(() => slider().focus());
    expect(slider()).toHaveAttribute("aria-valuetext", "Jun: New 120, Returning 85");
  });

  it("rises from zero, and hangs a negative bar below it, rounded at its value end", () => {
    render(<Customers />);
    const ticks = niceTicks(-30, 120);
    const y = (value: number) => yPercent(value, ticks[0] as number, ticks.at(-1) as number);
    const groups = all("bar-chart-group");

    const positive = all("bar-chart-bar", groups[0])[0];
    expect(positive).toHaveAttribute("data-sign", "positive");
    expect(percent(positive, "bottom")).toBeCloseTo(100 - y(0), 2);
    expect(percent(positive, "height")).toBeCloseTo(y(0) - y(80), 2);
    expect(defaultClasses(positive)).toEqual(expect.arrayContaining([roundedTop]));
    expect(positive).not.toHaveClass(roundedBottom);

    const negative = all("bar-chart-bar", groups[2])[0];
    expect(negative).toHaveAttribute("data-sign", "negative");
    // Held by its top edge, so however thick its borders, none of it is above zero.
    expect(percent(negative, "top")).toBeCloseTo(y(0), 2);
    expect(negative?.style.bottom).toBe("");
    expect(percent(negative, "height")).toBeCloseTo(y(-30) - y(0), 2);
    expect(defaultClasses(negative)).toEqual(expect.arrayContaining(["self-start", roundedBottom]));
    expect(negative).not.toHaveClass(roundedTop);
  });

  it("draws a stronger zero line only when a value is negative", () => {
    const { rerender } = render(<Customers />);
    const [grid] = all("bar-chart-grid");
    expect(grid?.tagName.toLowerCase()).toBe("svg");
    expect(grid).toHaveAttribute("aria-hidden", "true");
    // The ticks run -50, 0, 50, 100, 150: five lines, with zero three quarters of the way down.
    const lines = Array.from(grid?.querySelectorAll("line") ?? []);
    expect(lines).toHaveLength(5);
    const zero = lines.filter((line) => line.hasAttribute("data-zero"));
    expect(zero).toHaveLength(1);
    expect(zero[0]).toHaveAttribute("y1", "75");
    expect(zero[0]).toHaveClass("stroke-foreground/30");
    for (const line of lines.filter((el) => el !== zero[0])) {
      expect(line).toHaveClass("stroke-border");
    }

    rerender(<Customers data={customers.filter((row) => row.month !== "Mar")} />);
    expect(document.querySelector("[data-zero]")).toBeNull();
    for (const line of document.querySelectorAll("[data-slot=bar-chart-grid] line")) {
      expect(line).toHaveClass("stroke-border");
    }
  });

  it("gives each series a fill: solid, outlined, then hatched", () => {
    const keys = ["a", "b", "c", "d"] as const;
    const { rerender } = render(
      <BarChart
        data={[{ x: "1", a: 1, b: 2, c: 3, d: 4 }]}
        index="x"
        series={keys.map((key) => ({ key, label: key.toUpperCase() }))}
        label="Fills"
        locale="en-US"
      />,
    );
    const everyFill = barFills.flatMap((fill) => fill.split(" "));
    const bars = all("bar-chart-bar");
    expect(bars.map((bar) => bar.getAttribute("data-series"))).toEqual([...keys]);
    for (const [i, bar] of bars.entries()) {
      // A fourth series repeats the first's fill, in its own colour.
      const fill = (barFills[i % 3] as string).split(" ");
      expect(everyFill.filter((name) => bar.classList.contains(name)).sort()).toEqual(
        everyFill.filter((name) => fill.includes(name)).sort(),
      );
      expect(colour(bar)).toBe(chartColors[i]);
      expect(bar).toHaveClass("forced-colors:border", "forced-colors:border-[CanvasText]");
    }

    rerender(
      <BarChart
        data={[{ x: "1", a: 1 }]}
        index="x"
        series={[{ key: "a", label: "A", color: "var(--muted-foreground)" }]}
        label="Fills"
        locale="en-US"
      />,
    );
    expect(colour(all("bar-chart-bar")[0])).toBe("var(--muted-foreground)");
  });

  it("draws nothing for a zero, whatever its fill", () => {
    const zeroes = [
      { month: "Jan", new: 0, returning: 0 },
      { month: "Feb", new: 5, returning: 5 },
    ];
    const { rerender } = render(<Customers data={zeroes} />);
    // An outlined bar's borders would otherwise stand 3px tall, and a forced-colours border 2px.
    for (const orientation of ["vertical", "horizontal"] as const) {
      rerender(<Customers data={zeroes} orientation={orientation} />);
      const [solid, outlined, , five] = all("bar-chart-bar");
      for (const bar of [solid, outlined]) {
        expect(percent(bar, orientation === "vertical" ? "height" : "width")).toBe(0);
        expect(bar).toHaveClass("border-0", "forced-colors:border-0");
        expect(bar).not.toHaveClass("border-[1.5px]");
        expect(bar).not.toHaveClass("forced-colors:border");
      }
      expect(five).toHaveClass("border-[1.5px]", "forced-colors:border");
    }
  });

  it("changes bars over 150 ms, and at once with reduced motion", () => {
    const { rerender } = render(<Customers />);
    for (const [orientation, positive, negative] of [
      ["vertical", "transition-[height,bottom]", "transition-[height,top]"],
      [
        "horizontal",
        "transition-[margin-inline-start,width]",
        "transition-[margin-inline-end,width]",
      ],
    ] as const) {
      rerender(<Customers orientation={orientation} />);
      const bars = all("bar-chart-bar");
      expect(bars).toHaveLength(11);
      for (const bar of bars) {
        expect(bar).toHaveClass(
          bar.dataset.sign === "negative" ? negative : positive,
          "duration-150",
          "motion-reduce:transition-none",
        );
      }
    }
  });

  it("bands the active category", () => {
    render(<Customers />);
    expect(all("bar-chart-band")).toHaveLength(0);
    act(() => slider().focus());
    const bands = all("bar-chart-band");
    expect(bands).toHaveLength(1);
    expect(bands[0]).toHaveClass("bg-foreground/2");
    expect(bands[0]).toHaveAttribute("aria-hidden", "true");
    // The latest of six bands.
    expect(percent(bands[0], "left")).toBeCloseTo((5 / 6) * 100, 2);
    expect(percent(bands[0], "width")).toBeCloseTo((1 / 6) * 100, 2);
    act(() => slider().blur());
    expect(all("bar-chart-band")).toHaveLength(0);
  });

  it("puts each label under its bars, and bands the category the pointer is over", () => {
    render(<Customers />);
    const groups = all("bar-chart-group");
    const labels = all("bar-chart-x-label");
    expect(labels).toHaveLength(6);
    for (const [i, label] of labels.entries()) {
      const middle = percent(groups[i], "left") + percent(groups[i], "width") / 2;
      expect(percent(label, "left")).toBeCloseTo(middle, 2);
    }
    const [plot] = all("bar-chart-plot") as [HTMLElement];
    vi.spyOn(plot, "getBoundingClientRect").mockReturnValue({ left: 0, width: 600 } as DOMRect);
    // 190px along is in February's band, 100 to 200, and nearest to the third of six points.
    fireEvent.pointerMove(plot, { clientX: 190, pointerType: "mouse" });
    expect(all("bar-chart-tooltip")[0]).toHaveTextContent(/^Feb/);
    expect(percent(all("bar-chart-band")[0], "left")).toBeCloseTo((1 / 6) * 100, 2);
  });

  it("leaves a missing bar out, and reads noValueLabel", () => {
    const { rerender } = render(<Customers />);
    const feb = all("bar-chart-group")[1];
    expect(all("bar-chart-bar", feb).map((bar) => bar.getAttribute("data-series"))).toEqual([
      "new",
    ]);
    const row = () =>
      within(screen.getByRole("table", { name: "Customers" }))
        .getByRole("rowheader", { name: "Feb" })
        .closest("tr") as HTMLElement;
    expect(row()).toHaveTextContent("Feb95No data");
    rerender(<Customers data={customers.slice(0, 2)} />);
    act(() => slider().focus());
    expect(slider()).toHaveAttribute("aria-valuetext", "Feb: New 95, Returning No data");
    rerender(<Customers data={customers.slice(0, 2)} noValueLabel="Not counted" />);
    expect(row()).toHaveTextContent("Feb95Not counted");
    expect(slider()).toHaveAttribute("aria-valuetext", "Feb: New 95, Returning Not counted");
  });

  it("gives every bar in a group one width, from 2px to 3rem", () => {
    render(<Customers />);
    for (const group of all("bar-chart-group")) {
      expect(group).toHaveClass(
        "grid",
        "grid-flow-col",
        "auto-cols-[minmax(0.125rem,var(--glowyx-bar-chart-bar-width,3rem))]",
      );
    }
  });

  it("keeps a missing bar's place, so the bars beside it keep their width and side", () => {
    render(
      <Customers
        data={[
          { month: "Jan", new: null, returning: 60 },
          { month: "Feb", new: 95, returning: null },
        ]}
      />,
    );
    const places = all("bar-chart-group").map((group) =>
      Array.from(group.children, (place) => place.getAttribute("data-series")),
    );
    expect(places).toEqual([
      [null, "returning"],
      ["new", null],
    ]);
  });

  it("draws one row as one centred group", () => {
    render(<Customers data={customers.slice(0, 1)} />);
    const groups = all("bar-chart-group");
    expect(groups).toHaveLength(1);
    expect(groups[0]?.style.left).toBe("10%");
    expect(groups[0]?.style.width).toBe("80%");
    expect(groups[0]).toHaveClass("justify-center", "gap-(--glowyx-bar-chart-gap,--spacing(0.5))");
    expect(all("bar-chart-bar", groups[0])).toHaveLength(2);
  });

  it("keeps a group's bars in legend order, left to right, in a right-to-left page", () => {
    render(
      <div dir="rtl">
        <Customers />
      </div>,
    );
    for (const group of all("bar-chart-group")) expect(group).toHaveAttribute("dir", "ltr");
  });

  it("shows a legend only for more than one series", () => {
    const { rerender } = render(<Customers />);
    for (const orientation of ["vertical", "horizontal"] as const) {
      rerender(<Customers orientation={orientation} />);
      const [legend] = all("bar-chart-legend");
      expect(legend).toHaveTextContent("New");
      expect(legend).toHaveTextContent("Returning");
      rerender(<Customers orientation={orientation} legend={false} />);
      expect(all("bar-chart-legend")).toHaveLength(0);
      const one = [{ key: "new" as const, label: "New" }];
      rerender(<Customers orientation={orientation} series={one} />);
      expect(all("bar-chart-legend")).toHaveLength(0);
      rerender(<Customers orientation={orientation} series={one} legend />);
      expect(all("bar-chart-legend")).toHaveLength(1);
    }
  });

  it("shows each series' own fill and colour in the legend and the tooltip", () => {
    const { rerender } = render(<Customers />);
    const expectSwatches = (slot: string) => {
      const swatches = document.querySelectorAll(`[data-slot=${slot}] span[aria-hidden]`);
      expect(swatches, slot).toHaveLength(2);
      for (const [i, swatch] of swatches.entries()) {
        expect(swatch).toHaveClass(barFills[i] as string);
        expect(colour(swatch)).toBe(chartColors[i]);
      }
    };
    act(() => slider().focus());
    expectSwatches("bar-chart-legend");
    expectSwatches("bar-chart-tooltip");
    rerender(<Customers orientation="horizontal" />);
    expectSwatches("bar-chart-legend");
  });

  it("heads the table's first column with the index field, or indexLabel", () => {
    const { rerender } = render(<Customers />);
    const header = () => screen.getAllByRole("columnheader")[0];
    expect(header()).toHaveTextContent(/^month$/);
    rerender(<Customers indexLabel="Month of 2026" />);
    expect(header()).toHaveTextContent(/^Month of 2026$/);
  });

  it("lists every row's label and value as text, with no cursor or tooltip, when horizontal", () => {
    render(<Views />);
    const list = screen.getByRole("list");
    // Said outright, because Safari stops calling a list without bullets a list.
    expect(list).toHaveAttribute("role", "list");
    const items = within(list).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Kettles1,840",
      `${longTitle}920`,
      "Teapots460",
    ]);
    for (const value of all("bar-chart-value")) {
      expect(value).toBeVisible();
      expect(value.closest("[aria-hidden]")).toBeNull();
    }
    for (const bar of all("bar-chart-bar")) expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(all("bar-chart-tooltip")).toHaveLength(0);
  });

  it("names each value's series, visually hidden, when horizontal with more than one series", () => {
    const { rerender } = render(<Customers orientation="horizontal" />);
    const jan = screen.getAllByRole("listitem")[0] as HTMLElement;
    const values = all("bar-chart-value", jan);
    expect(values.map((value) => value.textContent)).toEqual(["New 80", "Returning 60"]);
    expect(values.map((value) => value.querySelector(".sr-only")?.textContent?.trim())).toEqual([
      "New",
      "Returning",
    ]);
    rerender(<Customers orientation="horizontal" series={customerSeries.slice(0, 1)} />);
    expect(document.querySelector("[data-slot=bar-chart-list] .sr-only")).toBeNull();
    expect(all("bar-chart-value")[0]).toHaveTextContent(/^80$/);
  });

  it("draws horizontal bars from one zero point, to one scale", () => {
    render(<Views />);
    const bars = all("bar-chart-bar");
    expect(bars.map((bar) => percent(bar, "margin-inline-start"))).toEqual([0, 0, 0]);
    expect(bars.map((bar) => percent(bar, "width"))).toEqual([100, 50, 25]);
    for (const bar of bars) {
      expect(bar).toHaveAttribute("data-sign", "positive");
      expect(defaultClasses(bar)).toEqual(expect.arrayContaining([roundedEnd]));
      expect(bar).not.toHaveClass(roundedStart);
    }
  });

  it("grows a negative horizontal bar toward the start", () => {
    render(
      <Views
        data={[
          { title: "Gained", views: 300 },
          { title: "Lost", views: -100 },
        ]}
      />,
    );
    // From -100 to 300, zero is a quarter of the way along.
    const [gained, lost] = all("bar-chart-bar");
    expect(percent(gained, "margin-inline-start")).toBe(25);
    expect(percent(gained, "width")).toBe(75);
    expect(lost).toHaveAttribute("data-sign", "negative");
    // Held by its end, three quarters of the way back, so its borders can't cross zero.
    expect(percent(lost, "margin-inline-end")).toBe(75);
    expect(lost?.style.marginInlineStart).toBe("");
    expect(percent(lost, "width")).toBe(25);
    expect(defaultClasses(lost)).toEqual(
      expect.arrayContaining(["justify-self-end", roundedStart]),
    );
    expect(lost).not.toHaveClass(roundedEnd);
  });

  it("draws horizontal bars that are all below zero, or all zero", () => {
    const { rerender } = render(
      <Views
        data={[
          { title: "A", views: -50 },
          { title: "B", views: -100 },
        ]}
      />,
    );
    // Zero is the end of the column, and every bar ends there.
    const losses = all("bar-chart-bar");
    expect(losses.map((bar) => percent(bar, "margin-inline-end"))).toEqual([0, 0]);
    expect(losses.map((bar) => percent(bar, "width"))).toEqual([50, 100]);
    rerender(
      <Views
        data={[
          { title: "A", views: 0 },
          { title: "B", views: 0 },
        ]}
      />,
    );
    const bars = all("bar-chart-bar");
    expect(bars.map((bar) => percent(bar, "width"))).toEqual([0, 0]);
    expect(bars.map((bar) => percent(bar, "margin-inline-start"))).toEqual([0, 0]);
  });

  it("leaves a missing horizontal bar out, and reads noValueLabel", () => {
    const { rerender } = render(<Customers orientation="horizontal" />);
    const feb = screen.getAllByRole("listitem")[1] as HTMLElement;
    expect(all("bar-chart-bar", feb).map((bar) => bar.getAttribute("data-series"))).toEqual([
      "new",
    ]);
    expect(all("bar-chart-value", feb).map((value) => value.textContent)).toEqual([
      "New 95",
      "Returning No data",
    ]);
    rerender(<Customers orientation="horizontal" noValueLabel="Not counted" />);
    expect(feb).toHaveTextContent("Returning Not counted");
  });

  it("keeps long horizontal labels to two lines, with the full text in the page", () => {
    render(<Views />);
    const label = all("bar-chart-row-label")[1];
    expect(label).toHaveClass("line-clamp-2", "wrap-break-word", "min-w-0", "text-start");
    expect(label?.textContent).toBe(longTitle);
  });

  it("sizes the label and value columns by their longest text, a full-width character as two", () => {
    const { rerender } = render(<Views />);
    const [list] = all("bar-chart-list") as [HTMLElement];
    const columns = () =>
      ["--chart-label-column", "--chart-value-column"].map((name) =>
        list.style.getPropertyValue(name),
      );
    // "1,840" is five characters, and one more keeps it off the bars.
    expect(columns()).toEqual([`clamp(6rem, ${longTitle.length}ch, 12rem)`, "min(6ch, 40%)"]);
    rerender(
      <Views
        data={[
          { title: "電気ケトル（大）", views: 1840 },
          { title: "マグ", views: null },
        ]}
        noValueLabel="データなし"
      />,
    );
    expect(columns()).toEqual(["clamp(6rem, 16ch, 12rem)", "min(11ch, 40%)"]);
  });

  it("describes a horizontal chart", () => {
    const { rerender } = render(<Views />);
    const figure = screen.getByRole("figure", { name: "Top pages" });
    expect(figure).not.toHaveAttribute("aria-describedby");
    rerender(<Views description="Kettles led all month" />);
    expect(figure).toHaveAccessibleDescription("Kettles led all month");
  });

  it("shows emptyLabel alone when there is no data", () => {
    const none = [{ title: "Kettles", views: null }];
    const { rerender } = render(<Views />);
    for (const orientation of ["vertical", "horizontal"] as const) {
      for (const data of [[], none]) {
        rerender(<Views orientation={orientation} data={data} description="Nothing" legend />);
        const figure = screen.getByRole("figure", { name: "Top pages" });
        expect(figure).toHaveTextContent(/^No data$/);
        // The description's paragraph goes with the data, so nothing may point at it.
        expect(figure).not.toHaveAttribute("aria-describedby");
        expect(screen.queryByRole("slider")).toBeNull();
        expect(screen.queryByRole("table")).toBeNull();
        expect(screen.queryByRole("list")).toBeNull();
        expect(all("bar-chart-legend")).toHaveLength(0);
        rerender(<Views orientation={orientation} data={data} emptyLabel="No visits yet" />);
        expect(figure).toHaveTextContent(/^No visits yet$/);
      }
    }
  });

  it("only takes a number field as a series key", () => {
    render(
      <BarChart
        data={[{ day: "Mon", orders: 3 }]}
        index="day"
        // @ts-expect-error "day" holds strings
        series={[{ key: "day", label: "Day" }]}
        label="x"
      />,
    );
  });

  it("only takes a text or number field as its index, and leaves a missing name empty", () => {
    const data: { at: Date; day?: string; orders: number }[] = [{ at: new Date(0), orders: 3 }];
    const props = { data, series: [{ key: "orders", label: "Orders" }] as const, label: "x" };
    const { container } = render(
      <>
        <BarChart {...props} index="day" />
        <BarChart {...props} index="day" orientation="horizontal" />
      </>,
    );
    expect(container).not.toHaveTextContent("undefined");
    // @ts-expect-error "at" holds dates
    render(<BarChart {...props} index="at" />);
  });

  it("lets the pointer through its band and bars, which can go while the mouse is on them", () => {
    render(<Customers />);
    act(() => slider().focus());
    expect(all("bar-chart-band")[0]).toHaveClass("pointer-events-none");
    // Its bars inherit it.
    for (const group of all("bar-chart-group")) expect(group).toHaveClass("pointer-events-none");
  });

  it("formats values, and the y axis' ticks, in the given format and locale", () => {
    const takings = [{ month: "Jan", new: 1840, returning: 1610 }];
    const money = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
    const { rerender } = render(<Customers data={takings} format={money} />);
    expect(slider()).toHaveAttribute("aria-valuetext", "Jan: New $1,840, Returning $1,610");
    expect(all("bar-chart-tick").map((tick) => tick.textContent)).toContain("$1.5K");
    rerender(<Customers data={takings} format={money} axisFormat={{ style: "decimal" }} />);
    expect(all("bar-chart-tick").map((tick) => tick.textContent)).toContain("1,500");
    const cents = { style: "currency", currency: "USD" } as const;
    rerender(<Customers data={[{ month: "Jan", new: 0.05, returning: 0.02 }]} format={cents} />);
    expect(all("bar-chart-tick").map((tick) => tick.textContent)).toEqual([
      "$0.00",
      "$0.02",
      "$0.04",
      "$0.06",
    ]);
    rerender(<Customers data={takings} orientation="horizontal" locale="de-DE" />);
    expect(all("bar-chart-value").map((value) => value.textContent)).toEqual([
      "New 1.840",
      "Returning 1.610",
    ]);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const chart = { data: customers, index: "month", series: customerSeries } as const;
    const { rerender } = render(
      <BarChart ref={ref} className="h-80" {...chart} label="Customers" locale="en-US" />,
    );
    const figure = screen.getByRole("figure", { name: "Customers" });
    const shared = ["relative", "@container", "flex", "min-w-0", "flex-col", "text-xs"];
    expect(defaultClasses(figure)).toEqual(expect.arrayContaining(["h-80", "gap-3", ...shared]));
    expect(figure).not.toHaveClass("h-(--glowyx-chart-frame-height,--spacing(64))");
    expect(ref.current).toBe(figure);

    rerender(<BarChart ref={ref} {...chart} label="Customers" locale="en-US" />);
    expect(figure).toHaveClass("h-(--glowyx-chart-frame-height,--spacing(64))");
    // A horizontal chart grows with its rows.
    rerender(
      <BarChart
        ref={ref}
        className="gap-6"
        {...chart}
        orientation="horizontal"
        label="Customers"
        locale="en-US"
      />,
    );
    expect(defaultClasses(ref.current)).toEqual(expect.arrayContaining(["gap-6", ...shared]));
    expect(ref.current).not.toHaveClass("h-(--glowyx-chart-frame-height,--spacing(64))");
    expect(ref.current).not.toHaveClass("gap-3");
  });

  it("renders as another element through the render prop", () => {
    const { rerender } = render(<Customers render={<section id="customers" />} />);
    for (const orientation of ["vertical", "horizontal"] as const) {
      rerender(<Customers orientation={orientation} render={<section id="customers" />} />);
      const [chart] = all("bar-chart");
      expect(chart?.tagName).toBe("SECTION");
      expect(chart).toHaveAttribute("id", "customers");
      expect(chart).toBe(screen.getByRole("region", { name: "Customers" }));
      expect(all("bar-chart-bar", chart)).toHaveLength(11);
    }
  });

  it("takes a caller's style", () => {
    render(<Customers style={{ height: 300 }} />);
    expect(screen.getByRole("figure", { name: "Customers" }).style.height).toBe("300px");
  });

  it("puts data-slot on every part", () => {
    const { container, rerender } = render(<Customers description="New customers fell in March" />);
    const legend = [
      "bar-chart-legend",
      ...Array(2)
        .fill(["bar-chart-legend-item", "bar-chart-swatch", "bar-chart-legend-label"])
        .flat(),
    ];
    const bars = (count: number) => Array(count).fill("bar-chart-bar");
    const resting = [
      "bar-chart",
      ...legend,
      "bar-chart-plot",
      "bar-chart-y-axis",
      ...Array(5).fill("bar-chart-tick"),
      "bar-chart-grid",
      ...Array(5).fill("bar-chart-grid-line"),
      // February's returning customers are missing.
      ...[2, 1, 2, 2, 2, 2].flatMap((count) => ["bar-chart-group", ...bars(count)]),
      "bar-chart-cursor",
      "bar-chart-x-axis",
      ...Array(6).fill("bar-chart-x-label"),
      "bar-chart-description",
      "bar-chart-table",
    ];
    expect(slotsOf(container)).toEqual(resting);

    act(() => slider().focus());
    const focused = [...resting];
    focused.splice(focused.indexOf("bar-chart-group"), 0, "bar-chart-band");
    focused.splice(
      focused.indexOf("bar-chart-cursor") + 1,
      0,
      "bar-chart-tooltip",
      "bar-chart-tooltip-title",
      "bar-chart-tooltip-list",
      ...Array(2)
        .fill([
          "bar-chart-tooltip-row",
          "bar-chart-tooltip-name",
          "bar-chart-swatch",
          "bar-chart-tooltip-label",
          "bar-chart-tooltip-value",
        ])
        .flat(),
    );
    expect(slotsOf(container)).toEqual(focused);

    rerender(<Customers description="New customers fell in March" orientation="horizontal" />);
    const value = ["bar-chart-value", "bar-chart-value-label"];
    const pair = ["bar-chart-bar", ...value];
    expect(slotsOf(container)).toEqual([
      "bar-chart",
      ...legend,
      "bar-chart-list",
      ...[2, 1, 2, 2, 2, 2].flatMap((count) => [
        "bar-chart-row",
        "bar-chart-row-label",
        ...pair,
        ...(count === 2 ? pair : value),
      ]),
      "bar-chart-description",
    ]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Customers locale={undefined} />);
    expect(html).toContain("<figure");
    expect(html).toContain("<caption>Customers</caption>");
    expect(html.match(/data-slot="bar-chart-bar"/g)).toHaveLength(11);
    const horizontal = renderToString(<Views locale={undefined} />);
    expect(horizontal).toContain("1,840");
    expect(horizontal.match(/data-slot="bar-chart-bar"/g)).toHaveLength(3);
    for (const orientation of ["vertical", "horizontal"] as const) {
      expect(renderToString(<Views data={[]} orientation={orientation} />)).toContain("No data");
    }
  });

  it("hydrates without a mismatch in another locale", async () => {
    const takings = [
      { month: "Jan", new: 1840, returning: 1610 },
      { month: "Feb", new: 1720, returning: 1500 },
    ];
    const charts = (
      <>
        <Customers data={takings} locale={undefined} />
        <Customers data={takings} locale={undefined} orientation="horizontal" />
      </>
    );
    const html = renderToString(charts);
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    // Even if this test fails: the axe test reads the whole body.
    onTestFinished(() => container.remove());
    const read = () =>
      all("bar-chart", container).map((figure) => /1[.,]840/.exec(figure.textContent ?? "")?.[0]);
    expect(read()).toEqual(["1,840", "1,840"]);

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
      hydrateRoot(container, charts, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(read()).toEqual(["1.840", "1.840"]);
  });

  it("has no axe violations", async () => {
    const { rerender } = render(<Customers description="New customers fell in March" />);
    await expectNoA11yViolations(document.body);
    act(() => slider().focus());
    await expectNoA11yViolations(document.body);
    rerender(<Customers data={customers.slice(0, 1)} />);
    await expectNoA11yViolations(document.body);
    rerender(<Customers data={[]} />);
    await expectNoA11yViolations(document.body);
    rerender(<Customers orientation="horizontal" description="New customers fell in March" />);
    await expectNoA11yViolations(document.body);
    rerender(<Customers orientation="horizontal" data={customers.slice(0, 1)} />);
    await expectNoA11yViolations(document.body);
    rerender(<Customers orientation="horizontal" data={[]} />);
    await expectNoA11yViolations(document.body);
  });
});

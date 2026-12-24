import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { StackedBarChart, type StackedBarChartProps } from "./stacked-bar-chart.js";

const rows = [
  { shop: "North", fresh: 20, back: 30, refunds: 0 },
  { shop: "South", fresh: 40, back: null, refunds: -10 },
  { shop: "Online", fresh: 60, back: 40, refunds: -5 },
];
type Row = (typeof rows)[number];
const series = [
  { key: "fresh", label: "New" },
  { key: "back", label: "Returning" },
  { key: "refunds", label: "Refunds" },
] as const;
const chart = (props: Partial<StackedBarChartProps<Row>> = {}) => (
  <StackedBarChart
    data={rows}
    index="shop"
    series={series}
    label="Orders"
    locale="en-US"
    animate="none"
    {...props}
  />
);

const answers = [
  { item: "Speed", no: 10, rather: 20, neither: 20, yes: 30, very: 20 },
  { item: "Price", no: 1, rather: 1, neither: 0, yes: 1, very: 1 },
];
const survey = (props: Partial<StackedBarChartProps<(typeof answers)[number]>> = {}) => (
  <StackedBarChart
    data={answers}
    index="item"
    series={[
      { key: "no", label: "Not at all" },
      { key: "rather", label: "Rather not" },
      { key: "neither", label: "Neither" },
      { key: "yes", label: "Rather" },
      { key: "very", label: "Very" },
    ]}
    layout="diverging"
    neutral="neither"
    label="Answers"
    locale="en-US"
    animate="none"
    {...props}
  />
);

const slots = (name: string, within: ParentNode = document) =>
  Array.from(within.querySelectorAll<HTMLElement>(`[data-slot="stacked-bar-chart-${name}"]`));
const slider = () => screen.getByRole("slider");
const at = (row: number) => {
  fireEvent.change(slider(), { target: { value: `${row}` } });
  return slider().getAttribute("aria-valuetext");
};
/** From where to where each part of a row goes, in percent from the bottom or from the left. */
const partsOf = (group: HTMLElement | undefined) =>
  Object.fromEntries(
    slots("bar", group).map(({ dataset, style }) => {
      const length = Number.parseFloat(style.height || style.width);
      const start = Number.parseFloat(style.bottom || style.left);
      const far = 100 - Number.parseFloat(style.top || style.right);
      const span = Number.isNaN(start) ? [far - length, far] : [start, start + length];
      return [dataset.series, span.map((n) => Math.round(n * 100) / 100)];
    }),
  );

describe("StackedBarChart", () => {
  it("ends each part where the next begins, and piles those below zero downwards", () => {
    render(chart());
    const [north, south] = slots("group").map(partsOf);
    expect(north?.fresh?.[1]).toBe(north?.back?.[0]);
    // The zero line, from which the one goes up and the other down.
    expect(south?.refunds?.[1]).toBe(south?.fresh?.[0]);
    expect(south?.refunds?.[0]).toBeLessThan(south?.fresh?.[0] as number);
  });

  it("rounds the outer end alone, also when the last part is zero or hidden", async () => {
    render(chart({ data: rows.slice(0, 1), legend: "toggle" }));
    const round = () =>
      slots("bar").map((bar) => [bar.dataset.series, bar.style.borderRadius.startsWith("calc")]);
    expect(round()).toEqual([
      ["fresh", false],
      ["back", true],
      ["refunds", false],
    ]);
    await userEvent.click(screen.getByRole("button", { name: "Returning" }));
    expect(round()[0]).toEqual(["fresh", true]);
  });

  it("says each part and the true sum", () => {
    render(chart({ labels: "both" }));
    expect(at(0)).toBe("North: New 20, Returning 30, Refunds 0, Total 50");
    expect(at(1)).toBe("South: New 40, Returning No data, Refunds -10, Total 30");
    expect(slots("bar-label-text").map((text) => text.textContent)).toEqual(
      expect.arrayContaining(["50", "30", "95"]),
    );
    expect(screen.getByRole("table")).toHaveTextContent("Total");
  });

  it("makes rows of 100 percent, and none of a row without a sum", () => {
    render(
      chart({
        layout: "percent",
        labels: "parts",
        data: [...rows, { shop: "Closed", fresh: 0, back: 0, refunds: 0 }],
      }),
    );
    const [north, , , closed] = slots("group").map(partsOf);
    expect(north).toMatchObject({ fresh: [0, 40], back: [40, 100] });
    expect(closed).toMatchObject({ fresh: [0, 0], back: [0, 0] });
    expect(at(0)).toBe("North: New 20 40%, Returning 30 60%, Refunds 0 0%");
    expect(at(3)).toBe("Closed: New 0, Returning 0, Refunds 0");
  });

  it("splits the neutral answer at the middle, in one scale and without a minus sign", () => {
    const { container } = render(survey());
    const [speed, price] = slots("group").map(partsOf) as Record<string, [number, number]>[];
    const [from, to] = speed?.neither ?? [0, 0];
    const middle = price?.yes?.[0] as number;
    expect((from + to) / 2).toBeCloseTo(middle, 1);
    expect(price?.rather?.[1]).toBe(middle);
    // From the middle outwards: neutral, rather, not at all.
    expect(speed?.rather?.[1]).toBe(from);
    expect(speed?.no?.[1]).toBe(speed?.rather?.[0]);
    expect(speed?.yes?.[0]).toBe(to);
    expect(speed?.very?.[0]).toBe(speed?.yes?.[1]);
    expect(container.textContent).not.toMatch(/[-\u2212]/);
    expect(at(0)).toBe(
      "Speed: Not at all 10 10%, Rather not 20 20%, Neither 20 20%, Rather 30 30%, Very 20 20%",
    );
  });

  it("halves the parts without a neutral one, and keeps the sides when one is hidden", () => {
    const signs = () =>
      Object.fromEntries(
        slots("bar", slots("group")[1]).map(({ dataset }) => [dataset.series, dataset.sign]),
      );
    const four = survey().props.series.filter(({ key }: { key: string }) => key !== "neither");
    const { rerender } = render(survey({ neutral: undefined, series: four }));
    const all = { no: "negative", rather: "negative", yes: "positive", very: "positive" };
    expect(signs()).toEqual(all);
    rerender(survey({ neutral: undefined, series: four, hiddenSeries: ["no"] }));
    const { no: _, ...others } = all;
    expect(signs()).toEqual(others);
  });

  it("puts stacks beside each other, each a stop of its own with its own sum", () => {
    const money = [
      { month: "May", pay: 3000, other: 200, rent: 1100, food: 500 },
      { month: "Jun", pay: 3000, other: 0, rent: 1100, food: 650 },
    ];
    const onValueChange = vi.fn();
    render(
      <StackedBarChart
        data={money}
        index="month"
        series={[
          { key: "pay", label: "Pay", stack: "In" },
          { key: "other", label: "Other", stack: "In" },
          { key: "rent", label: "Rent", stack: "Out" },
          { key: "food", label: "Food", stack: "Out" },
        ]}
        label="Money"
        locale="en-US"
        animate="none"
        onValueChange={onValueChange}
      />,
    );
    expect(slots("group")).toHaveLength(4);
    const lefts = slots("group").map((group) => Number.parseFloat(group.style.left));
    expect(lefts[2]).toBeGreaterThan(lefts[0] as number);
    expect(at(0)).toBe("May, In: Pay 3,000, Other 200, Total 3,200");
    // Down to the next stack, and on to the same one of the next month.
    fireEvent.keyDown(slider(), { key: "ArrowDown" });
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "May, Out: Rent 1,100, Food 500, Total 1,600",
    );
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Jun, Out: Rent 1,100, Food 650, Total 1,750",
    );
    expect(slots("active")).toHaveLength(1);
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith("Jun Out");
    expect(slots("picked")).toHaveLength(1);
    const heads = screen.getAllByRole("columnheader").map((head) => head.textContent);
    expect(heads.slice(1)).toEqual(["Pay", "Other", "Total, In", "Rent", "Food", "Total, Out"]);
  });

  it("shows a tiny part, and takes the room from the largest", () => {
    const { rerender } = render(chart({ data: [{ shop: "A", fresh: 1000, back: 1, refunds: 0 }] }));
    const [bar] = slots("group").map(partsOf) as Record<string, [number, number]>[];
    const end = bar?.back?.[1];
    expect((end as number) - (bar?.back?.[0] as number)).toBeGreaterThan(1);
    expect(bar?.fresh?.[1]).toBe(bar?.back?.[0]);
    rerender(chart({ data: [{ shop: "A", fresh: 1001, back: 0, refunds: 0 }] }));
    expect(partsOf(slots("group")[0])?.fresh?.[1]).toBe(end);
  });

  it("makes seven parts and Other out of twelve, or puts the largest first", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ key: `s${i}`, label: `Team ${i}` }));
    const data = [{ week: 1, ...Object.fromEntries(many.map(({ key }, i) => [key, i + 1])) }] as {
      week: number;
      [team: string]: number;
    }[];
    const { rerender } = render(
      <StackedBarChart data={data} index="week" series={many} label="Hours" locale="en-US" />,
    );
    // 1 + 2 + 3 + 4 + 5
    expect(at(0)).toMatch(/^1: Team 5 6, .*Team 11 12, Other 15, Total 78$/);
    rerender(chart({ order: "largest-first", data: rows.slice(2) }));
    expect(slots("bar").map((bar) => bar.dataset.series)).toEqual(["fresh", "back", "refunds"]);
  });

  it("marks the part under the pointer", () => {
    render(chart({ data: rows.slice(0, 1) }));
    const [fresh, back] = slots("bar") as [HTMLElement, HTMLElement];
    const box = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return this === fresh ? new DOMRect(0, 50, 20, 50) : new DOMRect(0, 0, 20, 50);
    });
    const plot = slots("view")[0] as HTMLElement;
    fireEvent.pointerMove(plot, { clientX: 5, clientY: 60 });
    expect(fresh).toHaveAttribute("data-pointed");
    fireEvent.pointerMove(plot, { clientX: 5, clientY: 10 });
    expect(fresh).not.toHaveAttribute("data-pointed");
    expect(back).toHaveAttribute("data-pointed");
    fireEvent.pointerLeave(plot);
    expect(back).not.toHaveAttribute("data-pointed");
    box.mockRestore();
  });

  it("leaves room for the sums of the parts that show, and not of the hidden ones", async () => {
    const data = [{ shop: "A", fresh: 900, back: 20, refunds: 10 }];
    render(chart({ data, labels: "total", legend: "toggle" }));
    const highest = () =>
      Math.max(...slots("tick-text").map((tick) => Number(tick.textContent?.replace("K", "000"))));
    expect(highest()).toBeGreaterThan(900);
    await userEvent.click(screen.getByRole("button", { name: "New" }));
    expect(highest()).toBeLessThan(100);
    expect(highest()).toBeGreaterThan(30);
    await userEvent.click(screen.getByRole("button", { name: "New" }));
    expect(highest()).toBeGreaterThan(900);
  });

  it("lets one part stand out", () => {
    render(chart({ highlight: "back" }));
    const faded = slots("bar").filter((bar) => bar.className.includes("opacity-20"));
    expect(new Set(faded.map((bar) => bar.dataset.series))).toEqual(new Set(["fresh", "refunds"]));
  });

  it("is whole in the server's page, and says when there is nothing", () => {
    expect(renderToString(chart())).toContain('data-slot="stacked-bar-chart-bar"');
    render(chart({ data: [] }));
    expect(screen.getByText("No data")).toBeVisible();
  });
});

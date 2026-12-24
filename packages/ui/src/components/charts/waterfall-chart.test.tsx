import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { WaterfallChart, type WaterfallChartProps } from "./waterfall-chart.js";

interface Row {
  item: string;
  amount: number | null;
  kind?: string;
}
const rows: Row[] = [
  { item: "Sales", amount: 9600, kind: "total" },
  { item: "Refunds", amount: -1200 },
  { item: "Services", amount: 400 },
];

const chart = (props: Partial<WaterfallChartProps<Row>> = {}) => (
  <WaterfallChart
    data={rows}
    index="item"
    valueKey="amount"
    kindKey="kind"
    label="Profit"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="waterfall-chart-${name}"]`));
const labels = () => slots("bar-label").map((label) => label.textContent);
const slider = () => screen.getByRole("slider", { name: "Profit" });
const goTo = (row: number) => fireEvent.change(slider(), { target: { value: `${row}` } });
/** The two ends of a bar in percent of the plot, from below. */
const ends = (bar: HTMLElement | undefined) => {
  const [bottom, top, height] = ["bottom", "top", "height"].map((side) =>
    Number.parseFloat(styleOf(bar).getPropertyValue(side)),
  ) as [number, number, number];
  return Number.isNaN(bottom) ? [100 - top - height, 100 - top] : [bottom, bottom + height];
};
const styleOf = (bar: HTMLElement | undefined) => {
  if (!bar) throw new Error("There is no such bar.");
  return bar.style;
};

describe("WaterfallChart", () => {
  it("draws each step from the last one's end, and a last bar with the sum", () => {
    render(chart());
    const bars = slots("bar");
    expect(bars.map((bar) => bar.dataset.series)).toEqual(["total", "down", "up", "total"]);
    const [start, refunds, services, total] = bars.map(ends);
    expect(start?.[0]).toBe(0);
    expect(refunds?.[1]).toBeCloseTo(start?.[1] ?? 0, 2);
    expect(services?.[0]).toBeCloseTo(refunds?.[0] ?? 0, 2);
    expect(total?.[1]).toBeCloseTo(services?.[1] ?? 0, 2);
    expect(labels()).toEqual(["9,600", "\u22121,200", "+400", "8,800"]);
    expect(slots("connector")).toHaveLength(3);
  });

  it("draws a step across zero as one bar", () => {
    render(
      chart({
        data: [
          { item: "In", amount: 30 },
          { item: "Out", amount: -50 },
        ],
      }),
    );
    const out = slots("bar").filter((bar) => bar.dataset.series === "down");
    expect(out).toHaveLength(1);
    const [low, high] = ends(out[0]);
    const zero = 100 - Number(document.querySelector("[data-zero]")?.getAttribute("y1"));
    expect(low).toBeLessThan(zero);
    expect(high).toBeGreaterThan(zero);
    expect(labels()).toEqual(["+30", "\u221250", "\u221220"]);
  });

  it("shows the sum so far for a subtotal, and adds no total after one", () => {
    render(chart({ data: [...rows, { item: "Gross", amount: null, kind: "subtotal" }] }));
    expect(slots("bar")).toHaveLength(4);
    expect(labels().at(-1)).toBe("8,800");
  });

  it("draws a given total as it is, and says what the steps come to", () => {
    render(chart({ data: [...rows, { item: "Net", amount: 9000, kind: "total" }] }));
    expect(labels().at(-1)).toBe("9,000");
    expect(slots("mismatch")[0]).toHaveTextContent(
      "Net is given as 9,000, but the rows before it come to 8,800.",
    );
  });

  it("draws a zero as a hairline with its label, and a missing one not at all", () => {
    render(chart({ data: [...rows, { item: "Tax", amount: 0 }, { item: "Rent", amount: null }] }));
    expect(slots("zero")).toHaveLength(1);
    expect(labels()).toEqual(["9,600", "\u22121,200", "+400", "0", "8,800"]);
    goTo(4);
    expect(slider()).toHaveAttribute("aria-valuetext", "Rent: Change No data, Running total 8,800");
  });

  it("says each step with its sign and the sum after it", () => {
    render(chart());
    goTo(1);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Refunds: Decrease \u22121,200, Running total 8,400",
    );
    const table = within(screen.getByRole("table"));
    expect(table.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      "item",
      "Change",
      "Running total",
    ]);
    expect(table.getByRole("row", { name: "Sales Total 9,600" })).toBeInTheDocument();
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "From Sales at 9,600 to Total at 8,800. The largest increase is Services with +400. The largest decrease is Refunds with \u22121,200.",
    );
  });

  it("breaks the totals when the axis begins above zero, and never cuts a step", () => {
    const { rerender } = render(chart({ min: 8000 }));
    expect(slots("break")).toHaveLength(2);
    expect(slots("tick")[0]).toHaveTextContent("8K");
    expect(ends(slots("bar")[0])[0]).toBe(0);
    rerender(chart({ min: 9000 }));
    expect(ends(slots("bar")[1])[0]).toBeGreaterThanOrEqual(0);
    rerender(chart({ min: -2000 }));
    expect(slots("break")).toHaveLength(0);
  });

  it("swaps the colours where down is good, and keeps the fills", () => {
    const colorOf = (key: string) =>
      slots("bar")
        .find((bar) => bar.dataset.series === key)
        ?.style.getPropertyValue("--chart-color");
    const { rerender } = render(chart());
    const [up, down] = [colorOf("up"), colorOf("down")];
    expect(up).not.toBe(down);
    rerender(chart({ goodWhen: "down" }));
    expect([colorOf("up"), colorOf("down")]).toEqual([down, up]);
  });

  it("writes the running sum, or nothing, at the bars", () => {
    const { rerender } = render(chart({ labels: "running", total: false }));
    expect(labels()).toEqual(["9,600", "8,400", "8,800"]);
    rerender(chart({ labels: "none", connectors: false }));
    expect(labels()).toEqual([]);
    expect(slots("connector")).toHaveLength(0);
  });

  it("is empty without a number, on the server too", () => {
    render(chart({ data: [{ item: "Rent", amount: null }] }));
    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(slots("bar")).toHaveLength(0);
    expect(renderToString(chart({ data: [] }))).toContain("No data");
    expect(renderToString(chart())).toContain("8,800");
  });

  it("takes two steps of one name", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const twice = { item: "Adjustment", amount: 100 };
    render(chart({ data: [...rows, twice, twice, { item: "Adjustment", amount: 0 }] }));
    expect(error).not.toHaveBeenCalled();
    expect(slots("connector")).toHaveLength(6);
    error.mockRestore();
  });

  it("stands totals below zero on an axis that ends below it", () => {
    const debt = [
      { item: "Debt", amount: -1000, kind: "total" },
      { item: "Paid", amount: 100 },
    ];
    render(chart({ data: debt, max: -800 }));
    expect(slots("break")).toHaveLength(2);
    // From the upper edge down, and not from a zero far above it.
    expect(ends(slots("bar")[0])[1]).toBeCloseTo(100, 2);
  });

  it("leaves room above the highest bar for its label", () => {
    const data = [{ item: "Sales", amount: 9900 }];
    const { rerender } = render(chart({ data, labels: "none" }));
    expect(ends(slots("bar")[0])[1]).toBeCloseTo(99, 2);
    rerender(chart({ data }));
    expect(ends(slots("bar")[0])[1]).toBeLessThan(90);
    rerender(chart({ data, max: 10_000 }));
    expect(ends(slots("bar")[0])[1]).toBeCloseTo(99, 2);
  });

  it("lets a row be picked, the added total too", () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    fireEvent.focus(slider());
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith("Total");
  });
});

import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { type ChartHandle, ChartPanelContext } from "../../hooks/chart-context.js";
import { FunnelChart, type FunnelChartProps } from "./funnel-chart.js";

interface Row {
  step: string;
  people: number | null;
  phone?: number;
}
const rows: Row[] = [
  { step: "Visit", people: 12400 },
  { step: "Cart", people: 1200 },
  { step: "Paid", people: 420 },
];
const people = { key: "people", label: "People" } as const;
const chart = (props: Partial<FunnelChartProps<Row>> = {}) => (
  <FunnelChart
    data={rows}
    index="step"
    series={people}
    label="Checkout"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const counts = (...numbers: (number | null)[]): Row[] =>
  numbers.map((each, i) => ({ step: `Step ${i + 1}`, people: each }));
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="funnel-chart-${name}"]`));
const placeOf = (bar: Element | undefined) => {
  const { style } = bar as HTMLElement;
  return ["--chart-at", "--chart-size"].map((name) =>
    Number.parseFloat(style.getPropertyValue(name)),
  );
};
const words = () => slots("words").map((each) => each.textContent);

function Panel({ children }: { children: ReactNode }) {
  const [handle, setHandle] = useState<ChartHandle | null>(null);
  return (
    <ChartPanelContext.Provider value={{ register: setHandle }}>
      {children}
      <button type="button" onClick={() => handle?.show(1)}>
        {handle?.rows.join(" ")}
      </button>
    </ChartPanelContext.Provider>
  );
}

describe("FunnelChart", () => {
  it("reads as an ordered list, each step with its number, share and loss", () => {
    render(chart());
    const list = within(screen.getByRole("figure", { name: "Checkout" })).getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(words()).toEqual([
      ": 12,400",
      ": 1,200, 9.7% of Visit, 11,200 lost",
      ": 420, 35% of Cart, 780 lost",
    ]);
    // What is seen says the same, and isn't read twice.
    for (const name of ["numbers", "plot"]) {
      for (const each of slots(name)) expect(each).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("measures from the widest step, so that a larger later one widens", () => {
    render(chart({ data: counts(100, 80, 200) }));
    expect(slots("bar").map(placeOf)).toEqual([
      [25, 50],
      [30, 40],
      [0, 100],
    ]);
    expect(words()[2]).toBe(": 200, 250% of Step 2, 120 more");
    expect(slots("rate").map((each) => each.textContent)).toEqual(["80%", "250%"]);
  });

  it("starts all bars at one edge when asked", () => {
    render(chart({ data: counts(100, 50), align: "start" }));
    expect(slots("bar").map(placeOf)).toEqual([
      [0, 100],
      [0, 50],
    ]);
  });

  it("keeps a hairline for a step of nobody, and writes a dash after it", () => {
    render(chart({ data: counts(10, 0, 0, 4), rate: "both" }));
    expect(slots("bar")).toHaveLength(4);
    expect(placeOf(slots("bar")[1])).toEqual([50, 0]);
    expect(slots("rate").map((each) => each.textContent)).toEqual(["0%", "–", "–"]);
    expect(words()[3]).toBe(": 4, 40% of Step 1, 4 more");
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity|∞/);
  });

  it("draws nothing broken when every step is zero", () => {
    render(chart({ data: counts(0, 0), shape: "smooth" }));
    expect(slots("bar")).toHaveLength(2);
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it("hatches a missing step and leaves out the rates on either side", () => {
    render(chart({ data: counts(10, null, 5), rate: "both", shape: "steps" }));
    expect(slots("missing")).toHaveLength(1);
    expect(slots("rate")).toHaveLength(0);
    expect(slots("flow")).toHaveLength(0);
    expect(words()).toEqual([": 10", ": No data", ": 5, 50% of Step 1"]);
  });

  it("draws one step as one bar", () => {
    render(chart({ data: counts(7), shape: "smooth" }));
    expect(slots("bar").map(placeOf)).toEqual([[0, 100]]);
    expect(slots("joint")).toHaveLength(0);
  });

  it("joins the ends of two bars, straight or in curves", () => {
    const { rerender } = render(chart({ data: counts(100, 50), shape: "steps" }));
    const path = () => slots("flow-part")[0]?.getAttribute("d");
    expect(path()).toBe("M0 0H100L75 100H25Z");
    rerender(chart({ data: counts(100, 50), shape: "smooth" }));
    expect(path()).toBe("M0 0H100C100 50 75 50 75 100H25C25 50 0 50 0 0Z");
  });

  it("marks the largest loss in words", () => {
    render(chart({ data: counts(100, 90, 40, 20), highlightDrop: true, rate: "none" }));
    expect(words()).toEqual([": 100", ": 90", ": 40, Largest loss: 50", ": 20"]);
    expect(slots("change")).toHaveLength(1);
    expect(slots("change")[0]?.querySelector("svg")).not.toBeNull();
  });

  it("marks no loss where nobody is lost", () => {
    render(chart({ data: counts(10, 20), highlightDrop: true }));
    expect(words()[1]).toBe(": 20, 200% of Step 1, 10 more");
  });

  it("writes the shares that are asked for", () => {
    const { rerender } = render(chart({ rate: "first" }));
    expect(words()[2]).toBe(": 420, 3.4% of Visit");
    expect(slots("rate")).toHaveLength(0);
    rerender(chart({ rate: "both" }));
    expect(words()[1]).toBe(": 1,200, 9.7% of Visit, 11,200 lost");
    expect(words()[2]).toBe(": 420, 35% of Cart, 3.4% of Visit, 780 lost");
    rerender(chart({ rate: "none" }));
    expect(words()[2]).toBe(": 420");
  });

  it("doesn't round a share up to all or down to nobody", () => {
    render(chart({ data: counts(100000, 99700, 12) }));
    expect(slots("rate").map((each) => each.textContent)).toEqual(["99.7%", "0.012%"]);
  });

  it("splits each step, and says its parts", () => {
    const data = [
      { step: "Visit", people: 60, phone: 40 },
      { step: "Paid", people: 10, phone: 15 },
    ];
    render(chart({ data, series: [people, { key: "phone", label: "Phone" }] }));
    expect(slots("bar").map(placeOf)).toEqual([
      [0, 60],
      [60, 40],
      [37.5, 10],
      [47.5, 15],
    ]);
    expect(words()[1]).toBe(": 25, People 10, Phone 15, 25% of Visit, 75 lost");
    expect(document.querySelectorAll('[data-slot="chart-legend-item"]')).toHaveLength(2);
  });

  it("picks a step by its name, and lets go of it", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    const cart = screen.getByRole("button", { name: "Cart" });
    expect(cart).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(cart);
    expect(onValueChange).toHaveBeenLastCalledWith("Cart");
    expect(cart).toHaveAttribute("aria-pressed", "true");
    expect(slots("step").map((each) => each.hasAttribute("data-dimmed"))).toEqual([
      true,
      false,
      true,
    ]);
    await userEvent.click(cart);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(cart).toHaveAttribute("aria-pressed", "false");
  });

  it("leaves a controlled value to its owner, and has no buttons without one", () => {
    const { rerender } = render(chart({ value: "Paid" }));
    expect(screen.getByRole("button", { name: "Paid" })).toHaveAttribute("aria-pressed", "true");
    rerender(chart());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the text for no data", () => {
    render(chart({ data: [], emptyLabel: "Nobody yet" }));
    expect(screen.getByText("Nobody yet")).toBeVisible();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("gives a panel its numbers, and shows the step that the panel points at", async () => {
    render(<Panel>{chart()}</Panel>);
    await userEvent.click(screen.getByRole("button", { name: "Visit Cart Paid" }));
    expect(slots("step")[1]).not.toHaveAttribute("data-dimmed");
    expect(slots("step")[0]).toHaveAttribute("data-dimmed");
  });

  it("is finished on the server, and passes its props on", () => {
    expect(renderToString(chart({ animate: "enter" }))).toContain("--chart-size:100%");
    render(chart({ className: "w-80", id: "funnel" }));
    const figure = screen.getByRole("figure");
    expect(figure).toHaveClass("w-80");
    expect(figure).toHaveAttribute("id", "funnel");
    expect(figure).not.toHaveAttribute("format");
  });
});

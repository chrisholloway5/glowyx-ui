import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TornadoChart, type TornadoChartProps } from "./tornado-chart.js";

interface Row {
  what: string;
  low: number | null;
  high: number | null;
  from?: string;
  to?: string;
}
const rows: Row[] = [
  { what: "Wages", low: 1600, high: 1450, from: "2%", to: "5%" },
  { what: "Price", low: 1200, high: 1900, from: "$8", to: "$12" },
  { what: "Churn", low: 1700, high: 1300, from: "1%", to: "4%" },
];

const chart = (props: Partial<TornadoChartProps<Row>> = {}) => (
  <TornadoChart
    data={rows}
    index="what"
    lowKey="low"
    highKey="high"
    base={1500}
    label="Worth"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="tornado-chart-${name}"]`));
const names = () => slots("index-text").map((name) => name.textContent);
const labels = () => slots("bar-label").map((label) => label.textContent);
const slider = () => screen.getByRole("slider", { name: "Worth" });
const goTo = (row: number) => fireEvent.change(slider(), { target: { value: `${row}` } });
const line = () => Number.parseFloat(slots("base")[0]?.style.left ?? "");
/** From where to where a bar goes, in percent from the left. */
const ends = ({ style }: HTMLElement) => {
  const width = Number.parseFloat(style.width);
  if (!style.right) return [Number.parseFloat(style.left), Number.parseFloat(style.left) + width];
  const right = 100 - Number.parseFloat(style.right);
  return [right - width, right];
};

describe("TornadoChart", () => {
  it("puts the widest span on top, or keeps the order", () => {
    const { rerender } = render(chart());
    expect(names()).toEqual(["Price", "Churn", "Wages"]);
    rerender(chart({ sort: "none" }));
    expect(names()).toEqual(["Wages", "Price", "Churn"]);
  });

  it("colours a half by its assumption, on whichever side it is", () => {
    render(chart());
    const [priceLow, priceHigh, churnLow, churnHigh] = slots("bar");
    expect([priceLow, churnLow].map((bar) => bar?.dataset.series)).toEqual(["low", "low"]);
    expect([priceLow, priceHigh, churnLow, churnHigh].map((bar) => bar?.dataset.sign)).toEqual([
      "negative",
      "positive",
      "positive",
      "negative",
    ]);
    for (const bar of slots("bar")) {
      const [from, to] = ends(bar) as [number, number];
      expect(Math.min(Math.abs(from - line()), Math.abs(to - line()))).toBeLessThan(0.01);
    }
  });

  it("draws the nearer of two results on one side in front, and thinner", () => {
    render(chart({ data: [{ what: "Delay", low: 1400, high: 1100 }] }));
    const [far, near] = slots("bar");
    expect([far?.dataset.series, near?.dataset.series]).toEqual(["high", "low"]);
    const thickness = (bar: HTMLElement | undefined) => bar?.parentElement?.style.gridAutoRows;
    expect(thickness(near)).toContain("0.5rem");
    expect(thickness(far)).toContain("1.5rem");
    expect(labels()).toEqual(["1,400", "1,100"]);
  });

  it("draws one half where the other result is missing, and says so", () => {
    render(chart({ data: [...rows, { what: "Rent", low: null, high: 1650 }] }));
    expect(slots("bar")).toHaveLength(7);
    goTo(3);
    // Its span is 150, as that of Wages before it.
    expect(slider()).toHaveAttribute("aria-valuetext", "Rent: Low No data, High 1,650, Span 150");
  });

  it.each([
    ["above all results", 3000],
    ["below all results", 0],
    ["among them", 1500],
  ])("keeps the base in the plot %s", (_, base) => {
    render(chart({ base, min: 1000, max: 2000 }));
    expect(line()).toBeGreaterThanOrEqual(0);
    expect(line()).toBeLessThanOrEqual(100);
  });

  it("puts the base in the middle when both ends are as far from it", () => {
    render(chart({ min: 1000, max: 2000 }));
    expect(line()).toBe(50);
  });

  it("says inputs, results and span", () => {
    render(chart({ lowInputKey: "from", highInputKey: "to", labels: "inputs" }));
    goTo(0);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Price: Low ($8) 1,200, High ($12) 1,900, Span 700",
    );
    expect(labels().slice(0, 2)).toEqual(["$8", "$12"]);
    expect(
      within(screen.getByRole("table")).getByRole("row", {
        name: "Price 1,200 ($8) 1,900 ($12) 700",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Base is 1,500. Price matters most, with a span of 700.",
    );
  });

  it("writes how far results are from the base", () => {
    render(chart({ measure: "change" }));
    expect(labels().slice(0, 2)).toEqual(["\u2212300", "+400"]);
    expect(slots("base-label")[0]).toHaveTextContent("Base 1,500");
    expect(slots("value-label").map((tick) => tick.textContent)).toContain("0");
  });

  it("counts the rows beyond the limit, and keeps them in the table", () => {
    render(chart({ limit: 2, sort: "none" }));
    // The two that matter most, in the order given.
    expect(names()).toEqual(["Price", "Churn"]);
    expect(slots("others")[0]).toHaveTextContent("1 more with a smaller span");
    expect(within(screen.getByRole("table")).getByText("Wages")).toBeInTheDocument();
  });

  it("leaves the other half when one is switched off", async () => {
    render(chart({ legend: "toggle", data: [{ what: "Delay", low: 1400, high: 1100 }] }));
    await userEvent.click(screen.getByRole("button", { name: "High" }));
    const [bar, ...more] = slots("bar");
    expect(more).toHaveLength(0);
    expect(bar?.parentElement?.style.gridAutoRows).toContain("1.5rem");
  });

  it("is empty without a result, on the server too", () => {
    expect(renderToString(chart({ data: [{ what: "Rent", low: null, high: null }] }))).toContain(
      "No data",
    );
    expect(renderToString(chart())).toContain("Base 1,500");
  });

  it("takes two assumptions of one name", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(chart({ data: [...rows, { what: "Price", low: 1450, high: 1520 }] }));
    expect(error).not.toHaveBeenCalled();
    expect(labels()).toHaveLength(8);
    error.mockRestore();
  });

  it("lets a row be picked by its name", () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    fireEvent.focus(slider());
    goTo(1);
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith("Churn");
  });
});

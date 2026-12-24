import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ParetoChart, type ParetoChartProps } from "./pareto-chart.js";

const reasons = [
  { reason: "Wrong size", returns: 20 },
  { reason: "Late", returns: 10 },
  { reason: "Damaged", returns: 50 },
  { reason: "Colour", returns: 15 },
  { reason: "Changed mind", returns: 5 },
];
type Row = { reason: string; returns: number | null };

const chart = (props: Partial<ParetoChartProps<Row>> = {}) => (
  <ParetoChart<Row>
    data={reasons}
    index="reason"
    valueKey="returns"
    valueLabel="Returns"
    label="Reasons for returns"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="pareto-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Reasons for returns" });
const names = () => screen.getAllByRole("rowheader").map((cell) => cell.textContent);
/** Which bars keep their colour. */
const strong = () => slots("group").map((group) => !group.className.includes("opacity-30"));
const place = (element: HTMLElement | undefined) => Number.parseFloat(element?.style.top ?? "");

describe("ParetoChart", () => {
  it("sorts the rows and begins the line at the top of the first bar", () => {
    render(chart());
    expect(names()).toEqual(["Damaged", "Wrong size", "Colour", "Late", "Changed mind"]);
    expect(slots("bar")[0]).toHaveStyle({ height: "50%" });
    expect(slots("dot").map(place)).toEqual([50, 30, 15, 5, 0]);
  });

  it("has 100% where the sum is", () => {
    render(chart({ data: [...reasons, { reason: "Unknown", returns: 37 }] }));
    // The sum of 137 is the end of both axes, though it is no round number.
    expect(slots("tick").at(-1)).toHaveTextContent("100%");
    expect(slots("tick").at(-1)).toHaveStyle({ top: "0%" });
    expect(place(slots("dot").at(-1))).toBe(0);
    expect(slots("bar")[0]).toHaveStyle({ height: "36.496%" });
  });

  it("says the value, its share and what it makes up with those before", () => {
    render(chart());
    // From the largest down.
    expect(slider()).toHaveValue("0");
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Wrong size: Returns 20 20%, Running share 70%",
    );
    expect(screen.getByRole("row", { name: "Wrong size 20 20% 70%" })).toBeInTheDocument();
  });

  it("keeps the colour of the bars that reach the threshold, and pales the others", () => {
    const { rerender } = render(chart());
    expect(strong()).toEqual([true, true, true, false, false]);
    expect(slots("threshold")[0]).toHaveTextContent("80%");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Damaged is the largest with 50, 50%. 3 of 5 causes make up 85%.",
    );
    // Reached exactly.
    rerender(chart({ threshold: 0.7 }));
    expect(strong()).toEqual([true, true, false, false, false]);
    rerender(chart({ threshold: false }));
    expect(strong()).not.toContain(false);
    expect(slots("threshold")).toHaveLength(0);
  });

  it("reaches a threshold that float noise would miss", () => {
    const data = [0.3, 0.2, 0.1].map((returns, i) => ({ reason: `Reason ${i}`, returns }));
    render(chart({ data, threshold: 1 }));
    expect(strong()).toEqual([true, true, true]);
  });

  it("makes Other out of the smallest, last also when it is the largest", () => {
    const data = Array.from({ length: 30 }, (_, i) => ({ reason: `Reason ${i}`, returns: 30 + i }));
    render(chart({ data, maxBars: 4 }));
    expect(names()).toEqual(["Reason 29", "Reason 28", "Reason 27", "Other (27)"]);
    // Only Other reaches the threshold, and it is no cause.
    expect(strong()).toEqual([true, true, true, true]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Reason 29 is the largest with 59, 4.4%.",
    );
  });

  it("never takes the data's own Other for a cause", () => {
    render(chart({ data: [{ reason: "Other", returns: 90 }, ...reasons] }));
    expect(names().at(-1)).toBe("Other");
    expect(names()).toHaveLength(6);
  });

  it("doesn't count the data's own Other among the causes", () => {
    render(chart({ data: [...reasons, { reason: "Other", returns: 2 }] }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/3 of 5 causes make up 83\.3%/);
  });

  it("puts the data's own Other together with the rest", () => {
    render(chart({ data: [{ reason: "Other", returns: 90 }, ...reasons], maxBars: 4 }));
    expect(names()).toEqual(["Damaged", "Wrong size", "Colour", "Other (3)"]);
    expect(screen.getByRole("row", { name: /Other/ })).toHaveTextContent("105");
  });

  it("keeps the order of equal values, and rows with the same name apart", () => {
    const data = [
      { reason: "B", returns: 5 },
      { reason: "A", returns: 5 },
      { reason: "B", returns: 5 },
    ];
    render(chart({ data }));
    expect(names()).toEqual(["B", "A", "B"]);
  });

  it("leaves out what can't be a share, and counts it", () => {
    const data = [...reasons, { reason: "Refund", returns: -8 }, { reason: "New", returns: null }];
    render(chart({ data }));
    expect(names()).toHaveLength(5);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/below zero: 2\.$/);
  });

  it("shows the empty text for no rows and for a sum of zero", () => {
    const { rerender } = render(chart({ data: [], emptyLabel: "No returns" }));
    expect(screen.getByText("No returns")).toBeInTheDocument();
    rerender(chart({ data: [{ reason: "Late", returns: 0 }], emptyLabel: "No returns" }));
    expect(screen.getByText("No returns")).toBeInTheDocument();
  });

  it("draws one cause as all of it", () => {
    render(chart({ data: reasons.slice(0, 1) }));
    expect(slots("bar")[0]).toHaveStyle({ height: "100%" });
    expect(slots("dot")).toHaveLength(1);
  });

  it("writes the threshold over a bar that is higher", () => {
    render(chart({ data: reasons.slice(0, 1) }));
    const [bar, pill] = [slots("bar")[0] as Node, slots("threshold")[0] as Node];
    expect(bar.compareDocumentPosition(pill)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("runs down when horizontal, with the shares above", () => {
    render(chart({ orientation: "horizontal", labels: "values" }));
    expect(slots("dot").map((dot) => Number.parseFloat(dot.style.left))).toEqual([
      50, 70, 85, 95, 100,
    ]);
    expect(slots("upper-tick").at(-1)).toHaveTextContent("100%");
    expect(slots("bar-label").map((label) => label.textContent)).toContain("15");
  });

  it("drops the line and its limit when they are switched off", async () => {
    render(chart({ legend: "toggle" }));
    await userEvent.click(screen.getByRole("button", { name: "Running share" }));
    expect(slots("dot")).toHaveLength(0);
    expect(slots("threshold")).toHaveLength(0);
    expect(slots("bar")).toHaveLength(5);
  });

  it("hands out the name of the picked cause", () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    fireEvent.change(slider(), { target: { value: "2" } });
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith("Colour");
  });
});

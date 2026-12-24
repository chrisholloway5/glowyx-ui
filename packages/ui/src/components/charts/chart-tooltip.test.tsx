import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";
import { ChartTooltip, ChartTooltipDelta, useChartTooltip } from "./chart-tooltip.js";

const rows = [
  { month: "Jan", now: 40, before: 0 },
  { month: "Feb", now: 30, before: 20 },
];
type Row = (typeof rows)[number];
const chart = (props: Partial<ChartFrameProps<Row>> = {}) => (
  <ChartFrame
    data={rows}
    index="month"
    series={[
      { key: "before", label: "Before" },
      { key: "now", label: "Now" },
    ]}
    label="Shop"
    locale="en-US"
    animate="none"
    {...props}
  >
    <ChartPlot />
  </ChartFrame>
);
const card = () => document.querySelector<HTMLElement>('[data-slot="chart-tooltip"]');
const labels = () =>
  Array.from(document.querySelectorAll('[data-slot="chart-tooltip-label"]'), (e) => e.textContent);
/** A slider that is there already says nothing, so it comes from the row beside. */
const to = (row: number) => {
  for (const next of [row === 0 ? 1 : 0, row]) {
    fireEvent.change(screen.getByRole("slider"), { target: { value: String(next) } });
  }
};
const view = () => document.querySelector('[data-slot="chart-frame-view"]') as HTMLElement;

afterEach(() => vi.restoreAllMocks());

function Own() {
  const tooltip = useChartTooltip();
  return <b>{tooltip?.rows.map(({ key, text }) => `${key}=${text}`).join(";")}</b>;
}

describe("ChartTooltip", () => {
  it("lists the series in their order, by value, or from the top of a stack", () => {
    const { rerender } = render(chart());
    to(1);
    expect(labels()).toEqual(["Before", "Now"]);
    expect(card()).toHaveAttribute("aria-hidden", "true");
    rerender(chart({ tooltip: { sort: "value", total: true } }));
    expect(labels()).toEqual(["Now", "Before", "Total"]);
    rerender(chart({ tooltip: false }));
    expect(card()).toBeNull();
  });

  it("writes the change against a series, and none from 0", () => {
    render(chart({ tooltip: { compare: "before" } }));
    to(1);
    expect(card()).toHaveTextContent("50%");
    to(0);
    expect(card()).not.toHaveTextContent("%");
  });

  it("shows the eight largest of twelve, and counts the others", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ key: `s${i}`, label: `S${i}` }));
    const row = { week: "1", ...Object.fromEntries(many.map(({ key }, i) => [key, i])) } as {
      week: string;
      [key: string]: string | number;
    };
    render(
      <ChartFrame data={[row]} index="week" series={many as never} label="Shop" locale="en-US">
        <ChartPlot />
      </ChartFrame>,
    );
    to(0);
    fireEvent.focus(screen.getByRole("slider"));
    expect(labels()).toEqual(["S4", "S5", "S6", "S7", "S8", "S9", "S10", "S11"]);
    expect(card()).toHaveTextContent("4 more");
  });

  it("hands its rows to content of your own", () => {
    render(chart({ tooltip: { content: <Own /> } }));
    to(1);
    expect(card()).toHaveTextContent("Febbefore=20;now=30");
  });

  it("keeps a pinned row while the pointer leaves, and lets go with Escape", () => {
    render(chart({ tooltip: { pinnable: true } }));
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 400, 200),
    );
    const at = { clientX: 390, clientY: 20, pointerType: "mouse" };
    fireEvent.pointerMove(view(), at);
    fireEvent.pointerDown(view(), at);
    fireEvent.click(view(), at);
    expect(screen.getByRole("group", { name: "Feb" })).toBe(card());
    fireEvent.pointerMove(view(), { ...at, clientX: 5 });
    fireEvent.pointerLeave(view(), at);
    expect(card()).toHaveTextContent("Feb");
    fireEvent.keyDown(screen.getByRole("slider"), { key: "Escape" });
    expect(card()).toBeNull();
  });

  it("stands anywhere with a place of its own", () => {
    render(
      <ChartTooltip
        x={20}
        y={80}
        title="Chile"
        note="Estimate"
        rows={[{ label: "GDP", value: "3" }]}
      />,
    );
    expect(card()).toHaveTextContent("ChileGDP3Estimate");
  });
});

describe("ChartTooltipDelta", () => {
  it("measures against the size of a negative base", () => {
    const { container, rerender } = render(<ChartTooltipDelta value={-5} base={-10} />);
    expect(container).toHaveTextContent("50%");
    rerender(<ChartTooltipDelta value={null} base={10} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("has at most four rows in a narrow plot, and counts the others there", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ key: `s${i}`, label: `S${i}` }));
    render(
      <ChartFrame
        data={[Object.fromEntries([["month", "Jan"], ...many.map(({ key }, i) => [key, i])])]}
        index={"month" as never}
        series={many as never}
        label="Shop"
        locale="en-US"
      >
        <ChartPlot />
      </ChartFrame>,
    );
    fireEvent.focus(screen.getByRole("slider"));
    const rows = [...document.querySelectorAll('[data-slot="chart-tooltip-row"]')];
    expect(rows).toHaveLength(8);
    // The largest stay.
    const wide = rows.filter((row) => row.classList.contains("@max-xs:hidden"));
    expect(wide.map((row) => row.textContent)).toEqual(["S22", "S33", "S44", "S55"]);
    const more = (name: string) => document.querySelector(`[data-slot="chart-tooltip-${name}"]`);
    expect(more("more")).toHaveTextContent("2 more");
    expect(more("more-narrow")).toHaveTextContent("6 more");
  });
});

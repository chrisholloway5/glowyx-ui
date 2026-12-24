import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useChartFrame } from "../../hooks/chart-context.js";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";
import {
  ChartGroup,
  type ChartGroupProps,
  type UseChartGroupReturn,
  useChartGroup,
} from "./chart-group.js";

const hours = Array.from({ length: 49 }, (_, i) => ({
  at: new Date(Date.UTC(2026, 11, 1, i)).toISOString(),
  load: 10 + i,
}));
const days = ["2026-12-01", "2026-12-02", "2026-12-03"].map((at, i) => ({ at, load: 1000 * i }));
const months = ["Jan", "Feb", "Mar", "Apr", "May"].map((at, i) => ({ at, load: 40 + i, cost: 3 }));
type Row = { at: string; load: number };

const drawn = vi.fn();
function Marks() {
  drawn();
  const { ticks } = useChartFrame("Marks");
  return <i data-testid="top" data-value={ticks.at(-1)?.value} />;
}
function Chart(props: Partial<ChartFrameProps<Row>> & { label: string }) {
  return (
    <ChartFrame
      data={months}
      index="at"
      series={[{ key: "load", label: "Load" }]}
      locale="en-US"
      animate="none"
      {...props}
    >
      <ChartPlot>
        <Marks />
      </ChartPlot>
    </ChartFrame>
  );
}
function Legend() {
  const { hiddenSeries, setHiddenSeries } = useChartGroup();
  return (
    <button type="button" onClick={() => setHiddenSeries(["load"])}>
      {hiddenSeries.join() || "all"}
    </button>
  );
}
function List({ shared }: { shared: { current?: UseChartGroupReturn } }) {
  shared.current = useChartGroup();
  return <b data-testid="list">{shared.current.index ?? "none"}</b>;
}
const group = (props: ChartGroupProps = {}) => (
  <ChartGroup {...props}>
    <Chart label="A" />
    <Chart label="B" />
  </ChartGroup>
);
const slider = (name: string) => screen.getByRole("slider", { name });
const go = (name: string, row: number) =>
  fireEvent.change(slider(name), { target: { value: String(row) } });
const inside = (name: string, slot: string) =>
  screen.getByRole("figure", { name }).querySelector<HTMLElement>(`[data-slot="${slot}"]`);
const guide = (name: string) => inside(name, "chart-frame-guide");
const tooltip = (name: string) => inside(name, "chart-tooltip");
const gutter = (name: string) =>
  inside(name, "chart-frame-stage-grid")?.style.getPropertyValue("--chart-gutter");

afterEach(() => vi.restoreAllMocks());

describe("ChartGroup", () => {
  it("shows the row of one chart in the others, with one tooltip", () => {
    render(group());
    go("A", 1);
    expect(guide("B")?.style.left).toBe("25%");
    expect(tooltip("A")).not.toBeNull();
    expect(tooltip("B")).toBeNull();
    fireEvent.keyDown(slider("A"), { key: "Escape" });
    expect(guide("B")).toBeNull();
  });

  it("shows a tooltip in each chart when asked", () => {
    render(group({ tooltip: "each" }));
    go("A", 1);
    expect(tooltip("B")).toHaveTextContent("Feb");
  });

  it("lets days and hours meet at the same moment, and nowhere else", () => {
    render(
      <ChartGroup>
        <Chart label="Hours" data={hours} indexScale="time" />
        <Chart label="Days" data={days} indexScale="time" />
      </ChartGroup>,
    );
    go("Hours", 24);
    expect(guide("Days")?.style.left).toBe("50%");
    go("Hours", 25);
    expect(guide("Days")).toBeNull();
    fireEvent.keyDown(slider("Hours"), { key: "Escape" });
    go("Days", 1);
    expect(guide("Hours")?.style.left).toBe("50%");
  });

  it("draws no marks again while the cursor moves", () => {
    render(group());
    drawn.mockClear();
    go("A", 1);
    go("A", 2);
    expect(guide("B")?.style.left).toBe("50%");
    expect(drawn).not.toHaveBeenCalled();
  });

  it("forgets a chart that goes, and falls back to the one that still has the focus", () => {
    const both = (b: boolean) => (
      <ChartGroup>
        <Chart label="A" />
        {b ? <Chart label="B" /> : null}
        <Chart label="C" />
      </ChartGroup>
    );
    const { rerender } = render(both(true));
    go("A", 1);
    go("B", 3);
    expect(guide("C")?.style.left).toBe("75%");
    rerender(both(false));
    expect(guide("C")?.style.left).toBe("25%");
    fireEvent.keyDown(slider("A"), { key: "Escape" });
    expect(guide("C")).toBeNull();
  });

  it("remembers no row from before the cursor was shared again", () => {
    const { rerender } = render(group());
    go("A", 1);
    rerender(group({ sync: [] }));
    expect(guide("B")).toBeNull();
    fireEvent.keyDown(slider("A"), { key: "Escape" });
    rerender(group());
    expect(guide("B")).toBeNull();
  });

  it("gives all charts the widest gutter, and gives it back", () => {
    const wide = [{ at: "Jan", load: 9_000_000 }];
    const both = (align: boolean, wideOne = true) => (
      <ChartGroup align={align}>
        <Chart label="A" />
        {wideOne ? <Chart label="B" data={wide} axisFormat={{ notation: "standard" }} /> : null}
      </ChartGroup>
    );
    const { rerender } = render(both(false));
    const own = gutter("A");
    expect(gutter("B")).not.toBe(own);
    rerender(both(true));
    expect(gutter("A")).toBe(gutter("B"));
    rerender(both(true, false));
    expect(gutter("A")).toBe(own);
  });

  it("gives all one value axis with scale", () => {
    const big = months.map((row) => ({ ...row, load: row.load * 10 }));
    const both = (sync?: ChartGroupProps["sync"]) => (
      <ChartGroup sync={sync}>
        <Chart label="A" />
        <Chart label="B" data={big} />
      </ChartGroup>
    );
    const { rerender } = render(both());
    const tops = () => screen.getAllByTestId("top").map((mark) => mark.dataset.value);
    expect(new Set(tops()).size).toBe(2);
    rerender(both(["scale"]));
    expect(new Set(tops()).size).toBe(1);
    go("A", 1);
    expect(guide("B")).toBeNull();
  });

  it("shares the range, held by the group or by the page", () => {
    const { rerender } = render(group({ defaultRange: [0, 2] }));
    expect(slider("A")).toHaveAttribute("max", "2");
    expect(slider("B")).toHaveAttribute("max", "2");
    rerender(group({ range: null }));
    expect(slider("B")).toHaveAttribute("max", "4");
    rerender(group({ range: [0, 2], sync: ["cursor"] }));
    expect(slider("B")).toHaveAttribute("max", "4");
  });

  it("lets a legend beside the charts switch a series off in all", () => {
    const change = vi.fn();
    render(
      <ChartGroup onHiddenSeriesChange={change}>
        <Legend />
        <Chart label="A" />
        <Chart label="B" />
      </ChartGroup>,
    );
    fireEvent.click(screen.getByRole("button", { name: "all" }));
    expect(change).toHaveBeenCalledWith(["load"]);
    expect(screen.getByRole("button", { name: "load" })).toBeInTheDocument();
    expect(screen.getAllByText("Every series is switched off", { exact: false })).toHaveLength(2);
  });

  it("tells a list the row, and lets it put the charts on one", () => {
    const shared: { current?: UseChartGroupReturn } = {};
    const both = (list: boolean) => (
      <ChartGroup>
        {list ? <List shared={shared} /> : null}
        <Chart label="A" />
      </ChartGroup>
    );
    const { rerender } = render(both(true));
    go("A", 1);
    expect(screen.getByTestId("list")).toHaveTextContent("Feb");
    fireEvent.keyDown(slider("A"), { key: "Escape" });
    act(() => shared.current?.setIndex("Apr"));
    expect(guide("A")?.style.left).toBe("75%");
    expect(tooltip("A")).toBeNull();
    rerender(both(false));
    expect(guide("A")).toBeNull();
  });

  it("leaves out a chart with group={false}, and the charts of a group inside it", () => {
    render(
      <ChartGroup defaultRange={[0, 2]}>
        <Chart label="A" />
        <Chart label="Alone" group={false} />
        <ChartGroup>
          <Chart label="Inner" />
        </ChartGroup>
      </ChartGroup>,
    );
    go("A", 1);
    for (const name of ["Alone", "Inner"]) {
      expect(guide(name)).toBeNull();
      expect(slider(name)).toHaveAttribute("max", "4");
    }
  });

  it("is a named group with a label, and else a plain div", () => {
    const { rerender } = render(group({ className: "grid" }));
    expect(screen.queryByRole("group")).toBeNull();
    rerender(group({ label: "Servers" }));
    expect(screen.getByRole("group", { name: "Servers" })).toBeInTheDocument();
  });

  it("says where useChartGroup belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<List shared={{}} />)).toThrow("inside a ChartGroup");
  });
});

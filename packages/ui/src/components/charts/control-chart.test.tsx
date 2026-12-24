import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ControlChart, type ControlChartProps } from "./control-chart.js";

const rowsOf = (values: readonly (number | null)[], counts: readonly number[] = []) =>
  values.map((value, i) => ({ batch: `B${i + 1}`, value, count: counts[i] ?? 1 }));
type Row = ReturnType<typeof rowsOf>[number];
/** Neighbours differ by 2, so the limits are 5.32 above and below the centre of 11. */
const calm = Array.from({ length: 12 }, (_, i) => (i % 2 ? 12 : 10));

const chart = (props: Partial<ControlChartProps<Row>> = {}) => (
  <ControlChart
    data={rowsOf(calm)}
    index="batch"
    valueKey="value"
    label="Weights"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="control-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Weights" });
const signals = () => slots("signal").map((mark) => mark.dataset.signal);
const cells = (row: number) =>
  within(screen.getAllByRole("row")[row] as HTMLElement)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);

describe("ControlChart", () => {
  it("works its limits out from neighbouring values", () => {
    render(chart());
    expect(cells(1)).toEqual(["10", "5.7", "11", "16.3", ""]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "12 values. Centre 11, limits 5.7 and 16.3. None is out of the ordinary.",
    );
    expect(signals()).toEqual([]);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("marks a value beyond a limit, and names its rule everywhere", () => {
    render(chart({ data: rowsOf([...calm, 30]), baselineRows: 12 }));
    expect(signals()).toEqual(["outside"]);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "B13: Value 30, Above the upper limit of 16.3",
    );
    expect(cells(13).at(-1)).toBe("Above the upper limit of 16.3");
    expect(screen.getByRole("listitem")).toHaveTextContent(
      "B13: 30, Above the upper limit of 16.3",
    );
  });

  it("marks eight in a row on one side of the centre, and not seven", () => {
    const limits = { center: 10, low: 0, high: 20 };
    const { rerender } = render(
      chart({ data: rowsOf([9, 11, 12, 11, 12, 11, 12, 11, 9]), limits }),
    );
    expect(signals()).toEqual([]);
    rerender(chart({ data: rowsOf([9, 11, 12, 11, 12, 11, 12, 11, 12, 9]), limits }));
    expect(signals()).toEqual(Array(8).fill("run"));
  });

  it("looks for a trend when asked, and for nothing without signals", () => {
    const data = rowsOf([1, 2, 3, 4, 5, 6]);
    const limits = { center: 3.5, low: 0, high: 5.5 };
    const { rerender } = render(chart({ data, limits, signals: ["trend"] }));
    expect(signals()).toEqual(Array(6).fill("trend"));
    rerender(chart({ data, limits, signals: ["outside", "trend"] }));
    // A value can have several: the first is drawn, and all are told.
    expect(signals().at(-1)).toBe("outside");
    expect(slider().getAttribute("aria-valuetext")).toContain(
      "Above the upper limit of 5.5, Six or more in a row that rise or fall",
    );
    rerender(chart({ data, limits, signals: [] }));
    expect(signals()).toEqual([]);
  });

  it("draws no limits from nine values, and says why", () => {
    render(chart({ data: rowsOf(calm.slice(0, 9)) }));
    expect(slots("few")[0]).toHaveTextContent("Limits need ten values. 9 so far.");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/Limits need ten values/);
    expect(cells(1)).toEqual(["10", "No data", "No data", "No data", ""]);
  });

  it("counts only the values that limits can come from", () => {
    const { rerender } = render(chart({ baselineRows: 5 }));
    expect(slots("few")[0]).toHaveTextContent("Limits need ten values. 5 so far.");
    const data = rowsOf(
      calm,
      calm.map((_, i) => (i < 4 ? 0 : 20)),
    );
    rerender(chart({ data, kind: "mean", countKey: "count" }));
    expect(slots("few")[0]).toHaveTextContent("Limits need ten values. 8 so far.");
  });

  it("draws given limits from edge to edge beside a single value", () => {
    render(chart({ data: rowsOf([10]), limits: { center: 10, low: 5, high: 15 } }));
    const lines = slots("path").map((path) => path.getAttribute("d"));
    expect(lines).toHaveLength(3);
    for (const line of lines) expect(line).toMatch(/^M0 .*L100 [\d.]+$/);
  });

  it("calls the rows of a time axis by the same name everywhere", () => {
    const data = [...calm, 30].map((value, i) => ({
      batch: `2026-03-${String(i + 1).padStart(2, "0")}`,
      value,
      count: 1,
    }));
    render(chart({ data, indexScale: "time", baselineRows: 12 }));
    const [name = ""] = (slider().getAttribute("aria-valuetext") ?? "").split(": ");
    expect(name).toBe("Mar 13, 2026");
    expect(screen.getByRole("listitem")).toHaveTextContent(`${name}: 30`);
    expect(screen.getByRole("rowheader", { name })).toBeInTheDocument();
  });

  it("keeps the digits of a short format", () => {
    const data = rowsOf(calm.map((value) => value * 123));
    render(chart({ data, format: { notation: "compact" } }));
    expect(cells(1).slice(0, 4)).toEqual(["1.2K", "699", "1.4K", "2K"]);
  });

  it("gives a phase limits of its own", () => {
    const data = rowsOf([...calm, ...calm.map((value) => value + 100)]);
    render(
      chart({
        data,
        phases: [
          { from: "B13", label: "After the repair" },
          { from: "Nowhere", label: "Never" },
        ],
      }),
    );
    expect(cells(12).slice(1, 4)).toEqual(["5.7", "11", "16.3"]);
    expect(cells(13).slice(1, 4)).toEqual(["105.7", "111", "116.3"]);
    expect(signals()).toEqual([]);
    expect(slots("phase-label").map((label) => label.textContent)).toEqual(["After the repair"]);
    // It begins halfway between the last row before it and its first.
    expect(slots("phase")[0]).toHaveStyle({ left: "50%" });
  });

  it("names the phase that has too few values", () => {
    render(
      chart({
        data: rowsOf([...calm, 50, 51]),
        phases: [{ from: "B13", label: "New oven" }],
      }),
    );
    expect(slots("few")).toHaveLength(1);
    expect(slots("few")[0]).toHaveTextContent("New oven: 2 so far.");
    expect(signals()).toEqual([]);
  });

  it("keeps the limits of shares between 0 and 100%, each by its own count", () => {
    const counts = calm.map((_, i) => (i === 3 ? 5 : 400));
    render(
      chart({
        data: rowsOf(
          calm.map((value) => value / 1000),
          counts,
        ),
        kind: "share",
        countKey: "count",
      }),
    );
    expect(cells(1)[1]).toBe("0%");
    expect(cells(1)[3]).not.toBe(cells(4)[3]);
    fireEvent.change(slider(), { target: { value: "3" } });
    // With limits that differ from row to row the slider tells them.
    expect(slider().getAttribute("aria-valuetext")).toMatch(
      /^B4: Value 1\.2%, Upper limit [\d.]+%, Lower limit 0%$/,
    );
  });

  it("leaves a missing value out", () => {
    render(chart({ data: rowsOf([...calm, null]) }));
    expect(slider()).toHaveAttribute("aria-valuetext", "B13: Value No data");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/^12 values/);
  });

  it("takes other words", () => {
    render(
      chart({
        data: rowsOf([...calm, 30]),
        baselineRows: 12,
        valueLabel: "Gewicht",
        limitLabels: { high: "Obergrenze" },
        signalLabel: "Auffällig",
        signalText: (finding, limit) => `${finding} ${limit}`,
        stateText: ({ count, signals }) => `${count} Werte, ${signals} auffällig.`,
      }),
    );
    expect(slider()).toHaveAttribute("aria-valuetext", "B13: Gewicht 30, above 16.3");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("13 Werte, 1 auffällig.");
    const heads = screen.getAllByRole("columnheader").map((head) => head.textContent);
    expect(heads).toEqual(["batch", "Gewicht", "Lower limit", "Centre", "Obergrenze", "Auffällig"]);
  });

  it("says so when there is nothing to draw", () => {
    render(chart({ data: [] }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(slots("few")).toHaveLength(0);
  });

  it("renders on a server", () => {
    expect(renderToString(chart({ zones: true }))).toContain("control-chart-plot");
  });
});

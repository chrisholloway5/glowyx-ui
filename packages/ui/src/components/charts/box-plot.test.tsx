import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BoxPlot, type BoxPlotOwnProps, type BoxPlotStats } from "./box-plot.js";

type Row = { region: string; days: number | null; period?: string };
const rowsOf = (region: string, values: readonly (number | null)[], period?: string): Row[] =>
  values.map((days) => ({ region, days, ...(period ? { period } : {}) }));

// By hand: q1 3, median 5, q3 7, so the limits are -3 and 13, and the last value within is 9.
const north = [1, 2, 3, 4, 5, 6, 7, 9, 20];
const south = [10, 11, 12, 13, 14];

const chart = (props: Partial<BoxPlotOwnProps<Row>> & { data?: readonly Row[] } = {}) => (
  <BoxPlot<Row>
    {...({
      data: [...rowsOf("North", north), ...rowsOf("South", south)],
      index: "region",
      valueKey: "days",
      label: "Delivery days",
      locale: "en-US",
      animate: "none",
      ...props,
    } as BoxPlotOwnProps<Row>)}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="box-plot-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Delivery days" });
const goTo = (place: number) => fireEvent.change(slider(), { target: { value: String(place) } });
const heights = (element: Element | undefined) =>
  [...(element?.getAttribute("d") ?? "").matchAll(/[ML][-\d.]+ ([-\d.]+)/g)].map((found) =>
    Number(found[1]),
  );

describe("BoxPlot", () => {
  it("says the numbers of a box as worked out by hand, with whiskers at measured values", () => {
    render(chart());
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "North: Median 5, Middle half 3 to 7, Whiskers 1 to 9, Outliers 1, Values 9",
    );
    goTo(1);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "South: Median 12, Middle half 11 to 13, Whiskers 10 to 14, Values 5",
    );
    expect(screen.getByRole("row", { name: "North 5 3 to 7 1 to 9 1 9" })).toBeInTheDocument();
  });

  it("ends the whiskers at the last values with range", () => {
    render(chart({ whiskers: "range" }));
    expect(slider().getAttribute("aria-valuetext")).toContain("Whiskers 1 to 20");
    expect(slots("outlier")).toHaveLength(0);
  });

  it("gathers the rows of a group from anywhere, and leaves missing values out", () => {
    const data = [
      { region: "South", days: 3 },
      ...rowsOf("North", [1, null, 2, 3, 4, 5]),
      ...rowsOf("South", [1, 2, 4, 5]),
    ];
    render(chart({ data }));
    expect(screen.getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual([
      "South",
      "North",
    ]);
    goTo(1);
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^North: Median 3.*Values 5$/);
  });

  it("draws four values as points on their median, and no box", () => {
    render(chart({ data: rowsOf("North", [4, 9, 5, 6]) }));
    expect(slots("box")).toHaveLength(0);
    expect(slots("dot")).toHaveLength(4);
    expect(slots("median")).toHaveLength(1);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "North: Median 5.5, Measured 4, 5, 6, 9, Values 4",
    );
  });

  it("draws equal values as a line", () => {
    render(chart({ data: rowsOf("North", [7, 7, 7, 7, 7, 7]) }));
    const [middle] = heights(slots("median")[0]);
    expect(middle).toBeGreaterThan(0);
    expect(middle).toBeLessThan(100);
    expect(new Set(heights(slots("box")[0]))).toEqual(new Set([middle]));
  });

  it("writes medians far apart without losing the digits of a small box", () => {
    const data = [
      ...rowsOf("North", [0.0011, 0.0012, 0.0013, 0.0014, 0.0015]),
      ...rowsOf("South", south),
    ];
    render(chart({ data }));
    expect(slider().getAttribute("aria-valuetext")).toContain("Middle half 0.0012 to 0.0014");
  });

  it("counts the outliers that it doesn't show, and leaves the axis to the whiskers", () => {
    const { rerender } = render(chart());
    const top = () => Number(slots("tick").at(-1)?.textContent);
    expect(top()).toBeGreaterThanOrEqual(20);
    rerender(chart({ outliers: false }));
    expect(top()).toBeLessThan(20);
    expect(slots("outlier")).toHaveLength(0);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Delivery days: medians from 5 at North to 12 at South. Outliers not shown: 1.",
    );
  });

  it("draws outliers at one place once, and says how many there are", () => {
    render(chart({ data: rowsOf("North", [...north, 20]) }));
    expect(slots("outlier")).toHaveLength(1);
    expect(slider().getAttribute("aria-valuetext")).toContain("Outliers 2");
  });

  it("draws every value beside its box, and at the same places at every visit", () => {
    const { unmount } = render(chart({ points: "all" }));
    const places = () => slots("dot").map((dot) => `${dot.style.left} ${dot.style.top}`);
    const first = places();
    expect(first).toHaveLength(north.length + south.length);
    unmount();
    render(chart({ points: "all" }));
    expect(places()).toEqual(first);
  });

  it("takes numbers that are worked out already, and leaves out those out of order", () => {
    const stats: BoxPlotStats[] = [
      { label: "Bus", low: 4, q1: 8, median: 11, q3: 15, high: 24, outliers: [31], count: 480 },
      { label: "Tram", low: 3, q1: 9, median: 6, q3: 12, high: 18 },
    ];
    render(
      <BoxPlot
        stats={stats}
        label="Delivery days"
        indexLabel="Vehicle"
        locale="en-US"
        animate="none"
      />,
    );
    expect(slots("box")).toHaveLength(1);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Bus: Median 11, Middle half 8 to 15, Whiskers 4 to 24, Outliers 1, Values 480",
    );
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/out of order: Tram\.$/);
    expect(screen.getByRole("columnheader", { name: "Vehicle" })).toBeInTheDocument();
  });

  it("cuts a notch at the quartiles, and leaves the median narrower", () => {
    render(chart({ notch: true }));
    const [low, high] = [
      Math.max(...heights(slots("box")[0])),
      Math.min(...heights(slots("box")[0])),
    ];
    const [one, two] = [heights(slots("box")[0]), heights(slots("whiskers")[0])];
    // The whiskers begin where the box ends, so no corner lies beyond them.
    expect(two).toContain(low);
    expect(two).toContain(high);
    expect(one).toHaveLength(10);
  });

  describe("with split", () => {
    const split = {
      key: "period",
      series: [
        { key: "before", label: "Before" },
        { key: "after", label: "After" },
      ],
    } as const;
    const data = [
      ...rowsOf("North", north, "before"),
      ...rowsOf("North", south, "after"),
      ...rowsOf("South", south, "before"),
      ...rowsOf("South", north, "after"),
    ];

    it("walks from group to group in one series, and up and down between the boxes", () => {
      render(chart({ data, split }));
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^North, Before: Median 5/);
      fireEvent.keyDown(slider(), { key: "ArrowDown" });
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^North, After: Median 12/);
      fireEvent.keyDown(slider(), { key: "ArrowRight" });
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^South, After: Median 5/);
      fireEvent.keyDown(slider(), { key: "ArrowRight" });
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^South, After/);
      fireEvent.keyDown(slider(), { key: "ArrowUp" });
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^South, Before: Median 12/);
    });

    it("reaches a group that has no box of the series one is on", () => {
      const some = [...rowsOf("North", north, "before"), ...rowsOf("South", south, "after")];
      render(chart({ data: some, split }));
      fireEvent.keyDown(slider(), { key: "ArrowRight" });
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^South, After/);
      fireEvent.keyDown(slider(), { key: "ArrowLeft" });
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^North, Before/);
    });

    it("centres the box that is left when the other is switched off", async () => {
      render(chart({ data, split, legend: "toggle" }));
      const left = () => slots("group").map((group) => group.style.left);
      expect(left()[0]).toContain("-0.5 *");
      await userEvent.click(screen.getByRole("button", { name: "Before" }));
      expect(left()).toHaveLength(2);
      expect(left()[0]).toContain("0 *");
      expect(slider().getAttribute("aria-valuetext")).toMatch(/^North, After/);
    });

    it("hands out the group and the series of the picked box", () => {
      const onValueChange = vi.fn();
      render(chart({ data, split, onValueChange }));
      goTo(3);
      fireEvent.keyDown(slider(), { key: "Enter" });
      expect(onValueChange).toHaveBeenCalledWith("South/after");
    });
  });

  it("means the nearest group wherever the pointer is", () => {
    const rect = vi
      .spyOn(Element.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(0, 0, 200, 100));
    render(chart());
    fireEvent.pointerMove(slots("view")[0] as HTMLElement, { clientX: 190, clientY: 2 });
    expect(document.querySelector('[data-slot="chart-tooltip-title"]')).toHaveTextContent("South");
    rect.mockRestore();
  });

  it("shows the empty text without values", () => {
    render(chart({ data: rowsOf("North", [null]) }));
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});

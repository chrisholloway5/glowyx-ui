import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DifferenceChart, type DifferenceChartProps } from "./difference-chart.js";

interface Month {
  month: string;
  actual: number | null;
  plan: number | null;
}
const months: Month[] = [
  { month: "Jan", actual: 100, plan: 80 },
  { month: "Feb", actual: 80, plan: 100 },
  { month: "Mar", actual: 84, plan: 90 },
];

const chart = (props: Partial<DifferenceChartProps<Month>> = {}) => (
  <DifferenceChart
    data={months}
    index="month"
    first={{ key: "actual", label: "Actual" }}
    second={{ key: "plan", label: "Plan" }}
    label="Sales"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="difference-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Sales" });

type Corner = [x: number, y: number];
const cornersOf = (clip: string | undefined): Corner[] =>
  Array.from((clip ?? "").matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g), ([, x, y]) => [
    Number(x),
    Number(y),
  ]);
/** Whether a place lies in a polygon: a ray to the right crosses its edge an odd number of times. */
const holds = (corners: Corner[], x: number, y: number) => {
  let inside = false;
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners.at(i - 1) as Corner;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
};
/** What is painted at a place of the plot. */
const paintedAt = (x: number, y: number) =>
  slots("space").flatMap((space) => {
    const [side, stretch] = [space.parentElement, space.parentElement?.parentElement];
    const [, right, , left] = (stretch?.style.clipPath.match(/[\d.]+/g) ?? []).map(Number);
    if (x < (left as number) || x > 100 - (right as number)) return [];
    const both = [side, space].every((el) => holds(cornersOf(el?.style.clipPath), x, y));
    return both ? [space.dataset.side] : [];
  });
/** The heights of a straight line at its rows. */
const line = (key: string) =>
  cornersOf(
    (
      slots("line")
        .find((path) => path.dataset.series === key)
        ?.getAttribute("d") ?? ""
    )
      .replace(/[MLZ]/g, " ")
      .replace(/(-?[\d.]+)/g, "$1%"),
  ).map(([, y]) => y);

describe("DifferenceChart", () => {
  it("changes sides exactly where the lines cross, between two rows", () => {
    render(chart());
    const [actual, plan] = [line("actual"), line("plan")];
    // They cross halfway between January and February.
    const at = (x: number, list: number[]) =>
      (list[0] as number) + ((list[1] as number) - (list[0] as number)) * (x / 50);
    const between = (x: number) => (at(x, actual) + at(x, plan)) / 2;
    expect(paintedAt(23, between(23))).toEqual(["above"]);
    expect(paintedAt(24.5, between(24.5))).toEqual(["above"]);
    expect(paintedAt(25.5, between(25.5))).toEqual(["below"]);
    expect(paintedAt(48, between(48))).toEqual(["below"]);
    // And nothing outside of the two.
    expect(paintedAt(10, 99)).toEqual([]);
  });

  it("keeps its side where the lines only touch", () => {
    const data = [100, 80, 100].map((actual, i) => ({ month: `${i}`, actual, plan: 80 }));
    render(chart({ data }));
    const [actual, plan] = [line("actual"), line("plan")];
    const middle = ((actual[0] as number) + 3 * (plan[0] as number)) / 4;
    expect(paintedAt(10, middle)).toEqual(["above"]);
    expect(paintedAt(90, middle)).toEqual(["above"]);
    for (const x of [48, 50, 52]) expect(paintedAt(x, (plan[0] as number) + 1)).toEqual([]);
  });

  it("has no fill where a value is missing, and lets the other line go on", () => {
    const data = [...months, ...months].map((row, i) => ({
      ...row,
      month: `${i}`,
      plan: i === 2 ? null : row.plan,
    }));
    const { container } = render(chart({ data }));
    expect(container.innerHTML).not.toContain("NaN");
    // January and February, and April to June.
    expect(slots("stretch")).toHaveLength(4);
    expect(line("actual")).toHaveLength(6);
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "2: Actual 84, Plan No data");
  });

  it("says the difference with its sign and its share", () => {
    render(chart());
    expect(slider()).toHaveAttribute("aria-valuetext", "Mar: Actual 84, Plan 90, Below -6 -6.7%");
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "Jan: Actual 100, Plan 80, Above +20 +25%");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      /Actual is above Plan in 1 of 3 rows and below in 2\.$/,
    );
  });

  it("gives no share of zero, and none of less", () => {
    const data = [0, -10].map((plan, i) => ({ month: `${i}`, actual: 5, plan }));
    render(chart({ data }));
    expect(slider()).toHaveAttribute("aria-valuetext", "1: Actual 5, Plan -10, Above +15");
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "0: Actual 5, Plan 0, Above +5");
  });

  it("swaps the tones and not the words when below is better", () => {
    const colours = () =>
      Object.fromEntries(
        slots("space").map((el) => [el.dataset.side, el.style.getPropertyValue("--chart-color")]),
      );
    const { rerender } = render(chart());
    const before = colours();
    expect(before.above).not.toBe(before.below);
    rerender(chart({ goodWhen: "below" }));
    expect(colours()).toEqual({ above: before.below, below: before.above });
    expect(slider().getAttribute("aria-valuetext")).toContain("Below -6");
    rerender(chart({ tone: "series", first: { key: "actual", label: "Actual", color: "red" } }));
    expect(colours().above).toBe("red");
  });

  it("takes one number in place of a second line", () => {
    render(chart({ second: { value: 90, label: "Limit" } }));
    expect(new Set(line("fixed level")).size).toBe(1);
    expect(slider()).toHaveAttribute("aria-valuetext", "Mar: Actual 84, Limit 90, Below -6 -6.7%");
  });

  it("keeps the number apart from a field that is called level", () => {
    const data = [3, 5].map((level, i) => ({ day: `${i}`, level }));
    render(
      <DifferenceChart
        data={data}
        index="day"
        first={{ key: "level", label: "Water" }}
        second={{ value: 4, label: "Flood" }}
        label="Sales"
        animate="none"
      />,
    );
    expect(new Set(slots("line").map((path) => path.dataset.series)).size).toBe(2);
  });

  it("adds up from the first day on where the latest row comes first", () => {
    const data = ["2026-05-03", "2026-05-02", "2026-05-01"].map((month, i) => ({
      month,
      actual: 10 + 10 ** i,
      plan: 10,
    }));
    render(chart({ data, indexScale: "time", total: true }));
    const totalAt = (row: number) => {
      fireEvent.change(slider(), { target: { value: String(row) } });
      return slider()
        .getAttribute("aria-valuetext")
        ?.match(/Total so far (.+)$/)?.[1];
    };
    expect([1, 0].map(totalAt)).toEqual(["+110", "+100"]);
  });

  it("adds the differences up", () => {
    render(chart({ total: true }));
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Mar: Actual 84, Plan 90, Below -6 -6.7%, Total so far -6",
    );
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((head) => head.textContent),
    ).toEqual(["month", "Actual", "Plan", "Difference", "Total so far"]);
    expect(within(table).getByRole("row", { name: /Jan/ })).toHaveTextContent(
      "Jan10080+20 (+25%)+20",
    );
  });

  it("brackets the two lines at the row one is on", () => {
    render(chart());
    expect(slots("bracket")).toHaveLength(0);
    act(() => slider().focus());
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slots("bracket")[0]).toHaveTextContent("-20");
  });

  it("takes the space away with either line", async () => {
    render(chart({ legend: "toggle" }));
    await userEvent.click(screen.getByRole("button", { name: "Plan" }));
    expect(slots("space")).toHaveLength(0);
    expect(slots("line")).toHaveLength(1);
    expect(slider()).toHaveAttribute("aria-valuetext", "Mar: Actual 84");
  });

  it("says that there is no data, also beside a fixed number", () => {
    render(
      chart({
        data: [{ month: "Jan", actual: null, plan: null }],
        second: { value: 9, label: "Limit" },
      }),
    );
    expect(screen.getByRole("figure")).toHaveTextContent("No data");
  });
});

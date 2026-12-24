import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RidgelineChart, type RidgelineChartProps } from "./ridgeline-chart.js";

const rowsOf = (month: string, values: readonly number[]) =>
  values.map((degrees) => ({ month, degrees }));
const upTo = (count: number, start = 1) => Array.from({ length: count }, (_, i) => start + i);
type Row = ReturnType<typeof rowsOf>[number];
const months = [
  ...rowsOf("Jan", upTo(20)),
  ...rowsOf("Feb", upTo(20, 11)),
  ...rowsOf("Mar", upTo(20, 21)),
];

const chart = (props: Partial<RidgelineChartProps<Row>> = {}) => (
  <RidgelineChart
    data={months}
    index="month"
    valueKey="degrees"
    label="Degrees"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="ridgeline-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Degrees" });
const said = () => slider().getAttribute("aria-valuetext") ?? "";
const corners = (path: Element | undefined) =>
  (path?.getAttribute("d") ?? "")
    .split(/[MLZ]/)
    .filter(Boolean)
    .map((pair) => pair.split(" ").map(Number) as [number, number]);
const rise = (s: number) => {
  const levels = corners(slots("line")[s]).map(([, y]) => y);
  return Math.max(...levels) - Math.min(...levels);
};
const height = () => Number.parseFloat(slots("height")[0]?.style.height ?? "");

afterEach(() => vi.restoreAllMocks());

describe("RidgelineChart", () => {
  it("draws from the top down, so that a lower row covers the one behind", () => {
    render(chart());
    expect(slots("fill").map((fill) => fill.dataset.series)).toEqual(["Jan", "Feb", "Mar"]);
    const bases = slots("base").map((base) =>
      Number(/^M0 ([\d.]+)/.exec(base.getAttribute("d") ?? "")?.[1]),
    );
    expect(bases).toEqual([...bases].sort((a, b) => a - b));
    // Mixed with the card, never see-through.
    expect(slots("fill")[0]?.getAttribute("class")).toContain("var(--card)");
    expect(slots("name").map((name) => name.textContent)).toEqual(["Jan", "Feb", "Mar"]);
  });

  it("is as high as its rows need", () => {
    const { rerender } = render(chart());
    expect(height()).toBeCloseTo((2 + 1.6) * 2);
    rerender(chart({ data: upTo(40).flatMap((month) => rowsOf(`M${month}`, upTo(12))) }));
    expect(height()).toBeCloseTo((39 + 1.6) * 2);
    rerender(chart({ rowHeight: "sm", overlap: 1 }));
    expect(height()).toBeCloseTo(3 * 1.25);
  });

  it("smooths all rows by one width, and keeps one scale unless told", () => {
    // The second is as wide again, and so half as high.
    const data = [
      ...rowsOf("Jan", upTo(40)),
      ...rowsOf(
        "Feb",
        upTo(40).map((value) => value * 2),
      ),
    ];
    const { rerender } = render(chart({ data }));
    expect(rise(1) / rise(0)).toBeCloseTo(0.5, 1);
    rerender(chart({ data, scale: "own" }));
    expect(rise(1)).toBeCloseTo(rise(0), 1);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/height scale of its own/);
  });

  it("draws five values one by one on their base line", () => {
    render(chart({ data: [...months, ...rowsOf("Apr", [3, 5, 8, 9, 12])] }));
    expect(slots("line").at(-1)?.getAttribute("d")?.match(/M/g)).toHaveLength(5);
    expect(slots("fill").at(-1)?.getAttribute("d")).toBe("");
  });

  it("walks along a row with the arrows, and from row to row up and down", async () => {
    const user = userEvent.setup();
    render(chart());
    act(() => slider().focus());
    // It begins at the crest of the first row.
    expect(said()).toMatch(/^Jan: \d+ to \d+ \d+%$/);
    const first = said();
    await user.keyboard("{ArrowRight}");
    expect(said()).toMatch(/^Jan/);
    expect(said()).not.toBe(first);
    await user.keyboard("{ArrowDown}");
    expect(said()).toMatch(/^Feb/);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(said()).toMatch(/^Mar/);
    await user.keyboard("{ArrowUp}{Home}");
    expect(said()).toMatch(/^Feb/);
    await user.keyboard("{Control>}{Home}{/Control}");
    expect(said()).toMatch(/^Jan/);
    expect(slots("active-line")).toHaveLength(1);
  });

  it("takes the row whose base line is next below the pointer", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 400, 360),
    );
    // Three rows of 100 px, the first with 160 above its base line.
    render(chart());
    const plot = document.querySelector('[data-slot="ridgeline-chart-view"]') as HTMLElement;
    const at = (clientY: number) => {
      fireEvent.pointerMove(plot, { clientX: 200, clientY, pointerType: "mouse" });
      return document.querySelector<HTMLElement>("[data-slot=ridgeline-chart-name].font-medium")
        ?.textContent;
    };
    expect(at(20)).toBe("Jan");
    expect(at(155)).toBe("Jan");
    expect(at(165)).toBe("Feb");
    expect(at(255)).toBe("Feb");
    expect(at(265)).toBe("Mar");
  });

  it("draws finished curves with their gaps", () => {
    const weeks = [
      { week: 1, a: 4, b: 1 },
      { week: 2, a: null, b: 3 },
      { week: 3, a: 6, b: 2 },
      { week: 4, a: 8, b: 2 },
    ];
    render(
      <RidgelineChart
        data={weeks}
        index="week"
        series={[
          { key: "a", label: "North" },
          { key: "b", label: "South", color: "red" },
        ]}
        label="Degrees"
        locale="en-US"
        animate="none"
      />,
    );
    expect(slots("line")[0]?.getAttribute("d")?.match(/M/g)).toHaveLength(2);
    // The highest value of the first row, where it is widest.
    expect(said()).toBe("North: week 4 8");
    expect(screen.getAllByRole("row")).toHaveLength(5);
  });

  it("draws a value alone between two gaps as an upright line", () => {
    const weeks = [2, null, 6, null, 4].map((a, week) => ({ week, a }));
    render(
      <RidgelineChart
        data={weeks}
        index="week"
        series={[{ key: "a", label: "North" }]}
        label="Degrees"
        locale="en-US"
        animate="none"
      />,
    );
    expect(slots("line")[0]?.getAttribute("d")).toMatch(/^(M[\d.]+ 100V[\d.]+){3}$/);
  });

  it("takes more numbers than a function has room for", () => {
    const weeks = Array.from({ length: 130_000 }, (_, week) => ({ week, a: week % 50 }));
    expect(
      renderToString(
        <RidgelineChart
          data={weeks}
          index="week"
          series={[{ key: "a", label: "North" }]}
          label="Degrees"
          summary={false}
          table={false}
        />,
      ),
    ).toContain("ridgeline-chart-fill");
  });

  it("marks medians, and lists percentiles in its table", () => {
    render(chart({ median: true, indexLabel: "Month" }));
    expect(slots("median")).toHaveLength(3);
    expect(screen.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
      "Month",
      "Values",
      "5th percentile",
      "10th percentile",
      "25th percentile",
      "Median",
      "75th percentile",
      "90th percentile",
      "95th percentile",
    ]);
    const row = screen.getAllByRole("row")[1] as HTMLElement;
    expect(within(row).getAllByRole("cell")[4]).toHaveTextContent("10.5");
  });

  it("colours by the value, with a legend", () => {
    render(chart({ fill: "ramp" }));
    expect(slots("legend")).toHaveLength(1);
    const id = document.querySelector("linearGradient")?.id;
    expect(slots("fill")[0]).toHaveAttribute("fill", `url(#${id})`);
  });

  it("says so when there is nothing to draw", () => {
    render(chart({ data: [], fill: "ramp" }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
  });

  it("renders on a server", () => {
    expect(renderToString(chart())).toContain("ridgeline-chart-fill");
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ChartGroupContext } from "../../hooks/chart-context.js";
import { BarChart, type BarChartProps } from "./bar-chart.js";

const regions = [
  { region: "North", sales: 40, goal: 40, last: 36 },
  { region: "South", sales: 24, goal: 30, last: 48 },
  { region: "East", sales: 32, goal: null, last: 0 },
  { region: "West", sales: null, goal: 20, last: 10 },
];
type Region = (typeof regions)[number];

const chart = (props: Partial<BarChartProps<Region>> = {}) => (
  <BarChart
    data={regions}
    index="region"
    series={[{ key: "sales", label: "Sales" }]}
    label="Sales by region"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="bar-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Sales by region" });
const goTo = (row: number) => {
  fireEvent.change(slider(), { target: { value: String(row) } });
  return slider().getAttribute("aria-valuetext");
};
const colour = (el: Element | undefined) =>
  (el as HTMLElement).style.getPropertyValue("--chart-color");
const number = (style: string | undefined) => Number.parseFloat(style ?? "");
const texts = (name: string) => slots(name).map((el) => el.textContent);

describe("BarChart with more than plain bars", () => {
  it("draws the plain chart without any of the newer props, given or undefined", () => {
    const plain = (props: Partial<BarChartProps<Region>> = {}) =>
      renderToString(chart({ animate: undefined, ...props }));
    expect(plain()).not.toContain("bar-chart-stage");
    expect(plain({ labels: undefined, highlight: undefined, legend: true })).not.toContain(
      "bar-chart-stage",
    );
    // These four belong to others, and by themselves mustn't reach the figure.
    expect(
      plain({ goalLabel: "Aim", reachedLabel: "ok", compareLabel: "Then", goodWhen: "up" }),
    ).toBe(plain());
    expect(plain({ highlight: null })).toContain("bar-chart-stage");
    expect(plain({ legend: "toggle" })).toContain("bar-chart-stage");
  });

  it("joins a Chart Group around it", () => {
    const store = { subscribe: () => () => {}, get: () => null, set: () => {} };
    render(
      <ChartGroupContext.Provider value={{ store }}>
        {chart({ animate: undefined })}
      </ChartGroupContext.Provider>,
    );
    expect(slots("stage")).toHaveLength(1);
  });

  it("writes the values at the bars, a zero too, and nothing for a missing one", () => {
    render(
      chart({
        labels: "outside",
        data: [...regions, { region: "Sea", sales: 0, goal: 1, last: 1 }],
      }),
    );
    expect(texts("bar-label")).toEqual(["40", "24", "32", "0"]);
  });

  it("writes the values of a horizontal chart unless it has an axis", () => {
    const { rerender } = render(chart({ orientation: "horizontal" }));
    expect(texts("bar-label")).toEqual(["40", "24", "32"]);
    expect(slots("grid-line")).toHaveLength(0);
    expect(slots("value-label")).toHaveLength(0);
    rerender(chart({ orientation: "horizontal", axis: true }));
    expect(slots("bar-label")).toHaveLength(0);
    expect(slots("value-label").length).toBeGreaterThan(1);
  });

  it("fills the plot where no axis is drawn, unless something else needs the room", () => {
    const longest = () => number(slots("bar")[0]?.style.width);
    const { rerender } = render(chart({ orientation: "horizontal" }));
    expect(longest()).toBeGreaterThan(80);
    rerender(
      chart({ orientation: "horizontal", annotations: [{ type: "line", axis: "value", at: 100 }] }),
    );
    expect(longest()).toBeCloseTo(40);
  });

  it("gives 0.1 of 1,000 two pixels, and 0 none", () => {
    const data = [1000, 0.1, 0].map((sales, i) => ({ region: `${i}`, sales, goal: 1, last: 1 }));
    render(chart({ size: "md", data }));
    expect(slots("bar").map((bar) => bar.style.minHeight)).toEqual(["2px", "2px", ""]);
    expect(slots("bar")[2]?.style.height).toBe("0%");
  });

  it("keeps zero on the axis whatever min and max say", () => {
    const { rerender } = render(chart({ min: 20 }));
    const [bar] = slots("bar");
    const height = number(bar?.style.height);
    expect(height).toBe(100);
    rerender(chart({ min: 0 }));
    expect(number(slots("bar")[0]?.style.height)).toBe(height);
    rerender(chart({ max: 80 }));
    expect(number(slots("bar")[0]?.style.height)).toBe(50);
    rerender(chart({ max: -5 }));
    expect(number(slots("bar")[0]?.style.height)).toBe(height);
  });

  it("lets the highlighted bars keep their colour, and greys the others", () => {
    const { rerender } = render(chart({ highlight: "South" }));
    const colours = () =>
      Object.fromEntries(slots("group").map((g) => [number(g.style.left), colour(g.children[0])]));
    const [north, south, east] = Object.entries(colours())
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, value]) => value);
    expect(south).toContain("--chart-1");
    expect(north).toContain("--foreground");
    expect(east).toBe(north);
    for (const none of [null, []]) {
      rerender(chart({ highlight: none }));
      expect(new Set(Object.values(colours()).filter(Boolean))).toEqual(new Set([south]));
    }
  });

  it("doesn't draw itself in again when another bar is highlighted", () => {
    const { rerender } = render(chart({ animate: "enter" }));
    // Paper wants the finished chart, which ends the entrance.
    act(() => {
      window.dispatchEvent(new Event("beforeprint"));
    });
    expect(number(slots("bar")[0]?.style.height)).toBeGreaterThan(0);
    rerender(chart({ animate: "enter", highlight: "South" }));
    const whole = () => slots("bar").every((bar) => number(bar.style.height) > 0);
    expect(whole()).toBe(true);
    // One that matches no row leaves only grey bars, and the others come back after it.
    rerender(chart({ animate: "enter", highlight: "Nowhere" }));
    rerender(chart({ animate: "enter", highlight: null }));
    expect(whole()).toBe(true);
  });

  it("lets the other bars stand back without colours too", () => {
    render(chart({ highlight: "South" }));
    const faded = slots("bar").map(
      (bar) => bar.closest('[class*="forced-colors:[&_[data-slot"]') !== null,
    );
    expect(faded.filter(Boolean)).toHaveLength(2);
  });

  it("tells gains from losses by tone, the other way round where less is better", () => {
    const data = [5, -3].map((sales, i) => ({ region: `${i}`, sales, goal: 1, last: 1 }));
    const { rerender } = render(chart({ data, colorBy: "sign" }));
    expect(slots("bar").map((bar) => bar.dataset.tone)).toEqual(["up", "down"]);
    rerender(chart({ data, colorBy: "sign", goodWhen: "down" }));
    expect(slots("bar").map((bar) => bar.dataset.tone)).toEqual(["down", "up"]);
    rerender(chart({ data, colorBy: "row" }));
    expect(new Set(slots("bar").map(colour)).size).toBe(2);
  });

  it("draws the goal, widens the axis for it, and says when it is reached", () => {
    render(chart({ goalKey: "goal", goalLabel: "Target" }));
    expect(slots("goal")).toHaveLength(3);
    expect(goTo(0)).toBe("North: Sales 40, Target 40 reached");
    expect(goTo(1)).toBe("South: Sales 24, Target 30");
    expect(goTo(2)).toBe("East: Sales 32, Target No data");
    expect(screen.getByRole("columnheader", { name: "Target" })).toBeInTheDocument();
  });

  it("writes a value at its own bar and not at a goal or an earlier value beyond it", () => {
    const ends = (props: Partial<BarChartProps<Region>>) => {
      const { unmount } = render(chart({ orientation: "horizontal", labels: "outside", ...props }));
      const [bar, label] = [slots("bar")[1], slots("bar-label")[1]];
      const found = [number(bar?.style.width), number(label?.style.left)];
      unmount();
      return found;
    };
    for (const props of [{ goalKey: "goal" }, { compareKey: "last" }] as const) {
      const [bar, label] = ends(props);
      expect(label).toBeCloseTo(bar as number);
    }
    // A change belongs to both, and stands beyond the two.
    const [bar, label] = ends({ compareKey: "last", changeLabels: true, labels: "none" });
    expect(label).toBeGreaterThan(bar as number);
  });

  it("counts a goal as reached from below where less is better", () => {
    render(chart({ goalKey: "goal", goodWhen: "down", reachedLabel: "kept" }));
    expect(goTo(1)).toBe("South: Sales 24, Goal 30 kept");
  });

  it("shows an earlier value behind the bar, also a larger one, and the change", () => {
    render(chart({ compareKey: "last", compareLabel: "Last year", changeLabels: true }));
    const [north, south] = slots("earlier");
    // A 0 has no bar.
    expect(slots("earlier")).toHaveLength(3);
    const bars = slots("bar");
    expect(number(north?.style.height)).toBeLessThan(number(bars[0]?.style.height));
    expect(number(south?.style.height)).toBeGreaterThan(number(bars[1]?.style.height));
    // From 0 there is no change in percent.
    expect(texts("bar-label")).toEqual(["+11%", "-50%"]);
    expect(slots("value").map((value) => value.dataset.tone)).toEqual(["up", "down"]);
    expect(goTo(1)).toBe("South: Sales 24 -50%, Last year 48");
    expect(
      screen.getByText("Last year", { selector: '[data-slot="chart-legend-label"]' }),
    ).toBeInTheDocument();
  });

  it("takes the earlier values and the goals away when their name in the legend is pressed", async () => {
    render(chart({ compareKey: "last", goalKey: "goal", legend: "toggle" }));
    await userEvent.click(screen.getByRole("button", { name: "Goal" }));
    expect(slots("goal")).toHaveLength(0);
    expect(slots("earlier")).toHaveLength(3);
    await userEvent.click(screen.getByRole("button", { name: "Before" }));
    expect(slots("earlier")).toHaveLength(0);
    expect(slots("bar")).toHaveLength(3);
  });

  it("ignores goals and earlier values with several series", () => {
    render(
      chart({
        series: [
          { key: "sales", label: "Sales" },
          { key: "last", label: "Last" },
        ],
        goalKey: "goal",
        compareKey: "last",
        track: true,
      }),
    );
    expect(slots("goal")).toHaveLength(0);
    expect(slots("earlier")).toHaveLength(0);
    // One for each bar, whether it has a value or not.
    expect(slots("track-bar")).toHaveLength(8);
    expect(slots("track-bar")[0]?.style.height).toBe("100%");
  });

  it("leaves a hole for a missing month on an axis of time", () => {
    const data = ["2026-01-01", "2026-02-01", "2026-04-01"].map((region) => ({
      region,
      sales: 10,
      goal: 1,
      last: 1,
    }));
    render(chart({ data, indexScale: "time" }));
    const [january, february, april] = slots("group").map((group) => number(group.style.left));
    const month = (february as number) - (january as number);
    expect((april as number) - (february as number)).toBeGreaterThan(month * 1.8);
    expect(goTo(0)).toBe("January 2026: Sales 10");
  });

  it("lets the goals of the other bars stand back with them", () => {
    render(chart({ goalKey: "goal", defaultValue: "South" }));
    expect(slots("goal").map((goal) => goal.classList.contains("opacity-30"))).toEqual([
      true,
      false,
      true,
    ]);
  });

  it("picks a bar by Enter, clears it by Enter, and dims the others", () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    fireEvent.change(slider(), { target: { value: "1" } });
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith("South");
    expect(slider().getAttribute("aria-valuetext")).toMatch(/selected$/);
    expect(slots("selected")).toHaveLength(1);
    const dimmed = slots("group").map((group) => group.classList.contains("opacity-30"));
    expect(dimmed).toEqual([true, false, true, true]);
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("drops the gaps between more than sixty columns", () => {
    const many = (count: number) =>
      Array.from({ length: count }, (_, i) => ({ region: `${i}`, sales: i, goal: 1, last: 1 }));
    const { rerender } = render(chart({ size: "md", data: many(60) }));
    expect(slots("group")[0]?.style.gridAutoColumns).toContain("3rem");
    rerender(chart({ size: "md", data: many(61) }));
    expect(slots("group")[0]?.style.gridAutoColumns).toContain("1fr");
  });

  it("says so when there is no data, and while it loads", () => {
    const { rerender } = render(chart({ data: [], size: "sm" }));
    expect(screen.getByRole("figure")).toHaveTextContent("No data");
    rerender(chart({ data: [], loading: true }));
    expect(screen.getByRole("figure")).toHaveTextContent("Loading");
  });
});

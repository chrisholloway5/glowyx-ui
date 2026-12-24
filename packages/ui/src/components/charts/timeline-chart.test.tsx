import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TimelineChart, type TimelineChartProps } from "./timeline-chart.js";

interface Row {
  machine: string;
  state: string;
  from: string;
  to: string | null;
}
const at = (time: string) => `2026-03-10T${time}`;
const row = (machine: string, state: string, from: string, to: string | null): Row => ({
  machine,
  state,
  from: at(from),
  to: to && at(to),
});
const rows = [
  row("Press", "running", "06:00", "10:00"),
  row("Press", "stopped", "10:00", "10:45"),
  row("Press", "running", "10:45", "16:00"),
  row("Oven", "running", "06:00", "09:00"),
  row("Oven", "stopped", "09:00", "16:00"),
];

const chart = (props: Partial<TimelineChartProps<Row>> = {}) => (
  <TimelineChart
    data={rows}
    laneKey="machine"
    startKey="from"
    endKey="to"
    stateKey="state"
    states={[
      { value: "running", label: "Running", tone: "success" },
      { value: "stopped", label: "Stopped", tone: "error" },
    ]}
    label="Shift"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="timeline-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Shift" });
const said = () => (slider().getAttribute("aria-valuetext") ?? "").replaceAll("\u00a0", " ");
/** Where a span lies in percent: left, right, top and bottom. */
const placeOf = (element: HTMLElement | undefined) => {
  const [left = 0, width = 0, top = 0, height = 0] = (
    ["left", "width", "top", "height"] as const
  ).map((side) => Number.parseFloat((element?.style[side] ?? "").replace("calc(", "")));
  return { left, right: left + width, top, bottom: top + height };
};
/** Goes through the marks in their order until the slider says this. */
const goTo = (words: string) => {
  for (let i = 0; i < 20; i++) {
    fireEvent.change(slider(), { target: { value: String(i) } });
    if (said().includes(words)) return;
  }
  throw new Error(`Nothing says ${words}`);
};

afterEach(() => vi.useRealTimers());

describe("TimelineChart", () => {
  it("lets spans that follow each other touch", () => {
    render(chart());
    const places = slots("span")
      .map(placeOf)
      .filter(({ top }) => top < 40)
      .sort((a, b) => a.left - b.left);
    expect(places).toHaveLength(3);
    expect(places[1]?.left).toBeCloseTo(places[0]?.right ?? 0, 2);
    expect(places[2]?.left).toBeCloseTo(places[1]?.right ?? 0, 2);
    expect([places[0]?.left, places[2]?.right]).toEqual([0, 100]);
  });

  it("puts spans that overlap on rows of their lane, or on one", () => {
    const data = [
      row("Desk", "running", "06:00", "12:00"),
      row("Desk", "running", "10:00", "14:00"),
      row("Desk", "running", "12:00", "16:00"),
    ];
    const { rerender } = render(chart({ data }));
    const tops = new Set(slots("span").map((span) => placeOf(span).top));
    expect(slots("span")).toHaveLength(3);
    expect(tops.size).toBe(2);
    expect(slots("track")).toHaveLength(1);
    rerender(chart({ data, overlap: "merge" }));
    expect(slots("span")).toHaveLength(1);
    // Ten hours, though the three make fourteen.
    expect(said()).toContain("Length 10 hours");
  });

  it("shows a span of a second in a year", () => {
    const data = [
      { machine: "A", state: "running", from: "2025-01-01", to: "2025-12-31" },
      { machine: "B", state: "stopped", from: "2025-06-01T10:00:00", to: "2025-06-01T10:00:01" },
    ];
    render(chart({ data }));
    const short = slots("span").find(({ dataset }) => dataset.series === "stopped");
    expect(short).toHaveClass("min-w-0.5");
    goTo("Stopped");
    expect(said()).toContain("Length 1 second");
  });

  it("ends an open span at now, or where the data ends", () => {
    const data = [row("Press", "running", "06:00", null), row("Oven", "running", "06:00", "10:00")];
    const { rerender } = render(chart({ data }));
    expect(slots("span").map((span) => placeOf(span).right)).toEqual([100, 100]);
    rerender(chart({ data, now: at("14:00") }));
    const right = slots("span").map((span) => placeOf(span).right);
    expect(Math.max(...right)).toBe(100);
    expect(Math.min(...right)).toBe(50);
    expect(slots("now")).toHaveLength(1);
    goTo("Press");
    expect(said()).toMatch(/End Still going, Length 8 hours$/);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/Now: Mar 10, .*2:00\sPM\.$/);
  });

  it("keeps the time on the way from lane to lane", () => {
    render(chart());
    goTo("Press, Stopped");
    expect(said()).toBe(
      "Press, Stopped: Start Mar 10, 2026, 10:00 AM, End Mar 10, 2026, 10:45 AM, Length 45 minutes",
    );
    fireEvent.keyDown(slider(), { key: "ArrowDown" });
    expect(said()).toMatch(/^Oven, Stopped/);
    // Back at 10:22, and not in the middle of the long span below.
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(said()).toMatch(/^Press, Stopped/);
  });

  it("takes rows without an end for moments, and joins those that are close", () => {
    const data = [
      row("Press", "stopped", "06:00", null),
      row("Press", "running", "06:02", null),
      row("Press", "stopped", "14:00", null),
    ];
    render(chart({ data, endKey: undefined }));
    expect(slots("span")).toHaveLength(0);
    expect(slots("moment").map(({ textContent }) => textContent)).toEqual(["2", ""]);
    goTo("2 moments");
    expect(said()).toMatch(
      /^Press, 2 moments: Stopped 1, Running 1, Start .*6:00 AM, End .*6:02 AM$/,
    );
  });

  it("shows events on their lanes, a new one too", () => {
    render(
      chart({
        events: [
          { lane: "Oven", at: at("12:00"), label: "Inspection" },
          { lane: "Yard", at: at("13:00"), label: "Van" },
        ],
      }),
    );
    expect(slots("moment")).toHaveLength(2);
    expect(slots("track")).toHaveLength(3);
    goTo("Yard, Van");
    expect(said()).toMatch(/Time .*1:00 PM$/);
  });

  it("cuts what goes on beyond the range, and marks where", () => {
    render(chart({ range: [at("08:00"), at("12:00")] }));
    for (const span of slots("span")) {
      const { left, right } = placeOf(span);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(100.001);
    }
    // Two begin before it, and two end after it.
    expect(slots("arrow")).toHaveLength(4);
    goTo("Press, Running");
    expect(said()).toContain("6:00 AM");
  });

  it("keeps its lanes and its axis where a stretch has no spans", () => {
    render(chart({ range: [at("17:00"), at("18:00")] }));
    expect(slots("track")).toHaveLength(2);
    expect(slots("span")).toHaveLength(0);
    expect(slots("empty")).toHaveLength(0);
  });

  it("keeps the legend when the only state in sight is switched off", async () => {
    render(chart({ legend: "toggle", range: [at("06:30"), at("08:00")] }));
    await userEvent.click(screen.getByRole("button", { name: /Running/ }));
    expect(slots("span")).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: /Running/ }));
    expect(slots("span")).toHaveLength(2);
  });

  it("orders the lanes by their first start or by their time", () => {
    const data = [
      row("Late", "running", "09:00", "10:00"),
      row("Early", "running", "06:00", "06:30"),
      row("Long", "running", "08:00", "16:00"),
    ];
    const names = () => Array.from(screen.getAllByRole("rowheader"), (cell) => cell.textContent);
    const laneAt = (words: string) => {
      goTo(words);
      return Number(slots("active")[0]?.style.top.match(/[\d.]+/)?.[0]);
    };
    const { rerender } = render(chart({ data, laneOrder: "first" }));
    expect(laneAt("Early")).toBeLessThan(laneAt("Long"));
    expect(laneAt("Long")).toBeLessThan(laneAt("Late"));
    rerender(chart({ data, laneOrder: "longest" }));
    expect(laneAt("Long")).toBeLessThan(laneAt("Late"));
    expect(laneAt("Late")).toBeLessThan(laneAt("Early"));
    // The table keeps to the data.
    expect(names()).toEqual(["Late", "Early", "Long"]);
  });

  it("leaves out a row that ends before it starts, and says so in the table", () => {
    render(chart({ data: [...rows, row("Oven", "running", "18:00", "17:00")] }));
    expect(slots("span")).toHaveLength(5);
    expect(screen.getByRole("table")).toHaveTextContent("Ends before it starts");
  });

  it("hides a state with the legend, and adds one that isn't listed", async () => {
    render(chart({ legend: "toggle", data: [...rows, row("Oven", "cleaning", "16:00", "17:00")] }));
    await userEvent.click(screen.getByRole("button", { name: /cleaning/ }));
    expect(slots("span")).toHaveLength(5);
    await userEvent.click(screen.getByRole("button", { name: /Stopped/ }));
    expect(slots("span").every(({ dataset }) => dataset.series === "running")).toBe(true);
  });

  it("picks a span by its id", async () => {
    const onValueChange = vi.fn();
    render(chart({ idKey: "from", data: rows.slice(0, 3), onValueChange }));
    goTo("Stopped");
    slider().focus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith(at("10:00"));
  });

  it("writes the same on a server whatever the clock says", () => {
    const open = chart({ data: [...rows, row("Oven", "running", "16:00", null)] });
    vi.useFakeTimers({ now: new Date("2026-03-10T12:00Z") });
    const html = renderToString(open);
    vi.setSystemTime(new Date("2031-01-01T00:00Z"));
    expect(renderToString(open)).toBe(html);
    expect(html).toContain("timeline-chart-span");
    expect(html).not.toMatch(/NaN|Infinity/);
  });

  it("has a quiet place without data", () => {
    render(chart({ data: [] }));
    expect(slots("span")).toHaveLength(0);
  });
});

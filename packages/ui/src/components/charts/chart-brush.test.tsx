import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, type Ref, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { ChartRange } from "../../hooks/use-chart-range.js";
import { presetPlaces } from "../../lib/chart-brush-math.js";
import { ChartBrush, type ChartBrushProps, ChartRangePresets } from "./chart-brush.js";
import { ChartFrame, ChartPlot } from "./chart-frame.js";

// 101 rows on a track of 400px at 0: a row every 4px.
const rows = Array.from({ length: 101 }, (_, i) => ({ day: `Day ${i}`, steps: 100 + i }));
type Row = (typeof rows)[number];
const series = [{ key: "steps" as const, label: "Steps" }];
const change = vi.fn<(range: ChartRange) => void>();
const commit = vi.fn<(range: ChartRange) => void>();

const brush = (props: Partial<ChartBrushProps<Row>> & { ref?: Ref<HTMLElement> } = {}) => (
  <ChartBrush<Row>
    data={rows}
    index="day"
    series={series}
    locale="en-US"
    onRangeChange={change}
    onRangeCommitted={commit}
    {...props}
  />
);
const track = () => document.querySelector('[data-slot="chart-brush-track"]') as HTMLElement;
const start = () => screen.getByRole<HTMLInputElement>("slider", { name: "Start" });
const end = () => screen.getByRole<HTMLInputElement>("slider", { name: "End" });
const shown = () => [start().getAttribute("aria-valuetext"), end().getAttribute("aria-valuetext")];
const handle = (which: 0 | 1) => document.querySelector(`[data-end="${which}"]`) as HTMLElement;
const frame = () => act(() => vi.advanceTimersByTime(20));
const at = (clientX: number, more = {}) => ({
  pointerId: 1,
  button: 0,
  buttons: 1,
  clientX,
  ...more,
});
const down = (x: number, on: Element = track()) => fireEvent.pointerDown(on, at(x));
const move = (x: number, more = {}) => {
  fireEvent.pointerMove(track(), at(x, more));
  frame();
};
const up = (x: number) => fireEvent.pointerUp(track(), at(x, { buttons: 0 }));
const key = (slider: HTMLElement, name: string) => fireEvent.keyDown(slider, { key: name });

beforeEach(() => {
  vi.useFakeTimers();
  change.mockClear();
  commit.mockClear();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 48));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function Two() {
  const [range, setRange] = useState<ChartRange>(null);
  return (
    <>
      {["One", "Two"].map((label) => (
        <ChartFrame
          key={label}
          data={rows}
          index="day"
          series={series}
          label={label}
          locale="en-US"
          range={range}
        >
          <ChartPlot />
        </ChartFrame>
      ))}
      {brush({ range, onRangeChange: setRange })}
    </>
  );
}
describe("ChartBrush", () => {
  it("shows two named sliders that say the name of their row", () => {
    render(brush());
    expect(screen.getByRole("group", { name: "Range" })).toBeInTheDocument();
    expect(shown()).toEqual(["Day 0", "Day 100"]);
    expect([start().value, end().value]).toEqual(["0", "100"]);
  });

  it("takes its names from the app and keeps the root's class, ref and label", () => {
    const ref = createRef<HTMLElement>();
    render(
      brush({ ref, className: "opacity-50", label: "Weeks", fromLabel: "Von", toLabel: "Bis" }),
    );
    const root = screen.getByRole("group", { name: "Weeks" });
    expect(ref.current).toBe(root);
    expect(root).toHaveClass("opacity-50");
    expect(screen.getByRole("slider", { name: "Von" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Bis" })).toBeInTheDocument();
  });

  it("moves an end by arrows, Page keys, Home and End, and says each once", () => {
    render(brush());
    key(start(), "ArrowRight");
    key(start(), "ArrowUp");
    expect(shown()[0]).toBe("Day 2");
    key(start(), "ArrowLeft");
    key(start(), "ArrowDown");
    expect(shown()[0]).toBe("Day 0");
    key(start(), "PageUp");
    expect(shown()[0]).toBe("Day 10");
    key(end(), "PageDown");
    expect(shown()[1]).toBe("Day 90");
    key(end(), "End");
    expect(shown()[1]).toBe("Day 100");
    key(start(), "Home");
    expect(change).toHaveBeenLastCalledWith(null);
    expect(commit).toHaveBeenCalledTimes(8);
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Showing Day 0 to Day 100, 101 of 101");
  });

  it("commits once after each key, and not for a key that moves nothing", () => {
    render(brush());
    key(start(), "ArrowRight");
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenLastCalledWith([1, 100]);
    key(end(), "End");
    key(start(), "a");
    fireEvent.keyDown(start(), { key: "ArrowRight", ctrlKey: true });
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("never lets the ends cross, and moves only the end that was asked", () => {
    render(brush({ defaultRange: [40, 60] }));
    key(start(), "End");
    expect(shown()).toEqual(["Day 58", "Day 60"]);
    key(end(), "Home");
    expect(shown()).toEqual(["Day 58", "Day 60"]);
    key(start(), "Home");
    expect(shown()).toEqual(["Day 0", "Day 60"]);
    key(end(), "Home");
    expect(shown()).toEqual(["Day 0", "Day 2"]);
  });

  it("takes a change from a screen reader, which sets the value", () => {
    render(brush());
    fireEvent.change(start(), { target: { value: "30" } });
    expect(shown()).toEqual(["Day 30", "Day 100"]);
    expect(commit).toHaveBeenCalledWith([30, 100]);
  });

  it("does nothing for the first 3 px of a press", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(200);
    move(203);
    up(203);
    expect(change).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
    down(200);
    move(204);
    up(204);
    expect(change).toHaveBeenLastCalledWith([26, 76]);
  });

  it("moves both ends with the body and stops at the edge", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(200);
    move(240);
    expect(shown()).toEqual(["Day 35", "Day 85"]);
    move(400);
    expect(shown()).toEqual(["Day 50", "Day 100"]);
    move(0);
    up(0);
    expect(shown()).toEqual(["Day 0", "Day 50"]);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("moves an end by its handle, without a jump at the press", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(108, handle(0));
    expect(document.activeElement).toBe(start());
    move(148);
    up(148);
    expect(shown()).toEqual(["Day 35", "Day 75"]);
    down(300, handle(1));
    move(100);
    up(100);
    expect(shown()).toEqual(["Day 35", "Day 37"]);
  });

  it("moves a narrow window by the room between its ends, though that is wider", () => {
    render(brush({ defaultRange: [49, 51] }));
    const body = document.querySelector('[data-slot="chart-brush-body"]') as HTMLElement;
    // 3 px beside the window, which is 8 px wide: it neither jumps there nor draws a new one.
    down(207, body);
    move(247);
    up(247);
    expect(shown()).toEqual(["Day 59", "Day 61"]);
    // With everything in view a drag there draws, so there is nothing to take hold of.
    key(start(), "Home");
    key(end(), "End");
    expect(document.querySelector('[data-slot="chart-brush-body"]')).toBeNull();
  });

  it("centres the window on a press beside it, and draws a new one by a drag there", () => {
    render(brush({ defaultRange: [20, 40] }));
    down(320);
    up(320);
    expect(shown()).toEqual(["Day 70", "Day 90"]);
    down(40);
    move(120);
    up(120);
    expect(shown()).toEqual(["Day 10", "Day 30"]);
  });

  it("draws a new window over a full overview, either way, and a press alone does nothing", () => {
    render(brush());
    down(200);
    up(200);
    expect(change).not.toHaveBeenCalled();
    down(240);
    move(120);
    up(120);
    expect(shown()).toEqual(["Day 30", "Day 60"]);
  });

  it("asks once a frame while dragging", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(200);
    for (const x of [210, 220, 230, 240]) fireEvent.pointerMove(track(), at(x));
    expect(change).not.toHaveBeenCalled();
    frame();
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenLastCalledWith([35, 85]);
  });

  it("gives a drag up with Escape, and lets go when the button is up unseen", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(200);
    move(240);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(shown()).toEqual(["Day 25", "Day 75"]);
    move(260);
    expect(shown()).toEqual(["Day 25", "Day 75"]);
    expect(commit).not.toHaveBeenCalled();
    down(200);
    move(240);
    fireEvent.pointerMove(track(), at(300, { buttons: 0 }));
    expect(commit).toHaveBeenCalledTimes(1);
    move(100);
    expect(shown()).toEqual(["Day 35", "Day 85"]);
  });

  it("keeps the last step when the browser takes the finger", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(200);
    fireEvent.pointerMove(track(), at(240));
    fireEvent.pointerCancel(track(), at(240));
    frame();
    expect(change).not.toHaveBeenCalled();
    down(200);
    move(220);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("leaves other buttons and other pointers alone", () => {
    render(brush({ defaultRange: [25, 75] }));
    fireEvent.pointerDown(track(), at(200, { button: 2 }));
    move(300);
    down(200);
    move(300, { pointerId: 2 });
    fireEvent.pointerUp(track(), at(300, { pointerId: 2 }));
    expect(change).not.toHaveBeenCalled();
  });

  it("lays the window over the rows it shows, and leaves bars room at both ends", () => {
    const window_ = () =>
      document.querySelector<HTMLElement>('[data-slot="chart-brush-window"]')?.style;
    const { unmount } = render(brush({ defaultRange: [25, 75] }));
    expect([window_()?.left, window_()?.width]).toEqual(["25%", "50%"]);
    expect(track()).toHaveAttribute("dir", "ltr");
    unmount();
    // Five rows of bars: half a step beside the first and the last.
    render(brush({ data: rows.slice(0, 5), preview: "bar", defaultRange: [1, 3] }));
    expect([window_()?.left, window_()?.width]).toEqual(["20%", "60%"]);
  });

  it("keeps the page still for its keys, and leaves shortcuts to the browser", () => {
    render(brush({ defaultRange: [20, 40] }));
    // Also at the edge, where nothing moves.
    expect(fireEvent.keyDown(end(), { key: "ArrowRight" })).toBe(false);
    key(start(), "Home");
    expect(fireEvent.keyDown(start(), { key: "Home" })).toBe(false);
    for (const more of [{ metaKey: true }, { altKey: true }]) {
      expect(fireEvent.keyDown(start(), { key: "ArrowRight", ...more })).toBe(true);
    }
    expect(shown()[0]).toBe("Day 0");
  });

  it("takes Escape for itself only while it drags, and listens no longer than it lives", () => {
    const outer = vi.fn();
    window.addEventListener("keydown", outer);
    const { unmount } = render(brush({ defaultRange: [25, 75] }));
    down(200);
    move(240);
    expect(fireEvent.keyDown(document.body, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(false);
    expect(outer).toHaveBeenCalledTimes(1);
    expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(true);
    down(200);
    fireEvent.pointerMove(track(), at(260));
    unmount();
    change.mockClear();
    frame();
    expect(change).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(true);
    window.removeEventListener("keydown", outer);
  });

  it("forgets the step that waited when Escape gives the drag up", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(200);
    move(220);
    fireEvent.pointerMove(track(), at(300));
    fireEvent.keyDown(window, { key: "Escape" });
    frame();
    expect(shown()).toEqual(["Day 25", "Day 75"]);
  });

  it("starts no second drag while one runs, and none without two rows", () => {
    const { rerender } = render(brush({ defaultRange: [25, 75] }));
    down(200);
    fireEvent.pointerDown(track(), at(10, { pointerId: 2 }));
    move(240);
    up(240);
    expect(shown()).toEqual(["Day 35", "Day 85"]);
    // The press is kept from selecting text around.
    expect(fireEvent.pointerDown(track(), at(200))).toBe(false);
    up(200);
    rerender(brush({ data: rows.slice(0, 1) }));
    expect(fireEvent.pointerDown(track(), at(200))).toBe(true);
  });

  it("says nothing twice when a drag ends where it began", () => {
    render(brush({ defaultRange: [25, 75] }));
    down(200);
    move(240);
    move(200);
    up(200);
    expect(commit).not.toHaveBeenCalled();
    // A new end only.
    down(108, handle(0));
    move(148);
    up(148);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("follows new rows at the latest edge and holds a stretch in the middle", () => {
    const more = [...rows, { day: "Day 101", steps: 1 }, { day: "Day 102", steps: 2 }];
    const { rerender } = render(brush({ defaultRange: [80, 100] }));
    rerender(brush({ defaultRange: [80, 100], data: more }));
    expect(shown()).toEqual(["Day 82", "Day 102"]);
    rerender(brush({ defaultRange: [80, 100], data: more.slice(0, 90) }));
    expect(shown()).toEqual(["Day 82", "Day 89"]);
  });

  it("follows new rows after a drag to the end", () => {
    const { rerender } = render(brush({ defaultRange: [20, 40] }));
    key(end(), "End");
    rerender(brush({ data: [...rows, { day: "Day 101", steps: 1 }] }));
    expect(shown()).toEqual(["Day 21", "Day 101"]);
  });

  it("keeps the focus when the data goes away, and takes no press then", () => {
    const { rerender } = render(brush({ defaultRange: [20, 40] }));
    act(() => end().focus());
    down(200);
    rerender(brush({ data: [] }));
    // An app that asks for finer rows has none for a moment.
    expect(document.activeElement).toBe(end());
    expect(end()).toHaveAttribute("aria-disabled", "true");
    expect(end().tabIndex).toBe(-1);
    expect(document.querySelector('[data-slot="chart-brush-window"]')).toBeNull();
    key(end(), "ArrowLeft");
    move(300);
    up(300);
    expect(change).not.toHaveBeenCalled();
    rerender(brush({ data: rows.slice(0, 1) }));
    down(200);
    move(300);
    expect(change).not.toHaveBeenCalledWith(expect.arrayContaining([Number.NaN]));
    rerender(brush());
    expect(document.activeElement).toBe(end());
    expect(end().tabIndex).toBe(0);
  });

  it("lets go of a drag when the app switches it off", () => {
    const { rerender } = render(brush({ defaultRange: [25, 75] }));
    down(200);
    move(220);
    rerender(brush({ disabled: true }));
    move(260);
    expect(shown()).toEqual(["Day 30", "Day 80"]);
    expect(commit).toHaveBeenCalledTimes(1);
    rerender(brush());
    move(300);
    expect(shown()).toEqual(["Day 30", "Day 80"]);
  });

  it("takes rows that come during a press for no choice of the reader's", () => {
    const more = [...rows, { day: "Day 101", steps: 1 }, { day: "Day 102", steps: 2 }];
    const { rerender } = render(brush({ defaultRange: [80, 100] }));
    down(380);
    rerender(brush({ data: more }));
    up(380);
    expect(shown()).toEqual(["Day 82", "Day 102"]);
    expect(commit).not.toHaveBeenCalled();
  });

  it("goes back with Escape to the latest rows, also where some have come", () => {
    const more = [...rows, { day: "Day 101", steps: 1 }, { day: "Day 102", steps: 2 }];
    const { rerender } = render(brush({ defaultRange: [80, 100] }));
    down(360);
    move(300);
    rerender(brush({ data: more }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(shown()).toEqual(["Day 82", "Day 102"]);
    // One that didn't end there stays where it was, and all stays all.
    key(end(), "PageDown");
    down(340);
    move(300);
    rerender(brush({ data: [...more, { day: "Day 103", steps: 3 }] }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(shown()).toEqual(["Day 82", "Day 92"]);
    key(start(), "Home");
    key(end(), "End");
    down(100);
    move(200);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(change).toHaveBeenLastCalledWith(null);
  });

  it("goes down to a single row with a shortest stretch of none", () => {
    render(brush({ minSpan: 0 }));
    key(start(), "End");
    expect(shown()).toEqual(["Day 100", "Day 100"]);
    key(start(), "Home");
    key(end(), "Home");
    expect(shown()).toEqual(["Day 0", "Day 0"]);
  });

  it("is read but not moved while disabled", () => {
    render(brush({ disabled: true, defaultRange: [20, 40] }));
    expect(start()).toHaveAttribute("aria-disabled", "true");
    expect(start()).not.toBeDisabled();
    key(start(), "ArrowRight");
    fireEvent.change(start(), { target: { value: "30" } });
    down(120);
    move(300);
    expect(change).not.toHaveBeenCalled();
    expect(shown()).toEqual(["Day 20", "Day 40"]);
  });

  it("is held by its owner", () => {
    const { rerender } = render(brush({ range: [20, 40] }));
    key(start(), "ArrowRight");
    expect(change).toHaveBeenLastCalledWith([21, 40]);
    expect(shown()[0]).toBe("Day 20");
    rerender(brush({ range: [50, 60] }));
    expect(shown()).toEqual(["Day 50", "Day 60"]);
  });

  it("drives two charts from one brush", () => {
    render(<Two />);
    key(start(), "End");
    const marks = screen
      .getAllByRole("slider")
      .filter((one) => one.getAttribute("aria-label")?.match(/One|Two/));
    expect(marks.map((one) => one.getAttribute("max"))).toEqual(["2", "2"]);
  });

  it("speaks of dates, of numbers, and in the reader's digits", () => {
    const days = [1, 2, 3, 4].map((d) => ({ day: `2026-05-0${d}`, steps: d }));
    const { unmount } = render(brush({ data: days, indexScale: "time" }));
    expect(shown()).toEqual(["May 1, 2026", "May 4, 2026"]);
    unmount();
    const numbers = [1000, 2000, 3000].map((n) => ({ day: n as never, steps: 1 }));
    render(brush({ data: numbers, indexScale: "number", locale: "de-DE" }));
    expect(shown()).toEqual(["1.000", "3.000"]);
  });

  it("sorts rows of times that come in no order", () => {
    const days = [3, 1, 2].map((d) => ({ day: `2026-05-0${d}`, steps: d }));
    render(brush({ data: days, indexScale: "time" }));
    expect(shown()).toEqual(["May 1, 2026", "May 3, 2026"]);
  });

  it("draws a line that breaks at a gap, dots a lone value, and bars", () => {
    const gaps = [5, null, 7, null, 9, 3].map((steps, i) => ({
      day: `D${i}`,
      steps: steps as number,
    }));
    const { container, rerender } = render(brush({ data: gaps }));
    const d = container.querySelector('[data-slot="chart-brush-line"]')?.getAttribute("d") ?? "";
    expect(d.match(/M/g)).toHaveLength(3);
    expect(d.match(/h0/g)).toHaveLength(2);
    rerender(brush({ data: gaps, preview: "bar" }));
    expect(container.querySelectorAll('[data-slot="chart-brush-bar"]')).toHaveLength(4);
    // Every bar lies wholly on the track.
    for (const bar of container.querySelectorAll('[data-slot="chart-brush-bar"]')) {
      const x = Number(bar.getAttribute("x"));
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + Number(bar.getAttribute("width"))).toBeLessThanOrEqual(100);
    }
    rerender(brush({ data: gaps, preview: "none" }));
    expect(container.querySelector('[data-slot="chart-brush-preview"]')).toBeNull();
  });

  it("sets the range of the chart around it, and lets the chart say it", () => {
    render(
      <ChartFrame
        data={rows}
        index="day"
        series={series}
        label="Walks"
        locale="en-US"
        onRangeChange={change}
      >
        <ChartPlot />
        <ChartBrush onRangeCommitted={commit} />
      </ChartFrame>,
    );
    expect(screen.getByRole("group", { name: "Range of Walks" })).toBeInTheDocument();
    key(start(), "PageUp");
    expect(change).toHaveBeenLastCalledWith([10, 100]);
    expect(commit).toHaveBeenLastCalledWith([10, 100]);
    act(() => vi.advanceTimersByTime(600));
    const said = screen.getAllByRole("status").filter((one) => one.textContent);
    expect(said.map((one) => one.textContent)).toEqual(["Showing Day 10 to Day 100, 91 of 101"]);
  });

  it("renders on a server, hydrates without a jump and has no axe violations", async () => {
    const html = renderToString(brush({ defaultRange: [20, 40] }));
    expect(html).toContain('aria-valuetext="Day 20"');
    vi.useRealTimers();
    render(brush({ defaultRange: [20, 40] }));
    await expectNoA11yViolations(document.body);
  });
});

describe("ChartRangePresets", () => {
  const options = [
    { label: "7 days", value: 7 },
    { label: "30 days", value: 30 },
    { label: "All", value: null },
  ];
  const days = Array.from({ length: 40 }, (_, i) => ({
    day: new Date(Date.UTC(2026, 2, 1 + i)).toISOString(),
    steps: i,
  }));
  const checked = () =>
    screen.queryAllByRole("radio", { checked: true }).map((one) => one.textContent);
  const press = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));

  it("counts rows back from the latest and marks what shows", () => {
    render(
      <ChartRangePresets
        data={rows}
        index="day"
        options={options}
        locale="en-US"
        onRangeChange={change}
      />,
    );
    expect(checked()).toEqual(["All"]);
    press("7 days");
    expect(change).toHaveBeenLastCalledWith([94, 100]);
    expect(checked()).toEqual(["7 days"]);
    press("All");
    expect(change).toHaveBeenLastCalledWith(null);
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Showing Day 0 to Day 100, 101 of 101");
  });

  it("counts days on an axis of times, and follows new days", () => {
    const hours = Array.from({ length: 240 }, (_, i) => ({
      day: new Date(Date.UTC(2026, 0, 1, i)).toISOString(),
    }));
    render(
      <ChartRangePresets
        data={hours}
        index="day"
        indexScale="time"
        options={options}
        onRangeChange={change}
      />,
    );
    press("7 days");
    const [from, to] = (change.mock.lastCall as unknown as [[number, number]])[0];
    // 168 hourly rows, the first an hour after the same time seven days before.
    expect((to - from) / 3_600_000).toBe(167);
  });

  it("selects nothing when the stretch is none of them, and the pressed one of two that are alike", () => {
    const short = days.slice(0, 5);
    const two = [...options, { label: "Month", value: 31 }];
    const { rerender } = render(
      <ChartRangePresets data={short} index="day" indexScale="time" options={two} />,
    );
    // All three reach back over everything.
    expect(checked()).toEqual(["All"]);
    press("Month");
    expect(checked()).toEqual(["Month"]);
    rerender(
      <ChartRangePresets
        data={days}
        index="day"
        indexScale="time"
        options={two}
        range={[Date.parse("2026-03-04"), Date.parse("2026-03-09")]}
      />,
    );
    expect(checked()).toEqual([]);
    rerender(<ChartRangePresets data={days.slice(0, 0)} index="day" options={two} />);
    expect(checked()).toEqual([]);
  });

  it("cuts days by the zone's clock across the night the clocks change", () => {
    // Berlin goes to summer time on 29 March: the day is 23 hours long.
    const places = [
      "2026-03-28T22:30Z",
      "2026-03-28T23:30Z",
      "2026-03-29T22:30Z",
      "2026-03-29T23:30Z",
    ].map(Date.parse);
    const from = (timeZone: string) =>
      presetPlaces(places, 1, { time: true, timeZone, least: 0 })[0];
    // In Berlin the latest is 01:30 on the 30th, and a day before it 01:30 on the 29th, at 00:30Z.
    expect(from("Europe/Berlin")).toBe(2);
    expect(from("UTC")).toBe(2);
    expect(presetPlaces(places, 2, { time: false, timeZone: "UTC", least: 0 })).toEqual([2, 3]);
    expect(presetPlaces(places, 1, { time: false, timeZone: "UTC", least: 2 })).toEqual([1, 3]);
    expect(presetPlaces([], 1, { time: true, timeZone: "UTC", least: 2 })).toEqual([0, 0]);
  });

  it("marks a choice only when both ends are its ends", () => {
    render(<ChartRangePresets data={rows} index="day" options={options} range={[0, 6]} />);
    expect(checked()).toEqual([]);
  });

  it("works on the range of the chart around it", () => {
    render(
      <ChartFrame
        data={rows}
        index="day"
        series={series}
        label="Walks"
        locale="en-US"
        onRangeChange={change}
      >
        <ChartPlot />
        <ChartRangePresets options={options} />
      </ChartFrame>,
    );
    press("30 days");
    expect(change).toHaveBeenLastCalledWith([71, 100]);
    expect(checked()).toEqual(["30 days"]);
  });

  it("names the group, takes the app's class and can be off", () => {
    render(
      <ChartRangePresets
        data={rows}
        index="day"
        options={options}
        label="Time"
        className="opacity-50"
        disabled
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Time" }).closest('[data-slot="chart-range-presets"]'),
    ).toHaveClass("opacity-50");
    press("7 days");
    expect(checked()).toEqual(["All"]);
  });
});

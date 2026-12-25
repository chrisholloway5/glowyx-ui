import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";
import { ChartZoom, type ChartZoomProps, ChartZoomToolbar } from "./chart-zoom.js";

// 101 rows on a plot of 400px by 200px at 0, 0: a row every 4px.
const rows = Array.from({ length: 101 }, (_, i) => ({ day: `Day ${i}`, steps: 100 + i }));
type Row = (typeof rows)[number];
const change = vi.fn();
const chart = (zoom: ChartZoomProps = {}, props: Partial<ChartFrameProps<Row>> = {}) => (
  <ChartFrame
    data={rows}
    index="day"
    series={[{ key: "steps", label: "Steps" }]}
    label="Walks"
    locale="en-US"
    animate="none"
    onRangeChange={change}
    {...props}
  >
    <ChartPlot />
    <ChartZoom {...zoom} />
  </ChartFrame>
);
const view = () => document.querySelector('[data-slot="chart-frame-view"]') as HTMLElement;
const slot = (name: string) => document.querySelector(`[data-slot="chart-zoom-${name}"]`);
const slider = () => screen.getByRole("slider");
const button = (name: string) => screen.getByRole("button", { name });
const frame = () => act(() => vi.advanceTimersByTime(20));
const range = () => change.mock.lastCall?.[0]?.map((end: number) => Math.round(end * 100) / 100);
const mouse = { pointerType: "mouse", pointerId: 1, button: 0, buttons: 1, clientY: 50 };
const move = (clientX: number, clientY = 50) =>
  fireEvent.pointerMove(view(), { ...mouse, buttons: 0, clientX, clientY });
/** The row that the tooltip is on. */
const title = () => document.querySelector('[data-slot="chart-tooltip-title"]')?.textContent;
/** Presses, moves and lets go, and draws between. */
const drag = (from: number, to: number, more = {}) => {
  fireEvent.pointerDown(view(), { ...mouse, ...more, clientX: from });
  fireEvent.pointerMove(view(), { ...mouse, ...more, clientX: to });
  frame();
  fireEvent.pointerUp(view(), { ...mouse, ...more, buttons: 0, clientX: to });
};
const touches = (...xs: number[]) => ({
  touches: xs.map((clientX, identifier) => ({ identifier, target: view(), clientX, clientY: 50 })),
});

beforeEach(() => {
  vi.useFakeTimers();
  change.mockClear();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 200));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ChartZoom", () => {
  it("leaves a plain wheel to the page, and zooms with Ctrl round the pointer", () => {
    render(chart());
    expect(fireEvent.wheel(view(), { deltaY: -100, clientX: 100 })).toBe(true);
    frame();
    expect(change).not.toHaveBeenCalled();
    expect(fireEvent.wheel(view(), { deltaY: -100, clientX: 100, ctrlKey: true })).toBe(false);
    frame();
    const [from, to] = range();
    // Day 25 was under the pointer, a quarter from the left, and still is.
    expect(from + (to - from) / 4).toBeCloseTo(25, 1);
    expect(to - from).toBeLessThan(80);
    // At the limit it is still not the page's.
    expect(fireEvent.wheel(view(), { deltaY: 100, clientX: 100, metaKey: true })).toBe(false);
    frame();
    expect(change).toHaveBeenLastCalledWith(null);
    expect(fireEvent.wheel(view(), { deltaY: 100, clientX: 100, ctrlKey: true })).toBe(false);
  });

  it("adds up the turns between two frames", () => {
    render(chart());
    for (let i = 0; i < 4; i++) {
      fireEvent.wheel(view(), { deltaY: -10, clientX: 200, ctrlKey: true });
    }
    frame();
    expect(change).toHaveBeenCalledTimes(1);
    const [from, to] = range();
    expect(to - from).toBeCloseTo(100 / Math.exp(0.4), 1);
  });

  it("zooms without Ctrl while it has the focus, when asked, and never with off", () => {
    const { rerender } = render(chart({ wheel: "focused" }));
    expect(fireEvent.wheel(view(), { deltaY: -100 })).toBe(true);
    act(() => slider().focus());
    expect(fireEvent.wheel(view(), { deltaY: -100 })).toBe(false);
    rerender(chart({ wheel: "off" }));
    expect(fireEvent.wheel(view(), { deltaY: -100, ctrlKey: true })).toBe(true);
  });

  it("moves with a sideways swipe only while zoomed", () => {
    const { rerender } = render(chart());
    expect(fireEvent.wheel(view(), { deltaX: 40, deltaY: 5 })).toBe(true);
    rerender(chart({}, { defaultRange: undefined }));
    fireEvent.click(button("Zoom in"));
    expect(range()).toEqual([25, 75]);
    // A tenth of the plot is a tenth of what shows.
    expect(fireEvent.wheel(view(), { deltaX: 40, deltaY: 30 })).toBe(false);
    frame();
    expect(range()).toEqual([30, 80]);
    expect(fireEvent.wheel(view(), { deltaX: 30, deltaY: 40 })).toBe(true);
  });

  it("says how to zoom once somebody who came with the pointer turns the wheel and rests", () => {
    render(chart());
    fireEvent.wheel(view(), { deltaY: 100 });
    act(() => vi.advanceTimersByTime(400));
    // The page went by under the pointer.
    expect(slot("hint")).toBeNull();
    fireEvent.pointerMove(view(), { ...mouse, buttons: 0, clientX: 10 });
    fireEvent.pointerMove(view(), { ...mouse, buttons: 0, clientX: 20 });
    fireEvent.wheel(view(), { deltaY: 100 });
    expect(slot("hint")).toBeNull();
    act(() => vi.advanceTimersByTime(400));
    expect(slot("hint")).toHaveTextContent("Hold Ctrl and scroll to zoom");
    act(() => vi.advanceTimersByTime(2500));
    expect(slot("hint")).toBeNull();
    fireEvent.wheel(view(), { deltaY: 100 });
    act(() => vi.advanceTimersByTime(400));
    expect(slot("hint")).toBeNull();
  });

  it("takes the hint back when the plot is pressed", () => {
    render(chart());
    fireEvent.pointerMove(view(), { ...mouse, buttons: 0, clientX: 10 });
    fireEvent.pointerMove(view(), { ...mouse, buttons: 0, clientX: 20 });
    fireEvent.wheel(view(), { deltaY: 100 });
    act(() => vi.advanceTimersByTime(400));
    expect(slot("hint")).not.toBeNull();
    fireEvent.pointerDown(view(), { ...mouse, clientX: 20 });
    expect(slot("hint")).toBeNull();
  });

  it("goes along when the chart is turned", () => {
    const turned = (orientation: "vertical" | "horizontal") =>
      chart({ drag: "select" }, { mode: "band", orientation });
    const { rerender } = render(turned("vertical"));
    rerender(turned("horizontal"));
    fireEvent.pointerDown(view(), { ...mouse, clientX: 10, clientY: 50 });
    fireEvent.pointerMove(view(), { ...mouse, clientX: 12, clientY: 150 });
    expect((slot("box") as HTMLElement).style.top).toBe("25%");
    expect((slot("box") as HTMLElement).style.height).toBe("50%");
  });

  it("drags what shows along, and stops at both ends", () => {
    render(chart({}, { defaultRange: [25, 75] }));
    expect(view().style.cursor).toBe("grab");
    drag(200, 160);
    expect(range()).toEqual([30, 80]);
    drag(200, -400);
    expect(range()).toEqual([50, 100]);
    drag(0, 900);
    expect(range()).toEqual([0, 50]);
  });

  it("drags nothing in full view, and leaves the cursor its pointer", () => {
    render(chart());
    drag(200, 100);
    expect(change).not.toHaveBeenCalled();
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toHaveTextContent("Day 25");
  });

  it("keeps the tooltip on the row under the pointer while it zooms", () => {
    render(chart());
    fireEvent.pointerMove(view(), { ...mouse, buttons: 0, clientX: 300 });
    fireEvent.wheel(view(), { deltaY: -100, clientX: 300, ctrlKey: true });
    frame();
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toHaveTextContent("Day 75");
  });

  describe("under a mouse that moves in the very moment of a zoom", () => {
    const turn = () => fireEvent.wheel(view(), { deltaY: -100, clientX: 300, ctrlKey: true });

    it("is on the row of a move right before the wheel turned", () => {
      render(chart());
      move(100);
      act(() => {
        move(300);
        turn();
      });
      frame();
      expect(title()).toBe("Day 75");
    });

    it("is on the row of a move right after the wheel turned", () => {
      render(chart());
      move(300);
      turn();
      move(300, 51);
      frame();
      expect(title()).toBe("Day 75");
      // Drawn together, and with the pointer already on that row.
      act(() => {
        turn();
        move(301);
      });
      frame();
      expect(title()).toBe("Day 75");
    });

    it("is on the row of a move right before a pinch on Safari's trackpad", () => {
      const gesture = (type: string, scale: number) =>
        view().dispatchEvent(
          Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
            ...{ scale, clientX: 300, clientY: 50 },
          }),
        );
      render(chart());
      move(100);
      act(() => {
        move(300);
        gesture("gesturestart", 1);
        gesture("gesturechange", 2);
      });
      frame();
      expect(range()).toEqual([37.5, 87.5]);
      expect(title()).toBe("Day 75");
    });

    it("is on the row that a swipe brings under it", () => {
      render(chart({}, { defaultRange: [20, 60] }));
      move(300);
      expect(title()).toBe("Day 50");
      fireEvent.wheel(view(), { deltaX: 40, deltaY: 5, clientX: 300 });
      move(301);
      frame();
      expect(title()).toBe("Day 54");
    });
  });

  it("marks a stretch and shows it, unless it is a click or Escape comes", () => {
    render(chart({ drag: "select" }));
    fireEvent.pointerDown(view(), { ...mouse, clientX: 300 });
    fireEvent.pointerMove(view(), { ...mouse, clientX: 100 });
    expect((slot("box") as HTMLElement).style.left).toBe("25%");
    expect((slot("box") as HTMLElement).style.width).toBe("50%");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(slot("box")).toBeNull();
    fireEvent.pointerUp(view(), { ...mouse, buttons: 0, clientX: 100 });
    drag(200, 202);
    expect(change).not.toHaveBeenCalled();
    drag(300, 100);
    expect(range()).toEqual([25, 75]);
    expect(title()).toBe("Day 25");
    // The other way of dragging.
    drag(200, 160, { shiftKey: true });
    expect(range()).toEqual([30, 80]);
  });

  it("shows the bars whose middle was marked, whole", () => {
    // Ten bars, each 40px wide: the middle of the third is at 100px, and that of the seventh at 260px.
    render(chart({ drag: "select" }, { mode: "band", data: rows.slice(0, 10) }));
    drag(94, 264);
    expect(range()).toEqual([2, 6]);
  });

  it("zooms with plus and minus round the row of the slider, moves with Shift, and resets with 0", () => {
    render(chart());
    fireEvent.change(slider(), { target: { value: "20" } });
    expect(fireEvent.keyDown(slider(), { key: "+" })).toBe(false);
    expect(range()).toEqual([10, 60]);
    fireEvent.keyDown(slider(), { key: "ArrowRight", shiftKey: true });
    expect(range()).toEqual([22.5, 72.5]);
    fireEvent.keyDown(slider(), { key: "ArrowLeft", shiftKey: true });
    expect(range()).toEqual([10, 60]);
    fireEvent.keyDown(slider(), { key: "-" });
    expect(change).toHaveBeenLastCalledWith(null);
    // With Ctrl they are the browser's.
    expect(fireEvent.keyDown(slider(), { key: "+", ctrlKey: true })).toBe(true);
    // In full view there is nowhere to go, and the slider takes the key.
    expect(fireEvent.keyDown(slider(), { key: "ArrowLeft", shiftKey: true })).toBe(true);
    fireEvent.keyDown(slider(), { key: "=" });
    fireEvent.keyDown(slider(), { key: "0" });
    expect(change).toHaveBeenLastCalledWith(null);
  });

  it("zooms with the keys round the row of a mouse that rests over the plot, and stays on it", () => {
    render(chart());
    act(() => slider().focus());
    move(100);
    for (const key of ["+", "=", "+", "-", "0"]) {
      fireEvent.keyDown(slider(), { key });
      expect(title()).toBe("Day 25");
      expect(slider()).toHaveAttribute("aria-valuetext", expect.stringMatching(/^Day 25:/));
    }
    // A key right after a move goes by that one.
    act(() => {
      move(300);
      fireEvent.keyDown(slider(), { key: "+" });
    });
    expect(title()).toBe("Day 75");
    expect(range()).toEqual([37.5, 87.5]);
  });

  it("zooms with two fingers and leaves one to the page", () => {
    render(chart());
    expect(fireEvent.touchStart(view(), touches(200))).toBe(true);
    expect(fireEvent.touchMove(view(), touches(100))).toBe(true);
    expect(fireEvent.touchStart(view(), touches(150, 250))).toBe(false);
    expect(fireEvent.touchMove(view(), touches(100, 300))).toBe(false);
    frame();
    expect(range()).toEqual([25, 75]);
    // Together to the left: the row between them stays between them.
    fireEvent.touchMove(view(), touches(60, 260));
    frame();
    expect(range()).toEqual([30, 80]);
    fireEvent.touchEnd(view(), touches(60));
    expect(fireEvent.touchMove(view(), touches(100))).toBe(true);
  });

  it("does the same with buttons, which keep their places at the limits", () => {
    render(chart());
    expect(screen.getByRole("group", { name: "Zoom" })).toBeInTheDocument();
    expect(button("Reset zoom")).toHaveAttribute("aria-disabled", "true");
    expect(button("Zoom out")).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("button", { name: "Move back" })).toBeNull();
    for (let i = 0; i < 7; i++) fireEvent.click(button("Zoom in"));
    expect(range()).toEqual([49, 51]);
    expect(button("Zoom in")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button("Move forward"));
    expect(range()).toEqual([50, 52]);
    fireEvent.click(button("Reset zoom"));
    expect(change).toHaveBeenLastCalledWith(null);
  });

  it("stays on the row of a mouse that rests over the plot when a key presses a button", () => {
    render(chart());
    move(160);
    expect(title()).toBe("Day 40");
    fireEvent.click(button("Zoom in"));
    expect(range()).toEqual([25, 75]);
    expect(title()).toBe("Day 40");
    fireEvent.click(button("Reset zoom"));
    expect(title()).toBe("Day 40");
  });

  it("shows on which side there is more", () => {
    const sides = () =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-slot="chart-zoom-edge"]')).map(
        (edge) => edge.dataset.side,
      );
    const { rerender } = render(chart({}, { range: null }));
    expect(sides()).toEqual([]);
    rerender(chart({}, { range: [0, 50] }));
    expect(sides()).toEqual(["right"]);
    expect(button("Move back")).toHaveAttribute("aria-disabled", "true");
    rerender(chart({}, { range: [20, 50] }));
    expect(sides()).toEqual(["left", "right"]);
    rerender(chart({}, { range: [50, 100], mode: "band", orientation: "horizontal" }));
    expect(sides()).toEqual(["top"]);
  });

  it("says the part that shows once, after the last step", () => {
    render(chart());
    const status = screen.getByRole("status");
    fireEvent.click(button("Zoom in"));
    act(() => vi.advanceTimersByTime(300));
    fireEvent.click(button("Zoom in"));
    act(() => vi.advanceTimersByTime(300));
    expect(status).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(300));
    expect(status).toHaveTextContent("Showing Day 38 to Day 62, 25 of 101");
  });

  it("stands in another element of the page, and speaks another language", () => {
    const text = { zoomIn: "Vergrößern", toolbar: "Ausschnitt" };
    const header = document.createElement("header");
    document.body.append(header);
    render(
      <ChartFrame data={rows} index="day" series={[{ key: "steps", label: "Steps" }]} label="Walks">
        <ChartPlot />
        <ChartZoom toolbar="none" />
        <ChartZoomToolbar container={{ current: header }} text={text} />
      </ChartFrame>,
    );
    expect(header).toContainElement(screen.getByRole("group", { name: "Ausschnitt" }));
    fireEvent.click(button("Vergrößern"));
    expect(slider()).toHaveAttribute("max", "50");
    header.remove();
  });
});

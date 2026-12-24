import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";
import {
  ChartSelectionBox,
  type ChartSelectionBoxProps,
  type ChartSelectionBoxValue,
} from "./chart-selection-box.js";

/** The plot is 100 by 100 pixels, so a pixel is a percent. Rows lie on its diagonal, from the lower left. */
const rows = [0, 20, 40, 60, 80, 100].map((at) => ({ at, value: at }));
type Row = (typeof rows)[number];

const chart = (
  props: ChartSelectionBoxProps = {},
  frame: Partial<ChartFrameProps<Row>> = {},
  extra?: ReactNode,
) => (
  <ChartFrame
    data={rows}
    index="at"
    indexScale="number"
    series={[{ key: "value", label: "Value" }]}
    label="Points"
    locale="en-US"
    animate="none"
    {...frame}
  >
    <ChartPlot />
    <ChartSelectionBox {...props} />
    {extra}
  </ChartFrame>
);

function Held() {
  const [box, setBox] = useState<ChartSelectionBoxValue | null>(null);
  return (
    <>
      {chart({ axis: "index", boxed: box, onBoxedChange: setBox })}
      <output>{JSON.stringify(box)}</output>
      <button type="button" onClick={() => setBox({ from: 0, to: 40 })}>
        Preset
      </button>
    </>
  );
}

const slot = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="chart-frame-${name}"]`));
const plot = () => slot("view")[0] as HTMLElement;
const slider = () => screen.getByRole("slider", { name: "Points" });
const at = (x: number, y: number, more = {}) => ({
  clientX: x,
  clientY: y,
  button: 0,
  isPrimary: true,
  pointerType: "mouse",
  ...more,
});
const drag = (from: [number, number], to: [number, number], more = {}) => {
  fireEvent.pointerDown(plot(), at(...from, more));
  fireEvent.pointerMove(plot(), at(...to, more));
  fireEvent.pointerUp(plot(), at(...to, more));
  fireEvent.click(plot(), at(...to, more));
};
const keys = (...pressed: string[]) => {
  act(() => slider().focus());
  for (const key of pressed) fireEvent.keyDown(slider(), { key, shiftKey: true });
};
const last = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.at(-1);

beforeEach(() => {
  // jsdom knows of no pointer that is down.
  HTMLElement.prototype.setPointerCapture = () => {};
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 100));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("ChartSelectionBox", () => {
  it("picks one point with a click that doesn't move, and draws no box", () => {
    const onBoxedChange = vi.fn();
    const onValueChange = vi.fn();
    render(chart({ onBoxedChange }, { onValueChange }));
    drag([40, 60], [42, 61]);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("40");
    expect(onBoxedChange).not.toHaveBeenCalled();
    expect(slot("selection-box")).toHaveLength(0);
  });

  it("picks no point at the end of a drag, and gives the box in the units of the axes", () => {
    const onBoxedChange = vi.fn();
    const onValueChange = vi.fn();
    render(chart({ onBoxedChange }, { onValueChange }));
    drag([30, 70], [70, 30]);
    expect(last(onBoxedChange)).toEqual([{ from: 30, to: 70, low: 30, high: 70 }, [2, 3]]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(slot("selection-box")).toHaveLength(1);
    expect(slot("selection-pill-count")[0]).toHaveTextContent("2");
    expect(slot("selection-count")[0]).toHaveTextContent("2 of 6 selected");
    // The next click picks one again.
    fireEvent.pointerDown(plot(), at(90, 10));
    fireEvent.pointerUp(plot(), at(90, 10));
    fireEvent.click(plot(), at(90, 10));
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("finds the same rows by keyboard and by mouse", () => {
    const mouse = vi.fn();
    const { unmount } = render(chart({ onBoxedChange: mouse }));
    // Two rows to the left, and two ticks of the values down.
    drag([100, 0], [60, 50]);
    unmount();
    const keyboard = vi.fn();
    render(chart({ onBoxedChange: keyboard }));
    keys("ArrowLeft", "ArrowLeft", "ArrowDown", "ArrowDown");
    expect(last(keyboard)).toEqual(last(mouse));
    expect(last(keyboard)?.[1]).toEqual([3, 4, 5]);
  });

  it("ends a box with Enter, begins the next one at the current point, and clears it with Escape", () => {
    const onBoxedChange = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(<form onSubmit={onSubmit}>{chart({ axis: "index", onBoxedChange })}</form>);
    keys("ArrowLeft", "ArrowLeft");
    expect(slot("selection")[0]).toHaveAttribute("data-drawing");
    keys("Enter");
    expect(slot("selection")[0]).not.toHaveAttribute("data-drawing");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(last(onBoxedChange)).toEqual([{ from: 60, to: 100 }, [3, 4, 5]]);
    keys("ArrowLeft");
    expect(last(onBoxedChange)).toEqual([{ from: 80, to: 100 }, [4, 5]]);
    keys("Enter", "Escape");
    expect(last(onBoxedChange)).toEqual([null, []]);
    expect(slot("selection-box")).toHaveLength(0);
  });

  it("goes from tick to tick where there are many rows", () => {
    const onBoxedChange = vi.fn();
    const many = Array.from({ length: 101 }, (_, at) => ({ at, value: at }));
    render(chart({ axis: "index", onBoxedChange }, { data: many }));
    keys("ArrowLeft");
    const box = last(onBoxedChange)?.[0] as ChartSelectionBoxValue;
    expect(box.to).toBe(100);
    expect((box.to ?? 0) - (box.from ?? 0)).toBeGreaterThanOrEqual(10);
  });

  it("brings the earlier box back with Escape while it is drawn, and keeps a dialog open", () => {
    const onBoxedChange = vi.fn();
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={onKeyDown}>
        {chart({ axis: "index", defaultBoxed: { from: 10, to: 50 }, onBoxedChange })}
      </div>,
    );
    fireEvent.pointerDown(plot(), at(65, 50));
    fireEvent.pointerMove(plot(), at(95, 50));
    expect(last(onBoxedChange)?.[1]).toEqual([4]);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(last(onBoxedChange)).toEqual([{ from: 10, to: 50 }, [1, 2]]);
    fireEvent.pointerMove(plot(), at(20, 50));
    expect(last(onBoxedChange)?.[1]).toEqual([1, 2]);
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("gives null for a box around nothing, which then goes", () => {
    const onBoxedChange = vi.fn();
    render(chart({ defaultBoxed: { from: 10, to: 50 }, onBoxedChange }));
    fireEvent.pointerDown(plot(), at(65, 80));
    fireEvent.pointerMove(plot(), at(95, 95));
    expect(last(onBoxedChange)).toEqual([null, []]);
    expect(slot("selection-box")).toHaveLength(1);
    fireEvent.pointerUp(plot(), at(95, 95));
    expect(slot("selection-box")).toHaveLength(0);
  });

  it("keeps the box with new data, and gives its rows again", () => {
    const onBoxedChange = vi.fn();
    const box = { from: 30, to: 70 };
    const { rerender } = render(chart({ defaultBoxed: box, axis: "index", onBoxedChange }));
    expect(onBoxedChange.mock.calls).toEqual([[box, [2, 3]]]);
    rerender(
      chart(
        { defaultBoxed: box, axis: "index", onBoxedChange },
        { data: [...rows, { at: 50, value: 5 }] },
      ),
    );
    expect(onBoxedChange).toHaveBeenCalledTimes(2);
    expect(last(onBoxedChange)).toEqual([box, [2, 3, 6]]);
    // None is left in it, and it stays for when they are back.
    rerender(chart({ defaultBoxed: box, axis: "index", onBoxedChange }, { data: rows.slice(4) }));
    expect(last(onBoxedChange)).toEqual([box, []]);
    expect(slot("selection-box")).toHaveLength(1);
  });

  it("keeps the box while the chart has no rows, such as between two answers of a server", () => {
    const onBoxedChange = vi.fn();
    const props = { axis: "index", onBoxedChange } as const;
    const { rerender } = render(<StrictMode>{chart(props)}</StrictMode>);
    drag([30, 50], [70, 50]);
    rerender(<StrictMode>{chart(props, { data: [], loading: true })}</StrictMode>);
    expect(slot("selection-box")).toHaveLength(0);
    rerender(<StrictMode>{chart(props, { data: rows.slice(3) })}</StrictMode>);
    expect(slot("selection-box")).toHaveLength(1);
    expect(last(onBoxedChange)).toEqual([{ from: 30, to: 70 }, [0]]);
  });

  it("begins anew when it is taken out of the chart and put back", () => {
    const { rerender } = render(chart({ axis: "index" }));
    drag([30, 50], [70, 50]);
    rerender(
      <ChartFrame
        data={rows}
        index="at"
        indexScale="number"
        series={[{ key: "value", label: "Value" }]}
        label="Points"
        locale="en-US"
        animate="none"
      >
        <ChartPlot />
      </ChartFrame>,
    );
    rerender(chart({ axis: "index" }));
    expect(slot("selection-box")).toHaveLength(0);
  });

  it("ends where the pointer is, also when it moves twice between two paints", () => {
    const onBoxedChange = vi.fn();
    render(chart({ axis: "index", onBoxedChange }));
    fireEvent.pointerDown(plot(), at(30, 50));
    fireEvent.pointerMove(plot(), at(70, 50));
    act(() => {
      fireEvent.pointerMove(plot(), at(90, 50));
      fireEvent.pointerMove(plot(), at(70, 50));
      fireEvent.pointerUp(plot(), at(70, 50));
    });
    expect(last(onBoxedChange)).toEqual([{ from: 30, to: 70 }, [2, 3]]);
    expect(slot("selection-pill-count")[0]).toHaveTextContent("2");
  });

  it("draws in a chart with one row", () => {
    const onBoxedChange = vi.fn();
    render(chart({ onBoxedChange }, { data: rows.slice(2, 3) }));
    drag([5, 95], [95, 0]);
    const [box, found] = last(onBoxedChange) ?? [];
    expect(found).toEqual([0]);
    expect(Object.values(box as object).every(Number.isFinite)).toBe(true);
  });

  it("tells a saved box once, also when effects run twice", () => {
    const onBoxedChange = vi.fn();
    render(<StrictMode>{chart({ defaultBoxed: { from: 0, to: 20 }, onBoxedChange })}</StrictMode>);
    expect(onBoxedChange).toHaveBeenCalledExactlyOnceWith({ from: 0, to: 20 }, [0, 1]);
  });

  it("lets an edge be moved afterwards, a corner, and the whole box, which stays in the plot", () => {
    const onBoxedChange = vi.fn();
    render(chart({ defaultBoxed: { from: 30, to: 70, low: 30, high: 70 }, onBoxedChange }));
    drag([70, 50], [85, 50]);
    expect(last(onBoxedChange)).toEqual([{ from: 30, to: 85, low: 30, high: 70 }, [2, 3]]);
    drag([85, 30], [85, 10]);
    expect(last(onBoxedChange)).toEqual([{ from: 30, to: 85, low: 30, high: 90 }, [2, 3, 4]]);
    drag([50, 40], [0, 40]);
    expect(last(onBoxedChange)?.[0]).toEqual({ from: 0, to: 55, low: 30, high: 90 });
    fireEvent.pointerMove(plot(), at(55, 40));
    expect(plot().style.cursor).toBe("ew-resize");
    fireEvent.pointerMove(plot(), at(30, 40));
    expect(plot().style.cursor).toBe("move");
    fireEvent.pointerMove(plot(), at(90, 95));
    expect(plot().style.cursor).toBe("");
  });

  it("leaves a finger to the page until Select is pressed, and then draws", () => {
    const onBoxedChange = vi.fn();
    render(chart({ onBoxedChange }));
    const touch = { pointerType: "touch" };
    drag([30, 70], [70, 30], touch);
    expect(onBoxedChange).not.toHaveBeenCalled();
    const select = screen.getByRole("button", { name: "Select" });
    fireEvent.click(select);
    expect(select).toHaveAttribute("aria-pressed", "true");
    expect(plot().style.touchAction).toBe("none");
    drag([30, 70], [70, 30], touch);
    expect(last(onBoxedChange)?.[1]).toEqual([2, 3]);
    fireEvent.click(select);
    expect(plot().style.touchAction).toBe("");
  });

  it("sets two corners with two presses while Select is pressed", () => {
    const onBoxedChange = vi.fn();
    const onValueChange = vi.fn();
    render(chart({ onBoxedChange }, { onValueChange }));
    fireEvent.click(screen.getByRole("button", { name: "Select" }));
    drag([30, 70], [30, 70]);
    expect(slot("selection")[0]).toHaveAttribute("data-drawing");
    fireEvent.pointerMove(plot(), at(50, 50));
    expect(last(onBoxedChange)?.[1]).toEqual([2]);
    drag([70, 30], [70, 30]);
    expect(last(onBoxedChange)?.[1]).toEqual([2, 3]);
    expect(slot("selection")[0]).not.toHaveAttribute("data-drawing");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("leaves dragging and Shift with the arrows to a zoom until Select is pressed", () => {
    const onBoxedChange = vi.fn();
    render(chart({ onBoxedChange }, {}, <span data-slot="chart-zoom" />));
    drag([30, 70], [70, 30]);
    keys("ArrowLeft");
    expect(onBoxedChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Select" }));
    drag([30, 70], [70, 30]);
    expect(last(onBoxedChange)?.[1]).toEqual([2, 3]);
  });

  it("keeps earlier boxes with Shift or the plus in mode add, and replaces them otherwise", () => {
    const onBoxedChange = vi.fn();
    render(chart({ mode: "add", axis: "index", onBoxedChange }));
    drag([10, 50], [30, 50]);
    drag([70, 50], [90, 50], { shiftKey: true });
    expect(last(onBoxedChange)).toEqual([
      { from: 70, to: 90, kept: [{ from: 10, to: 30 }] },
      [1, 4],
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Add to selection" }));
    drag([50, 50], [65, 50]);
    expect(last(onBoxedChange)?.[1]).toEqual([1, 3, 4]);
    expect(slot("selection-box")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Add to selection" }));
    drag([38, 50], [45, 50]);
    expect(last(onBoxedChange)).toEqual([{ from: 38, to: 45 }, [2]]);
  });

  it("takes whole rows on an axis of names, by number", () => {
    const onBoxedChange = vi.fn();
    render(chart({ axis: "index", onBoxedChange }, { indexScale: "label", mode: "band" }));
    // Six bands of 16.7 percent: from within the second to within the fourth.
    drag([25, 50], [60, 50]);
    expect(last(onBoxedChange)).toEqual([{ from: 1, to: 3 }, [1, 2, 3]]);
    const box = slot("selection-box")[0] as HTMLElement;
    expect(Number.parseFloat(box.style.left)).toBeCloseTo(100 / 6, 1);
    expect(Number.parseFloat(box.style.width)).toBeCloseTo(50, 1);
    // A little to the right, and it is one row on and as wide as before.
    drag([40, 50], [58, 50]);
    expect(last(onBoxedChange)?.[0]).toEqual({ from: 2, to: 4 });
  });

  it("follows a horizontal chart", () => {
    const onBoxedChange = vi.fn();
    render(
      chart(
        { axis: "index", onBoxedChange },
        { indexScale: "label", mode: "band", orientation: "horizontal" },
      ),
    );
    drag([50, 25], [50, 60]);
    expect(last(onBoxedChange)?.[1]).toEqual([1, 2, 3]);
  });

  it("leaves out rows without a value and series that are switched off", () => {
    const onBoxedChange = vi.fn();
    const gaps = [{ at: 0, value: 1 }, { at: 50 }, { at: 100, value: 3 }] as unknown as Row[];
    render(
      chart({ axis: "index", defaultBoxed: { from: 0, to: 60 }, onBoxedChange }, { data: gaps }),
    );
    expect(last(onBoxedChange)?.[1]).toEqual([0]);
    expect(slot("selection-count")[0]).toHaveTextContent("1 of 2 selected");
  });

  it("works held from outside", () => {
    render(<Held />);
    drag([30, 50], [70, 50]);
    expect(document.querySelector("output")).toHaveTextContent('{"from":30,"to":70}');
    fireEvent.click(screen.getByRole("button", { name: "Preset" }));
    expect(slot("selection-pill-count")[0]).toHaveTextContent("3");
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(document.querySelector("output")).toHaveTextContent("null");
    expect(screen.getByRole("button", { name: "Select" })).toHaveFocus();
  });

  it("stays as it was with an owner that holds on to its box", () => {
    render(chart({ axis: "index", boxed: { from: 0, to: 40 } }));
    drag([60, 50], [90, 50]);
    expect(slot("selection-pill-count")[0]).toHaveTextContent("3");
  });

  it("announces the count once it rests, and says it in the summary and on the slider", () => {
    vi.useFakeTimers();
    render(chart({ axis: "index", countText: "{count} von {total}", rowText: "gewählt" }));
    drag([30, 50], [70, 50]);
    const region = document.querySelector('[data-slot="announcer"]');
    expect(region).toHaveTextContent("");
    act(() => void vi.advanceTimersByTime(600));
    expect(region).toHaveTextContent("2 von 6");
    const described = document.getElementById(
      slider().getAttribute("aria-describedby")?.split(" ")[0] ?? "",
    );
    expect(described).toHaveTextContent("2 von 6.");
    expect(slider()).not.toHaveAttribute("aria-valuetext", expect.stringContaining("gewählt"));
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(slider()).toHaveAttribute("aria-valuetext", expect.stringContaining("gewählt"));
  });

  it("does without a toolbar, and is on the page before scripts are", () => {
    const { container } = render(chart({ toolbar: false, defaultBoxed: { from: 0, to: 20 } }));
    expect(container.querySelector('[data-slot$="selection-toolbar"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(slider()).toHaveFocus();
    const html = renderToString(chart({ defaultBoxed: { from: 0, to: 20 } }));
    expect(html).toContain('data-slot="chart-frame-selection-box"');
    expect(html).toContain("Select");
  });

  it("comes to the button before the slider, and to the cross after it", () => {
    render(chart({ defaultBoxed: { from: 0, to: 20 } }));
    const stops = [...document.querySelectorAll("button, input")];
    expect(stops).toEqual([
      screen.getByRole("button", { name: "Select" }),
      slider(),
      screen.getByRole("button", { name: "Clear selection" }),
    ]);
  });

  it("asks for a chart around it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ChartSelectionBox />)).toThrow("ChartSelectionBox has to stand inside");
  });
});

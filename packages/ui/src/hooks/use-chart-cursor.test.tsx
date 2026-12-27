import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  type ReactNode,
  StrictMode,
  startTransition,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  type ChartCursor,
  type ChartCursorKey,
  type ChartPointer,
  nearestPoint,
  type UseChartCursorOptions,
  useChartCursor,
} from "./use-chart-cursor.js";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];

interface PlotProps extends Partial<Omit<UseChartCursorOptions, "plotRef">> {
  name?: string;
  onCursor?: (cursor: ChartCursor) => void;
  children?: (cursor: ChartCursor) => ReactNode;
}

/** The least that a chart draws around the hook. */
function Plot({ name = "Sales", items = days, onCursor, children, ...options }: PlotProps) {
  const plotRef = useRef<HTMLDivElement>(null);
  const cursor = useChartCursor({
    items,
    plotRef,
    locate: "point",
    textAt: (index) => `${items[index]}, ${index + 1} of ${items.length}`,
    ...options,
  });
  onCursor?.(cursor);
  return (
    <div ref={plotRef} data-testid={name} {...cursor.plot}>
      <input aria-label={name} {...cursor.input} />
      {cursor.active === null ? null : (
        // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: keeps clicks from the plot, as ChartCursor says
        <div
          data-testid={`${name} tooltip`}
          data-in-use={cursor.inUse}
          data-pinned={cursor.pinned}
          onClick={(event) => event.stopPropagation()}
        >
          {items[cursor.active]}
          {cursor.pinned ? <button type="button">Open {items[cursor.active]}</button> : null}
        </div>
      )}
      {children?.(cursor)}
    </div>
  );
}

/** A part of a chart that goes to the last mark as soon as others are there, before the chart's own effects. */
function ToLast({ show, items }: { show: ChartCursor["show"]; items: string[] }) {
  useLayoutEffect(() => show(items.length - 1), [show, items]);
  return null;
}

/** Shows the last three marks. New ones are first drawn where the old ones were, so they change twice at once. */
function LastThree({ items = days, ...props }: PlotProps) {
  const [from, setFrom] = useState(0);
  useLayoutEffect(() => setFrom(items.length - 3), [items]);
  return <Plot {...props} items={items.slice(from, from + 3)} />;
}

/** Marks that are kept outside of React, as many apps keep their rows. New ones are drawn together with a key or a click. */
const store = {
  items: days,
  tell: () => {},
  listen: (listener: () => void) => {
    store.tell = listener;
    return () => {};
  },
  set: (items: string[]) => {
    store.items = items;
    store.tell();
  },
};
function StoredPlot(props: PlotProps) {
  return <Plot {...props} items={useSyncExternalStore(store.listen, () => store.items)} />;
}

/** Two charts that share their cursor, as those of a group do. */
function Group({ second = true }: { second?: boolean }) {
  const [on, setOn] = useState<{ chart: string; index: number } | null>(null);
  const share = (chart: string) => ({
    name: chart,
    followed: on && on.chart !== chart ? on.index : null,
    onActiveChange: (index: number | null) =>
      setOn((now) => {
        if (index !== null) return { chart, index };
        return now?.chart === chart ? null : now;
      }),
  });
  return (
    <>
      <Plot {...share("Sales")} />
      {second ? <Plot {...share("Costs")} /> : null}
    </>
  );
}

const plot = (name = "Sales") => screen.getByTestId(name);
const slider = (name = "Sales") => screen.getByRole("slider", { name });
const tooltip = (name = "Sales") => screen.queryByTestId(`${name} tooltip`);
/** jsdom lays nothing out, so a plot is 400px by 200px, 100px from the left and 50px from the top. */
const layOut = (name?: string) =>
  vi.spyOn(plot(name), "getBoundingClientRect").mockReturnValue(new DOMRect(100, 50, 400, 200));
const at = (x: number, y = 0, pointerType = "mouse") => ({
  clientX: 100 + x,
  clientY: 50 + y,
  pointerType,
});
const move = (x: number, y = 0) => fireEvent.pointerMove(plot(), at(x, y));
const click = (x: number, y = 0) => {
  fireEvent.pointerDown(plot(), at(x, y));
  fireEvent.click(plot(), at(x, y));
};
const tap = (x: number, y = 0) => {
  fireEvent.pointerDown(plot(), at(x, y, "touch"));
  fireEvent.pointerLeave(plot(), at(x, y, "touch"));
  fireEvent.click(plot(), at(x, y));
};
/** Whether the page kept the key: fireEvent returns false when it was prevented. */
const press = (key: string, init = {}) => fireEvent.keyDown(slider(), { key, ...init });

/** What must not compile. Never called: the typecheck reads it, and fails where an error is missing. */
export function Mistakes() {
  const plotRef = useRef<HTMLDivElement>(null);
  const textAt = (index: number) => String(index);
  // @ts-expect-error a chart has to say what a pointer means
  useChartCursor({ items: days, plotRef, textAt });
  // @ts-expect-error no such way to find a mark
  useChartCursor({ items: days, plotRef, textAt, locate: "nearest" });
  // @ts-expect-error a step gets a mark and a key, and gives a mark
  useChartCursor({ items: days, plotRef, textAt, locate: "band", step: () => "Tue" });
  // @ts-expect-error a key that no step is asked about
  const key: ChartCursorKey = "Enter";
  return key;
}

/** A drawing with one level open at a time. */
const branches: Record<string, string[]> = {
  House: ["Kitchen", "Garden", "Attic"],
  Kitchen: ["Lamp", "Oven", "Strip"],
};
function Branch() {
  const [open, setOpen] = useState("House");
  const cursor = useRef<ChartCursor | null>(null);
  return (
    <Plot
      items={branches[open] as string[]}
      start={0}
      onCursor={(next) => {
        cursor.current = next;
      }}
      onPick={(index) => {
        const name = branches[open]?.[index] as string;
        if (!branches[name]) return;
        setOpen(name);
        cursor.current?.goTo("Oven");
      }}
      step={(from, key) => {
        if (key !== "Backspace") return null;
        setOpen("House");
        cursor.current?.goTo(open);
        return from;
      }}
    />
  );
}

describe("useChartCursor", () => {
  it("makes the input a slider over the marks, that speaks in words and starts at the latest", () => {
    render(<Plot />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("dir", "ltr");
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", "4");
    expect(slider()).toHaveValue("4");
    expect(slider()).toHaveAttribute("aria-valuetext", "Fri, 5 of 5");
    expect(tooltip()).toBeNull();
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Fri");
  });

  it("begins where it is told, and again there once the reader's mark is gone", () => {
    const { rerender } = render(<Plot start={0} />);
    expect(slider()).toHaveAttribute("aria-valuetext", "Mon, 1 of 5");
    act(() => slider().focus());
    expect(tooltip()).toHaveTextContent("Mon");
    fireEvent.change(slider(), { target: { value: "3" } });
    act(() => slider().blur());
    rerender(<Plot start={1} />);
    expect(slider()).toHaveValue("3");
    rerender(<Plot start={1} items={["a", "b", "c", "d", "e"]} />);
    expect(slider()).toHaveValue("1");
  });

  it.each([null, -1, 5, 1.5, Number.NaN])("begins at the last with a start of %s", (start) => {
    render(<Plot start={start} />);
    expect(slider()).toHaveValue("4");
  });

  it("stands on its one mark, whatever is pressed", () => {
    render(<Plot items={["Mon"]} />);
    layOut();
    act(() => slider().focus());
    for (const key of ["PageUp", "PageDown", "ArrowLeft"]) press(key);
    expect(tooltip()).toHaveTextContent("Mon");
    move(399);
    expect(tooltip()).toHaveTextContent("Mon");
  });

  it("has nowhere to be without marks", () => {
    const step = vi.fn(() => 0);
    const onPick = vi.fn();
    const onActiveChange = vi.fn();
    const textAt = vi.fn(() => "");
    render(<Plot items={[]} {...{ step, onPick, onActiveChange, textAt }} followed={0} />);
    layOut();
    act(() => slider().focus());
    for (const key of ["ArrowLeft", "PageUp", "Enter"]) press(key);
    fireEvent.change(slider(), { target: { value: "0" } });
    click(200);
    tap(200);
    expect(tooltip()).toBeNull();
    expect(slider()).toHaveAttribute("max", "0");
    expect(slider()).not.toHaveAttribute("aria-valuetext");
    for (const call of [step, onPick, onActiveChange, textAt]) expect(call).not.toHaveBeenCalled();
  });

  it("finds points by rounding and bands by their box", () => {
    const { rerender } = render(<Plot />);
    layOut();
    move(149);
    expect(tooltip()).toHaveTextContent("Tue");
    move(151);
    expect(tooltip()).toHaveTextContent("Wed");
    rerender(<Plot locate="band" />);
    move(159);
    expect(tooltip()).toHaveTextContent("Tue");
    move(161);
    expect(tooltip()).toHaveTextContent("Wed");
  });

  it("asks nothing while the plot has no size", () => {
    const locate = vi.fn(() => 0);
    render(<Plot locate={locate} />);
    move(10);
    expect(locate).not.toHaveBeenCalled();
    expect(tooltip()).toBeNull();
  });

  describe("with a locate of its own", () => {
    const points = days.map((_, i) => ({ x: i * 25, y: i === 2 ? 100 : 0 }));
    const locate = (pointer: ChartPointer) => nearestPoint(pointer, points);

    it("tells it where the pointer is on the plot, and what is drawn there", () => {
      const own = vi.fn((_: ChartPointer) => 1);
      render(<Plot locate={own} />);
      layOut();
      move(30, 40);
      const pointer = own.mock.lastCall?.[0];
      expect(pointer).toMatchObject({ x: 30, y: 40, width: 400, height: 200 });
      expect(pointer?.element()).toBe(plot());
      const mark = document.createElement("i");
      const elementFromPoint = vi.fn(() => mark);
      Object.assign(document, { elementFromPoint });
      onTestFinished(() => {
        Reflect.deleteProperty(document, "elementFromPoint");
      });
      expect(pointer?.element()).toBe(mark);
      expect(elementFromPoint).toHaveBeenCalledWith(130, 90);
    });

    it("shows nothing further than 24 px from every point", () => {
      render(<Plot locate={locate} />);
      layOut();
      move(200, 177);
      expect(tooltip()).toHaveTextContent("Wed");
      move(200, 100);
      expect(tooltip()).toBeNull();
      act(() => slider().focus());
      expect(slider()).toHaveValue("4");
    });

    it("goes back to the slider's mark in an empty corner while the focus is here", () => {
      render(<Plot locate={locate} />);
      layOut();
      act(() => slider().focus());
      move(100, 5);
      expect(tooltip()).toHaveTextContent("Tue");
      move(200, 100);
      expect(tooltip()).toHaveTextContent("Fri");
      // An Escape that hid it isn't undone by a pointer over nothing.
      press("Escape");
      move(210, 100);
      expect(tooltip()).toBeNull();
    });

    it("lets go of a tapped mark when a tap finds none", () => {
      render(<Plot locate={locate} />);
      layOut();
      tap(100, 5);
      expect(tooltip()).toHaveTextContent("Tue");
      tap(200, 100);
      expect(tooltip()).toBeNull();
    });

    it.each([-1, 5, 1.5, Number.NaN])("takes %d for no mark", (answer) => {
      render(<Plot locate={() => answer} />);
      layOut();
      move(100);
      expect(tooltip()).toBeNull();
    });
  });

  describe("with a step of its own", () => {
    /** Two rows of three: 0 1 2 above 3 4 5. */
    const step = (from: number, key: ChartCursorKey) => {
      if (key === "ArrowUp") return from >= 3 ? from - 3 : from;
      if (key === "ArrowDown") return from < 3 ? from + 3 : from;
      if (key === "Control+Home") return 0;
      if (key === "Control+End") return 99;
      return null;
    };
    const items = ["a1", "a2", "a3", "b1", "b2", "b3"];

    it("goes to another group with Up and Down", () => {
      render(<Plot items={items} step={step} />);
      act(() => slider().focus());
      expect(press("ArrowUp")).toBe(false);
      expect(tooltip()).toHaveTextContent("a3");
      expect(press("ArrowUp")).toBe(false);
      expect(tooltip()).toHaveTextContent("a3");
      press("ArrowDown");
      expect(slider()).toHaveAttribute("aria-valuetext", "b3, 6 of 6");
    });

    it("leaves a key that it doesn't know to the slider", () => {
      render(<Plot items={items} step={step} />);
      act(() => slider().focus());
      expect(press("ArrowLeft")).toBe(true);
      expect(press("PageDown")).toBe(false);
      expect(tooltip()).toHaveTextContent("b2");
    });

    it("hears Control and Command with Home and End, and stays inside the marks", () => {
      render(<Plot items={items} step={step} />);
      act(() => slider().focus());
      press("Home", { ctrlKey: true });
      expect(tooltip()).toHaveTextContent("a1");
      press("End", { metaKey: true });
      expect(tooltip()).toHaveTextContent("b3");
    });

    it("isn't asked about the browser's own keys, and hears every one of its", () => {
      const heard = vi.fn((_: number, _key: ChartCursorKey) => null);
      render(<Plot items={items} step={heard} />);
      act(() => slider().focus());
      press("ArrowLeft", { altKey: true });
      press("ArrowLeft", { ctrlKey: true });
      press("ArrowLeft", { metaKey: true });
      for (const key of ["a", "Enter", "Tab", "Escape", "constructor"]) press(key);
      expect(heard).not.toHaveBeenCalled();
      const keys = [
        ...["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"],
        ...["PageUp", "PageDown", "Backspace"],
      ];
      for (const key of keys) press(key);
      expect(heard.mock.calls.map(([, key]) => key)).toEqual(keys);
    });

    it("doesn't bring a hidden tooltip back with a Backspace that goes nowhere", () => {
      render(<Plot items={items} step={step} />);
      act(() => slider().focus());
      press("Escape");
      expect(press("Backspace")).toBe(true);
      expect(tooltip()).toBeNull();
    });
  });

  describe("with a Backspace that the chart has a use for", () => {
    // There are browsers that go back a page with it.
    it("keeps it from the browser when the answer is the same mark, and shows nothing for it", () => {
      const onCursor = vi.fn();
      render(<Plot step={(from) => from} onCursor={onCursor} />);
      act(() => slider().focus());
      press("Escape");
      expect(press("Backspace")).toBe(false);
      expect(tooltip()).toBeNull();
      // Another key brings the tooltip back where it is.
      expect(press("ArrowUp")).toBe(false);
      expect(tooltip()).not.toBeNull();
    });

    it("goes to the mark that `goTo` has asked for before it", () => {
      render(<Branch />);
      act(() => slider().focus());
      press("Enter");
      expect(tooltip()).toHaveTextContent("Oven");
      expect(press("Backspace")).toBe(false);
      expect(tooltip()).toHaveTextContent("Kitchen");
      // At the top it stays.
      expect(press("Backspace")).toBe(false);
      expect(tooltip()).toHaveTextContent("Kitchen");
    });
  });

  it("leaves a key alone that something else in the chart has used", () => {
    const step = vi.fn(() => 0);
    render(
      <div onKeyDownCapture={(event) => event.shiftKey && event.preventDefault()}>
        <Plot step={step} />
      </div>,
    );
    act(() => slider().focus());
    press("ArrowLeft", { shiftKey: true });
    expect(step).not.toHaveBeenCalled();
    expect(tooltip()).toHaveTextContent("Fri");
  });

  describe("picking a mark", () => {
    it("picks the slider's mark with Enter and Space, once for each press", () => {
      const onPick = vi.fn();
      render(<Plot onPick={onPick} />);
      act(() => slider().focus());
      fireEvent.change(slider(), { target: { value: "1" } });
      expect(press("Enter")).toBe(false);
      expect(press("Enter", { repeat: true })).toBe(false);
      expect(onPick).toHaveBeenCalledExactlyOnceWith(1);
      expect(press(" ")).toBe(false);
      expect(onPick).toHaveBeenCalledTimes(2);
    });

    it("leaves Enter alone where nothing can be picked", () => {
      render(<Plot />);
      act(() => slider().focus());
      expect(press("Enter")).toBe(true);
    });

    it("picks what a mouse clicks, and the keyboard goes on from there", () => {
      const onPick = vi.fn();
      render(<Plot onPick={onPick} />);
      layOut();
      move(100);
      click(100);
      expect(onPick).toHaveBeenCalledExactlyOnceWith(1);
      fireEvent.pointerLeave(plot(), at(500));
      expect(tooltip()).toBeNull();
      act(() => slider().focus());
      expect(tooltip()).toHaveTextContent("Tue");
    });

    it("doesn't take a drag, or a click that something else has used, for a pick", () => {
      const onPick = vi.fn();
      render(<Plot onPick={onPick} />);
      layOut();
      fireEvent.pointerDown(plot(), at(100));
      fireEvent.click(plot(), at(104));
      expect(onPick).not.toHaveBeenCalled();
      fireEvent.pointerDown(plot(), at(100));
      fireEvent.click(plot(), at(103));
      expect(onPick).toHaveBeenCalledTimes(1);
      const click = new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 200 });
      click.preventDefault();
      fireEvent(plot(), click);
      expect(onPick).toHaveBeenCalledTimes(1);
    });

    it("only shows the mark with the first tap, and picks it with the second", () => {
      const onPick = vi.fn();
      render(<Plot onPick={onPick} />);
      layOut();
      tap(100);
      expect(tooltip()).toHaveTextContent("Tue");
      expect(onPick).not.toHaveBeenCalled();
      tap(200);
      expect(onPick).not.toHaveBeenCalled();
      tap(200);
      expect(onPick).toHaveBeenCalledExactlyOnceWith(2);
    });
  });

  describe("pinned", () => {
    it("keeps its mark while the pointer goes on, until the same click again", () => {
      render(<Plot pinnable />);
      layOut();
      move(100);
      expect(tooltip()).toHaveAttribute("data-pinned", "false");
      click(100);
      expect(tooltip()).toHaveAttribute("data-pinned", "true");
      move(300);
      fireEvent.pointerLeave(plot(), at(500));
      expect(tooltip()).toHaveTextContent("Tue");
      click(300);
      expect(tooltip()).toHaveTextContent("Thu");
      expect(tooltip()).toHaveAttribute("data-pinned", "true");
      click(300);
      expect(tooltip()).toHaveAttribute("data-pinned", "false");
      fireEvent.pointerLeave(plot(), at(500));
      expect(tooltip()).toBeNull();
    });

    it("is let go by a press elsewhere, and not by one in the tooltip", () => {
      render(<Plot pinnable />);
      layOut();
      click(100);
      const open = screen.getByRole("button", { name: "Open Tue" });
      fireEvent.pointerDown(open, at(300));
      fireEvent.click(open, at(300));
      expect(tooltip()).toHaveTextContent("Tue");
      fireEvent.pointerDown(document.body);
      expect(tooltip()).toBeNull();
      move(300);
      expect(tooltip()).toHaveAttribute("data-pinned", "false");
    });

    it("lets the focus go into it from the slider, and gives it back on Escape", () => {
      render(<Plot pinnable />);
      act(() => slider().focus());
      press("Enter");
      const open = screen.getByRole("button", { name: "Open Fri" });
      act(() => open.focus());
      expect(tooltip()).not.toBeNull();
      expect(fireEvent.keyDown(open, { key: "Escape" })).toBe(false);
      expect(tooltip()).toBeNull();
      expect(slider()).toHaveFocus();
      press("Enter");
      expect(tooltip()).toHaveAttribute("data-pinned", "true");
      press("Enter");
      expect(tooltip()).toHaveAttribute("data-pinned", "false");
    });

    it("pins with a tap, and a scroll that starts on it doesn't close it", () => {
      render(<Plot pinnable />);
      layOut();
      tap(100);
      expect(tooltip()).toHaveAttribute("data-pinned", "true");
      fireEvent.pointerDown(plot(), at(300, 0, "touch"));
      fireEvent.pointerCancel(plot(), at(300, 0, "touch"));
      expect(tooltip()).toHaveTextContent("Tue");
    });

    it("goes with its mark, and closes when that is gone", () => {
      const { rerender } = render(<Plot pinnable />);
      layOut();
      click(100);
      rerender(<Plot pinnable items={["Tue", "Wed", "Thu"]} />);
      expect(tooltip()).toHaveTextContent("Tue");
      rerender(<Plot pinnable items={["Wed", "Thu"]} />);
      expect(tooltip()).toBeNull();
      move(0);
      expect(tooltip()).toHaveAttribute("data-pinned", "false");
    });
  });

  describe("when the marks change", () => {
    it("stays on the reader's mark while they are on it, as rows come and go at both ends", () => {
      const { rerender } = render(<Plot />);
      act(() => slider().focus());
      fireEvent.change(slider(), { target: { value: "2" } });
      rerender(<Plot items={["Tue", "Wed", "Thu", "Fri", "Sat"]} />);
      expect(tooltip()).toHaveTextContent("Wed");
      expect(slider()).toHaveValue("1");
      // Without it, the reader stays at the same place in the row.
      rerender(<Plot items={["Sun", "Mon", "Tue"]} />);
      expect(tooltip()).toHaveTextContent("Mon");
    });

    it("stays on the mark that it shows when rows get shorter and then longer", () => {
      const { rerender } = render(<Plot />);
      act(() => slider().focus());
      rerender(<Plot items={["a", "b"]} />);
      expect(tooltip()).toHaveTextContent("b");
      rerender(<Plot items={["c", "d", "e", "f", "g"]} />);
      expect(tooltip()).toHaveTextContent("d");
    });

    it("comes back to the reader's mark after an empty spell", () => {
      const { rerender } = render(<Plot />);
      act(() => slider().focus());
      fireEvent.change(slider(), { target: { value: "1" } });
      act(() => slider().blur());
      rerender(<Plot items={[]} />);
      rerender(<Plot items={["Sun", ...days]} />);
      act(() => slider().focus());
      expect(tooltip()).toHaveTextContent("Tue");
    });

    it("isn't confused by the same ids in a new array", () => {
      const { rerender } = render(<Plot />);
      act(() => slider().focus());
      fireEvent.change(slider(), { target: { value: "1" } });
      act(() => slider().blur());
      rerender(<Plot items={[...days]} />);
      expect(slider()).toHaveValue("1");
    });
  });

  describe("when the marks change together with what the reader does", () => {
    const later = ["Tue", "Wed", "Thu", "Fri", "Sat"];
    const step = (to: string) => fireEvent.change(slider(), { target: { value: to } });

    it("goes on with an arrow key from the mark that it was on", () => {
      store.items = days;
      render(<StoredPlot />);
      act(() => slider().focus());
      step("1");
      act(() => {
        store.set(later);
        step("2");
      });
      expect(tooltip()).toHaveTextContent("Wed");
      expect(slider()).toHaveValue("1");
    });

    it("pins what a click is on, and not what was pinned before", () => {
      store.items = days;
      render(<StoredPlot pinnable />);
      layOut();
      click(100);
      expect(tooltip()).toHaveTextContent("Tue");
      act(() => {
        store.set(later);
        click(300);
      });
      expect(tooltip()).toHaveTextContent("Thu");
      expect(tooltip()).toHaveAttribute("data-pinned", "true");
    });

    it("goes where a list beside the chart or an id sends it", () => {
      store.items = days;
      let cursor: ChartCursor | undefined;
      const onCursor = (next: ChartCursor) => {
        cursor = next;
      };
      render(<StoredPlot onCursor={onCursor} />);
      act(() => cursor?.show(1));
      act(() => {
        store.set(later);
        cursor?.show(3);
      });
      expect(tooltip()).toHaveTextContent("Thu");
      act(() => {
        store.set(days);
        cursor?.goTo("Fri");
      });
      expect(tooltip()).toHaveTextContent("Fri");
    });

    it("goes there also when something else is drawn first", () => {
      store.items = days;
      let cursor: ChartCursor | undefined;
      const onCursor = (next: ChartCursor) => {
        cursor = next;
      };
      render(<StoredPlot onCursor={onCursor} />);
      act(() => cursor?.show(1));
      act(() => {
        startTransition(() => cursor?.show(3));
        flushSync(() => store.set([...days]));
        store.set(later);
      });
      expect(tooltip()).toHaveTextContent("Thu");
    });

    it("goes to the one of the new marks that a part of the chart asks for right then", () => {
      const toLast = (items: string[]) => (
        <Plot items={items}>{({ show }) => <ToLast show={show} items={items} />}</Plot>
      );
      const { rerender } = render(toLast(days));
      expect(tooltip()).toHaveTextContent("Fri");
      rerender(toLast(later));
      expect(tooltip()).toHaveTextContent("Sat");
    });
  });

  describe("with a pointer at rest while the marks change", () => {
    const later = ["Tue", "Wed", "Thu", "Fri", "Sat"];

    it("stays at its place among the marks, whichever stands there", () => {
      const { rerender } = render(<Plot />);
      layOut();
      move(100);
      expect(tooltip()).toHaveTextContent("Tue");
      rerender(<Plot items={later} />);
      expect(tooltip()).toHaveTextContent("Wed");
    });

    it("stays on its mark with holds, until that is gone for good", () => {
      let cursor: ChartCursor | undefined;
      const holding = (items: string[]) => (
        <Plot
          holds
          items={items}
          onCursor={(next) => {
            cursor = next;
          }}
        />
      );
      const { rerender } = render(holding(days));
      layOut();
      move(100);
      rerender(holding(later));
      expect(tooltip()).toHaveTextContent("Tue");
      expect(cursor?.byPointer).toBe(true);
      rerender(holding(later.slice(1)));
      expect(tooltip()).toBeNull();
      expect(cursor?.byPointer).toBe(false);
      // It would come back where the pointer has long been elsewhere.
      rerender(holding(days));
      expect(tooltip()).toBeNull();
      move(101);
      expect(tooltip()).toHaveTextContent("Tue");
    });

    it("is with holds on the mark of a move that is drawn together with other marks", () => {
      const { rerender } = render(<Plot holds />);
      layOut();
      move(0);
      act(() => {
        move(400);
        rerender(<Plot holds items={["Thu", "Fri"]} />);
      });
      expect(tooltip()).toHaveTextContent("Fri");
      // The marks it moves over are the new ones.
      move(0);
      expect(tooltip()).toHaveTextContent("Thu");
    });

    it("stays on its mark when it is told to hold it, until it moves again", () => {
      let cursor: ChartCursor | undefined;
      const onCursor = (next: ChartCursor) => {
        cursor = next;
      };
      const { rerender } = render(<Plot onCursor={onCursor} />);
      layOut();
      act(() => cursor?.hold());
      expect(tooltip()).toBeNull();
      move(100);
      act(() => cursor?.hold());
      rerender(<Plot onCursor={onCursor} items={later} />);
      expect(tooltip()).toHaveTextContent("Tue");
      expect(cursor?.byPointer).toBe(true);
      // From here on it is at its place among the marks again.
      move(101);
      expect(tooltip()).toHaveTextContent("Wed");
      rerender(<Plot onCursor={onCursor} />);
      expect(tooltip()).toHaveTextContent("Tue");
      // Also on the mark of a move that isn't drawn yet.
      act(() => {
        move(300);
        cursor?.hold();
        rerender(<Plot onCursor={onCursor} items={later} />);
      });
      expect(tooltip()).toHaveTextContent("Thu");
    });

    it("takes with holds one of several that stand side by side, and none that stand apart", () => {
      const { rerender } = render(<Plot holds items={["a", "b", "c", "c"]} />);
      layOut();
      move(267);
      rerender(<Plot holds items={["c", "c", "d", "e"]} />);
      expect(tooltip()).toHaveTextContent("c");
      // Nobody knows which of these it was.
      rerender(<Plot holds items={["c", "d", "e", "c"]} />);
      expect(tooltip()).toBeNull();
    });

    it("draws nothing while it moves about on one mark", () => {
      const drawn = vi.fn();
      render(<Plot onCursor={drawn} />);
      layOut();
      // React draws once more after a change before it lets equal ones go by.
      for (const x of [100, 101]) move(x);
      drawn.mockClear();
      for (const x of [102, 103, 104]) move(x);
      expect(drawn).not.toHaveBeenCalled();
    });
  });

  describe("sent to a mark by its id", () => {
    it("goes there when the marks have it, and back", () => {
      render(<Branch />);
      act(() => slider().focus());
      press("Enter");
      expect(tooltip()).toHaveTextContent("Oven");
      fireEvent.change(slider(), { target: { value: "2" } });
      expect(tooltip()).toHaveTextContent("Strip");
      press("Backspace");
      expect(tooltip()).toHaveTextContent("Kitchen");
    });

    it("goes at once to one that is there, and forgets one that never came when the reader moves", () => {
      let cursor: ChartCursor | undefined;
      const onCursor = (next: ChartCursor) => {
        cursor = next;
      };
      const { rerender } = render(<Plot onCursor={onCursor} />);
      act(() => slider().focus());
      act(() => cursor?.goTo("Tue"));
      expect(tooltip()).toHaveTextContent("Tue");
      act(() => cursor?.goTo("Sun"));
      expect(tooltip()).toHaveTextContent("Tue");
      fireEvent.change(slider(), { target: { value: "3" } });
      rerender(<Plot items={[...days, "Sat", "Sun"]} onCursor={onCursor} />);
      expect(tooltip()).toHaveTextContent("Thu");
    });
  });

  it("goes to a mark by its id also when the marks change twice at once", () => {
    let cursor: ChartCursor | undefined;
    const onCursor = (next: ChartCursor) => {
      cursor = next;
    };
    const { rerender } = render(<LastThree onCursor={onCursor} />);
    act(() => slider().focus());
    act(() => cursor?.goTo("Sat"));
    rerender(<LastThree onCursor={onCursor} items={["Wed", "Thu", "Fri", "Sat", "Sun", "Mon"]} />);
    expect(tooltip()).toHaveTextContent("Sat");
  });

  it("goes on from the mark whose id was kept while the plot was away", () => {
    const place = { current: null as string | null };
    const { rerender } = render(<Plot key="a" place={place} />);
    fireEvent.change(slider(), { target: { value: "1" } });
    rerender(<Plot key="b" place={place} />);
    expect(slider()).toHaveValue("1");
    expect(tooltip()).toBeNull();
  });

  describe("shown by something else on the page", () => {
    const withCursor = (props: PlotProps = {}) => {
      const seen: ChartCursor[] = [];
      render(<Plot {...props} onCursor={(cursor) => seen.push(cursor)} />);
      return { seen, now: () => seen.at(-1) as ChartCursor };
    };

    it("shows and hides a mark without taking the focus", () => {
      const { now, seen } = withCursor();
      act(() => now().show(1));
      expect(tooltip()).toHaveTextContent("Tue");
      expect(document.body).toHaveFocus();
      act(() => now().hide());
      expect(tooltip()).toBeNull();
      expect(new Set(seen.map(({ show }) => show)).size).toBe(1);
      expect(new Set(seen.map(({ hide }) => hide)).size).toBe(1);
      expect(new Set(seen.map(({ hold }) => hold)).size).toBe(1);
    });

    it("takes a mark past the last for the last, and what is no mark for nothing", () => {
      const { now } = withCursor();
      for (const index of [-1, 0.5, Number.NaN]) act(() => now().show(index));
      expect(tooltip()).toBeNull();
      act(() => now().show(99));
      expect(tooltip()).toHaveTextContent("Fri");
    });

    it("keeps one Escape until it is hidden, however often it is shown", () => {
      const { now } = withCursor();
      const pressEscape = () => fireEvent.keyDown(document.body, { key: "Escape" });
      act(() => now().show(1));
      expect(pressEscape()).toBe(false);
      act(() => now().show(2));
      expect(pressEscape()).toBe(true);
      act(() => now().hide());
      act(() => now().show(1));
      expect(pressEscape()).toBe(false);
    });
  });

  describe("in a group", () => {
    it("moves the cursor of the other charts, without the focus and without their sliders speaking", () => {
      render(<Group />);
      act(() => slider("Sales").focus());
      fireEvent.change(slider("Sales"), { target: { value: "1" } });
      expect(tooltip("Costs")).toHaveTextContent("Tue");
      expect(tooltip("Costs")).toHaveAttribute("data-in-use", "false");
      expect(tooltip("Sales")).toHaveAttribute("data-in-use", "true");
      expect(slider("Sales")).toHaveFocus();
      expect(slider("Costs")).toHaveAttribute("aria-valuetext", "Fri, 5 of 5");
      act(() => slider("Sales").blur());
      expect(tooltip("Costs")).toBeNull();
    });

    it("goes back to the others' mark, or to its own, whoever is used", () => {
      render(<Group />);
      layOut("Sales");
      layOut("Costs");
      act(() => slider("Sales").focus());
      fireEvent.pointerMove(plot("Costs"), at(100));
      expect(tooltip("Costs")).toHaveTextContent("Tue");
      expect(tooltip("Costs")).toHaveAttribute("data-in-use", "true");
      // The one with the focus keeps its own mark.
      expect(tooltip("Sales")).toHaveTextContent("Fri");
    });

    it("starts the slider on the mark that shows", () => {
      render(<Plot followed={2} />);
      expect(tooltip()).toHaveTextContent("Wed");
      act(() => slider().focus());
      expect(slider()).toHaveValue("2");
      expect(tooltip()).toHaveAttribute("data-in-use", "true");
    });

    it("starts on the others' mark also after its own has gone while it showed", () => {
      const { rerender } = render(<Plot pinnable />);
      layOut();
      click(100);
      rerender(<Plot pinnable items={["a", "b", "c"]} followed={1} />);
      expect(tooltip()).toHaveTextContent("b");
      act(() => slider().focus());
      expect(slider()).toHaveValue("1");
    });

    it("shows nothing for a mark that it hasn't, and keeps no Escape for the others'", () => {
      const { rerender } = render(<Plot followed={5} />);
      expect(tooltip()).toBeNull();
      rerender(<Plot followed={-1} />);
      expect(tooltip()).toBeNull();
      rerender(<Plot followed={1} />);
      expect(tooltip()).not.toBeNull();
      expect(fireEvent.keyDown(document.body, { key: "Escape" })).toBe(true);
    });

    it("says which mark it is on, again when that is another at the same place, and when it goes", () => {
      const onActiveChange = vi.fn();
      const { rerender, unmount } = render(<Plot onActiveChange={onActiveChange} />, {
        wrapper: StrictMode,
      });
      layOut();
      expect(onActiveChange).not.toHaveBeenCalled();
      move(100);
      move(102);
      expect(onActiveChange.mock.calls).toEqual([[1]]);
      rerender(
        <Plot onActiveChange={onActiveChange} items={["Sat", "Sun", "Mon", "Tue", "Wed"]} />,
      );
      expect(onActiveChange.mock.calls).toEqual([[1], [1]]);
      unmount();
      expect(onActiveChange.mock.calls).toEqual([[1], [1], [null]]);
    });

    it("leaves no cursor behind when a chart goes away under the pointer", () => {
      const { rerender } = render(<Group />);
      layOut("Costs");
      fireEvent.pointerMove(plot("Costs"), at(100));
      expect(tooltip("Sales")).toHaveTextContent("Tue");
      rerender(<Group second={false} />);
      expect(tooltip("Sales")).toBeNull();
    });
  });

  it("leaves no listener behind when it unmounts while a finger is down", () => {
    const counts = new Map<string, number>();
    for (const target of [window, document]) {
      const { addEventListener, removeEventListener } = target;
      vi.spyOn(target, "addEventListener").mockImplementation((...args: unknown[]) => {
        counts.set(String(args[0]), (counts.get(String(args[0])) ?? 0) + 1);
        Reflect.apply(addEventListener, target, args);
      });
      vi.spyOn(target, "removeEventListener").mockImplementation((...args: unknown[]) => {
        counts.set(String(args[0]), (counts.get(String(args[0])) ?? 0) - 1);
        Reflect.apply(removeEventListener, target, args);
      });
    }
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    const { unmount } = render(<Plot />);
    layOut();
    fireEvent.pointerDown(plot(), at(100, 0, "touch"));
    expect(counts.get("keydown")).toBe(1);
    expect(counts.get("pointerdown")).toBe(1);
    unmount();
    for (const type of ["keydown", "pointerdown", "focusin"]) expect(counts.get(type)).toBe(0);
  });

  it("keeps the mark of somebody who was on the server's slider before the script", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.createElement("div");
    host.innerHTML = renderToString(<Plot />);
    document.body.append(host);
    const input = slider() as HTMLInputElement;
    input.focus();
    input.value = "1";
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(host, <Plot />);
    });
    onTestFinished(() => {
      act(() => root?.unmount());
      host.remove();
      error.mockRestore();
    });
    expect(tooltip()).toHaveTextContent("Tue");
    expect(error).not.toHaveBeenCalled();
  });

  it("follows a pointer over 10,000 marks in a few milliseconds", () => {
    const items = Array.from({ length: 10_000 }, (_, i) => `Row ${i}`);
    render(<Plot items={items} />);
    layOut();
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 10; i++) {
      const start = performance.now();
      move(i * 40);
      best = Math.min(best, performance.now() - start);
    }
    expect(tooltip()).toHaveTextContent("Row 8999");
    expect(best).toBeLessThan(50);
  });
});

describe("nearestPoint", () => {
  const plotted = { width: 400, height: 200 };

  it("measures in pixels, not in percent", () => {
    // 5% is 20px across and 10px down.
    const points = [
      { x: 45, y: 50 },
      { x: 50, y: 56 },
    ];
    expect(nearestPoint({ ...plotted, x: 200, y: 100 }, points)).toBe(1);
  });

  it("counts a point at its reach and none beyond", () => {
    const points = [{ x: 0, y: 0 }];
    expect(nearestPoint({ ...plotted, x: 24, y: 0 }, points)).toBe(0);
    expect(nearestPoint({ ...plotted, x: 24.1, y: 0 }, points)).toBeNull();
    expect(nearestPoint({ ...plotted, x: 30, y: 40 }, points, 50)).toBe(0);
    expect(nearestPoint({ ...plotted, x: 0, y: 0 }, points, 0)).toBe(0);
  });

  it("takes the first of several on one place, and passes over marks without one", () => {
    const same = { x: 50, y: 50 };
    const points = [null, { x: Number.NaN, y: 50 }, same, same];
    expect(nearestPoint({ ...plotted, x: 201, y: 100 }, points)).toBe(2);
    expect(nearestPoint({ ...plotted, x: 201, y: 100 }, [])).toBeNull();
    expect(nearestPoint({ ...plotted, x: 201, y: 100 }, [null])).toBeNull();
  });

  it("finds one of 100,000 in a few milliseconds", () => {
    const points = Array.from({ length: 100_000 }, (_, i) => ({ x: i / 1000, y: i % 100 }));
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      // Point 50,020 is at 50.02% and 20%.
      expect(nearestPoint({ ...plotted, x: 200.08, y: 40 }, points)).toBe(50_020);
      best = Math.min(best, performance.now() - start);
    }
    expect(best).toBeLessThan(50);
  });
});

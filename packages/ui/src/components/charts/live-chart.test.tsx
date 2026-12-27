import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { Profiler, StrictMode, useSyncExternalStore } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { LiveChart, type LiveChartProps, useLiveRows } from "./live-chart.js";

interface Row {
  time: number;
  load: number | null;
}
const start = Date.UTC(2026, 11, 9, 14);
const row = (second: number, load: number | null = 40 + ((second * 37) % 23)): Row => ({
  time: start + second * 1000,
  load,
});
const rowsTo = (second: number, from = second - 65) =>
  Array.from({ length: second - from + 1 }, (_, i) => row(from + i));

const chart = (props: Partial<LiveChartProps<Row>> = {}) => (
  <LiveChart
    data={rowsTo(0)}
    index="time"
    series={[{ key: "load", label: "Load" }]}
    min={0}
    max={100}
    label="Server load"
    locale="en-US"
    {...props}
  />
);
/** Rows that are kept outside of React, as many apps do. */
const store = {
  rows: [] as Row[],
  tell: () => {},
  listen: (listener: () => void) => {
    store.tell = listener;
    return () => {};
  },
};
function FromStore() {
  const data = useSyncExternalStore(store.listen, () => store.rows);
  return chart({ data, window: 20_000, animate: "none" });
}
const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot="live-chart-${name}"]`);
const texts = (name: string) =>
  [...document.querySelectorAll(`[data-slot="live-chart-${name}"]`)].map((one) => one.textContent);
/** In pieces, since React draws at the end of each. */
const pass = async (ms: number) => {
  for (let left = ms; left > 0; left -= 100) {
    await act(() => vi.advanceTimersByTimeAsync(Math.min(100, left)));
  }
};
const shift = () => Number.parseFloat(slot("layer")?.style.translate || "0");
const path = () => slot("path")?.getAttribute("d") ?? "";
/** The ends of the line's pieces, and where each is by now, with the layer's own shift. */
const points = () =>
  [...path().matchAll(/(?:M|L| )(-?[\d.]+) (-?[\d.]+)(?=[CML]|$)/g)].map(([, x, y]) => ({
    x: Number(x) + shift(),
    y: Number(y),
  }));
const hidePage = (hidden: boolean) =>
  act(() => {
    Object.defineProperty(document, "visibilityState", {
      value: hidden ? "hidden" : "visible",
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });

beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2026, 11, 24) });
});
afterEach(() => {
  vi.useRealTimers();
  setReducedMotion(false);
  Reflect.deleteProperty(document, "visibilityState");
});

describe("useLiveRows", () => {
  it("draws 500 messages of one second at most five times, and forgets the oldest", async () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useLiveRows<Row>({ maxRows: 300 });
    });
    const { push } = result.current;
    renders = 0;
    for (let i = 0; i < 500; i++) {
      act(() => push(row(i)));
      await pass(2);
    }
    expect(renders).toBeLessThanOrEqual(5);
    await pass(250);
    expect(result.current.rows).toHaveLength(300);
    expect(result.current.rows[299]).toEqual(row(499));
    expect(result.current.push).toBe(push);
  });

  it("takes a list, shows the first at once, and empties", async () => {
    const { result } = renderHook(() => useLiveRows<Row>({ initialRows: [row(0)] }), {
      wrapper: StrictMode,
    });
    act(() => result.current.push([row(1), row(2)]));
    expect(result.current.rows).toHaveLength(3);
    act(() => {
      result.current.push(row(3));
      result.current.clear();
    });
    await pass(500);
    expect(result.current.rows).toEqual([]);
  });
});

describe("LiveChart", () => {
  it("glides on between rows without a jump", async () => {
    // One row that no other is as high as, to follow from picture to picture.
    const marked = (to: number) =>
      rowsTo(to, -65).map((one) => (one.time === start - 20_000 ? { ...one, load: 77.7 } : one));
    const target = () => points().find(({ y }) => Math.abs(y - 22.3) < 0.01)?.x;
    const { rerender } = render(chart({ data: marked(0) }));
    const seen: number[] = [];
    let second = 0;
    for (let i = 0; i < 100; i++) {
      await pass(100);
      if (i % 10 === 9) rerender(chart({ data: marked(++second) }));
      seen.push(target() ?? Number.NaN);
    }
    const steps = seen.slice(1).map((x, i) => (seen[i] as number) - x);
    // A tenth of a second is a sixth of a percent of a minute.
    for (const step of steps) {
      expect(step).toBeGreaterThan(0.05);
      expect(step).toBeLessThan(0.3);
    }
    expect((seen[0] as number) - (seen[99] as number)).toBeCloseTo((9.9 / 60) * 100, 0);
  });

  it("never moves what is drawn when a row comes", () => {
    const { rerender } = render(chart({ animate: "change" }));
    const visible = (d: string) =>
      d.split("C").filter((piece) => Number(piece.trim().split(" ").at(-2)) <= 100);
    const before = visible(path());
    rerender(chart({ data: rowsTo(1, -65) }));
    expect(before.length).toBeGreaterThan(50);
    expect(visible(path())).toEqual(before);
  });

  it("holds the window, counts what comes, and goes on", async () => {
    const onPausedChange = vi.fn();
    const { rerender } = render(chart({ onPausedChange }));
    await pass(1000);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(onPausedChange).toHaveBeenCalledWith(true);
    const held = points();
    rerender(chart({ data: rowsTo(12, -10) }));
    await pass(3000);
    expect(points()).toEqual(held);
    expect(texts("missed")).toEqual(["12 new"]);
    expect(texts("status")).toEqual(["Paused"]);
    // Every row is in the table, to look closer.
    expect(screen.getAllByRole("row").length).toBeGreaterThan(50);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(texts("missed")).toEqual([]);
    expect(texts("status")).toEqual(["Live"]);
    expect(points()).not.toEqual(held);
  });

  it("says that nothing comes any more, and that it goes on", async () => {
    const { rerender } = render(chart());
    await pass(9000);
    expect(slot("status")).toHaveTextContent("Live");
    await pass(4000);
    expect(slot("status")).toHaveTextContent("No new data · 13s ago");
    expect(document.querySelector("figure")).toHaveAttribute("data-state", "stale");
    expect(
      screen.getByText("No new data", { selector: "[role=status], [aria-live]" }),
    ).toBeTruthy();
    const stopped = points();
    await pass(2000);
    expect(points()).toEqual(stopped);
    expect(slot("status")).toHaveTextContent("15s ago");
    rerender(chart({ data: rowsTo(15) }));
    expect(slot("status")).toHaveTextContent(/^Live$/);
  });

  it("doesn't say that it goes on when a silent chart is held or emptied", async () => {
    const said = () => slot("bar")?.lastElementChild?.textContent;
    const { rerender } = render(chart({ staleAfter: 1000 }));
    await pass(2000);
    expect(said()).toBe("No new data");
    await pass(6000);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    await pass(1000);
    expect(said()).toBe("");
    // Nothing new came meanwhile, so there is nothing to say either.
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await pass(1000);
    expect(said()).toBe("");
    rerender(chart({ staleAfter: 1000, data: rowsTo(9) }));
    await pass(700);
    expect(said()).toBe("Live again");
  });

  it("has a pulse only where something moves", () => {
    const { rerender } = render(chart());
    expect(slot("pulse")).toBeInTheDocument();
    rerender(chart({ animate: "none" }));
    expect(slot("pulse")).toBeNull();
  });

  it("is stale from the start for a feed that is known to be down", () => {
    const html = renderToString(chart({ staleAfter: 0 }));
    expect(html).toContain("No new data");
    expect(html).not.toContain('live-chart-pulse"');
  });

  it("draws nothing in a hidden tab or out of view, and catches up at once", async () => {
    const drawn = vi.fn();
    const tree = (to: number) => (
      <Profiler id="chart" onRender={drawn}>
        {chart({ data: rowsTo(to, -65), staleAfter: 60_000 })}
      </Profiler>
    );
    const { rerender } = render(tree(0));
    await pass(500);
    hidePage(true);
    const before = document.body.innerHTML;
    for (let second = 1; second <= 20; second++) {
      await pass(1000);
      rerender(tree(second));
    }
    expect(document.body.innerHTML).toBe(before);
    hidePage(false);
    // The newest rows wait behind the edge, as they do while one looks.
    expect(points().at(-1)?.x).toBeGreaterThan(100);
    expect(points().at(-1)?.x).toBeLessThan(105);

    act(() => triggerIntersection(document.querySelector("figure") as Element, false));
    drawn.mockClear();
    await pass(5000);
    expect(drawn).not.toHaveBeenCalled();
  });

  it("moves in steps with reduced motion", async () => {
    setReducedMotion(true);
    const { rerender } = render(chart());
    const before = path();
    await pass(900);
    expect(path()).toBe(before);
    expect(shift()).toBe(0);
    rerender(chart({ data: rowsTo(1) }));
    expect(path()).not.toBe(before);
    expect(points().at(-1)?.x).toBe(100);
  });

  it("leaves a gap where rows are missing, and bridges a single missing value", () => {
    const data = [...rowsTo(-30, -60), ...rowsTo(0, -20)];
    const { rerender } = render(chart({ data }));
    expect(path().match(/M/g)).toHaveLength(2);
    rerender(chart({ data: rowsTo(0).map((one, i) => (i === 40 ? { ...one, load: null } : one)) }));
    expect(path().match(/M/g)).toHaveLength(1);
    rerender(chart({ data, maxGap: 60_000 }));
    expect(path().match(/M/g)).toHaveLength(1);
  });

  it("puts late rows in their place", () => {
    render(chart({ data: rowsTo(0) }));
    const before = path();
    document.body.innerHTML = "";
    render(chart({ data: [...rowsTo(0)].reverse() }));
    expect(path()).toBe(before);
  });

  it("walks the rows with the keyboard, which stay on their row", async () => {
    const { rerender } = render(chart());
    const slider = screen.getByRole("slider", { name: "Server load" });
    act(() => slider.focus());
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    fireEvent.change(slider, { target: { value: "20" } });
    const said = slider.getAttribute("aria-valuetext");
    expect(said).toMatch(/PM: Load \d+$/);
    rerender(chart({ data: rowsTo(5) }));
    await pass(3000);
    expect(slider).toHaveAttribute("aria-valuetext", said);
    expect(slot("guide")).toBeInTheDocument();
  });

  it("comes back from a hidden tab on the row where the reader was, by keyboard or by mouse", async () => {
    const box = new DOMRect(0, 0, 400, 200);
    const sized = vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(box);
    const said = () => screen.getByRole("slider").getAttribute("aria-valuetext");
    const { rerender } = render(chart());
    let second = 0;
    const away = async (seconds: number) => {
      hidePage(true);
      for (let i = 0; i < seconds; i++) {
        await pass(1000);
        rerender(chart({ data: rowsTo(++second) }));
      }
      hidePage(false);
    };
    act(() => screen.getByRole("slider").focus());
    fireEvent.change(screen.getByRole("slider"), { target: { value: "50" } });
    const byKey = said();
    expect(byKey).toMatch(/1:59:48 PM: Load \d+$/);
    await away(30);
    expect(said()).toBe(byKey);

    act(() => screen.getByRole("slider").blur());
    fireEvent.pointerMove(slot("view") as HTMLElement, { clientX: 380, pointerType: "mouse" });
    const byMouse = said();
    expect(byMouse).toMatch(/2:00:25 PM: Load \d+$/);
    await away(40);
    expect(said()).toBe(byMouse);
    expect(slot("guide")).toBeInTheDocument();
    sized.mockRestore();
  });

  describe("a pointer that rests", () => {
    const title = () => document.querySelector("[data-slot=chart-tooltip-title]")?.textContent;
    const view = () => slot("view") as HTMLElement;
    const point = (clientX: number) =>
      fireEvent.pointerMove(view(), { clientX, pointerType: "mouse" });
    beforeEach(() => {
      // React 18 leaves the first event it handled there while developing, such as a click of an earlier test, and would
      // take the window's next step for a part of it.
      vi.stubGlobal("event", undefined);
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, 400, 200),
      );
      render(chart({ data: rowsTo(20, -80), window: 20_000 }));
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it.each([
      ["moved", 300, 100],
      ["moved the other way", 100, 300],
      ["only just arrived", null, 200],
    ])("holds on to its row when the window moves on as it has %s", async (_, before, after) => {
      point(after);
      const wanted = title();
      if (before === null) fireEvent.pointerLeave(view(), { pointerType: "mouse" });
      else point(before);
      expect(title()).not.toBe(wanted);
      const drawn = path();
      // A browser sends the move right before the frame that moves the window on, and React draws both at once.
      await act(async () => {
        point(after);
        await vi.advanceTimersByTimeAsync(1100);
      });
      expect(path()).not.toBe(drawn);
      expect(title()).toBe(wanted);
      await pass(1100);
      expect(title()).toBe(wanted);
    });

    it.each([
      ["moved there", 200],
      ["only just arrived", null],
    ])("shows the newest row when an older one leaves as it has %s", async (_, before) => {
      const rows = () => Number(screen.getByRole("slider").getAttribute("max")) + 1;
      // Until the last of them is in the window. None come after it.
      await pass(3000);
      point(400);
      const newest = title();
      expect(newest).toMatch(/2:00:20 PM$/);
      if (before === null) fireEvent.pointerLeave(view(), { pointerType: "mouse" });
      else point(before);
      const inSight = rows();
      await act(async () => {
        point(400);
        await vi.advanceTimersByTimeAsync(1100);
      });
      expect(rows()).toBeLessThan(inSight);
      expect(title()).toBe(newest);
    });

    it("is on the row of a move that comes right before a new row from a store", () => {
      cleanup();
      store.rows = rowsTo(20, -80);
      render(<FromStore />);
      point(300);
      expect(title()).toMatch(/2:00:15 PM$/);
      point(100);
      expect(title()).toMatch(/2:00:05 PM$/);
      const drawn = path();
      // React 18 draws a store's rows first, and the move that has waited since before them only then.
      act(() => {
        point(300);
        store.rows = rowsTo(21, -80);
        store.tell();
      });
      expect(path()).not.toBe(drawn);
      expect(title()).toMatch(/2:00:15 PM$/);
    });

    it("holds on to the newest row while older ones leave and none come", async () => {
      // Until the last of them is in the window.
      await pass(3000);
      point(400);
      const newest = title();
      expect(newest).toMatch(/2:00:20 PM$/);
      const left = Number.parseFloat(slot("guide")?.style.left ?? "");
      await pass(4000);
      expect(title()).toBe(newest);
      expect(Number.parseFloat(slot("guide")?.style.left ?? "")).toBeLessThan(left - 10);
    });
  });

  it("waits for data, and starts with the first row", async () => {
    const { rerender } = render(chart({ data: [], paused: false }));
    expect(screen.getByText("Waiting for data")).toBeInTheDocument();
    rerender(chart({ data: [row(0)] }));
    await pass(1500);
    expect(slot("head")?.style.visibility).toBe("");
    expect(texts("value-text")).toEqual([`${row(0).load}`]);
  });

  it("has its latest values in words, and only the button moves the focus before the plot", () => {
    render(chart({ data: [row(-2, 90), row(-1, 10), row(0, 50)], animate: "none" }));
    expect(slot("description")).toHaveTextContent("Load 50");
    expect(screen.getByRole("row", { name: "Load 50 10 90" })).toBeInTheDocument();
    const stops = [...document.querySelectorAll("button, input")];
    expect(stops[0]).toHaveTextContent("Pause");
  });

  it("keeps the latest values apart by the height of the reader's text", () => {
    const sizes = [
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(200),
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(32),
    ];
    render(
      <LiveChart
        data={rowsTo(0).map((one) => ({ ...one, again: one.load }))}
        index="time"
        series={[
          { key: "load", label: "Load" },
          { key: "again", label: "Again" },
        ]}
        label="Twins"
      />,
    );
    const [a = 0, b = 0] = [
      ...document.querySelectorAll<HTMLElement>("[data-slot=live-chart-value]"),
    ].map((label) => Number.parseFloat(label.style.top));
    expect(Math.abs(a - b)).toBeGreaterThanOrEqual(32);
    for (const spy of sizes) spy.mockRestore();
  });

  it("names a limit over the oldest values, and keeps the caller's classes", () => {
    render(
      chart({
        className: "w-72",
        annotations: [{ type: "line", axis: "value", at: 80, label: "Limit" }],
      }),
    );
    expect(slot("annotation-label")).toHaveTextContent("Limit");
    expect(screen.getByRole("figure")).toHaveClass(
      "w-72",
      "[&_[data-slot=live-chart-annotation-label]]:left-1",
    );
  });

  it("renders on a server", () => {
    const html = renderToString(chart());
    expect(html).toContain("live-chart-path");
    expect(html).toContain("60s ago");
  });

  it("takes a server's page over as it is for a reader who wants less motion", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(chart());
    document.body.append(container);
    setReducedMotion(true);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(container, chart(), { onRecoverableError }));
    onTestFinished(() => {
      act(() => root.unmount());
      container.remove();
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    // It moves on once a second and not with every frame.
    const before = shift();
    await pass(500);
    expect(shift()).toBe(before);
  });
});
